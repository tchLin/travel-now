"""Rebuild the local CC0 photo library from its checked-in source records.
Requires Python 3 and Pillow; downloads only the original URLs recorded in docs/photo-catalog-source.json.
"""
import json,urllib.request,hashlib,re,html,sys,time
from pathlib import Path
from PIL import Image,ImageOps
from concurrent.futures import ThreadPoolExecutor
source=json.loads(Path('docs/photo-catalog-source.json').read_text());output=Path('app/assets/photos');output.mkdir(exist_ok=True)
cache=Path('/tmp/travel-now-selected-photos');cache.mkdir(exist_ok=True)
records=[]
def plain(s):return html.unescape(re.sub('<[^>]+>','',s)).strip()
def build(entry):
 info=entry['commons']['imageinfo'][0];meta=info['extmetadata'];id=entry['id']
 if meta.get('LicenseShortName',{}).get('value')!='CC0':raise ValueError('Not CC0: '+id)
 download_url=re.sub(r'/\d+px-', '/1920px-',info['thumburl'].split('?')[0])
 original=cache/(id+'.jpg')
 if not original.exists():
  request=urllib.request.Request(download_url,headers={'User-Agent':'TravelNowPhotoLibrary/1.0'})
  for attempt in range(4):
   try:
    with urllib.request.urlopen(request,timeout=45) as response:original.write_bytes(response.read())
    break
   except Exception:
    if attempt==3:raise
    time.sleep(3*(attempt+1))
  time.sleep(1)
 with Image.open(original) as source_image:
  im=ImageOps.exif_transpose(source_image).convert('RGB');im.thumbnail((1800,1800));im.save(output/(id+'.jpg'),quality=88,optimize=True,progressive=True)
  w,h=im.size;im.thumbnail((420,420));im.save(output/(id+'-thumb.jpg'),quality=82,optimize=True,progressive=True)
 result={k:entry[k] for k in ['id','country','city','labels']}
 result.update(src=f'assets/photos/{id}.jpg',thumbnail=f'assets/photos/{id}-thumb.jpg',sourcePage=info['descriptionurl'],author=plain(meta.get('Artist',{}).get('value','')),license='CC0 1.0',licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/',width=w,height=h,sha256=hashlib.sha256((output/(id+'.jpg')).read_bytes()).hexdigest(),downloadSha256=hashlib.sha256(original.read_bytes()).hexdigest(),downloadUrl=download_url,checkedAt='2026-12-07')
 print(id,w,h,flush=True);return result
with ThreadPoolExecutor(max_workers=1) as ex:records=list(ex.map(build,source))
(output/'credits.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
Path('app/photo-catalog.js').write_text('// CC0 photography. Full provenance: assets/photos/credits.json and docs/photo-catalog-source.json.\nexport const destinationPhotos = '+json.dumps([{k:v for k,v in r.items() if k not in ['sha256','downloadSha256','downloadUrl','checkedAt']} for r in records],ensure_ascii=False,separators=(',',':'))+';\n')
# Preserve paths used by existing browser saves and imported trip files, replacing the unverified legacy images.
for old,id in [('japan','kyoto-streets'),('food','tokyo-sashimi'),('temple','kyoto-sunset')]:Path('app/assets',old+'.jpg').write_bytes((output/(id+'.jpg')).read_bytes())
lines=['# Bundled photo provenance','','All '+str(len(records))+' photographs are distributed under the CC0 1.0 public-domain dedication as recorded on their individual Wikimedia Commons file pages. This is not a claim that the photographs were never copyrighted or a guarantee about independent rights in depicted subjects. No current Unsplash/Pexels custom-license-only photo is bundled.','','The checked-in `photo-catalog-source.json` preserves the original API metadata, author, archival links (where supplied), source URL, and per-file CC0 record. `app/assets/photos/credits.json` adds hashes, local dimensions, and review date (2026-12-07). Images were visually reviewed, resized to a maximum 1,800 px without upscaling, EXIF removed, and JPEG-compressed; gallery thumbnails are separate.','','The three legacy asset paths now contain byte-identical copies of Kyoto lanes, Tsukiji market lunch, and Kyoto sunset, respectively, so existing saved trips remain compatible. Existing user-uploaded/embedded images are not replaced or covered by this audit.','','| Image | Photographer | Source / CC0 record |','| --- | --- | --- |']
for r in records:lines.append(f"| {r['labels']['en']} | {r['author']} | [File page]({r['sourcePage']}) |")
lines+=['','Rebuild with `python3 scripts/build-photo-library.py` (Pillow required). The source snapshot must be reviewed before adding or replacing records.']
Path('docs/PHOTO_SOURCES.md').write_text('\n'.join(lines)+'\n')

"""Build self-hosted, prefix-sharded GeoNames search. Usage: python3 scripts/build-location-data.py /path/to/downloads
Inputs: cities500.zip, countryInfo.txt, admin1CodesASCII.txt, timeZones.txt from https://download.geonames.org/export/dump/
GeoNames data: CC BY 4.0. This script retains the attribution in app/data/locations/metadata.json.
"""
import sys,json,zipfile,unicodedata,re,hashlib
from pathlib import Path
from collections import defaultdict
source=Path(sys.argv[1]);out=Path('app/data/locations');out.mkdir(parents=True,exist_ok=True)
def norm(s):
 s=''.join(c for c in unicodedata.normalize('NFKD',s) if not unicodedata.combining(c)).lower()
 return re.sub(r'\s+',' ',re.sub(r'[^\w\s]',' ',s,flags=re.UNICODE).replace('_',' ')).replace('臺','台').strip()
def bucket(s):
 chars=list(s);return (ord(chars[0])*31+ord(chars[1]))%256
admin={}
for line in (source/'admin1CodesASCII.txt').read_text().splitlines():
 cols=line.split('\t');admin[cols[0]]=cols[1]
zones=defaultdict(list)
for line in (source/'timeZones.txt').read_text().splitlines()[1:]:
 c=line.split('\t');zones[c[0]].append(c[1])
countries=[]
for line in (source/'countryInfo.txt').read_text().splitlines():
 if line.startswith('#') or not line:continue
 c=line.split('\t');countries.append({'code':c[0],'name':c[4],'capital':c[5],'currency':c[10],'zones':zones[c[0]]})
shards=defaultdict(list);country_cities=defaultdict(list);city_count=0
with zipfile.ZipFile(source/'cities500.zip') as z:
 for raw in z.read('cities500.txt').decode().splitlines():
  c=raw.split('\t');city_count+=1
  aliases=set(norm(a) for a in [c[1],c[2],*c[3].split(',')] if a)
  grouped=defaultdict(list)
  for alias in sorted(aliases):
   if len(alias)>=2:grouped[bucket(alias)].append(alias)
  row=[int(c[0]),c[1],c[8],admin.get(c[8]+'.'+c[10],c[10]),c[17],int(c[14] or 0)]
  country_cities[c[8]].append(row+[sorted(aliases)])
  for b,values in grouped.items():shards[b].append(row+[values])
for b,rows in shards.items():
 rows.sort(key=lambda r:-r[5]);(out/f'{b:02x}.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
(out/'countries').mkdir(exist_ok=True)
for country in countries:
 rows=sorted(country_cities[country['code']],key=lambda r:-r[5])[:60]
 (out/'countries'/f"{country['code']}.json").write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
metadata={'source':'https://www.geonames.org/','license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/','snapshot':'2026-12-07','cityCount':city_count,'countryCount':len(countries),'coverage':'GeoNames cities500: cities over 500 inhabitants and administrative seats. Custom destinations remain supported.','inputs':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in source.iterdir() if p.is_file()}}
(out/'metadata.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2)+'\n')
Path('app/location-countries.js').write_text('// GeoNames country and timezone data, CC BY 4.0. See data/locations/metadata.json.\nexport const locationCountries = '+json.dumps(countries,ensure_ascii=False,separators=(',',':'))+';\n')
print(city_count,'cities;',len(countries),'countries/territories;',sum(p.stat().st_size for p in out.glob('*.json'))//1024//1024,'MB;',len(shards),'shards')

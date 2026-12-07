const endpoint='https://commons.wikimedia.org/w/api.php';
export const minPhotoEdge=1600;
export const maxPhotoBytes=20*1024*1024;
export function commonsURL(value,kind='image'){
  try{
    const url=new URL(value);
    const valid=kind==='page' ? url.hostname==='commons.wikimedia.org'&&url.pathname.startsWith('/wiki/File:') : ['upload.wikimedia.org','thumb.wikimedia.org'].includes(url.hostname)&&url.pathname.startsWith('/wikipedia/commons/');
    return url.protocol==='https:'&&!url.username&&!url.password&&valid?url.href:'';
  }catch{return '';}
}
const plain=value=>String(value||'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim();
export function normalizeCommonsPhoto(page){
  const info=page?.imageinfo?.[0],meta=info?.extmetadata;
  if(!info||!meta||!Number.isSafeInteger(page.pageid)||page.pageid<=0)return null;
  const name=plain(meta.LicenseShortName?.value),url=String(meta.LicenseUrl?.value||'').replace(/^http:/,'https:');
  let license,licenseUrl;
  if(name==='CC0'&&/^https:\/\/creativecommons.org\/publicdomain\/zero\/1\.0(?:\/|$)/.test(url)){
    license='CC0';licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/';
  }else if(name==='Public domain'&&meta.Copyrighted?.value==='False'&&(!url||/^https:\/\/creativecommons.org\/publicdomain\/mark\/1\.0(?:\/|$)/.test(url))){
    license='Public domain';licenseUrl='https://creativecommons.org/publicdomain/mark/1.0/';
  }else return null;
  if(plain(meta.Restrictions?.value)||!['image/jpeg','image/png','image/webp'].includes(info.mime))return null;
  const {width,height,size}=info;
  if(![width,height,size].every(Number.isSafeInteger)||Math.min(width,height)<600||Math.max(width,height)<minPhotoEdge||width*height>40000000||size<=0||size>maxPhotoBytes)return null;
  const imageUrl=commonsURL(info.url),thumbnail=commonsURL(info.thumburl),sourceUrl=commonsURL(info.descriptionurl,'page');
  if(!imageUrl||!thumbnail||!sourceUrl)return null;
  return {pageId:page.pageid,title:plain(page.title).replace(/^File:/,'').replace(/\.(jpg|jpeg|png|webp)$/i,''),author:plain(meta.Artist?.value).slice(0,500),sourceUrl,license,licenseUrl,width,height,size,mime:info.mime,imageUrl,thumbnail,index:page.index||0};
}
export async function searchCommonsPhotos(query,{offset=0,signal,fetcher=globalThis.fetch}={}){
  const term=String(query).trim().slice(0,160);
  if(!term)return {photos:[],next:null};
  const params=new URLSearchParams({action:'query',format:'json',origin:'*',generator:'search',gsrsearch:`${term} filetype:bitmap`,gsrnamespace:'6',gsrlimit:'40',gsroffset:String(Math.max(0,offset)),prop:'imageinfo',iiprop:'url|size|mime|extmetadata',iiurlwidth:'480'});
  const response=await fetcher(`${endpoint}?${params}`,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw new Error('Photo search is unavailable. Try again.');
  const data=await response.json();
  if(data.error)throw new Error('Photo search is unavailable. Try again.');
  const photos=Object.values(data.query?.pages||{}).map(normalizeCommonsPhoto).filter(Boolean).sort((a,b)=>a.index-b.index);
  return {photos,next:Number.isSafeInteger(data.continue?.gsroffset)?data.continue.gsroffset:null};
}
export async function downloadCommonsPhoto(photo,{signal,fetcher=globalThis.fetch}={}){
  if(!commonsURL(photo.imageUrl))throw new Error('This photo could not be loaded.');
  const response=await fetcher(photo.imageUrl,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok||response.url&&!commonsURL(response.url))throw new Error('This photo could not be loaded.');
  if(Number(response.headers.get('content-length'))>maxPhotoBytes)throw new Error('This photo is too large.');
  const blob=await response.blob();
  if(blob.size>maxPhotoBytes||!['image/jpeg','image/png','image/webp'].includes(blob.type))throw new Error('Unsupported photo format.');
  return blob;
}
export function normalizePhotoCredit(value){
  if(value==null)return undefined;
  if(typeof value!=='object'||value.provider!=='wikimedia'||!Number.isSafeInteger(value.pageId)||value.pageId<=0||!commonsURL(value.sourceUrl,'page'))throw new Error('Invalid photo source.');
  const licenseUrl=value.license==='CC0'?'https://creativecommons.org/publicdomain/zero/1.0/':value.license==='Public domain'?'https://creativecommons.org/publicdomain/mark/1.0/':'';
  if(!licenseUrl||value.licenseUrl!==licenseUrl)throw new Error('Invalid photo source.');
  const out={provider:'wikimedia',pageId:value.pageId,sourceUrl:commonsURL(value.sourceUrl,'page'),license:value.license,licenseUrl};
  for(const key of ['title','author','retrievedAt']){
    if(typeof value[key]!=='string'||value[key].length>500)throw new Error('Invalid photo source.');
    out[key]=value[key];
  }
  out.modified=Boolean(value.modified);
  return out;
}

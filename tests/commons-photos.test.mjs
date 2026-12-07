import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {normalizeCommonsPhoto,searchCommonsPhotos,normalizePhotoCredit,downloadCommonsPhoto} from '../app/commons-photos.js';
import {cropRectangle,drawPhoto,encodePhoto} from '../app/photo-processing.js';
import {demoTrip,validateTrip} from '../app/trip.js';
import {renderDeck} from '../app/export.js';
const page=JSON.parse(await readFile(new URL('./fixtures/commons-photo.json',import.meta.url),'utf8'));
const photo=normalizeCommonsPhoto(page);
const credit={provider:'wikimedia',pageId:photo.pageId,title:photo.title,author:photo.author,sourceUrl:photo.sourceUrl,license:photo.license,licenseUrl:photo.licenseUrl,retrievedAt:'2026-12-07T12:00:00Z',modified:true};

test('Commons eligibility excludes incompatible licenses, small files, unsafe URLs, and excessive images',()=>{
  assert.equal(photo.license,'CC0');assert.match(photo.title,/正濱漁港/);assert.equal(photo.width,4080);
  const reject=change=>{const p=structuredClone(page);change(p.imageinfo[0]);assert.equal(normalizeCommonsPhoto(p),null);};
  reject(i=>i.extmetadata.LicenseShortName.value='CC BY-SA 4.0');
  reject(i=>i.extmetadata.LicenseUrl.value='https://evil.test/publicdomain/zero/1.0/');
  reject(i=>{i.width=1200;i.height=900;});reject(i=>i.size=30*1024*1024);
  reject(i=>i.url='https://upload.wikimedia.org.evil.test/picture.jpg');
  reject(i=>i.thumburl='javascript:alert(1)');reject(i=>i.mime='image/svg+xml');
  reject(i=>i.extmetadata.Restrictions={value:'personality rights'});
  reject(i=>{i.width=20000;i.height=15000;});
  const pd=structuredClone(page);pd.imageinfo[0].extmetadata.LicenseShortName.value='Public domain';pd.imageinfo[0].extmetadata.LicenseUrl.value='';pd.imageinfo[0].extmetadata.Copyrighted={value:'False'};
  assert.equal(normalizeCommonsPhoto(pd).license,'Public domain');
  pd.imageinfo[0].extmetadata.Copyrighted.value='True';assert.equal(normalizeCommonsPhoto(pd),null);
});
test('search preserves the place query and supports pagination and explicit network failures',async()=>{
  const result=await searchCommonsPhotos('正濱漁港',{offset:40,fetcher:async(url,options)=>{
    const params=new URL(url).searchParams;assert.equal(params.get('origin'),'*');assert.equal(params.get('gsroffset'),'40');assert.match(params.get('gsrsearch'),/^正濱漁港 /);assert.equal(options.credentials,'omit');
    return {ok:true,json:async()=>({query:{pages:{[page.pageid]:page}},continue:{gsroffset:80}})};
  }});
  assert.equal(result.photos.length,1);assert.equal(result.next,80);
  await assert.rejects(searchCommonsPhotos('Tokyo',{fetcher:async()=>({ok:false})}),/unavailable/);
  assert.deepEqual(await searchCommonsPhotos(''),{photos:[],next:null});
});
test('download rejects nonimages and oversized responses',async()=>{
  await assert.rejects(downloadCommonsPhoto(photo,{fetcher:async()=>({ok:true,headers:new Headers({'content-length':'999999999'}),blob:()=>{throw Error('must not read');}})}),/large/);
  await assert.rejects(downloadCommonsPhoto(photo,{fetcher:async()=>({ok:true,headers:new Headers(),blob:async()=>new Blob(['<svg/>'],{type:'image/svg+xml'})})}),/format/);
});
test('source metadata survives JSON and HTML export while malformed source URLs are rejected',()=>{
  const trip=demoTrip();trip.coverPhotoCredit=credit;trip.activities[0].photoCredit=credit;
  const restored=validateTrip(JSON.parse(JSON.stringify(trip)));
  assert.deepEqual(restored.coverPhotoCredit,credit);assert.deepEqual(restored.activities[0].photoCredit,credit);
  const html=renderDeck(restored);assert.ok(html.includes(credit.sourceUrl));assert.ok(html.includes(credit.licenseUrl));
  assert.throws(()=>normalizePhotoCredit({...credit,sourceUrl:'javascript:alert(1)'}),/Invalid/);
  assert.throws(()=>normalizePhotoCredit({...credit,license:'CC BY'}),/Invalid/);
  assert.ok(!renderDeck({...trip,coverPhotoCredit:{...credit,sourceUrl:'javascript:alert(1)'}}).includes('javascript:alert'));
  const cleared=validateTrip({...trip,coverImage:''});assert.equal(cleared.coverPhotoCredit,undefined);
});
test('crop coordinates stay inside the original and output is not upscaled',()=>{
  assert.deepEqual(cropRectangle(4000,3000,1,0,1),{x:0,y:0,width:3000,height:3000});
  assert.equal(cropRectangle(4000,3000,1,1,0).x,1000);
  const calls=[],canvas={getContext:()=>({fillRect(){},drawImage:(...args)=>calls.push(args)})};
  drawPhoto(canvas,{width:4000,height:3000},{ratio:16/9});assert.equal(canvas.width,1800);assert.equal(canvas.height,1013);
  drawPhoto(canvas,{width:800,height:600});assert.equal(canvas.width,800);assert.equal(canvas.height,600);
  const previous=globalThis.document;globalThis.document={createElement:()=>({...canvas,toDataURL:(type,quality)=>quality>.82?'x'.repeat(1500001):'data:image/jpeg;base64,AAAA'})};
  try{assert.equal(encodePhoto({width:2000,height:1500}),'data:image/jpeg;base64,AAAA');}finally{globalThis.document=previous;}
});

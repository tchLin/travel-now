import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {destinationPhotos,photoForDestination,filterDestinationPhotos,getDestinationPhoto} from '../app/destination-photos.js';
import {newTrip,validateTrip,safeImage} from '../app/trip.js';
import {portableTrip} from '../app/export.js';

test('every bundled destination photo has CC0 evidence, matching file hash and export-safe size',async()=>{
  const credits=JSON.parse(await readFile('app/assets/photos/credits.json','utf8'));
  const sources=JSON.parse(await readFile('docs/photo-catalog-source.json','utf8'));
  assert.equal(destinationPhotos.length,27);assert.equal(new Set(destinationPhotos.map(p=>p.src)).size,27);
  for(const photo of destinationPhotos) {
    const credit=credits.find(p=>p.id===photo.id),source=sources.find(p=>p.id===photo.id);
    assert.equal(source.commons.imageinfo[0].extmetadata.LicenseShortName.value,'CC0');
    assert.match(photo.licenseUrl,/creativecommons.org\/publicdomain\/zero/);assert.ok(photo.author);assert.ok(photo.width>=1600);
    const bytes=await readFile('app/'+photo.src);assert.equal(createHash('sha256').update(bytes).digest('hex'),credit.sha256);
    assert.ok(bytes.length*4/3+30<1500000,photo.id);assert.equal(safeImage(photo.src),photo.src);
    assert.ok((await readFile('app/'+photo.thumbnail)).length<100000);
  }
  for(const legacy of ['assets/japan.jpg','assets/food.jpg','assets/temple.jpg'])assert.deepEqual(await readFile('app/'+legacy),await readFile('app/'+getDestinationPhoto(legacy).src));
});
test('photo matching prefers the specific city, supports Chinese, and excludes unrelated names',()=>{
  assert.equal(photoForDestination('東京, 日本').city,'Tokyo');assert.equal(photoForDestination('台北, 台灣').city,'Taipei');
  assert.equal(photoForDestination('Paris, France').city,'Paris');assert.equal(photoForDestination('Jerome'),undefined);
  assert.ok(filterDestinationPhotos('日本').length>=5);assert.equal(filterDestinationPhotos('台北')[0].city,'Taipei');
  assert.equal(safeImage('assets/photos/not-in-the-catalog.jpg'),'');assert.equal(safeImage('https://example.com/photo.jpg'),'');
});
test('destination photographs export as portable images and remain editable after JSON import',async()=>{
  const priorFetch=globalThis.fetch,priorReader=globalThis.FileReader;
  globalThis.fetch=async src=>({ok:true,blob:async()=>new Blob([await readFile('app/'+src)],{type:'image/jpeg'})});
  globalThis.FileReader=class {async readAsDataURL(blob){this.result='data:image/jpeg;base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onload();}};
  try {
    const trip={...newTrip(),destination:'Taipei',coverImage:photoForDestination('Taipei').src};
    const portable=await portableTrip(trip);assert.match(portable.coverImage,/^data:image\/jpeg;base64,/);
    assert.equal(validateTrip(JSON.parse(JSON.stringify(portable))).coverImage,portable.coverImage);
  } finally {globalThis.fetch=priorFetch;globalThis.FileReader=priorReader;}
});

test('the in-app photo search selects and saves a cover without changing the itinerary',async()=>{
  const {Window}=await import('happy-dom');
  const window=new Window({url:'https://example.com/travel-now/',settings:{enableJavaScriptEvaluation:false,enableCSSFileLoading:false,enableIframePageLoading:false}});
  for(const name of ['document','localStorage','location','Event','KeyboardEvent','NodeFilter','FormData','innerHeight','innerWidth'])globalThis[name]=window[name];
  globalThis.addEventListener=window.addEventListener.bind(window);globalThis.setTimeout=window.setTimeout.bind(window);globalThis.clearTimeout=window.clearTimeout.bind(window);
  document.body.innerHTML='<div id="app"></div><dialog id="dialog"></dialog><div id="toast"></div><input id="import-file" type="file">';
  const {demoTrip}=await import('../app/trip.js');const original=demoTrip();localStorage.setItem('travel-now:trip:v1',JSON.stringify(original));
  const $=s=>document.querySelector(s);
  try {
    await import('../app/app.js');$('[data-guidance-choice="decline"]').click();$('[data-action="cover"]').click();
    $('[data-photo-tab="built-in"]').click();
    const search=$('#destination-photo-search');assert.ok(search);
    search.value='台北';search.dispatchEvent(new Event('input',{bubbles:true}));
    assert.equal($('#destination-photo-gallery').querySelectorAll('[data-action="pick-photo"]').length,1);
    $('#destination-photo-gallery [data-action="pick-photo"]').click();
    const src=photoForDestination('Taipei').src;assert.equal($('#cover-form').elements.image.value,src);
    $('#cover-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    const saved=JSON.parse(localStorage.getItem('travel-now:trip:v1'));assert.equal(saved.coverImage,src);assert.deepEqual(saved.activities,original.activities);
    $('[data-action="preview"]').click();assert.ok($('#full-frame').srcdoc.includes(src));
  } finally {await window.happyDOM.abort();window.close();}
});

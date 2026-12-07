import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import {demoTrip,validateTrip} from '../app/trip.js';
import {renderDeck} from '../app/export.js';

test('photo sources stay separate; online selection previews before saving and preserves provenance',async t=>{
  const window=new Window({url:'https://example.com/travel-now/',settings:{enableJavaScriptEvaluation:false,enableCSSFileLoading:false,enableIframePageLoading:false}});
  for(const name of ['document','localStorage','location','Event','KeyboardEvent','NodeFilter','FormData','innerHeight','innerWidth'])globalThis[name]=window[name];
  globalThis.addEventListener=window.addEventListener.bind(window);globalThis.setTimeout=window.setTimeout.bind(window);globalThis.clearTimeout=window.clearTimeout.bind(window);
  document.body.innerHTML='<div id="app"></div><dialog id="dialog"></dialog><div id="toast"></div><input id="import-file" type="file">';
  const original=demoTrip();localStorage.setItem('travel-now:trip:v1',JSON.stringify(original));
  const fixture=JSON.parse(await readFile(new URL('./fixtures/commons-photo.json',import.meta.url),'utf8'));
  const $=s=>document.querySelector(s),click=selector=>$(selector).click(),flush=async()=>{for(let i=0;i<12;i++)await new Promise(resolve=>setImmediate(resolve));};
  const oldFetch=globalThis.fetch,oldDecode=globalThis.createImageBitmap;
  let mode='success',imageDownloads=0,closed=0;
  globalThis.fetch=async(url)=>{
    if(String(url).includes('/w/api.php')){
      if(mode==='error')throw Error('offline');
      return {ok:true,json:async()=>mode==='empty'?{}:{query:{pages:{[fixture.pageid]:fixture}}}};
    }
    imageDownloads++;return {ok:true,url,headers:new Headers(),blob:async()=>new Blob(['image'],{type:'image/jpeg'})};
  };
  globalThis.createImageBitmap=async()=>({width:4080,height:3060,close(){closed++;}});
  window.HTMLCanvasElement.prototype.getContext=()=>({fillRect(){},drawImage(){}});
  window.HTMLCanvasElement.prototype.toDataURL=()=> 'data:image/jpeg;base64,AAAA';
  try{
    await import('../app/app.js');click('[data-guidance-choice="decline"]');click('[data-action="cover"]');
    await t.test('default panel is upload and missing built-in photos offer a real search',async()=>{
      assert.equal($('[data-photo-panel="upload"]').hidden,false);
      assert.equal($('[data-photo-panel="built-in"]').hidden,true);
      click('[data-photo-tab="built-in"]');
      $('#destination-photo-search').value='正濱漁港';$('#destination-photo-search').dispatchEvent(new Event('input',{bubbles:true}));
      assert.match($('#destination-photo-gallery').textContent,/No matching built-in photos/);
      click('[data-photo-action="switch-online"]');await flush();
      assert.equal($('[data-photo-panel="online"]').hidden,false);
      assert.equal($('#commons-photo-query').value,'正濱漁港');
      assert.equal($('#commons-photo-results').querySelectorAll('[data-photo-action="online-pick"]').length,1);
      assert.equal(imageDownloads,0,'search should not download original images');
    });
    await t.test('preview, crop, confirmation, JSON, and slides retain the selected source',async()=>{
      click('[data-photo-action="online-pick"]');await flush();
      assert.equal(imageDownloads,1);assert.equal($('#commons-photo-editor').hidden,false);
      assert.equal($('#cover-form').elements.image.value,original.coverImage,'preview must not replace the saved selection');
      $('#photo-crop-ratio').value='1';$('#photo-crop-ratio').dispatchEvent(new Event('change',{bubbles:true}));
      assert.equal($('#photo-crop-canvas').width,$('#photo-crop-canvas').height);
      click('#commons-use');assert.equal($('#cover-form').elements.image.value,'data:image/jpeg;base64,AAAA');
      $('#cover-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
      const saved=validateTrip(JSON.parse(localStorage.getItem('travel-now:trip:v1')));
      assert.equal(saved.coverPhotoCredit.pageId,fixture.pageid);assert.equal(saved.coverPhotoCredit.license,'CC0');assert.equal(saved.coverPhotoCredit.modified,true);
      assert.deepEqual(saved.activities,original.activities);assert.ok(renderDeck(saved).includes(saved.coverPhotoCredit.sourceUrl));
      assert.ok(closed>0);
    });
    await t.test('replacing a Commons image with a built-in image clears its source metadata',()=>{
      click('[data-action="cover"]');click('[data-photo-tab="built-in"]');click('#destination-photo-gallery [data-action="pick-photo"]');
      $('#cover-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
      assert.equal(JSON.parse(localStorage.getItem('travel-now:trip:v1')).coverPhotoCredit,undefined);
    });
    await t.test('empty results and unavailable search are different and do not change the current photo',async()=>{
      click('[data-action="cover"]');click('[data-photo-tab="online"]');const current=$('#cover-form').elements.image.value;
      mode='empty';click('[data-photo-action="search"]');await flush();assert.match($('#commons-status').textContent,/No eligible photos/);
      mode='error';click('[data-photo-action="search"]');await flush();assert.match($('#commons-status').textContent,/unavailable/);
      assert.equal($('#cover-form').elements.image.value,current);
    });
  }finally{globalThis.fetch=oldFetch;globalThis.createImageBitmap=oldDecode;await window.happyDOM.abort();window.close();}
});

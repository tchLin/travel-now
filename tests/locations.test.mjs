import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Window } from 'happy-dom';
import { createLocationSearch, searchTimezones, enhanceLocations, destinationCurrency } from '../app/locations.js';
const localSearch=()=>createLocationSearch(async url=>({ok:true,json:async()=>JSON.parse(await readFile(url,'utf8'))}));

test('worldwide search resolves multilingual names, accents and city timezones',async()=>{
  const search=localSearch();
  for(const [query,zone] of [['台北','Asia/Taipei'],['臺北','Asia/Taipei'],['東京','Asia/Tokyo'],['Kyoto','Asia/Tokyo'],['São Paulo','America/Sao_Paulo'],['sao paulo','America/Sao_Paulo'],['Kampala','Africa/Kampala'],['Reykjavik','Atlantic/Reykjavik'],['New York','America/New_York']]) {
    const result=(await search(query,'zh-TW'))[0];assert.equal(result?.timezone,zone,query);assert.ok(result.detail);
  }
  assert.equal(destinationCurrency('Paris, France'),'EUR');
  assert.equal(destinationCurrency('東京, 日本','zh-TW'),'JPY');
});
test('same-name cities retain country, administrative region and distinct timezone details',async()=>{
  const search=localSearch(),rows=await search('Paris');
  assert.equal(rows[0].countryCode,'FR');assert.ok(rows.some(row=>row.countryCode==='US'));
  assert.equal((await search('Paris France'))[0].countryCode,'FR');
  assert.ok(rows.every(row=>row.inputValue.includes(', ') && row.detail.includes(row.timezone)));
});
test('opening the destination dropdown lists every country, including countries beyond the former popular list',()=>{
  let calls=0;const search=createLocationSearch(()=>{calls++;throw Error('Not needed');});
  for(const locale of ['en','zh-CN','zh-TW']){
    const rows=search('',locale);assert.equal(rows.length,252);assert.equal(new Set(rows.map(r=>r.countryCode)).size,252);
    for(const code of ['CA','NZ','VN','IS','UG','BR'])assert.ok(rows.some(r=>r.countryCode===code));
  }
  assert.equal(calls,0);
});
test('entering a country lists its major cities with timezones',async()=>{
  const search=localSearch();
  for(const query of ['Japan','日本','JP']){
    const rows=await search(query,'zh-TW');assert.equal(rows[0].countryCode,'JP');assert.ok(rows.length>40);
    assert.ok(rows.some(r=>r.inputValue.startsWith('Tokyo,')));assert.ok(rows.some(r=>r.inputValue.startsWith('Kyoto,')));
    assert.ok(rows.slice(1).every(r=>r.countryCode==='JP' && r.timezone==='Asia/Tokyo'));
  }
  assert.ok((await search('台灣','zh-TW')).some(r=>r.inputValue.startsWith('Taipei,')));
});
test('country selection remains available if city downloads fail, and multi-zone countries do not invent a timezone',async()=>{
  const search=createLocationSearch(()=>{throw Error('offline');});
  assert.equal((await search('日本','zh-TW'))[0].timezone,'Asia/Tokyo');
  assert.equal((await search('US'))[0].countryCode,'US');assert.equal((await search('US'))[0].timezone,null);
  assert.ok((await search('Australia'))[0].timezones.length>1);
  const zones=searchTimezones();assert.ok(zones.length>400);assert.ok(zones.some(z=>z.value==='Pacific/Auckland'));
  assert.ok(searchTimezones('Tokyo').some(z=>z.value==='Asia/Tokyo'));
});
test('location search reuses shards and retries a failed download',async()=>{
  let calls=0,fail=true;
  const search=createLocationSearch(async url=>{calls++;if(fail){fail=false;throw Error('offline');}return {ok:true,json:async()=>JSON.parse(await readFile(url,'utf8'))};});
  await assert.rejects(search('Taipei'),/offline/);assert.equal((await search('Taipei'))[0].timezone,'Asia/Taipei');
  await search('Taip');assert.equal(calls,2);
});
test('async dropdown rejects stale replies, respects dismissal and IME, and fills a selected city timezone',async()=>{
  const window=new Window({url:'https://example.com/'});
  for(const key of ['document','Event','KeyboardEvent','innerHeight'])globalThis[key]=window[key];
  document.body.innerHTML='<form><label>Destination<input name="destination" list="places"></label><datalist id="places"><option>France</option></datalist><label>Timezone<input name="timezone" value="UTC" list="zones"></label><datalist id="zones"><option>UTC</option></datalist><p class="location-help"></p></form>';
  const field=document.querySelector('[name=destination]'),zone=document.querySelector('[name=timezone]');
  enhanceLocations(document,{language:'zh-TW'});
  let pending=[];field.choiceProvider=q=>new Promise(resolve=>pending.push({q,resolve}));
  const {enhanceDropdowns}=await import('../app/dropdowns.js');enhanceDropdowns();
  const type=text=>{field.value=text;field.dispatchEvent(new Event('input',{bubbles:true}));};
  const settle=async()=>{await Promise.resolve();await Promise.resolve();};
  try {
    type('Paris');type('台北');
    pending[1].resolve([{label:'台北 · 台灣',inputValue:'台北, 台灣',timezone:'Asia/Taipei',detail:'Taipei · Asia/Taipei'}]);await settle();
    pending[0].resolve([{label:'Paris',timezone:'Europe/Paris'}]);await settle();
    assert.match(field.parentElement.querySelector('[role=option]').textContent,/台北/);
    field.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));field.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    assert.equal(field.value,'台北, 台灣');assert.equal(zone.value,'Asia/Taipei');assert.equal(field.getAttribute('aria-expanded'),'false');
    zone.value='Europe/London';type('Custom village');assert.equal(zone.value,'Europe/London');
    field.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));pending.at(-1).resolve([{label:'Late result'}]);await settle();assert.equal(field.getAttribute('aria-expanded'),'false');
    const count=pending.length;field.dispatchEvent(new window.CompositionEvent('compositionstart'));type('東');assert.equal(pending.length,count);
    field.dispatchEvent(new window.CompositionEvent('compositionend'));assert.equal(pending.length,count+1);
    field.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));pending.at(-1).resolve([]);await settle();
    const usChoices=await localSearch()('US');field.choiceProvider=()=>usChoices;type('US');await settle();field.parentElement.querySelector('[role=option]').click();assert.equal(zone.value,'Europe/London');assert.match(document.querySelector('.location-help').textContent,/multiple timezones/);
  } finally {await window.happyDOM.abort();window.close();}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {demoTrip,activitiesForDay,orderedActivities,reorderActivity,slidesFor,validateTrip} from '../app/trip.js';

function fixture(){
  const trip=demoTrip(),base=trip.activities[0];
  trip.activities=[['late','18:00'],['any',''],['early','08:00'],['midnight','00:00'],['tie','08:00']].map(([id,startTime])=>({...base,id,title:id,startTime,endTime:'',image:''}));
  return trip;
}
test('automatic order sorts wall-clock times, keeps ties stable, and puts untimed items last',()=>{
  const trip=fixture(),before=structuredClone(trip);
  const expected=['midnight','early','tie','late','any'];
  assert.deepEqual(activitiesForDay(trip,trip.startDate).map(a=>a.id),expected);
  assert.deepEqual(slidesFor(trip).filter(s=>s.date===trip.startDate).flatMap(s=>s.activities.map(a=>a.id)),expected);
  assert.deepEqual(trip,before,'display/export sorting must not mutate saved records');
  trip.activities[0].startTime='07:30';assert.equal(orderedActivities(trip)[1].id,'late');
  trip.activities[0].date=trip.endDate;assert.equal(orderedActivities(trip).at(-1).id,'late');
});
test('manual reorder starts from visible time order and survives JSON and slide export',()=>{
  const trip=fixture(),manual=reorderActivity(trip,'late','early');
  assert.equal(manual.activityOrder,'manual');
  assert.deepEqual(manual.activities.map(a=>a.id),['midnight','late','early','tie','any']);
  assert.deepEqual(validateTrip(JSON.parse(JSON.stringify(manual))),manual);
  assert.deepEqual(slidesFor(manual).filter(s=>s.date===trip.startDate).flatMap(s=>s.activities.map(a=>a.id)),manual.activities.map(a=>a.id));
  assert.deepEqual(orderedActivities({...manual,activityOrder:'time'}).map(a=>a.id),['midnight','early','tie','late','any']);
  assert.equal(reorderActivity(trip,'missing','early'),null);
  trip.activities[0].date=trip.endDate;assert.equal(reorderActivity(trip,'late','early'),null);
  assert.throws(()=>validateTrip({...trip,activityOrder:'random'}),/order/);
});
test('editing a time reorders the UI; dragging preserves the chosen manual order',async()=>{
  const window=new Window({url:'https://example.com/',settings:{enableJavaScriptEvaluation:false,enableCSSFileLoading:false,enableIframePageLoading:false}});
  for(const key of ['document','localStorage','location','Event','KeyboardEvent','NodeFilter','FormData','innerHeight','innerWidth'])globalThis[key]=window[key];
  globalThis.addEventListener=window.addEventListener.bind(window);globalThis.setTimeout=window.setTimeout.bind(window);globalThis.clearTimeout=window.clearTimeout.bind(window);
  document.body.innerHTML='<div id="app"></div><dialog id="dialog"></dialog><div id="toast"></div><input type="file" id="import-file">';
  localStorage.setItem('travel-now:trip:v1',JSON.stringify(fixture()));
  const $=s=>document.querySelector(s),ids=()=>[...document.querySelectorAll('.activity-card')].map(el=>el.dataset.id);
  try{
    await import('../app/app.js');$('[data-guidance-choice="decline"]').click();
    assert.deepEqual(ids(),['midnight','early','tie','late','any']);assert.equal($('[name="activityOrder"]').value,'time');
    $('[data-action="edit"][data-id="late"]').click();$('#activity-form').elements.startTime.value='06:00';$('#activity-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    assert.deepEqual(ids(),['midnight','late','early','tie','any']);
    const drag=new Event('dragstart',{bubbles:true});drag.dataTransfer={setData(){}};$('.activity-card[data-id="late"]').dispatchEvent(drag);
    $('.activity-card[data-id="any"]').dispatchEvent(new Event('drop',{bubbles:true,cancelable:true}));
    assert.equal($('[name="activityOrder"]').value,'manual');assert.deepEqual(ids(),['midnight','early','tie','any','late']);
    const saved=JSON.parse(localStorage.getItem('travel-now:trip:v1'));assert.equal(saved.activityOrder,'manual');assert.deepEqual(saved.activities.map(a=>a.id),ids());
    $('[data-action="move-up"][data-id="late"]').click();assert.deepEqual(ids(),['midnight','early','tie','late','any']);
    const select=$('[name="activityOrder"]');select.value='time';select.dispatchEvent(new Event('change',{bubbles:true}));assert.deepEqual(ids(),['midnight','late','early','tie','any']);
    assert.equal(JSON.parse(localStorage.getItem('travel-now:trip:v1')).activityOrder,'time');
    assert.ok($('#mini-frame').srcdoc.indexOf('<h3>late</h3>')<$('#mini-frame').srcdoc.indexOf('<h3>early</h3>'));
  }finally{await window.happyDOM.abort();window.close();}
});

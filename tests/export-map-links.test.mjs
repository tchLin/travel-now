import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {demoTrip,themeLayouts,themes} from '../app/trip.js';
import {activityMapUrl} from '../app/places.js';
import {renderDeck,deckCSS} from '../app/export.js';

test('every export layout retains title-only automatic links and saved/coordinate/Place ID links',()=>{
  const trip=demoTrip(),base=trip.activities[0];
  trip.activities=[
    {...base,id:'title',title:'正濱漁港',place:'',mapUrl:''},
    {...base,id:'place',place:'高雄美術館',mapUrl:''},
    {...base,id:'saved',place:'',mapUrl:'https://maps.app.goo.gl/exampleMuseum'},
    {...base,id:'coordinates',place:'',coordinates:{latitude:25.1527,longitude:121.7699}},
    {...base,id:'place-id',place:'Museum',googlePlaceId:'ChIJ3S-JXmauEmsRUcIaWtf4MzE'},
  ];
  const window=new Window({settings:{enableJavaScriptEvaluation:false,enableCSSFileLoading:false}});
  try{
    for(const layout of themeLayouts){
      trip.themeId=themes.find(theme=>theme.layout===layout.id).id;
      window.document.body.innerHTML=renderDeck(trip);
      assert.deepEqual([...window.document.querySelectorAll('.activity-map-link')].map(a=>a.href),trip.activities.map(activityMapUrl),layout.id);
      assert.match(window.document.querySelector('.activity-map-link').textContent,/正濱漁港/);
    }
    assert.match(deckCSS,/@media print[\s\S]*\.activity-map-link\{text-decoration:underline/);
  }finally{window.close();}
});

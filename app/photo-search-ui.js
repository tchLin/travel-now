import {escapeHTML as e} from './trip.js';
import {searchCommonsPhotos,downloadCommonsPhoto,minPhotoEdge} from './commons-photos.js';
import {decodePhoto,drawPhoto,encodePhoto,cropRectangle} from './photo-processing.js';

export function enhancePhotoSearch(root,{translate=t=>t,onSelect}={}){
  const picker=root.querySelector('.photo-source-picker');
  if(!picker)return ()=>{};
  const $=selector=>picker.querySelector(selector),t=text=>translate(text);
  let searchAbort,downloadAbort,bitmap,selected,offset=null,lastQuery='',disposed=false;
  const results=new Map();
  const status=text=>{$('#commons-status').textContent=t(text);};
  const crop=()=>({ratio:Number($('#photo-crop-ratio').value),x:Number($('#photo-crop-x').value)/100,y:Number($('#photo-crop-y').value)/100});
  function clearEditor(){const pending=downloadAbort;downloadAbort=null;pending?.abort();bitmap?.close();bitmap=null;selected=null;$('#commons-photo-editor').hidden=true;}
  function setTab(tab){
    if(!['upload','built-in','online'].includes(tab))return;
    for(const button of picker.querySelectorAll('[data-photo-tab]')){button.setAttribute('aria-selected',String(button.dataset.photoTab===tab));button.tabIndex=button.dataset.photoTab===tab?0:-1;}
    for(const panel of picker.querySelectorAll('[data-photo-panel]'))panel.hidden=panel.dataset.photoPanel!==tab;
    picker.querySelector(`[data-photo-tab="${tab}"]`)?.focus({preventScroll:true});
    if(tab==='online')$('#commons-photo-query').focus({preventScroll:true});
  }
  function cards(){
    $('#commons-photo-results').innerHTML=[...results.values()].map(photo=>`<article class="destination-photo-card"><button type="button" class="photo-option" data-photo-action="online-pick" data-page-id="${photo.pageId}"><img src="${e(photo.thumbnail)}" alt="" loading="lazy" referrerpolicy="no-referrer"><span>${e(photo.title)}</span></button><small>${photo.width} × ${photo.height}</small><a href="${e(photo.sourceUrl)}" target="_blank" rel="noopener noreferrer">${e(photo.license)} · ${e(t('Photo source'))} ↗</a></article>`).join('');
    $('#commons-more').hidden=offset===null;
  }
  async function search(more=false){
    const query=$('#commons-photo-query').value.trim();
    if(!query){status('Enter a place name.');return;}
    searchAbort?.abort();const controller=new AbortController();searchAbort=controller;
    const timeout=setTimeout(()=>controller.abort(),20000);
    if(!more||query!==lastQuery){results.clear();offset=0;lastQuery=query;clearEditor();}
    $('#commons-more').hidden=true;$('#commons-photo-results').setAttribute('aria-busy','true');
    if(!more)$('#commons-photo-results').innerHTML='';
    status('Searching photos…');
    try{
      // Skip pages containing no eligible files, without implying that the whole source was searched.
      for(let page=0;page<3;page++){
        const data=await searchCommonsPhotos(query,{offset:offset||0,signal:controller.signal});
        if(disposed||searchAbort!==controller)return;
        data.photos.forEach(photo=>results.set(photo.pageId,photo));offset=data.next;
        if(data.photos.length||offset===null)break;
      }
      cards();status(results.size?'':'No eligible photos in these results.');
    }catch{
      if(!disposed&&searchAbort===controller){status('Photo search is unavailable. Try again.');$('#commons-more').hidden=offset===null;}
    }finally{
      clearTimeout(timeout);
      if(searchAbort===controller)$('#commons-photo-results').setAttribute('aria-busy','false');
    }
  }
  function redraw(){
    if(!bitmap)return;
    const settings=crop();drawPhoto($('#photo-crop-canvas'),bitmap,{...settings,maxEdge:900});
    const area=cropRectangle(bitmap.width,bitmap.height,settings.ratio,settings.x,settings.y);
    const enough=Math.max(area.width,area.height)>=minPhotoEdge;
    $('#photo-crop-quality').textContent=enough?'':t('This crop is too small. Choose a wider crop.');
    $('#commons-use').disabled=!enough;
    $('#photo-crop-position').hidden=!settings.ratio;
  }
  async function choose(pageId){
    const photo=results.get(Number(pageId));if(!photo)return;
    clearEditor();const controller=new AbortController();downloadAbort=controller;
    const timeout=setTimeout(()=>controller.abort(),25000);status('Loading photo…');
    try{
      const blob=await downloadCommonsPhoto(photo,{signal:controller.signal});
      const decoded=await decodePhoto(blob);
      if(disposed||downloadAbort!==controller){decoded.close();return;}
      if(Math.max(decoded.width,decoded.height)<minPhotoEdge||Math.min(decoded.width,decoded.height)<600){decoded.close();throw new Error('This photo is too small.');}
      bitmap=decoded;selected=photo;$('#photo-crop-ratio').value='0';$('#photo-crop-ratio').dispatchEvent(new Event('change',{bubbles:true}));$('#photo-crop-x').value='50';$('#photo-crop-y').value='50';
      $('#photo-crop-title').textContent=photo.title;$('#commons-photo-editor').hidden=false;
      redraw();status('');$('#commons-photo-editor').scrollIntoView({block:'nearest'});$('#commons-use').focus({preventScroll:true});
    }catch(error){if(!disposed&&downloadAbort===controller)status(error.name==='AbortError'?'This photo could not be loaded.':error.message);}
    finally{clearTimeout(timeout);}
  }
  picker.addEventListener('click',event=>{
    const tab=event.target.closest('[data-photo-tab]');if(tab){setTab(tab.dataset.photoTab);return;}
    const button=event.target.closest('[data-photo-action]');if(!button)return;
    const action=button.dataset.photoAction;
    if(action==='search')search();
    if(action==='more')search(true);
    if(action==='online-pick')choose(button.dataset.pageId);
    if(action==='cancel-crop'){clearEditor();status('');}
    if(action==='use-photo'&&bitmap&&selected){
      try{
        const credit={provider:'wikimedia',pageId:selected.pageId,title:selected.title,author:selected.author,sourceUrl:selected.sourceUrl,license:selected.license,licenseUrl:selected.licenseUrl,retrievedAt:new Date().toISOString(),modified:true};
        onSelect(encodePhoto(bitmap,crop()),credit);clearEditor();status('Photo selected.');
      }catch(error){status(error.message);}
    }
    if(action==='upload'){$('#photo-upload').click();setTab('upload');}
    if(action==='switch-online'){
      $('#commons-photo-query').value=$('#destination-photo-search').value;
      setTab('online');search();
    }
  });
  picker.addEventListener('keydown',event=>{
    if(event.target.id==='destination-photo-search'&&event.key==='Enter')event.preventDefault();
    if(event.target.id==='commons-photo-query'&&event.key==='Enter'&&!event.isComposing){event.preventDefault();event.stopPropagation();search();}
    const tab=event.target.closest('[data-photo-tab]');
    if(tab&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      event.preventDefault();const tabs=['upload','built-in','online'],index=tabs.indexOf(tab.dataset.photoTab);
      setTab(event.key==='Home'?tabs[0]:event.key==='End'?tabs[2]:tabs[(index+(event.key==='ArrowRight'?1:2))%3]);
    }
  });
  picker.addEventListener('input',event=>{
    if(event.target.matches('[data-crop-control]'))redraw();
    if(event.target.id==='commons-photo-query'){
      searchAbort?.abort();searchAbort=null;offset=null;results.clear();cards();status('');$('#commons-photo-results').setAttribute('aria-busy','false');clearEditor();
    }
  });
  picker.addEventListener('change',event=>{if(event.target.matches('[data-crop-control]'))redraw();});
  return ()=>{disposed=true;searchAbort?.abort();clearEditor();};
}

import { enhancePhotoSearch } from './photo-search-ui.js';
import { decodePhoto, encodePhoto } from './photo-processing.js';
import { colorFamilies, colorTones, paletteMatches, textContrast } from './theme-options.js';
import { activitiesForDay, orderedActivities, reorderActivity, themes, themeLayouts, destinations, categories, statuses, uid, demoTrip, newTrip, validateTrip, datesBetween, dateLabel as formatDate, themeFor, mapsUrl, escapeHTML as e, safeImage, safeUrl, slidesFor } from './trip.js';
import { renderDeck, portableTrip, zipFiles } from './export.js';
import { translate, localizeUI, languages } from './i18n.js';
import { enhanceDropdowns, closeDropdowns } from './dropdowns.js';
import { enhanceLocations, destinationCurrency } from './locations.js';
import { destinationPhotos, getDestinationPhoto, photoLabel, filterDestinationPhotos, photoForDestination } from './destination-photos.js';
import { createArrivalGuidance } from './guidance.js';
import { activityMapUrl, mapLinkInfo } from './places.js';
import { importHours, normalizeHours } from './opening-hours.js';
import { renderHours } from './hours-view.js';
import { artworkRegions, getActivityArt, activityArtLabel, artworkRegionForDestination, filterActivityArt } from './activity-art.js';
const $ = selector => document.querySelector(selector);
let disposePhotoSearch=()=>{};
// Keep legacy storage keys so the Tripfold rename preserves existing browser data.
const key = 'travel-now:trip:v1';
let language = 'en', creating = false, tourStep = -1;
try { language = localStorage.getItem('travel-now:language') || 'en'; } catch {}
if (!languages.includes(language)) language = 'en';
const t = text => translate(text, language);
const dateLabel = (date, options) => formatDate(date, options, language);
let trip = newTrip(), tab = 'itinerary', selectedDay = trip.startDate, themeStep = 'layout', colorFamily = 'all', colorTone = 'all', saveState = 'Saved on this device', selectedSlide = 0, toastTimer, dragId, undoTrip, lastNotice = '';
try { const stored = localStorage.getItem(key); if (stored) trip = validateTrip(JSON.parse(stored)); if(!localStorage.getItem('travel-now:language'))language=trip.language || 'en'; } catch { saveState = 'Could not load saved trip. Import a backup to recover it.'; }
selectedDay = trip.startDate;
const paths = {
  compass: '<path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  sun: '<path d="M5 15a7 7 0 0 1 14 0M3 18h18M7 22h10M12 1v3M3 5l2 2M21 5l-2 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 11h18M8 15h2M14 15h2"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 1-4c-2-1-1-3 1-3h2a3 3 0 0 0 3-3 9 9 0 0 0-9-8Z"/><path d="M7 9h.01M11 6h.01M16 8h.01M6 14h.01"/>',
  settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="16" cy="17" r="3"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/>',
  download: '<path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  play: '<path d="m8 4 12 8-12 8Z"/>',
  group: '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m3 10v-3a6 6 0 0 0-2-4"/>',
  leaf: '<path d="M20 3C10 3 3 5 4 13c1 7 11 8 14 1 2-4 2-8 2-11ZM3 22 15 10"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  coffee: '<path d="M4 8h12v8a5 5 0 0 1-10 0V8M16 8h2a3 3 0 0 1 0 6h-2M8 2v2M12 2v2M3 22h16"/>',
  grip: '<path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01"/>',
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.pin}</svg>`;
const btn = (action, label, type = '', extra = '') => `<button type="button" data-action="${action}" class="${type}" ${extra}>${label}</button>`;
const options = (values, selected) => values.map(v => `<option value="${e(v)}" ${v === selected ? 'selected' : ''}>${e(v)}</option>`).join('');
function languageControl() {
  return `<label class="language-picker"><span class="sr-only">Language</span><select name="language" aria-label="Language">${[['en','English'],['zh-CN','Simplified Chinese'],['zh-TW','Traditional Chinese']].map(([value,label])=>`<option value="${value}" ${value===language?'selected':''}>${label}</option>`).join('')}</select></label>`;
}
function defaultCurrency(destination) {
  const canonical=destinations.find(d=>[d,translate(d,'zh-CN'),translate(d,'zh-TW')].includes(destination)) || destination;
  return ({ Japan:'JPY', Korea:'KRW', US:'USD', China:'CNY', France:'EUR', Spain:'EUR', Germany:'EUR', Europe:'EUR', 'Southeast Asia':'THB' })[canonical] || destinationCurrency(destination,language) || 'USD';
}
function renderWelcome() {
  const draft = newTrip();
  document.title = `${t('New trip')} · Tripfold`;
  $('#app').innerHTML = `<header class="topbar welcome-topbar">
    <a class="brand" href="#" data-action="home">${icon('compass')}<span>Trip<span class="brand-light">fold</span><span class="brand-period">.</span></span></a>

    <div class="top-actions">${languageControl()}${btn('import',`${icon('upload')} Import trip`,'quiet')}</div>
  </header>
  <main class="welcome-page">
    <div class="welcome-spread">
      <div class="welcome-story">
        <figure class="destination-story">
          <div class="destination-photo"><img src="assets/japan.jpg" alt="Kyoto streets" fetchpriority="high" width="900" height="600"><span class="destination-name" aria-hidden="true">Kyoto<span>京都</span></span></div>
          <figcaption><span><strong>Kyoto itinerary</strong></span>${trip.destination?'<span class="specimen-label">KYOTO, JAPAN</span>':btn('demo',icon('arrow'),'story-link','aria-label="Explore the Kyoto example"')}</figcaption>
        </figure>
      </div>
      <section class="setup-card" aria-labelledby="setup-title">
        <div class="setup-heading"><h1 id="setup-title">New trip</h1></div>
        <form id="setup-form"><div class="form-grid">${field('Trip name','title',t(draft.title),'text','required maxlength="120"')}${field('Destination','destination','','text','required maxlength="120" list="setup-destinations" placeholder="Search country or city"')}<datalist id="setup-destinations">${options(destinations,'')}</datalist>${field('Start date','startDate',draft.startDate,'date','required')}${field('End date','endDate',draft.endDate,'date','required')}${field('Timezone','timezone',draft.timezone,'text','required list="setup-timezones"')}<datalist id="setup-timezones">${options([...new Set([draft.timezone,'UTC','Asia/Shanghai','Asia/Taipei','Asia/Hong_Kong','Asia/Tokyo','Asia/Seoul','America/New_York','America/Los_Angeles','Europe/Paris','Europe/Madrid','Europe/Berlin','Asia/Bangkok','Europe/London'])],'')}</datalist></div><p class="form-hint location-help" role="status">Choose a city to fill its timezone automatically.</p><p class="location-credit"><a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p><p class="form-error" role="alert"></p><div class="setup-actions"><button type="submit" class="primary">Create my trip ${icon('arrow')}</button>${trip.destination?btn('cancel-create','Back to my trip','quiet'):btn('demo','Explore the Kyoto example','quiet')}</div></form>
        <div class="setup-footnote">${icon('check')}<span>No account. Your plans stay in this browser.</span></div>
      </section>
    </div>
  </main>`;
  localizeUI($('#app'),language); enhanceLocations($('#app'),{language,translate:t}); enhanceDropdowns($('#app'));
}
function replaceSeedCopy(target, mapping) {
  for(const [field,values] of Object.entries(mapping))for(const [old,value] of Object.entries(values)){
    if(languages.some(locale=>translate(old,locale)===target[field]))target[field]=t(value);
  }
}
// Only recognized app-provided defaults follow the interface language.
// Custom trip names, places, notes, and imported hours are never translated.
function relocalizeSeedFields(target, seed, next, fields) {
  for(const field of fields) {
    const source=seed[field];
    if(typeof source==='string' && languages.some(locale=>translate(source,locale)===target[field])) target[field]=translate(source,next);
  }
}
function syncSeedLanguage() {
  replaceSeedCopy(trip,{"title": {"Our next little adventure": "My trip"}, "tagline": {"Good places. Better company.": ""}});
  relocalizeSeedFields(trip,{title:'My trip',tagline:''},language,['title','tagline']);
  if(trip.id==='kyoto-demo') {
    const oldSample={"A little Kyoto escape": "Kyoto itinerary", "Slow mornings, hidden tea houses, and a little getting lost together.": "", "Alex, Jamie, Sam & you": "Alex, Jamie, Sam", "A quiet morning in Higashiyama": "Higashiyama", "Wander the little lanes of Ninenzaka. Take it slow and leave room for a coffee stop.": "Walk through Ninenzaka.", "A taste of Nishiki Market": "Nishiki Market", "Meet at the west entrance. Pick a few things to share and follow whatever smells good.": "Meet at the west entrance.", "Tea, with nowhere to rush": "Tea in Gion", "Find a cozy tea house, write a postcard, and watch the afternoon go by.": "", "Under the bamboo canopy": "Arashiyama Bamboo Forest", "An early start for a peaceful walk. Bring a light layer.": "Bring a light layer.", "Follow the vermilion gates": "Fushimi Inari Taisha", "Walk as far up the hillside as we feel like. Comfortable shoes recommended.": "Wear comfortable shoes.", "A day with the deer": "Nara Park", "A relaxed day trip to Nara. Decide on the train together the evening before.": "Choose a train the evening before.", "One last coffee": "Coffee at Kyoto Station", "Swap favorite moments and plan the next little escape.": ""};
    replaceSeedCopy(trip,{title:oldSample,tagline:oldSample,travelers:oldSample});
    for(const activity of trip.activities)replaceSeedCopy(activity,{title:oldSample,notes:oldSample});
    const sample=demoTrip();
    relocalizeSeedFields(trip,sample,language,['title','tagline','travelers']);
    for(const activity of trip.activities) {
      const original=sample.activities.find(item=>item.id===activity.id);
      if(original)relocalizeSeedFields(activity,original,language,['title','place','notes']);
    }
  }
  trip.language=language;
}
function changeLanguage(next) {
  if (!languages.includes(next)) return;
  // Preserve unsaved text when changing interface language.
  const form = $('#setup-form') || $('#details-form');
  const values = form ? Object.fromEntries(new FormData(form)) : null;
  if(values){relocalizeSeedFields(values,{title:'My trip',tagline:''},next,['title','tagline']);if(trip.id==='kyoto-demo'&&form.id==='details-form')relocalizeSeedFields(values,demoTrip(),next,['title','tagline','travelers']);}
  language = next;
  try { localStorage.setItem('travel-now:language',language); } catch {}
  syncSeedLanguage();
  if (trip.destination) save();
  render();
  arrivalGuidance.updateLanguage(t);
  localizeUI($('#dialog'),language);
  if(lastNotice)$('#toast').textContent=t(lastNotice);
  if (values) { const current=$(`#${form.id}`); if(current) for(const [name,value] of Object.entries(values)){const control=current.elements.namedItem(name);if(control){control.value=value;if(control.tagName==='SELECT')control.dispatchEvent(new Event('change',{bubbles:true}));}} }
}
const tourSteps = [
  ['details','details','Start with the essentials','Set your destination, dates, travelers, and timezone here. You can change these any time.'],
  ['activities','itinerary','Build each day','Add a place or activity. Include optional times, a photo, notes, and a map link. Drag cards or use Move up and Move down to reorder.'],
  ['themes','styles','Themes & styles','Choose a layout, filter colors, then adjust your palette.'],
  ['preview','itinerary','Preview slides','Preview the cover and daily slides. Busy days split into multiple pages automatically.'],
  ['export','itinerary','Share it, or keep editing','Send the HTML slides to friends. Save JSON to import and edit later, or download both as a ZIP. Private notes stay out of shared slides.'],
];
function startTour() { tourStep=0;showTourStep(); }
function showTourStep() { tab=tourSteps[tourStep][1];render();const anchor=$(`[data-tour="${tourSteps[tourStep][0]}"]`);anchor?.scrollIntoView({block:'center',behavior:'instant'});paintTour();$('#tour-panel [data-action="tour-next"]')?.focus({preventScroll:true}); }
function stopTour(focus=true) { tourStep=-1;$('#tour-panel')?.remove();$('#tour-highlight')?.remove();if(focus)$('[data-tour="details"]')?.focus({preventScroll:true}); }
function paintTour() {
  $('#tour-panel')?.remove();$('#tour-highlight')?.remove();
  if(tourStep<0)return;
  const [target,,title,description]=tourSteps[tourStep], anchor=$(`[data-tour="${target}"]`);
  if(!anchor)return;
  const panel=document.createElement('section');panel.id='tour-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','false');panel.setAttribute('aria-labelledby','tour-title');
  panel.innerHTML=`<div class="tour-top"><span>${e(t('A quick tour'))} · ${e(t(`${tourStep+1} of ${tourSteps.length}`))}</span>${btn('tour-close',icon('close'),'icon-button',`aria-label="${e(t('Skip tour'))}"`)}</div><h2 id="tour-title">${e(t(title))}</h2><p>${e(t(description))}</p><div class="tour-footer">${btn('tour-back',t('Back'),'quiet',tourStep===0?'disabled':'')}${btn('tour-next',t(tourStep===tourSteps.length-1?'Got it':'Next'),'primary')}</div>`;
  document.body.append(panel);
  const highlight=document.createElement('div');highlight.id='tour-highlight';document.body.append(highlight);
  positionTour();
}
function positionTour() {
  if(tourStep<0)return;
  const panel=$('#tour-panel'),highlight=$('#tour-highlight'),anchor=$(`[data-tour="${tourSteps[tourStep][0]}"]`);
  if(!panel||!highlight||!anchor)return;
  const rect=anchor.getBoundingClientRect(), box=panel.getBoundingClientRect();
  panel.style.left=`${Math.max(12,Math.min(innerWidth-box.width-12,rect.left))}px`;
  const top=rect.bottom+12+box.height<=innerHeight-12?rect.bottom+12:rect.top-box.height-12;
  panel.style.top=`${Math.max(12,Math.min(innerHeight-box.height-12,top))}px`;
  highlight.style.cssText=`left:${rect.left-4}px;top:${rect.top-4}px;width:${rect.width+8}px;height:${rect.height+8}px`;
}
addEventListener('resize',positionTour);
addEventListener('scroll',positionTour,{passive:true});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&tourStep>=0){event.preventDefault();stopTour();}});
function notify(message) { lastNotice=message; $('#toast').textContent = t(message); $('#toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 4500); }
function save() {
  try { localStorage.setItem(key, JSON.stringify(trip)); saveState = 'Saved on this device'; }
  catch { saveState = 'Not saved — download a JSON backup'; notify('Device storage is full or unavailable. Download JSON to keep your changes.'); }
}
function commit(next, message) { try { const valid = validateTrip(next); undoTrip = trip.destination ? structuredClone(trip) : undefined; trip = valid; save(); render(); arrivalGuidance.resumeIfReady(); if (message) notify(message); return true; } catch (err) { notify(err.message); return false; } }
function render() {
  closeDropdowns();
  syncSeedLanguage();
  document.documentElement.lang = language;
  if (creating || !trip.destination) { renderWelcome(); return; }
  const days = datesBetween(trip.startDate, trip.endDate), theme = themeFor(trip);
  if (!days.includes(selectedDay)) selectedDay = days[0];
  const items = activitiesForDay(trip,selectedDay);
  document.title = `${trip.title} · Tripfold`;
  $('#app').innerHTML = `<header class="topbar editor-topbar"><a class="brand" href="#" data-action="home">${icon('compass')}<span>Trip<span class="brand-light">fold</span><span class="brand-period">.</span></span></a><div class="top-actions">${languageControl()}${btn('new',icon('plus'),'quiet','aria-label="New trip"')}<span class="save-state">${icon('check')}${e(saveState)}</span>${btn('import', `${icon('upload')}<span>Import trip</span>`, 'quiet')}${btn('share', `${icon('download')}<span class="desktop-label">Export & share</span><span class="mobile-label">Export</span>`, 'primary','data-tour="export"')}${btn('mobile-tools','More','quiet mobile-tools-button','aria-haspopup="dialog"')}</div></header>
  <div class="workspace"><aside class="sidebar"><div class="side-top">${btn('new', `${icon('plus')} New trip`, 'new-trip')}</div><div class="current-trip"><strong>${e(trip.title)}</strong><span>${e(trip.destination)} · ${days.length} ${days.length === 1 ? 'day' : 'days'}</span></div><nav aria-label="Trip sections">${[['itinerary','calendar','Itinerary'],['styles','palette','Themes & styles'],['details','settings','Trip details']].map(([id, ic, label]) => `<button data-action="tab" data-tab="${id}" class="nav-item ${tab === id ? 'active' : ''}" ${tab === id ? 'aria-current="page"' : ''}>${icon(ic)}${label}${id === 'styles' ? '<span class="count">27</span>' : ''}</button>`).join('')}</nav><div class="days-nav">${days.map((date, i) => `<button data-action="day" data-date="${date}" class="day-item ${date === selectedDay && tab === 'itinerary' ? 'active' : ''}"><span class="day-number">${String(i+1).padStart(2,'0')}</span><span><strong>${dateLabel(date, { weekday: 'long' })}</strong><small>${dateLabel(date)}</small></span><span class="day-count">${trip.activities.filter(a => a.date === date).length}</span></button>`).join('')}</div></aside>
  <main><div class="page-heading"><div><h1>${e(trip.title)}</h1><div class="trip-meta"><span>${icon('calendar')}${dateLabel(trip.startDate)} – ${dateLabel(trip.endDate, { month: 'short', day: 'numeric', year: 'numeric' })}</span>${trip.travelers?`<span data-user-content>${icon('group')}${e(trip.travelers)}</span>`:''}</div></div>${btn('preview', `${icon('play')}<span class="desktop-label">Preview slides</span><span class="mobile-label">Preview</span>`, 'outline','data-tour="preview"')}</div>
  ${trip.id === 'kyoto-demo' ? `<div class="example-notice"><span class="mobile-label">Example trip</span><span class="desktop-label">This is the Kyoto example, not a destination requirement.</span>${btn('new','Start your own trip','text-button')}</div>` : ''}
  <div class="hero-banner" ${safeImage(trip.coverImage) ? `style="background-image:linear-gradient(90deg,#1a271bbd,#1a271b15),url('${safeImage(trip.coverImage)}')"` : ''}><div><h2 data-user-content>${e(trip.destination)}</h2>${trip.tagline?`<p data-user-content>${e(trip.tagline)}</p>`:''}</div>${btn('cover', `${icon('palette')} Change cover`, 'cover-button')}</div>
  <div class="theme-toolbar"><span>${icon('palette')}<span>Theme</span><strong>${e(theme.name)}</strong></span>${btn('styles','Choose a theme','outline')}</div>
  <div class="section-tabs" role="tablist" aria-label="Editor sections">${[['itinerary','Itinerary'],['styles','Themes & styles'],['details','Trip details']].map(([id,label]) => `<button id="tab-${id}" role="tab" aria-controls="editor-panel" data-tour="${id==='styles'?'themes':id}" aria-selected="${tab === id}" data-action="tab" data-tab="${id}" class="${tab === id ? 'selected' : ''}">${label}</button>`).join('')}<span>${trip.activities.length} activities planned</span></div>
  ${tab==='itinerary' ? mobileDays(days) : ''}
  <section id="editor-panel" class="editor-panel" role="tabpanel" tabindex="-1" aria-labelledby="tab-${tab}">${tab === 'itinerary' ? `<div class="editor-grid"><section class="itinerary"><div class="section-heading"><div><span class="overline">DAY ${String(days.indexOf(selectedDay)+1).padStart(2,'0')}</span><h2>${dateLabel(selectedDay, { weekday:'long', month:'long', day:'numeric' })}</h2></div>${btn('add', `${icon('plus')} Add activity`, 'primary','data-tour="activities"')}</div><div class="activity-order-control"><label><span>Sort</span><select name="activityOrder"><option value="time" ${trip.activityOrder!=='manual'?'selected':''}>By time</option><option value="manual" ${trip.activityOrder==='manual'?'selected':''}>Manual order</option></select></label></div><div class="activity-list">${items.length ? items.map((a,i) => activityCard(a,i,items.length)).join('') : `<div class="empty-state"><h3>No activities yet</h3>${btn('add', 'Add activity', 'outline')}</div>`}</div>${btn('add', `${icon('plus')} Add activity`, 'add-more')}<div class="itinerary-foot"><span>Drag to reorder · All times in ${e(trip.timezone)}</span>${undoTrip ? btn('undo','Undo last change','text-button') : ''}</div></section>${previewPanel(theme)}</div>` : tab === 'styles' ? stylesPanel() : detailsPanel()}</section>
  </main></div>`;
  localizeUI($('#app'), language);
  enhanceLocations($('#app'),{language,translate:t}); enhanceDropdowns($('#app'));
  if (tab === 'itinerary') updatePreview();
  paintTour();
}
function mobileDays(days) {
  return `<nav class="mobile-days" aria-label="Trip days">${days.map((date,i)=>btn('day',`<span>${e(t(`Day ${i+1}`))}</span><strong>${e(dateLabel(date))}</strong>`,date===selectedDay?'active':'',`data-date="${date}" ${date===selectedDay?'aria-current="date"':''}`)).join('')}</nav>`;
}
function navigate(next) {
  if(!['itinerary','styles','details'].includes(next))return;
  tab=next;render();
  const panel=$('#editor-panel');
  panel?.scrollIntoView({block:'start',behavior:'instant'});
  panel?.focus({preventScroll:true});
}
function mobileTools() {
  showDialog(`${dialogHead('Trip tools')}<div class="mobile-tools-content">${languageControl()}${btn('preview','Preview slides','outline')}${btn('cover','Change cover','outline')}${btn('import','Import trip','outline')}${btn('new','New trip','outline')}<p class="muted">${e(t(saveState))}</p></div>`,'mobile-tools-dialog');
}
function activityCard(a, i, count) {
  return `<article class="activity-card" draggable="true" data-id="${e(a.id)}"><div class="activity-time"><span>${e(a.startTime || 'Anytime')}</span><span class="timeline-dot"></span></div><div class="activity-body"><div class="activity-top"><span class="category category-${a.category === 'Food & drink' ? 'food' : a.category === 'Free time' ? 'free' : 'explore'}">${icon(a.category === 'Food & drink' ? 'coffee' : a.category === 'Free time' ? 'leaf' : 'pin')}${e(a.category)}</span><span class="status ${a.status.toLowerCase()}">${e(a.status)}</span></div><h3>${e(a.title)}</h3><a class="place-link" ${activityMapUrl(a) ? `href="${e(activityMapUrl(a))}"` : 'aria-disabled="true"'} target="_blank" rel="noopener noreferrer">${icon('pin')}${e(a.place || a.title)}</a><span class="map-kind">${e(t(mapLinkInfo(a).label))}</span><p>${e(a.notes)}</p>${renderHours(a.openingHours,language,{collapsible:true})}<div class="card-bottom">${btn('edit','Edit activity','text-button',`data-id="${e(a.id)}"`)}<div class="card-tools">${btn('move-up','Move up','small-button',`data-id="${e(a.id)}" ${i === 0 ? 'disabled' : ''}`)}${btn('move-down','Move down','small-button',`data-id="${e(a.id)}" ${i === count-1 ? 'disabled' : ''}`)}${btn('duplicate','Duplicate','small-button',`data-id="${e(a.id)}"`)}${btn('delete','Delete activity','small-button danger',`data-id="${e(a.id)}"`)}<span title="Drag to reorder">${icon('grip')}</span></div></div></div>${safeImage(a.image) ? `<img class="activity-photo" src="${e(a.image)}" alt="${e(a.category)} inspiration" loading="lazy">` : ''}</article>`;
}
function previewPanel(theme) {
  return `<aside class="preview-panel"><div class="preview-heading"><span class="live-label">Live preview</span></div><div class="mini-preview"><iframe id="mini-frame" title="Live slide preview" sandbox=""></iframe></div><div class="preview-controls">${btn('prev-slide','Previous','small-button')}<span id="slide-count"></span>${btn('next-slide','Next','small-button')}</div><div class="theme-summary"><span class="theme-swatch" style="background:${theme.background};border-color:${theme.ink}"></span><div><strong>${e(theme.name)}</strong></div>${btn('styles','Change','text-button')}</div>${btn('preview', `${icon('play')} Open full preview`, 'outline full-width')}</aside>`;
}
function updatePreview() {
  const slides = slidesFor(trip); selectedSlide = Math.max(0, Math.min(selectedSlide, slides.length - 1));
  let html = renderDeck(trip, { language });
  html = html.replace('</head>', `<style>body{background:transparent}.slide{display:none;width:100%;min-height:680px;margin:0;border-radius:0}#slide-${selectedSlide}{display:block}.deck-nav{display:none}</style><base href="${e(location.href)}"></head>`);
  $('#mini-frame').srcdoc = html; $('#slide-count').textContent = `${selectedSlide + 1} / ${slides.length}`;
}
function themeThumbnail(theme) {
  // Keep the picker light on phones: never repeat a large uploaded data URI across every card.
  const photo=trip.coverImage?.startsWith('assets/') && safeImage(trip.coverImage) ? trip.coverImage : 'assets/activities/europe/garden.svg';
  const picture=`<img src="${e(photo)}" alt="" loading="lazy">`;
  const lines='<i></i><i></i><i></i>';
  const layouts={
    journal:`<span class="mini-heading">${e(t('Your text here'))}</span><div class="mini-timeline">${[1,2,3].map(n=>`<div><b>${String(n).padStart(2,'0')}</b><span>${lines}</span>${picture}</div>`).join('')}</div>`,
    editorial:`<span class="mini-heading">${e(t('Your text here'))}</span><div class="mini-lead">${picture}<span>${lines}</span></div><div class="mini-columns"><span>${lines}</span><span>${lines}</span></div>`,
    photo:`${picture}<span class="mini-heading">${e(t('Your text here'))}</span><div class="mini-photo-grid">${picture}${picture}${picture}</div>`,
    postcard:`${picture}<span class="mini-message"><strong>${e(t('Your text here'))}</strong>${lines}</span>`,
    scrapbook:`<span class="mini-heading">${e(t('Your text here'))}</span><div class="mini-scraps"><span>${picture}${lines}</span><span>${picture}${lines}</span></div>`,
    minimal:`<span class="mini-date">01<small>${e(t('Your text here'))}</small></span><div class="mini-agenda">${[1,2,3].map(()=>`<span>${lines}</span>`).join('')}${picture}</div>`,
  };
  return `<div class="theme-art theme-demo demo-${theme.layout}" style="--theme-bg:${theme.background};--theme-ink:${theme.ink};--theme-accent:${theme.accent};--theme-surface:${theme.surface}" aria-hidden="true">${layouts[theme.layout]}</div>`;
}
function stylesPanel() {
  const current=themeFor(trip), layout=themeLayouts.find(item=>item.id===current.layout);
  const stepNames=[['layout','Layout'],['palette','Color palette'],['adjust','Fine-tune']];
  const steps=`<nav class="theme-steps" aria-label="Theme settings">${stepNames.map(([id,label],i)=>btn('theme-step',`<b>${i+1}</b><span>${e(t(label))}</span>`,id===themeStep?'active':'',`data-step="${id}" ${id===themeStep?'aria-current="step"':''}`)).join('')}</nav>`;
  let content;
  if(themeStep==='layout'){
    content=`<h3 id="theme-step-title" tabindex="-1">Choose a layout</h3><div class="theme-grid layout-grid">${themeLayouts.map(item=>`<button type="button" data-action="theme-layout" data-layout="${item.id}" class="theme-card layout-card ${item.id===current.layout?'chosen':''}" aria-pressed="${item.id===current.layout}">${themeThumbnail({...current,layout:item.id})}<div class="theme-caption"><div><strong>${e(t(item.name))}</strong><small>${e(t(item.description))}</small></div>${item.id===current.layout?icon('check'):''}</div></button>`).join('')}</div>${btn('theme-step','Next: colors','primary','data-step="palette"')}`;
  }else if(themeStep==='palette'){
    const visible=themes.filter(item=>paletteMatches(item,colorFamily,colorTone));
    const filters=(items,action,selected)=>items.map(([id,label])=>{
      const available=action==='theme-family'||themes.some(item=>paletteMatches(item,colorFamily,id));
      return btn(action,e(t(label)),id===selected?'active':'',`data-value="${id}" aria-pressed="${id===selected}" ${available?'':'disabled'}`);
    }).join('');
    content=`<h3 id="theme-step-title" tabindex="-1">Choose colors</h3><div class="palette-filters"><fieldset><legend>Color family</legend><div class="filter-chips">${filters(colorFamilies,'theme-family',colorFamily)}</div></fieldset><fieldset><legend>Tone</legend><div class="filter-chips">${filters(colorTones,'theme-tone',colorTone)}</div></fieldset></div><div class="theme-grid palette-grid">${visible.map(item=>`<button type="button" data-action="theme" data-id="${item.id}" class="theme-card ${item.id===trip.themeId?'chosen':''}" aria-pressed="${item.id===trip.themeId}">${themeThumbnail({...item,layout:current.layout})}<div class="theme-caption"><div><strong>${e(t(item.name))}</strong><span class="palette-swatches" aria-hidden="true">${[item.background,item.ink,item.accent].map(color=>`<i style="background:${color}"></i>`).join('')}</span></div>${item.id===trip.themeId?icon('check'):''}</div></button>`).join('')}</div><div class="theme-step-actions">${btn('theme-step','Back to layout','outline','data-step="layout"')}${btn('theme-step','Next: fine-tune','primary','data-step="adjust"')}</div>`;
  }else{
    const contrast=textContrast(current.background,current.ink);
    content=`<h3 id="theme-step-title" tabindex="-1">Fine-tune colors</h3><div class="theme-adjust"><div class="adjust-preview">${themeThumbnail(current)}</div><div class="color-controls">${[['background','Background color'],['ink','Text color'],['accent','Accent color']].map(([key,label])=>`<label class="color-control"><span>${e(t(label))}</span><input type="color" data-theme-color="${key}" value="${current[key]}"><code>${current[key].toUpperCase()}</code></label>`).join('')}<p class="contrast-note ${contrast<4.5?'low-contrast':''}" role="status"><span>Text contrast</span>: ${contrast.toFixed(1)}:1${contrast<4.5?` · ${e(t('Increase contrast for easier reading.'))}`:''}</p>${btn('theme-reset','Reset colors','outline',trip.customColors?'':'disabled')}</div></div><div class="theme-step-actions">${btn('theme-step','Back to colors','outline','data-step="palette"')}${btn('preview','Preview slides','primary')}</div>`;
  }
  return `<section class="styles-section"><div class="section-heading"><div><h2>Choose a theme</h2></div></div><div class="theme-selection"><span><span>${e(t(layout.name))}${trip.customColors?` · ${e(t('Custom colors'))}`:''}</span><strong>${e(t(current.name))}</strong></span>${btn('preview','Preview slides','outline')}</div>${steps}<div class="theme-step-panel">${content}</div></section>`;
}
function showThemeStep(step){
  if(!['layout','palette','adjust'].includes(step))return;
  themeStep=step;render();$('#theme-step-title')?.focus({preventScroll:true});
  $('#theme-step-title')?.scrollIntoView({block:'nearest',behavior:'instant'});
}
function field(label, name, value, type = 'text', attrs = '') { return `<label>${label}<input name="${name}" type="${type}" value="${e(value)}" ${attrs}></label>`; }
function detailsPanel() {
  return `<section class="details-section"><div><h2>Trip details</h2>${btn('cover','Change cover','outline')}</div><form id="details-form"><div class="form-grid">${field('Trip name','title',trip.title,'text','required maxlength="120"')}${field('Destination','destination',trip.destination,'text','required maxlength="120" list="destinations"')}<datalist id="destinations">${options(destinations,'')}</datalist>${field('Start date','startDate',trip.startDate,'date','required')}${field('End date','endDate',trip.endDate,'date','required')}${field('Travelers','travelers',trip.travelers,'text','maxlength="250"')}${field('Timezone','timezone',trip.timezone,'text','required list="timezones"')}<datalist id="timezones">${options(['UTC','Asia/Taipei','Asia/Hong_Kong','Asia/Tokyo','Asia/Seoul','America/New_York','America/Los_Angeles','Asia/Shanghai','Europe/Paris','Europe/Madrid','Europe/Berlin','Asia/Bangkok','Europe/London'],'')}</datalist><label class="span-two">Description<textarea name="tagline" maxlength="500" rows="3">${e(trip.tagline)}</textarea></label></div><p class="form-hint location-help" role="status">Choose a city to fill its timezone automatically.</p><p class="location-credit"><a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames · CC BY 4.0</a></p><p class="form-hint">Trips can be up to 90 days. Move activities before shortening dates that contain plans.</p><p class="form-error" role="alert"></p><button class="primary" type="submit">Save trip details</button></form></section>`;
}
function showDialog(html, className = '') { disposePhotoSearch();const d = $('#dialog'); d.className = className; d.innerHTML = html; localizeUI(d, language); enhanceDropdowns(d); disposePhotoSearch=enhancePhotoSearch(d,{translate:t,onSelect:(src,credit)=>setPickedPhoto(d.querySelector('form'),src,credit)}); d.showModal(); stopTour(false); }
const dialogHead = title => `<div class="dialog-heading"><div><h2>${title}</h2></div>${btn('close',icon('close'),'icon-button','aria-label="Close dialog"')}</div>`;
function timeField(label,name,value) {
  return `<div class="time-field">${field(label,name,value,'time','step="60"')}${btn('clear-time','Clear time','text-button',`data-field="${name}"`)}</div>`;
}
function seedEmptyTime(event) {
  const input=event.target;
  if(input.matches?.('#activity-form input[type="time"]')&&!input.value){input.value='00:00';input.setCustomValidity('');}
}
document.addEventListener('pointerdown',seedEmptyTime,true);
document.addEventListener('focusin',seedEmptyTime);
function activityDialog(id) {
  const a = trip.activities.find(a => a.id === id) || { id: uid(), title:'', place:'', date: selectedDay, startTime:'00:00', endTime:'', category:'Explore', status:'Tentative', notes:'', privateNotes:'', image:'', mapUrl:'', cost:null, currency:defaultCurrency(trip.destination) };
  showDialog(`${dialogHead(id ? 'Edit activity' : 'Add activity')}<form id="activity-form" data-id="${e(a.id)}"><div class="form-grid">${field('Activity name','title',a.title,'text','required maxlength="160" placeholder="Activity name"')}<label>Category<select name="category">${options(categories,a.category)}</select></label><label class="span-two">Place or destination<input name="place" id="place-input" value="${e(a.place)}" maxlength="250" list="places" placeholder="Enter a place, address, or keyword"><datalist id="places" data-user-content>${options([...new Set(trip.activities.map(a => a.place).filter(Boolean))],'')}</datalist><span class="form-hint">Search results may include similarly named places. Check the name and address, then paste that place’s share link below.</span></label><a id="map-preview" class="map-preview span-two" target="_blank" rel="noopener noreferrer" href="${e(mapsUrl(a.place || trip.destination,trip.destination))}">${icon('pin')} Check location in Google Maps</a><label class="span-two">Custom map link (optional)<input type="url" name="mapUrl" id="custom-map-input" value="${e(a.mapUrl)}" placeholder="https://www.google.com/maps/…"><span class="form-hint">A saved link takes priority over keyword search.</span></label>${field('Date','date',a.date,'date',`required min="${trip.startDate}" max="${trip.endDate}"`)}<label>Plan status<select name="status">${options(statuses,a.status)}</select></label>${timeField('Start time (optional)','startTime',a.startTime)}${timeField('End time (optional)','endTime',a.endTime)}<label class="span-two">Notes for everyone<textarea name="notes" rows="3" maxlength="3000">${e(a.notes)}</textarea></label>${field('Estimated cost (optional)','cost',a.cost ?? '','number','min="0" max="100000000" step="0.01"')}<label>Currency<select name="currency">${options(['JPY','KRW','USD','CNY','EUR','THB','SGD','GBP'],a.currency)}</select></label><label class="span-two">Private notes<textarea name="privateNotes" rows="2" maxlength="3000">${e(a.privateNotes)}</textarea><span class="form-hint">Excluded from shared HTML. Included in your editable JSON backup.</span></label>${openingHoursForm(a.openingHours)}<div class="span-two"><label>Activity photo</label>${photoPicker(a.image,a.photoCredit,a.place||trip.destination)}<input type="hidden" name="image" value="${e(a.image)}"></div></div><p class="form-error" role="alert"></p><div class="dialog-actions">${id ? btn('delete','Delete activity','danger',`data-id="${e(id)}"`) : '<span></span>'}<div>${btn('close','Cancel','quiet')}<button type="submit" class="primary">${id ? 'Save changes' : 'Add to itinerary'}</button></div></div></form>`);
  updateMapPreview();
}
function updateMapPreview() {
  const form=$('#activity-form'),link=$('#map-preview');if(!form||!link)return;
  const old=trip.activities.find(a=>a.id===form.dataset.id);
  const place=form.elements.place.value;
  const data={...(old?.place===place?old:{}),place,title:form.elements.title.value,mapUrl:form.elements.mapUrl.value};
  const info=mapLinkInfo(data);
  if(info.url){link.href=info.url;link.removeAttribute('aria-disabled');link.removeAttribute('tabindex');}
  else{link.removeAttribute('href');link.setAttribute('aria-disabled','true');link.setAttribute('tabindex','-1');}
  link.dataset.kind=info.kind;
  link.innerHTML=`${icon('pin')} ${e(t(info.label))}`;
}
function openingHoursForm(hours) {
  return `<details class="hours-editor span-two" ${hours?'open':''}><summary>Opening hours (optional)</summary><p class="form-hint">Paste published hours or import a saved JSON/HTML file. Nothing is fetched automatically; review the hours and source before saving.</p><label>Hours<textarea name="hoursText" rows="4" maxlength="6000" placeholder="Mon–Fri 10:00–18:00; closed on public holidays">${e(hours?.text||'')}</textarea></label><div class="form-grid">${field('Hours source URL (optional)','hoursSourceUrl',hours?.sourceUrl||'','url','maxlength="2048" placeholder="https://…"')}${field('Date you checked the hours (optional)','hoursCheckedAt',hours?.checkedAt||'','date')}</div><input type="hidden" name="hoursKind" value="${e(hours?.kind||'manual')}"><details class="hours-import"><summary>Import published hours</summary><label>Paste text or structured hours<textarea id="hours-import-content" rows="3" maxlength="100000" placeholder="Paste hours, schema.org JSON, or HTML containing JSON-LD"></textarea></label><div class="hours-import-actions">${btn('import-hours','Import into hours','outline')}<label class="hours-file-label">${icon('upload')}<span>Choose an hours file</span><input id="hours-import-file" type="file" accept=".json,.jsonld,.html,.htm,.txt,application/json,text/html,text/plain"></label></div><p class="form-hint">One place per import. Files up to 100 KB. Holiday hours can differ.</p></details><p id="hours-feedback" role="status"></p></details>`;
}
function applyHoursImport() {
  const form=$('#activity-form');if(!form)return;
  try {
    const hours=importHours($('#hours-import-content').value,{sourceUrl:form.elements.hoursSourceUrl.value,checkedAt:form.elements.hoursCheckedAt.value,language});
    if(!hours)throw new Error('Paste opening hours before importing.');
    form.elements.hoursText.value=hours.text;form.elements.hoursSourceUrl.value=hours.sourceUrl;form.elements.hoursCheckedAt.value=hours.checkedAt;form.elements.hoursKind.value=hours.kind;
    $('#hours-feedback').textContent=t('Hours imported. Review them before saving.');
  } catch(error){$('#hours-feedback').textContent=t(error.message);}
}
function artCards(region,category,selected) {
  return filterActivityArt(region,category).map(item=>`<button type="button" data-action="pick-photo" data-src="${item.src}" aria-label="${e(activityArtLabel(item,language))}" aria-pressed="${item.src===selected}" class="photo-option art-option ${item.src===selected?'chosen':''}"><img src="${item.src}" alt="" loading="lazy"><span>${e(activityArtLabel(item,language))}</span></button>`).join('');
}
function selectedPhoto(selected,credit) {
  if(!safeImage(selected))return `<span>${e(t('No photo selected.'))}</span>`;
  const art=getActivityArt(selected),photo=getDestinationPhoto(selected);
  return `<img src="${e(selected)}" alt=""><span>${e(photo?photoLabel(photo,language):art?activityArtLabel(art,language):credit?.title||t('Current photo'))}</span>${credit?`<a href="${e(credit.sourceUrl)}" target="_blank" rel="noopener noreferrer">${e(credit.license)} · ${e(t('Photo source'))}</a>`:''}`;
}
function destinationPhotoCards(query,selected) {
  const photos=filterDestinationPhotos(query);
  return photos.length ? photos.map(photo=>`<article class="destination-photo-card"><button type="button" data-action="pick-photo" data-src="${e(photo.src)}" aria-label="${e(photoLabel(photo,language))}" aria-pressed="${selected===photo.src}" class="photo-option ${selected===photo.src?'chosen':''}"><img src="${e(photo.thumbnail)}" alt="" loading="lazy" width="420" height="280"><span>${e(photoLabel(photo,language))}</span></button><a href="${e(photo.sourcePage)}" target="_blank" rel="noopener noreferrer" aria-label="${e(t('Photo source'))}: ${e(photoLabel(photo,language))}">CC0 · ${e(t('Photo source'))} ↗</a></article>`).join('') : `<div class="photo-empty"><p>${e(t('No matching built-in photos.'))}</p><button type="button" data-photo-action="switch-online" class="outline">${e(t('Search place photos'))}</button> <button type="button" data-photo-action="upload" class="quiet">${e(t('Upload photo'))}</button></div>`;
}
function destinationPhotoLibrary(selected) {
  return `<label><span class="sr-only">Search built-in photos</span><input type="search" id="destination-photo-search" placeholder="Search built-in photos" autocomplete="off"></label><div id="destination-photo-gallery" class="destination-photo-gallery">${destinationPhotoCards('',selected)}</div>`;
}
function photoPicker(selected,credit,query='') {
  const region=getActivityArt(selected)?.region||artworkRegionForDestination(trip.destination);
  return `<div class="photo-source-picker"><input type="hidden" name="photoCredit" value="${e(JSON.stringify(credit||null))}"><div id="selected-photo-preview" class="selected-photo-preview" aria-live="polite">${selectedPhoto(selected,credit)}</div><button type="button" data-action="pick-photo" data-src="" class="text-button">No photo</button><div class="photo-source-tabs" role="tablist" aria-label="Photo source">${[['upload','Upload photo'],['built-in','Built-in photos'],['online','Search place photos']].map(([id,label])=>`<button type="button" id="photo-tab-${id}" role="tab" data-photo-tab="${id}" aria-controls="photo-panel-${id}" aria-selected="${id==='upload'}" tabindex="${id==='upload'?0:-1}">${e(t(label))}</button>`).join('')}</div><section id="photo-panel-upload" data-photo-panel="upload" role="tabpanel" aria-labelledby="photo-tab-upload"><label class="upload-photo">${icon('upload')}<span>Choose a photo</span><input type="file" id="photo-upload" accept="image/jpeg,image/png,image/webp"></label><p class="form-hint">JPG, PNG or WebP · up to 10 MB</p></section><section id="photo-panel-built-in" data-photo-panel="built-in" role="tabpanel" aria-labelledby="photo-tab-built-in" hidden>${destinationPhotoLibrary(selected)}</section><section id="photo-panel-online" data-photo-panel="online" role="tabpanel" aria-labelledby="photo-tab-online" hidden><div class="photo-search-row"><label><span class="sr-only">Place name</span><input type="search" id="commons-photo-query" value="${e(query)}" maxlength="160" placeholder="Place name" autocomplete="off"></label><button type="button" class="primary" data-photo-action="search">Search</button></div><p class="form-hint">Wikimedia Commons · CC0 / Public domain · 1600px+</p><p id="commons-status" class="form-hint" role="status" aria-live="polite"></p><div id="commons-photo-results" class="destination-photo-gallery" aria-busy="false"></div><button type="button" id="commons-more" data-photo-action="more" class="outline" hidden>More results</button><section id="commons-photo-editor" class="commons-photo-editor" hidden><h3>Preview & crop</h3><p id="photo-crop-title" data-user-content></p><canvas id="photo-crop-canvas" aria-label="Photo crop preview"></canvas><label>Crop ratio<select id="photo-crop-ratio" data-crop-control><option value="0">Original</option><option value="1.7777777778">16:9</option><option value="1.3333333333">4:3</option><option value="1">1:1</option></select></label><div id="photo-crop-position" hidden><label>Horizontal position<input id="photo-crop-x" data-crop-control type="range" min="0" max="100" value="50"></label><label>Vertical position<input id="photo-crop-y" data-crop-control type="range" min="0" max="100" value="50"></label></div><p id="photo-crop-quality" class="form-error" role="status"></p><div class="dialog-actions"><button type="button" class="quiet" data-photo-action="cancel-crop">Cancel</button><button type="button" class="primary" id="commons-use" data-photo-action="use-photo">Use photo</button></div></section></section><p class="form-hint" id="photo-hint" role="status"></p></div><details class="illustration-library"><summary>Activity illustrations</summary><div class="form-grid art-filters"><label>Destination style<select id="art-region-filter"><option value="all" ${region==='all'?'selected':''}>All destinations</option>${artworkRegions.map(r=>`<option value="${r.id}" ${r.id===region?'selected':''}>${e(r.labels[language]||r.name)}</option>`).join('')}</select></label><label>Activity type<select id="art-category-filter"><option value="all">All activity types</option>${options(categories,'')}</select></label></div><div class="art-gallery" id="art-gallery">${artCards(region,'all',selected)}</div></details>`;
}
function setPickedPhoto(form,src,credit){
  if(!form?.isConnected||!$('#dialog').open)return;
  form.photoSelectionVersion=(form.photoSelectionVersion||0)+1;
  form.elements.image.value=src;form.elements.photoCredit.value=JSON.stringify(credit||null);
  form.querySelectorAll('.photo-option').forEach(el=>{el.classList.toggle('chosen',el.dataset.src===src);el.setAttribute('aria-pressed',String(el.dataset.src===src));});
  $('#photo-hint').textContent=t(src?'Photo selected.':'No photo selected.');
  $('#selected-photo-preview').innerHTML=selectedPhoto(src,credit);
}
function updateArtGallery() {
  const gallery=$('#art-gallery');if(!gallery)return;
  gallery.innerHTML=artCards($('#art-region-filter').value,$('#art-category-filter').value,gallery.closest('form').elements.image.value);
}
function shareDialog() {
  showDialog(`${dialogHead('Export & share')}<label class="check-label"><input type="checkbox" id="include-costs"> Include estimated costs in shared slides</label><div class="export-options">${btn('export-html',`${icon('play')}<span><strong>Shareable HTML slides</strong><small>One file, photos included. Opens offline in a browser.</small></span>`, 'export-option')}${btn('export-json',`${icon('settings')}<span><strong>Editable JSON backup</strong><small>Your complete trip, photos, style, and private notes.</small></span>`, 'export-option')}${btn('export-zip',`${icon('download')}<span><strong>Download the whole trip</strong><small>A ZIP with HTML slides, editable JSON, and instructions.</small></span>`, 'export-option')}</div><div class="privacy-note">${icon('leaf')}<p>Private notes never appear in HTML slides. JSON and ZIP backups contain private notes, so keep them for yourself.</p></div><p class="form-error" role="alert"></p>`,'share-dialog');
}
function previewDialog() {
  showDialog(`${dialogHead('Preview slides')}<iframe id="full-frame" title="Full trip slide presentation" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-modals"></iframe>`,'preview-dialog');
  $('#full-frame').srcdoc = renderDeck(trip, { language }).replace('</head>',`<base href="${e(location.href)}"></head>`);
}
function download(blob, filename) { const url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url; a.download=filename; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),30000); }
async function exportTrip(format, button) {
  button.disabled = true; const name = trip.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'our-trip';
  try {
    const portable = await portableTrip({...trip,language}), html = renderDeck(portable,{includeCosts:$('#include-costs')?.checked, language}), json=JSON.stringify(portable,null,2);
    if (format !== 'html' && new Blob([json]).size > 25 * 1024 * 1024) throw new Error('This backup exceeds the 25 MB import limit. Remove a few photos before exporting JSON or ZIP.');
    if(format==='html') download(new Blob([html],{type:'text/html'}),`${name}.html`);
    if(format==='json') download(new Blob([json],{type:'application/json'}),`${name}.json`);
    if(format==='zip') download(zipFiles({[`${name}.html`]:html,[`${name}.json`]:json,'READ-ME.txt':`TRIPFOLD\n\n${t('Open the HTML file in a browser. Photos work offline; map links need internet. Use Previous/Next or arrow keys to navigate. Print / PDF opens printing.')}\n\n${t('Import the JSON file in Tripfold to edit again. JSON contains private notes and costs; keep it private.')}\n`}),`${name}.zip`);
    notify('Your trip is ready to download.');
  } catch(err) { $('#dialog .form-error').textContent = t(err.message || 'Export failed. Please try again.'); }
  finally { button.disabled=false; }
}
function moveActivity(id, direction) {
  const activity=trip.activities.find(a=>a.id===id);if(!activity)return;
  const items=activitiesForDay(trip,activity.date),target=items[items.findIndex(a=>a.id===id)+direction];
  const next=target&&reorderActivity(trip,id,target.id);
  if(next)commit(next,'Activity order updated.');
}
document.addEventListener('click', event => {
  const b=event.target.closest('[data-action]'); if(!b)return; const action=b.dataset.action; event.preventDefault();
  if(action==='close') $('#dialog').close();
  if(action==='import-hours')applyHoursImport();
  if(action==='clear-time'){const form=$('#activity-form');if(form&&['startTime','endTime'].includes(b.dataset.field)){form.elements[b.dataset.field].value='';form.elements[b.dataset.field].setCustomValidity('');if(b.dataset.field==='startTime')form.elements.endTime.value='';}}
  if(action==='tab')navigate(b.dataset.tab);
  if(action==='home')navigate('itinerary');
  if(action==='day'){selectedDay=b.dataset.date;navigate('itinerary');}
  if(action==='styles')navigate('styles');
  if(action==='mobile-tools')mobileTools();
  if(action==='theme-step')showThemeStep(b.dataset.step);
  if(action==='theme-family'){colorFamily=b.dataset.value;colorTone='all';render();$(`[data-action="theme-family"][data-value="${colorFamily}"]`)?.focus({preventScroll:true});}
  if(action==='theme-tone'){colorTone=b.dataset.value;render();$(`[data-action="theme-tone"][data-value="${colorTone}"]`)?.focus({preventScroll:true});}
  if(action==='theme-layout'){if(commit({...trip,layoutId:b.dataset.layout}))showThemeStep('palette');}
  if(action==='theme-reset'){const {customColors,...next}=trip;commit(next);$('[data-theme-color="background"]')?.focus({preventScroll:true});}
  if(action==='theme'){const {customColors,...next}=trip;if(commit({...next,layoutId:themeFor(trip).layout,themeId:b.dataset.id},'Theme applied. Preview your slides to see it.'))$(`[data-action="theme"][data-id="${trip.themeId}"]`)?.focus({preventScroll:true});}
  if(action==='add')activityDialog();
  if(action==='edit')activityDialog(b.dataset.id);
  if(action==='duplicate'){const next=structuredClone(trip),i=next.activities.findIndex(a=>a.id===b.dataset.id);next.activities.splice(i+1,0,{...structuredClone(next.activities[i]),id:uid()});commit(next,'Activity duplicated.');}
  if(action==='delete'){const next={...trip,activities:trip.activities.filter(a=>a.id!==b.dataset.id)};if(commit(next,'Activity removed. You can undo this change.')){if($('#dialog').open)$('#dialog').close();$('[data-action="undo"]')?.focus({preventScroll:true});}}
  if(action==='undo'&&undoTrip){const previous=undoTrip;undoTrip=structuredClone(trip);trip=previous;save();render();notify('Last change undone.');}
  if(action==='move-up'||action==='move-down')moveActivity(b.dataset.id,action==='move-up'?-1:1);
  if(action==='prev-slide'||action==='next-slide'){selectedSlide+=action==='prev-slide'?-1:1;updatePreview();}
  if(action==='share')shareDialog();
  if(action==='preview')previewDialog();
  if(action.startsWith('export-'))exportTrip(action.slice(7),b);
  if(action==='import'){if($('#dialog').open)$('#dialog').close();$('#import-file').click();}
  if(action==='new')showDialog(`${dialogHead('New trip')}<p>Starting a new trip replaces the trip on this device. Download a JSON backup first if you’d like to keep it.</p><div class="dialog-actions">${btn('share','Back up current trip','outline')}${btn('confirm-new','Start a new trip','primary')}</div>`);
  if(action==='confirm-new'){creating=true;render();$('#dialog').close();}
  if(action==='cancel-create'){creating=false;render();}
  if(action==='demo'){const example=demoTrip();example.language=language;for(const field of ['title','tagline','travelers'])example[field]=t(example[field]);for(const a of example.activities)for(const field of ['title','place','notes'])a[field]=t(a[field]);creating=false;commit(example,'Your trip is ready.');}

  if(action==='tour-next'){if(tourStep===tourSteps.length-1)stopTour();else{tourStep++;showTourStep();}}
  if(action==='tour-back'){tourStep=Math.max(0,tourStep-1);showTourStep();}
  if(action==='tour-close')stopTour();
  if(action==='cover')showDialog(`${dialogHead('Choose your cover photo')}<form id="cover-form">${photoPicker(trip.coverImage,trip.coverPhotoCredit,trip.destination)}<input type="hidden" name="image" value="${e(trip.coverImage)}"><div class="dialog-actions"><span></span><button type="submit" class="primary">Save cover</button></div></form>`);
  if(action==='pick-photo')setPickedPhoto(b.closest('form'),b.dataset.src);
});
document.addEventListener('submit', event => {
  const form=event.target; if(!['activity-form','details-form','cover-form','setup-form'].includes(form.id))return;event.preventDefault();const data=Object.fromEntries(new FormData(form));
  try {
    if(form.id==='setup-form'){const next={...newTrip(),...data,language,coverImage:photoForDestination(data.destination)?.src || '',tagline:''};validateTrip(next);creating=false;tab='itinerary';commit(next,'Your trip is ready.');}
    if(form.id==='activity-form') {
      const original=trip.activities.find(a=>a.id===form.dataset.id);
      const activity={...original,...data,photoCredit:JSON.parse(data.photoCredit||'null'),id:form.dataset.id,cost:data.cost===''?null:Number(data.cost)}, next=structuredClone(trip),index=next.activities.findIndex(a=>a.id===activity.id);
      activity.openingHours=normalizeHours({text:data.hoursText,sourceUrl:data.hoursSourceUrl,checkedAt:data.hoursCheckedAt,kind:data.hoursKind});
      if(original?.place!==data.place){delete activity.googlePlaceId;delete activity.coordinates;delete activity.placeAddress;}
      if(index===-1)next.activities.push(activity);else next.activities[index]=activity;
      validateTrip(next);selectedDay=activity.date;commit(next,'Activity saved.');$('#dialog').close();
    }
    if(form.id==='details-form'){const next={...trip,...data};validateTrip(next);commit(next,'Trip details saved.');}
    if(form.id==='cover-form'){if(commit({...trip,coverImage:data.image,coverPhotoCredit:JSON.parse(data.photoCredit||'null')},'Your new cover is ready.'))$('#dialog').close();}
  } catch(err){form.querySelector('.form-error').textContent=t(err.message);}
});
document.addEventListener('invalid',event=>{if(event.target.setCustomValidity)event.target.setCustomValidity(t('Please check this field.'));},true);
document.addEventListener('input',event=>{event.target.setCustomValidity?.('');if(event.target.id==='destination-photo-search'){$('#destination-photo-gallery').innerHTML=destinationPhotoCards(event.target.value,event.target.closest('form').elements.image.value);}if(event.target.name==='hoursText')$('#activity-form').elements.hoursKind.value='manual';if(['place','title','mapUrl'].includes(event.target.name))updateMapPreview();});
document.addEventListener('change',async event=>{
  if(event.target.name==='activityOrder'){
    const activityOrder=event.target.value;
    const next={...trip,activities:activityOrder==='manual'?orderedActivities(trip):trip.activities,activityOrder};
    if(commit(next))$('[name="activityOrder"]')?.parentElement.querySelector('[role="combobox"]')?.focus({preventScroll:true});
    return;
  }
  if(event.target.matches('[data-theme-color]')){
    const field=event.target.dataset.themeColor,current=themeFor(trip);
    if(!['background','ink','accent'].includes(field))return;
    const customColors={background:current.background,ink:current.ink,accent:current.accent,[field]:event.target.value};
    if(commit({...trip,customColors}))$(`[data-theme-color="${field}"]`)?.focus({preventScroll:true});
    return;
  }
  if(['art-region-filter','art-category-filter'].includes(event.target.id)){updateArtGallery();return;}
  if(event.target.name==='language'){changeLanguage(event.target.value);return;}
  if(event.target.id==='hours-import-file'){const file=event.target.files[0];if(!file)return;try{if(file.size>100000)throw new Error('Paste opening hours or a JSON/HTML file smaller than 100 KB.');$('#hours-import-content').value=await file.text();applyHoursImport();}catch(error){$('#hours-feedback').textContent=t(error.message);}return;}
  if(event.target.id==='photo-upload') {
    const file=event.target.files[0];if(!file)return;
    const form=event.target.closest('form'),field=event.target;
    const version=form.photoSelectionVersion=(form.photoSelectionVersion||0)+1;
    let bitmap;
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw new Error('Choose a JPG, PNG, or WebP under 10 MB.');
      bitmap=await decodePhoto(file);const src=encodePhoto(bitmap);
      if(field.isConnected&&field.files[0]===file&&form.photoSelectionVersion===version)setPickedPhoto(form,src);
    }catch(err){notify(err.message);}finally{bitmap?.close();}
  }
  if(event.target.id==='import-file') {
    const file=event.target.files[0];event.target.value='';if(!file)return;
    try{if(file.size>25*1024*1024)throw new Error('Choose a JSON file smaller than 25 MB.');const imported=validateTrip(JSON.parse(await file.text()));showDialog(`${dialogHead('Import this trip?')}<p><strong data-user-content>${e(imported.title)}</strong><br>${dateLabel(imported.startDate)} – ${dateLabel(imported.endDate)} · ${imported.activities.length} activities</p><p class="muted">This replaces the current trip on this device. You can undo the import from the itinerary.</p><div class="dialog-actions">${btn('close','Cancel','quiet')}<button class="primary" id="confirm-import">Import trip</button></div>`);$('#confirm-import').onclick=()=>{creating=false;language=imported.language;try{localStorage.setItem('travel-now:language',language);}catch{}selectedDay=imported.startDate;tab='itinerary';$('#dialog').close();commit(imported,'Your trip is ready to edit.');};}catch(err){notify(err instanceof SyntaxError?'This file is not valid JSON.':err.message);}
  }
});
document.addEventListener('dragstart',event=>{const card=event.target.closest('.activity-card');if(card){dragId=card.dataset.id;event.dataTransfer.setData('text/plain',dragId);event.dataTransfer.effectAllowed='move';card.classList.add('dragging');}});
document.addEventListener('dragover',event=>{if(event.target.closest('.activity-card'))event.preventDefault();});
document.addEventListener('drop',event=>{const card=event.target.closest('.activity-card');if(!card||!dragId||card.dataset.id===dragId)return;event.preventDefault();const next=reorderActivity(trip,dragId,card.dataset.id);if(next)commit(next,'Activity order updated.');dragId=null;});
document.addEventListener('dragend',()=>{dragId=null;document.querySelectorAll('.dragging').forEach(el=>el.classList.remove('dragging'));});
$('#dialog').addEventListener('close',()=>disposePhotoSearch());
$('#dialog').addEventListener('click',event=>{if(event.target===$('#dialog')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.target.close();}});
let guidanceStorage;
try { guidanceStorage = document.defaultView.sessionStorage; } catch {}
const arrivalGuidance = createArrivalGuidance({ document, storage:guidanceStorage, translate:t, isReady:()=>!creating && Boolean(trip.destination), onStart:startTour });
render();
arrivalGuidance.offer();

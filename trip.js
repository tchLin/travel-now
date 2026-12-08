import { daisyPalettes } from './daisyui-palettes.js';
import { normalizePhotoCredit } from './commons-photos.js';
import { getActivityArt } from './activity-art.js';
import { getDestinationPhoto } from './destination-photos.js';
import { normalizeHours } from './opening-hours.js';
import { safeMapUrl, validPlaceId, validCoordinates } from './places.js';
export const destinations = ['Japan', 'Korea', 'US', 'China', 'France', 'Spain', 'Germany', 'Southeast Asia', 'Europe'];
const names = [
  ['Yellow & Pink', 'Cream & Green', 'Cobalt Blue'],
  ['Orange & Black', 'Charcoal & Pink', 'Black & White'],
  ['Red & White', 'Lime & Ink', 'Cyan & Navy'],
  ['Violet & Cream', 'Indigo & Neon', 'White & Blue'],
  ['Pink & Burgundy', 'Ultraviolet', 'Navy & Gold'],
  ['Terracotta', 'Emerald', 'Silver & Black'],
  ['Black & Green', 'Chocolate & Orange', 'Peach & Blue'],
  ['Teal & Coral', 'Yellow & Black', 'Rose & Navy'],
  ['Paper & Vermilion', 'Lilac & Purple', 'Ice & Blue'],
];
// background, text, accent, optional card surface. IDs stay stable for saved trips.
const palettes = [
  daisyPalettes.cyberpunk, ['#f2eee2','#253b28','#3e8b50'], ['#1642db','#ffffff','#f5e642'],
  ['#ff6b26','#21130c','#182d9d'], daisyPalettes.dracula, ['#111111','#ffffff','#b9ff52'],
  ['#c92132','#ffffff','#ffd652'], ['#cafa35','#16220a','#5a2bd1'], ['#27d9df','#092e48','#d02c72'],
  ['#542cb1','#fff8dc','#ffbf47'], daisyPalettes.synthwave, ['#ffffff','#141414','#1642db'],
  ['#f7a9cf','#510f33','#b91c5c'], ['#38126b','#ffffff','#c2ff53'], ['#10263f','#fff5de','#e7b85a'],
  ['#a53b26','#fff7e9','#f8cf82'], ['#00634b','#ffffff','#a9f252'], ['#e7e9ed','#17191c','#4a5c79'],
  daisyPalettes.forest, ['#322018','#fff0da','#ff9b51'], ['#ffc69c','#15335c','#2155d9'],
  ['#063f46','#f4ffff','#ff886f'], ['#ffda22','#151515','#c51f35'], ['#f8dae3','#182b53','#b51856'],
  ['#f5f0e4','#172d45','#bd3927'], ['#c9b7f5','#321269','#7624d8'], ['#def8ff','#0b3260','#006dc2'],
];
export const themeLayouts = [
  { id:'journal', name:'Timeline journal', description:'Follow the day in time order, with notes and generous side images.' },
  { id:'editorial', name:'Editorial spread', description:'A lead story with a large photograph, followed by smaller stories.' },
  { id:'photo', name:'Photo story', description:'Image-first cards with short captions and a panoramic cover.' },
  { id:'postcard', name:'Postcards', description:'Framed scenes with alternating pictures and messages.' },
  { id:'scrapbook', name:'Scrapbook', description:'Layered paper, tilted photographs, and handwritten-style headings.' },
  { id:'minimal', name:'Minimal itinerary', description:'A bold date column and clean, compact activity lists.' },
];
export const themes = names.flatMap((group, i) => group.map((name, j) => ({ id: `theme-${i * 3 + j}`, name, background: palettes[i * 3 + j][0], ink: palettes[i * 3 + j][1], accent: palettes[i * 3 + j][2], surface: palettes[i * 3 + j][3] || palettes[i * 3 + j][0], layout: themeLayouts[(i * 3 + j) % themeLayouts.length].id })));
export const categories = ['Explore', 'Food & drink', 'Stay', 'Transport', 'Free time'];
export const statuses = ['Confirmed', 'Tentative', 'Optional'];
export const uid = () => globalThis.crypto.randomUUID();
export const themeFor = value => {
  const trip=typeof value==='object' && value ? value : {themeId:value};
  const base=themes.find(t=>t.id===trip.themeId) || themes[1];
  return {...base,layout:trip.layoutId || base.layout,...trip.customColors,
    surface:trip.customColors?.background || base.surface};
};
export function datesBetween(start, end) {
  const a = Date.parse(start + 'T12:00:00Z'), b = Date.parse(end + 'T12:00:00Z');
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a || (b - a) / 86400000 > 89) return [];
  return Array.from({ length: Math.round((b - a) / 86400000) + 1 }, (_, i) => new Date(a + i * 86400000).toISOString().slice(0, 10));
}
export function dateLabel(date, options = { month: 'short', day: 'numeric' }, language = 'en') {
  return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : language, { ...options, timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'));
}
// Activity times are wall-clock values in the trip timezone, not timestamps.
export function timeLabel(value, language = 'en') {
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(value || ''))return '';
  const [hours,minutes]=value.split(':').map(Number);
  return new Intl.DateTimeFormat(language==='en'?'en-US':language,{
    timeZone:'UTC',minute:'2-digit',...(language==='en'?{hour:'numeric',hour12:true}:{hour:'2-digit',hourCycle:'h23'})
  }).format(new Date(Date.UTC(2000,0,1,hours,minutes))).replace(/[\u202f\u00a0]/g,' ');
}
export { mapsUrl } from './places.js';
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function safeUrl(value) {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; } catch { return ''; }
}
export function safeImage(value) {
  return typeof value === 'string' && (getDestinationPhoto(value) || getActivityArt(value)?.src === value || getActivityArt(value)?.rasterSrc === value || /^assets\/(japan|food|temple)\.jpg$/.test(value) || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) ? value : '';
}
const dateValid = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d;
function string(value, name, max = 500, required = false) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw new Error(`Check ${name}: ${required ? 'a non-empty' : 'a'} text value of up to ${max} characters is required.`);
  return value;
}
export function validateTrip(input) {
  if (!input || input.schemaVersion !== 1) throw new Error('This file needs Travel Now schemaVersion 1.');
  if (input.language && !['en','zh-CN','zh-TW'].includes(input.language)) throw new Error('Choose a supported language.');
  if (!dateValid(input.startDate) || !dateValid(input.endDate) || !datesBetween(input.startDate, input.endDate).length) throw new Error('Choose a valid trip date range of 1–90 days.');
  if (!themes.some(t => t.id === input.themeId)) throw new Error('Choose one of the 27 supported styles.');
  if (input.layoutId != null && !themeLayouts.some(layout=>layout.id===input.layoutId)) throw new Error('Choose a supported layout.');
  if (input.activityOrder != null && !['time','manual'].includes(input.activityOrder)) throw new Error('Choose a supported activity order.');
  let customColors;
  if(input.customColors != null){
    customColors={};
    for(const key of ['background','ink','accent']){
      const color=input.customColors[key];
      if(typeof color!=='string' || !/^#[0-9a-f]{6}$/i.test(color))throw new Error('Use a six-digit hex color.');
      customColors[key]=color.toLowerCase();
    }
  }
  if (!Array.isArray(input.activities) || input.activities.length > 500) throw new Error('A trip can contain up to 500 activities.');
  const image = (v) => { if (v && (!safeImage(v) || v.length > 1500000)) throw new Error('Use a supported photo under 1.5 MB.'); return v || ''; };
  const ids = new Set();
  const trip = {
    schemaVersion: 1, language: input.language || 'en', id: string(input.id, 'trip ID', 100, true), title: string(input.title, 'trip title', 120, true),
    destination: string(input.destination, 'destination', 120, true), startDate: input.startDate, endDate: input.endDate,
    travelers: string(input.travelers ?? '', 'travelers', 250), tagline: string(input.tagline ?? '', 'trip description', 500),
    timezone: string(input.timezone ?? 'Asia/Tokyo', 'timezone', 80, true), themeId: input.themeId,
    ...(input.layoutId ? {layoutId:input.layoutId} : {}), ...(customColors ? {customColors} : {}),
    ...(input.activityOrder ? {activityOrder:input.activityOrder} : {}),
    coverImage: image(input.coverImage), ...(input.coverImage&&input.coverPhotoCredit ? {coverPhotoCredit:normalizePhotoCredit(input.coverPhotoCredit)} : {}), activities: input.activities.map(a => {
      if (!a || !dateValid(a.date) || a.date < input.startDate || a.date > input.endDate) throw new Error('Every activity must fall within the trip dates.');
      if (ids.has(a.id)) throw new Error('Each activity needs a unique ID.');
      ids.add(a.id);
      if (!categories.includes(a.category) || !statuses.includes(a.status)) throw new Error('An activity has an unsupported category or status.');
      for (const time of [a.startTime ?? '', a.endTime ?? '']) if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Activity times must use HH:MM.');
      if (a.endTime && (!a.startTime || a.endTime < a.startTime)) throw new Error('An activity end time must follow its start time on the same day.');
      if (a.mapUrl && !safeMapUrl(a.mapUrl)) throw new Error('Map links must start with https:// or http://.');
      if(a.googlePlaceId && (!validPlaceId(a.googlePlaceId) || a.googlePlaceId.length > 512)) throw new Error('Enter a valid Google Place ID.');
      if(a.coordinates && !validCoordinates(a.coordinates)) throw new Error('Enter valid latitude and longitude.');
      if(a.placeAddress != null) string(a.placeAddress,'place address',250);
      const openingHours=normalizeHours(a.openingHours);
      const photoCredit=a.image&&a.photoCredit?normalizePhotoCredit(a.photoCredit):undefined;
      const cost = a.cost === '' || a.cost == null ? null : a.cost;
      if (cost !== null && (typeof cost !== 'number' || !Number.isFinite(cost) || cost < 0 || cost > 100000000)) throw new Error('Costs must be positive numbers.');
      return { id: string(a.id, 'activity ID', 100, true), title: string(a.title, 'activity title', 160, true), place: string(a.place ?? '', 'place', 250), date: a.date, startTime: a.startTime || '', endTime: a.endTime || '', category: a.category, status: a.status, notes: string(a.notes ?? '', 'activity notes', 3000), privateNotes: string(a.privateNotes ?? '', 'private notes', 3000), mapUrl: a.mapUrl || '', ...(openingHours ? {openingHours} : {}), ...(a.googlePlaceId ? {googlePlaceId:validPlaceId(a.googlePlaceId)} : {}), ...(a.coordinates ? {coordinates:validCoordinates(a.coordinates)} : {}), ...(a.placeAddress ? {placeAddress:a.placeAddress} : {}), image: image(a.image), ...(photoCredit?{photoCredit}:{}), cost, currency: string(a.currency ?? 'JPY', 'currency', 3, true) };
    }),
  };
  try { new Intl.DateTimeFormat('en', { timeZone: trip.timezone }); } catch { throw new Error('Enter a valid timezone, such as Asia/Tokyo or Europe/Paris.'); }
  return trip;
}
export function publicTrip(trip, { includeCosts = false } = {}) {
  const copy = structuredClone(trip);
  copy.activities = copy.activities.map(({ privateNotes, ...a }) => ({ ...a, ...(includeCosts ? {} : { cost: null }) }));
  return copy;
}
export function orderedActivities(trip) {
  const activities=[...trip.activities];
  if(trip.activityOrder==='manual')return activities;
  // HH:MM is a wall-clock value in the trip timezone. Stable ties retain the
  // existing order, and activities without a time follow the scheduled ones.
  return activities.sort((a,b)=>a.date.localeCompare(b.date)||(a.startTime||'99:99').localeCompare(b.startTime||'99:99'));
}
export function activitiesForDay(trip,date){return orderedActivities(trip).filter(a=>a.date===date);}
export function reorderActivity(trip,id,targetId){
  const next=structuredClone(trip),items=orderedActivities(next);
  const from=items.findIndex(a=>a.id===id),to=items.findIndex(a=>a.id===targetId);
  if(from<0||to<0||from===to||items[from].date!==items[to].date)return null;
  const [item]=items.splice(from,1);items.splice(to,0,item);
  return {...next,activities:items,activityOrder:'manual'};
}
export function slidesFor(trip) {
  const slides = [{ type: 'cover' }];
  for (const date of datesBetween(trip.startDate, trip.endDate)) {
    const items = activitiesForDay(trip,date);
    if (!items.length) slides.push({ type: 'day', date, activities: [], part: 1 });
    else for (let i = 0; i < items.length; i += 3) slides.push({ type: 'day', date, activities: items.slice(i, i + 3), part: i / 3 + 1 });
  }
  return slides;
}
export function newTrip() {
  const now = new Date(), date = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  return { schemaVersion: 1, language: 'en', id: uid(), title: 'My trip', destination: '', startDate: date, endDate: date, travelers: '', tagline: '', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', themeId: 'theme-24', coverImage: '', activities: [] };
}
export function demoTrip() {
  const base = { startTime: '', endTime: '', status: 'Confirmed', privateNotes: '', cost: null, currency: 'JPY', image: '', mapUrl: '' };
  return {
    schemaVersion: 1, language: 'en', id: 'kyoto-demo', title: 'Kyoto itinerary', destination: 'Japan', startDate: '2027-03-22', endDate: '2027-03-26', travelers: 'Alex, Jamie, Sam', tagline: '', timezone: 'Asia/Tokyo', themeId: 'theme-1', coverImage: 'assets/japan.jpg',
    activities: [
      { ...base, id: 'a1', title: 'Higashiyama', place: 'Higashiyama, Kyoto', date: '2027-03-22', startTime: '09:00', endTime: '11:00', category: 'Explore', notes: 'Walk through Ninenzaka.', image: 'assets/japan.jpg' },
      { ...base, id: 'a2', title: 'Nishiki Market', place: 'Nishiki Market, Kyoto', date: '2027-03-22', startTime: '12:30', category: 'Food & drink', notes: 'Meet at the west entrance.', cost: 2500, image: 'assets/food.jpg' },
      { ...base, id: 'a3', title: 'Tea in Gion', place: 'Gion, Kyoto', date: '2027-03-22', startTime: '15:00', category: 'Free time', status: 'Optional', notes: '' },
      { ...base, id: 'a4', title: 'Arashiyama Bamboo Forest', place: 'Arashiyama Bamboo Forest, Kyoto', date: '2027-03-23', startTime: '08:00', category: 'Explore', notes: 'Bring a light layer.' },
      { ...base, id: 'a5', title: 'Fushimi Inari Taisha', place: 'Fushimi Inari Taisha, Kyoto', date: '2027-03-24', startTime: '09:00', category: 'Explore', notes: 'Wear comfortable shoes.' },
      { ...base, id: 'a6', title: 'Nara Park', place: 'Nara Park, Nara', date: '2027-03-25', startTime: '10:00', category: 'Explore', status: 'Tentative', notes: 'Choose a train the evening before.' },
      { ...base, id: 'a7', title: 'Coffee at Kyoto Station', place: 'Kyoto Station, Kyoto', date: '2027-03-26', startTime: '10:00', category: 'Food & drink', notes: '' },
    ],
  };
}

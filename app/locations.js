import { locationCountries } from './location-countries.js';

// Only same-origin static shards are fetched. Typed destinations never go to a geocoder.
export const normalizeLocation = value => String(value).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').replace(/臺/g,'台').trim();
export function locationShard(query) {
  const chars=Array.from(normalizeLocation(query));
  return chars.length<2 ? null : ((chars[0].codePointAt(0)*31+chars[1].codePointAt(0))%256).toString(16).padStart(2,'0');
}
const countries=new Map(locationCountries.map(c=>[c.code,c]));
const names=new Map();
function regionNames(language) {
  if(!names.has(language))names.set(language,new Intl.DisplayNames([language],{type:'region'}));
  return names.get(language);
}
export function countryLabel(code, language='en') { const label=regionNames(language).of(code);return label && label!==code?label:countries.get(code)?.name || code; }
function countryChoice(c,language) {
  const label=countryLabel(c.code,language);
  return {value:c.code,label,inputValue:label,countryCode:c.code,timezones:c.zones,timezone:c.zones.length===1?c.zones[0]:null};
}
function matchCountries(query,language) {
  const q=normalizeLocation(query);
  return locationCountries.filter(c=>[c.code,c.name,countryLabel(c.code,language),countryLabel(c.code,'zh-CN'),countryLabel(c.code,'zh-TW'),c.code==='US'?'USA America United States US':c.code==='GB'?'UK Britain England United Kingdom':c.code==='TW'?'Taiwan 台灣 台湾':c.code==='KR'?'Korea 韓國 韩国':''].some(v=>normalizeLocation(v).includes(q))).map(c=>({...countryChoice(c,language),exact:[c.code,c.name,countryLabel(c.code,language),countryLabel(c.code,'zh-CN'),countryLabel(c.code,'zh-TW')].some(v=>normalizeLocation(v)===q)})).sort((a,b)=>Number(b.exact)-Number(a.exact));
}
export function rankCities(rows,query,language='en',limit=18) {
  const q=normalizeLocation(query),parts=q.split(' '), matches=[];
  for(const [id,name,code,region,timezone,population,aliases] of rows) {
    const suffix=normalizeLocation(`${countryLabel(code,language)} ${countries.get(code)?.name || ''} ${code} ${region}`);
    const alias=aliases.find(a=>a===q) || aliases.find(a=>a.startsWith(q)) || aliases.find(a=>parts.length>1 && q.startsWith(a+' ') && parts.slice(a.split(' ').length).every(p=>suffix.includes(p)));
    if(!alias)continue;
    const title=/[\p{Script=Han}]/u.test(query) && /[\p{Script=Han}]/u.test(alias)?alias:name;
    const label=`${title} · ${countryLabel(code,language)}`;
    matches.push({value:String(id),label,inputValue:`${title}, ${countryLabel(code,language)}`,detail:[region,timezone].filter(Boolean).join(' · '),timezone,countryCode:code,rank:normalizeLocation(name)===q?-1:alias===q?0:1,population});
  }
  return matches.sort((a,b)=>a.rank-b.rank || b.population-a.population).slice(0,limit);
}
export function createLocationSearch(fetcher=globalThis.fetch) {
  const cache=new Map();
  function load(path) {
    if(!cache.has(path)) {
      const pending=Promise.resolve().then(()=>fetcher(new URL(`./data/locations/${path}.json`,import.meta.url))).then(response=>{if(!response.ok)throw new Error('Locations unavailable');return response.json();});
      cache.set(path,pending);
      pending.catch(()=>cache.delete(path));
      if(cache.size>12)cache.delete(cache.keys().next().value);
    }
    return cache.get(path);
  }
  return function search(query,language='en') {
    const q=normalizeLocation(query);
    if(!q)return [...locationCountries].sort((a,b)=>countryLabel(a.code,language).localeCompare(countryLabel(b.code,language),language)).map(c=>countryChoice(c,language));
    const countryResults=matchCountries(q,language),shard=locationShard(q);
    const exact=countryResults.filter(c=>c.exact);
    if(exact.length) return Promise.all(exact.map(c=>load(`countries/${c.countryCode}`).then(rows=>rankCities(rows,'',language,60)).catch(()=>[]))).then(groups=>[...exact,...groups.flat()]);
    if(!shard)return countryResults;
    return load(shard).then(rows=>[...countryResults,...rankCities(rows,q,language,60)]).catch(error=>{if(countryResults.length)return countryResults;throw error;});
  };
}
export const searchLocations=createLocationSearch();
const timezoneCache=new Map();
export function searchTimezones(query='',language='en') {
  const q=normalizeLocation(query);
  if(!timezoneCache.has(language)) {
    const all=new Set(['UTC',...locationCountries.flatMap(c=>c.zones),...(Intl.supportedValuesOf?.('timeZone') || [])]);
    timezoneCache.set(language,[...all].flatMap(zone=>{
    // Validate GeoNames identifiers against this browser's timezone database.
    try { new Intl.DateTimeFormat('en',{timeZone:zone}); } catch { return []; }
    const country=locationCountries.filter(c=>c.zones.includes(zone)).map(c=>`${c.name} ${countryLabel(c.code,language)}`).join(' ');
    return [{value:zone,label:zone,inputValue:zone,search:normalizeLocation(`${zone} ${country}`)}];
    }).sort((a,b)=>a.value==='UTC'?-1:b.value==='UTC'?1:a.value.localeCompare(b.value)));
  }
  return timezoneCache.get(language).filter(row=>!q || row.search.includes(q));
}
export function destinationCurrency(destination,language='en') {
  const parts=String(destination).split(',').map(normalizeLocation);
  const c=locationCountries.find(c=>[c.code,c.name,countryLabel(c.code,language)].some(name=>parts.includes(normalizeLocation(name))));
  return c?.currency;
}

export function enhanceLocations(root,{language='en',translate=t=>t}={}) {
  for(const field of root.querySelectorAll('input[name="destination"], input[name="timezone"]')) {
    field.choiceMessages={loading:translate('Searching places…'),empty:translate('No matching destinations.'),error:translate('Place search is unavailable. Try again.')};
    if(field.name==='timezone') {
      field.choiceProvider=query=>{
        const zones=searchTimezones(query,language);
        if(zones.length || Array.from(normalizeLocation(query)).length<2)return zones;
        return Promise.resolve(searchLocations(query,language)).then(cities=>{
          const used=new Set();
          return cities.filter(c=>c.timezone && !used.has(c.timezone) && used.add(c.timezone)).map(c=>({value:c.timezone,label:c.timezone,inputValue:c.timezone,detail:c.label}));
        });
      };
      field.choiceMessages.empty=translate('No matching timezone. Try a city such as Tokyo or London.');
      continue;
    }
    field.choiceProvider=query=>searchLocations(query,language);
    field.onChoice=choice=>{
      const timezone=field.form?.elements.namedItem('timezone'),note=field.form?.querySelector('.location-help');
      if(timezone && choice.timezone){timezone.value=choice.timezone;timezone.setCustomValidity('');timezone.dispatchEvent(new Event('change',{bubbles:true}));}
      if(note)note.textContent=translate(choice.timezone?'Timezone filled from your destination. You can change it.':'This country has multiple timezones. Choose a city or set the timezone below.');
    };
  }
}

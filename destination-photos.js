import { destinationPhotos } from './photo-catalog.js';
export { destinationPhotos };
const aliases={
  Japan:['日本','japan','jp'],Korea:['韓國','韩国','korea','south korea','kr'],US:['美國','美国','united states','usa','us'],China:['中國','中国','china','cn'],France:['法國','法国','france','fr'],Spain:['西班牙','spain','es'],Germany:['德國','德国','germany','de'],Thailand:['泰國','泰国','thailand','th'],Singapore:['新加坡','singapore','sg'],Italy:['義大利','意大利','italy','it'],Taiwan:['台灣','臺灣','台湾','taiwan','tw'],Australia:['澳洲','澳大利亞','澳大利亚','australia','au'],
  Kyoto:['京都','kyoto'],Tokyo:['東京','东京','tokyo'],Seoul:['首爾','首尔','서울','seoul'],Busan:['釜山','busan'], 'New York':['紐約','纽约','new york','new york city','nyc'], 'San Francisco':['舊金山','旧金山','三藩市','san francisco'],Beijing:['北京','beijing','peking'],Shanghai:['上海','shanghai'],Paris:['巴黎','paris'],'Les Baux-de-Provence':['普羅旺斯','普罗旺斯','provence','les baux'],Seville:['塞維利亞','塞维利亚','seville','sevilla'],Barcelona:['巴塞隆納','巴塞罗那','巴塞羅那','barcelona'],Berlin:['柏林','berlin'],Bavaria:['巴伐利亞','巴伐利亚','bavaria','bayern'],Bangkok:['曼谷','bangkok'],Rome:['羅馬','罗马','rome','roma'],Taipei:['台北','臺北','taipei'],Melbourne:['墨爾本','墨尔本','melbourne']
};
const normalize=text=>String(text).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim();
const bySource=new Map(destinationPhotos.map(photo=>[photo.src,photo]));
bySource.set('assets/japan.jpg',destinationPhotos.find(p=>p.id==='kyoto-streets'));
bySource.set('assets/food.jpg',destinationPhotos.find(p=>p.id==='tokyo-sashimi'));
bySource.set('assets/temple.jpg',destinationPhotos.find(p=>p.id==='kyoto-sunset'));
export const getDestinationPhoto=src=>bySource.get(src);
export const photoLabel=(photo,language='en')=>photo.labels[language] || photo.labels.en;
export function filterDestinationPhotos(query='') {
  const q=normalize(query);
  return destinationPhotos.filter(photo=>!q || normalize([photo.country,photo.city,...Object.values(photo.labels),...(aliases[photo.country]||[]),...(aliases[photo.city]||[])].join(' ')).includes(q));
}
export function photoForDestination(destination='') {
  const q=normalize(destination),parts=q.split(/[,，·]/).map(v=>v.trim());
  if(!q)return undefined;
  // Exact city tokens prevent accidental matches such as Rome in Jerome.
  const city=destinationPhotos.find(photo=>(aliases[photo.city]||[photo.city]).some(alias=>parts.includes(normalize(alias))));
  return city || destinationPhotos.find(photo=>(aliases[photo.country]||[photo.country]).some(alias=>parts.includes(normalize(alias))));
}

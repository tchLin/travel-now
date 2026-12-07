export const colorFamilies = [
  ['all','All colors'],['neutral','Neutral'],['red','Red & Orange'],['yellow','Yellow'],
  ['green','Green'],['blue','Blue & Cyan'],['purple','Purple'],['pink','Pink'],
];
export const colorTones = [['all','All tones'],['light','Light'],['vivid','Vivid'],['dark','Dark']];
// Color families describe the dominant visual impression, including accents on dark palettes.
const families=['yellow','green','blue','red','pink','neutral','red','green','blue','purple','purple','neutral','pink','purple','blue','red','green','neutral','green','red','red','blue','yellow','pink','neutral','purple','blue'];
const tones=['vivid','light','vivid','vivid','dark','dark','vivid','vivid','vivid','dark','dark','light','light','dark','dark','vivid','dark','light','dark','dark','light','dark','vivid','light','light','light','light'];
export function paletteMatches(theme,family='all',tone='all'){
  const index=Number(theme.id.slice(6));
  return (family==='all'||families[index]===family)&&(tone==='all'||tones[index]===tone);
}
export function textContrast(background,ink){
  const luminance=hex=>{
    const [r,g,b]=hex.slice(1).match(/../g).map(c=>parseInt(c,16)/255)
      .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  };
  const [lo,hi]=[luminance(background),luminance(ink)].sort((a,b)=>a-b);
  return (hi+.05)/(lo+.05);
}

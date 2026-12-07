export function cropRectangle(width,height,ratio=0,x=.5,y=.5){
  const cropWidth=ratio?Math.min(width,height*ratio):width;
  const cropHeight=ratio?cropWidth/ratio:height;
  return {x:(width-cropWidth)*Math.max(0,Math.min(1,x)),y:(height-cropHeight)*Math.max(0,Math.min(1,y)),width:cropWidth,height:cropHeight};
}
export async function decodePhoto(blob){
  const bitmap=await createImageBitmap(blob);
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>40000000){bitmap.close();throw new Error('This photo is too large.');}
  return bitmap;
}
export function drawPhoto(canvas,bitmap,{ratio=0,x=.5,y=.5,maxEdge=1800}={}){
  const crop=cropRectangle(bitmap.width,bitmap.height,ratio,x,y);
  const scale=Math.min(1,maxEdge/Math.max(crop.width,crop.height));
  canvas.width=Math.round(crop.width*scale);canvas.height=Math.round(crop.height*scale);
  const context=canvas.getContext('2d');
  context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(bitmap,crop.x,crop.y,crop.width,crop.height,0,0,canvas.width,canvas.height);
  return crop;
}
export function encodePhoto(bitmap,crop={}){
  const canvas=document.createElement('canvas');drawPhoto(canvas,bitmap,crop);
  for(const quality of [.88,.82,.75]){
    const src=canvas.toDataURL('image/jpeg',quality);
    if(src.startsWith('data:image/jpeg;base64,')&&src.length<=1500000)return src;
  }
  throw new Error('This photo is too large. Try a smaller image.');
}

import {unit,rawSvg} from './art.js';
import {bitmapSize,cuts} from './roll-model.js';

function canvas(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
async function tile(d,images,pass,w,h){
  const src=unit(d,images,null,'w',pass).replace(/width="[^"]+" height="[^"]+"/,`width="${w}" height="${h}" preserveAspectRatio="none"`);
  const img=new Image();
  img.src=rawSvg(src);
  await img.decode();
  const c=canvas(w,h);
  c.getContext('2d').drawImage(img,0,0,w,h);
  return c;
}
export async function textures(doc,images){
  const density=Math.min(32,4096/doc.length,2048/doc.width);
  const draw=pass=>tile(doc,images,pass,Math.max(1,Math.round(doc.length*density)),Math.max(1,Math.round(doc.width*density)));
  const ink=await draw('ink');
  if(!doc.layers.some(l=>l.visible&&(l.finish!=='plain'||l.items.some(m=>m.finish!=='inherit'||m.parts.some(p=>p&&p.finish!=='inherit'))))){
    return {ink,mask:canvas(1,1)};
  }
  // Identical layers in both passes cancel. Occlusion and antialiased edges
  // survive the subtraction even for image silhouettes and nested SVG fills.
  const mask=await draw('channels'),black=await draw('black');
  const ctx=mask.getContext('2d');
  ctx.globalCompositeOperation='difference';ctx.drawImage(black,0,0);
  return {ink,mask};
}
export async function flatImage(d,images,length,density){
  const {w,h,period}=bitmapSize(d,length,density);
  const one=await tile(d,images,'screen',Math.round(period),h);
  if(one.width===w&&length===d.length)return one;
  const out=canvas(w,h),ctx=out.getContext('2d');
  for(const [x,width] of cuts(w,period))ctx.drawImage(one,x,0,width,h);
  return out;
}
// Canvas PNG encoders can omit physical size or set 96 dpi. Embed the selected
// pixels per metre without decoding or resampling the compressed pixel data.
export async function withDensity(blob,density){
  const bytes=new Uint8Array(await blob.arrayBuffer()),view=new DataView(bytes.buffer);
  const chunk=new Uint8Array(21),fields=new DataView(chunk.buffer);
  fields.setUint32(0,9);chunk.set([112,72,89,115],4);
  fields.setUint32(8,density*1000);fields.setUint32(12,density*1000);chunk[16]=1;
  let crc=0xffffffff;
  for(const byte of chunk.subarray(4,17)){
    crc^=byte;
    for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  fields.setUint32(17,~crc);
  const parts=[bytes.subarray(0,33),chunk];
  for(let pos=33;pos<bytes.length;){
    const next=pos+view.getUint32(pos)+12;
    if(view.getUint32(pos+4)!==0x70485973)parts.push(bytes.subarray(pos,next));
    pos=next;
  }
  return new Blob(parts,{type:'image/png'});
}
export async function downloadImage(image,name,density){
  let blob=await new Promise(resolve=>image.toBlob(resolve,'image/png'));
  if(!blob)throw Error('图片编码失败，请降低分辨率');
  if(density)blob=await withDensity(blob,density);
  const link=document.createElement('a');
  link.download=name.replace(/[\\/:*?"<>|]/g,'-')+'.png';
  link.href=URL.createObjectURL(blob);link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}

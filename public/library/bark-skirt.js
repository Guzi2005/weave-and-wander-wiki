import * as T from '../vendor/three/build/three.module.js';

// Plate coordinates in the NMP 20110800151 views. Each row runs from
// left to right between corresponding points on two successive borders.
// [bottom fraction, repeats, plate, x0,x1, top0,top1, bottom0,bottom1]
export const registers=[
 [.283,12,4,367,456,121,132,363,366], // rubbed pigment and eight leaves
 [.352,28,6,514,667,250,231,325,306], // undulating outlines and lozenges
 [.456,20,6,536,665,322,307,441,429], // crossed pairs, vertical strokes, edging
 [.562,18,6,538,643,442,431,549,538], // serrated wave
 [.638,36,5,368,422,168,168,242,242], // divided crescent
 [.719,36,5,376,425,242,242,325,325], // opposing teeth
 [.766,14,7,194,589,163,120,282,234], // triple bars and hollow diamond
 [.899,14,7,185,575,284,234,605,601], // reserve rosette with incised centre
 [.942,14,7,181,610,606,601,739,721],
 [1,17,7,173,554,741,722,944,927] // pendent lace at cut edge
];
let atlas;
function loadAtlas(){
 if(atlas)return atlas;
 atlas=Promise.all([4,5,6,7,8].map(async n=>{
  const image=new Image();
  image.src='/assets/research/nmp-oceania/20110800151001-'+n+'.jpg';
  await image.decode();return image;
 })).then(images=>{
  const canvas=document.createElement('canvas');
  canvas.width=4096;canvas.height=1536;
  const ctx=canvas.getContext('2d');
  let y=0;
  for(const [end,count,id,x0,x1,t0,t1,b0,b1] of registers){
   const bottom=Math.round(end*canvas.height);
   // Rectify each repeat independently. Never copy a cast pleat shadow
   // across a register boundary or scale the whole photographed skirt.
   for(let i=0;i<canvas.width;i++){
    const u=((i+.5)*count/canvas.width+.5)%1;
    const top=t0+(t1-t0)*u,base=b0+(b1-b0)*u;
    const dx=(x1-x0)*count/canvas.width;
    ctx.drawImage(images[id-4],x0+u*(x1-x0)-dx/2,top,dx,base-top,i,y,1,bottom-y);
   }
   y=bottom;
  }
  const reverse=document.createElement('canvas');
  reverse.width=512;reverse.height=512;
  const back=reverse.getContext('2d');
  back.drawImage(images[4],325,25,112,54,0,0,512,512);
  return {canvas,reverse};
 }).catch(error=>{atlas=null;throw error});
 return atlas;
}
function paper(printed,refresh){
 const m=new T.MeshStandardMaterial({color:printed?'#92533c':'#e6ccaa',roughness:.95,side:T.DoubleSide});
 if(typeof document==='undefined')return m;
 let disposed=false;
 m.addEventListener('dispose',()=>{disposed=true});
 loadAtlas().then(({canvas,reverse})=>{
  if(disposed)return;
  const tex=new T.CanvasTexture(printed?canvas:reverse);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  if(!printed){tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;tex.repeat.set(12,5)}
  m.color.set(0xffffff);m.map=tex;m.needsUpdate=true;refresh?.();
 }).catch(e=>console.error('树皮裙馆藏图版加载失败',e));
 return m;
}

export function buildBarkSkirt(root,p,panel){
 const plain=paper(false,p.refresh),face=p.inside&&p.flat?plain:paper(true,p.refresh);
 const folds=Math.max(10,Math.min(28,Math.round(p.folds)));
 const top=1.519,length=.99*p.length,flat=p.flat,inside=p.inside;
 const laid=p.laid&&!flat;
 const cols=folds*24,span=2*Math.PI+.14;
 function fan(u,v){
  const a=(u-.5)*.69,rad=1.59*p.width+length*v;
  return [rad*Math.sin(a),top+1.59*p.width-rad*Math.cos(a),0];
 }
 // Continuous open sheet, folded back under each face at the waistband.
 // The tuck gradually releases towards the hem.
 function surface(u,v,offset=0){
  const k=u*folds,j=Math.min(folds-1,Math.floor(k)),s=k-j;
  const rise=Math.sin(Math.PI*v/2);
  const tuck=flat?0:(1-.81*rise);
  const lip=T.MathUtils.smoothstep(s,.61,.82);
  const returnToFace=T.MathUtils.smoothstep(s,.82,1);
  const shift=.49*(s-lip);
  const position=u+shift*tuck/folds;
  const a=span*(position-.5);
  const y=top-length*v;
  if(flat)return [(u-.5)*2.38*p.width,y,offset];
  const wrap=.021*T.MathUtils.smoothstep(u,.94,1);
  const fold=.033*(.52-lip+returnToFace)*tuck+.008*Math.sin(2*Math.PI*s)*rise;
  if(laid){
   const q=fan(position,v);
   q[2]=fold+offset+.011*Math.sin(2*Math.PI*u*3)*v;
   return q;
  }
  const r=.24+(.29*v+.043*rise)*p.width+fold+offset+wrap;
  return [r*Math.sin(a),y+.004*v*Math.cos(k*2*Math.PI),.83*r*Math.cos(a)];
 }
 function place(u,v,offset){
  const xyz=surface(u,v,offset);
  if(inside&&!flat)xyz[2]*=-1;
  return xyz;
 }
 panel(root,'Bark pleats',inside&&flat?plain:face,cols,64,(u,v)=>place(u,v,0));
 if(!flat){
  // Viewed from the outside, panel triangles wind clockwise.
  face.side=inside&&laid?T.FrontSide:T.BackSide;
  const lining=paper(false,p.refresh);
  lining.side=inside&&laid?T.BackSide:T.FrontSide;
  panel(root,'Unprinted inner bark',lining,cols,64,(u,v)=>place(u,v,-.0012));
 }
 function binding(u,v){
  if(flat)return [(u-.5)*2.38*p.width,top+.039-.048*v,.003];
  if(laid){
   const pos=fan(u,(.048*v-.039)/length);pos[2]=.023;return pos;
  }
  const a=span*(u-.5),r=.266+.022*T.MathUtils.smoothstep(u,.94,1);
  return [r*Math.sin(a),top+.039-.048*v,.83*r*Math.cos(a)*(inside?-1:1)];
 }
 panel(root,'Fold binding',plain,128,4,binding);
 for(const side of [-1,1]){
  const start=binding(side<0?0:1,.5);
  panel(root,'Back waist tie',plain,6,24,(u,v)=>{
   const w=(u-.5)*.041;
   if(flat)return [start[0]+side*.21*v,start[1]+w-.07*v,.004];
   if(laid)return [start[0]+side*.14*v,start[1]+w+(side<0?.07*v:-.12*v*v),start[2]];
   return [start[0]+side*.118*v+w,start[1]-.24*v,start[2]+(inside?1:-1)*(.158*v+.018*Math.sin(Math.PI*v))];
  });
 }
 root.userData.registers=registers.length;
}

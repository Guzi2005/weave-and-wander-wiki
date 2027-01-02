// Metres, Y up. Pattern coordinates below use 50 px per centimetre.
// Plate numbers refer to the original order on the vendor's page.
import {writeFile} from 'node:fs/promises';
import sharp from 'sharp';
import {garment} from './lem-glb.mjs';
const {sin,cos,PI,max,min,abs,pow,sqrt}=Math;
const lerp=(a,b,t)=>a+(b-a)*t,clamp=x=>max(0,min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
const url='http://www.ellisislandvintage.com/product/15332/';
const W=.65405,H=1.0274;
const navy='#203568',green='#087346',red='#db311a',yellow='#ffde0b',cream='#fcf3c6',pink='#d62a87',ice='#97d4de';
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
const line=(path,w,c,dash='')=>'<path d="'+path+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="'+(dash||'none')+'"/>';
function braid(x,y,length,w,cycles,c,weight,vertical){
  let path='';
  for(let i=0;i<=length;i+=2){
    const phase=cycles*i/length-(vertical&&cycles?.405:0);
    const v=w*(2/PI)*Math.asin(sin(2*PI*phase))+weight*.38*sin(i*.31);
    path+=(i?'L':'M')+(x+(vertical?v:i)).toFixed(1)+' '+(y+(vertical?i:v)).toFixed(1);
  }
  return line(path,weight+3,'#11142155')+line(path,weight,c)+line(path,1.7,cream,'8 7');
}
async function fabric(back){
  let s=rect(0,0,1100,1950,navy);
  if(!back){
    // Plates 3,4. Piping is mirrored on each side of the button stand.
    for(const [x,w,c] of [[19,34,cream],[78,155,red],[260,42,cream],[306,48,pink],[373,51,'#d28912'],[448,52,'#cdc39d']]){
      s+=rect(x,274,w,1280,c);
      for(const k of [x+4,x+w-4])s+=line('M'+k+' 274v1280',1.6,'#ffedd1','9 5');
    }
    for(const [x,c] of [[67,green],[246,green],[361,green],[435,red],[517,green],[552,pink]]){
      s+=braid(x,274,1270,0,0,c,15,true);
    }
    s+=braid(155,274,1270,65,5.4,yellow,18,true);
    for(let i=275;i<1560;i+=38){
      s+='<ellipse cx="475" cy="'+i+'" rx="15" ry="18" stroke="'+cream+'" stroke-width="6" fill="#423838"/>';
      for(let j=0;j<7;j++)s+=line('M450 '+(i+j*5)+'l50 -21',1.6,cream);
    }
  }
  // Lower facing. The green zigzag is narrower than its red foundation.
  for(const [y,h,c] of [[1545,48,pink],[1603,47,ice],[1685,124,red],[1840,44,ice],[1896,47,pink]]){
    s+=rect(0,y,1100,h,c);
    for(const k of [y+4,y+h-4])s+=line('M0 '+k+'h1100',1.8,'#fff5c6','8 6');
  }
  for(const y of [1667,1827])s+=braid(0,y,1100,0,0,yellow,18,false);
  s+=braid(0,1746,1100,55,5.35,green,19,false);
  const svg='<svg width="1100" height="1950" xmlns="http://www.w3.org/2000/svg">'+s+'</svg>';
  const pixels=await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer();
  for(let i=0;i<pixels.length;i+=3){
    const x=i/3%1100,y=Math.floor(i/3300);
    const d=sin(x*2.48)*4+cos(y*2.48)*3+sin(x*y*17)*6;
    for(let k=0;k<3;k++)pixels[i+k]=min(255,max(0,pixels[i+k]+d));
  }
  return sharp(pixels,{raw:{width:1100,height:1950,channels:3}}).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer();
}
const textiles=await Promise.all([fabric(false),fabric(true)]);
// Fine alternating warp and weft, shared across the skirt and its bands.
const grain=Buffer.alloc(1024*1024*3);
for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
  const warp=cos(PI*x/2),weft=cos(PI*y/2);
  const v=234+6*(warp+weft)+4*warp*weft+3*sin(x*2.49)+3*sin(y*1.36);
  grain.fill(v,(y*1024+x)*3,(y*1024+x+1)*3);
}
const woven=await sharp(grain,{raw:{width:1024,height:1024,channels:3}}).jpeg({quality:97}).toBuffer();
for(const piece of ['vest','skirt','set']){
  const {json,mesh,view,encode}=garment('');
  json.asset.generator='W&W Wiki';
  json.asset.extras={url,piece,flatCm:{shoulders:31.75,underarm:40.64,vestLength:38.735,vestWaist:68.58,skirtWaist:73.66,skirtLength:65.405},
    estimated:['panel cut','pleat count','ribbon width','layering','ease']};
  function mat(name,color,rough=.8,photo){
    const m={roughnessFactor:rough,metallicFactor:0,baseColorFactor:color.match(/[a-f\d]{2}/gi).map(c=>pow(parseInt(c,16)/255,2.2)).concat(1)};
    if(photo){
      const source=json.images.push({bufferView:view(photo),mimeType:'image/jpeg'})-1;
      m.baseColorTexture={index:json.textures.push({source})-1};
    }
    return json.materials.push({name,doubleSided:true,pbrMetallicRoughness:m})-1;
  }
  function grid(name,m,n,h,fn,flip=false){
    const p=[],idx=[],uv=[],colors=[];
    for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
      const [x,y,z,u=0,v=0,c=1]=fn(i/n,j/h);
      p.push(x,y,z);uv.push(u,v);colors.push(c,c,c);
      if(i*j){
        const a=j*(n+1)+i,b=a-n-1;
        idx.push(...(flip?[b-1,b,a,a,a-1,b-1]:[b-1,a-1,a,a,b,b-1]));
      }
    }
    mesh(name,m,p,idx,uv,colors);
  }
  function button(prefix,x,y,z,r,m,thread){
    grid(prefix+'_button',m,28,14,(u,v)=>{
      const a=u*2*PI,b=v*PI,f=sin(b)*r;
      return [x+f*cos(a),y+f*sin(a),z+r*.35*cos(b)];
    });
    for(const s of [-1,1])grid(prefix+'_stitch'+s,thread,8,3,(u,v)=>[x+s*r*.23+.0006*sin(u*PI*2),y+(v-.5)*r*.58,z+r*.34+.0006*cos(u*PI*2)]);
  }
  if(piece!=='skirt'){
    const faces=textiles.map((im,i)=>mat(i?'Back facing':'Placket and rickrack','#ffffff',.79,im));
    const lining=mat('Lining','#d6c697'),satin=mat('Vermilion','#e63a17',.48),aqua=mat('Mint','#97ddc4'),blue=mat('Binding',navy);
    json.materials[lining].doubleSided=false;
    const ivory=mat('Ivory button',cream,.34);
    for(const side of [-1,1])for(const dir of [1,-1]){
      const back=dir<0,flip=side*dir<0,name='Vest_'+(back?'back':'front')+side;
      // A continuous top bridge turns into an open armhole. Both faces
      // arrive at the same side seam and share its developed length.
      function panel(u,t,d=0){
        const arm=clamp(t/.493),low=smooth((t-.493)/.49),roll=smooth(arm);
        const neck=.064*(back?sqrt(max(0,1-(t/.063)**2)):max(0,1-(t/.182)**2));
        const width=.15875-.028*sin(PI*arm)+.04445*roll**4-.03175*low;
        const cut=neck+(width-neck)*u;
        const a=PI*.5*cut/width;
        const depth=lerp(back?.103:.116,.092,low);
        const rx=lerp(.15,.124,low);
        const drop=.033*u*(1-arm)**2;
        const seat=piece==='set'?smooth((t-.75)/.20):0;
        const x=lerp(cut,rx*sin(a),roll)+(d+.016*seat)*sin(a)*roll;
        const z=Math.hypot(depth*cos(a)*sin(arm*PI/2)**.64,.061*sin(a)*sqrt(max(0,sin(arm*PI))))+
          (d+.017*seat)*(1-roll+roll*cos(a))+.0013*sin(28*u+3*t)*sin(PI*u)*roll;
        const h=.38735*t+drop;
        return [side*x,H-h,dir*z,cut/.22,h/.39,.99-.14*Math.exp(-((u-.84)**2)/.00009)*roll];
      }
      grid(name,faces[+back],74,106,panel,flip);
      grid(name+'_lining',lining,74,106,(u,t)=>panel(u,t,-.0015),!flip);
      for(const [k,lo,hi,m] of [['edge',0,.012,satin],['piping',.013,.021,aqua]]){
        grid(name+k,m,5,65,(u,v)=>{
          const t=v*.493;
          return panel(1-lerp(lo,hi,u)/(.095+.109*smooth(v)),t,.0013);
        },!flip);
      }
      grid(name+'_stand',blue,7,54,(u,v)=>{
        const [x,y,z]=panel(0,v*(back?.063:.182),.0011);
        const rise=(back?1:1-v**3)*u;
        return [x-side*.002*rise,y+.009*rise,z];
      },flip);
      grid(name+'_neck',blue,6,60,(u,v)=>panel(.068*u,v*(back?.063:.182),.0018),flip);
    }
    for(let i=0;i<6;i++){
      const t=[.182,.313,.462,.608,.801,.957][i];
      button('Vest_'+i,0,H-.38735*t,.002+(piece==='set'?.017*smooth((t-.75)/.2):0)+lerp(.116,.092,smooth((t-.493)/.49))*sin(clamp(t/.493)*PI/2)**.64,.0069,ivory,blue);
    }
  }
  if(piece!=='vest'){
    // Satin finish on cotton. Warp runs vertically on the skirt and
    // along the length of each applied band. No baked highlight stripes.
    json.extensionsUsed=['KHR_materials_anisotropy','KHR_materials_sheen','KHR_materials_specular'];
    function satin(name,color,band=false){
      const i=mat(name,color,band?.46:.42,band?null:woven);
      json.materials[i].extensions={
        KHR_materials_specular:{specularFactor:band?.38:.83},
        KHR_materials_anisotropy:{anisotropyStrength:band?.68:.81,anisotropyRotation:band?0:PI/2},
        KHR_materials_sheen:{sheenColorFactor:band?[.19,.16,.15]:[.105,.16,.32],sheenRoughnessFactor:.43}
      };
      return i;
    }
    const silk=satin('Blue cotton satin','#203977'),cobalt=satin('Waistband','#1d356c');
    const thread=mat('Topstitch','#384d7b'),brass=mat('Waist fastening','#81603e',.62);
    // Plates 9 and 10 show a plain front and folded sides/back. Interpolate
    // the pressed returns between the two edges of the unpleated panel.
    function skirt(u,t,d=0){
      const a=(u-.5)*2*PI,edge=.39,span=PI-edge;
      const side=clamp((abs(a)-edge)/span);
      const q=(15*side)%1;
      const fold=smooth(side*28)*smooth((1-side)*28)*smooth((t-.09)/.19);
      const face=q<.77?smooth(q/.77):smooth((1-q)/.23);
      const rib=fold*(face-.5);
      const hips=1-(1-clamp(t/.45))**2;
      const r=lerp(.008,.023,hips)*rib;
      const y=W-W*t;
      const x=.132+.024*hips+.108*t,z=.101+.015*hips+.079*t;
      const f=a+Math.sign(a)*fold*.012*sin(q*PI*2);
      return [(x+r+d)*sin(f),y,(z+r+d)*cos(f),u*6,t*3,1];
    }
    grid('Skirt_knife_pleats',silk,720,77,skirt);
    grid('Skirt_waist',cobalt,720,8,(u,t)=>skirt(u,t*.053,.0013));
    for(const t of [.006,.044,.049,.107,.112,.98])grid('Skirt_seam'+t,thread,720,1,(u,v)=>skirt(u,t+v*.00135,.0018));
    const colors=['#ea4382','#9cdfee','#de481b','#b9cc22','#e82e52','#f5eddb','#1b93c0','#df2c19','#ffcb0c'];
    colors.forEach((color,i)=>{
      const m=satin('Applied ribbon '+(i+1),color,true);
      grid('Skirt_ribbon'+i,m,720,8,(u,v)=>{
        const p=skirt(u,.474+.0435*i+.028*v,.00135+.00018*sin(v*PI));
        p[3]=u;p[4]=v;
        return p;
      });
    });
    button('Skirt_hook',...skirt(.385,.027,.003).slice(0,3),.008,brass,cobalt);
  }
  await writeFile('public/assets/models/eiv_15332_'+piece+'.glb',encode());
}

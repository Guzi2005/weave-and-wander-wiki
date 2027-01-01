// LEM AD 7241/4. Dimensions in metres. No image pixels are embedded.
// Draft a half-front, half-back and sleeve sharing one armscye seam.
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';
import {fabric} from '../public/library/linen-cloth.js';
import {garment} from './lem-glb.mjs';
const {PI,sin,cos,sqrt,abs,exp,min,max}=Math,tau=2*PI;
const clamp=x=>min(1,max(0,x)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>clamp(x)**2*(3-2*clamp(x)),bell=x=>exp(-x*x);

// Eyelets, satin-stitched rims, leaf veins and the connecting stem are
// separate operations. The alpha cut passes through both sides of the linen.
async function embroidery(collar){
  const w=collar?900:1200,h=collar?400:1800;
  let paths='';
  const stroke=(d,c,width)=>paths+='<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+width+'"/>';
  const stem=d=>{stroke(d,'#aaa496',4);stroke(d,'#fffcf3',2.8)};
  function eye(x,y,r=5,k=1){
    const ellipse=(v,c)=>paths+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+v+'" ry="'+v*k+'" fill="'+c+'"/>';
    ellipse(r+3.8,'#aaa597');ellipse(r+2.7,'#fffdf6');ellipse(r+.55,'#beb5a5');ellipse(r,'#000');
    for(let j=0;j<18;j++){
      const a=j*tau/18;
      stroke('M'+[x+(r+1)*cos(a),y+k*(r+1)*sin(a)]+'l'+[1.8*cos(a+.18),1.8*k*sin(a+.18)],'#dad5c9',.75);
    }
  }
  function flower(x,y,r,n){
    for(let j=0;j<n;j++){const a=tau*j/n;eye(x+r*cos(a),y+r*sin(a),collar?7:6,1.22)}
    for(let j=0;j<6;j++)eye(x+7*cos(tau*j/6),y+7*sin(tau*j/6),1);
  }
  function leaf(x,y,dx,dy){
    const a=x+dx/2,b=y+dy/2;
    stem('M'+[x,y]+'Q'+[a-dy*.31,b+dx*.31]+' '+[x+dx,y+dy]+'Q'+[a+dy*.31,b-dx*.31]+' '+[x,y]);
    eye(a,b,4);
  }
  if(collar){
    stem('M42 98 Q163 220 355 276 Q467 306 561 65');
    flower(149,272,44,8);flower(332,301,33,7);
    leaf(201,198,23,-75);leaf(228,214,67,-57);leaf(397,253,71,14);
    for(let i=0;i<5;i++)eye(90+32*i,83+15*i,5);
    leaf(471,208,65,-14);
  }else{
    // The back photograph shows two rings, descending paired leaves and
    // dotted sprays interrupted by folds. Continue only across the forearm.
    stem('M667 1454 Q776 1136 930 1211 T1110 1466');
    flower(839,1127,54,10);flower(1006,1134,51,10);
    for(const s of [-1,1]){
      const x=924+s*30;
      leaf(x,1210,27*s,92);leaf(x,1210,79*s,40);
      for(let i=0;i<11;i++)eye(922+s*(161+10*i),1237+19*i,5,1.35);
      for(let i=0;i<7;i++)eye(922+s*(19+6*i),1052-21*i,5,1.28);
      for(let i=0;i<4;i++)leaf(920+s*(7+12*i),1095+28*i,-s*24,26);
    }
  }
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><rect width="100%" height="100%" fill="#e8e6df"/>'+paths+'</svg>';
  const pixels=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const q=4*(j*w+i);
    const f=.972+.017*cos(i*2.7)+.014*sin(j*2.5)+.012*sin(j*1.7+i*1.8);
    if(pixels[q]<95)pixels[q+3]=0;
    for(let c=0;c<3;c++)pixels[q+c]=min(255,pixels[q+c]*f);
  }
  return sharp(pixels,{raw:{width:w,height:h,channels:4}}).png({palette:true,colours:48}).toBuffer();
}

// Draft dimensions (m). Only the first four values are accession measurements.
// 53 cm hem is interpreted as laid-flat width. The sleeve width, cap shape
// and length inside the cuff are reconstruction variables, not museum data.
export const draft={shoulder:.385,length:.53,hem:.53,sleeve:.64,cuff:.043,wrist:.21,upper:.458,lower:.426};
const N=72,M=52;
const seam=t=>[draft.shoulder/2-.032*sin(PI*t)-.035*t,.491-.192*t,.057*sqrt(max(0,sin(PI*t)))];
function wrist(u,t){
  const a=tau*u-PI/2,s=sin(a),c=cos(a);
  const r=draft.wrist/tau+.0008*cos(2*a);
  const w=draft.cuff*t+.0045*abs(sin(PI*12*u))*t**6;
  return [.266+r*s+.003*t,-.011+.004*s-w,.116+r*c+.016*t];
}
function sample(p,n,m,u,t,loop){
  const count=loop?n:n+1;
  const x=min(n,u*n),y=min(m,t*m),a=Math.floor(x),b=Math.floor(y);
  const at=(i,j,k)=>p[3*(min(m,max(0,j))*count+(loop?(i+n)%n:min(n,max(0,i))))+k];
  const cubic=(v,a,b,c,d)=>b+.5*v*(c-a+v*(2*a-5*b+4*c-d+v*(3*(b-c)+d-a)));
  function row(j,k){return cubic(x-a,at(a-1,j,k),at(a,j,k),at(a+1,j,k),at(a+2,j,k));}
  return [0,1,2].map(k=>cubic(y-b,row(b-1,k),row(b,k),row(b+1,k),row(b+2,k)));
}
function drapeSleeve(){
  const p=new Float64Array(N*(M+1)*3),lengths=[];
  const arm=[];
  for(let y=0;y<=M;y++)for(let i=0;i<N;i++){
    const u=i/N,t=y/M,a=tau*u-PI/2,s=sin(a),c=cos(a),j=(1-s)/2;
    const [sx,sy,sz]=seam(j),end=wrist(u,0);
    // Excess along the cap goes into the short gathered part at the shoulder.
    // Below the armhole the warp runs straight to the cuff.
    if(!y)lengths.push(draft.sleeve-draft.cuff-.178*j);
    const release=smooth(t/.23);
    const pleat=(.008*sin(14*a+.7*sin(3*a)+.28*cos(4*t))+.006*cos(9*a+.73+2*t))*sin(PI*t)**.25;
    const r=.061+pleat;
    const x=mix(sx,.193+r*s,release)+.073*t+.026*sin(t*PI);
    const z=mix(Math.sign(c)*sz,r*c,release)+.116*smooth((t-.37)/.63);
    const w=smooth((t-.84)/.16);
    const q=3*(y*N+i);
    p[q]=mix(x,end[0]-.073*(1-t),w);
    // A small bias in the unrestrained warp breaks the symmetry of buckling
    // above the band. It is an initial condition, never a position constraint.
    p[q+1]=mix(sy,end[1],t)+.016*sin(a*4+t*8)*bell((t-.82)/.115)*sin(PI*t);
    p[q+2]=mix(z,end[2]-.116*(1-t*t),w);
  }
  // Sample the posed upper arm and forearm with swept radii.
  for(let i=0;i<=180;i++){
    const t=i/180;
    arm.push([.193+.086*t+.024*sin(PI*t),.117*smooth((t-.37)/.63),.045-.016*t+.005*sin(t*PI)]);
  }
  // Parallel lines of basting constrain the first two rows of the sleeve.
  // Alternate the folds at the draw thread. Cloth between the two ends is free.
  const stitches=new Map();
  for(const j of [1,2,3,4,M-1,M-2,M-3])for(let i=0;i<N;i++){
    const a=tau*i/N-PI/2,s=sin(a),c=cos(a),k=3*(j*N+i);
    const top=j<5,amount=top?smooth((s+.1)/.92):1;
    if(!amount)continue;
    const pleat=sin((top?16:18)*a+.53*sin(5*a)+.33);
    const d=top?.008:.008;
    const r=(top?.001:.002)+d*pleat;
    stitches.set(k,[p[k]+s*r,p[k+1]+(top?.005:.003)*pleat,p[k+2]+c*r,amount*(top?(j<3?.68:.10):(.48/(M-j)**2))]);
  }
  const solve=fabric(p,N,M+1,{
    wrap:true,pin:(i,j)=>!j||j===M,bend:.083,
    rest:(i,j,dx,dy)=>{
      const width=mix(draft.upper,draft.lower,(j+dy*.5)/M);
      const a=abs(dx)*width/N,b=dy*lengths[i]/M;
      return Math.hypot(a,b);
    },
    contact:(q,i)=>{
      const stitch=stitches.get(i);
      if(stitch)for(let c=0;c<3;c++)q[i+c]+=(stitch[c]-q[i+c])*.42*stitch[3];
      const y=q[i+1],h=min(180,max(0,Math.round((.491-y)/.003)));
      const [x,z,r]=arm[h],dx=q[i]-x,dz=q[i+2]-z;
      const len=sqrt(dx*dx+dz*dz+1e-12);
      const push=max(0,r-len)*smooth(h/30);
      q[i]+=dx*push/len;q[i+2]+=dz*push/len;
      // The closed band supports the settling gathers above the wrist.
      if(y<.04){
        const f=smooth((.04-y)/.05),rx=q[i]-.266,rz=q[i+2]-.116;
        const distance=sqrt(rx*rx+rz*rz);
        const lift=max(0,-.019+.12*rx-.10*rz-y)*smooth((.086-distance)/.046);
        q[i+1]+=lift*f*.08;
      }
      // Inner sleeve against the side of the torso. Leave the armpit open.
      if(y>.005&&y<.36&&q[i]<.17){
        const wall=.158*sqrt(max(0,1-(q[i+2]/.124)**2));
        q[i]=max(q[i],wall);
      }
    }
  });
  for(let t=0;t<178;t++)solve(1/245,0,0,10,t<140?.967:.81);
  return (u,t)=>t===1?wrist(u,0):sample(p,N,M,u,t,true);
}

function drapeBody(seed,face,fitted){
  const n=36,m=52,p=new Float64Array(3*(n+1)*(m+1));
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const [x,y,z]=seed(i/n,j/m);
    p.set([x,y,z],3*(j*(n+1)+i));
  }
  const solve=fabric(p,n+1,m+1,{
    pin:(i,j)=>j===0||i===n&&j<=23||i===0&&j<(face===1?16:7),
    rest:(i,j,dx,dy,d)=>{
      const a=smooth((j-13)/14);
      const l=Math.hypot(dx*draft.hem/(2*n),dy*draft.length/m);
      return mix(d*1.008,l,a);
    },
    bend:.26,
    contact:(q,i,k)=>{
      const y=q[i+1],x=q[i],z=face*q[i+2],side=k%(n+1);
      if(side===0){
        q[i]=0;
        q[i+2]=mix(q[i+2],q[i+5],.68);
        q[i+1]=mix(q[i+1],q[i+4],.68);
      }
      if(side===n){
        q[i+2]=0;
        q[i+1]=.53*(1-Math.floor(k/(n+1))/m);
        q[i]=fitted?.148-.04*smooth((.29-y)/.15):.158;
      }
      if(side===n||y>.47)return;
      const waist=bell((y-.143)/.09),chest=bell((y-.34)/.082);
      const rx=.142-.03*waist+.01*chest,rz=.095-.012*waist+(face>0?.023:.006)*chest;
      const r=sqrt((x/rx)**2+(z/rz)**2+1e-10);
      const f=r<1?smooth((.47-y)/.108)*(1/r-1):0;
      q[i]*=1+f;q[i+2]*=1+f;
      if(fitted&&y<.34){
        const t=smooth((.34-y)/.18),a=mix(.166,.109,t),b=mix(.123,.086,t);
        const outside=sqrt((q[i]/a)**2+(q[i+2]/b)**2);
        if(outside>1){q[i]/=outside;q[i+2]/=outside;}
      }
    }
  });
  for(let t=0;t<112;t++)solve(1/225,0,0,10,t<85?.95:.8);
  return (u,t)=>{
    const q=sample(p,n,m,u,t,false);
    if(u<.17&&((face<0&&t>.107)||t>.29)){
      const k=smooth(u/.17);
      const fade=face>0?smooth((t-.29)/.16):smooth((t-.107)/.15);
      for(const c of [1,2])q[c]=mix(q[c],sample(p,n,m,.10,t,false)[c],fade*(1-k));
    }
    return q;
  };
}

export async function addShirt({json,mesh,view},fitted){
  function material(name,color,texture){
    const mat={name,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...color,1],roughnessFactor:.94,metallicFactor:0}};
    if(texture){
      const source=json.images.push({mimeType:'image/png',bufferView:view(texture)})-1;
      mat.pbrMetallicRoughness.baseColorTexture={index:json.textures.push({source})-1};
      Object.assign(mat,{alphaMode:'MASK',alphaCutoff:.46});
    }
    return json.materials.push(mat)-1;
  }
  const linen=material('Flax',[.78,.76,.705]),thread=material('White binding',[.88,.85,.78]);
  const hole=material('Cuff snap',[.28,.17,.065]);
  const sleeve=material('Sleeve eyelets',[1,1,1],await embroidery(false));
  const lace=material('Collar eyelets',[1,1,1],await embroidery(true));
  const arm=drapeSleeve();
  for(const side of [-1,1]){
    function patch(name,mat,n,m,fn,reverse=false){
      const p=[],uv=[],faces=[];
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const u=i/n,t=j/m,[x,y,z]=fn(u,t),a=j*(n+1)+i,b=a+n+1;
        p.push(side*x,y+(fitted?.728:0),z);uv.push(u,t);
        if(j<m&&i<n)faces.push(...(reverse===(side===1)?[a,a+1,b,b,a+1,b+1]:[a,b,a+1,b,b+1,a+1]));
      }
      mesh('Shirt_'+name+(side<0?'_L':'_R'),mat,p,faces,uv);
    }
    function neck(front,f){
      const a=f*(front?1.30:PI/2);
      return [.073*cos(a),.518-(front?.071:.026)*sin(a), (front?.082:-.065)*sin(a)];
    }
    for(const face of [1,-1]){
      const front=face>0;
      function seed(u,t){
        const d=t*.53,j=clamp(d/.223),[sx,sy,sz]=seam(j);
        const a=u*PI/2,join=front?.081:.035;
        const [nx,ny,nz]=neck(front,clamp(d/join));
        const cut=front?nx*(1-smooth((d-join)/.075)):nx;
        const broad=fitted?.147-.044*smooth((d-.276)/.13):.166;
        const rx=mix(sx,broad,smooth((d-.223)/.145));
        const rz=fitted?(front?.096:.086)-.018*smooth((d-.30)/.1):.132;
        const wave=.003*sin(18*a+t)*sin(a*2)*smooth(d/.11);
        const x=cut+(rx+wave-cut)*mix(u,sin(a),smooth(d/.17));
        const cy=d<=join?ny:.53-d+(ny-.53+join)*(1-smooth((d-join)/.085));
        const y=mix(cy,d<.223?sy:.53-d,u**2);
        const z=mix(abs(nz),rz,smooth((d-join)/.18))*cos(a)+sz*sin(a)**5+wave;
        return [x,y,z*face];
      }
      const bodice=drapeBody(seed,face,fitted);
      patch(front?'Front':'Back',linen,36,52,bodice,!front);
      if(front)patch(front?'Placket':'CentreBack',thread,2,32,(a,t)=>{
        const [x,y,z]=bodice(.028*a,t*.29);return [x,y,z+.0009*face];
      },!front);
      patch(front?'HemFront':'HemBack',thread,36,2,(u,t)=>{
        const [x,y,z]=bodice(u,.988+.012*t);return [x,y,z+.0006*face];
      },!front);
    }
    function collar(u,t){
      const angle=.27+u*(PI-.27);
      const scallop=.0042*abs(sin(PI*u*17))*t**8;
      const reach=t*(.045+.007*cos(angle))+scallop;
      const x=(.073+reach)*sin(angle)+.012*t*(1-u);
      const z=(.074+.039*t)*cos(angle)+.018*t+.004*sin(u*21)*t;
      return [x,.534-.051*max(0,cos(angle))-.047*t-scallop+.002*sin(u*12)*t,z];
    }
    patch('Fall',lace,136,18,collar);
    patch('CollarStand',linen,68,5,(u,t)=>{
      const p=collar(u,0),q=neck(u<.45,u<.45?1-u/.45:(u-.45)/.55);
      return p.map((v,i)=>mix(v,q[i],t));
    });
    patch('ScallopBinding',thread,136,2,(u,t)=>{
      const [x,y,z]=collar(u,.975+t*.025);return [x+.0005,y,z+.0006*cos(u*PI)];
    });
    patch('Sleeve',sleeve,144,104,arm);
    patch('Wrist',linen,144,9,wrist);
    for(const bottom of [0,1])patch('WristCord'+bottom,thread,144,2,(u,t)=>{
      const [x,y,z]=wrist(u,bottom?.964+.036*t:.04*t);
      return [x+.0007*sin(tau*u-PI/2),y,z+.0007*cos(tau*u-PI/2)];
    });
    for(const k of [0,1])patch('EyeFastener'+k,hole,14,6,(u,t)=>{
      const [x,y,z]=wrist(.265,.33+.36*k);
      return [x+(.0032+.00085*cos(t*tau))*cos(tau*u),y+(.0032+.00085*cos(t*tau))*sin(tau*u),z+.001+.00085*sin(t*tau)];
    });
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const file=garment('7241/4');
  await addShirt(file,false);
  await writeFile('public/assets/models/lem_ad_7241_4.glb',file.encode());
}

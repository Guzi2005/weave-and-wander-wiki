// LEM AD 7241/4. Dimensions in metres. No image pixels are embedded.
// Draft a half-front, half-back and sleeve sharing one armscye seam.
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';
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
    const seam=t=>[.1925-.038*sin(PI*t)-.033*t,.505-.208*t,.061*sqrt(max(0,sin(PI*t)))];
    function neck(front,f){
      const a=f*(front?1.30:PI/2);
      return [.073*cos(a),.518-(front?.071:.026)*sin(a), (front?.082:-.065)*sin(a)];
    }
    for(const face of [1,-1]){
      const front=face>0;
      function bodice(u,t){
        const d=t*.53,j=clamp(d/.233),[sx,sy,sz]=seam(j);
        const a=u*PI/2,join=front?.081:.035;
        const [nx,ny,nz]=neck(front,clamp(d/join));
        const cut=front?nx*(1-smooth((d-join)/.075)):nx;
        const broad=fitted?.147-.044*smooth((d-.276)/.13):.185;
        const rx=mix(sx,broad,smooth((d-.233)/.145));
        const rz=fitted?(front?.096:.086)-.018*smooth((d-.30)/.1):.146;
        const wave=(.002*sin(19*a+4*t)+.0014*sin(38*a-7*t)+.0015*cos(18*t+8*a))*sin(a*2)*smooth(d/.11);
        const x=cut+(rx+wave-cut)*mix(u,sin(a),smooth(d/.17));
        const cy=d<=join?ny:.53-d+(ny-.53+join)*(1-smooth((d-join)/.085));
        const y=mix(cy,d<.233?sy:.53-d,u**2);
        const z=mix(abs(nz),rz,smooth((d-join)/.18))*cos(a)+sz*sin(a)**5+wave;
        return [x,y,z*face];
      }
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
      const reach=t*(.049+.009*cos(angle))+scallop;
      const x=(.073+reach)*sin(angle)+.012*t*(1-u);
      const z=(.074+.047*t)*cos(angle)+.018*t+.004*sin(u*21)*t;
      return [x,.549-.053*max(0,cos(angle))-.059*t-scallop+.005*sin(u*12)*t,z];
    }
    patch('Fall',lace,136,18,collar);
    patch('CollarStand',linen,68,5,(u,t)=>{
      const p=collar(u,0),q=neck(u<.45,u<.45?1-u/.45:(u-.45)/.55);
      return p.map((v,i)=>mix(v,q[i],t));
    });
    patch('ScallopBinding',thread,136,2,(u,t)=>{
      const [x,y,z]=collar(u,.975+t*.025);return [x+.0005,y,z+.0006*cos(u*PI)];
    });
    function arm(u,t,cuff=false){
      const a=tau*u-.5*PI,c=cos(a),s=sin(a),j=(1-s)/2;
      const [ax,ay,az]=seam(j);
      const l=cuff?1:t,release=smooth(l/.22);
      const puff=.024*bell((l-.19)/.145)+.025*bell((l-.84)/.18);
      const gather=(.009*bell((l-.134)/.08)+.007*bell((l-.946)/.065))*sin(a*23+3*l+sin(5*a));
      const folds=.007*sin(7*a+4*l+1.4*sin(8*l+3*a))+.003*sin(13*a-6*l+sin(16*l))+ .0035*sin(34*l+3*sin(3*a)+2*a)+gather;
      const r=.035+(1-smooth((l-.875)/.125))*(.023+puff+folds)+.005*sin(5*a+3)*bell((l-.96)/.05);
      const w=cuff?.043*t+.005*abs(sin(PI*12*u))*t**5:0;
      const depth=clamp(l/.28);
      const x=.186+.151*l+r*s+.019*sin(l*PI)+.009*t*Number(cuff);
      const y=.504-.575*l+.009*s-.093*(1-depth)*(1-s)-w;
      return [mix(ax,x,release),mix(ay,y,release),mix(Math.sign(c)*az,c*r+.046*l*l,release)];
    }
    patch('Sleeve',sleeve,128,78,arm);
    patch('Wrist',linen,120,9,(u,t)=>arm(u,t,true));
    for(const bottom of [0,1])patch('WristCord'+bottom,thread,120,2,(u,t)=>{
      const [x,y,z]=arm(u,bottom?.964+.036*t:.04*t,true);
      return [x+.0007*sin(tau*u-PI/2),y,z+.0007*cos(tau*u-PI/2)];
    });
    for(const k of [0,1])patch('EyeFastener'+k,hole,14,6,(u,t)=>{
      const [x,y,z]=arm(.265,.33+.36*k,true);
      return [x+(.0032+.00085*cos(t*tau))*cos(tau*u),y+(.0032+.00085*cos(t*tau))*sin(tau*u),z+.001+.00085*sin(t*tau)];
    });
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const file=garment('7241/4');
  await addShirt(file,false);
  await writeFile('public/assets/models/lem_ad_7241_4.glb',file.encode());
}

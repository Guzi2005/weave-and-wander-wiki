import {
  BufferGeometry,Float32BufferAttribute,CatmullRomCurve3,TubeGeometry,Vector3,Color
} from '../public/vendor/three/build/three.module.js';

// The throw pillows have two sewn panels meeting at a pinched perimeter.
// Coordinates on the cloth run from -1 to 1, with v increasing upwards.
const gaussian=x=>Math.exp(-x*x);
const folds=[
  [-.78,-.23,.042,.013],[-.59,.14,.045,.007],[.48,-.21,.058,.008],[.83,.3,.05,.016]
];
function gathers(t,d){
  let fold=0;
  for(const [start,slope,width,depth] of folds){
    const q=(t-start-slope*d)/(width+.075*d);
    fold+=depth*gaussian((d-.12)/.21)*(gaussian(q)-.35*gaussian(q-1.6));
  }
  return fold;
}
function surface(u,v,face,blue){
  const a=Math.abs(u),b=Math.abs(v);
  const du=1-a,dv=1-b;
  const x=.317*u*(1-.075*(1-v*v)-.082*b**12);
  const y=.285*v*(1-.062*(1-u*u)-.083*a**12);
  const fill=((1-u*u)*(1-v*v))**.43;
  const wrinkles=gathers((blue?v:-v)+u*.073,du)*(u<0?.89:.68)+gathers((blue?-u:u)+v*.073,dv)*(v<0?1.4:.76);
  const loft=(blue?.128:.119)*fill-wrinkles*Math.min(1,fill*4);
  // Twist the corners slightly, then tip the back towards the bench.
  const z=face*loft+.013*u*v+.01*Math.sin(v*4+u*3)*a**3;
  const roll=blue?-.105:.064,lean=blue?.23:.29;
  const height=x*Math.sin(roll)+y*Math.cos(roll);
  const h=height*Math.cos(lean)+z*Math.sin(lean);
  // Spread the stuffing at the contact patch rather than letting the lower
  // edge penetrate the long seat. Preserve a small clearance for the cord.
  const bottom=h+.252;
  return new Vector3(
    (blue?-1.467:-.83)+x*Math.cos(roll)-y*Math.sin(roll),
    (blue?.711:.716)+.5*(bottom+Math.hypot(bottom,.018)),
    (blue?-.244:-.215)+z*Math.cos(lean)-height*Math.sin(lean)+.026*gaussian(bottom/.086)
  );
}

export function makePillow(panel){
  const blue=panel.blue;
  const positions=[],uv=[],colors=[],indices=[],edge=[];
  const n=76;
  for(const face of [1,-1]){
    const base=positions.length/3;
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const u=2*i/n-1,v=2*j/n-1;
      const point=surface(u,v,face,blue);
      positions.push(...point);
      uv.push((panel.u+i/n*panel.width)/4096,(panel.v+(1-j/n)*panel.height)/1024);
      const border=1-Math.max(Math.abs(u),Math.abs(v));
      const light=(1-.16*gaussian(border/.06))*(1-.32*gaussian((point.y-.72)/.05));
      colors.push(light,light,light);
      if(i===n||j===n)continue;
      const a=base+j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;
      if(face===1)indices.push(a,b,d,a,d,c);
      else indices.push(a,d,b,a,c,d);
    }
  }
  const body=new BufferGeometry();
  body.setAttribute('position',new Float32BufferAttribute(positions,3));
  body.setIndex(indices);
  body.computeVertexNormals();
  const normals=Array.from(body.attributes.normal.array);
  for(let side=0;side<4;side++)for(let i=0;i<n;i+=2){
    const s=2*i/n-1;
    const [u,v]=[[s,-1],[1,s],[-s,1],[-1,-s]][side];
    edge.push(surface(u,v,0,blue));
  }
  const cord=new TubeGeometry(new CatmullRomCurve3(edge,true),n*4,.0048,8,true);
  const piping=new Color(blue?'#d8baa0':'#b7956d');
  const base=positions.length/3;
  for(const index of cord.index.array)indices.push(base+index);
  for(let i=0;i<cord.attributes.position.count;i++){
    positions.push(...new Vector3().fromBufferAttribute(cord.attributes.position,i));
    normals.push(...new Vector3().fromBufferAttribute(cord.attributes.normal,i));
    colors.push(...piping);
    uv.push(.75,.75);
  }
  return {positions,normals,colors,uv,indices};
}

// Counted-thread star, nested diamonds and alternating stepped border.
export function starCloth(u,v){
  const x=Math.abs(Math.floor(u*95)-47),y=Math.abs(Math.floor(v*83)-41);
  const navy=0x193f58,cream=0xffedca,red=0xc65c39,gold=0xe8ae55,blue=0x487692;
  const edge=Math.min(47-x,41-y);
  if(edge===3||edge===10)return cream;
  if(edge===4||edge===9)return navy;
  if(edge>4&&edge<9){
    const t=47-x<41-y?y:x;
    return Math.abs(t%8-4)+Math.abs(edge-6.5)<2.6?gold:blue;
  }
  if(edge<4)return blue;
  function star(a,b,r){
    const m=Math.max(a,b),s=Math.min(a,b);
    return (m<=r&&m+s<=r*1.1)||(m<=.72*r&&s>=2*m-r);
  }
  const d=x+y;
  if(d<=2)return cream;
  if(d<=5)return red;
  if(d<=7)return gold;
  if(d<=10)return navy;
  if(star(x,y,23)){
    if(Math.abs(d-14)<1&&Math.min(x,y)>=3)return red;
    if(Math.min(x,y)<1||x===y)return gold;
    return cream;
  }
  if(star(x,y,26))return navy;
  const a=Math.abs(x-27),b=Math.abs(y-20);
  if(a+b<=2)return red;
  if(a+b<=4)return gold;
  if(star(a,b,7))return cream;
  if(star(a,b,9))return navy;
  if(Math.abs(x-31)+y<=3||x+Math.abs(y-28)<=1)return gold;
  if(Math.abs(d-28)<1&&Math.max(x,y)<22)return gold;
  return blue;
}

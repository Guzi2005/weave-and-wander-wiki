import * as T from '../vendor/three/build/three.module.js';
import {SCALP_CENTER} from './scalp-surface.js';

const {CatmullRomCurve3,Vector3}=T;
const {cos,sin,PI,exp,min,max}=Math,turn=2*PI;
export const birzaiDefaults={height:16,taper:.64,brim:2.2,slope:28,color:'#191715'};
export const birzaiFields=[
 ['height','冠高',12,21,.1,'cm'],['taper','冠顶宽度比',.48,.82,.01,''],
 ['brim','檐宽',1,5,.1,'cm'],['slope','檐下倾角',0,50,1,'°']
];
export function hatParameters(input={}){
 const p={...birzaiDefaults};
 for(const [key,,lo,hi] of birzaiFields)if(Number.isFinite(input[key]))p[key]=T.MathUtils.clamp(input[key],lo,hi);
 if(/^#[0-9a-f]{6}$/i.test(input.color))p.color=input.color;
 return p;
}

// Shared by the dense museum mesh, node preview, export and wardrobe.
export function feltGeometry(params,mesh,fine=false){
const {height,taper,brim,slope}=hatParameters(params);
const aspect=1.128,unit=.57/(turn*300*Math.sqrt((1+aspect**2)/2));
let seed=4217;
const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
// Radii and centre heights on an 860-wide calibration image. Projecting
// the circular sections at 26 degrees accounts for foreshortening at the top.
const pitch=26*PI/180;
const profile=[[0,90],[38,84],[68,77],[99,79],[124,88],[152,104],[181,126],[204,149],
 [221,179],[239,223],[256,280],[275,347],[294,413],[316,480],[333,522],[351,552],[378,573],[406,588]];
// Deform the meridian before taking its normal to retain the felt thickness.
const curve=new CatmullRomCurve3(profile.map(([r,y])=>{
 const crown=max(0,min(1,(522-y)/380)),delta=max(0,r-333);
 const span=delta*brim/2.2;
 const fall=span*Math.tan(slope*PI/180)-delta*Math.tan(28*PI/180);
 const h=(590-y+(height/16-1)*max(0,522-y))/cos(pitch);
 return new Vector3(r*(1+crown*(taper/.64-1))+span-delta,h-fall,0);
}));
const c=t=>curve.getPointAt(t),dir=t=>curve.getTangentAt(t);
const len=curve.getLength(),sWidth=6;
function section(t,angle=0){
 const q=c(t),v=dir(t);
 // A rolled cross-section joins both skins at the free cut edge.
 return [t===0?0:q.x+sWidth*(v.x*sin(angle)-v.y*cos(angle)),q.y+sWidth*(v.y*sin(angle)+v.x*cos(angle))];
}
const gauss=x=>exp(-x*x);
function point(a,[r,y]){
 const rim=gauss((r-333-70*brim/2.2)/(63*brim/2.2)),top=gauss((y-76-479*height/16)/72),tx=sin(a)*r,tz=cos(a)*r;
 const tilt=(r/400)*(3.2*cos(3*a+.1)+1.5*sin(5*a+.4)+.66*sin(9*a));
 const radius=r+tilt+rim*(2.5*sin(6*a+.8)+6*cos(a*2-.2)-6)+r/400*.32*sin(31*a);
 const dent=top*(19*gauss((tx-18)/78)*gauss((tz+6+.17*tx)/43)-4*gauss((tx-11)/80)*gauss((tz-36+.17*tx)/18));
 const x=radius*sin(a)+12*gauss((y-385)/206)-rim*(4*cos(a)+2);
 const level=y-dent+rim*(7*sin(a)+3*cos(5*a)+1.5*sin(10*a-.9))+top*(tx*.025-tz*.04);
 return new Vector3(x,level,aspect*radius*cos(a)).multiplyScalar(unit);
}
const radial=fine?320:128,rings=fine?120:60,curveSteps=fine?12:6,tip=rings/5;
const vertices=[],uv=[],indices=[],color=[];
// Planar UV islands at the two poles avoid radial streaks in the nap.
const end=rings*2+curveSteps;
for(const [start,last,cap] of [[0,tip,true],[tip,end-tip,false],[end-tip,end,true]]){
for(let j=start;j<=last;j++){
 const t=min(1,j/rings,(rings*2+curveSteps-j)/rings);
 const b=PI*max(0,min(1,(j-rings)/curveSteps)),span=section(t,b);
 const pole=j===0||j===end;
 const row=vertices.length/3;
 for(let i=0;i<=(pole?0:radial);i++){
   const a=(i/radial-.5)*turn,p=point(a,span),inside=b/PI;
   const light=(1-.37*inside)*(1-.26*gauss(span[0]/72))*(1+.034*sin(3*a+.8)*t);
   vertices.push(...p.toArray());
   if(cap)uv.push(p.x/.099,p.z/.099);
   else uv.push(i/radial*6,(t*len+b*sWidth)/304);
   color.push(light,light,light);
   if(j===end){
     for(let m=row-radial-1;m<row-1;m++)indices.push(m,row,m+1);
   }else if(j===1&&i){
     indices.push(0,row+i-1,row+i);
   }else if(j>start&&i){
     const k=vertices.length/3-1;
     indices.push(k-radial-2,k-1,k,k-radial-2,k,k-radial-1);
   }
 }
}
}
mesh('FeltShell',0,vertices,indices,uv,color);

// Two rows at fixed meridian distances. Both ends of each thread sink into the felt.
const P=[],I=[],C=[];
for(const inset of [12,27]){
 const t=1-inset/len,span=section(t),count=Math.round(turn*span[0]/15);
 const along=section(t+.0005);
 const sides=fine?6:4,steps=fine?7:4;
 for(let i=0;i<count;i++){
   const a=turn*(i+.028*noise())/count;
   const width=(.76+noise()*.13)*turn/count;
   const shade=.065+noise()*.055;
   for(let j=0;j<=steps;j++){
     const f=j/steps,theta=a+width*f;
     const centre=point(theta,span);
     const tangent=point(theta+.001,span).sub(centre).normalize();
     const normal=point(theta,along).sub(centre).cross(tangent).normalize();
     const transverse=tangent.clone().cross(normal);
     centre.addScaledVector(normal,unit*(.84-1.95*(2*f-1)**6));
     const base=P.length/3;
     for(let k=0;k<sides;k++){
       const phi=turn*k/sides;
       const p=centre.clone().addScaledVector(normal,unit*.78*cos(phi)).addScaledVector(transverse,unit*.90*sin(phi));
       P.push(...p.toArray());C.push(shade,shade*.91,shade*.77);
       if(j){
         const x=base+k,y=base+(k+1)%sides;
         I.push(x-sides,y-sides,x,x,y-sides,y);
       }
     }
   }
 }
}
mesh('Double row of brim stitches',1,P,I,[],C);
// Short fibres lifting off the felt, concentrated at the silhouette.
const hair=[],faces=[],shades=[];
for(let n=0;n<(fine?10500:3200);n++){
 const t=.035+.964*Math.sqrt(noise()),a=turn*noise(),surface=point(a,section(t));
 const side=point(a+.002,section(t)).sub(surface).normalize();
 const down=point(a,section(t+.0001)).sub(surface).normalize();
 const normal=down.clone().cross(side).normalize();
 const angle=noise()*turn;
 const strand=side.clone().multiplyScalar(cos(angle)).addScaledVector(down,sin(angle));
 const right=strand.clone().cross(normal).normalize();
 const base=hair.length/3,reach=unit*(1.2+noise()*5),tint=.007+.027*noise()**3;
 for(const [f,lift,width] of [[0,-.27,.38],[.56,1.1,.27],[1,1.45,.04]]){
   for(const sign of [-1,1]){
     const p=surface.clone().addScaledVector(normal,lift*unit).addScaledVector(strand,reach*f).addScaledVector(right,width*unit*sign);
     hair.push(...p.toArray());shades.push(tint,tint*.94,tint*.84);
   }
 }
 for(const k of [base,base+2])faces.push(k,k+1,k+2,k+2,k+1,k+3);
}
mesh('Short felt fibres',1,hair,faces,[],shades);
}

export function buildBirzaiHat(input={}){
 const params=hatParameters(input),group=new T.Group();
 group.name='birzai-felt';
 group.userData.parameters=params;
 const base=new T.Color(params.color);
 feltGeometry(params,(name,material,vertices,index,uv,colors)=>{
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   g.setIndex(index);g.computeVertexNormals();
   if(!material){
     let seed=4217;
     for(let i=0;i<colors.length;i+=3){
       seed=(Math.imul(1664525,seed)+1013904223)>>>0;
       const tint=.84+.32*seed/4294967296;
       for(let c=0;c<3;c++)colors[i+c]*=tint;
     }
   }
   const color=!material?base:name.startsWith('Short')?base.clone():base.clone().lerp(new T.Color(0xffffff),.75);
   // glTF limits both baseColorFactor and vertex colour to [0,1].
   // Redistribute the highlights between the two before export.
   const rgb=color.toArray();
   for(let c=0;c<3;c++){
     let peak=1;
     for(let i=c;i<colors.length;i+=3)peak=Math.max(peak,colors[i]);
     const gain=name.startsWith('Short')?86:1;
     const factor=Math.min(1,rgb[c]*peak*gain);
     for(let i=c;i<colors.length;i+=3)colors[i]=factor?Math.min(1,colors[i]*rgb[c]*gain/factor):0;
     rgb[c]=factor;
   }
   color.fromArray(rgb);
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   const m=new T.MeshStandardMaterial({vertexColors:true,color,roughness:.96,side:T.DoubleSide});
   const obj=new T.Mesh(g,m);obj.name=name;group.add(obj);
 });
 return group;
}

export function wornBirzaiHat(input={}){
 const hat=buildBirzaiHat(input);
 // The game head is wider and rounder than the reference ellipse.
 hat.scale.set(3.94,3.55,3.58);
 hat.position.copy(SCALP_CENTER);
 const {brim,slope}=hat.userData.parameters;
 // Keep a steep, wide brim above the eyes without changing the GLB.
 hat.position.y+=.101+Math.max(0,brim*Math.tan(slope*PI/180)-2.2)*.028;
 return hat;
}

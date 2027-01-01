// ŠAM E–O 23/1-5, LIMIS 211140388. Coordinates in the frontal photograph.
// Cross sections, concealed returns and bead sizes are reconstruction choices.
import {Vector3,CatmullRomCurve3,Color} from '../public/vendor/three/build/three.module.js';
import {materialStyles} from '../public/experience/beads/material-styles.js';
const {PI,sin,cos,abs,sqrt,hypot,min,max,exp}=Math,turn=2*PI;
const V=(x,y,z)=>new Vector3(x,y,z);
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=x=>min(1,max(0,x));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const gold=materialStyles.amber.find(s=>s.id==='amber-gold');
const wax=materialStyles.amber.find(s=>s.id==='amber-wax');
const cx=398;
// Height, half span and depth of the display. The nape is much shorter
// than the sloping front. A spline keeps shoulder and neck tangents continuous.
const sections=[[34,69,65],[39,73,69],[73,76,72],[110,81,78],[136,89,82],
 [160,100,88],[179,109,94],[195,116,100],[211,134,107],[230,166,116],
 [256,198,128],[284,207,140],[315,202,152],[364,180,171],[410,151,182],[430,140,180],[438,132,171]];
function section(y,n){
  let i=1;
  while(i<sections.length-1&&sections[i][0]<y)i++;
  const a=sections[i-1],b=sections[i],p=sections[max(0,i-2)],q=sections[min(sections.length-1,i+1)];
  const h=b[0]-a[0],t=clamp((y-a[0])/h);
  return mix(a[n],b[n],smooth(t))+h*t*(1-t)*((1-t)*(b[n]-p[n])/(b[0]-p[0])-t*(q[n]-a[n])/(q[0]-a[0]));
}
// Solve for bead centres on the offset surface. The offset grows on
// the shoulder where the outward normal has a vertical component.
function surface(a,y,offset=0){
  const s=sin(a),c=cos(a),w=section(y,1),d=section(y,2);
  const dr=(section(y+.1,1)-section(y-.1,1))*5;
  const dd=(section(y+.1,2)-section(y-.1,2))*5;
  const lift=offset*hypot(s/w,c/d,s*s*dr/w+c*c*dd/d);
  return V(cx+w*s*(1+lift),y,d*c*(1+lift));
}
// Angles at the sides run round the neck, not across an ellipse in space.
// Interior knots follow the asymmetrical left and right descents separately.
const fronts=[
 [[296,167],[295,192],[297,217],[303,243],[317,278],[333,301],[353,318],[370,325],[387,328],[407,324],[429,314],[448,298],[465,278],[483,246],[495,217],[500,192],[499,170]],
 [[286,184],[284,204],[286,230],[294,267],[305,297],[321,330],[342,349],[365,360],[383,364],[404,361],[428,353],[447,340],[462,320],[479,292],[491,262],[504,226],[511,198],[510,181]]
];
function loop(k){
  const knots=fronts[k].map(([x,y])=>{
    let lo=0,hi=PI/2;
    for(let i=0;i<18;i++){
      const t=(lo+hi)/2;
      if(surface(t,y,6.1).x-cx<abs(x-cx))lo=t;else hi=t;
    }
    return V(Math.sign(x-cx)*(lo+hi)*50,y,0);
  });
  const back=[[-PI,153+17*k],[-2.48,154+17*k],[-2.03,156+17*k],[-1.73,160+17*k]];
  const nodes=[...back.map(([a,y])=>V(a*100,y,0)),...knots,...back.slice(1).reverse().map(([a,y])=>V(-a*100,y-2,0))];
  const side=nodes.map(v=>surface(v.x/100,v.y,6.1));
  const guide=new CatmullRomCurve3(side,true);
  // Fair the cord over the shoulder in arc length, then return it
  // to the offset surface. Keep the front and the low points registered.
  guide.arcLengthDivisions=2400;
  const sample=Array.from({length:1200},(_,i)=>guide.getPointAt(i/1200));
  const points=sample.map((point,i)=>{
    const sigma=mix(23,3,smooth((point.y-185)/91));
    const p=V(0,0,0);
    let total=0;
    for(let j=-66;j<=66;j+=2){
      const weight=exp(-.5*(j/sigma)**2);
      p.addScaledVector(sample[(i+j+sample.length)%sample.length],weight);
      total+=weight;
    }
    p.divideScalar(total);
    const a=Math.atan2((p.x-cx)/section(p.y,1),p.z/section(p.y,2));
    return surface(a,p.y,6.1);
  });
  const curve=new CatmullRomCurve3(points,true);
  curve.arcLengthDivisions=3600;
  const length=curve.getLength();
  const at=s=>curve.getPointAt(((s%length)+length)%length/length);
  let phase=0;
  for(let s=0;s<length;s+=.2)if(at(s).y>at(phase).y)phase=s;
  // Start on a clear bead at the bottom. Allocate pitch by the two
  // different axial thicknesses. An even count closes the repeat at the nape.
  const count=2*Math.round(length/(k?20.15:20.9)),pitch=length/count;
  const beads=Array.from({length:count},(_,j)=>{
    const s=phase+j*pitch,centre=at(s),tangent=at(s+.5).sub(at(s-.5)).normalize();
    const flat=j%2===1,seed=j*17.91+k*9.4;
    const radius=(flat?6.15:5.92)*(1+.041*sin(seed)+.023*cos(seed*2.5));
    return {centre,tangent,radius,flat,seed,half:pitch*(flat?.409:.592)};
  });
  return {beads,at,length};
}
export const strands=[loop(0),loop(1)];

export function finishAmber(name,mat,json){
  const clear=name==='gold',preset=clear?gold:wax;
  if(!clear&&name!=='wax')return;
  mat.extras={preset:preset.id};
  mat.doubleSided=false;
  mat.pbrMetallicRoughness.roughnessFactor=preset.bead.finish.surface.roughness;
  const ext=mat.extensions={KHR_materials_clearcoat:{clearcoatFactor:clear?.46:.18,clearcoatRoughnessFactor:clear?.13:.24}};
  if(clear){
    ext.KHR_materials_transmission={transmissionFactor:.81*preset.bead.finish.surface.transmit};
    ext.KHR_materials_ior={ior:1.54};
    ext.KHR_materials_volume={thicknessFactor:.0075,attenuationDistance:.006,attenuationColor:[1,.56,.18]};
  }
  json.extensionsUsed=[...new Set([...(json.extensionsUsed||[]),...Object.keys(ext)])];
}
function jewel(grid,{centre,tangent:t,radius,half,flat,seed}){
  const n=V(0,0,1).cross(t).normalize(),v=t.clone().cross(n);
  const preset=flat?wax:gold;
  const base=new Color(preset.bead.color),flow=preset.bead.finish.layers[0];
  const pale=new Color(flow.color),bore=.82;
  const edge=Math.asin(bore/radius);
  // Revolve a pierced oval around the actual cord, then close its bore.
  grid(24,18,(u,f,i,j)=>{
    const a=turn*u,phi=mix(edge,PI-edge,min(j,17)/17);
    const r=radius*sin(phi)*(1+.018*sin(3*a+seed)*sin(phi));
    const z=j===18?-half*cos(edge):-half*cos(phi);
    const p=centre.clone().addScaledVector(t,z).addScaledVector(n,r*cos(a)).addScaledVector(v,r*sin(a)*(.96+.035*sin(seed)));
    const vein=sin(3*phi+seed+1.5*cos(a+seed)+.45*sin(5*a+2*phi));
    const colour=base.clone().lerp(pale,flat?.38+.23*vein+.13*cos(seed):.085+.07*vein);
    colour.multiplyScalar((.75+.25*sin(phi))*(1+.12*sin(seed*3)));
    if(!flat){
      // Vary the length of the coloured light path through the bead.
      // The underside catches a narrow band of transmitted honey light.
      const down=(p.y-centre.y)/radius;
      const honey=clamp(.41+.27*cos(seed)+.22*sin(seed*4.1)+.11*vein);
      const arc=exp(-(((down-.61+.085*vein)/.23)**2));
      colour.r*=.85+.63*honey+.72*arc;
      colour.g*=.31+1.34*honey+1.82*arc;
      colour.b*=.45+honey+arc;
    }
    return [...p.toArray(),0,0,colour.toArray()];
  });
}

function display(grid,set){
  const end=set?404:438;
  // Flared shoulders with a recessed, shallow back. Keep the cord bed unchanged.
  function stand(a,y){
    const p=surface(a,y);
    if(set)return p;
    const fall=smooth((y-208)/185);
    const shoulder=39*smooth((y-193)/72)*(1-smooth((y-265)/143));
    p.x+=(shoulder-19*fall)*sin(a)*smooth((abs(p.x-cx)-115)/51);
    if(p.z<0)p.z*=1-.73*smooth((y-195)/169);
    p.z-=18*fall*smooth((y-366)/72);
    p.y+=29*(1-smooth((y-34)/103));
    return p;
  }
  const near=Array.from({length:450},(_,i)=>strands.flatMap(s=>s.beads).filter(b=>abs(b.centre.y-i)<30));
  grid(208,240,(u,t)=>{
    const a=(u-.5)*turn,y=mix(34,end,t),p=stand(a,y);
    const cap=smooth((90-y)/56);
    p.y+=cap*(1+6*cos(a)-4*sin(a));
    // The ensemble support tucks inside the vest below the neckline.
    if(set){
      // Tuck the lateral surface behind the vest. Keep the bead support
      // untouched along the centre. Round the two shoulders at the top.
      const side=abs(sin(a));
      const lip=146*sqrt(max(0,1-((y-166)/218)**2));
      const x=abs(p.x-396);
      const shoulder=51*smooth((y-160)/41)*(1-smooth((y-201)/39))*side**16;
      p.x+=Math.sign(sin(a))*shoulder;
      if(p.z>0){
        const inset=smooth((x-lip+26)/24)*smooth((y-211)/29)*(1-smooth((y-300)/54));
        p.z*=1-.19*inset-.15*smooth((y-364)/40);
      }else p.z*=1-.28*smooth((y-155)/82);
    }
    let contact=0;
    for(const {centre:c} of near[Math.round(y)]){
      const d=p.distanceToSquared(c);
      if(d<640)contact+=exp(-d/79)*.42+exp(-d/202)*.05;
    }
    const tone=(1-min(.58,contact))*(.99-.11*smooth((y-380)/58));
    return [...p.toArray(),0,0,[tone,.982*tone,.943*tone]];
  });
  // Rounded rim and recessed top, plus a closed foot.
  for(const top of [true,false]){
    const y=top?34:end;
    grid(208,16,(u,t)=>{
      const a=(u-.5)*turn,p=stand(a,y),r=1-t;
      p.x=cx+(p.x-cx)*r;p.z*=r;
      if(top)p.y+=1+r*(6*cos(a)-4*sin(a))-1.1*sin(min(1,t*6)*PI)+6*smooth(t*5);
      else if(set)p.z*=p.z<0?.612:.85;
      else p.y+=1.2*smooth(t*5);
      const c=top?.99-.26*smooth(t*5):.8;
      return [...p.toArray(),0,0,[c,c*.98,c*.94]];
    },top);
  }
}
export function necklace(batch,set){
  batch('Display_bust','porcelain',grid=>display(grid,set));
  for(const [k,s] of strands.entries()){
    const key='Necklace_'+(k?'outer':'inner');
    for(const name of ['gold','wax'])batch(key+'_'+name,name,grid=>{
      for(const b of s.beads)if(b.flat===(name==='wax'))jewel(grid,b);
    });
    batch(key+'_cord','cord',grid=>{
      grid(7,512,(u,v)=>{
        const d=s.length*v,p=s.at(d),t=s.at(d+.2).sub(s.at(d-.2)).normalize();
        const n=V(0,0,1).cross(t).normalize(),q=t.clone().cross(n);
        p.addScaledVector(n,.64*cos(turn*u)).addScaledVector(q,.64*sin(turn*u));
        return [...p.toArray(),0,0,[.38,.13,.028]];
      });
    });
  }
}

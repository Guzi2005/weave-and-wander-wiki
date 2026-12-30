import {armSectionAt} from '../public/library/garment-patterns-model.js';
import {MathUtils,Vector3} from '../public/vendor/three/build/three.module.js';
import {linenPanels} from '../public/experience/flat-cut/panels.js';

const {sin,cos,PI}=Math;
const {lerp,smoothstep}=MathUtils;

// One continuous length of linen on either side. No waist seam. Use the same
// shared particles, material distances and contact solver as the Käised.
// РУБАХА ЖЕНСКАЯ supplies the seam topology. Fit the doll independently
// in torso, upper arm and arm length. Legacy cm options are grading inputs.
// Compare cuff and underarm construction, not dimensions or shoulder inserts:
// https://baza.honchar.org.ua/upload/2021/12/Honchar_museum_katalog_vishivok_KN_20952.pdf#page=5
export function drapeLinen({sleeveWidth=60,gussetLeg=15}={}){
  if(!(sleeveWidth>=48&&sleeveWidth<=72&&gussetLeg>=10&&gussetLeg<=18))
    throw new RangeError('袖片宽度 48–72 cm，腋下三角直角边 10–18 cm');
  const {root,points,solve,W,H,A,G,S,waist,slit,front,back,count,arms,seamPull,width,length,leg,panelWidth}
    =linenPanels({sleeveWidth,gussetLeg});
  const samples=[],belted=[];
  function settle(output,rx,rz){
    solve(9.81,1.12,display=>{
      display.forEach((p,i)=>{(output[i]??=new Vector3()).copy(p)});
    },(i,p)=>{
      if(i>=count||points[i].rest.y>1.86)return false;
      // Carry the linen down from the yoke rather than pulling it in under
      // the bust. Blend into the shoulder contact surface without a step.
      const upper=smoothstep(p.y,1.48,1.75);
      const hip=smoothstep(1.39-p.y,0,.46);
      const ease=smoothstep(p.y,1.27,1.70);
      const q=Math.hypot(p.x/(rx+.011*upper+.059*hip),p.z/(rz+.037*ease+.055*hip));
      if(q<1&&q>0){p.x/=q;p.z/=q}
      return true;
    });
    for(let i=0;i<12;i++)root.userData.advance(1/60);
  }
  settle(samples,.237,.163);
  // Anchor a row under the woven band and settle again. Compression is
  // transmitted through the warp, leaving the blouse free to puff above it.
  for(const piece of [front,back])for(let col=0;col<=W;col++){
    const a=PI*(col/W-.5);
    for(let j=waist-1;j<=waist;j++){
      const point=points[piece.at(col,j)];
      point.rest.set(.195*sin(a),1.49+.021*(waist-j),(piece===front?1:-1)*.16*cos(a));
      point.fixed=true;
    }
  }
  settle(belted,.207,.157);
  // Recheck the filtered surface against the same forearm profile as the mannequin.
  for(const {sleeve,sign} of arms)for(const id of new Set(sleeve.ids)){
    for(const state of [samples,belted]){
      const p=state[id];
      if(p.y>1.67||points[id].fixed)continue;
      const [,x,z,rx,rz]=armSectionAt(p.y);
      const dx=p.x-sign*x,dz=p.z-z;
      const margin=.008+.014*smoothstep(p.y,1.25,1.32);
      const r=Math.hypot(dx/(rx+margin),dz/(rz+margin));
      if(r>0&&r<1){p.x+=dx*(1/r-1);p.z+=dz*(1/r-1)}
    }
  }
  // Preserve fullness from the gusset to the start of the cuff gathers.
  for(const state of [samples,belted])for(const {sleeve} of arms){
    for(let j=G;j<S;j++){
      const ring=Array.from({length:2*A},(_,i)=>state[sleeve.at(i,j)]);
      const cx=ring.reduce((s,p)=>s+p.x,0)/ring.length;
      const cz=ring.reduce((s,p)=>s+p.z,0)/ring.length;
      const free=smoothstep(j,G,G+5)*(1-smoothstep(j,S-4,S));
      const fullness=width/(2*PI)*.81;
      for(const p of ring){
        const dx=p.x-cx,dz=p.z-cz,r=Math.hypot(dx,dz);
        if(r<1e-6||r>=fullness)continue;
        const lift=(fullness/r-1)*free*.82;
        p.x+=dx*lift;p.z+=dz*lift;
      }
    }
  }
  // Distribute sharp warp kinks above the cuff over adjacent rows.
  for(const {sleeve} of arms)for(const state of [samples,belted]){
    for(let pass=0;pass<4;pass++)for(let i=0;i<2*A;i++){
      const row=Array.from({length:S+1},(_,j)=>state[sleeve.at(i,j)].clone());
      for(let j=G+1;j<S;j++){
        const midpoint=row[j-1].clone().lerp(row[j+1],.5);
        state[sleeve.at(i,j)].lerp(midpoint,.46*smoothstep(j,G,S-7));
      }
    }
  }
  // Bridge the two armhole seams across the gusset. A radial projection
  // alone can send neighbours to opposite sides of the arm cylinder.
  // Keep the front and back faces on their own side of the contact patch.
  for(const state of [samples,belted])for(const {sleeve,gusset,sign} of arms){
    const zone=new Map();
    for(let j=0;j<=A+G+4;j++)for(let i=0;i<=W/3;i++){
      const col=sign<0?i:W-i;
      zone.set(front.at(col,j),1);zone.set(back.at(col,j),-1);
    }
    for(let j=0;j<=G+7;j++)for(let i=0;i<=2*A;i++){
      const id=sleeve.at(i,j);
      if(!zone.has(id))zone.set(id,i<A?1:-1);
    }
    for(const id of gusset.ids)if(!zone.has(id))zone.set(id,Math.sign(state[id].z-.008));
    for(const [id,face] of zone){
      const p=state[id],x=Math.abs(p.x);
      const pressure=smoothstep(p.y,1.51,1.62)*(1-smoothstep(p.y,1.74,1.84))
          *smoothstep(x,.10,.15)*(1-smoothstep(x,.245,.298));
      if(!pressure||points[id].fixed)continue;
      const [,cx,cz]=armSectionAt(p.y);
      const z=p.z-cz;
      // Keep the underarm fold free below the junction and around the
      // actual side seam, where both faces share exactly one particle.
      const room=.123+.018*(1-smoothstep(p.y,1.61,1.75));
      const f=smoothstep(Math.abs(z),.001,.04);
      p.z+=Math.sign(z||face)*Math.max(0,room-Math.abs(z))*pressure*f;
      if(x<cx&&Math.abs(z)<.05)p.x-=sign*.012*pressure*(1-f);
    }
  }
  const vertices=[],indices=[];
  function emit(piece,flip,describe){
    const idx=piece.mesh.geometry.index.array;
    for(let i=0;i<idx.length;i+=3){
      const [a,b,c]=[piece.ids[idx[i]],piece.ids[idx[i+1]],piece.ids[idx[i+2]]];
      indices.push(a,flip?c:b,flip?b:c);
    }
    piece.ids.forEach((id,i)=>{
      if(!vertices[id])vertices[id]=describe(i%piece.columns,Math.floor(i/piece.columns),samples[id],belted[id]);
    });
  }
  for(const piece of [front,back])emit(piece,piece===back,(i,j,p,bound)=>{
    const col=i-Number(piece===front&&i>slit.column);
    const u=((piece===front?col/W:2-col/W)/2+.75)%1;
    const below=Math.max(0,(j-waist)/(H-waist)),v=j<waist?j/(3*waist):(1+2*below)/3;
    // Tuck the same cloth under the existing sash and skirt, retaining the
    // solved folds above it and the full free drape in the unbelted morph.
    const a=2*PI*u;
    const tucked=new Vector3((.174+.283*below)*sin(a),1.49-1.155*below,(.14+.198*below)*cos(a));
    const pos=bound.clone().lerp(tucked,smoothstep(j,waist-3,waist));
    const pull=seamPull(j)*smoothstep(Math.abs(2*col/W-1),.5,1);
    return {pos,delta:p.clone().sub(pos),u,v,pull,below,slit:piece===front&&col===W/2&&j<slit.rows};
  });
  for(const {sleeve,gusset,sign} of arms){
    emit(sleeve,sign<0,(i,j,p,pos)=>({pos,delta:p.clone().sub(pos),u:i/(2*A),v:j/S,sign,
      pull:lerp(seamPull(Math.abs(i-A)),1,smoothstep(j,0,10))}));
    emit(gusset,sign>0,(i,j,p,pos)=>({pos,delta:p.clone().sub(pos),u:0,v:Math.min(j,G-i)/S,sign,
      pull:lerp(seamPull(A+Math.min(i,G-j)),1,smoothstep(Math.min(j,G-i),0,10))}));
  }
  return {vertices,indices,count,cut:{sleeveWidth:width,sleeveLength:length,gussetLeg:leg,panelWidth,triangles:4,unit:"model"},sleeveRows:S,sleeveColumns:2*A};
}

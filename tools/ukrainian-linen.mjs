import {Group,MathUtils,Vector3} from '../public/vendor/three/build/three.module.js';
import {sewnCloth} from '../public/library/sewn-cloth.js';

const {sin,cos,PI}=Math;
const {lerp,smoothstep}=MathUtils;

// One continuous length of linen on either side. No waist seam. Use the same
// shared particles, material distances and contact solver as the Käised.
export function drapeLinen(){
  const root=new Group();
  const {particle,points,panel,bendAcross,solve}=sewnCloth(root,'#fffaf6');
  const W=44,H=94,A=14,S=34,G=4,waist=26;
  const slit={column:W/2,rows:10};
  const samples=[],belted=[];
  function body(f,front){
    return panel(f>0?'LinenFront':'LinenBack',W,H,(i,j,u,v,right)=>{
      const t=2*u-1,b=Math.abs(t),side=Math.sign(t);
      if(front&&((!j&&b>=.5)||(b===1&&j>=A+G)))return front.at(i,j);
      const neck=Math.min(1,b*2),s=Math.max(0,2*b-1);
      const y0=1.96-.133*s**1.55-(f>0?.035:.007)*(1-neck);
      const x0=side*(.116*sin(neck*PI/2)+.145*s);
      const gap=f>0&&j<slit.rows?.016*(1-j/slit.rows)*(1-neck):0;
      const r=Math.min(1,j/A),below=Math.max(0,(j-A)/(H-A));
      const a=t*PI/2,spread=1-(1-r)**1.6;
      const sideZ=j<=A?.105*sin(PI*r)+.04*r:.04*Math.max(0,1-(j-A)/G);
      const y=lerp(y0,1.69,r)-1.344*below;
      const x=lerp(x0,(.267+.007*below)*sin(a),spread)+(side||(right?1:-1))*gap;
      const z=lerp(.10*cos(neck*PI/2),(.224+.004*below)*cos(a),spread)+sideZ*b**3;
      const id=particle(x,y,f*z,'Spine',(!j&&b<=.51)||(!b&&j<3&&f>0));
      if(j<A&&b>.5)points[id].yoke=s*(1-r);
      return id;
    },(u,v)=>[.904*u,1.639*v],undefined,f>0?slit:null,
    v=>lerp(.695,1,smoothstep(v*H,0,A)));
  }
  const front=body(1),back=body(-1,front);
  const count=points.length;
  const arms=[];
  for(const sign of [-1,1]){
    const side=sign<0?'L':'R',col=sign<0?0:W,N=2*A;
    const edge=i=>i<=A?front.at(col,A-i):back.at(col,i-A);
    const seam=[];
    const sleeve=panel('LinenSleeve'+side,N,S,(i,j,u,v)=>{
      if(!j)return edge(i);
      if(i===N&&j>=G)return seam[j];
      const a=2*PI*(u-.5),start=points[edge(i)].rest;
      const blend=Math.min(1,j/7);
      const radius=lerp(.112+.025*sin(PI*.83*v),.074,smoothstep(v,.865,1));
      const cx=.185+.128*(1-(1-v)**1.65);
      const x=sign*(cx+radius*cos(a)),y=lerp(1.775,1.247,v)+.052*cos(a)*(1-v);
      const z=.03*v-radius*sin(a)+(1-2*u)*.045*Math.max(0,1-j/G);
      const id=particle(lerp(start.x,x,blend),lerp(start.y,y,blend),lerp(start.z,z,blend),
        (v<.5?'UpperArm':'Forearm')+side,j===S);
      if(j<9)points[id].yoke=1-j/9;
      if(!i)seam[j]=id;
      return id;
    },(u,v)=>[.896*u,.581*v],undefined,null,v=>
      lerp(lerp(.77,1,smoothstep(v,0,.43)),.535,smoothstep(v,.87,1)));
    for(let i=2;i<N-1;i++){
      const bodice=i<=A?front:back;
      for(let k=1;k<=2;k++)bendAcross(bodice.at(col-sign*k,Math.abs(A-i)),sleeve.at(i,k),
        (k===1?1:1.92)*(.904/W+.581/S));
    }
    const gusset=panel('LinenGusset'+side,G,G,(i,j,u,v)=>{
      if(!j)return front.at(col,A+i);
      if(!i)return sleeve.at(0,j);
      if(i===G)return back.at(col,A+G-j);
      if(j===G)return sleeve.at(N,G-i);
      const q=points[front.at(col,A+i)].rest.clone().lerp(points[sleeve.at(N,G-i)].rest,v);
      return particle(q.x,q.y,q.z,'UpperArm'+side);
    },(u,v)=>[.07*u,.07*v]);
    arms.push({sleeve,gusset,sign});
  }
  function settle(output,rx,rz){
    solve(9.81,1.12,display=>{
      display.forEach((p,i)=>{(output[i]??=new Vector3()).copy(p)});
    },(i,p)=>{
      if(i>=count||points[i].rest.y>1.69)return false;
      const q=Math.hypot(p.x/rx,p.z/rz);
      if(q<1&&q>0){p.x/=q;p.z/=q}
      return true;
    });
    for(let i=0;i<12;i++)root.userData.advance(1/60);
  }
  settle(samples,.2,.156);
  // Anchor a row under the woven band and settle again. Compression is
  // transmitted through the warp, leaving the blouse free to puff above it.
  for(const piece of [front,back])for(let col=0;col<=W;col++){
    const a=PI*(col/W-.5);
    for(let j=waist-3;j<=waist;j++){
      const point=points[piece.at(col,j)];
      point.rest.set(.195*sin(a),1.49+.021*(waist-j),(piece===front?1:-1)*.16*cos(a));
      point.fixed=true;
    }
  }
  settle(belted,.196,.148);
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
    return {pos,delta:p.clone().sub(pos),u,v,below,slit:piece===front&&col===W/2&&j<slit.rows};
  });
  for(const {sleeve,gusset,sign} of arms){
    emit(sleeve,sign<0,(i,j,p,pos)=>({pos,delta:p.clone().sub(pos),u:i/(2*A),v:j/S,sign}));
    emit(gusset,sign>0,(i,j,p,pos)=>({pos,delta:p.clone().sub(pos),u:0,v:j/S,sign}));
  }
  return {vertices,indices,count,sleeveRows:S,sleeveColumns:2*A};
}

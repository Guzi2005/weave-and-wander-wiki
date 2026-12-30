import {Group,MathUtils} from '../../vendor/three/build/three.module.js';
import {sewnCloth} from '../../library/sewn-cloth.js';
const {sin,cos,PI}=Math;
const {lerp,smoothstep}=MathUtils;

// Offline ensemble and interactive block share the same seam particle IDs.
export const partOf=name=>name.includes('Sleeve')?'sleeve':name.includes('Gusset')?'gusset':name.startsWith('Cuff')?'band':'body';

export function linenPanels({sleeveWidth,gussetLeg,pattern:p}){
  const root=new Group();
  const {particle,points,panel,bendAcross,solve}=sewnCloth(root,p?.color??'#fffaf6',name=>p?.cross.includes(partOf(name)));
  const W=p?28:44,H=p?Math.max(22,Math.round(p.height/3)):94,A=p?10:16,S=p?22:34,G=p?4:7,waist=26;
  // Neck mesh half-extents and upper arm capsule in the current mannequin.
  const chestX=.191+.034,chestZ=.139+.023,arm=.076;
  const panelWidth=p?p.chest/100:PI*Math.sqrt((chestX**2+chestZ**2)/2)*1.10;
  const length=p?p.length/100:.581,width=p?p.width/100:2*PI*arm*1.94*(sleeveWidth/60);
  const leg=p?p.insert/100:arm*1.65*(gussetLeg/15);
  const height=p?p.height/100:1.639,hem=p?p.hem/100:.836;
  // Take up the extra weft along the sleeve head, keeping the arm opening
  // independent of sleeve fullness and leaving the bias gusset free.
  const opening=p?p.join/100:2*(1.96-1.553-leg);
  const gather=v=>lerp(lerp(opening/width,1,smoothstep(v,0,.33)),cuff/width,smoothstep(v,.89,1));
  const cuff=p?(p.closed?p.cuff/100:width):.074*2*PI;
  // Pair equal lengths along all four gusset edges. Preserve the hem below.
  const sleeveWarp=j=>j<=G?leg*j/G:lerp(leg,length,(j-G)/(S-G));
  const bodyWarp=j=>j<=A?opening*.5*j/A:j<=A+G?opening*.5+leg*(j-A)/G:
    lerp(opening*.5+leg,height,(j-A-G)/(H-A-G));
  const seamPull=j=>.8*(1-smoothstep(j,0,A+G));
  const ventRows=p?Math.round((H-A-G)*p.vent/100):0;
  const slit={column:W/2,rows:p?(p.open?H+1:p.slit):10};

  function body(f,front){
    return panel(f>0?'LinenFront':'LinenBack',W,H,(i,j,u,v,right)=>{
      const t=2*u-1,b=Math.abs(t),side=Math.sign(t);
      if(front&&((!j&&b>=.5)||(b===1&&j>=A+G&&j<=H-ventRows)))return front.at(i,j);
      const neck=Math.min(1,b*2),s=Math.max(0,2*b-1);
      const y0=1.96-.133*s**1.55-(f>0?.035:.007)*(1-neck);
      const x0=side*(.116*sin(neck*PI/2)+.145*s);
      const gap=f>0&&j<slit.rows?.016*(1-j/slit.rows)*(1-neck):0;
      const r=Math.min(1,j/A),below=Math.max(0,(j-A)/(H-A));
      const a=t*PI/2,spread=1-(1-r)**1.6;
      const sideZ=j<=A?.105*sin(PI*r)+.04*r:.04*Math.max(0,1-(j-A)/G);
      const y=lerp(y0,1.69,r)-(p?height-.27:1.344)*below;
      const ease=p?lerp(panelWidth,hem,below)/.695:1;
      // The side seam passes under the arm, inside the sleeve, even at rest.
      const inset=(p ? .059 : .012)*smoothstep(r,.35,1)*(1-smoothstep(j,A,A+G+3));
      const x=lerp(x0,(chestX*ease+(p?0:.047)*below-inset*b**9)*sin(a),spread)+(side||(right?1:-1))*gap;
      const z=lerp(.10*cos(neck*PI/2),(chestZ*ease+(p?0:.048)*below)*cos(a),spread)+sideZ*b**3;
      const id=particle(x,y,f*z,'Spine',(!j&&b<=.51)||(!b&&j<slit.rows&&f>0&&(!p||j<4)));
      if(j<A&&b>.5)points[id].yoke=s*(1-r);
      return id;
    },(u,v)=>{
      const y=bodyWarp(v*H);
      const flare=p?Math.max(0,(y-opening/2)/(height-opening/2)):smoothstep(v*H,A,H);
      return [lerp(panelWidth,hem,flare)*(p?u-.5:u),y];
    },undefined,f>0?slit:null,
    v=>lerp(.604/panelWidth,1,smoothstep(v*H,0,A)));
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
      const blend=Math.min(1,j/G);
      v=sleeveWarp(j)/length;
      const radius=width*gather(j/S)/(2*PI);
      const drop=p?v*length/.581:v;
      const cx=.185+.128*(1-(1-drop)**1.65);
      const x=sign*(cx+radius*cos(a)),y=lerp(1.775,1.247,drop)+.052*cos(a)*(1-v);
      const z=.03*drop-radius*sin(a)+(1-2*u)*.045*Math.max(0,1-j/G);
      const id=particle(lerp(start.x,x,blend),lerp(start.y,y,blend),lerp(start.z,z,blend),
        (v<.5?'UpperArm':'Forearm')+side,j===S&&(!p||p.closed));
      if(j<9)points[id].yoke=1-j/9;
      if(!i)seam[j]=id;
      return id;
    },(u,v)=>[width*u,sleeveWarp(v*S)],undefined,null,gather);
    for(let i=2;i<N-1;i++){
      const bodice=i<=A?front:back;
      for(let k=1;k<=2;k++)bendAcross(bodice.at(col-sign*k,Math.abs(A-i)),sleeve.at(i,k),
        (k===1?1:1.92)*(panelWidth/W+leg/G));
    }
    const gusset=panel('LinenGusset'+side,G,G,(i,j,u,v)=>{
      if(!j)return front.at(col,A+i);
      if(!i)return sleeve.at(0,j);
      if(i===G)return back.at(col,A+G-j);
      if(j===G)return sleeve.at(N,G-i);
      // Front and back triangles meet on the bias between the two seam tips.
      const first=i+j<=G,b=first?u:1-v,s=first?v:1-u;
      const q=points[(first?front:back).at(col,A)].rest.clone().multiplyScalar(1-b-s)
        .addScaledVector(points[front.at(col,A+G)].rest,b)
        .addScaledVector(points[sleeve.at(0,G)].rest,s);
      return particle(q.x,q.y-.12*b*s,q.z,'UpperArm'+side);
    },(u,v)=>[leg*u,leg*v],undefined,null,null,p?.square?null:(i,j)=>i+j-G);
    if(p?.closed){
      panel('Cuff'+side,N,3,(i,j,u,v)=>{
        if(!j)return sleeve.at(i,S);
        if(i===N)return seam[S+j];
        const q=points[sleeve.at(i,S)].rest;
        const id=particle(q.x,q.y-v*.054,q.z,'Forearm'+side,true);
        if(!i)seam[S+j]=id;
        return id;
      },(u,v)=>[cuff*u,.054*v]);
    }
    arms.push({sleeve,gusset,sign});
  }
  return {root,points,solve,W,H,A,G,S,waist,slit,front,back,count,arms,seamPull,width,length,leg,panelWidth};
}

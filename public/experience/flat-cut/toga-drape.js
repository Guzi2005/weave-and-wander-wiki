import * as T from '../../vendor/three/build/three.module.js';
import {togaPattern} from '../../library/toga-model.js';
import {cutDepth,unit} from '../../library/toga-pattern.js';
const {lerp,clamp,smoothstep}=T.MathUtils;
const v3=(...a)=>new T.Vector3(...a);

// Placement only. The two ends fall on opposite sides of the shoulder.
// Parameterise by the paper's five spans, keeping both tips welded.
function hang(p,fit,v){
  const {returnAt:r,Ph:h,Ps:b,C:c,length:l}=p;
  const [sx,y,z]=fit.left,[rx,ry]=fit.right;
  const hip=ry-p.hip*unit+.158;
  const w=fit.pelvis+.036,d=fit.depth+.018;
  const drop=Math.min(y-fit.sole-.11,p.depth*unit*.56);
  const hem=y-drop;
  const edge=lerp(sx*.57,sx+.036,smoothstep(v,0,.125));
  const apex=y+.021-.028*smoothstep(v,0,.15);

  const tail=y-r*unit;
  const fall=(a,t=0)=>lerp(a,hem+t,v);
  // Compress alternating fold intervals at the grip only. Their free
  // lengths below the grip remain equal and buckle under their own weight.
  const fold=v*p.folds,pleat=Math.abs(fold-Math.round(fold))*2;
  const gather=(pleat-.5)*Math.min(.07,p.lambda*.008);
  const sweep=clamp((h-r)*unit-.78,0,1.1);
  const side=lerp(fit.chest+.014,w,smoothstep(v,0,.56));
  const head=1-smoothstep(v,.13,.47),down=lerp(apex,fall(apex,.14),1-head);
  const turn=lerp(w-.006,edge,head);
  // Turn the straight border back over the front fold (sinus). Leave
  // room between the passes so gravity can settle the doubled edge.
  const lap=1-smoothstep(v,0,.19);
  const breast=(top,t)=>lerp(top,hem+t,Math.max(0,(v-.16)/.84))-.145*lap;
  const clearance=.026*lap;
  const pinch=(1-smoothstep(v,0,.52))*gather;
  const route=[
    [0,.07,tail,-d-.04],
    [r*.52,.095+.21*v,fall(lerp(tail,y,.53),.13),-d-.025],
    [r*.8,.12+.20*v,fall(y-.115,.08),-d*.88],
    [r,turn,down,z+gather],
    [r+(h-r)*.12,.038+.084*smoothstep(v,0,.125)+.178*v,breast(y-.139,.14)+.118*lap,d+.012-.064*v+gather+.5*clearance],
    [r+(h-r)*.34,-.094+.125*smoothstep(v,0,.28)+.174*v,breast(y-.263-sweep*.05,.145),d+.033+clearance+pinch],
    [r+(h-r)*.63,-.16+.108*v,breast(hip+.051,.015),d+.024+clearance+pinch],
    [r+(h-r)*.86,-side*.91,breast(hip+.015,.043)+.135*lap,d*.66+.36*clearance+pinch*.4],
    [h,-side,fall(hip,.06),.042],
    [h+(b-h)*.26,-side*.86,fall(hip+.08,.095),-d*.50],
    [b,-Math.abs(rx)-.015*v,fall(ry-.22,.1),-d*.78],
    [lerp(b,c,.52),.005+.094*v,fall(y-.15,.13),-d*.83],
    [c-p.lambda,.105+.175*v,fall(apex-.085,.04),-d*.58],
    [c,turn-.015,down-.015,z+gather],
    [c+(l-c)*.11,.112+.17*v,fall(y-.145,.01),d-.07*v],
    [c+(l-c)*.48,.012+.245*v,fall(y-.69,.01),d+.016],
    [l,.076,hem+.009,d+.027]
  ];
  const curve=new T.CatmullRomCurve3(route.map(([,x,y,z])=>v3(x,y,z)));
  return x=>{
    let i=0;
    while(i<route.length-2&&x>route[i+1][0])i++;
    const t=(x-route[i][0])/(route[i+1][0]-route[i][0]);
    return curve.getPoint((i+t)/(route.length-1));
  };
}

export function drapeSheet(params,fit,leg){
  const p=togaPattern(params,fit),{returnAt:r,Ph:h,Ps:b,C:c,length:l}=p;
  const g=new T.BufferGeometry(),dye=new T.Color(p.color),trim=new T.Color(p.border);
  const rows=p.folds*Math.ceil(32/p.folds),columns=[],faces=[],xyz=[],colors=[],mass=[],flat=[];
  const curves=Array.from({length:rows+1},(_,i)=>hang(p,fit,i/rows));
  const marks=[0,r,h,b,c,l],anchors=[];
  const stiffness=p.stiffness/100;
  for(let i=0;i<5;i++){
    if(i)anchors.push(columns.length);
    const n=[14,29,13,10,20][i];
    for(let j=0;j<n;j++)columns.push(lerp(marks[i],marks[i+1],j/n));
  }
  columns.push(l);
  const at=(i,j)=>!i?0:i===columns.length-1?(columns.length-2)*(rows+1)+1:1+(i-1)*(rows+1)+j;
  for(const [i,x] of columns.entries()){
    const tip=!i||i===columns.length-1;
    const depth=cutDepth(p,x);
    for(let j=0;j<=(tip?0:rows);j++){
      const v=j/rows,u=depth*v;
      const q=curves[j](x);
      const end=x<r?0:l;
      if(Math.abs(x-end)<60)q.lerp(curves[0](end),1-Math.sqrt(Math.abs(x-end)/60));
      const shoulder=x===c||x===r;
      const hold=shoulder&&v<=.13||j===0&&(x===h||x===b);
      mass.push(hold?0:1);
      xyz.push(...q.toArray());
      flat.push(x*unit,u*unit);
      const dist=Math.min(u,(1-Math.hypot(2*x/l-1,u/p.depth))*p.depth);
      colors.push(...dye.clone().lerp(trim,p.trim?smoothstep(p.trim-dist,-2,2):0).toArray());
    }
    if(i)for(let j=0;j<rows;j++){
      const a=at(i-1,j),d=at(i-1,j+1),m=at(i,j),n=at(i,j+1);
      if(m!==n)faces.push(a,m,n);
      if(a!==d)faces.push(a,n,d);
    }
  }
  g.setIndex(faces);
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const sheet=new T.Mesh(g,new T.MeshStandardMaterial({roughness:.96,vertexColors:true,side:T.DoubleSide}));
  sheet.name='Toga';sheet.frustumCulled=false;
  const x=g.attributes.position.array,last=x.slice(),links=[];
  // Resolve tension and compression along warp and weft, shear across
  // both diagonals, and resist sharp folds with weaker second neighbours.
  // Unresolved cloth folded into the shoulder gathers is stored as slack.
  function link(i,j,k,bend=false){
    if(i===j||!mass[i]&&!mass[j])return;
    const a=i*3,z=j*3;
    const cut=Math.hypot(flat[i*2]-flat[j*2],flat[i*2+1]-flat[j*2+1]);
    const placed=Math.hypot(x[a]-x[z],x[a+1]-x[z+1],x[a+2]-x[z+2]);
    const excess=1+(.155-.095*stiffness)*smoothstep(flat[i*2],r*unit,r*unit+.22)*(1-smoothstep(flat[i*2],h*unit-.35,h*unit));
    const rest=bend?placed:Math.min(placed*1.028*excess,Math.max(placed*.97,cut));
    const rate=k/(mass[i]+mass[j]);
    links.push(a,z,rest,mass[i]*rate,mass[j]*rate);
  }
  for(let i=0;i<columns.length;i++)for(let j=0;j<=rows;j++){
    const a=at(i,j);
    if(i)link(a,at(i-1,j),.91);
    if(j)link(a,at(i,j-1),.94);
    if(i&&j){
      link(a,at(i-1,j-1),.42);
      link(at(i-1,j),at(i,j-1),.42);
    }
    if(i>1)link(a,at(i-2,j),.08+.22*stiffness,true);
    if(j>1)link(a,at(i,j-2),.14+.26*stiffness,true);
  }
  const bonds=new Float32Array(links);
  function relax(){
    for(let n=0;n<bonds.length;n+=5){
      const a=bonds[n],z=bonds[n+1],dx=x[z]-x[a],dy=x[z+1]-x[a+1],dz=x[z+2]-x[a+2];
      const length=Math.sqrt(dx*dx+dy*dy+dz*dz);
      if(length<1e-7)continue;
      const error=1-bonds[n+2]/length;
      const left=error*bonds[n+3],right=error*bonds[n+4];
      x[a]+=dx*left;x[a+1]+=dy*left;x[a+2]+=dz*left;
      x[z]-=dx*right;x[z+1]-=dy*right;x[z+2]-=dz*right;
    }
  }
  // Long-range attachments bound the accumulated stretch on the bias.
  // Unlike point targets these only engage when a span is over-extended.
  const tethers=[];
  for(const col of anchors){
    for(let i=0;i<columns.length;i++){
      if(Math.abs(i-col)>16)continue;
      for(let j=0;j<=rows;j++){
        const a=3*at(col,0),z=3*at(i,j);
        if(!mass[z/3])continue;
        const span=Math.hypot(x[z]-x[a],x[z+1]-x[a+1],x[z+2]-x[a+2]);
        tethers.push(a,z,span*(1.021+.068*j/rows));
      }
    }
  }
  function tension(){
    for(let k=0;k<tethers.length;k+=3){
      const a=tethers[k],z=tethers[k+1],dx=x[z]-x[a],dy=x[z+1]-x[a+1],dz=x[z+2]-x[a+2];
      const span=Math.sqrt(dx*dx+dy*dy+dz*dz);
      if(span<=tethers[k+2])continue;
      const f=(1-tethers[k+2]/span)*.7;
      x[z]-=dx*f;x[z+1]-=dy*f;x[z+2]-=dz*f;
    }
  }
  const sy=fit.left[1];
  const sample=v3();
  function contact(){
    for(let i=0;i<x.length;i+=3){
      if(!mass[i/3])continue;
      let a=x[i],y=Math.max(fit.sole+.025,x[i+1]),z=x[i+2];
      const u=flat[2*i/3]/unit;
      const row=fit.shell[clamp(Math.round(y*100),0,fit.shell.length-1)];
      const outer=u<c&&u<h;
      const overlap=smoothstep(u,r,r+20)*(1-smoothstep(u,h-35,h));
      const layer=1-smoothstep(flat[2*i/3+1],.04,.69);
      const ease=outer?.023+overlap*(.006+.029*layer):.009;
      const body=1-smoothstep(y,sy-.165,sy);
      const rx=(row.rx+ease)*body,rz=(row.rz+ease)*body;
      if(rx>0&&rz>0){
        const dx=a/rx,dz=(z-row.z)/rz;
        const radius=Math.pow(Math.abs(dx)**2.75+Math.abs(dz)**2.75,1/2.75);
        if(radius<1&&radius>1e-6){
          a/=radius;z=row.z+(z-row.z)/radius;
        }
      }
      if(leg&&y<fit.hipY+.21){
        const pad=leg(sample.set(a,y,z));
        const radius=Math.sqrt(a*a+z*z);
        if(radius<pad&&radius>1e-6){a*=pad/radius;z*=pad/radius}
      }
      // The wrap passes inside the free arm. Keep contact against both
      // segments as the elbow flexes, with a gradual shoulder cap.
      for(const {a:q,axis:u,length2,radius} of fit.arm){
        if(Math.sign(q.x)!==Math.sign(a))continue;
        const t=clamp(((a-q.x)*u.x+(y-q.y)*u.y+(z-q.z)*u.z)/(length2||1),0,1);
        const dx=a-q.x-u.x*t,dy=y-q.y-u.y*t,dz=z-q.z-u.z*t;
        const d2=dx*dx+dy*dy+dz*dz,r=(radius+.011)*(1-smoothstep(y,sy-.046,sy+.035));
        if(d2<r*r){
          const k=r/Math.sqrt(d2+1e-10)-1;
          a+=k*dx;y+=k*dy;z+=k*dz;
        }
      }
      x[i]=a;x[i+1]=y;x[i+2]=z;
    }
  }
  function step(turn){
    for(let i=0;i<x.length;i+=3){
      if(!mass[i/3])continue;
      const a=x[i],y=x[i+1],z=x[i+2];
      x[i]+=(a-last[i])*.906-z*turn;
      x[i+1]+=(y-last[i+1])*.906-9.81/14400;
      x[i+2]+=(z-last[i+2])*.906+a*turn;
      last[i]=a;last[i+1]=y;last[i+2]=z;
    }
    for(let k=0;k<5;k++){relax();if(k%2===0){tension();contact()}}
  }
  // Low-pass only the display mesh, never feed smoothing back into the cloth.
  const display=g.attributes.position.clone();
  g.setAttribute('position',display);
  const show=()=>{
    const out=display.array;
    out.set(x);
    for(let i=1;i<columns.length-1;i++)for(let j=0;j<=rows;j++){
      for(let k=0;k<3;k++){
        const a=3*at(i,j)+k;
        out[a]=x[a]*.42+.145*(x[3*at(i-1,j)+k]+x[3*at(i+1,j)+k]+
          x[3*at(i,Math.max(0,j-1))+k]+x[3*at(i,Math.min(rows,j+1))+k]);
      }
    }
    display.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  };
  for(let i=0;i<32;i++)step(0);
  show();
  const initial=x.slice();last.set(x);
  let remaining=140,acc=0;
  function advance(dt,_,turn,control){
    if(control?.reset){x.set(initial);last.set(x);acc=0;remaining=140;show();return true}
    if(Math.abs(turn)>.0001)remaining=140;
    if(!remaining||!(dt>0))return false;
    acc=Math.min(4,acc+dt*120);
    const n=Math.floor(acc);
    for(let i=0;i<n;i++)step(i===0?clamp(turn,-.12,.12)*.056:0);
    acc-=n;remaining=Math.max(0,remaining-n);
    if(n)show();
    return true;
  }
  return {sheet,advance};
}

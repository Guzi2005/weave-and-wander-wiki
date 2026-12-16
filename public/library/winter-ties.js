import {seatBow} from './knot-contact.js';
import * as T from '../vendor/three/build/three.module.js';
import {hatPivotY} from './hat-fit.js';
import {cordBight,bowCurve,tailDirection,piping} from './cord-knot.js';

const {clamp,lerp,smoothstep}=T.MathUtils;
const v=(...args)=>new T.Vector3(...args);

// The underside follows the jaw while the crown rotates about the head.
// Work from unposed positions each time, including when a turn is reversed.
export function winterTies(group,p,fold){
  const posed=new Map(),buffers=new WeakMap();
  const point=v(),inverse=new T.Quaternion(),rotation=new T.Quaternion();
  function unpin(){
    for(const [g,rest] of posed){
      g.attributes.position.array.set(rest);
      g.attributes.position.needsUpdate=true;
      if(!g.userData.tuftVertices)g.computeVertexNormals();
    }
    posed.clear();
  }
  function pin(){
    if(!fold.panels)return;
    const closed=smoothstep(fold.progress,.35,.94);
    if(!closed)return;
    inverse.copy(group.quaternion).invert();
    for(const {name,geometry:g} of fold.panels){
      const pos=g.attributes.position;
      const panel=/EarFlap|FurLining/.test(name);
      if(!panel&&group.quaternion.w===1)continue;
      if(!buffers.has(g))buffers.set(g,new Float32Array(pos.array.length));
      const rest=buffers.get(g);
      rest.set(pos.array);
      posed.set(g,rest);
      const step=g.userData.tuftVertices||1;
      const reach=name.includes('Lining')?.328:.334;
      for(let i=0;i<pos.count;i+=step){
        const y=pos.getY(i),z=pos.getZ(i);
        if(y>=.477||z<-.24)continue;
        const hold=closed*(1-smoothstep(y,.05,.477))*smoothstep(z,-.24,.075);
        // Interpolating XYZ directly shrinks the hood at the ears.
        // Unwind the rotation progressively between jaw and crown instead.
        rotation.identity().slerp(group.quaternion,1-hold);
        point.fromBufferAttribute(pos,i);
        point.y-=hatPivotY;
        point.applyQuaternion(rotation);
        point.y+=hatPivotY;
        if(panel){
          // Soft clearance around the mannequin's ear in the head frame.
          const dist=((point.y-.231)/.111)**2+((point.z-.018)/.093)**2;
          const gap=reach-.055*dist-Math.abs(point.x);
          if(gap>0&&dist<1.8)point.x+=Math.sign(point.x)*closed*gap*(1-smoothstep(dist,1,1.8));
        }
        point.sub(group.position).applyQuaternion(inverse);
        // One rotation per lock; retain its natural curl and thickness.
        if(step>1){
          rotation.premultiply(inverse);
          for(let j=i+1;j<i+step;j++){
            down.fromBufferAttribute(pos,j);
            down.x-=pos.getX(i);down.y-=y;down.z-=z;
            down.applyQuaternion(rotation).add(point);
            pos.setXYZ(j,down.x,down.y,down.z);
          }
        }
        pos.setXYZ(i,point.x,point.y,point.z);
      }
      pos.needsUpdate=true;
      if(!g.userData.tuftVertices)g.computeVertexNormals();
    }
  }

  // Share the Yuden knot topology. Each cord starts at its own moving
  // cloth corner, feeds through alternating crossings, then falls freely.
  const diameter=.0085;
  const thread=new T.MeshStandardMaterial({color:p.tieColor,roughness:.74,side:T.DoubleSide});
  const tails=clamp(+p.tieLength||1,.6,1.6);
  const cords=[-1,1].map(side=>{
    const draw=piping(group,'BuryatChinTie'+side,thread,65,diameter/2,8);
    const mesh=group.children.at(-1);
    mesh.visible=false;
    return {side,draw,mesh,eye:v(),path:Array.from({length:65},()=>v()),bight:cordBight(side,diameter,true)};
  });
  const middle=v(),gravity=v(0,-1,0),last=v(),down=v(),orientation=new T.Quaternion();
  let speed=0,sway=0;
  function update(dt,spin,reset=false,changed=false){
    const t=fold.progress,unroll=smoothstep(t,.25,.64);
    if(!unroll){
      for(const cord of cords)cord.mesh.visible=false;
      speed=sway=0;
      return false;
    }
    gravity.set(0,-1,0).applyQuaternion(group.getWorldQuaternion(orientation).invert());
    if(reset)speed=sway=0;
    if(!changed&&!spin&&!sway&&!speed&&last.distanceToSquared(gravity)<1e-10)return false;
    last.copy(gravity);
    speed-=clamp(spin||0,-.25,.25)*1.8;
    const h=clamp(dt,0,.06);
    speed-=(42*sway+9*speed)*h;
    sway=clamp(sway+h*speed,-.44,.44);
    if(Math.abs(sway)+Math.abs(speed)<.0001)speed=sway=0;
    for(const cord of cords){
      const panel=group.getObjectByName('BuryatEarFlap'+cord.side).geometry;
      cord.eye.fromBufferAttribute(panel.attributes.position,panel.userData.eyelet);
    }
    middle.lerpVectors(cords[0].eye,cords[1].eye,.5);
    inverse.copy(group.quaternion).invert();
    middle.add(v(0,-.036,.018).applyQuaternion(inverse));
    const pull=smoothstep(t,.69,.969),feed=smoothstep(t,.91,1);
    for(const {side,mesh,eye,path,bight} of cords){
      mesh.visible=true;
      // Bring the free cords together below the face, then make the knot.
      const start=eye.clone().lerp(middle,pull);
      start.y-=.042*Math.sin(Math.PI*pull);
      const knot=bowCurve([eye,...bight.map(b=>b.clone().applyQuaternion(inverse).add(start))],.20);
      const end=lerp(.13,1,feed)*pull;
      const count=46*end;
      const exit=knot(end);
      down.copy(gravity).add(v(sway*.38,0,.035)).normalize();
      const loose=unroll*lerp(.232,(side>0?.082:.105)*tails,feed);
      for(let i=0;i<=64;i++){
        if(i<=count)knot(i/46,path[i]);
        else{
          const u=Math.max(0,i-count-1)/(64-count);
          const previous=i-1<count?exit:path[i-1];
          path[i].copy(previous).addScaledVector(tailDirection(down,side,u,feed,inverse),loose*Math.min(1,i-count)/(64-count));
        }
      }
    }
    seatBow(cords.map(c=>c.path),diameter,feed,46*lerp(.13,1,feed)*pull);
    for(const cord of cords)cord.draw(cord.path);
    return true;
  }
  return {pin,unpin,update};
}

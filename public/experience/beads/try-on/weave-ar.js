import * as T from '../../../vendor/three/build/three.module.js';
import {wearable} from '../weave-wear.js';
import {screenPoint} from '../../palm/tracking.js';

export function earPose(points,vw,vh,w,h){
  const ears=[7,8].map(i=>points?.[i]);
  if(ears.some(p=>!p||![p.x,p.y].every(Number.isFinite)))return null;
  const [a,b]=ears.map(p=>screenPoint(p,vw,vh,w,h,false));
  const width=Math.hypot(a.x-b.x,a.y-b.y);
  if(width<22)return null;
  const anchors=[a,b].map((p,i)=>({...p,y:p.y+width*.083,visible:(ears[i].visibility??1)>.48}));
  if(!anchors.some(p=>p.visible))return null;
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,radius:width*.32,anchors,basis:new T.Quaternion()};
}

export function weaveRenderer(canvas,d){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,10000);
  cam.position.z=4000;
  const sun=new T.DirectionalLight(0xfff5e7,2);sun.position.set(-2,4,5);
  scene.add(sun,new T.HemisphereLight(0xffffff,0xfde6cc,1.8));
  const band=d.kind==='band',ear=d.kind==='ear',tight=d.kind==='choker';
  const flip=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI);
  const local=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),band?-Math.PI/2:Math.PI);
  const parts=[];
  function rebuild(){
    for(const item of parts){
      scene.remove(item);
      item.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()});
    }
    parts.length=0;
    for(let i=0;i<(ear?2:1);i++){
      const item=wearable(d,{radius:1,ar:true});
      if(!ear){
        const mask=new T.Mesh(new T.CylinderGeometry(.94,.94,band?5:2.6,40),new T.MeshBasicMaterial({colorWrite:false}));
        item.userData.mask=mask;mask.position.y=band?0:1;mask.renderOrder=-2;item.add(mask);
      }
      scene.add(item);parts.push(item);
    }
  }
  rebuild();
  let last=0,width,height;
  function draw(pose,mirror,worn=true){
    const w=canvas.clientWidth,h=canvas.clientHeight,now=performance.now();
    if(width!==w||height!==h){
      width=w;height=h;renderer.setSize(w,h,false);
      Object.assign(cam,{right:w/2,left:-w/2,top:h/2,bottom:-h/2});cam.updateProjectionMatrix();
    }
    canvas.style.transform=mirror?'scaleX(-1)':'none';
    if(!pose){renderer.clear();last=0;return}
    const dt=Math.min(.08,(now-last)/1000);
    parts.forEach((item,i)=>{
      const p=pose.anchors?.[i]??pose;
      item.visible=p.visible!==false;
      if(item.userData.mask)item.userData.mask.visible=worn;
      const r=worn?pose.radius:Math.min(w/(d.kind==='collar'?4.8:6),h/(d.kind==='gerdan'?11:d.kind==='collar'?5:6));
      const x=(!worn&&ear?w/2+(i?1:-1)*r:p.x)-w/2;
      const y=h/2-(worn?p.y:h*(band?.5:.24));
      const delta=(x-item.position.x)/r+pose.basis.y-(item.userData.yaw??pose.basis.y);
      item.userData.yaw=pose.basis.y;
      item.position.set(x,y+(tight&&worn?r*.32:0),0);
      item.scale.setScalar(r);
      if(!ear)item.quaternion.copy(flip).multiply(pose.basis).multiply(local);
      else if(i)item.scale.x=-r;
      item.userData.advance(dt,T.MathUtils.clamp(delta,-.2,.2),!last||!worn);
    });
    last=now;renderer.render(scene,cam);
  }
  draw.scale=value=>{d.wearScale=value;rebuild()};
  draw.dispose=()=>{for(const item of parts)item.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()});renderer.dispose()};
  return draw;
}

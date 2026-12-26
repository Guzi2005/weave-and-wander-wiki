import * as T from '../../vendor/three/build/three.module.js';
import {OrbitControls} from '../../vendor/three/addons/controls/OrbitControls.js';
import {contact} from '../../library/knot-contact.js';
import {point} from './weave.js';

// Resample along arc length. Each crossing pins two opposite height constraints.
// Stretch and contact projections run only on a change to the pattern.
export function relax(g,s){
  const d=s.diameter,k=s.tension/100,all=[],segments=[],pins=[];
  const strands=g.lines.map(l=>{
    const n=Math.max(8,Math.ceil(l.len/(d*.52))),pts=[];
    for(let i=0;i<(l.closed?n:n+1);i++){
      const u=i*l.len/n,[x,y]=point(l,u);
      let z=0,sum=0;
      for(const h of l.hits){
        let gap=Math.abs(u-h.d);
        if(l.closed)gap=Math.min(gap,l.len-gap);
        if(gap>d*1.6)continue;
        const weight=Math.exp(-3*(gap/d)**2);
        sum+=weight;z+=(h.up?1:-1)*weight;
      }
      const p=new T.Vector3(x,-y,z*d*.63/Math.max(sum,.85));
      pts.push(p);all.push([p,p.clone(),Math.min(1,sum)]);
    }
    for(let i=0;i<n;i++)segments.push({a:pts[i],b:pts[(i+1)%pts.length],i,l,n,len:l.len/n});
    pins.push([pts[0],pts[0].clone()]);
    if(!l.closed)pins.push([pts[n],pts[n].clone()]);
    return pts;
  });
  const v=new T.Vector3();
  for(let step=0;step<14;step++){
    for(const [p,rest,w] of all){
      p.lerp(rest,.035+w*.055);
      p.z+=(rest.z-p.z)*w*.42;
    }
    for(const {a,b,len} of segments){
      v.subVectors(b,a);
      v.multiplyScalar(.45*(1-len*(1-.09*k)/(v.length()||1)));
      a.add(v);b.sub(v);
    }
    // Sweep broad phase, then closest points of non-neighbouring segments.
    for(const e of segments){
      e.lo=Math.min(e.a.x,e.b.x);e.hi=Math.max(e.a.x,e.b.x)+d;
      e.bottom=Math.min(e.a.y,e.b.y);e.top=Math.max(e.a.y,e.b.y)+d;
    }
    segments.sort((a,b)=>a.lo-b.lo);
    for(let i=0;i<segments.length;i++){
      const a=segments[i];
      for(let j=i+1;j<segments.length&&segments[j].lo<a.hi;j++){
        const b=segments[j],gap=Math.abs(a.i-b.i);
        if(a.top<b.bottom||a.bottom>b.top||a.l===b.l&&(gap<4||a.l.closed&&a.n-gap<4))continue;
        contact(a.a,a.b,b.a,b.b,d*1.015);
      }
    }
    for(const [p,target] of pins)p.copy(target);
  }
  return strands;
}

export function viewer(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.1,5000);
  const ctl=new OrbitControls(camera,canvas),group=new T.Group();
  const key=new T.DirectionalLight(0xfff5e6,2.5);key.position.set(-2,4,6);
  scene.add(group,key,new T.HemisphereLight(0xfffafa,0xb9b0b0,1.9));
  const render=()=>renderer.render(scene,camera);
  ctl.addEventListener('change',render);
  let size=0;
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();render();
  }
  const obs=new ResizeObserver(resize);obs.observe(canvas);
  function clear(){
    for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();}
    group.clear();
  }
  return {
    update(g,s,reset){
      clear();resize();
      const ropes=relax(g,s);
      ropes.forEach((pts,i)=>{
        for(let j=0;j<s.count;j++){
          const closed=g.lines[i].closed;
          const curve=new T.CatmullRomCurve3(pts.map((p,a)=>{
            const next=pts[a+1]||(closed?pts[0]:p),prev=pts[a-1]||(closed?pts.at(-1):p);
            const normal=new T.Vector3(next.y-prev.y,prev.x-next.x,0).normalize();
            return p.clone().addScaledVector(normal,(j-(s.count-1)/2)*s.diameter/s.count);
          }),closed);
          const geo=new T.TubeGeometry(curve,pts.length*2,s.diameter*.49/s.count,12,closed);
          const mat=new T.MeshStandardMaterial({color:s.colors[s.count===1?i%2:j%3],roughness:.62});
          group.add(new T.Mesh(geo,mat));
        }
      });
      group.position.set(0,0,0);
      const box=new T.Box3().setFromObject(group);
      group.position.copy(box.getCenter(new T.Vector3())).negate();
      const dim=box.getSize(new T.Vector3()),extent=Math.max(dim.x/camera.aspect,dim.y);
      if(!size||reset||extent>size*1.3||extent<size*.65){
        size=extent;camera.position.set(0,-.45*size,2.23*size);ctl.target.set(0,0,0);ctl.update();
      }
      render();
    },
    dispose(){obs.disconnect();ctl.dispose();clear();renderer.dispose();}
  };
}

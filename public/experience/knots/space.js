import {cordMaterial} from './cord.js';
import * as T from '../../vendor/three/build/three.module.js';
import {OrbitControls} from '../../vendor/three/addons/controls/OrbitControls.js';
import {point} from './weave.js';
import {simulate} from './physics.js';
export {relax} from './physics.js';
import {longTassel} from '../../library/tassel-model.js';
import {beadMesh} from '../beads/mesh.js';

export function viewer(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.1,5000);
  const ctl=new OrbitControls(camera,canvas),group=new T.Group();
  const key=new T.DirectionalLight(0xfff5e6,2.5);key.position.set(-2,4,6);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=2;
  const fill=new T.DirectionalLight(0xe6edff,.95);fill.position.set(4,2,-3);
  scene.add(group,key,fill,new T.HemisphereLight(0xfffafa,0xc4b9b0,1.58));
  const render=()=>{
    renderer.render(scene,camera);
    for(const {tip,mark} of live?.marks||[]){
      if(playing)continue;
      const q=tip.clone().add(group.position).project(camera);
      mark.style.left=(q.x+1)*50+'%';mark.style.top=(1-q.y)*50+'%';
    }
  };
  ctl.addEventListener('change',render);
  let size=0,frame=0,pendants=[];
  let live,drag,anim=0,playing=false;
  const sections=[],finishes=[];
  function reveal({lo,hi,dress}){
    if(!live)return;
    playing=dress<1;
    for(const {mark} of live.marks)mark.hidden=playing;
    for(const apply of sections)apply(lo,hi,dress);
    render();
  }
  const mouse=new T.Vector2(),ray=new T.Raycaster(),plane=new T.Plane(),hit=new T.Vector3();
  function pick(e){
    if(playing)return;
    const r=canvas.getBoundingClientRect();
    mouse.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
    ray.setFromCamera(mouse,camera);
    let nearest,dist=22;
    live?.strands.forEach((pts,i)=>{
      if(live.closed[i])return;
      for(const end of [0,1]){
        if(!live.marks.some(m=>m.tip===pts.at(end?-1:0)))continue;
        const world=pts.at(end?-1:0).clone().add(group.position),ndc=world.clone().project(camera);
        const delta=Math.hypot((ndc.x-mouse.x)*r.width/2,(ndc.y-mouse.y)*r.height/2);
        if(delta<dist){nearest={i,end,world};dist=delta;}
      }
    });
    return nearest;
  }
  function step(){
    if(!drag)return;
    live.redraw(drag.advance(drag.target));
    if(++drag.steps<100)anim=requestAnimationFrame(step);
    else anim=0;
  }
  function finish(e){
    if(!drag||e&&e.pointerId!==drag.id)return;
    cancelAnimationFrame(anim);anim=0;
    const last=drag;drag=null;ctl.enabled=true;canvas.style.cursor='';
    if(canvas.hasPointerCapture(last.id))canvas.releasePointerCapture(last.id);
    live.redraw(last.advance(last.target,true));
  }
  const events=new AbortController(),opts={capture:true,signal:events.signal};
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return;
    const h=pick(e);if(!h)return;
    e.stopImmediatePropagation();ctl.enabled=false;
    canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new T.Vector3()),h.world);
    ray.ray.intersectPlane(plane,hit);
    drag={id:e.pointerId,target:h.world.clone().sub(group.position),offset:h.world.sub(hit).sub(group.position),advance:live.grip(h.i,h.end),steps:0};
  },opts);
  canvas.addEventListener('pointermove',e=>{
    const h=pick(e);
    if(!drag){canvas.style.cursor=h?'grab':'';return;}
    if(e.pointerId!==drag.id||!ray.ray.intersectPlane(plane,hit))return;
    drag.target.copy(hit).add(drag.offset);drag.steps=0;
    if(!anim)anim=requestAnimationFrame(step);
  },opts);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,finish,opts);
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();render();
  }
  const obs=new ResizeObserver(resize);obs.observe(canvas);
  function clear(){
    finishes.length=0;sections.length=0;playing=false;finish();live?.marks.forEach(({mark})=>mark.remove());live=null;cancelAnimationFrame(frame);pendants=[];
    group.traverse(mesh=>{mesh.geometry?.dispose();mesh.material?.dispose();});
    group.clear();
  }
  return {
    pause:clear,reveal,
    rethread(s){
      if(!finishes.length)return false;
      for(const apply of finishes)apply(s);
      render();return true;
    },
    update(g,s,reset){
      clear();resize();
      const result=simulate(g,s),ropes=result.strands,updates=[];
      const status=canvas.closest('.kn-studio')?.querySelector('.kn-foot span');
      const report=({length,rest,clearance})=>{if(status)status.textContent='绳长偏差 '+(100*Math.abs(length/rest-1)).toFixed(2)+'%'+(clearance<s.diameter*.99?' · 局部绳股挤压':'');
      };
      report(result);
      const marks=[];
      ropes.forEach((pts,i)=>{
        if(g.lines[i].closed)return;
        for(const tip of [pts[0],pts.at(-1)]){
          // A tassel terminates its strand. The short hidden core is not a draggable tail.
          if(g.modules?.some(m=>m.kind==='tassel'&&m.line===i&&
            (tip===pts[0]?m.fraction:1-m.fraction)*g.lines[i].len<=m.size*.47))continue;
          const mark=document.createElement('span');mark.className='kn-tip';
          mark.setAttribute('aria-hidden','true');canvas.parentNode.append(mark);
          marks.push({tip,mark});
        }
      });
      live={...result,marks,closed:g.lines.map(l=>l.closed),redraw:stats=>{
        for(const update of updates)update();
        report(stats);render();
      }};
      ropes.forEach((pts,i)=>{
        for(let j=0;j<s.count;j++){
          const closed=g.lines[i].closed;
          const offset=(p,a)=>{
            const next=pts[a+1]||(closed?pts[0]:p),prev=pts[a-1]||(closed?pts.at(-1):p);
            const normal=new T.Vector3(next.y-prev.y,prev.x-next.x,0).normalize();
            return p.clone().addScaledVector(normal,(j-(s.count-1)/2)*s.diameter/s.count);
          };
          const curve=new T.CatmullRomCurve3(pts.map(offset),closed);
          const geo=new T.TubeGeometry(curve,pts.length*4,s.diameter*.485/s.count,18,closed);
          const mat=cordMaterial(s.count===1&&g.lines[i].color||s.colors[s.count===1?i%2:j%3],s,curve.getLength(),geo.parameters.radius);
          const mesh=new T.Mesh(geo,mat);
          mesh.castShadow=mesh.receiveShadow=true;
          group.add(mesh);
          let pattern=s.style,fiber=s.material;
          finishes.push(state=>{
            const color=state.count===1&&g.lines[i].color||state.colors[state.count===1?i%2:j%3];
            if(pattern!==state.style||fiber!==state.material){
              mesh.material.dispose();
              mesh.material=cordMaterial(color,state,curve.getLength(),geo.parameters.radius);
              for(const cap of caps)cap.material=mesh.material;
              pattern=state.style;fiber=state.material;
            }else mesh.material.userData.tune(state,color);
          });
          const {tubularSegments:segments,radialSegments:sides}=geo.parameters;
          const stride=sides*6;
          const dots=[0,1].map(end=>{
            const dot=new T.Mesh(new T.SphereGeometry(geo.parameters.radius*1.16,12,8),new T.MeshStandardMaterial({color:s.id==='sampin'?[0xca2727,0x2855cb][end]:0x16766c}));
            group.add(dot);dot.visible=false;return dot;
          });
          // Keep the solved rope intact for dragging. During instruction
          // interpolate the centre line from the open diagram into the
          // settled knot and rebuild the tube frame only during dressing.
          const staged=!s.graph&&!s.paths&&['double-button','button','sampin','gukhwa'].includes(s.id);
          let open,previousDress=1,activeCurve=curve;
          sections.push((lo,hi,dress)=>{
            if(staged&&dress!==previousDress){
              if(!open){
                const line=g.lines[i],flower=s.id==='gukhwa';
                const [x,y,X,Y]=g.box,zoom=flower?.9:Math.min(1,extent*.87/Math.max(X-x,Y-y));
                open=pts.map((_,k)=>{
                  const u=k*line.len/(pts.length-1),[a,b]=point(line,u);
                  let z=0;
                  for(const h of line.hits)z+=(h.up?1:-1)*Math.exp(-((h.d-u)**2)/(s.diameter**2))*.67*s.diameter;
                  return new T.Vector3((a-(x+X)/2)*zoom-group.position.x,((y+Y)/2-b)*zoom-group.position.y,z-group.position.z);
                });
              }
              const f=dress*dress*(3-2*dress);
              const path=new T.CatmullRomCurve3(pts.map((p,k)=>open[k].clone().lerp(offset(p,k),f)),closed);
              activeCurve=path;
              const newTube=new T.TubeGeometry(path,segments,geo.parameters.radius,sides,closed);
              for(const key of ['position','normal']){
                geo.attributes[key].array.set(newTube.attributes[key].array);geo.attributes[key].needsUpdate=true;
              }
              geo.computeBoundingSphere();newTube.dispose();previousDress=dress;
            }
            // Map material coordinates onto TubeGeometry's arc-length UVs.
            const lengths=activeCurve.getLengths(segments);
            const segmentAt=u=>Math.round(segments*lengths[Math.round(u*segments)]/lengths.at(-1));
            const a=segmentAt(lo),b=segmentAt(hi);
            geo.setDrawRange(a*stride,(b-a)*stride);
            const uv=geo.attributes.position;
            dots.forEach((dot,k)=>{
              dot.visible=dress<1;
              const start=(k?b:a)*(sides+1);
              dot.position.fromBufferAttribute(uv,start).lerp(new T.Vector3().fromBufferAttribute(uv,start+sides/2),.5);
            });
            caps.forEach(cap=>cap.visible=dress===1);
          });
          const caps=[];
          updates.push(()=>{
            pts.forEach((p,a)=>curve.points[a].copy(offset(p,a)));
            curve.updateArcLengths();
            // Reuse the index, UVs and GPU buffers while the ends move.
            const {tubularSegments:n,radius,radialSegments:m}=geo.parameters;
            const {normals,binormals}=curve.computeFrenetFrames(n,closed);
            const {position,normal}=geo.attributes,center=new T.Vector3(),dir=new T.Vector3();
            for(let t=0;t<=n;t++){
              curve.getPointAt(t/n,center);
              for(let k=0;k<=m;k++){
                const angle=k*2*Math.PI/m,idx=t*(m+1)+k;
                dir.copy(normals[t]).multiplyScalar(-Math.cos(angle)).addScaledVector(binormals[t],Math.sin(angle));
                normal.setXYZ(idx,dir.x,dir.y,dir.z);
                dir.multiplyScalar(radius).add(center);
                position.setXYZ(idx,dir.x,dir.y,dir.z);
              }
            }
            position.needsUpdate=normal.needsUpdate=true;geo.computeBoundingSphere();
            caps.forEach((cap,k)=>cap.position.copy(curve.points.at(k?-1:0)));
          });
          if(!closed)for(const t of [0,1]){
            const cap=new T.Mesh(new T.SphereGeometry(s.diameter*.485/s.count,16,10),mat);
            cap.position.copy(curve.getPoint(t));group.add(cap);caps.push(cap);
          }
        }
      });
      for(const m of g.modules||[]){
        if(m.kind==='knot')continue;
        const line=ropes[m.line],u=m.fraction*(line.length-1),a=Math.min(line.length-2,Math.floor(u));
        const childStart=group.children.length;
        sections.push((lo,hi)=>{
          group.children[childStart].visible=u>=lo*(line.length-1)&&u<=hi*(line.length-1);
        });
        const pos=line[a].clone().lerp(line[a+1],u-a);
        if(m.kind==='tassel'){
          const bundle=longTassel(.18,m.color,1,1,{strands:32});
          bundle.group.scale.setScalar(4*m.size);bundle.group.position.copy(pos);
          updates.push(()=>bundle.group.position.copy(line[a]).lerp(line[a+1],u-a));group.add(bundle.group);pendants.push(bundle);
        }else{
          const {vertices,faces}=beadMesh(m.kind==='facet'?'facet':'round','glass',m.kind==='facet');
          const geo=new T.BufferGeometry(),indices=[];
          for(const f of faces)for(let j=2;j<f.length;j++)indices.push(f[0],f[j-1],f[j]);
          geo.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
          geo.setIndex(indices);geo.computeVertexNormals();
          const bead=new T.Mesh(geo,new T.MeshPhysicalMaterial({color:m.color,flatShading:m.kind==='facet',side:T.DoubleSide,roughness:.23,clearcoat:.6}));
          bead.position.copy(pos);bead.scale.setScalar(m.size/60);
          bead.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),line[a+1].clone().sub(line[a]).normalize());
          updates.push(()=>{
            bead.position.copy(line[a]).lerp(line[a+1],u-a);
            bead.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),line[a+1].clone().sub(line[a]).normalize());
          });
          bead.castShadow=bead.receiveShadow=true;group.add(bead);
        }
      }
      if(pendants.length){
        let time=0;
        const tick=()=>{
          time+=1/60;
          for(const t of pendants)t.tick(1/60,Math.exp(-time*4)*.9);
          render();if(time<2.5)frame=requestAnimationFrame(tick);
        };
        frame=requestAnimationFrame(tick);
      }
      group.position.set(0,0,0);
      const box=new T.Box3().setFromObject(group);
      group.position.copy(box.getCenter(new T.Vector3())).negate();
      const dim=box.getSize(new T.Vector3()),extent=Math.max(dim.x/camera.aspect,dim.y);
      const span=Math.max(dim.length()*.55,1);
      key.position.set(-3,4,5).setLength(span*3);
      Object.assign(key.shadow.camera,{left:-span,right:span,bottom:-span,top:span,near:span,far:span*5});
      key.shadow.camera.updateProjectionMatrix();
      key.shadow.normalBias=.035*s.diameter/s.count;
      key.shadow.bias=-.00015;
      if(!size||reset||extent>size*1.3||extent<size*.65){
        size=extent*1.1;camera.position.set(0,-.45*size,2.23*size);ctl.target.set(0,0,0);ctl.update();
      }
      render();
    },
    dispose(){events.abort();obs.disconnect();ctl.dispose();clear();key.shadow.dispose();renderer.dispose();}
  };
}

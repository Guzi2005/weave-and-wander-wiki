import * as T from '../../vendor/three/build/three.module.js';
import {OrbitControls} from '../../vendor/three/addons/controls/OrbitControls.js';
import {simulate} from './physics.js';
export {relax} from './physics.js';
import {longTassel} from '../../library/tassel-model.js';
import {beadMesh} from '../beads/mesh.js';

export function viewer(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.1,5000);
  const ctl=new OrbitControls(camera,canvas),group=new T.Group();
  const key=new T.DirectionalLight(0xfff5e6,2.5);key.position.set(-2,4,6);
  scene.add(group,key,new T.HemisphereLight(0xfffafa,0xb9b0b0,1.9));
  const render=()=>renderer.render(scene,camera);
  ctl.addEventListener('change',render);
  let size=0,frame=0,pendants=[];
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();render();
  }
  const obs=new ResizeObserver(resize);obs.observe(canvas);
  function clear(){
    cancelAnimationFrame(frame);pendants=[];
    group.traverse(mesh=>{mesh.geometry?.dispose();mesh.material?.dispose();});
    group.clear();
  }
  return {
    update(g,s,reset){
      clear();resize();
      const {strands:ropes,length,rest,clearance}=simulate(g,s);
      const status=canvas.closest('.kn-studio')?.querySelector('.kn-foot span');
      if(status)status.textContent='绳长偏差 '+(100*Math.abs(length/rest-1)).toFixed(2)+'%'+(clearance<s.diameter*.99?' · 局部绳股挤压':'');
      ropes.forEach((pts,i)=>{
        for(let j=0;j<s.count;j++){
          const closed=g.lines[i].closed;
          const curve=new T.CatmullRomCurve3(pts.map((p,a)=>{
            const next=pts[a+1]||(closed?pts[0]:p),prev=pts[a-1]||(closed?pts.at(-1):p);
            const normal=new T.Vector3(next.y-prev.y,prev.x-next.x,0).normalize();
            return p.clone().addScaledVector(normal,(j-(s.count-1)/2)*s.diameter/s.count);
          }),closed);
          const geo=new T.TubeGeometry(curve,pts.length*4,s.diameter*.485/s.count,18,closed);
          const mat=new T.MeshStandardMaterial({color:g.lines[i].color||s.colors[s.count===1?i%2:j%3],roughness:.62});
          group.add(new T.Mesh(geo,mat));
          if(!closed)for(const t of [0,1]){
            const cap=new T.Mesh(new T.SphereGeometry(s.diameter*.485/s.count,16,10),mat);
            cap.position.copy(curve.getPoint(t));group.add(cap);
          }
        }
      });
      for(const m of g.modules||[]){
        if(m.kind==='knot')continue;
        const line=ropes[m.line],u=m.fraction*(line.length-1),a=Math.min(line.length-2,Math.floor(u));
        const pos=line[a].clone().lerp(line[a+1],u-a);
        if(m.kind==='tassel'){
          const bundle=longTassel(.18,m.color,1,1,{strands:32});
          bundle.group.scale.setScalar(4*m.size);bundle.group.position.copy(pos);
          group.add(bundle.group);pendants.push(bundle);
        }else{
          const {vertices,faces}=beadMesh(m.kind==='facet'?'facet':'round','glass',m.kind==='facet');
          const geo=new T.BufferGeometry(),indices=[];
          for(const f of faces)for(let j=2;j<f.length;j++)indices.push(f[0],f[j-1],f[j]);
          geo.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
          geo.setIndex(indices);geo.computeVertexNormals();
          const bead=new T.Mesh(geo,new T.MeshPhysicalMaterial({color:m.color,flatShading:m.kind==='facet',side:T.DoubleSide,roughness:.23,clearcoat:.6}));
          bead.position.copy(pos);bead.scale.setScalar(m.size/60);
          bead.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),line[a+1].clone().sub(line[a]).normalize());
          group.add(bead);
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
      if(!size||reset||extent>size*1.3||extent<size*.65){
        size=extent;camera.position.set(0,-.45*size,2.23*size);ctl.target.set(0,0,0);ctl.update();
      }
      render();
    },
    dispose(){obs.disconnect();ctl.dispose();clear();renderer.dispose();}
  };
}

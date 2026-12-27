import * as T from '../vendor/three/build/three.module.js';
import {SCALP_CENTER} from './scalp-surface.js';
import {recipe} from '../experience/knots/routes.js';
import {weave} from '../experience/knots/weave.js';
import {relax} from '../experience/knots/physics.js';
import {cordMaterial} from '../experience/knots/cord.js';
import {beadMesh} from '../experience/beads/mesh.js';
import {longTassel} from './tassel-model.js';

export const parts={shell:'帽胎',brim:'翻沿',knot:'结饰',fringe:'铺缨',drops:'垂穗',ribbons:'飘带',beads:'珠串'};
export const hats={
  'manchu-warm':{title:'红绒结顶暖帽',color:'#28202a',knot:'double-button',parts:['shell','brim','knot','ribbons','beads']},
  'mongol-warm':{title:'蒙古四瓣暖帽',color:'#284881',knot:'sampin',parts:['shell','brim','knot','ribbons']},
  jobawi:{title:'조바위 暖帽',color:'#211f2c',knot:'ginger',parts:['shell','knot','beads','drops']}
};
const V=T.Vector3,pi=Math.PI,polar=(a,r,y)=>new V(Math.sin(a)*r,y,Math.cos(a)*r);
const cache=new Map();
function solved(id){
  if(!cache.has(id)){
    const s=recipe(id);
    cache.set(id,relax(weave(s),s));
  }
  return cache.get(id);
}
export function wornWarmHat(id,opts){
  const hat=buildWarmHat(id,opts);
  hat.scale.setScalar(.319/.2);
  hat.position.copy(SCALP_CENTER);hat.position.y+=.103;
  return hat;
}
export function buildWarmHat(id,opts={}){
  const spec=hats[id],root=new T.Group(),bundles=[];
  root.name=id;
  const ko=id==='jobawi',mn=id==='mongol-warm',red=opts.knotColor||'#b51e35',cloth=opts.color||spec.color;
  const H=ko?.127:mn?.25:.162;
  const nodes={};
  for(const key of Object.keys(parts)){
    const node=nodes[key]=new T.Group();node.name=key;
    node.visible=opts[key]??spec.parts.includes(key);
    root.add(node);
  }
  function mesh(key,geo,color,roughness=.72){
    const mat=color.isMaterial?color:new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide});
    const obj=new T.Mesh(geo,mat);nodes[key].add(obj);return obj;
  }
  function tube(key,points,r,color){
    return mesh(key,new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(16,points.length*2),r,8),color);
  }
  function surface(key,color,fn,n=96,m=20){
    const geo=new T.PlaneGeometry(1,1,n,m),pos=geo.attributes.position;
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
      const p=fn(j/n,i/m);pos.setXYZ(i*(n+1)+j,p.x,p.y,p.z);
    }
    geo.computeVertexNormals();mesh(key,geo,color);
  }
  function shell(u,t){
    const a=u*2*pi,bottom=ko?-.162*Math.pow((1-Math.cos(a))/2,.65)-.074*Math.sin(a)**4:0;
    const r=ko?.215-.112*t*t:mn?.206*(1-t**1.85):.204*(1-t**8)**.25;
    return polar(a,r,bottom*(1-t)+H*t);
  }
  surface('shell',cloth,shell);
  const edge=(key,fn,r,c)=>tube(key,Array.from({length:97},(_,i)=>fn(i/96)),r,c);
  if(ko){
    for(const t of [0,1])edge('shell',u=>shell(u,t),.004,'#413948');
  }
  if(mn)for(let j=0;j<8;j++)tube('shell',Array.from({length:25},(_,i)=>shell((j+.5)/8,i/24)),.002,'#c6964e');
  const brim=(u,t)=>{
    const a=u*2*pi,h=mn?.026+.085*Math.abs(Math.cos(2*a))**.45:.122;
    return polar(a,.209+.012*Math.sin(t*pi)+.012*t,t*h-.008);
  };
  surface('brim',mn?'#422b29':'#1e191b',brim);
  edge('brim',u=>brim(u,1),.005,mn?'#916940':'#392c28');
  edge('brim',u=>brim(u,0),.006,'#261e20');
  function knot(kind,y,z,scale,back=false){
    const s=recipe(kind),paths=solved(kind);
    const group=new T.Group();nodes.knot.add(group);group.name=kind;
    for(const pts of paths){
      const curve=new T.CatmullRomCurve3(pts),r=s.diameter*.49;
      const geo=new T.TubeGeometry(curve,pts.length*3,r,10);
      group.add(new T.Mesh(geo,cordMaterial(red,s,curve.getLength(),r)));
    }
    group.scale.setScalar(scale*(opts.knotScale||1));group.position.set(0,y,z);
    if(back)group.rotation.y=pi;
  }
  if(ko){
    for(const side of [1,-1]){
      const kind=opts.flower?'gukhwa':spec.knot;
      knot(kind,.066,.207*side,kind==='ginger'?.00045:.00041,side<0);
      if(!nodes.drops.visible)continue;
      const n=side>0?5:3;
      for(let i=0;i<n;i++){
        const b=longTassel(.18,red,.65,.8,{strands:16,wraps:7});
        b.group.scale.setScalar(.27);b.group.position.set((i-(n-1)/2)*.011,.032,.22*side);
        tube('drops',[new V(0,.05,.209*side),b.group.position.clone()],.0016,red);
        bundles.push(b);nodes.drops.add(b.group);
      }
    }
  }else{
    // The paired feet pass into the cap while the crown sits above it.
    const seat=mn?.023*(opts.knotScale||1):.033;
    knot(spec.knot,H+seat,0,.00099);
  }
  if(nodes.fringe.visible)for(let j=0;j<64;j++){
    const a=j*pi/32;
    tube('fringe',Array.from({length:12},(_,i)=>{
      const t=i/11;return polar(a+.08*t,.012+.165*t,H+.012-.006*t-(mn?.12:.018)*t**3);
    }),.003,j%2?red:'#8b1527');
  }
  for(const side of [-1,1]){
    const ribbon=(u,t)=>new V(side*(.03+t*.052)+(u-.5)*.05,-.29*t+.095,-.195-.029*Math.sin(t*pi)-.025*t);
    surface('ribbons',mn?red:'#334585',ribbon,5,25);
    for(const u of [.09,.91])edge('ribbons',t=>ribbon(u,t),.0016,'#dfb977');
  }
  if(nodes.beads.visible)addBeads();
  function addBeads(){
    const {vertices,faces}=beadMesh('round','glass',false),geo=new T.BufferGeometry(),indices=[];
    for(const f of faces)for(let i=2;i<f.length;i++)indices.push(f[0],f[i-1],f[i]);
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));geo.setIndex(indices);
    geo.computeVertexNormals();geo.computeBoundingSphere();
    function bead(p,r,c,dir){
      const m=mesh('beads',geo,c,.24);m.scale.setScalar(r/geo.boundingSphere.radius);m.position.copy(p);
      m.quaternion.setFromUnitVectors(new V(1,0,0),dir.normalize());
    }
    if(ko){
      const bridge=t=>new V(0,.072+.094*Math.sin(t*pi),.204*Math.cos(t*pi));
      edge('beads',bridge,.0018,red);
      for(let i=0;i<=36;i++)bead(bridge(i/36),.0078,i%6?'#c44434':'#c8ddc8',bridge((i+1)/36).sub(bridge(i/36)));
    }else for(let j=0;j<8;j++){
      const a=j*pi/4;
      bead(polar(a,.087,H+.008),.012,'#379589',polar(a,1,0));
      for(let i=0;i<12;i++){
        const t=i*pi/6;
        bead(polar(a+.31*Math.sin(t),.085+.039*Math.cos(t),H+.006),.008,'#fff0cd',polar(a+t,1,0));
      }
    }
  }
  root.userData.advance=(dt,yaw,turn)=>{
    if(!nodes.drops.visible||!bundles.length)return false;
    let moved=false;
    for(const b of bundles)moved=b.tick(dt,turn)||moved;
    return !!moved;
  };
  return root;
}

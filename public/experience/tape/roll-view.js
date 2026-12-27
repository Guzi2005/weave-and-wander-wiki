import * as T from '../../vendor/three/build/three.module.js';
import {pathFor,core,thickness,maxPull} from './roll-model.js';
import {clamp} from './model.js';

const rad=Math.PI/180;
const vertexShader=`
  varying vec3 n,point; varying vec2 st;
  void main(){
    st=uv; n=normal;point=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const fragmentShader=`
  uniform sampler2D ink,mask;
  uniform vec3 eye,lightDir;
  uniform float power,period,breadth,turn;
  uniform bool loose;
  varying vec3 n,point; varying vec2 st;
  float hash(vec2 p){return fract(sin(dot(p,vec2(41.277,19.386)))*8743.334);}
  void main(){
    vec3 N=normalize(n),V=normalize(eye);
    bool front=dot(N,V)>0.;
    if(!front)N=-N;
    vec2 mm=st*vec2(period,breadth);
    vec4 texel=texture2D(ink,st);
    vec3 base=texel.rgb;
    vec3 foils=texture2D(mask,st).rgb;
    float grain=hash(floor(mm*11.))-.5;
    float fibre=hash(floor(mm*vec2(2.,43.)))-.5;
    float lambert=max(dot(N,lightDir),0.);
    float shade=.78+.25*lambert*power+.04*power+.032*grain+.018*fibre;
    float edge=smoothstep(0.,1.8,point.y);
    vec3 paper=base*shade;
    vec3 H=normalize(V+lightDir);
    float spec=max(dot(N,H),0.);
    float glint=pow(spec,84.)+.26*pow(spec,10.);
    float stripe=dot(N,normalize(vec3(H.x,.0,H.z)));
    glint+=.47*pow(max(0.,stripe),54.);
    float rim=pow(1.-abs(dot(N,V)),2.);
    float bright=.66+.26*lambert*power+.22*rim+.08*fibre;
    float phase=dot(N,lightDir-V)*6.+dot(N,V)*3.+.17*mm.y+.06*mm.x;
    vec3 laser=.65+.32*cos(phase+vec3(0.,2.09,4.19));
    vec3 metal=foils.r*vec3(1.,.76,.30)+foils.g*vec3(.84,.88,.95)+foils.b*laser;
    float weight=clamp(dot(foils,vec3(1.)),0.,1.);
    vec3 result=paper*(1.-weight)+metal*bright+weight*power*(glint*.69+.06*grain);
    if(!front)result=mix(vec3(.92,.89,.8),base,.24)*(.73+.19*lambert);
    // On the winding, the next turn shows through instead of the tabletop.
    if(!loose){
      vec4 below=texture2D(ink,st+vec2(turn/period,0.));
      result=mix(mix(vec3(.96,.94,.87),below.rgb,below.a)*shade,result,texel.a);
    }
    gl_FragColor=vec4(result*(.90+.10*edge),loose?texel.a:1.);
  }`;
function texture(canvas){
  const t=new T.CanvasTexture(canvas);
  t.wrapS=T.RepeatWrapping;t.anisotropy=4;
  return t;
}
function surface(path,width){
  const position=[],normal=[],uv=[],indices=[];
  for(const [i,p] of path.entries()){
    for(const v of [0,1]){
      position.push(p.x,v*width,p.z);normal.push(p.nx,0,p.nz);uv.push(p.u,v);
    }
    if(i){const a=i*2;indices.push(a-2,a,a+1,a-2,a+1,a-1)}
  }
  const g=new T.BufferGeometry();
  for(const [k,arr,n] of [['position',position,3],['normal',normal,3],['uv',uv,2]])
    g.setAttribute(k,new T.Float32BufferAttribute(arr,n));
  g.setIndex(indices);return g;
}
function shadowTexture(){
  const el=document.createElement('canvas');el.width=el.height=192;
  const ctx=el.getContext('2d'),g=ctx.createRadialGradient(96,96,0,96,96,96);
  for(const [t,a] of [[0,.56],[.58,.45],[.68,.31],[.8,.09],[1,0]])g.addColorStop(t,'rgba(36,32,21,'+a+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,192,192);
  return new T.CanvasTexture(el);
}
function rollEnd(){
  return new T.ShaderMaterial({side:T.DoubleSide,vertexShader,fragmentShader:`
    varying vec3 point;
    uniform float radius;
    void main(){
      float r=length(point.xy);
      float rings=cos(6.28318*r/.34)*.028+cos(6.28318*r/.81)*.014;
      float ao=smoothstep(15.45,16.9,r);
      vec3 kraft=mix(vec3(.72,.55,.35),vec3(.94,.83,.66),ao);
      vec3 roll=vec3(.965,.949,.884)+rings-.065*smoothstep(radius-.36,radius,r);
      gl_FragColor=vec4(mix(kraft,roll,smoothstep(16.78,16.95,r)),1.);
    }`,uniforms:{radius:{value:24.5}}});
}
export function mountRoll(host,doc,maps,params){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  const canvas=renderer.domElement;host.prepend(canvas);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,1500);
  const eye=new T.Vector3(),lightDir=new T.Vector3(),w=doc.width;
  const ink=texture(maps.ink),mask=texture(maps.mask),shadow=shadowTexture();
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{
    turn:{value:0},loose:{value:false},ink:{value:ink},mask:{value:mask},power:{value:1},lightDir:{value:lightDir},
    eye:{value:eye},period:{value:doc.length},breadth:{value:w}
  }});
  const end=rollEnd(),card=new T.MeshStandardMaterial({color:0xb4926a,side:T.DoubleSide,roughness:1});
  const lining=new T.MeshStandardMaterial({color:0xf0e7cd,side:T.DoubleSide});
  const light=new T.DirectionalLight(0xfff6e5,1.8);
  scene.add(light,new T.HemisphereLight(0xfff9ef,0xe2d8be,1.5));
  function mesh(geo,mat){
    const m=new T.Mesh(geo,mat);scene.add(m);return m;
  }
  const roll=mesh(new T.BufferGeometry(),material);
  const film=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,
    uniforms:{...material.uniforms,loose:{value:true}},transparent:true,depthWrite:false});
  const tail=mesh(new T.BufferGeometry(),film);
  tail.renderOrder=2;
  const inner=mesh(new T.CylinderGeometry(core,core,w,160,1,true),card);inner.position.y=w/2;
  const under=mesh(new T.BufferGeometry(),lining);under.position.y=w/2;
  const ends=[0,w].map(y=>{
    const m=mesh(new T.BufferGeometry(),end);m.rotation.x=-Math.PI/2;m.position.y=y;return m;
  });
  const floor=mesh(new T.PlaneGeometry(74,74),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.1;
  const tailShadow=mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.46}));
  const tip=mesh(new T.BoxGeometry(.13,w,.16),lining);
  const lip=mesh(new T.BufferGeometry(),lining);
  let previous=-1,path,viewWidth,viewHeight;
  const replace=(m,g)=>{m.geometry.dispose();m.geometry=g};
  function rebuild(){
    const model=pathFor(params.pull,doc.length),{r,join}=model;
    material.uniforms.turn.value=2*Math.PI*(r-thickness);
    path=model.path;previous=params.pull;
    replace(roll,surface(path.slice(join),w));
    tail.visible=join>0;
    if(join)replace(tail,surface(path.slice(0,join+1),w));
    for(const m of ends)replace(m,new T.RingGeometry(core,r-thickness*.48,192));
    end.uniforms.radius.value=r;
    replace(under,new T.CylinderGeometry(r-thickness*1.15,r-thickness*1.15,w-.02,192,1,true));
    tip.position.set(path[0].x,w/2,path[0].z);
    const points=path.slice(0,join+1).map(p=>new T.Vector3(p.x,w,p.z));
    lip.visible=tailShadow.visible=join>0;
    if(join>0){
      replace(lip,new T.TubeGeometry(new T.CatmullRomCurve3(points),join,.052,5,false));
      const positions=[],coords=[],indices=[];
      for(let i=0;i<=join;i++){
        const p=path[i],a=i*2;
        for(const v of [-1,1]){
          positions.push(p.x+v*6*p.nx,-.09,p.z+v*6*p.nz);
          const fade=Math.min(1,i*.45/7,(join-i)*.45/10);
          coords.push(i<join/2?fade/2:1-fade/2,v===1?1:0);
        }
        if(i)indices.push(a-2,a,a+1,a-2,a+1,a-1);
      }
      const geo=new T.BufferGeometry();geo.setIndex(indices);
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));replace(tailShadow,geo);
    }
  }
  function draw(){
    if(params.pull!==previous)rebuild();
    const a=params.azimuth*rad,b=params.tilt*rad;
    eye.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));
    lightDir.set(Math.sin(params.light*rad),.54,Math.cos(params.light*rad)).normalize();
    light.position.copy(lightDir);light.intensity=1.85*params.power/100;
    material.uniforms.power.value=params.power/100;
    const right=new T.Vector3(Math.cos(a),0,-Math.sin(a)),up=new T.Vector3().crossVectors(eye,right);
    const bounds=new T.Box2(),pt=new T.Vector2();
    for(const p of path)for(const y of [0,w]){
      bounds.expandByPoint(pt.set(right.x*p.x+right.z*p.z,up.x*p.x+up.z*p.z+up.y*y));
    }
    const size=bounds.getSize(new T.Vector2()),mid=bounds.getCenter(new T.Vector2());
    const aspect=viewWidth/viewHeight;
    const height=Math.max(size.y*1.5,size.x*1.27/aspect)*100/params.zoom;
    camera.left=-height*aspect/2;camera.right=-camera.left;camera.top=height/2;camera.bottom=-camera.top;
    const target=right.multiplyScalar(mid.x).addScaledVector(up,mid.y);
    camera.position.copy(target).addScaledVector(eye,500);camera.lookAt(target);camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    const projected=tip.position.clone().project(camera);
    const handle=host.querySelector('[data-tip]');
    handle.style.left=(projected.x+1)*50+'%';handle.style.top=(1-projected.y)*50+'%';
    handle.hidden=Math.abs(projected.x)>1||Math.abs(projected.y)>1;
  }
  function resize(){
    if(!host.clientWidth||!host.clientHeight)return;
    viewWidth=Math.max(1,host.clientWidth);viewHeight=Math.max(1,host.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(viewWidth,viewHeight,false);draw();
  }
  function capture(longest){
    const scale=longest/Math.max(viewWidth,viewHeight);
    const out=document.createElement('canvas');
    out.width=Math.round(viewWidth*scale);out.height=Math.round(viewHeight*scale);
    const ctx=out.getContext('2d');
    try{
      renderer.setPixelRatio(1);renderer.setSize(out.width,out.height,false);draw();
      ctx.fillStyle='#f5f4ed';ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(canvas,0,0);
    }finally{resize()}
    return out;
  }
  function hitsEnd(x,y){
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(2*x/viewWidth-1,1-2*y/viewHeight),camera);
    const hit=ray.intersectObject(tail.visible?tail:roll)[0];
    return hit&&hit.uv.x*doc.length<Math.min(14,Math.max(params.pull,5));
  }
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  return {draw,capture,hitsEnd,dispose(){
    observer.disconnect();
    scene.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}});
    for(const t of [shadow,ink,mask])t.dispose();
    renderer.dispose();renderer.forceContextLoss();canvas.remove();
  }};
}

import {guardPreview} from '../../library/preview-input.js';
import * as T from '../../vendor/three/build/three.module.js';
import {buildCord} from './plies.js';

// Both swatches use the editor's actual mesher at the same physical scale.
export function inspectCords(root,state,signal){
  const dialog=document.createElement('dialog');
  dialog.className='kn-inspect';
  dialog.ariaLabel='绳股放大对照';
  dialog.innerHTML=`<header><strong>绳股放大对照</strong><button aria-label="关闭对照" data-close>×</button></header>
    <div class="kn-samples"><canvas aria-label="沿绳拖动旋转，滚轮缩放"></canvas>
      <span>三股捻 · 同向螺旋</span><span>八股交编 · 挑一压一</span></div>
    <footer><button data-colorize aria-pressed="false">分股辨色</button><button data-endface aria-pressed="false">看绳端</button>
      <button data-zoom="-1" aria-label="缩小">−</button><button data-zoom="1" aria-label="放大">＋</button><button data-reset>复位</button></footer>`;
  root.append(dialog);
  const canvas=dialog.querySelector('canvas');
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  renderer.setClearColor(0xf6f4ee);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,5,-5,.1,80);
  camera.position.z=32;
  const key=new T.DirectionalLight(0xfff5e5,2.3),rim=new T.DirectionalLight(0xdce9ff,1.2);
  key.position.set(-2,4,6);rim.position.set(2,-2,-1);
  scene.add(key,rim,new T.HemisphereLight(0xfffafa,0xc4b9b0,1.45));
  const cords=['twist','braid'].map((style,i)=>{
    const path=new T.CatmullRomCurve3([-18,-6,6,18].map(x=>new T.Vector3(x,0,0)));
    const cord=buildCord(path,1,{...state,style},state.colors[0],true);
    cord.group.position.y=i?-2:2;
    scene.add(cord.group);
    return cord;
  });
  let color=false,ends=false,angle=.22,zoom=1,drag;
  const button=key=>dialog.querySelector('[data-'+key+']');
  function render(){
    const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    const y=4.2;
    Object.assign(camera,{left:-aspect*y,right:aspect*y,top:y,bottom:-y});
    camera.updateProjectionMatrix();
    for(const cord of cords){
      cord.group.rotation.set(angle,ends?-Math.PI*.45:0,0,'YXZ');
      cord.group.scale.setScalar(zoom);
      cord.group.position.x=0;
    }
    renderer.render(scene,camera);
  }
  function paint(){
    button('colorize').ariaPressed=String(color);
    button('endface').ariaPressed=String(ends);
    for(const cord of cords)cord.identify(color,state.colors[0]);
    render();
  }
  function magnify(by){zoom=T.MathUtils.clamp(zoom*by,.65,1.5);render();}
  canvas.onwheel=e=>{e.preventDefault();magnify(e.deltaY>0?.9:1.1);};
  const releaseInput=guardPreview(canvas);
  canvas.onpointerdown=e=>{if(e.button!==0||!e.isPrimary)return;drag={x:e.clientX,y:e.clientY,angle};canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(drag){angle=drag.angle+(e.clientX-drag.x+e.clientY-drag.y)*.019;render();}};
  canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;};
  button('colorize').onclick=()=>{color=!color;paint();};
  button('endface').onclick=()=>{ends=!ends;paint();};
  button('reset').onclick=()=>{zoom=1;angle=.22;color=ends=false;paint();};
  for(const b of dialog.querySelectorAll('[data-zoom]'))b.onclick=()=>magnify(+b.dataset.zoom>0?1.15:1/1.15);
  button('close').onclick=()=>dialog.close();
  const obs=new ResizeObserver(()=>{if(dialog.open){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);render();}});
  function destroy(){
    releaseInput();obs.disconnect();signal.removeEventListener('abort',destroy);
    for(const c of cords)c.dispose();
    renderer.dispose();dialog.remove();
  }
  dialog.onclose=destroy;signal.addEventListener('abort',destroy,{once:true});
  dialog.showModal();obs.observe(canvas);paint();
}

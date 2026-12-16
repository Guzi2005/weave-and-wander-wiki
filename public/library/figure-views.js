import * as T from '../vendor/three/build/three.module.js';

// Directions in avatar space, independent of the interactive camera and turntable.
const directions = {
  front:[0,0,1], left:[-1,0,0], back:[0,0,-1], right:[1,0,0], top:[0,1,0]
};
export const figureFaces = {front:'正面',left:'左侧',back:'背面',right:'右侧'};

export function figureCamera(model, face, center, width, height) {
  const view = new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,.01,40);
  const basis = model.getWorldQuaternion(new T.Quaternion());
  const target = center.clone().applyQuaternion(basis).add(model.getWorldPosition(new T.Vector3()));
  if (face==='top') view.up.set(0,0,-1);
  view.up.applyQuaternion(basis);
  view.position.fromArray(directions[face]).applyQuaternion(basis).multiplyScalar(12).add(target);
  view.lookAt(target);
  return view;
}

// Measure visible, posed vertices once for the whole sheet. Accessories and
// hidden wardrobe meshes can extend well outside the original GLB bounds.
export function figureFrame(model, aspect) {
  model.updateWorldMatrix(true,true);
  // Strip the viewer pose, retaining any scale baked into the root.
  const inverse = new T.Matrix4().compose(model.getWorldPosition(new T.Vector3()),
    model.getWorldQuaternion(new T.Quaternion()),new T.Vector3(1,1,1)).invert();
  const local = new T.Matrix4(), v = new T.Vector3(), box = new T.Box3();
  model.traverseVisible(o=>{
    if (!o.isMesh || o.material?.visible===false || !o.geometry.attributes.position) return;
    local.multiplyMatrices(inverse,o.matrixWorld);
    if (o.isSkinnedMesh) o.skeleton.update();
    if (o.isInstancedMesh) {
      o.computeBoundingBox();
      box.union(o.boundingBox.clone().applyMatrix4(local));
      return;
    }
    for (let i=0; i<o.geometry.attributes.position.count; i++) {
      box.expandByPoint(o.getVertexPosition(i,v).applyMatrix4(local));
    }
  });
  if (box.isEmpty()) throw new Error('没有可见的模型');
  const size = box.getSize(v);
  const height = Math.max(size.y,size.x/aspect,size.z/aspect)*1.08;
  return {center:box.getCenter(new T.Vector3()),width:height*aspect,height};
}

function renderToCanvas(renderer,scene,view,target,canvas) {
  const previous = renderer.getRenderTarget();
  const {width,height} = target;
  const pixels = new Uint8Array(width*height*4);
  try {
    renderer.setRenderTarget(target);
    renderer.render(scene,view);
    renderer.readRenderTargetPixels(target,0,0,width,height,pixels);
  } finally {
    renderer.setRenderTarget(previous);
  }
  // WebGL rows start at the bottom. Canvas needs straight alpha on transparent edges.
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width,height);
  for (let y=0; y<height; y++) {
    const start = (height-y-1)*width*4;
    image.data.set(pixels.subarray(start,start+width*4),y*width*4);
  }
  for (let i=0; i<image.data.length; i+=4) {
    const a=image.data[i+3];
    if (!a || a===255) continue;
    // Coverage is applied before sRGB encoding; undo it in linear light.
    for (let j=i; j<i+3; j++) {
      const c=image.data[j]/255;
      const linear=(c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4)*255/a;
      image.data[j]=255*(linear<=.0031308 ? linear*12.92 : 1.055*linear**(1/2.4)-.055);
    }
  }
  ctx.putImageData(image,0,0);
}

function surface(width,height) {
  return new T.WebGLRenderTarget(width,height,{samples:4,colorSpace:T.SRGBColorSpace});
}

// Only the fitting dial uses this pass. Build clean, unlit materials even
// for Basic materials whose shader hooks add directional shading or grain.
export function createFlatPreview() {
  const cache=new Map();
  function dispose(){
    for (const flat of cache.values()) flat.dispose();
    cache.clear();
  }
  function render(scene,draw){
    const originals=new Map(), used=new Set();
    function convert(source){
      if (!source) return source;
      used.add(source);
      let flat=cache.get(source);
      if (!flat) {
        flat=new T.MeshBasicMaterial({fog:false,toneMapped:false});
        if (source.isMeshBasicMaterial && source.userData.unlitDye) {
          flat.onBeforeCompile=source.onBeforeCompile;
          flat.customProgramCacheKey=source.customProgramCacheKey;
        }
        cache.set(source,flat);
      }
      // Dyes and maps can be edited in place between snapshots.
      if (source.color) flat.color.copy(source.color);
      flat.opacity=source.opacity;
      const properties={
        map:source.map??null,alphaMap:source.alphaMap??null,
        vertexColors:source.vertexColors && !source.userData.vertexShade,
        side:source.side,transparent:source.transparent,alphaTest:source.alphaTest,
        depthTest:source.depthTest,depthWrite:source.depthWrite,visible:source.visible
      };
      for (const [key,value] of Object.entries(properties)) {
        if (flat[key]===value) continue;
        flat[key]=value;
        flat.needsUpdate=true;
      }
      return flat;
    }
    try {
      scene.traverseVisible(object=>{
        if (!object.isMesh) return;
        const source=object.material;
        originals.set(object,source);
        object.material=Array.isArray(source)?source.map(convert):convert(source);
      });
      return draw();
    } finally {
      for (const [object,source] of originals) object.material=source;
      for (const [source,flat] of cache) {
        if (used.has(source)) continue;
        flat.dispose();
        cache.delete(source);
      }
    }
  }
  return {render,dispose};
}

export function createFigureViews(renderer,scene,getModel) {
  let preview;
  const flat=createFlatPreview();
  const events = new EventTarget();
  // Timings follow the solver, which can advance more slowly than wall time.
  // Stop sampling once the fold finishes, even for avatars with continuous idle motion.
  const checkpoints=[.35,.8,1.3,2.2];
  let elapsed=0, next=checkpoints.length;
  function notify(){events.dispatchEvent(new Event('change'));}
  function changed(){
    if (!getModel()) return;
    elapsed=next=0;
    notify();
  }
  function advance(dt,moving){
    if (next===checkpoints.length) return;
    elapsed+=dt;
    if (!moving || elapsed>=checkpoints[next]) {
      next=moving ? next+1 : checkpoints.length;
      notify();
    }
  }
  function watch(fn,signal){events.addEventListener('change',fn,{signal});}
  function drawHead(canvas,face) {
    const model = getModel(), head = model?.getObjectByName('Head');
    if (!head) return;
    const center = head.getWorldPosition(new T.Vector3()).sub(model.getWorldPosition(new T.Vector3()))
      .applyQuaternion(model.getWorldQuaternion(new T.Quaternion()).invert());
    center.y += .37;
    const height = face==='top' ? 1.2 : 1.34;
    const width = height*canvas.width/canvas.height;
    const view = figureCamera(model,face,center,width,height);
    if (face==='top') view.far=12.37;
    view.updateProjectionMatrix();
    preview ??= surface(canvas.width,canvas.height);
    flat.render(scene,()=>renderToCanvas(renderer,scene,view,preview,canvas));
  }
  function capture() {
    const model = getModel();
    if (!model) throw new Error('请等小人载入后再拍摄');
    const width=896, height=1344;
    const frame=figureFrame(model,width/height);
    const target=surface(width,height);
    const images=[];
    try {
      for (const [face,label] of Object.entries(figureFaces)) {
        const view=figureCamera(model,face,frame.center,frame.width,frame.height);
        const canvas=document.createElement('canvas');
        canvas.width=width; canvas.height=height;
        renderToCanvas(renderer,scene,view,target,canvas);
        images.push({canvas,label});
      }
      return images;
    } finally {
      target.dispose();
    }
  }
  return {drawHead,capture,watch,changed,advance,dispose(){preview?.dispose();flat.dispose();}};
}

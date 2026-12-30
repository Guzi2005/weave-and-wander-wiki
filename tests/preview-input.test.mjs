import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from '../public/vendor/three/build/three.module.js';
import {OrbitControls} from '../public/library/preview-orbit.js';
import {guardPreview} from '../public/library/preview-input.js';

class Pointer extends Event {
  constructor(type, {bubbles, ...init} = {}) {
    super(type, {cancelable:true,bubbles});
    Object.assign(this, {pointerType:'mouse',pointerId:1,button:0,buttons:1,clientX:50,clientY:50}, init);
  }
}
function setup() {
  const win = Object.assign(new EventTarget(), {PointerEvent:Pointer, setTimeout});
  const doc = Object.assign(new EventTarget(), {defaultView:win});
  const surface = Object.assign(new EventTarget(), {
    ownerDocument:doc, style:{}, clientHeight:100, clientWidth:100, tabIndex:0,
    getRootNode:()=>doc, closest:()=>null, contains:el=>el===surface,
    setPointerCapture(id){this.pointer=id},
    hasPointerCapture(id){return this.pointer===id},
    releasePointerCapture(){this.pointer=null},
    focus(){this.focused=true}
  });
  return {win,doc,surface};
}
const send = (node,type,init) => node.dispatchEvent(new Pointer(type,init));

test('右键拖动平移相机和目标，保持视角、缩放和复位',()=>{
  const {doc,surface}=setup();
  const camera=new PerspectiveCamera();
  camera.position.set(1,2,4);
  const controls=new OrbitControls(camera,surface);
  controls.target.set(.12,.45,0);
  controls.update();
  controls.saveState();
  const start=camera.position.clone(),target=controls.target.clone();
  send(surface,'pointerdown',{button:2,buttons:2});
  send(doc,'pointermove',{buttons:2,clientX:83,clientY:68});
  send(doc,'pointerup',{button:2,buttons:0});
  const delta=controls.target.clone().sub(target);
  assert.ok(delta.length()>.1);
  assert.ok(camera.position.distanceTo(start.clone().add(delta))<1e-8);
  controls.reset();
  assert.ok(camera.position.distanceTo(start)<1e-8&&controls.target.distanceTo(target)<1e-8);
  controls.dispose();
});

test('preview blocks native drag, text selection and menu only inside its active area',()=>{
  const {win,surface}=setup();
  let active=false;
  const controller=new AbortController();
  guardPreview(surface,{enabled:()=>active,signal:controller.signal});
  assert.ok(send(surface,'contextmenu'));
  active=true;
  for(const type of ['contextmenu','selectstart','dragstart','auxclick']) {
    assert.equal(send(surface,type),false);
    assert.ok(send(win,type));
  }
  assert.ok(send(surface,'pointerdown',{pointerType:'touch'}));
  assert.ok(send(win,'selectstart'));
  assert.equal(send(surface,'pointerdown',{button:2,buttons:2}),false);
  assert.ok(surface.focused);
  assert.equal(send(win,'contextmenu'),false);
  send(win,'pointerup',{pointerId:2});
  assert.equal(send(win,'selectstart'),false);
  controller.abort();
  assert.ok(send(win,'selectstart'));
  assert.ok(send(surface,'contextmenu'));
});

test('camera can resume after blur, lost capture, or returning with no buttons',()=>{
  const {win,doc,surface}=setup();
  const camera=new PerspectiveCamera();
  camera.position.z=4;
  const controls=new OrbitControls(camera,surface);
  let ends=0;
  controls.addEventListener('end',()=>ends++);
  for(const [target,type] of [[win,'blur'],[surface,'lostpointercapture'],[win,'pointermove']]) {
    send(surface,'pointerdown');
    assert.ok(surface.hasPointerCapture(1));
    const start=camera.position.clone();
    send(doc,'pointermove',{clientX:64});
    assert.ok(camera.position.distanceTo(start)>.01);
    send(target,type,{buttons:0});
    assert.equal(surface.hasPointerCapture(1),false);
    const stopped=camera.position.clone();
    send(doc,'pointermove',{clientX:85,buttons:0});
    assert.deepEqual(camera.position,stopped);
    assert.ok(send(win,'dragstart'));
  }
  assert.equal(ends,3);
  send(surface,'pointerdown');
  controls.dispose();
  assert.equal(surface.hasPointerCapture(1),false);
  assert.ok(send(win,'selectstart'));
  assert.ok(send(surface,'contextmenu'));
});

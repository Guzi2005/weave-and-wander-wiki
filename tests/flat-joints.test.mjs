import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Quaternion,OrthographicCamera} from '../public/vendor/three/build/three.module.js';
import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {createForm,relaxWrist} from '../public/experience/flat-cut/mannequin.js';
import {rotationInView,legEnvelope,screenTwist,wristBend} from '../public/experience/flat-cut/joint-controls.js';

const bytes=Uint8Array.from(readFileSync(new URL('../public/experience/flat-cut/forms.bin',import.meta.url))).buffer;
for(const kind of ['female','male']){
  test('平裁 · '+kind+' 屈肘沿当前视图转动，肩与骨长不变',()=>{
    const form=createForm(bytes,kind),camera=new OrthographicCamera();
    form.userData.form.pose([30,45]);
    const elbow=form.getObjectByName('ForearmR'),base=elbow.quaternion.clone();
    const at=name=>form.getObjectByName(name+'R').getWorldPosition(new Vector3());
    const pivot=at('Forearm'),shoulder=at('UpperArm'),arm=at('Hand').sub(pivot);
    for(const yaw of [0,Math.PI/2,2.4,Math.PI]){
      camera.rotation.set(.32,yaw,0);
      const q=rotationInView(elbow,camera,new Quaternion(),.8,2);
      elbow.quaternion.copy(base).premultiply(q);
      const expected=arm.clone().applyAxisAngle(camera.getWorldDirection(new Vector3()),-.8);
      assert.ok(at('Hand').sub(pivot).distanceTo(expected)<1e-6);
      assert.ok(at('UpperArm').distanceTo(shoulder)<1e-7&&at('Forearm').distanceTo(pivot)<1e-7);
      assert.ok(rotationInView(elbow,camera,q,2,1).angleTo(new Quaternion())<=1.000001);
    }
  });
  test('平裁 · '+kind+' 膝弯曲后小腿撑起后裙面',()=>{
    const form=createForm(bytes,kind),waist=form.userData.form.H*.611;
    const rest=legEnvelope(form,waist,0);
    form.getObjectByName('ShinR').rotation.x=.85;
    form.updateMatrixWorld(true);
    const ankle=form.getObjectByName('FootR').getWorldPosition(new Vector3());
    const moved=legEnvelope(form,waist,0);
    assert.ok(moved(ankle)>rest(ankle)+.1);
    assert.ok(moved(ankle)>Math.hypot(ankle.x,ankle.z));
  });
}

for(const kind of ['female','male'])test('平裁 · '+kind+' 屈肘后单独转腕，左右独立，切换视图不重置',()=>{
  const model=createForm(bytes,kind),camera=new OrthographicCamera();
  model.userData.form.pose([20,35]);
  const elbow=model.getObjectByName('ForearmL'),hand=model.getObjectByName('HandL');
  elbow.quaternion.premultiply(rotationInView(elbow,camera,new Quaternion(),.66,2));
  const before=elbow.quaternion.clone(),other=model.getObjectByName('HandR');
  const right=other.getWorldQuaternion(new Quaternion()),pivot=hand.getWorldPosition(new Vector3());
  const initial=rotationInView(hand,camera,new Quaternion(),.28,1);
  camera.rotation.set(.15,1.1,0);
  const q=rotationInView(hand,camera,initial,-.4-screenTwist(hand,camera,initial),1);
  assert.ok(Math.abs(screenTwist(hand,camera,q)+.4)<1e-6);
  hand.quaternion.premultiply(q);
  assert.ok(elbow.quaternion.equals(before));
  assert.ok(hand.getWorldPosition(new Vector3()).distanceTo(pivot)<1e-7);
  assert.ok(other.getWorldQuaternion(new Quaternion()).angleTo(right)<1e-6);
});

test('腕关节 · 重复换视角拖动不引入前臂轴向旋转，掌屈和侧偏共用限位',()=>{
  const camera=new OrthographicCamera();
  for(const kind of ['female','male','child'])for(const side of ['L','R']){
    const model=createForm(bytes,kind),hand=model.getObjectByName('Hand'+side);
    const shaft=hand.position.clone().normalize(),base=hand.quaternion.clone();
    let q=new Quaternion();
    for(let i=0;i<48;i++){
      camera.rotation.set(i*.37,i*.65,0);
      q=wristBend(hand,camera,base,q,i%3?2:-2).rotation;
      assert.ok(q.angleTo(new Quaternion())<=42*Math.PI/180+1e-7);
      assert.ok(Math.abs(new Vector3(q.x,q.y,q.z).dot(shaft))<1e-7);
    }
    camera.quaternion.setFromUnitVectors(new Vector3(0,0,1),shaft);
    assert.ok(wristBend(hand,camera,base,q,2).rotation.angleTo(q)<1e-6);
  }
});

test('小人腕口 · 屈腕时前臂接缝不动，掌端运动，复位无累积',async()=>{
  const data=readFileSync(new URL('../public/experience/profile-granddaughter.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
  for(const side of ['L','R'])for(const lift of [0,58]){
    const mesh=scene.getObjectByName(side==='L'?'Mitten':'Mitten2');
    const points=bend=>{
      relaxWrist(scene,side,lift,()=>bend);
      if(bend)scene.getObjectByName('Hand'+side).quaternion.premultiply(bend);
      scene.updateMatrixWorld(true);
      return Array.from({length:mesh.geometry.attributes.position.count},(_,i)=>mesh.getVertexPosition(i,new Vector3()));
    };
    const rest=points(),bent=points(new Quaternion().setFromAxisAngle(new Vector3(0,0,1),.30));
    const reset=points();
    assert.ok(rest.every((p,i)=>p.distanceTo(reset[i])<1e-6));
    const overlap=rest.map((p,i)=>p.y>1.21?p.distanceTo(bent[i]):-1);
    assert.ok(Math.max(...overlap)>=0&&Math.max(...overlap)<1e-5);
    assert.ok(rest.some((p,i)=>p.distanceTo(bent[i])>.02));
  }
});

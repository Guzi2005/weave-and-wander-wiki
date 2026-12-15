import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../public/vendor/three/build/three.module.js';
import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {seatedClip} from '../public/experience/character-sit.js';
import {createProfileModelRig} from '../public/library/profile-wardrobe.js';

async function mannequin(t){
  const file=readFileSync('public/experience/profile-granddaughter.glb');
  const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer,'');
  const mixer=new T.AnimationMixer(scene);
  const clip=seatedClip(scene,animations),action=mixer.clipAction(clip);
  action.setLoop(T.LoopOnce,1).play();
  action.clampWhenFinished=action.paused=true;
  const rig=createProfileModelRig(scene);
  t.after(()=>{rig.dispose();mixer.stopAllAction()});
  const get=name=>scene.getObjectByName(name);
  function frame(weight,turn=0,reset=false){
    action.time=clip.duration*weight;
    mixer.update(0);
    rig.tickIdle(1/60,false,turn,reset);
    scene.updateMatrixWorld(true);
  }
  return {get,rig,frame,scene,animations};
}

const point=(mesh,i)=>mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld);

test('打伞坐肩、起身和转动时，袄裙和旗袍包住双膝，袜筒与小腿同行',async t=>{
  const {get,rig,frame}=await mannequin(t);
  for(const [outfit,name] of [['aoqun','AoqunSkirt'],['qipao','QipaoBody']]){
    rig.apply({top:outfit,bottom:outfit,sockLength:'knee',umbrella:'yi-yellow'});
    const skirt=get(name);
    const socks=get('FittedSocks').children;
    for(const weight of [0,.15,.30,.45,.60,.75,.9,1,1,1,.8,.6,.4,.2,0,1]){
      frame(weight,.032);
      skirt.computeBoundingSphere();
      for(const [index,side] of ['L','R'].entries()){
        const knee=get('Shin'+side).getWorldPosition(new T.Vector3());
        const sock=socks[index];
        const cuff=new T.Vector3();
        for(let j=0;j<24;j++)cuff.add(point(sock,sock.geometry.attributes.position.count-1-j));
        cuff.divideScalar(24);
        assert.ok(cuff.distanceTo(knee)<.11);
        const ray=new T.Raycaster(knee.clone().add(new T.Vector3(0,0,2)),new T.Vector3(0,0,-1));
        const front=ray.intersectObject(skirt,false)[0]?.point;
        assert.ok(front && front.z>knee.z+.105, [name,side,weight,front?.z,knee.z]);
      }
    }
  }
});

test('裙腰随髋部固定，左右腿可独立带动布面，快速换姿与重置不累积位移',async t=>{
  const {get,rig,frame,scene}=await mannequin(t);
  rig.apply({top:'aoqun',bottom:'aoqun'});
  const skirt=get('AoqunSkirt'),n=skirt.geometry.attributes.position.count;
  const hem=()=>point(skirt,0),waist=()=>point(skirt,n/2-1);
  frame(0,0,true);
  const start=hem(),pin=waist();
  for(let i=0;i<12;i++)frame(0,.06);
  assert.ok(hem().distanceTo(start)>.002);
  assert.ok(waist().distanceTo(pin)<1e-5);
  frame(1,0,true);
  assert.ok(hem().z>start.z+.25);
  frame(0,0,true);
  assert.ok(hem().distanceTo(start)<1e-5);
  get('ThighL').rotation.x=-.75;
  rig.tickIdle(0,true);
  scene.updateMatrixWorld(true);
  assert.ok(point(skirt,43).z>point(skirt,13).z+.15);
  rig.apply({bottom:'default',top:'default'});
  frame(1);
  assert.ok(!get('AoqunSkirt'));
  assert.equal(get('LongSkirt').skeleton,get('HemRibbon').skeleton);
  assert.equal(scene.children.filter(n=>n.name==='Drape').length,1);
});

test('行走转身时袖口不断缝，袖里与外层保留相同间距',async t=>{
  const {get,rig,scene,animations}=await mannequin(t);
  rig.apply({top:'aoqun',bottom:'aoqun',sockLength:'crew'});
  const mixer=new T.AnimationMixer(scene);
  mixer.clipAction(animations.find(clip=>clip.name==='walk')).play();
  const sleeve=get('AoqunSleeveL').geometry.attributes.position;
  const lining=get('AoqunSleeveLiningL').geometry.attributes.position;
  const start=sleeve.count-lining.count;
  const gap=i=>new T.Vector3().fromBufferAttribute(sleeve,start+i)
    .distanceTo(new T.Vector3().fromBufferAttribute(lining,i));
  const rest=Array.from({length:lining.count},(_,i)=>gap(i));
  for(let i=0;i<30;i++){
    mixer.update(1/30);
    rig.tickIdle(1/30,false,.14*Math.cos(i/4));
    scene.updateMatrixWorld(true);
    for(let j=0;j<lining.count;j++)assert.ok(Math.abs(gap(j)-rest[j])<1e-5);
    for(let j=0;j<sleeve.count;j+=33)assert.ok(point(get('AoqunSleeveL'),j).distanceTo(point(get('AoqunSleeveL'),j+32))<1e-5);
    assert.ok(point(get('AoqunSkirt'),0).length()<2);
  }
});

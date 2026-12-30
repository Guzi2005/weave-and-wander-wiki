import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AnimationMixer,LoopOnce,Vector3} from '../public/vendor/three/build/three.module.js';
import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {bodyActions,clipKey,previewModes} from '../public/library/preview-actions.js';
import {previewCloth} from '../public/library/wardrobe-cloth.js';
import {ukrainianCloth} from '../public/library/ukrainian-cloth.js';
import {comparison} from '../public/library/model-comparison.js';

test('目录对照沿用文物叠合坐标，缺参考图时保留普通封面',()=>{
  const record={id:'WW-4DC-LT-FIG-15',media:[{path:'/assets/research/4dculture/lt-15.png'}]};
  const html=comparison({record});
  assert.match(html,/data-anchor="112.5,106.5,216"/);
  assert.match(html,/bkm-4217-model.webp/);
  assert.equal(comparison({id:'WW-UKR-001-C01'}),'');
  const cover='/assets/ukrainian_undershirt_001-cover.png?v=wiki-0001';
  const media=[{role:'source',path:'/assets/ukrainian-source.jpg'}];
  assert.ok(comparison({id:'WW-UKR-001-C01',cover,record:{media}}).includes(cover));
});

test('坐卧和原地起跳只写骨架，扁带、裙摆与垂穗连续解算',async()=>{
  for(const old of ['spin','handwork','dance'])assert.equal(clipKey(old),undefined);
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('public/assets/models/ukrainian_ensemble.glb')).buffer,'');
  const clips=bodyActions(scene);
  assert.deepEqual(clips.map(c=>c.name),['sit','lie','jump']);
  for(const c of clips){
    assert.ok(previewModes.some(([key])=>key===c.name));
    for(const t of c.tracks)assert.ok(scene.getObjectByProperty('uuid',t.name.split('.')[0]).isBone);
  }
  const find=name=>scene.getObjectByName(name);
  const bow=find('UkrNeckBow'),ribbon=bow.geometry.attributes.position;
  const parts=bow.userData.ribbonParts;
  assert.deepEqual(parts.map(p=>p.kind),['tail','loop','tail','loop','wrap']);
  const {start,rows,across}=parts[0],tip=start+rows*(across+1)+across/2;
  const at=i=>new Vector3().fromBufferAttribute(ribbon,i);
  const shirt=ukrainianCloth(scene),cloth=previewCloth(scene),mixer=new AnimationMixer(scene);
  const root=find('Hips'),initial=root.position.clone();
  let max=0;
  for(const clip of [clips[2],clips[0],clips[1]]){
    mixer.stopAllAction();
    const action=mixer.clipAction(clip);
    action.setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play();
    const first=at(tip);
    let travel=0;
    for(let i=0;i<Math.ceil((clip.duration+.2)*30);i++){
      mixer.update(1/30);
      shirt.advance(1/30,0);
      cloth.advance(1/30,0,false,clip.name!=='jump');
      max=Math.max(max,root.position.y-initial.y);
      travel=Math.max(travel,first.distanceTo(at(tip)));
    }
    assert.ok(travel>.001,clip.name);
    assert.ok(ribbon.array.every(Number.isFinite));
    if(clip.name==='jump')assert.ok(root.position.distanceTo(initial)<1e-4);
    if(clip.name==='lie')assert.ok(Math.abs(new Vector3(0,1,0).applyQuaternion(root.quaternion).x)>.99);
    const skirt=find('UkrOverskirtWoven');
    assert.equal(skirt.skeleton,find('UkrTasselL').skeleton);
    assert.equal(skirt.skeleton,find('UkrApron').skeleton);
    assert.ok(skirt.skeleton.bones.every(b=>b.position.toArray().every(Number.isFinite)));
  }
  assert.ok(max>.23&&max<.26);
  const width=()=>at(tip-across/2).distanceTo(at(tip+across/2));
  const before=width();
  bow.userData.tape={width:1.4};
  shirt.advance(1/60,0);
  assert.ok(width()>before*1.3);
  cloth.dispose();
});

test('博拉五种整套配色共用角色骨架与裙身接触网格',async()=>{
  const {rigLhasa}=await import('../public/library/lhasa-preview-rig.js');
  const read=async path=>(await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('public/'+path+'.glb')).buffer,'')).scene;
  for(const {model} of JSON.parse(readFileSync('public/assets/models/lhasa-recipe.json')).outfits){
    const scene=await read('assets/models/'+model);
    rigLhasa(scene,await read('experience/profile-granddaughter'));
    const cloth=previewCloth(scene);
    assert.ok(cloth,model);
    assert.equal(bodyActions(scene).length,3);
    cloth.advance(1/60);
    assert.ok(scene.getObjectByName('LhasaSkirtWrap').isSkinnedMesh);
    scene.traverse(m=>{
      if(m.isMesh&&m.name.startsWith('LhasaShirtSleeve'))assert.ok(m.isSkinnedMesh,m.name);
    });
    cloth.dispose();
  }
});

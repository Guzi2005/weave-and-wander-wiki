import test from 'node:test';
import assert from 'node:assert/strict';
import {sets} from '../public/library/stickers/backdrops.js';
import {foldFor,nearestFold,roomMesh,roomFrame} from '../public/library/stickers/fold-room.js';
import {scene,photoScene,stageView,castFrames} from '../public/library/stickers/model.js';
import {allPlates,wearers} from '../public/library/stickers/plates.js';

test('折景沿水平折线直立，侧墙底边与梯形地面共用两个端点',()=>{
  const folds=sets.filter(s=>s.fold);
  assert.equal(folds.length,5);
  for(const {id,fold} of folds){
    assert.equal(nearestFold(id),id);
    const wrap=Array.isArray(fold),{vertices:v,faces,uv,depth,height}=roomMesh(fold,736,953);
    assert.equal(faces.length,wrap?4:2);
    assert.ok(depth>0&&height>0);
    for(const i of [5,6,8,9])assert.equal(v[i][1],0);
    assert.equal(v[5][2],v[1][2]);
    assert.equal(v[6][2],v[2][2]);
    assert.equal(v[8],v[4]);assert.equal(v[9],v[7]);
    if(wrap){
      assert.ok(v[8][0]<v[5][0]&&v[9][0]>v[6][0]);
      assert.notDeepEqual(uv[8],uv[4]);
    }else assert.equal(height,fold);
  }
  assert.equal(nearestFold('glue-library'),folds.at(-1).id);
  assert.equal(nearestFold('paper'),folds.at(-1).id);
  assert.ok(foldFor(nearestFold('travel')));
});

test('双人版通用衣橱、立体布景及相机方向在相册中复原，旧存档仍用平面',()=>{
  const page=allPlates.find(p=>p.id==='bunad');
  for(const p of page.pieces.filter(p=>p.owner))assert.equal(wearers(page,p).length,2);
  const pose={cast:['left','right'],actor:'left',looks:{left:{outfit:'voss'},right:{outfit:'sogn'}}};
  const flat=scene(page,pose),fold=scene(page,{...pose,folded:true,background:'ma-cuisine',yaw:20});
  assert.deepEqual(photoScene(page,fold),fold);
  assert.deepEqual(fold.looks,flat.looks);
  assert.equal(scene(page,{...fold,yaw:300}).yaw,30);
  assert.equal(scene(page,{...fold,yaw:NaN}).yaw,0);
  assert.ok(!scene(page,{...fold,background:'room'}).folded);
  assert.ok(!scene(page,{background:'ma-cuisine'}).folded);
  const view=stageView(354,470);
  const {zoom,center}=roomFrame(view,fold.background);
  assert.ok(zoom<1);
  for(const f of castFrames(page,fold,view)){
    assert.ok(f.y>center&&f.y<center+425*zoom);
    assert.ok(f.scale>0);
  }
});

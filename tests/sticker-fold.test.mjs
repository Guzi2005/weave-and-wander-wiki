import test from 'node:test';
import assert from 'node:assert/strict';
import {sets} from '../public/library/stickers/backdrops.js';
import {foldFor,nearestFold,roomMesh,roomFrame,roomProjection} from '../public/library/stickers/fold-room.js';
import {scene,photoScene,stageView,castFrames,moveActor} from '../public/library/stickers/model.js';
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

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} ≠ ${b}`);
test('五个房间的地板四角、拖动反算和旋转使用同一透视，越界停在地板上',()=>{
  for(const {id,fold} of sets){
    if(!fold)continue;
    for(const yaw of [-30,0,23,30])for(const view of [stageView(390,480),stageView(1250,660,.12)]){
      const room=roomProjection(id,yaw,view);
      for(const [i,u,v] of [[5,0,0],[6,1,0],[9,1,1],[8,0,1]]){
        const p=room.floorPoint([u,v]);
        near(room.points[i].x,p.x);near(room.points[i].y,p.y);
      }
      for(const uv of [[.2,.78],[.8,.14],[.5,.5]]){
        const p=room.floorPoint(uv),at=room.floorPosition(p.x,p.y);
        near(at[0],uv[0]);near(at[1],uv[1]);
      }
      for(const [x,y] of [[-1e5,0],[1e5,0],[0,-1e5],[0,1e5]]){
        const at=room.floorPosition(x,y,.05);
        assert.ok(at.every(n=>n>=.05&&n<=.95));
        assert.ok(at.some(n=>Math.min(n,1-n)<.050001));
      }
    }
  }
});

test('立体抓点跟手、脚底随地面转动，立体站位与平面位置分别保存在相册里',()=>{
  const page=allPlates.find(p=>p.id==='popon'),view=stageView(1100,680);
  const state=scene(page,{background:'ma-cuisine',folded:true,yaw:-20,positions:{popon:[.3,.45]}});
  const frame=()=>castFrames(page,state,view)[0],start=frame();
  const grab=[start.x+18,start.y-127];
  moveActor(page,state,'popon',view,42,16,grab);
  const moved=frame(),ratio=moved.scale/start.scale;
  assert.ok(ratio>1);
  near(moved.x+18*ratio,grab[0]+42);near(moved.y-127*ratio,grab[1]+16);
  near(start.propScale,moved.propScale);
  assert.deepEqual(state.positions.popon,[.3,.45]);
  state.yaw=25;
  const foot=roomProjection(state.background,state.yaw,view).floorPoint(state.floorPositions.popon);
  near(frame().x,foot.x);near(frame().y,foot.y);
  assert.notEqual(moved.x,foot.x);
  state.looks.popon.shoes='red';
  assert.ok(frame().baseline>start.baseline);near(frame().y,foot.y);
  assert.deepEqual(photoScene(page,state),state);
  const flat=scene(page,{...state,folded:false});
  moveActor(page,flat,'popon',view,10,20);
  assert.deepEqual(flat.floorPositions,state.floorPositions);
  assert.equal(scene(page,{floorPositions:{popon:[0,NaN]}}).floorPositions,undefined);
});

test('双人站位彼此独立，近处人物随景深放大',()=>{
  const page=allPlates.find(p=>p.id==='bunad'),view=stageView(1120,680);
  const state=scene(page,{background:'fold-310537',folded:true,cast:['left','right'],
    floorPositions:{left:[.5,.8],right:[.5,.15]}});
  const [nearer,farther]=castFrames(page,state,view);
  assert.ok(nearer.y>farther.y&&nearer.scale>farther.scale);
  moveActor(page,state,'left',view,-25,-36);
  assert.deepEqual(castFrames(page,state,view)[1],farther);
  assert.deepEqual(photoScene(page,state),state);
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

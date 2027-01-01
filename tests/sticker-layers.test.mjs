import test from 'node:test';
import assert from 'node:assert/strict';
import {byId,allPlates,wearAs,editKey,slot,wearable} from '../public/library/stickers/plates.js';
import {activeLayers,wearStack,moveLayer,stackRegions} from '../public/library/stickers/layers.js';
import {checkedPage,currentPage,scene,playPiece,photoScene} from '../public/library/stickers/model.js';
import {recut,setWearer,history} from '../public/library/stickers/editor-model.js';
import {writePlate} from '../public/library/stickers/editor.js';
import {editorHTML} from '../public/library/stickers/editor-ui.js';
import {outline} from '../public/library/stickers/cutout.js';

const base=allPlates.find(p=>p.id==='betty');
const hand='M850 1090L894 1080L906 1106L863 1126Z';
const layer=(wear={collar:'front'})=>({name:'袖口',path:hand,wear});

test('同一底偶按衣装保存层次，旧图版沿用原遮挡，删除后不再补回',async()=>{
  const old=structuredClone(base),actor=byId(old,'betty');
  delete actor.layers;
  const restored=checkedPage(base,old);
  const betty=byId(restored,'betty'),shirt=byId(restored,'collar');
  assert.deepEqual(activeLayers(betty,shirt),[]);
  assert.ok(shirt.over&&shirt.keep);
  betty.layers=[layer({collar:'front',flowers:'hide',travel:'back'}),...betty.layers];
  const original=structuredClone(betty.layers);
  recut(shirt,'M500 850L710 850L710 1254L500 1254Z');
  shirt.fit[0]+=18;
  let row;
  await writePlate(async(url,{body})=>{
    assert.equal(url,'/api/admin/section-edits');
    const {id,changes}=JSON.parse(body);
    row={id,changes:JSON.stringify(changes),revision:4};
    return {revision:4};
  },restored,null);
  const next=currentPage(base,[row]);
  const doll=byId(next,'betty');
  assert.equal(next.revision,4);
  assert.deepEqual(doll.layers,original);
  assert.equal(byId(next,'collar').over,shirt.over);
  for(const [id,pos] of Object.entries(original[0].wear)){
    assert.deepEqual(activeLayers(doll,byId(next,id)),[{path:hand,position:pos}]);
  }
  assert.deepEqual(activeLayers(doll,null),[]);
  assert.deepEqual(activeLayers(doll,byId(next,'coat')),[]);
  doll.layers=[];
  assert.deepEqual(byId(checkedPage(base,next),'betty').layers,[]);
  assert.equal(byId(base,'betty').layers.length,1);
});

test('共享同一件衣装的两个角色独立分层，重叠区按图层顺序，撤销与重做保留次序',()=>{
  const p=structuredClone(base),betty=byId(p,'betty'),toy=byId(p,'doll'),shirt=byId(p,'collar');
  setWearer(p,shirt,toy.id,true);
  betty.layers=[layer(),layer({collar:'hide'})];
  toy.layers=[layer({collar:'back'})];
  const stack=history();
  stack.record(structuredClone(p));
  betty.layers.reverse();
  const order=page=>activeLayers(byId(page,'betty'),shirt).map(l=>l.position);
  const before=stack.undo(p);
  assert.deepEqual(order(before),['front','hide']);
  assert.deepEqual(order(stack.redo(before)),['hide','front']);
  assert.deepEqual(activeLayers(toy,wearAs(shirt,toy.id)),[{path:hand,position:'back'}]);
  assert.deepEqual(byId(checkedPage(base,p),'doll').layers,toy.layers);
});

test('图层只接受有效纸偶、轮廓、层次和本页衣装',()=>{
  for(const entry of [null,{...layer(),path:'broken'},layer({collar:'wrong'}),layer({sunhat:'back'}),
    layer({betty:'front'}),{...layer(),name:' '},{...layer(),wear:[]}]){
    const p=structuredClone(base);byId(p,'betty').layers=[entry];
    assert.throws(()=>checkedPage(base,p),/图层/);
  }
  const p=structuredClone(base);
  byId(p,'collar').layers=[layer()];
  assert.throws(()=>checkedPage(base,p),/图层/);
  assert.equal(outline(new Uint8Array(81),9,0,0,0,true),'');
  assert.throws(()=>outline(new Uint8Array(81),9,0,0,0),/轮廓/);
  const html=editorHTML();
  for(const name of ['layers','layer-add','layer-paint','layer-erase','layer-front','layer-back','layer-hide','layer-auto','layer-remove'])
    assert.ok(html.includes('data-do="'+name+'"'));
});

const popon=allPlates.find(p=>p.id==='popon');
test('两双鞋各占完整一双，和帽子互不排斥，旧照片、旧版脚位与管理员轮廓可回读',()=>{
  const old=structuredClone(popon);
  const r=byId(old,'red'),w=byId(old,'white');
  Object.assign(r,{kind:'head',name:'红蝴蝶结',fit:[185,496,1,1]});
  r.tabs.pop();
  Object.assign(w,{kind:'head',name:'红白蝴蝶结',fit:[181,220,1,1]});
  const p=currentPage(popon,[{id:editKey(popon),revision:4,changes:JSON.stringify([[0,'plate',JSON.stringify(old)]])}]);
  assert.equal(p.revision,4);
  assert.deepEqual(byId(p,'red').tabs,r.tabs);
  assert.deepEqual(byId(p,'red').fit,r.fit);
  assert.deepEqual(byId(p,'white').fit,[183,494,1,1]);
  assert.deepEqual(['red','white'].map(id=>byId(p,id).name),['红鞋','红白鞋']);
  const s=photoScene(p,{looks:{popon:{hat:'red',hatAngle:84}}});
  assert.deepEqual(s.looks.popon,{shoes:'red'});
  for(const id of ['dots','beret','white'])playPiece(p,s,byId(p,id));
  assert.deepEqual(photoScene(p,s).looks.popon,{hat:'beret',shoes:'white',outfit:'dots'});
  playPiece(p,s,byId(p,'white'));
  assert.deepEqual(s.looks.popon,{hat:'beret',outfit:'dots'});
});

test('底偶和每种可穿贴片可单独排序、设置局部，排序不改变图版及其他角色',async()=>{
  const types=new Set();
  for(const page of allPlates){
    for(const p of page.pieces.filter(wearable)){
      if(types.has(slot(p))||p.skipOwner)continue;
      const work=structuredClone(page),body=byId(work,p.owner),look={[slot(p)]:p.id};
      const original=work.pieces.map(part=>part.id);
      const visible=()=>wearStack(work,body,look).map(part=>part.id);
      assert.deepEqual(visible(),[body.id,p.id]);
      moveLayer(work,body,p.id,body.id,false);
      assert.deepEqual(visible(),[p.id,body.id]);
      assert.deepEqual(original,work.pieces.map(part=>part.id));
      body.layers=[layer({[p.id]:'front'})];
      let row;
      await writePlate(async(url,{body})=>{
        const {id,changes}=JSON.parse(body);
        row={id,changes:JSON.stringify(changes),revision:5};return {revision:5};
      },checkedPage(page,work));
      const next=currentPage(page,[row]),doll=byId(next,body.id);
      assert.deepEqual(doll.stack,body.stack);
      assert.ok(next.pieces.every(item=>item===doll||!item.stack));
      assert.deepEqual(stackRegions(doll,wearStack(next,doll,look)),[{position:'front',target:p.id,path:hand}]);
      const reset=structuredClone(next);
      delete byId(reset,body.id).stack;
      assert.equal(byId(checkedPage(next,reset),body.id).stack,undefined);
      types.add(slot(p));
    }
  }
  assert.deepEqual([...types].sort(),['expression','hat','leftShoe','outer','outfit','rightShoe','shoes']);
});

test('多件叠穿时仅显示当前衣物，明确隐藏优先，拒绝无效及跨纸偶顺序',()=>{
  const page=structuredClone(popon),doll=byId(page,'popon');
  const look={hat:'beret',shoes:'red',outfit:'dots'};
  moveLayer(page,doll,'red','dots',true);
  const stack=wearStack(page,doll,look);
  assert.deepEqual(stack.map(p=>p.id),['popon','dots','red','beret']);
  doll.layers=[layer({dots:'back',red:'front',white:'hide'})];
  assert.equal(stackRegions(doll,stack)[0].target,'red');
  doll.layers[0].wear.dots='hide';
  assert.equal(stackRegions(doll,stack)[0].position,'hide');
  for(const stack of [['popon','bag'],['red'],['popon','red','red'],['popon','unknown'],null]){
    doll.stack=stack;
    assert.throws(()=>checkedPage(popon,page),/图层顺序/);
  }
});

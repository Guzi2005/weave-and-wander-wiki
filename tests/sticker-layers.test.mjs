import test from 'node:test';
import assert from 'node:assert/strict';
import {byId,allPlates,wearAs} from '../public/library/stickers/plates.js';
import {activeLayers} from '../public/library/stickers/layers.js';
import {checkedPage,currentPage} from '../public/library/stickers/model.js';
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
    layer({plumes:'front'}),{...layer(),name:' '},{...layer(),wear:[]}]){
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

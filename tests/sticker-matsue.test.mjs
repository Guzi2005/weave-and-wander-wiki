import test from 'node:test';
import assert from 'node:assert/strict';
import {allPlates,byId,editKey} from '../public/library/stickers/plates.js';
import {currentPage,checkedPage,scene,photoScene,playPiece} from '../public/library/stickers/model.js';
import {matsueScan} from '../public/library/stickers/matsue-cuts.js';
import {pieceNoteStrips} from '../public/library/stickers/caption.js';
import {writePlate} from '../public/library/stickers/editor.js';

const base=allPlates.find(p=>p.id==='lands-matsue');
function corrected(){
  const pieces=structuredClone(base.pieces);
  for(const [id,x,y] of [['hat',568,962],['parasol',502,1190],['hair',576,945]]){
    pieces.find(p=>p.id===id).fit=[x,y,1,1];
  }
  return {src:matsueScan,pieces,fitVersion:1};
}
function read(data){
  return currentPage(base,[{id:editKey(base),revision:3,changes:JSON.stringify([[0,'plate',JSON.stringify(data)]])}]);
}

test('松江矫正版逐件更新九道轮廓和二十个折耳，遮盖避开姓名条',()=>{
  const page=read(corrected());
  assert.equal(page.src,matsueScan);
  assert.equal(page.revision,3);
  assert.equal(page.pieces.length,9);
  assert.equal(page.pieces.flatMap(p=>p.tabs).length,20);
  for(const p of page.pieces){
    assert.notEqual(p.path,byId(base,p.id).path);
    const [x,y,w,h]=p.box;
    assert.ok(x>=0&&y>=0&&x+w<=page.width&&y+h<=page.height);
    for(const tab of p.tabs){
      assert.ok(tab.every((n,i)=>n>=0&&n<(i%2?page.height:page.width)));
    }
  }
  const person=byId(page,'matsue');
  assert.deepEqual(person.note,[573,389,258,134]);
  assert.deepEqual(pieceNoteStrips(person)[0].boxes,[person.note]);
  const [x,y,w,h]=page.covers[0].box;
  assert.ok(x<=459&&y<=65&&x+w>=928&&y+h>=372&&y+h<=person.note[1]);
  assert.ok(byId(page,'hat').front&&byId(page,'hat').holes.length===1);
  assert.ok(byId(page,'parasol').showLegs);
  const state=scene(page);
  for(const outfit of ['doll','parasol','blue','green']){
    playPiece(page,state,byId(page,outfit));
    assert.equal(photoScene(page,state).looks.matsue.outfit,outfit);
  }
  checkedPage(base,page);
});

test('校正版本只迁移一次，后续修边、折耳、图层、位置和删除遮盖保留',async()=>{
  const data=corrected();
  data.pieces.find(p=>p.id==='parasol').fit[0]+=7;
  data.pieces[0].layers=[{name:'手改',path:'M690 1200 694 1210 714 1210Z',wear:{parasol:'front'}}];
  const page=read(data);
  assert.equal(byId(page,'parasol').fit[0],494);
  assert.deepEqual(page.pieces[0].layers,data.pieces[0].layers);
  page.covers=[];
  byId(page,'blue').tabs.pop();
  byId(page,'flower').path='M252 1050 300 1010 317 1095Z';
  byId(page,'matsue').note[0]++;
  await writePlate(async(url,{body})=>{
    assert.equal(url,'/api/admin/section-edits');
    const payload=JSON.parse(body);
    const next=currentPage(base,[{...payload,changes:JSON.stringify(payload.changes),revision:4}]);
    assert.deepEqual(next.pieces,page.pieces);
    assert.deepEqual(next.covers,[]);
    return {revision:4};
  },checkedPage(base,page));
});

test('旧扫描件以及其他换图不套用这一次的轮廓',()=>{
  for(const src of [base.src,'/media/other.webp']){
    const page=read({...corrected(),src});
    assert.equal(byId(page,'matsue').path,byId(base,'matsue').path);
    assert.deepEqual(page.covers,base.covers);
  }
});

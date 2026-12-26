import test from 'node:test';
import assert from 'node:assert/strict';
import {allPlates,byId,wearAs,wearers,fitting,players,pageHref,editKey} from '../public/library/stickers/plates.js';
import {scene,playPiece,photoScene,invite,leaveStage,worn,castFrames,checkedPage,currentPage,related,surprise} from '../public/library/stickers/model.js';
import {setWearer,initialPosition,moveFit,recut,reassign} from '../public/library/stickers/editor-model.js';
import {connectAlbum} from '../public/library/stickers/catalog.js';
import {writePlate} from '../public/library/stickers/editor.js';

const plate=id=>structuredClone(allPlates.find(p=>p.id===id));

test('原图归属、附加适配与角度经保存和校验后独立，图谱指向同一张贴片',async()=>{
  const base=plate('italy'),page=structuredClone(base);
  const hat=byId(page,'hat'),owner=hat.owner,old=hat.fit.slice();
  setWearer(page,hat,'dolly',true);
  const extra=fitting(hat,'dolly'),pos=extra.fit.slice();
  extra.angle=21;
  moveFit(hat,{scale:2},pos,24,-14,'dolly');
  assert.deepEqual(hat.fit,old);
  assert.equal(hat.owner,owner);
  assert.deepEqual(extra.fit,[pos[0]+12,pos[1]-7,1,1]);
  assert.equal(wearAs(hat,'dolly').angle,21);
  assert.notEqual(wearAs(hat,owner).angle,21);
  const doll=byId(page,'dolly');
  assert.ok(related(page,doll).includes(hat));
  let row;
  await writePlate(async(url,opts)=>{
    assert.equal(url,'/api/admin/section-edits');
    row=JSON.parse(opts.body);return {revision:2};
  },page);
  assert.equal(row.id,editKey(base));
  row.changes=JSON.stringify(row.changes);
  const restored=currentPage(base,[row]);
  assert.deepEqual(byId(restored,'hat').fits,hat.fits);
  const graph=new Map([['#/research/books',{edges:[]}]]);
  connectAlbum(graph,[row]);
  const item=pageHref(page,hat);
  assert.equal(graph.get(item).partOf,pageHref(page,byId(page,owner)));
  assert.ok(graph.get(pageHref(page,doll)).edges.some(e=>e.href===item));
  assert.ok(graph.get(item).edges.some(e=>e.href===pageHref(page,doll)));
});

test('同场人物能独立戴同一顶帽子，切换、退场、重新登场、相册和换装均保留搭配',()=>{
  const p=plate('italy'),hat=byId(p,'hat');
  setWearer(p,hat,'dolly',true);
  const s=scene(p);
  playPiece(p,s,hat);
  s.looks.dolly.hatAngle=-13;
  playPiece(p,s,byId(p,'beppo'));
  assert.equal(worn(s,hat),false);
  playPiece(p,s,hat);
  s.looks.beppo.hatAngle=22;
  const saved=photoScene(p,JSON.parse(JSON.stringify(s)));
  assert.deepEqual(saved,s);
  assert.deepEqual(s.cast,['dolly','beppo']);
  playPiece(p,s,hat);
  assert.ok(worn(s,hat,'dolly'));
  assert.ok(!worn(s,hat,'beppo'));
  assert.equal(s.looks.dolly.hatAngle,-13);
  surprise(p,s,()=>0);
  assert.equal(s.looks.dolly.hatAngle,-13);
  leaveStage(s,'dolly');leaveStage(s,'beppo');
  assert.deepEqual(s.cast,['beppo']);
  invite(p,s,'dolly');
  assert.equal(s.looks.dolly.hatAngle,-13);
  setWearer(p,hat,'beppo',false);
  const next=photoScene(checkedPage(plate('italy'),p),saved);
  assert.equal(next.looks.beppo.hat,undefined);
  assert.equal(next.looks.dolly.hat,'hat');
  assert.equal(hat.owner,'beppo');
  assert.deepEqual(wearers(p,hat).map(d=>d.id),['dolly']);
  setWearer(p,hat,'dolly',false);
  assert.equal(wearers(p,hat).length,1);
});

test('鞋以脚底对位，修边与重新归属保留不同穿戴者的校准',()=>{
  const p=plate('scotland'),shoe=byId(p,'right-shoe');
  const sole=id=>{const [,y,,h]=byId(p,id).box;return y+h};
  const expected=initialPosition(p,shoe,'mary');
  assert.equal(expected[1]-sole('mary'),shoe.fit[1]-sole('dolly'));
  setWearer(p,shoe,'mary',true);
  const before=shoe.box.slice(),old=shoe.fit.slice();
  recut(shoe,'M23 33 67 34 45 68Z');
  for(const [id,pair] of [['mary',expected],['dolly',old]]){
    const fit=fitting(shoe,id).fit;
    for(const i of [0,1])assert.equal(fit[i]-shoe.box[i],pair[i]-before[i]);
  }
  const fit=fitting(shoe,'mary').fit.slice();
  reassign(p,shoe,'mary');
  assert.deepEqual(shoe.fit,fit);
  const s=scene(p);
  playPiece(p,s,shoe,null,'mary');
  assert.equal(s.looks.mary.rightShoe,shoe.id);
  assert.equal(s.looks.dolly.rightShoe,undefined);
});

test('无效的适配名单、变形、坐标、角度不能入库，旧存档仅显示选中角色',()=>{
  const base=plate('italy'),p=structuredClone(base);
  const hat=byId(p,'hat');
  for(const fits of [null,[],{hat:{fit:hat.fit}},{beppo:{fit:hat.fit}},{dolly:{fit:[0,0,2,1]}},
    {dolly:{fit:[NaN,0,1,1]}},{dolly:{fit:hat.fit,angle:190}}]){
    hat.fits=fits;
    assert.throws(()=>checkedPage(base,p));
  }
  assert.deepEqual(scene(base,{actor:'beppo'}).cast,['beppo']);
  const japan=plate('japan');
  assert.deepEqual(scene(japan,{cast:['cherry','dolly','dolly','actor']}).cast,['dolly']);
  const original=scene(base);
  playPiece(base,original,byId(base,'hat'),undefined,'dolly');
  assert.deepEqual(original,scene(base));
});

test('各页多人站位随可见宽度排开，切换当前角色不改变位置，照片保持取景',()=>{
  for(const p of allPlates){
    const s=scene(p);
    for(const d of players(p))invite(p,s,d.id);
    const view={left:30,right:630,floor:800};
    const frames=castFrames(p,s,view);
    invite(p,s,s.cast[0]);
    assert.deepEqual(castFrames(p,photoScene(p,s),view),frames);
    if(frames.length===1){assert.equal(frames[0].x,380);continue}
    let edge=view.left-1e-7;
    for(const f of frames){
      assert.ok(f.y<=view.floor);
      assert.ok(f.x-f.span*f.scale/2>=edge,p.id);
      edge=f.x+f.span*f.scale/2;
    }
    assert.ok(edge<=view.right+1e-7);
  }
});

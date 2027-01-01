import test from 'node:test';
import assert from 'node:assert/strict';
import {allPlates,byId,wearAs,wearers,fitting,players,pageHref,editKey} from '../public/library/stickers/plates.js';
import {scene,playPiece,photoScene,invite,leaveStage,worn,castFrames,moveActor,checkedPage,currentPage,related,surprise} from '../public/library/stickers/model.js';
import {setWearer,initialPosition,moveFit,recut,reassign} from '../public/library/stickers/editor-model.js';
import {connectAlbum} from '../public/library/stickers/catalog.js';
import {writePlate} from '../public/library/stickers/editor.js';

const plate=id=>structuredClone(allPlates.find(p=>p.id===id));

test('环球旅行与 Bunad 按同页纸偶分别配衣帽鞋袜，不改署名或拉伸原图',()=>{
  const counts={};
  for(const page of allPlates)for(const p of page.pieces){
    for(const [id,f] of Object.entries(p.fits||{})){
      assert.notEqual(id,p.owner);
      assert.ok(fitting(p,p.owner));
      assert.equal(byId(page,id).kind,'person');
      assert.deepEqual(f.fit.slice(2),[1,1]);
      const s=scene(page);
      playPiece(page,s,p,undefined,id);
      assert.ok(worn(s,p,id));
      assert.deepEqual(scene(page,s),s);
      counts[p.kind]=(counts[p.kind]||0)+1;
    }
  }
  assert.equal(counts.head,17+4+26*5);
  assert.equal(counts.shoe,2);
  assert.equal((counts.body||0)+(counts.full||0),7+12+29*5);
  const page=plate('scotland'),s=scene(page,{actor:'mary'});
  for(const id of ['right-shoe','left-shoe','bonnet','dress','right-shoe'])playPiece(page,s,byId(page,id));
  assert.deepEqual(s.looks.mary,{leftShoe:'left-shoe',hat:'bonnet',outfit:'dress'});
  assert.deepEqual(s.looks.dolly,{});
  assert.equal(wearAs(byId(page,'bonnet'),'mary').angle,-16);
  assert.ok(!fitting(byId(plate('india'),'sari'),'dalim'));
});

test('旧版修边沿用共穿校准，管理员明确移除后不再恢复',async()=>{
  const base=plate('italy'),old=structuredClone(base);
  const scarf=byId(old,'scarf');
  delete scarf.fits;
  scarf.box[0]+=9;scarf.box[1]+=9;
  const row={id:editKey(base),revision:1,changes:JSON.stringify([[0,'plate',JSON.stringify(old)]])};
  const restored=currentPage(base,[row]),p=byId(restored,'scarf');
  assert.deepEqual(fitting(p,'beppo'),{fit:[146,633,1,1],angle:2});
  assert.equal(fitting(byId(base,'scarf'),'beppo').fit[0],137);
  setWearer(restored,p,'beppo',false);
  await writePlate(async(url,opts)=>{
    row.changes=JSON.stringify(JSON.parse(opts.body).changes);
    return {revision:2};
  },restored);
  assert.equal(fitting(byId(currentPage(base,[row]),'scarf'),'beppo'),undefined);
});

test('拖动人物连同衣帽在相册、退场和不同大小窗口保持相对位置，拒绝无效坐标',()=>{
  const page=plate('scotland'),view={width:1360,height:940,x:440,y:0,left:-120,right:875};
  const s=scene(page,{actor:'mary',cast:['mary','dolly']});
  playPiece(page,s,byId(page,'hat'));
  const before=castFrames(page,s,view);
  moveActor(page,s,'dolly',view,55,-36);
  const moved=castFrames(page,s,view);
  assert.equal(s.actor,'dolly');
  assert.ok(Math.abs(moved[0].x-before[0].x-55)<1e-6);
  assert.ok(Math.abs(moved[0].y-before[0].y+36)<1e-6);
  assert.deepEqual(moved[1],before[1]);
  moveActor(page,s,'mary',view,-12,8);
  assert.equal(s.looks.mary.hat,'hat');
  assert.deepEqual(castFrames(page,s,view)[0],moved[0]);
  const saved=photoScene(page,structuredClone(s));
  leaveStage(s,'dolly');
  const [solo]=castFrames(page,s,{width:900,height:1020,x:70,y:80});
  assert.ok(Math.abs((solo.x+70)/900-s.positions.mary[0])<1e-6);
  invite(page,s,'dolly');
  assert.deepEqual(castFrames(page,s,view),castFrames(page,saved,view));
  moveActor(page,s,'dolly',view,9999,9999);
  assert.ok(castFrames(page,s,view)[0].x<view.right);
  const bad=scene(page,{positions:{mary:[1.1,0],dolly:[0,NaN],dog:[.5,.5]}});
  moveActor(page,bad,'mary',view,7,7);
  assert.equal(bad.positions,undefined);
});

test('原图归属、附加适配与角度经保存和校验后独立，图谱指向同一张贴片',async()=>{
  const base=plate('italy'),page=structuredClone(base);
  const hat=byId(page,'hat'),owner=hat.owner,old=hat.fit.slice();
  delete hat.fits;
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
  delete shoe.fits;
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
  playPiece(base,original,byId(base,'flower'),undefined,'beppo');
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

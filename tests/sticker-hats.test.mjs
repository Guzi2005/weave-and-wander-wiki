import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {allPlates,byId,editKey,wearAs} from '../public/library/stickers/plates.js';
import {currentPage,scene} from '../public/library/stickers/model.js';
import {brim} from '../public/library/stickers/paint.js';

const plate=id=>allPlates.find(p=>p.id===id);
const restore=(page,saved)=>currentPage(page,[{id:editKey(page),revision:2,
  changes:JSON.stringify([[0,'plate',JSON.stringify(saved)]])}]);

test('挪威两人和基思的帽檐盖住发际，帽里退至眼睛后方',async()=>{
  const cases=[
    ['bunad','left',['black','blue','red','bows'],56,96,114],
    ['bunad','right',['black','blue','red','bows'],570,94,112],
    ['lands-keith','keith',['beige','feather'],268,312,342],
  ];
  for(const [id,actor,hats,x,hair,eye] of cases)for(const key of hats){
    const h=wearAs(byId(plate(id),key),actor);
    const [u,v,w,height]=h.box,[left,top]=h.fit;
    assert.ok(!h.angle);
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${height}" viewBox="${u} ${v} ${w} ${height}"><path d="${brim(h)}"/></svg>`;
    const data=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
    const alpha=(a,b)=>data[((b-top)*w+a-left)*4+3];
    assert.ok(alpha(x,hair)>200,actor+'/'+key);
    for(const dx of [-6,6])assert.equal(alpha(x+dx,eye),0,actor+'/'+key);
  }
});

test('整页校订保留手设帽口及共用者坐标',()=>{
  const page=plate('bunad'),saved=structuredClone(page);
  const h=byId(saved,'black');
  h.brim='M22 334L62 334L27 350Z';
  h.fits.right.fit[0]+=3;
  const updated=byId(restore(page,saved),'black');
  assert.equal(brim(updated),h.brim);
  assert.equal(wearAs(updated,'right').fit[0],552);
  assert.equal(wearAs(updated,'left').fit[0],34);
});

test('购物篇旧存档移除误作帽子的肩折耳，保留红裙和手改图层',()=>{
  const page=plate('shopping'),saved=structuredClone(page);
  assert.equal(byId(page,'pink'),undefined);
  saved.pieces.splice(11,0,{id:'pink',kind:'head'});
  const betty=byId(saved,'betty');
  betty.stack=['betty','pink','redcoat'];
  betty.layers=[{name:'肩部',path:'',wear:{pink:'front',redcoat:'back'}}];
  const updated=restore(page,saved),doll=byId(updated,'betty');
  assert.deepEqual(doll.stack,['betty','redcoat']);
  assert.deepEqual(doll.layers[0].wear,{redcoat:'back'});
  assert.deepEqual(byId(updated,'redcoat').tabs,byId(page,'redcoat').tabs);
  assert.notEqual(scene(updated,{looks:{betty:{hat:'pink'}}}).looks.betty.hat,'pink');
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyBookCovers, coverKey, savedCover} from '../public/library/book-cover-edits.js';
import {moveCoverEdge, projection, transformCover} from '../public/library/book-cover-transform.js';

test('拖动任意裁切边只平移这条边的两端，忽略沿边的手势偏移',()=>{
  const q=[[10,10],[98,16],[96,154],[5,160]];
  const original=structuredClone(q);
  assert.deepEqual(moveCoverEdge(q,0,30,7,110,170),[[10,17],[98,23],q[2],q[3]]);
  assert.deepEqual(moveCoverEdge(q,1,-8,17,110,170),[q[0],[90,16],[88,154],q[3]]);
  assert.deepEqual(moveCoverEdge(q,2,9,-24,110,170),[q[0],q[1],[96,130],[5,136]]);
  assert.deepEqual(moveCoverEdge(q,3,12,6,110,170),[[22,10],q[1],q[2],[17,160]]);
  assert.deepEqual(q,original);
});

test('平移斜边时以先碰到原图边界的端点为限，极限内移仍能透视矫正与保存',()=>{
  const q=[[10,10],[98,16],[96,154],[5,160]];
  assert.deepEqual(moveCoverEdge(q,0,0,-300,110,170),[[10,0],[98,6],q[2],q[3]]);
  assert.deepEqual(moveCoverEdge(q,1,300,0,110,170),[q[0],[110,16],[108,154],q[3]]);
  assert.deepEqual(moveCoverEdge(q,2,0,300,110,170),[q[0],q[1],[96,164],[5,170]]);
  assert.deepEqual(moveCoverEdge(q,3,-300,0,110,170),[[5,10],q[1],q[2],[0,160]]);
  for(const [edge,dx,dy] of [[0,0,500],[1,-500,0],[2,0,-500],[3,500,0]]){
    const p=moveCoverEdge(q,edge,dx,dy,110,170);
    assert.notDeepEqual(p,q);
    assert.doesNotThrow(()=>projection(p));
    assert.deepEqual(moveCoverEdge(p,edge,dx,dy,110,170),p);
  }
  const fractional=[[0,0.2],[80,0.2],[80,60.4],[0,60.4]];
  const inward=moveCoverEdge(fractional,0,0,100,80,90);
  assert.equal(inward[0][1],59.2);
  assert.doesNotThrow(()=>projection(inward.map(p=>p.map(Math.round))));
});

test('封面四点透视映射保持直线和四角，拒绝自交、退化选区',()=>{
  const points=[[11,8],[103,20],[90,181],[0,154]];
  const [a,b,c,d,e,f,g,h]=projection(points);
  for(const [index,[u,v]] of [[0,0],[1,0],[1,1],[0,1]].entries()){
    const den=g*u+h*v+1;
    const [x,y]=points[index];
    assert.ok(Math.abs((a*u+b*v+c)/den-x)<1e-8);
    assert.ok(Math.abs((d*u+e*v+f)/den-y)<1e-8);
  }
  assert.throws(()=>projection([[0,0],[50,50],[50,0],[0,50]]),/锚点/);
  assert.throws(()=>projection([[0,0],[50,0],[50,50],[50,50]]),/锚点/);
});

test('封面预览和导出使用同一采样逻辑，关闭透视后保留透明边角',t=>{
  const original=globalThis.ImageData;
  if(!original){
    globalThis.ImageData=class {
      constructor(width,height){Object.assign(this,{width,height,data:new Uint8ClampedArray(width*height*4)});}
    };
    t.after(()=>{delete globalThis.ImageData;});
  }
  const photo=new ImageData(10,10);
  for(let i=0;i<100;i++)photo.data.set([i,80,0,255],4*i);
  const options={rectify:true,contrast:0,saturation:0,brightness:0,warmth:0};
  const rect=[[0,0],[10,0],[10,10],[0,10]];
  assert.deepEqual(transformCover(photo,rect,options,1600).data,photo.data);
  for (const rectify of [true, false]) {
    const stretch = {...options, rectify, stretchX:150, stretchY:200};
    const full = transformCover(photo, rect, stretch, 1600);
    assert.deepEqual([full.width, full.height], [15, 20]);
    assert.equal(full.data[0], 0);
    assert.equal(full.data.at(-4), 99);
    const preview = transformCover(photo, rect, stretch, 8);
    assert.deepEqual([preview.width, preview.height], [6, 8]);
  }
  const sample = (adjustments) => transformCover(photo, rect, {...options,...adjustments}, 10);
  for(const key of ['straighten','perspectiveX','perspectiveY']){
    const positive=sample({[key]:25}),negative=sample({[key]:-25});
    assert.notDeepEqual(positive.data,negative.data);
    assert.notDeepEqual(positive.data,photo.data);
  }
  const preset=sample({targetRatio:3/4});
  assert.deepEqual([preset.width,preset.height],[8,10]);
  const combined=sample({targetRatio:2/3,straighten:45,perspectiveX:-35,perspectiveY:35});
  assert.ok(combined.data.every((v,i)=>i%4!==3||v===255));
  assert.deepEqual(sample({rectify:false,perspectiveY:50,perspectiveX:-50}).data,photo.data);
  const small=transformCover(photo,rect,{...options,saturation:-100},5);
  assert.equal(small.width,5);
  assert.equal(small.data[0],small.data[2]);
  assert.equal(small.data[3],255);
  const quad=[[4,0],[10,0],[10,10],[0,10]];
  assert.equal(transformCover(photo,quad,{...options,rectify:false},500).data[3],0);
  assert.equal(transformCover(photo,quad,options,500).data[3],255);
});

test('保存的书影同步覆盖书架和详情，保留后续附图并清除旧书衣来源',()=>{
  const id='WW-BIB-GREG-2010';
  const photo={path:'/media/m1.webp',original:'/media/ww-research-a.webp',note:'作者公开稿首页'};
  const row={id:coverKey(id),changes:JSON.stringify([[0,'cover',JSON.stringify(photo)]])};
  const book={id,coverSource:'旧地址',coverNote:'本站书衣',media:[{path:'旧图'},{path:'附图'}]};
  assert.equal(savedCover({...row,changes:row.changes.replace('/media/m1','//example.com/m1')}),null);
  assert.equal(savedCover({...row,changes:'{'}),null);
  applyBookCovers([book],[row]);
  assert.equal(book.thumbnail,photo.path);
  assert.equal(book.coverNote,photo.note);
  assert.equal(book.coverSource,undefined);
  assert.equal(book.editedCover,true);
  assert.deepEqual(book.media.map(m=>m.path),[photo.path,'附图']);
});

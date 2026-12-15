import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {buildNorseBand,norseLooks,maxPlateWidth} from '../public/library/norse-band-model.js';
import {scarfContact} from '../public/library/norse-cloth.js';
import {norsePage} from '../public/library/norse-band.js';

const cloth=group=>group.getObjectByName('NorseScarf').geometry;

test('诺斯头巾的四个方布角共享经纬网格，改变额前留边不改变裁片',()=>{
  const a=cloth(buildNorseBand({edge:1.74,brow:.025}));
  const b=cloth(buildNorseBand({edge:1.74,brow:.105}));
  const {uv,position}=a.attributes,n=Math.sqrt(uv.count);
  assert.ok(Number.isInteger(n));
  assert.equal(a.userData.cutWidth,1.74);
  assert.deepEqual(uv.array,b.attributes.uv.array);
  assert.equal(a.index.count,6*(n-1)**2);
  for(let k=0;k<uv.count;k++){
    assert.ok(Math.abs(uv.getX(k)-k%n/(n-1))<1e-6);
    assert.ok(Math.abs(uv.getY(k)-(1-Math.floor(k/n)/(n-1)))<1e-6);
  }
  const mid=(n-1)/2,back=n*(n-1)+mid;
  assert.ok(position.getY(mid)>b.attributes.position.getY(mid));
  assert.ok(position.getY(back)<b.attributes.position.getY(back));
});

test('头巾、发带、金属头环独立佩戴，垫层厚度推开外环',()=>{
  const empty=buildNorseBand({scarf:false,metal:false});
  assert.equal(empty.children.length,0);
  assert.equal(empty.userData.advanceCloth,undefined);
  const layers=buildNorseBand({...norseLooks.snow,count:16,rows:5});
  assert.deepEqual(layers.children.map(o=>o.name),['NorseScarf','NorseTextileBand','NorseCirclet']);
  assert.equal(layers.getObjectByName('NorseRods').count,80);
  const front=opts=>{
    const m=new T.Matrix4();
    buildNorseBand(opts).getObjectByName('NorseSpacers').getMatrixAt(0,m);
    return m.elements[14];
  };
  assert.ok(front({scarf:false})<front(norseLooks.fjord));
  assert.ok(front(norseLooks.fjord)<front(norseLooks.snow));
  assert.ok(front(norseLooks.snow)<front({...norseLooks.snow,bandDepth:.016}));
  assert.ok(maxPlateWidth({rows:6,count:22,elevation:39,tilt:9})<.064);
});

test('转身时布角滞后、头顶固定，高刷新率下保留帧间转角',()=>{
  const a=buildNorseBand(),b=buildNorseBand(),c=buildNorseBand();
  const pos=cloth(a).attributes.position.array,start=pos.slice();
  for(let i=0;i<10;i++){
    a.userData.advanceCloth(1/60,.04);
    b.userData.advanceCloth(1/120,.04);
    b.userData.advanceCloth(1/120,0);
    c.userData.advanceCloth(1/60,0);
  }
  assert.deepEqual(pos,cloth(b).attributes.position.array);
  const still=cloth(c).attributes.position.array;
  assert.ok(pos.slice(-3).some((v,i)=>Math.abs(v-still[still.length-3+i])>.01));
  const n=Math.sqrt(pos.length/3),crown=3*(Math.round(n*.27)*n+Math.floor(n/2));
  assert.deepEqual(pos.slice(crown,crown+3),start.slice(crown,crown+3));
  a.userData.advanceCloth(0,0,true);
  assert.deepEqual(pos,start);
});

test('肩背碰撞在头骨局部坐标下解算，衣物更新后重采样',()=>{
  const model=new T.Group(),head=new T.Group(),torso=new T.Mesh(new T.BoxGeometry(.6,.8,.32));
  torso.name='Torso';head.position.y=.6;
  model.add(head,torso);
  model.position.set(1,2,3);model.rotation.y=.9;
  const contact=scarfContact(model,head);
  assert.ok(contact.update());
  assert.equal(contact.update(),false);
  const point=[0,-.4,-.14];
  contact.project(point,0,.01);
  assert.ok(point[2]<=-.169);
  torso.scale.z=1.5;contact.invalidate();contact.update();contact.project(point,0,.01);
  assert.ok(point[2]<=-.249);
  const g=buildNorseBand({edge:2.1,fullness:1.6,fabric:'silk'},contact);
  for(let i=0;i<10;i++)g.userData.advanceCloth(1/30,i<5?.35:-.35);
  assert.ok(cloth(g).attributes.position.array.every(v=>Number.isFinite(v)&&Math.abs(v)<3));
});

test('预览用三张缩略图切换节点，单独照片组无子标题',()=>{
  const html=norsePage();
  assert.deepEqual([...html.matchAll(/data-layer="(\w+)"/g)].map(m=>m[1]),['scarf','band','metal']);
  assert.equal((html.match(/data-layer-panel=/g)||[]).length,3);
  assert.doesNotMatch(html,/<small>|参考图片|<select/);
  assert.match(html,/方布边长/);
});

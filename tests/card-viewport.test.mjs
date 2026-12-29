import test from 'node:test';
import assert from 'node:assert/strict';
import {fitCards,viewBounds} from '../public/library/card-viewport.js';

test('双图对照按图像宽度贴合，保留完整牌面与图注',()=>{
  const {cards,column}=fitCards([.45,.46],1000,830,12,30);
  assert.equal(column,false);
  assert.deepEqual(cards.map(c=>[c.w,c.h]),[[360,800],[368,800]]);
  const neighbour={fit:cards[0],zoom:1};
  assert.equal(viewBounds(cards[1],2,0,0,neighbour).w,1000-12-360);
  neighbour.zoom=2;
  assert.equal(viewBounds(cards[1],2,0,0,neighbour).w,cards[1].limitW);
  const mixed=fitCards([.5,1.5],1012,530,12,30);
  assert.deepEqual(mixed.cards.map(c=>[c.w,c.h]),[[250,500],[750,500]]);
});

test('窄屏横图上下对照，最大化单图用足高度',()=>{
  const {cards,column}=fitCards([1.5,2],390,700,8,28);
  assert.equal(column,true);
  assert.deepEqual(cards.map(c=>c.w),[390,390]);
  assert.ok(cards.reduce((sum,c)=>sum+c.limitH+28,8)<=700);
  const full=fitCards([.5],1200,860,12,0);
  assert.deepEqual(full.cards,[{w:430,h:860,limitW:1200,limitH:860}]);
});

test('拖动放大图在图像边缘停止，缩回后不残留偏移',()=>{
  const [fit]=fitCards([.5],1000,800,12,0).cards;
  assert.deepEqual(viewBounds(fit,3,-500,999),{w:1000,h:800,x:-100,y:800});
  assert.deepEqual(viewBounds(fit,2,200,-20),{w:800,h:800,x:0,y:-20});
  assert.deepEqual(viewBounds(fit,1,100,-50),{w:400,h:800,x:0,y:0});
});

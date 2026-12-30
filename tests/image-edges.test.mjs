import test from 'node:test';
import assert from 'node:assert/strict';
import {photoEdges,steadyPoint} from '../public/library/image-edges.js';

test('浅底轮廓保留白色夹层，剔除孤立杂点和透明区域',()=>{
  const width=180,height=200,data=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const red=x>=50&&x<130&&y>=20&&y<170&&(y<92||y>102)||x===11&&y===11;
    data.set(red?[194,38,22,255]:[230,230,230,255],4*(y*width+x));
  }
  data[(40*width+70)*4+3]=0;
  const mask=photoEdges({width,height,data});
  assert.equal(mask[96*width+60],255);
  assert.equal(mask[40*width+70],0);
  assert.equal(mask[11*width+11],0);
  assert.equal(mask[10*width+80],0);
  assert.equal(mask[140*width+100],255);
  data.fill(255);
  assert.throws(()=>photoEdges({width,height,data}),/轮廓/);
});

test('关闭防抖时逐点跟随，高防抖抑制小幅移动并跟上大幅移动',()=>{
  assert.deepEqual(steadyPoint(2,3,4,-2,0),[6,1]);
  assert.ok(steadyPoint(0,0,1,0,90)[0]<.25);
  assert.ok(steadyPoint(0,0,100,0,90)[0]>99);
});

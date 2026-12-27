import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {ballFlowers,fromBallFlower} from '../public/experience/plaid/ball-flower.js';

test('嘉兴土布试配保留经纬色序，原图对照不越界',async()=>{
  const figures=new Set();
  for(const row of ballFlowers.filter(r=>r.frame)){
    assert.ok(!figures.has(row.figure));
    figures.add(row.figure);
    const project=fromBallFlower(row.preset);
    assert.equal(project.weave,'plain');
    for(const axis of ['warp','weft']){
      assert.deepEqual(project[axis],row[axis]);
      assert.equal(row[axis].reduce((n,b)=>n+b.width,0)%2,0);
    }
    const [iw,ih,x,y,a,b,w,h]=row.frame;
    const photo=await sharp('public'+row.cover.replace('.webp','-ref.jpg')).metadata();
    assert.deepEqual([photo.width,photo.height],[iw,ih]);
    for(const u of [0,w])for(const v of [0,h]){
      assert.ok(x+u+a*v>=0&&x+u+a*v<=iw,row.key);
      assert.ok(y+v+b*u>=0&&y+v+b*u<=ih,row.key);
    }
    const cover=await sharp('public'+row.cover).metadata();
    assert.equal(cover.height,Math.round(cover.width*h/w));
  }
  for(const id of ['2a','2c','3a','3d','3e','4a','4c','5b','8a','8b','9c'])assert.ok(figures.has(id),id);
});

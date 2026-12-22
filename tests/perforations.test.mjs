import {test} from 'node:test';
import assert from 'node:assert/strict';
import {perforations} from '../public/library/stamps/perforations.js';

function scan(){
  const data=new Uint8ClampedArray(40*40*4);
  for(let i=3;i<data.length;i+=4)data[i]=255;
  return {width:40,height:40,data};
}
const at=(x,y)=>4*(y*40+x);
test('齿孔去底保留纸齿、同色票心和原图数据',()=>{
  const image=scan();
  for(let y=2;y<38;y++)for(let x=2;x<38;x++)image.data.fill(255,at(x,y),at(x,y)+3);
  for(const [x,y] of [[5,2],[5,3],[5,5]])image.data.fill(0,at(x,y),at(x,y)+3);
  for(let y=0;y<24;y++)image.data.fill(0,at(12,y),at(12,y)+3);
  const mask=perforations(image,20,25,12);
  assert.equal(mask[at(5,3)+3],0);
  assert.equal(mask[at(6,3)+3],255);
  assert.equal(mask[at(5,5)+3],255);
  assert.equal(mask[at(12,20)+3],255);
  assert.equal(image.data[3],255);
});
test('全同色和透明边缘拒绝自动抠图',()=>{
  const image=scan();
  assert.equal(perforations(image,12,28,24),null);
  image.data.fill(0);
  assert.equal(perforations(image,12,28,24),null);
});

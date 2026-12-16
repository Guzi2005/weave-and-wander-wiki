import test from 'node:test';
import assert from 'node:assert/strict';
import {cutPixels} from '../public/library/cutout.js';
import {compositionValues,compositionChanges} from '../public/library/institution-composition.js';
import {validSection} from '../cloud/accounts.mjs';

const white={mode:'white',color:[255,255,255],tolerance:10,soft:20};
function image(values,width=values.length){
  return {width,height:values.length/width,data:new Uint8ClampedArray(values.flatMap(x=>Array.isArray(x)?x:[x,x,x,255]))};
}
const alpha=data=>[...data].filter((_,i)=>i%4===3);

test('外缘连通去底保留内部白色，取样与全图模式分别处理孤岛',()=>{
  const photo=image([255,0,255,0,255,0,255,0,255],3);
  assert.deepEqual(alpha(cutPixels(photo,white)),[0,255,0,255,255,255,0,255,0]);
  assert.deepEqual(alpha(cutPixels(photo,{...white,seed:[1,1]})),[255,255,255,255,0,255,255,255,255]);
  assert.deepEqual(alpha(cutPixels(photo,{...white,all:true})),[0,255,0,255,0,255,0,255,0]);
  assert.ok(alpha(photo.data).every(a=>a===255));
});
test('黑底与彩色取样尊重透明度，按容限柔化',()=>{
  const photo=image([0,20,44,[20,20,20,100],[0,0,255,255]]);
  assert.deepEqual(alpha(cutPixels(photo,{...white,mode:'black',color:[0,0,0]})),[0,128,255,50,255]);
  assert.deepEqual(alpha(cutPixels(photo,{...white,mode:'sample',color:[0,0,255],seed:[4,0],soft:0})),[255,255,255,100,0]);
});
test('清理黑白残边只影响透明边界，不吃掉实心内部',()=>{
  for(const [mode,v] of [['lightEdge',255],['darkEdge',0]]){
    const photo=image([[0,0,0,0],v,v,v,[120,120,120,128]]);
    const result=cutPixels(photo,{...white,mode});
    assert.deepEqual(alpha(result),[0,0,255,128,128]);
    assert.equal(result[16],v===255?0:239);
  }
});
test('机构处理图经过正式站编辑校验，可重读并随原图更换失效',()=>{
  const entry={logo:'a.jpg',cover:'b.jpg'};
  const state=compositionValues(null,entry);
  state.processed=['/media/org.png','/media/ww-research-123.webp'];
  const changes=compositionChanges(state,entry);
  assert.ok(validSection({id:'institution:ekgt:composition',revision:0,changes}));
  const row={changes:JSON.stringify(changes)};
  assert.deepEqual(compositionValues(row,entry),state);
  assert.equal(compositionValues(row,{...entry,logo:'new.jpg'}).processed[0],null);
  state.processed[1]='https://example.org/p.png';
  assert.equal(compositionValues({changes:JSON.stringify(compositionChanges(state,entry))},entry).processed[1],null);
});

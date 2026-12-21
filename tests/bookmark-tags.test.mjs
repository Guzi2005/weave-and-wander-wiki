import test from 'node:test';
import assert from 'node:assert/strict';
import {bookmarkChains} from '../public/library/bookmark-tags.js';

test('书签按真实支系排序，保留独立民族与地域',()=>{
  assert.deepEqual(bookmarkChains(['#/ethnic/ethnic-buryat','#/region/510000','#/ethnic/ethnic-02','#/ethnic/ethnic-07','#/ethnic/ethnic-07-liangshan']),[[2,0],[3,4]]);
  assert.deepEqual(bookmarkChains(['#/region/520000','#/region/522700','#/region/522732']),[[0,1,2]]);
  assert.deepEqual(bookmarkChains(['#/assets?type=images','#/assets?type=images&topic=stamps']),[[0,1]]);
});

test('自定义标签沿祖先路径拼接，跳过未展示层级，不串联同级或循环',()=>{
  const nodes=[{id:'b',parentId:'a'},{id:'c',parentId:'b'},{id:'d',parentId:'b'}];
  assert.deepEqual(bookmarkChains(['tag:c','tag:a'],nodes),[[1,0]]);
  assert.deepEqual(bookmarkChains(['tag:a','tag:b','tag:c','tag:d'],nodes),[[0,1]]);
  assert.deepEqual(bookmarkChains(['tag:a','tag:b'],[...nodes,{id:'a',parentId:'b'}]),[]);
});

test('服饰书签沿目录层级合并，平行款式互不拼接',()=>{
  const dress=id=>'#/assets?type=images&topic=stamps&dress='+id;
  for(const id of ['sg-pendek','sg-panjang','sg-kotabaru','sg-sulam']){
    assert.deepEqual(bookmarkChains([dress(id),dress('kebaya')]),[[1,0]]);
  }
  assert.deepEqual(bookmarkChains(['kebaya','sg-sulam','sg-pendek'].map(dress)),[]);
  assert.deepEqual(bookmarkChains(['fo-costume','fo-women','fo-apron'].map(dress)),[[0,1,2]]);
});

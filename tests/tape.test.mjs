import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preset,layer,item,copies,parseTape,arrange,resize,resolvePart,wrap} from '../public/experience/tape/model.js';
import {unit} from '../public/experience/tape/art.js';
import {createShelf} from '../public/experience/shelf-store.js';
import {workThumbnail} from '../public/experience/work-thumbnails.js';

test('纸胶带 · 两端共用同一纹样，逐层裁切及旋转越界',()=>{
  const d=preset(2),l=d.layers[0],m=item('spool',-2,7.5,12,45);
  l.items.push(m);
  assert.equal(d.width,15);assert.equal(d.length,60);
  assert.deepEqual(copies(d,l,m),[0,60]);
  assert.equal((unit(d,{},[0,0]).match(/data-item="0:0"/g)||[]).length,2);
  l.mode='cut';assert.deepEqual(copies(d,l,m),[0]);
  l.mode='wrap';m.x=wrap(m.x,d.length);
  assert.deepEqual(copies(d,l,m),[-60,0]);
  assert.equal(unit(d).includes('data-item'),false);
});
test('纸胶带 · 尺寸与图层排布，等间隙包含循环接缝',()=>{
  const d=preset(2),l=d.layers[0];
  l.items.push(item('paw',5,1,8),item('yarn',18,7,6),item('dot',41,5,10));
  arrange(d,l,'row');arrange(d,l,'gap');
  assert.deepEqual(l.items.map(m=>m.x),[10,29,49]);
  assert.ok(l.items.every(m=>m.y===7.5));
  arrange(d,l,'even');resize(d,30,90);
  assert.deepEqual(l.items.map(m=>m.x),[15,45,75]);
  assert.equal(l.items[0].size,16);
});
test('纸胶带 · 图层色卡与手动颜色独立，工艺按色块、纹样、图层依次解析',()=>{
  const d=preset(),l=d.layers[0],m=l.items[0];
  l.finish='gold';
  m.parts=[{color:1,finish:'inherit'},{color:'#334455',finish:'laser'}];
  assert.deepEqual(resolvePart(d,l,m,0),{fill:d.palette[1],finish:'gold'});
  l.palette=['#223344','#002255'];d.palette[1]='#abcdef';m.finish='silver';
  assert.deepEqual(resolvePart(d,l,m,0),{fill:'#002255',finish:'silver'});
  assert.deepEqual(resolvePart(d,l,m,1),{fill:'#334455',finish:'laser'});
  assert.equal(resolvePart(d,l,m,2).fill,'#6fc6b2');
  assert.match(unit(d),/url\(#wt-laser\)/);
});
test('纸胶带 · 抽屉续编保留来源、裁切和颜色绑定，拒绝外部图和非法尺寸',()=>{
  let raw;
  const shelf=createShelf({getItem:()=>raw||null,setItem:(key,v)=>{raw=v}});
  const d=preset(),l=layer('测试'),m=item('m123',4,7.5,6);
  d.assets.m123={id:'node-1',type:'nodes',src:'data:image/webp;base64,UklGRg==',colors:[],name:'示例'};
  d.layers.push(l);l.mode='cut';l.items.push(m);d.preview=d.assets.m123.src;
  d.layers[0].items[0].parts=[{color:0,finish:'gold'}];
  shelf.put({name:'纸胶带',kind:'drawing',payload:parseTape(d),sources:[{id:'a',version:2,relation:'use'}]});
  const [row]=shelf.list();
  assert.deepEqual(parseTape(row.payload),d);assert.equal(row.sources[0].version,2);
  assert.match(workThumbnail(row),/data:image\/webp/);
  assert.throws(()=>parseTape({...d,width:0}));
  d.assets.m123.src='https://example.org/a.jpg';assert.throws(()=>parseTape(d));
});

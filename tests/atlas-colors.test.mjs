import test from 'node:test';
import assert from 'node:assert/strict';
import {divisionColor,divisionHue,relatedColor,focusScore} from '../public/library/atlas-colors.js';
import {chinaChildren} from '../public/library/china-prefectures.js';
import {readFile} from 'node:fs/promises';

test('全国省级区划和波兰民族志区域的填色在各自图层内不重复',async()=>{
  for(const file of ['china','poland-ethnography']){
    const geo=JSON.parse(await readFile(new URL('../public/library/'+file+'.geo.json',import.meta.url)));
    const regions=geo.features.map(f=>f.properties).filter(p=>p.name);
    const colors=regions.map((p,index)=>divisionColor(divisionHue(String(p.adcode||p.id),index),index));
    assert.equal(new Set(colors).size,regions.length);
  }
});

test('贵州各市州在全国图使用同一玫红色系，省内比较时各用独立颜色',()=>{
  const hue=divisionHue('520000',23);
  assert.equal(hue,344);
  assert.equal(divisionHue('520000',0),hue);
  for(const id of ['510000','530000','450000','500000','430000']){
    assert.notEqual(divisionHue(id,0),hue);
  }
  const cities=chinaChildren('520000');
  assert.equal(cities.length,9);
  const shades=cities.map((_,index)=>relatedColor(hue,index));
  assert.equal(new Set(shades).size,9);
  assert.ok(shades.every(color=>color.startsWith('hsl(344 ')));
  const local=cities.map(({id},i)=>divisionColor(divisionHue(id,i),i));
  assert.equal(new Set(local).size,9);
  assert.equal(new Set(local.map(color=>color.split(' ')[0])).size,9);
});

test('区划配色只跟随可见的主要区域，缩放临界处保留上一层级',()=>{
  const province={x:30,y:10,width:36,height:20};
  const view=[0,0,100,55];
  assert.equal(focusScore(province,view,0,false),0);
  assert.equal(focusScore(province,view,.25,false),0);
  assert.ok(focusScore(province,view,.25,true)>0);
  assert.ok(focusScore(province,[5,0,80,42],.25,false)>0);
  assert.equal(focusScore(province,[60,0,80,42],.25,true),0);
  assert.equal(focusScore(province,[0,0,200,100],.25,true),0);
});

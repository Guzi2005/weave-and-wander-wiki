import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drawerTapes,tapePicker} from '../public/library/practice-tape.js';
import {parseTape,preset} from '../public/experience/tape/model.js';
import {unit} from '../public/experience/tape/art.js';

test('抽屉纸胶带筛选与每题随机锁定',async()=>{
  const row={name:'春',id:'1',payload:{...preset(),preview:'data:image/webp;base64,UklGRkE='}};
  assert.deepEqual(drawerTapes([row,{payload:{...row.payload,schema:'ww-color-set'}},{payload:preset()}]),[{id:'1',title:'春',tile:row.payload.preview}]);
  let n=0;
  const pick=tapePicker(async()=>++n),item={};
  assert.deepEqual(await Promise.all([pick(item),pick(item),pick({})]),[1,1,2]);
  assert.equal(await tapePicker(async()=>{throw Error()})({}),null);
});

test('纸底可透光，旧版默认不透光，工艺色版保持不透明',()=>{
  const d=preset(2);delete d.transmission;
  assert.equal(parseTape(d).transmission,0);
  for(const transmission of [-1,101,'0',null])assert.throws(()=>parseTape({...d,transmission}));
  d.transmission=75;
  for(const pass of ['screen','ink','channels','black']){
    const alpha=['screen','ink'].includes(pass)?'0.25':'1';
    assert.ok(unit(d,{},null,'w',pass).includes('<g opacity="'+alpha+'"><rect'));
  }
});

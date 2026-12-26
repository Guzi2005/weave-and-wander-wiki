import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {regionInfo} from '../public/library/relation-region.js';
import {relatedColor} from '../public/library/atlas-colors.js';

const root=new URL('../public/library/',import.meta.url);
const read=file=>JSON.parse(readFileSync(new URL(file,root)));
const place=id=>regionInfo({kind:'region',href:'#/region/'+id},'测试地区');

test('关系图省、市、县逐个解析本地边界，不能用上级剪影替代',async t=>{
  const loads=new Set();
  t.mock.method(globalThis,'fetch',async url=>{
    const file=url.pathname.split('/library/').pop();
    assert.ok(!loads.has(file),file);
    loads.add(file);
    return {ok:true,json:async()=>read(file)};
  });
  const ids=new Set(read('china-divisions/directory.json').map(r=>r.id));
  for(const folder of ['sichuan','guizhou']){
    for(const rows of Object.values(read(folder+'/directory.json')))for(const [id] of rows)ids.add(id);
  }
  ids.add('610622');
  assert.equal(ids.size,538);
  for(const file of ['ningbo','counties'])for(const row of read('china-divisions/'+file+'.json'))ids.add(row.id);
  for(const unit of read('china-ethno-regions.geo.json').units)ids.add(String(unit.adcode));
  for(const f of read('china.geo.json').features)if(f.properties.name)ids.add(String(f.properties.adcode));
  const shapes=new Map();
  for(const id of ids){
    assert.ok(place(id).shape,id);const d=await place(id).shape();
    assert.ok(d?.startsWith('M')&&!/NaN|undefined/.test(d),id);
    assert.ok(!shapes.has(d),id+' 与 '+shapes.get(d)+' 的边界重复');
    shapes.set(d,id);
  }
  t.diagnostic('独立剪影 '+shapes.size+' 个，读取边界文件 '+loads.size+' 份');
  assert.deepEqual(['520000','522700','522727','522727106'].map(id=>place(id).level),[1,2,3,4]);
  assert.equal(place('110101').level,3);
  assert.equal(place('world-392-26100').level,2);
  assert.equal(place('522727106').shape,undefined);
});

test('同时展开多级行政区时，每级最深颜色也浅于上一级最浅颜色',()=>{
  for(const strength of [81,100]){
    let previous=strength;
    for(let depth=1;depth<=4;depth++){
      const values=Array.from({length:27},(_,i)=>Number(relatedColor(['#336699',strength],i,depth).match(/([\d.]+)%/)[1]));
      assert.ok(Math.max(...values)<previous);
      previous=Math.min(...values);
    }
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {europeEntries} from '../lib/fourdculture-europe.mjs';

const entries=new Map(europeEntries.map(entry=>[entry.key,entry]));
const pictures=key=>entries.get(key).illustrations;

test('四国服装、饰品和地区的配图都解析到独立图版，每页的文件唯一',()=>{
  const featured=europeEntries.filter(e=>['服装','饰品','地区'].includes(e.category));
  const counts={};
  for(const entry of featured){
    counts[entry.country]=(counts[entry.country]||0)+1;
    const images=pictures(entry.key).map(id=>{
      const plate=entries.get(id);
      assert.equal(plate?.category,'图像',entry.key+' → '+id);
      assert.equal(plate.images.length,1,id);
      return plate.images[0].originalUrl;
    });
    assert.ok(images.length,entry.key);
    assert.equal(new Set(images).size,images.length,entry.key);
  }
  assert.deepEqual(counts,{bulgaria:23,germany:14,greece:10,portugal:17});
});

test('按图注区分文化归类、实际地点、相关服装和服装照片',()=>{
  assert.deepEqual(pictures('BG-PIRIN'),['BG-FIG-05','BG-FIG-22']);
  assert.deepEqual(entries.get('BG-FIG-05').regions,['BG-GALICHNIK']);
  assert.ok(pictures('BG-SUKMAN').includes('BG-FIG-13'));
  assert.ok(!pictures('BG-TRONSKA').includes('BG-FIG-14'));
  assert.ok(pictures('DE-REGIONAL-DRESS').includes('DE-FIG-03'));
  for(const n of ['07','08','09','10'])assert.ok(pictures('DE-SORBIAN-DRESS').includes('DE-FIG-'+n));
  assert.ok(!pictures('DE-SORBIAN-DRESS').includes('DE-FIG-05'));
  assert.ok(pictures('DE-LUSATIA').includes('DE-FIG-05'));
});

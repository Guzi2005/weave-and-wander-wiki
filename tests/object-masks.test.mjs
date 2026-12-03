import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('实物图的透明遮罩覆盖原图尺寸，近景织物和馆藏照片保持原底色',async()=>{
  const base=new URL('../public/library/',import.meta.url);
  const css=await readFile(new URL('object-masks.css',base),'utf8');
  const plates=JSON.parse(await readFile(new URL('../lib/fourdculture-lithuania-figures.json',import.meta.url)));
  for(const plate of plates){
    const match=css.includes('img[src$="'+plate.path+'"]');
    if(plate.number===7){assert.equal(match,false);continue;}
    assert.ok(match,plate.title);
    const mask=await readFile(new URL('object-masks/lt-'+String(plate.number).padStart(2,'0')+'.png',base));
    assert.equal(mask.readUInt32BE(16),plate.width);
    assert.equal(mask.readUInt32BE(20),plate.height);
    const transparency=mask.indexOf(Buffer.from('tRNS'));
    assert.ok(transparency>0,plate.title);
    const length=mask.readUInt32BE(transparency-4);
    assert.ok(mask.subarray(transparency+4,transparency+4+length).includes(0),plate.title);
  }
  assert.ok(!css.includes('zm-e-1819.jpg'));
});

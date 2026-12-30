import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {graphPreviews} from '../lib/graph-previews.mjs';
import {attachPreview} from '../public/library/relation-art.js';

test('graph packs deduplicate public covers, preserve transparency and refresh on content changes',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'wiki-preview-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const write=r=>sharp({create:{width:400,height:200,channels:4,background:{r,g:0,b:0,alpha:.5}}})
    .png().toFile(path.join(dir,'cover.png'));
  await write(120);
  const row={media:[{path:'/unused.png'},{role:'source',path:'/cover.png'}]};
  const packs=await graphPreviews(dir,[row,row,{media:[{role:'source',path:'https://ekgt.lt/example.jpg'}]},{blackSilk:true,media:[{path:'/skip.jpg'}]}]);
  assert.deepEqual(packs.index,{'/cover.png':[0,0]});
  const images=JSON.parse(await readFile(path.join(dir,packs.packs[0]),'utf8'));
  assert.equal(images.length,1);
  const {width,height,format,hasAlpha}=await sharp(Buffer.from(images[0],'base64')).metadata();
  assert.deepEqual([width,height,format,hasAlpha],[144,72,'webp',true]);
  const node={cover:'/cover.png'};
  attachPreview(node,packs);
  assert.deepEqual(node,{cover:'/cover.png',preview:[packs.packs[0],0]});
  await write(250);
  assert.notEqual((await graphPreviews(dir,[row])).packs[0],packs.packs[0]);
});

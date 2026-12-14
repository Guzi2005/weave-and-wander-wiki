import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {bundlePublicPages} from '../lib/bundle-public.mjs';

test('正式站打包保留首页纹样的页内 SVG 滤镜地址',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'ww-tints-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const write=(name,content='')=>writeFile(path.join(dir,name),content);
  await mkdir(path.join(dir,'library'));
  for(const file of ['app','research','atlas','library/site-navigation','library/app-controller','library/global-search','library/home-wander'])await write(file+'.js');
  await write('library/article-reading.css');
  await write('index.html','<link rel="stylesheet" href="/library/site-navigation.css">');
  await write('library/site-navigation.css',await readFile(new URL('../public/library/site-navigation.css',import.meta.url)));
  await bundlePublicPages(dir,'library');
  const css=await readFile(path.join(dir,'wiki.bundle.css'),'utf8');
  for(let i=0;i<10;i++)assert.ok(css.includes('url(#hw-tint-'+i+')'));
});

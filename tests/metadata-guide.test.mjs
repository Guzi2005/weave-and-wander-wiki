import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CATEGORIES,STATUSES} from '../lib/store.mjs';
import {researchReferenceIds} from '../public/library/research-wall.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {researchEntryHref} from '../public/library/research-routes.js';
import {techniques} from '../public/library/technique-catalog.js';

const root = new URL('../public/library/',import.meta.url);
const read = path => readFile(new URL(path,root),'utf8');
const handbook = await read('metadata/handbook.html');
const sections = new Map([...handbook.matchAll(/<details id="([^"]+)" data-ai-section="([^"]+)"[^>]*>\s*<summary>[^<]+<\/summary>([\s\S]*?)<\/details>/g)]
  .map(([,id,key,html]) => [id,{key,html,fields:[...html.matchAll(/<code>([^<>]+)<\/code>/g)].map(match => match[1])}]));
const json = async path => JSON.parse(await read(path));

test('规范每行只著录一个字段，每表明确指出站内参照条目',()=>{
  assert.equal(sections.size,handbook.match(/<details /g).length);
  assert.equal(new Set([...sections.values()].map(s=>s.key)).size,sections.size);
  for(const {fields,html} of sections.values()){
    assert.match(html,/<caption>[^<]+<a href="\/#\//);
    assert.equal(fields.length,html.match(/<th scope="row">/g).length);
    assert.equal(new Set(fields).size,fields.length);
  }
  for(const option of [...CATEGORIES,...STATUSES]) assert.ok(handbook.includes(option),option);
  assert.doesNotMatch(handbook,/WW-DEMO|example\.invalid|\/metadata\/examples|雾汀/);
});

test('研究资料目录五类入口与规范引用同一真实条目',async()=>{
  const books=await json('research/book-bibliography.json');
  assert.ok(books[researchReferenceIds.books].toc.length);
  const resources=withResearchPresets([]);
  for(const [kind,id] of Object.entries(researchReferenceIds)){
    let href;
    if(kind==='books') href='#/asset/'+id;
    else if(kind==='techniques') href=techniques.find(row=>row.id===id).href;
    else href=researchEntryHref(resources.find(row=>row.kind===kind && row.id===id));
    assert.ok(sections.get(kind).html.includes('href="/'+href+'"'),kind);
  }
});

test('公开导出、书目及名录字段可由字段表检索',async()=>{
  const fields = ids => ids.flatMap(id=>sections.get(id).fields);
  const has=(list,key)=>list.some(path=>path===key||path.startsWith(key+'.')||path.startsWith(key+'[]'));
  const all=fields([...sections.keys()]);
  const build=await read('../../build-public.mjs');
  const projection=build.split('const publicRecords = sourceRecords.map(r => ({')[1].split('const publicQuestions')[0];
  for(const [,k] of projection.matchAll(/\br\.(\w+)/g)) assert.ok(has(all,k),k);
  for(const [,k] of projection.matchAll(/r\.source\?\.(\w+)/g)) assert.ok(has(all,'source.'+k),k);
  for(const [,k] of projection.matchAll(/\bm\.(\w+)/g)) assert.ok(has(all,'media[].'+k),k);
  for(const [file,select,ids] of [
    ['research/book-bibliography.json',Object.values,['books','edition']],
    ['world-m49.json',data=>data.countries,['world']],
    ['ich/catalog.json',data=>data.entries,['heritage']],
    ['ich/china-catalog.json',data=>data.entries,['national']],
    ['research/ethnic-a.json',data=>data,['ethnic']],
    ['research/provinces.json',data=>data,['province']],
    ['../assets/models/lhasa-recipe.json',data=>[data],['outfit']]
  ]){
    const keys=new Set(select(await json(file)).flatMap(Object.keys));
    for(const key of keys) assert.ok(has(fields(ids),key),file+' / '+key);
  }
});

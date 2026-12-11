import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleResearch,liveBootstrap} from '../cloud/research.mjs';
import {withResearchPresets} from '../public/library/research-presets.js';
import {researchFields,assertNames} from '../lib/research-fields.mjs';

test('所有内置研究资料可原样通过编辑校验',()=>{
  for(const item of withResearchPresets()){
    researchFields(item,[]);
    assertNames(item.names);
  }
});

test('正式站研究资料权限、上传、保存、冲突和重新加载',async()=>{
  const sql=new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('../cloud/research.sql',import.meta.url),'utf8'));
  const objects=new Map();
  let grants=['content'];
  const env={ACCOUNTS:{prepare(query){
    if(query.includes('sessions'))return {bind:()=>({first:()=>({id:'admin',role:'admin',grants:JSON.stringify(grants)})})};
    const statement=sql.prepare(query);
    return {all:()=>({results:statement.all()}),bind:(...args)=>({
      first:()=>statement.get(...args),run:()=>({meta:statement.run(...args)})
    })};
  }},RESEARCH_MEDIA:{put:(key,value)=>objects.set(key,value),head:key=>objects.has(key),get:key=>({body:objects.get(key)})}};
  const base=withResearchPresets();
  const send=(path,method='GET',body,origin='https://wiki.test',auth=true)=>handleResearch(new Request('https://wiki.test'+path,{method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:auth?'ww_session='+'a'.repeat(64):''},body:JSON.stringify(body)}),env,()=>({researchBase:base,records:[]}));
  const api='/api/research';
  assert.equal((await send(api,'POST',{},undefined,false)).status,401);
  grants=[];assert.equal((await send('/api/media','POST',{})).status,403);
  grants=['content'];assert.equal((await send(api,'POST',{},'https://evil.test')).status,403);
  assert.equal((await send('/api/media','POST',{mime:'image/png',data_base64:'YWJj'})).status,422);
  const data_base64='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
  const {path}=await (await send('/api/media','POST',{mime:'image/png',data_base64})).json();
  assert.equal(Buffer.from(await (await send(path)).arrayBuffer()).toString('base64'),data_base64);
  for(const kind of ['institutions','exhibitions']){
    const {resource}=await (await send(api,'POST',{kind,title:'初稿',cover:path})).json();
    const edit=()=>send(api+'/'+resource.id,'PUT',{...resource,title:'修订'});
    assert.equal((await edit()).status,200);
    assert.equal((await edit()).status,409);
    const list=await (await send(api)).json();
    assert.equal(list.resources.find(r=>r.id===resource.id).title,'修订');
    const boot=await (await liveBootstrap(Response.json({data:{researchResources:base}}),env.ACCOUNTS)).json();
    assert.equal(boot.data.researchResources.find(r=>r.id===resource.id).revision,2);
  }
  const preset=base.find(r=>r.id==='black-silk');
  const updated=await (await send(api+'/'+preset.id,'PUT',{...preset,title:'改名',gallery:[]})).json();
  assert.deepEqual(updated.resource.gallery,preset.gallery);
  sql.close();
});

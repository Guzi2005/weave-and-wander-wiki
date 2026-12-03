import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildServer } from '../server.mjs';
import { createStore } from '../lib/store.mjs';
import { createAssetPreview } from '../public/library/asset-preview.js';
import libraryData from './fixtures/library-data.mjs';

test('管理员整理网页及原文，核对引文后才写入相关条目', async t => {
  const dir = mkdtempSync(path.join(tmpdir(),'ww-ai-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const seedFile = path.join(dir,'seed.json');
  writeFileSync(seedFile,JSON.stringify({records:[],questions:[]}));
  const store = createStore({seedFile,dataFile:path.join(dir,'records.json')});
  store.load();
  const old = store.create({title:'夹衣'});
  let role = 'reader', calls = 0;
  const aiOptions = {
    env:{WIKI_AI_URL:'https://model.example/chat/completions',WIKI_AI_MODEL:'test'},
    readPage:async url=>{assert.equal(url,'https://museum.example/1');return '袖口饰绣花。';},
    fetchModel:async (_url,options)=>{
      calls++;
      assert.match(options.body,/袖口饰绣花/);
      const facts = [{target:0,source:0,text:'袖口有绣花。',quote:'袖口饰绣花'},
        {target:1,source:1,text:'以棉布做底。',quote:'棉布为底'},
        {target:1,source:1,text:'错误资料',quote:'从未出现'}];
      return Response.json({choices:[{message:{content:JSON.stringify({facts})}}]});
    }
  };
  const server = buildServer(store,{auth:{current:()=>({role})},aiOptions});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const post = (action,body)=>fetch('http://127.0.0.1:'+server.address().port+'/api/admin/ai/'+action,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  const input = {targets:[{id:old.id},{title:'袖口纹样'}],sources:[{url:'https://museum.example/1'},{label:'图录',text:'棉布为底。'}]};
  assert.equal((await post('drafts',input)).status,403);
  assert.equal((await post('confirm',{})).status,403);
  assert.equal(calls,0);
  role='admin';
  const response = await post('drafts',input);
  assert.equal(response.status,200);
  const {drafts} = await response.json();
  assert.equal(store.count(),1);
  assert.deepEqual(store.get(old.id).record.observations,[]);
  assert.equal(drafts[1].facts.length,1);
  drafts[0].facts[0].text = '袖口可见刺绣。';
  assert.equal((await post('confirm',{drafts})).status,200);
  assert.equal((await post('confirm',{drafts})).status,200);
  assert.equal(store.count(),2);
  const updated = store.get(old.id).record;
  assert.deepEqual(updated.related_ids,[drafts[1].id]);
  assert.deepEqual(updated.citations,drafts[0].facts);
  assert.equal(updated.revision,2);
  const preview = createAssetPreview({...libraryData,records:[updated,store.get(drafts[1].id).record]});
  const page = preview.render('asset:'+old.id);
  assert.match(page,/袖口可见刺绣。/);
  assert.match(page,/袖口饰绣花/);
  assert.ok(page.includes('#/asset/'+drafts[1].id));
  assert.match(preview.render('asset:'+drafts[1].id),/棉布为底/);
});

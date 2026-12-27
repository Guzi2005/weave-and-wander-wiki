import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {buildServer} from '../server.mjs';
import {accounts} from '../lib/accounts.mjs';
import {reconcile,signature} from '../public/experience/shelf-sync.js';

const row=(id,name=id)=>({id,kind:'drawing',name,createdAt:'2026-12-27',updatedAt:'2026-12-27',payload:{name}});
test('抽屉同步逐件合并新增、修改、删除，同时间的不同修改仍需确认',async()=>{
  const a=row('a'),b=row('b'),c=row('c');
  const base=new Map(await Promise.all([a,b,c].map(async r=>[r.id,await signature(r)])));
  const merged=await reconcile([row('a','本机'),b],[a,row('b','云端'),c,row('d')],base,assert.fail,'电脑');
  assert.deepEqual(merged.map(e=>e.name),['本机','云端','d']);
  for(const [choice,names] of [['local',['本机']],['remote',['云端']],['both',['云端','本机（副本）']]]){
    const result=await reconcile([row('a','本机')],[row('a','云端')],base,()=>choice,'手机');
    assert.deepEqual(result.map(e=>e.name),names);
    assert.equal(new Set(result.map(e=>e.id)).size,names.length);
  }
  assert.equal(await reconcile([],[row('a','修改')],base,()=>null),null);
  assert.deepEqual(await reconcile([],[row('a','修改')],base,()=> 'local'),[]);
});
test('抽屉私有接口校验身份、容量与修订号，旧版本不可覆盖，跨块保留完整 Unicode',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'ww-shelf-')),file=path.join(dir,'accounts.sqlite');
  const server=buildServer({},{accountFile:file});
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const url='http://127.0.0.1:'+server.address().port+'/api/auth/';
    const post=(cookie,data,route='shelf')=>fetch(url+route,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(data)});
    async function register(n){
      const issuer=accounts(file);
      let invite;
      try{invite=issuer.issueInvite().code;}finally{issuer.close();}
      const r=await post('',{username:'测试'+n,email:'test'+n+'@example.org',password:'竹',invite},'register');
      return {uid:(await r.json()).user.id,cookie:r.headers.get('set-cookie').split(';')[0]};
    }
    const a=await register(1),b=await register(2);
    const get=cookie=>fetch(url+'shelf',{headers:{cookie}});
    assert.equal((await get('')).status,401);
    const record=row('a');record.payload.text='织🧵'.repeat(60000);
    const input={uid:a.uid,revision:'',device:'电脑',entries:[record]};
    assert.equal((await post(b.cookie,input)).status,403);
    assert.equal((await post(a.cookie,{...input,entries:[record,record]})).status,422);
    const first=await post(a.cookie,input);
    assert.equal(first.status,200);
    const {revision}=await first.json();
    assert.equal((await post(a.cookie,input)).status,409);
    assert.deepEqual((await (await get(a.cookie)).json()).entries,[record]);
    assert.deepEqual((await (await get(b.cookie)).json()).entries,[]);
    assert.equal((await post(a.cookie,{...input,revision,entries:[]})).status,200);
    assert.deepEqual((await (await get(a.cookie)).json()).entries,[]);
  }finally{
    await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true});
  }
});

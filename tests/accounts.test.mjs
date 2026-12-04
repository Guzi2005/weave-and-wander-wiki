import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildServer } from '../server.mjs';
import { accounts } from '../lib/accounts.mjs';

test('注册、授权、重新登录与注销通过同一个写入权限检查', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'wiki-auth-'));
  const file = path.join(dir, 'accounts.sqlite');
  const server = buildServer({}, {accountFile:file});
  try {
    await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
    const base = 'http://127.0.0.1:'+server.address().port;
    const post = (route, body, cookie='') => fetch(base+route,{
      method:'POST',headers:{'Content-Type':'application/json',cookie},body:JSON.stringify(body)
    });
    const login = {username:'小竹',degree:'学士',university:'示例大学',email:'Reader@example.org',password:'竹',role:'admin'};
    assert.equal((await post('/api/records',{})).status,401);
    const admin = accounts(file);
    const issue = () => admin.issueInvite().code;
    assert.equal((await fetch(base+'/api/admin')).status,401);
    assert.equal((await post('/api/auth/register',login)).status,403);
    login.invite = issue();
    const registration = await post('/api/auth/register',login);
    const {user} = await registration.json();
    assert.equal(user.username,'小竹');
    assert.equal(user.role,'reader');
    const readerCookie = registration.headers.get('set-cookie').split(';')[0];
    assert.equal((await post('/api/media',{},readerCookie)).status,403);
    assert.equal((await fetch(base+'/api/admin',{headers:{cookie:readerCookie}})).status,403);
    const profile={username:'  艾玛 ',city:'上海',avatar:''};
    assert.equal((await post('/api/auth/profile',profile)).status,401);
    assert.equal((await post('/api/auth/profile',{...profile,avatar:'data:image/svg+xml,invalid'},readerCookie)).status,422);
    const updated=await (await post('/api/auth/profile',{...profile,id:'someone-else'},readerCookie)).json();
    assert.equal(updated.user.username,'艾玛');
    assert.equal(updated.user.id,user.id);
    assert.equal(updated.user.degree,'学士');
    assert.equal(updated.user.university,'示例大学');
    assert.equal((await (await fetch(base+'/api/auth/session',{headers:{cookie:readerCookie}})).json()).user.city,'上海');
    assert.equal((await fetch(base+'/api/admin/reviews',{headers:{cookie:readerCookie}})).status,403);
    const review='/api/admin/reviews/'+'b'.repeat(64);
    assert.equal((await post(review,{},readerCookie)).status,403);
    assert.equal((await fetch(base+review)).status,401);
    assert.equal((await post('/api/admin/invites',{},readerCookie)).status,403);
    assert.equal((await post('/api/auth/register',{...login,email:'other@example.org'})).status,403);
    login.invite = issue();
    assert.equal((await post('/api/auth/register',login)).status,409);
    const other = await post('/api/auth/register',{...login,email:'other@example.org'});
    assert.equal(other.status,200);
    const otherId = (await other.json()).user.id;
    assert.equal((await post('/api/auth/login',{...login,password:'another incorrect password'})).status,401);
    try { assert.equal(admin.promote(user.id),1); } finally { admin.close(); }
    const signedIn = await post('/api/auth/login',login);
    assert.equal((await signedIn.json()).user.role,'admin');
    const cookie = signedIn.headers.get('set-cookie').split(';')[0];
    assert.equal((await post('/api/media',{},cookie)).status,422);
    assert.deepEqual(await (await fetch(base+review,{headers:{cookie}})).json(),{accepted:false});
    assert.deepEqual(await (await post(review,{},cookie)).json(),{accepted:true});
    assert.deepEqual(await (await fetch(base+review,{headers:{cookie}})).json(),{accepted:true});
    assert.deepEqual(await (await fetch(base+'/api/admin/reviews',{headers:{cookie}})).json(),{accepted:['b'.repeat(64)]});
    const issued = await post('/api/admin/invites',{},cookie);
    assert.equal(issued.status,201);
    const {code} = await issued.json();
    const overview = await (await fetch(base+'/api/admin',{headers:{cookie}})).json();
    assert.equal(overview.users.length,2);
    assert.equal(overview.self,user.id);
    assert.ok(!JSON.stringify(overview).includes(code));
    assert.equal((await post('/api/admin/revoke',{id:overview.invites[0].id},cookie)).status,200);
    assert.equal((await post('/api/auth/register',{...login,email:'third@example.org',invite:code})).status,403);
    assert.equal((await post('/api/admin/role',{id:user.id,role:'reader'},cookie)).status,422);
    assert.equal((await post('/api/admin/role',{id:otherId,role:'admin'},cookie)).status,200);
    const otherCookie = other.headers.get('set-cookie').split(';')[0];
    assert.equal((await fetch(base+'/api/admin',{headers:{cookie:otherCookie}})).status,401);
    assert.equal((await post('/api/auth/logout',{},cookie)).status,200);
    assert.equal((await post('/api/media',{},cookie)).status,401);
  } finally {
    await new Promise(resolve => server.close(resolve));
    await rm(dir,{recursive:true,force:true});
  }
});

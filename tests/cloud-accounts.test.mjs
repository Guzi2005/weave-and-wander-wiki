import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { handleAccounts } from '../cloud/accounts.mjs';

test('云端账号从邀请注册到授权、撤销、限流及退出', async t => {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(readFileSync(new URL('../cloud/accounts.sql', import.meta.url),'utf8'));
  const db = {
    prepare(sql) {
      const query = sqlite.prepare(sql);
      const statement = args => ({
        bind:(...params) => statement(params),
        first:() => query.get(...args),
        all:() => ({results:query.all(...args)}),
        run:() => ({meta:query.run(...args)}),
        execute:() => query.columns().length ? {results:query.all(...args)} : {meta:query.run(...args)},
      });
      return statement([]);
    },
    batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = statements.map(s => s.execute());
        sqlite.exec('COMMIT');
        return results;
      } catch (err) { sqlite.exec('ROLLBACK'); throw err; }
    },
  };
  const base = 'https://wiki.example';
  const contributions={};
  const call = (path,body,cookie='',origin=base,method=(body?'POST':'GET')) => handleAccounts(new Request(base+path,{
    method,headers:{'Content-Type':'application/json',origin,cookie},body:body ? JSON.stringify(body) : undefined
  }),db,contributions);
  const credentials = {username:'小竹',degree:'学士',university:'示例大学',email:'Admin@example.org',password:'测试账号',invite:'test-only'};
  const hash = createHash('sha256').update(credentials.invite).digest('hex');
  sqlite.prepare('INSERT INTO invites(id,hash,expires) VALUES(?,?,?)').run('bootstrap',hash,Date.now()+60000);
  assert.equal((await call('/api/admin')).status,401);
  assert.equal((await call('/api/auth/register',credentials,'','https://other.example')).status,403);
  assert.equal((await call('/api/auth/register',{...credentials,password:'x'.repeat(5000)})).status,413);
  assert.equal((await call('/api/auth/register',{...credentials,username:'   '})).status,422);
  const [a,b] = await Promise.all([call('/api/auth/register',credentials),call('/api/auth/register',{...credentials,email:'someone@example.org'})]);
  assert.deepEqual([a.status,b.status].sort(),[200,403]);
  const created = a.ok ? a : b;
  const user = (await created.json()).user;
  assert.equal(user.role,'reader');
  assert.match(created.headers.get('Set-Cookie'),/HttpOnly; Secure; SameSite=Strict/);
  const authCookie = res => res.headers.get('Set-Cookie').split(';')[0];
  assert.equal((await call('/api/admin',null,authCookie(created))).status,403);
  sqlite.prepare("UPDATE users SET role='admin' WHERE id=?").run(user.id);
  assert.equal((await call('/api/admin',null,authCookie(created))).status,401);
  const login = await call('/api/auth/login',{email:user.email,password:credentials.password});
  assert.equal(login.status,200);
  const cookie = authCookie(login);
  const change={id:'book:intro',revision:0,changes:[[1,'原文','修订']]};
  const write=(body,auth)=>call('/api/admin/section-edits',body,auth,base,'PUT');
  assert.equal((await write(change,'')).status,401);
  assert.equal((await write(change,cookie)).status,200);
  assert.equal((await write(change,cookie)).status,409);
  const [published]=await (await call('/api/section-edits')).json();
  assert.deepEqual(JSON.parse(published.changes),change.changes);
  assert.equal(published.revision,1);
  assert.equal((await write({...change,revision:1,scanPercent:80},cookie)).status,422);
  assert.equal((await write({...change,revision:1,scanPercent:37.5},cookie)).status,200);
  const collage={id:'site-collage:fourdculture',revision:0,changes:[[0,'layout','{}']]};
  assert.equal((await write(collage,cookie)).status,200);
  assert.deepEqual((await (await call('/api/section-edits?id='+collage.id)).json()).map(row=>row.id),[collage.id]);
  assert.deepEqual((await (await call('/api/section-edits')).json()).map(row=>row.id),[change.id]);
  const [resized]=await (await call('/api/section-edits')).json();
  assert.deepEqual(JSON.parse(resized.changes),{changes:change.changes,scanPercent:37.5});

  const jpeg=readFileSync(new URL('../public/assets/mosuo-video-130s.jpg',import.meta.url));
  const profile={username:'Emma',city:'巴黎',avatar:'data:image/jpeg;base64,'+jpeg.toString('base64')};
  assert.equal((await call('/api/auth/profile',profile)).status,401);
  assert.equal((await call('/api/auth/profile',{...profile,avatar:'invalid'},cookie)).status,422);
  assert.equal((await call('/api/auth/profile',profile,cookie)).status,200);
  const saved=(await (await call('/api/auth/session',null,cookie)).json()).user;
  assert.equal(saved.degree,'学士');
  assert.equal(saved.university,'示例大学');
  assert.equal(saved.city,'巴黎');
  assert.equal(saved.avatar,profile.avatar);
  const secondAvatar='data:image/jpeg;base64,'+Buffer.from([255,216,255,224,255,217]).toString('base64');
  const second=await call('/api/auth/profile',{initialAvatar:true,avatar:secondAvatar},cookie);
  assert.equal((await second.json()).user.avatar,profile.avatar);
  const cleared=await call('/api/auth/profile',{degree:''},cookie);
  const changed=(await cleared.json()).user;
  assert.equal(changed.username,'Emma');
  assert.equal(changed.city,'巴黎');
  assert.equal(changed.avatar,profile.avatar);
  assert.equal(changed.degree,'');
  assert.equal(changed.university,'示例大学');
  const review='/api/admin/reviews/'+'a'.repeat(64);
  assert.equal((await call(review,{},cookie)).status,200);
  assert.deepEqual(await (await call('/api/admin/reviews',null,cookie)).json(),{accepted:['a'.repeat(64)]});
  const entries={created:[{title:'新书',href:'#/record/WW-L-1'}],revised:[]};
  contributions[user.email]=entries;
  assert.equal((await call('/api/auth/contributions')).status,401);
  assert.deepEqual(await (await call('/api/auth/contributions',null,cookie)).json(),{created:[],revised:[]});
  contributions[user.id]=entries;
  assert.deepEqual(await (await call('/api/auth/contributions',null,cookie)).json(),entries);
  const invitation = await call('/api/admin/invites',{},cookie);
  assert.equal(invitation.status,201);
  const {code} = await invitation.json();
  const taken = await call('/api/auth/register',{...credentials,email:user.email,invite:code});
  assert.equal(taken.status,409);
  const registered = await call('/api/auth/register',{...credentials,email:'new@example.org',invite:code});
  assert.equal(registered.status,200);
  const newId = (await registered.json()).user.id;
  const applicantCookie=authCookie(registered);
  assert.equal((await call('/api/admin-applications',{reason:'校订图书'},applicantCookie)).status,200);
  assert.equal((await call('/api/admin-applications',{},applicantCookie)).status,200);
  assert.equal((await (await call('/api/auth/session',null,applicantCookie)).json()).user.pendingAdminApplication,true);
  const list=await (await call('/api/admin/access',null,cookie)).json();
  assert.equal(list.applications.length,1);
  const assign=(input,session)=>call('/api/admin/access',input,session,base,'PATCH');
  assert.equal((await assign({userId:user.id,permissions:[]},cookie)).status,422);
  assert.equal((await assign({userId:newId,applicationId:list.applications[0].id,permissions:['reviews']},cookie)).status,200);
  const reviewer=authCookie(await call('/api/auth/login',{email:'new@example.org',password:credentials.password}));
  const delegated=(await (await call('/api/auth/session',null,reviewer)).json()).user;
  assert.deepEqual(delegated.permissions,['reviews']);
  assert.equal(delegated.pendingAdminApplication,false);
  assert.equal((await call(review,{},reviewer)).status,200);
  assert.equal((await call('/api/admin/invites',{},reviewer)).status,403);
  assert.equal((await assign({userId:newId,permissions:['users']},reviewer)).status,403);
  assert.equal((await (await call('/api/admin/access',null,cookie)).json()).applications.length,0);
  assert.equal((await assign({userId:newId,permissions:['invites']},cookie)).status,200);
  const inviter=authCookie(await call('/api/auth/login',{email:'new@example.org',password:credentials.password}));
  assert.equal((await call('/api/admin/invites',{},inviter)).status,201);
  assert.equal((await call(review,{},inviter)).status,403);
  assert.equal((await assign({userId:newId,permissions:[]},cookie)).status,200);
  assert.equal((await call('/api/admin/role',{id:newId,role:'admin'},cookie)).status,200);
  assert.equal((await call('/api/admin',null,authCookie(registered))).status,401);
  assert.equal((await call('/api/admin/role',{id:user.id,role:'reader'},cookie)).status,422);
  const fresh = await call('/api/admin/invites',{},cookie);
  const overview = await (await call('/api/admin',undefined,cookie)).json();
  assert.equal(overview.users.length,2);
  assert.ok(overview.users.every(row=>!('avatar' in row)));
  assert.ok(!JSON.stringify(overview).includes((await fresh.json()).code));
  assert.equal((await call('/api/admin/revoke',{id:overview.invites[0].id},cookie)).status,200);
  assert.equal((await call('/api/auth/logout',{},cookie)).status,200);
  assert.equal((await call('/api/admin',undefined,cookie)).status,401);
  let last;
  for (let i=0;i<16;i++) last = await call('/api/auth/login',{email:'random@example.org',password:'x'});
  assert.equal(last.status,429);
});

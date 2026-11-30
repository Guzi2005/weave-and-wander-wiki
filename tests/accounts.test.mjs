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
    const login = {email:'Reader@example.org',password:'a temporary test password',role:'admin'};
    assert.equal((await post('/api/records',{})).status,401);
    const registration = await post('/api/auth/register',login);
    const {user} = await registration.json();
    assert.equal(user.role,'reader');
    const readerCookie = registration.headers.get('set-cookie').split(';')[0];
    assert.equal((await post('/api/media',{},readerCookie)).status,403);
    assert.equal((await post('/api/auth/register',login)).status,409);
    assert.equal((await post('/api/auth/login',{...login,password:'another incorrect password'})).status,401);
    const admin = accounts(file);
    try { assert.equal(admin.promote(user.id),1); } finally { admin.close(); }
    const signedIn = await post('/api/auth/login',login);
    assert.equal((await signedIn.json()).user.role,'admin');
    const cookie = signedIn.headers.get('set-cookie').split(';')[0];
    assert.equal((await post('/api/media',{},cookie)).status,422);
    assert.equal((await post('/api/auth/logout',{},cookie)).status,200);
    assert.equal((await post('/api/media',{},cookie)).status,401);
  } finally {
    await new Promise(resolve => server.close(resolve));
    await rm(dir,{recursive:true,force:true});
  }
});

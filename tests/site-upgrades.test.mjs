import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {buildServer} from '../server.mjs';
import {createStore} from '../lib/store.mjs';
import {accounts} from '../lib/accounts.mjs';
import {buildRobotsTxt, buildSitemapXml, renderEntryHtml} from '../lib/seo-entry.mjs';
import {pickWanderItems} from '../public/library/global-search.js';

test('SEO 词条分享页生成规范 OG 标签、CSP 安全跳转及 sitemap/robots', () => {
  const html = renderEntryHtml({
    origin: 'https://ww-wiki.fluorescentmice.fun',
    title: '摩梭人女装',
    description: '四川泸沽湖 · 服装',
    image: '/assets/ww-logo.jpg',
    canonicalPath: '/entry/WW-MOS-001',
    hashTarget: '#/asset/WW-MOS-001',
  });
  assert.match(html, /<meta property="og:title" content="摩梭人女装 · W&amp;W Wiki">/);
  assert.match(html, /<meta name="ww-entry-target" content="#\/asset\/WW-MOS-001">/);
  assert.match(html, /<script defer src="\/library\/entry-redirect\.js"><\/script>/);
  assert.doesNotMatch(html, /<script[^>]*>[^<]+<\/script>/);

  const robots = buildRobotsTxt('https://ww-wiki.fluorescentmice.fun');
  assert.match(robots, /Sitemap: https:\/\/ww-wiki\.fluorescentmice\.fun\/sitemap\.xml/);
  const sitemap = buildSitemapXml('https://ww-wiki.fluorescentmice.fun', ['WW-MOS-001'], ['black-silk']);
  assert.match(sitemap, /\/entry\/WW-MOS-001/);
  assert.match(sitemap, /\/research-entry\/black-silk/);
});

test('漫游模式按范围抽样并避开已浏览条目', () => {
  const pool = [
    {href: '#/a', wanderBucket: 'costume', rich: true},
    {href: '#/b', wanderBucket: 'costume', rich: true},
    {href: '#/c', wanderBucket: 'motifs', rich: true},
    {href: '#/d', wanderBucket: 'research', rich: true},
  ];
  const costume = pickWanderItems(pool, {bucket: 'costume', count: 2});
  assert.equal(costume.length, 2);
  assert.ok(costume.every(x => x.wanderBucket === 'costume'));

  const fresh = pickWanderItems(pool, {bucket: 'all', count: 1, exclude: new Set(['#/a', '#/b', '#/c'])});
  assert.equal(fresh[0].href, '#/d');
});

test('本地服务提供 SEO 分享页、小节修订历史回滚与自助修改密码', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'ww-upgrades-'));
  const accountFile = path.join(tmp, 'accounts.sqlite');
  const auth = accounts(accountFile);
  const store = createStore({dataFile: path.join(tmp, 'records.json'), seedFile: path.resolve('seed/records.json')});
  store.load();
  const server = buildServer(store, {accountFile, auth, mediaDir: tmp});
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;

  try {
    // 1. SEO endpoints
    const robotsRes = await fetch(base + '/robots.txt');
    assert.equal(robotsRes.status, 200);
    assert.match(await robotsRes.text(), /Sitemap:/);

    const siteRes = await fetch(base + '/research-entry/black-silk');
    assert.equal(siteRes.status, 200);
    const siteHtml = await siteRes.text();
    assert.match(siteHtml, /京の黒染屋/);
    assert.match(siteHtml, /#\/research\/websites\/entries\/black-silk/);

    const missingRes = await fetch(base + '/entry/DOES-NOT-EXIST-999');
    assert.equal(missingRes.status, 404);

    // 2. Register + promote admin + test section history & rollback + password change
    const {code} = auth.issueInvite();
    const reg = await fetch(base + '/api/auth/register', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Origin: base},
      body: JSON.stringify({email: 'editor@example.com', password: 'oldpassword123', username: '编辑者', invite: code}),
    });
    assert.equal(reg.status, 200);
    const regBody = await reg.json();
    let cookie = reg.headers.get('set-cookie').split(';')[0];
    auth.promote(regBody.user.id);

    // Save rev 1 and rev 2
    const put1 = await fetch(base + '/api/admin/section-edits', {
      method: 'PUT',
      headers: {'Content-Type': 'application/json', Origin: base, Cookie: cookie},
      body: JSON.stringify({id: 'demo:sec', revision: 0, changes: [[0, '旧文', '第一版']]}),
    });
    assert.equal(put1.status, 200);
    const put2 = await fetch(base + '/api/admin/section-edits', {
      method: 'PUT',
      headers: {'Content-Type': 'application/json', Origin: base, Cookie: cookie},
      body: JSON.stringify({id: 'demo:sec', revision: 1, changes: [[0, '旧文', '第二版']]}),
    });
    assert.equal(put2.status, 200);

    const histRes = await fetch(base + '/api/admin/section-edits/history?id=demo:sec', {headers: {Cookie: cookie}});
    assert.equal(histRes.status, 200);
    const hist = await histRes.json();
    assert.equal(hist.history.length, 2);
    assert.equal(hist.history[0].revision, 2);

    const rbRes = await fetch(base + '/api/admin/section-edits/rollback', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Origin: base, Cookie: cookie},
      body: JSON.stringify({id: 'demo:sec', revision: 2, targetRevision: 1}),
    });
    assert.equal(rbRes.status, 200);
    const rb = await rbRes.json();
    assert.equal(rb.revision, 3);
    assert.match(rb.changes, /第一版/);

    // 3. Password change rotates session & invalidates old cookie
    const badPw = await fetch(base + '/api/auth/password', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Origin: base, Cookie: cookie},
      body: JSON.stringify({currentPassword: 'wrongpassword', newPassword: 'newpassword456'}),
    });
    assert.equal(badPw.status, 401);

    const okPw = await fetch(base + '/api/auth/password', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Origin: base, Cookie: cookie},
      body: JSON.stringify({currentPassword: 'oldpassword123', newPassword: 'newpassword456'}),
    });
    assert.equal(okPw.status, 200);
    const newCookie = okPw.headers.get('set-cookie').split(';')[0];
    assert.notEqual(newCookie, cookie);

    // Old cookie is invalidated
    const oldSession = await (await fetch(base + '/api/auth/session', {headers: {Cookie: cookie}})).json();
    assert.equal(oldSession.user, null);
    // New cookie works
    const newSession = await (await fetch(base + '/api/auth/session', {headers: {Cookie: newCookie}})).json();
    assert.equal(newSession.user.email, 'editor@example.com');
  } finally {
    await new Promise(r => server.close(r));
    await fs.rm(tmp, {recursive: true, force: true});
  }
});

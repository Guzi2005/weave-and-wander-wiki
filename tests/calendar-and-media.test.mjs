import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {buildServer} from '../server.mjs';
import {createStore} from '../lib/store.mjs';
import {accounts} from '../lib/accounts.mjs';
import {resolveFestivalDates, resolveNthWeekday, resolveEasterSunday, formatRuleSummary} from '../public/library/calendar-rules.js';
import {CALENDAR_ENTRIES, findCalendarEntry} from '../public/library/calendar-data.js';
import {festivalArtSvg, monthBannerHtml, MONTHS_INFO} from '../public/library/calendar-art.js';
import {classifyImage} from '../public/library/image-taxonomy.js';
import {serializeMediaCsv, parseMediaCsv} from '../public/library/admin-media-table.js';

test('世界日历规则引擎准确解析 2026 年中国传统节日、跨多日节庆、24 节气与星期序数规则', async () => {
  const spring = resolveFestivalDates(findCalendarEntry('festival-spring'), 2026);
  assert.equal(spring.start, '2026-02-17');
  assert.equal(spring.end, '2026-02-23');
  assert.equal(spring.durationDays, 7);

  const chuxi = resolveFestivalDates(findCalendarEntry('festival-chuxi'), 2026);
  assert.equal(chuxi.start, '2026-02-16');

  const xiaonian = resolveFestivalDates(findCalendarEntry('festival-xiaonian'), 2026);
  assert.equal(xiaonian.start, '2026-02-10');
  assert.equal(xiaonian.end, '2026-02-11');
  assert.equal(xiaonian.durationDays, 2);

  assert.equal(resolveFestivalDates(findCalendarEntry('festival-lantern'), 2026).start, '2026-03-03');
  assert.equal(resolveFestivalDates(findCalendarEntry('festival-qingming'), 2026).start, '2026-04-05');
  assert.equal(resolveFestivalDates(findCalendarEntry('festival-hanshi'), 2026).start, '2026-04-04');
  assert.equal(resolveFestivalDates(findCalendarEntry('festival-dragonboat'), 2026).start, '2026-06-19');
  assert.equal(resolveFestivalDates(findCalendarEntry('festival-qixi'), 2026).start, '2026-08-19');
  assert.equal(resolveFestivalDates(findCalendarEntry('festival-midautumn'), 2026).start, '2026-09-25');
  assert.equal(resolveFestivalDates(findCalendarEntry('festival-chongyang'), 2026).start, '2026-10-18');
  assert.equal(resolveFestivalDates(findCalendarEntry('festival-dongzhi'), 2026).start, '2026-12-22');

  // 24 solar terms key anchor verification
  assert.equal(resolveFestivalDates(findCalendarEntry('solar-lichun'), 2026).start, '2026-02-04');
  assert.equal(resolveFestivalDates(findCalendarEntry('solar-chunfen'), 2026).start, '2026-03-20');
  assert.equal(resolveFestivalDates(findCalendarEntry('solar-xiazhi'), 2026).start, '2026-06-21');
  assert.equal(resolveFestivalDates(findCalendarEntry('solar-qiufen'), 2026).start, '2026-09-23');

  // Nth weekday & Easter-offset & yearly-table global archive festival rules
  assert.equal(resolveNthWeekday(2026, 5, 0, 2), '2026-05-10');
  assert.match(formatRuleSummary({type: 'nth-weekday', month: 5, weekday: 0, nth: 2}), /5 月第 2 个星期日/);
  assert.equal(resolveEasterSunday(2026), '2026-04-05');
  assert.equal(resolveFestivalDates(findCalendarEntry('festival-binche-carnival'), 2026).start, '2026-02-15');
  assert.equal(resolveFestivalDates(findCalendarEntry('festival-corpus-christi'), 2026).start, '2026-06-04');
  assert.equal(resolveFestivalDates(findCalendarEntry('festival-rotterdam-carnival'), 2026).start, '2026-07-25');
  assert.equal(resolveFestivalDates(findCalendarEntry('festival-deepavali'), 2026).start, '2026-11-08');
  assert.equal(resolveFestivalDates(findCalendarEntry('festival-pasto-carnival'), 2026).durationDays, 6);

  // The original edition retains its dates and black-line flat-filled SVG art.
  const solarCount = CALENDAR_ENTRIES.filter(e => (e.tags || [e.category]).includes('二十四节气')).length;
  assert.equal(solarCount, 24);
  const worldCount = CALENDAR_ENTRIES.filter(e => e.category === '世界节庆').length;
  assert.ok(worldCount >= 18);
  const originals = CALENDAR_ENTRIES.filter(entry => !entry.edition);
  assert.equal(originals.length, 57);
  for (const entry of originals) {
    assert.ok(resolveFestivalDates(entry, 2026), entry.id);
    const svg = festivalArtSvg(entry.artKey);
    assert.match(svg, /^<svg /);
    assert.match(svg, /stroke="#1d2226"/);
    assert.doesNotMatch(svg, /NaN|undefined|linearGradient|radialGradient/);
  }
  for (const info of MONTHS_INFO) {
    const banner = monthBannerHtml(info.month, 2026);
    assert.match(banner, /2026/);
    assert.doesNotMatch(banner, /NaN|undefined/);
    const assetPath = path.resolve('public', info.img.replace(/^\//, ''));
    const stat = await fs.stat(assetPath);
    assert.ok(stat.size > 500, `missing banner asset: ${info.img}`);
  }
});

test('图像细化分类区分纹样/图纸/彩色照片/单色照片，并支持飞书兼容 CSV 往返', () => {
  assert.deepEqual(
    classifyImage({record: {collection_id: 'pattern_book_hqs_2021', category: '纹样'}, path: '/assets/patterns/pattern-001-01.jpg'}).imageKind,
    'pattern'
  );
  assert.deepEqual(
    classifyImage({record: {title: '女装结构裁剪图'}, entry: {role: 'source'}, path: '/assets/cut.png'}).imageKind,
    'drawing'
  );
  const colorPhoto = classifyImage({record: {collection_id: 'mosuo_photo_001', title: '摩梭人服饰套装'}, path: '/assets/source.png'});
  assert.equal(colorPhoto.imageKind, 'photo');
  assert.equal(colorPhoto.photoTone, 'color');

  const monoPhoto = classifyImage({record: {title: '1930年代民族志黑白老照片'}, path: '/assets/old.jpg'});
  assert.equal(monoPhoto.imageKind, 'photo');
  assert.equal(monoPhoto.photoTone, 'monochrome');

  // Admin override takes precedence
  const overridden = classifyImage({
    record: {collection_id: 'mosuo_photo_001'},
    path: '/assets/source.png',
    annotation: {imageKind: 'photo', photoTone: 'monochrome', festivalIds: ['festival-spring'], note: '节庆留影'},
  });
  assert.equal(overridden.photoTone, 'monochrome');
  assert.deepEqual(overridden.festivalIds, ['festival-spring']);

  // CSV serialize & parse round-trip
  const csv = serializeMediaCsv([
    {cover: '/assets/source.png', title: '摩梭人服饰, 实拍', imageKind: 'photo', photoTone: 'color', festivalIds: ['festival-spring', 'festival-midautumn'], source: 'records', recordId: 'WW-MOS-001', note: '色彩清晰'},
  ]);
  const parsed = parseMediaCsv(csv);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].path, '/assets/source.png');
  assert.equal(parsed[0].title, '摩梭人服饰, 实拍');
  assert.equal(parsed[0].imageKind, 'photo');
  assert.equal(parsed[0].photoTone, 'color');
  assert.deepEqual(parsed[0].festivalIds, ['festival-spring', 'festival-midautumn']);
  assert.equal(parsed[0].note, '色彩清晰');
});

test('后台图像标注接口持久化类型、色彩与关联节日并拒绝未授权写入', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'ww-media-ann-'));
  const accountFile = path.join(tmp, 'accounts.sqlite');
  const auth = accounts(accountFile);
  const store = createStore({dataFile: path.join(tmp, 'records.json'), seedFile: path.resolve('seed/records.json')});
  store.load();
  const server = buildServer(store, {accountFile, auth, mediaDir: path.join(tmp, 'media')});
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;

  try {
    const unauth = await fetch(base + '/api/admin/media-annotations', {
      method: 'PUT',
      headers: {'Content-Type': 'application/json', Origin: base},
      body: JSON.stringify({path: '/assets/source.png', imageKind: 'photo', photoTone: 'color'}),
    });
    assert.equal(unauth.status, 401);

    const {code} = auth.issueInvite();
    const reg = await fetch(base + '/api/auth/register', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Origin: base},
      body: JSON.stringify({email: 'curator@example.com', password: 'password1234', username: '图库管理员', invite: code}),
    });
    const regBody = await reg.json();
    const cookie = reg.headers.get('set-cookie').split(';')[0];
    auth.promote(regBody.user.id);

    const put = await fetch(base + '/api/admin/media-annotations', {
      method: 'PUT',
      headers: {'Content-Type': 'application/json', Origin: base, Cookie: cookie},
      body: JSON.stringify({
        items: [
          {path: '/assets/source.png', imageKind: 'photo', photoTone: 'color', title: '摩梭节日实拍', festivalIds: ['festival-spring'], note: '已核对'},
          {path: '/assets/patterns/pattern-001-01.jpg', imageKind: 'pattern', photoTone: '', title: '八达晕纹', festivalIds: [], note: ''},
        ],
      }),
    });
    assert.equal(put.status, 200);
    const putBody = await put.json();
    assert.equal(putBody.saved, 2);

    const readRes = await fetch(base + '/api/media-annotations');
    assert.equal(readRes.status, 200);
    const {annotations} = await readRes.json();
    assert.equal(annotations['/assets/source.png'].imageKind, 'photo');
    assert.equal(annotations['/assets/source.png'].photoTone, 'color');
    assert.deepEqual(annotations['/assets/source.png'].festivalIds, ['festival-spring']);
    assert.equal(annotations['/assets/patterns/pattern-001-01.jpg'].imageKind, 'pattern');
  } finally {
    await new Promise(r => server.close(r));
    await fs.rm(tmp, {recursive: true, force: true});
  }
});

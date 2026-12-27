import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nationalHref,officialHref,normalizeNational,nationalText} from '../public/library/ich/national.js';
import {routeCode} from '../public/library/archive-identity.js';
import {digitalCards} from '../public/library/paint-charts/digital.js';
import {findPaintCharts} from '../public/library/paint-charts/browser.js';

const read=name=>readFileSync(new URL('../public/library/ich/'+name,import.meta.url),'utf8');
const japan=JSON.parse(read('japan.json')),belarus=JSON.parse(read('belarus.json'));
const unesco=JSON.parse(read('catalog.json')).entries;

test('国家名录每条记录具备独立编号、官方详情和可核对的跨名录关联',()=>{
  const ids=new Set();
  for(const [key,rows,prefix,country] of [['japan',japan,'JP','country_112'],['belarus',belarus,'BY','country_23']]){
    for(const r of rows){
      const code=routeCode(nationalHref(key,r.id));
      assert.equal(code,'WW-ICH-'+prefix+'-'+r.id);
      assert.ok(!ids.has(code)&&r.code&&r.name);
      ids.add(code);
      if(r.source){
        assert.ok(['www.city.yurihonjo.lg.jp','www.miyazaki-archive.jp'].includes(new URL(officialHref(r)).hostname));
        assert.ok(japan.some(t=>t.id===r.related&&t.group==='312'));
        assert.ok(!r.registry);
      }else assert.equal(new URL(officialHref(r)).hostname,key==='japan'?'kunishitei.bunka.go.jp':'heritage.gov.by');
      if(r.world)assert.ok(unesco.find(u=>u.id===r.world)?.countryIds.includes(country));
      const seen=new Set([r.id]);
      for(let p=r.parent;p;){
        assert.ok(!seen.has(p));
        seen.add(p);
        const parent=rows.find(t=>t.id===p);
        assert.ok(parent&&!parent.other);
        p=parent.parent;
      }
      if(r.date)assert.match(r.date,/^\d{4}(-\d{2}(-\d{2})?)?$/);
    }
  }
});

test('日本指定、登录、记录保存及选定保存技术保留各自名录路径',()=>{
  for(const [group,n] of Object.entries({302:342,303:101,322:9,323:7,312:663,313:132,304:83}))
    assert.equal(japan.filter(r=>r.group===group).length,n);
  const r=japan.find(r=>r.id==='322-00001048');
  assert.equal(r.registry,'302');
  assert.equal(officialHref(r),'https://kunishitei.bunka.go.jp/heritage/detail/322/00001048');
  assert.equal(normalizeNational('染織'), '染织');
  assert.equal(japan.filter(r=>r.textile).length,66);
  assert.ok(!japan.find(r=>r.id==='322-00001083').textile);
  assert.equal(japan.find(r=>r.id==='302-00000822').textile,true);
});

test('白俄罗斯区分总项、地方分项及其他登记，专题页保留异号',()=>{
  assert.equal(belarus.filter(r=>!r.parent&&!r.other).length,121);
  assert.equal(belarus.filter(r=>r.parent).length,24);
  assert.equal(belarus.filter(r=>r.other).length,50);
  assert.equal(belarus.filter(r=>r.textile).length,17);
  const belt=belarus.find(r=>r.code==='63БЛ000105');
  assert.equal(belt.inventory.find(t=>t.page==='2087').code,'63Б0000105');
  assert.match(nationalText('belarus',belt),/腰带编织/);
});

test('数字色卡与现有叙词表及目标色一一对应，可按 HEX 精确查找',()=>{
  const css=read('thesaurus.css').toUpperCase();
  const [sdg,local]=digitalCards;
  assert.equal(sdg.colors.length,17);
  assert.equal(local.colors.length,7);
  for(const c of sdg.colors)assert.ok(css.includes('[DATA-SWATCH="'+c.code+'"]{--TERM-COLOR:'+c.hex));
  for(const c of local.colors)assert.ok(css.includes('--THESAURUS-ACCENT:'+c.hex));
  for(const card of digitalCards)for(const c of card.colors){
    assert.deepEqual(findPaintCharts(c.hex)[0].hits,[c]);
    assert.deepEqual(findPaintCharts(c.hex.slice(1).toLowerCase())[0].hits,[c]);
  }
});

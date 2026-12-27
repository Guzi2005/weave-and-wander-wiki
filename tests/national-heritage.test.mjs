import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routeMapping} from '../public/library/authority.js';
import {isSelectedTechnique,nationalHref,officialHref,normalizeNational,nationalText} from '../public/library/ich/national.js';
import {routeCode} from '../public/library/archive-identity.js';
import {digitalCards,digitalPage} from '../public/library/paint-charts/digital.js';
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
      assert.ok(!ids.has(code)&&(r.code||r.page)&&r.name);
      ids.add(code);
      if(r.page){
        const url=new URL(officialHref(r));
        assert.equal(url.hostname,'www.bunka.go.jp');
        assert.equal(url.hash,'#page='+(r.page+(r.date?1:0)));
        if(!r.code)assert.match(r.id,/^304-ACA-\d{8}-\d{2}-\d{2}$/);
      }else if(r.source){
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
  for(const [group,n] of Object.entries({302:342,303:101,322:9,323:7,312:663,313:132,304:94}))
    assert.equal(japan.filter(r=>r.group===group).length,n);
  const r=japan.find(r=>r.id==='322-00001048');
  assert.equal(r.registry,'302');
  assert.equal(officialHref(r),'https://kunishitei.bunka.go.jp/heritage/detail/322/00001048');
  assert.equal(normalizeNational('染織'), '染织');
  assert.equal(japan.filter(r=>r.textile).length,71);
  assert.equal(japan.filter(isSelectedTechnique).length,89);
  assert.equal(japan.filter(r=>r.supplement).length,5);
  assert.equal(new Set(japan.filter(r=>r.group==='304').map(r=>r.name)).size,94);
  for(const name of ['手縫藁床製作','手織中継表製作','屋根瓦製作（琉球瓦）','屋根瓦葺（琉球瓦葺）','箏製作','三味線棹・胴製作','三味線製作修理','組紐（クテ打）製作','表装裂紋意匠設計'])
    assert.ok(japan.some(r=>r.name===name&&isSelectedTechnique(r)&&r.source));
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

test('数字色卡仅保留 17 色可持续发展目标色卡，与 CSS 一致且可按 HEX 精确查找',()=>{
  const css=read('thesaurus.css').toUpperCase();
  assert.equal(digitalCards.length,1);
  const [sdg]=digitalCards;
  assert.equal(sdg.id,'unesco');
  assert.equal(sdg.colors.length,17);
  assert.doesNotMatch(digitalPage(sdg,[]),/ style=/);
  assert.match(digitalPage(sdg,[sdg.colors[6]]),/data-swatch="7"/);
  for(const c of sdg.colors)assert.ok(css.includes('[DATA-SWATCH="'+c.code+'"]{--TERM-COLOR:'+c.hex));
  for(const c of sdg.colors){
    assert.deepEqual(findPaintCharts(c.hex)[0].hits,[c]);
    assert.deepEqual(findPaintCharts(c.hex.slice(1).toLowerCase())[0].hits,[c]);
  }
});

test('两国纺织与服饰逐条关联双规范，沿用世界项目证据，区分对象角色',()=>{
  for(const [key,rows] of [['japan',japan],['belarus',belarus]]){
    for(const r of rows.filter(r=>r.textile)){
      const entry=routeMapping(nationalHref(key,r.id));
      assert.ok(entry?.name.includes(r.name),r.id);
      assert.deepEqual(new Set(entry.refs.map(ref=>ref.system)),new Set(['AAT','Wikidata']));
      for(const ref of entry.refs){
        assert.equal(ref.relation,'related');
        assert.ok(ref.role&&entry.subjectEvidence[ref.url],r.id);
      }
      if(r.world){
        const world=routeMapping('#/research/techniques/element/'+r.world);
        assert.deepEqual(entry.refs,world.refs);
        assert.deepEqual(entry.subjectEvidence,world.subjectEvidence);
      }
    }
  }
  const roles=(key,id)=>Object.fromEntries(routeMapping(nationalHref(key,id)).refs.map(r=>[r.value,r.role]));
  assert.equal(roles('japan','304-00000061').Q47481343,'工具');
  assert.equal(roles('japan','304-00000077').Q11920007,undefined);
  const belt=roles('belarus','63BL000105');
  assert.equal(belt.Q192296,'技艺');
  assert.equal(belt.Q134560,'成品');
  assert.equal(belt.Q45057822,'纹样');
});

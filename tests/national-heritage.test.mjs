import {nationalImageSources} from '../lib/ich-image-sources.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routeMapping} from '../public/library/authority.js';
import {nationalRegion,isSelectedTechnique,nationalHref,officialHref,normalizeNational,nationalText} from '../public/library/ich/national.js';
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

test('仅保留衣饰、穿戴与相关制作，保留名录性质及专题库异号',()=>{
  assert.equal(japan.length,61);
  assert.equal(belarus.length,8);
  assert.ok([...japan,...belarus].every(r=>r.textile&&!r.other));
  assert.equal(normalizeNational('染織'), '染织');
  assert.equal(japan.filter(isSelectedTechnique).length,14);
  assert.equal(japan.filter(r=>r.supplement).length,1);
  for(const [key,rows,excluded] of [
    ['japan',japan,['304-47','304-00000121','304-ACA-94352401-03-12','302-1']],
    ['belarus',belarus,['43AK000096','23AK000153','63BK000130']]
  ])for(const id of excluded){
    assert.ok(!rows.some(r=>r.id===id));
    assert.ok(!routeMapping(nationalHref(key,id)));
  }
  const belt=belarus.find(r=>r.code==='63БЛ000105');
  assert.equal(belt.inventory.find(t=>t.page==='2087').code,'63Б0000105');
  assert.match(nationalText('belarus',belt),/腰带编织/);
});

test('地区代码、地名检索及坐标均有依据，名录不限定地域时保留国家层级',()=>{
  for(const [key,rows,file] of [['japan',japan,'japan-boundaries'],['belarus',belarus,'belarus-directory']]){
    const names=new Map(JSON.parse(read('../'+file+'.json')).map(r=>[r.code||r.id,r.name]));
    for(const r of rows){
      assert.ok(Array.isArray(r.regions));
      if(key==='belarus'||r.area)assert.ok(r.regions.length);
      for(const g of r.regions){
        assert.equal(names.get(g.code),g.name);
        assert.ok(nationalText(key,r).includes(g.name));
        for(const p of g.sites){
          assert.ok(nationalText(key,r).includes(p.label));
          if(p.code)assert.equal(names.get(p.code),p.label);
          if(p.geo)assert.ok(Number.isInteger(p.geo)&&Math.abs(p.lat)<90&&Math.abs(p.lon)<180);
          else assert.ok(!p.lat&&!p.lon);
        }
      }
    }
  }
  assert.deepEqual(japan.find(r=>r.id==='303-62').regions.map(r=>r.code),['26','17','13']);
  assert.deepEqual(japan.filter(r=>!r.regions.length).map(r=>r.id),['313-213']);
  assert.equal(nationalRegion('belarus','BY-BR'),'#/region/world-112/adm1/by-br');
  assert.equal(nationalRegion('japan','02'),'#/region/world-392-02');
});

test('数字色卡保留 17 色可持续发展目标色卡，与 CSS 一致且可按 HEX 精确查找',()=>{
  const css=read('thesaurus.css').toUpperCase();
  const sdg=digitalCards.find(card=>card.id==="unesco");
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

test('地方记录逐段有据，研习、师承、工房与历史流传分别标示',()=>{
  const local=japan.filter(r=>r.locality);
  assert.equal(local.length,18);
  for(const r of local){
    const {role,notes,refs}=r.locality;
    assert.equal(notes.length,refs.length);
    assert.ok(nationalText('japan',r).includes(role));
    assert.ok(refs.every(ref=>ref.author&&ref.part&&new URL(ref.url).protocol==='https:'));
  }
  const find=id=>local.find(r=>r.id===id);
  assert.deepEqual(find('304-00000113').regions.map(r=>r.code),['21']);
  assert.equal(find('304-00000113').locality.role,'研习记录');
  assert.deepEqual(find('304-00000115').regions.map(r=>r.code),['13']);
  assert.deepEqual(find('303-65').regions.map(r=>r.code),['13','11']);
  assert.equal(find('313-219').regions[0].sites[0].label,'台东区');
});

test('两国非遗图版按出处区分外链、署名实物例证与世界名录图集',()=>{
  for(const r of belarus){
    assert.ok(r.plates.length);
    for(const u of r.plates){
      assert.equal(new URL(u).origin,'https://heritage.gov.by');
      assert.ok(decodeURI(u).includes('/exhibits/'+r.code));
    }
  }
  for(const r of [...japan,...belarus]){
    if(r.world)assert.ok(JSON.parse(read('../../assets/ich-photos/galleries/'+r.world+'.json')).photos.length);
    if(japan.includes(r))assert.ok(r.bunkaPhotos||r.illustration||r.world||r.examples?.length,r.id);
    if(r.illustration)assert.ok(r.illustration.label&&new URL(r.illustration.url).protocol==='https:');
    if(r.bunkaPhotos)assert.equal(new URL(officialHref(r)).hostname,'kunishitei.bunka.go.jp');
    for(const p of r.examples||[]){
      assert.ok(p.credit&&p.caption&&new URL(p.url).hostname==='colbase.nich.go.jp');
      assert.equal(readFileSync(new URL('../public'+p.src,import.meta.url)).readUInt16BE(0),0xffd8);
    }
  }
});

test('封面画廊仅引用列明出处的图片路径，排除无图占位符',()=>{
  const paths=new Set();
  for(const r of [...japan,...belarus]){
    if(r.gallery)assert.ok(r.gallery.site&&new URL(r.gallery.url).protocol==='https:'&&r.gallery.images.length);
    const sources=r.plates||r.gallery?.images.map(p=>p.src)||[];
    assert.equal(new Set(sources).size,sources.length,r.id);
    for(const src of sources){
      const path=nationalImageSources.find(prefix=>new URL(src).href.startsWith(prefix));
      assert.ok(path,src);
      assert.doesNotMatch(src,/no[_-]?image/i);
      paths.add(path);
    }
  }
  assert.equal(paths.size,nationalImageSources.length);
});

test('国家档案图集与地方例证按图标明性质',()=>{
  const roles=id=>japan.find(r=>r.id===id).gallery.images.map(p=>p.role);
  assert.deepEqual(roles('302-00000943'),['工序','工序','成品']);
  assert.deepEqual(roles('312-404'),['工序','成品']);
  assert.deepEqual(roles('304-00000061'),['成品例证','成品例证']);
  assert.equal(roles('312-309')[0],'相关工具');
  assert.ok(roles('312-593').every(role=>role.startsWith('地区对照')));
  assert.equal(new Set(belarus.flatMap(r=>r.plates)).size,37);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withResearchPresets} from '../public/library/research-presets.js';
import {buildRelations} from '../public/library/relations.js';
import {entryLocationMapHTML} from '../public/library/entry-location-map.js';
import {exhibitionCaption} from '../public/library/research-wall.js';

const resources = withResearchPresets();
const shows = resources.filter(r=>r.kind==='exhibitions' && r.id.startsWith('minghuaji-'));
const parents = ['palace-museum','minghuaji'].map(id=>resources.find(r=>r.id===id));

test('展览暗幕标题在机构与展名间只加一道分隔符',()=>{
  assert.equal(exhibitionCaption(shows[0]),'故宫博物院 | 千秋佳人');
  assert.equal(exhibitionCaption(resources.find(r=>r.id==='moroccan-caftan-2026')),'中国丝绸博物馆 | 天方织绣：摩洛哥传统服饰展');
  assert.equal(exhibitionCaption({title:'测试展览'}),'测试展览');
});

test('故宫博物院分别载入院徽和带透明通道的太和殿天际线',()=>{
  const [museum]=parents;
  assert.ok(museum.buildingSticker && !museum.brandHeading);
  assert.notEqual(museum.cover,museum.backdropLogo);
  const image=readFileSync(new URL('../public'+museum.cover,import.meta.url));
  assert.equal(image.toString('ascii',12,16),'VP8X');
  assert.ok(image[20]&0x10);
  assert.equal(readFileSync(new URL('../public'+museum.backdropLogo,import.meta.url)).toString('ascii',1,4),'PNG');
});

test('故宫名画记仅保留三项服饰相关专题及各自的展址与横幅',()=>{
  const ids = [8,3,1];
  assert.deepEqual(shows.map(r=>r.url),ids.map(id=>'https://minghuaji.dpm.org.cn/specialTopic/view/'+id));
  assert.deepEqual(shows.map(r=>r.title),['千秋佳人','众生百态','新春佳宴']);
  assert.deepEqual([...parents,...shows].map(r=>r.summaryOrigin),['original-edited','original-edited','original','original-edited','original']);
  assert.equal(shows[0].summary.split('\n\n').length,3);
  assert.deepEqual(shows[0].sections.map(s=>s.origin),['original','original']);
  assert.ok(parents.every(r=>!r.sections?.length));
  assert.equal(new Set(shows.map(r=>r.cover)).size,ids.length);
  assert.equal(new Set(shows.map(r=>r.coverSource)).size,ids.length);
  for(const r of shows){
    assert.ok(r.online && r.posterCover && r.curated && r.summary);
    assert.equal(r.sources[0].url,r.url);
    assert.equal(readFileSync(new URL('../public'+r.cover,import.meta.url)).toString('ascii',8,12),'WEBP');
  }
});

test('站点仅在明示馆址时显示运营机构的位置，旧站点带有坐标也不绘图',()=>{
  const [museum,site]=parents;
  assert.equal(site.place,undefined);
  assert.equal(site.coordinates,undefined);
  assert.equal(entryLocationMapHTML({...museum,kind:'websites'}),'');
  for(const row of resources.filter(r=>r.kind==='websites'&&!r.showHostLocation))assert.equal(entryLocationMapHTML(row),'',row.title);
  for(const id of ['rem-collections','virtual-russian-museum','kizhi-library']){
    const row=resources.find(r=>r.id===id);
    assert.ok(row.showHostLocation&&row.address);
    assert.ok(entryLocationMapHTML(row).includes(row.coordinates.lat+','+row.coordinates.lng+'.webp'));
  }
});

test('俄罗斯博物馆与门户共用圣彼得堡馆址侧栏，虚拟游览直达第一展厅',()=>{
  const [museum,portal]=['state-russian-museum','virtual-russian-museum'].map(id=>resources.find(e=>e.id===id));
  for(const entry of [museum,portal]){
    assert.match(entry.sidebarMap,/圣彼得堡/);
    assert.ok(entryLocationMapHTML(entry).includes('59.93872,30.33231.webp'));
  }
  assert.equal(portal.virtualTour.url,'https://rusmuseumvrm.ru/data/vtours/zhen_nar_kost/index.php?lp=1_1&lang=ru');
  assert.ok(portal.sources.some(s=>s.url===portal.virtualTour.source));
});

test('实体条目按坐标加载本地街区图，点图可在开放街图中查看同一地点',()=>{
  for(const r of resources.filter(r=>r.coordinates&&r.kind!=='websites')){
    const {lat,lng}=r.coordinates;
    const html=entryLocationMapHTML(r);
    const path='/assets/research/locations/'+lat+','+lng+'.webp';
    assert.ok(html.includes('src="'+path+'"'),r.title);
    assert.ok(html.includes('#map=16/'+lat+'/'+lng),r.title);
    assert.match(html,/openstreetmap\.org\/copyright/);
    assert.equal(readFileSync(new URL('../public'+path,import.meta.url)).toString('ascii',8,12),'WEBP');
  }
  const other=entryLocationMapHTML({regionId:'world-392',coordinates:{lat:35,lng:135}});
  assert.match(other,/#map=16\/35\/135/);
  assert.doesNotMatch(other,/<img/);
});

test('机构、站点与各展览的条目和图谱均双向互通，关联不重复',()=>{
  const graph=buildRelations({data:{records:[],collections:[]},state:{}},[],{
    provinces:[],ethnicities:[],provinceMap:new Map(),ethnicMap:new Map()
  });
  const key=id=>'#/research/item/'+id;
  for(const r of [...parents,...shows]){
    const targets=parents.includes(r)?[...parents.filter(p=>p!==r),...shows]:parents;
    assert.deepEqual(r.relatedResources,targets.map(other=>other.id));
    for(const target of targets){
      assert.equal(graph.get(key(r.id)).edges.filter(e=>e.href===key(target.id)).length,1);
    }
  }
  const html=entryLocationMapHTML(parents[0]);
  assert.match(html,/data-entry-map-region="156"/);
  assert.match(html,/href="#\/region\/110000"/);
  for(const r of parents){
    assert.ok(readFileSync(new URL('../public'+(r.logo||r.cover),import.meta.url)).length);
  }
});

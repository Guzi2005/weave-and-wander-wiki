import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chinaIchMuseum,withResearchPresets} from '../public/library/research-presets.js';
import {buildRelations} from '../public/library/relations.js';
import {languageText} from '../public/library/web-reference.js';

test('机构的非英语外文名称有语种旗标，博物馆不以非建筑素材代馆舍',()=>{
  for(const entry of withResearchPresets().filter(row=>row.kind==='institutions')){
    for(const {lang,text} of entry.names||[]){
      if(!/^(en|zh)(-|$)/i.test(lang))assert.match(languageText(text,lang),/entry-language-flag/,entry.id+' '+lang);
    }
    if(entry.institutionType==='博物馆')assert.ok(!entry.nonArchitectural,entry.id);
  }
});
import {renderKnowledgeArticle} from '../public/library/knowledge-base.js';

const read = name => JSON.parse(readFileSync(new URL('../public/library/research/'+name, import.meta.url),'utf8'));
test('人文机构与站点均有本地标志和独立配图',()=>{
  const originals=JSON.parse(readFileSync(new URL('../public/assets/research/portraits/sources.json',import.meta.url),'utf8'));
  const used=new Set();
  for(const r of withResearchPresets().filter(r=>['institutions','websites'].includes(r.kind))){
    const mark=r.backdropLogo||r.logo;
    const pictures=new Set([mark,r.cover,...(r.siteImages||[]).map(i=>i.src)]);
    assert.ok(mark&&r.cover&&pictures.size>=2&&(r.kind==='websites'||!r.logoOnly),r.id);
    for(const src of pictures){
      assert.ok(readFileSync(new URL('../public'+src,import.meta.url)).length,src);
      if(src.startsWith('/assets/research/portraits/')){
        const file=src.split('/').pop();
        assert.match(originals[file],/^https:\/\//);
        used.add(file);
      }
    }
  }
  assert.deepEqual(used,new Set(Object.keys(originals)));
});
test('机构与站点的简介和正文均注明原文性质及可复核来源',()=>{
  const keys=new Set();
  for(const entry of withResearchPresets().filter(r=>['institutions','websites'].includes(r.kind))){
    assert.ok(entry.curated && entry.summary && entry.sources?.length,entry.id);
    assert.ok(entry.sources.every(s=>s.title && (s.bookId || /^https?:\/\//.test(s.url))),entry.id);
    for(const part of [{key:'summary',origin:entry.summaryOrigin},...entry.sections||[]]){
      const id=entry.id+':'+part.key;
      assert.ok(part.key && !keys.has(id),id);
      keys.add(id);
      assert.ok(['original','original-edited'].includes(part.origin),id);
    }
  }
});
const provinces = read('provinces.json');
const ethnicities = [...read('ethnic-a.json'),...read('ethnic-b.json')];
const knowledge = {provinces,ethnicities,provinceMap:new Map(provinces.map(p=>[p.id,p])),ethnicMap:new Map(ethnicities.map(e=>[e.id,e]))};

test('built-in museum is added once without replacing or mutating local research', () => {
  const local = Object.freeze({id:'WW-R-LOCAL',title:'用户资料'});
  const resources = Object.freeze([local]);
  const result = withResearchPresets(resources);
  assert.deepEqual(resources,[local]);
  assert.deepEqual(withResearchPresets(result),result);
  assert.equal(result.filter(r=>r.id===chinaIchMuseum.id).length,1);
  const custom = {...chinaIchMuseum,title:'本地自定义内容'};
  const merged = withResearchPresets([local,custom]);
  assert.equal(merged.find(r=>r.id===custom.id),custom);
  for(const id of ['cnarts','cnarts-library']){
    assert.equal(merged.filter(r=>r.id===id && r.kind==='institutions').length,1);
  }
});

test('museum and Beijing are connected in both directions and the province article', () => {
  const bootstrap = {data:{records:[],collections:[]},state:{}};
  const graph = buildRelations(bootstrap,[],knowledge);
  const museum = graph.get('#/research/item/china-ich-museum');
  const province = graph.get('#/atlas/region/110000');
  assert.ok(museum.edges.some(e=>e.href===province.href));
  assert.ok(province.edges.some(e=>e.href===museum.href));
  assert.ok(province.edges.some(e=>e.href==='#/region/110000'));
  assert.match(renderKnowledgeArticle('110000',knowledge), /href="#\/research\/institutions\/entries\/china-ich-museum"/);
  assert.equal(knowledge.provinceMap.get(chinaIchMuseum.regionId)?.name,'北京市');
});

test('立陶宛民间艺术家协会与站点互链，会徽和联合站标分开保存',async()=>{
  const {researchFields}=await import('../lib/research-fields.mjs');
  const {institutionCategories}=await import('../public/library/institution-categories.js');
  const entries=withResearchPresets();
  const org=entries.find(e=>e.id==='lt-lts'),site=entries.find(e=>e.id==='lietuvos-tautodaile');
  assert.equal(researchFields(org,[]).institutionType,'协会与学会');
  assert.equal(institutionCategories.find(c=>c.label===org.institutionType).slug,'associations');
  assert.notEqual(org.logo,site.logo);
  for(const src of [org.logo,...site.siteImages.map(i=>i.src)])assert.ok(readFileSync(new URL('../public'+src,import.meta.url)).length);
  const graph=buildRelations({data:{records:[],collections:[]},state:{}},[],knowledge);
  for(const [a,b] of [[org,site],[site,org]]){
    assert.ok(a.relatedResources.includes(b.id));
    assert.equal(graph.get('#/research/item/'+a.id).edges.filter(edge=>edge.href==='#/research/item/'+b.id).length,1);
  }
});

test('辅仁大学与中华服饰文化中心保持独立条目，机构隶属关系由中心反向生成',()=>{
  const rows=withResearchPresets().filter(r=>r.kind==='institutions');
  const school='fu-jen-catholic-university',center='fju-chinese-costume-culture-center';
  assert.equal(rows.find(r=>r.id===center).parentInstitutionId,school);
  assert.ok(rows.some(r=>r.id===school));
  const graph=buildRelations({data:{records:[],collections:[]},state:{}},[],knowledge);
  for(const [from,to,label] of [[center,school,'上级机构'],[school,center,'下属机构']]){
    assert.deepEqual(graph.get('#/research/item/'+from).edges.filter(e=>e.href==='#/research/item/'+to).map(e=>e.label),[label]);
  }
  for(const id of ['qapqal-sibo-pattern-committee','muc-ethnic-craft-group','hainan-ich-audit-office'])assert.ok(!rows.some(r=>r.id===id));
  assert.ok(readFileSync(new URL('../public'+chinaIchMuseum.logo,import.meta.url)).length);
});

test('波兰民族学会图书馆区分创办单位和历史合作，保留图集链接且不增设站点',()=>{
  const rows=withResearchPresets();
  const library='jan-czekanowski-library',university='university-of-wroclaw';
  for(const id of ['ptl',library,university])assert.equal(rows.filter(e=>e.id===id&&e.kind==='institutions').length,1);
  assert.deepEqual(rows.find(r=>r.id==='ptl').coordinates,{lat:51.10774,lng:16.97038,label:'PTL（GAMMA 楼）'});
  assert.ok(rows.find(r=>r.id==='ptl').relatedLinks.some(r=>r.href==='#/asset/WW-BIB-PL-APSL'));
  assert.ok(!rows.some(r=>r.kind==='websites'&&r.url?.includes('ptl.info.pl')));
  const lib=rows.find(r=>r.id===library);
  assert.equal(lib.institutionType,'专题图书馆');
  assert.ok(!lib.url&&!lib.parentInstitutionId);
  const graph=buildRelations({data:{records:[],collections:[]},state:{}},[],knowledge);
  for(const [from,to,label] of [[library,'ptl','创办学会'],['ptl',library,'所办图书馆'],[library,university,'原合作大学（1953–2024）'],[university,library,'原合作图书馆（1953–2024）']]){
    assert.deepEqual(graph.get('#/research/item/'+from).edges.filter(e=>e.href==='#/research/item/'+to).map(e=>e.label),[label]);
  }
});

test('维尔纽斯民族文化中心与官网双向关联，站点拼图资源齐全',async()=>{
  const {researchFields}=await import('../lib/research-fields.mjs');
  const entries=withResearchPresets();
  const org=entries.find(r=>r.id==='vilnius-ethnic-culture-centre'),site=entries.find(r=>r.id==='etno-lt');
  assert.equal(researchFields(org,[]).institutionType,'文化中心');
  assert.equal(site.kind,'websites');
  assert.deepEqual(site.relatedResources,[org.id]);
  assert.deepEqual(org.relatedResources,[site.id]);
  assert.equal(site.siteImages.length,2);
  for(const {src} of site.siteImages)assert.ok(readFileSync(new URL('../public'+src,import.meta.url)).length);
});

test('中博网场馆来源逐馆对应，仅著录稳定属性，保留新馆开放与建馆的区别',()=>{
  const rows=withResearchPresets();
  const site=rows.find(r=>r.id==='zhongbo');
  assert.equal(site.kind,'websites');
  assert.equal(site.relatedResources.length,5);
  for(const id of site.relatedResources){
    const r=rows.find(row=>row.id===id);
    assert.ok(r.sources.some(s=>s.url===site.url+'museum/'+r.museumProfile.uuid));
    assert.ok(!r.museumProfile.tags.includes('免费'));
  }
  assert.equal(rows.find(r=>r.id==='china-ich-museum').museumProfile.dateLabel,'新馆开放');
  assert.ok(!rows.some(r=>r.id==='yunnan-ethnic-research-institute'));
  const museum=rows.find(r=>r.id==='shanghai-textile-costume-museum');
  assert.equal(museum.parentInstitutionId,'donghua-university');
  assert.equal(rows.find(r=>r.id===museum.parentInstitutionId).institutionType,'大学');
  for(const src of [museum.logo,rows.find(r=>r.id==='guizhou-provincial-museum').logo,...site.siteImages.map(item=>item.src)])
    assert.ok(readFileSync(new URL('../public'+src,import.meta.url)).length);
});

test('立陶宛国家博物馆与官网双向关联，馆舍、馆标及首页截图分别可用',()=>{
  const entries=withResearchPresets();
  const museum=entries.find(r=>r.id==='national-museum-of-lithuania');
  const site=entries.find(r=>r.id==='lnm-lt');
  assert.equal(museum.institutionType,'博物馆');
  assert.equal(museum.regionId,'world-440');
  assert.equal(site.url,'https://lnm.lt/en/');
  const workshop=entries.find(r=>r.id==='lnm-textile-workshop');
  assert.equal(workshop.parentInstitutionId,museum.id);
  assert.equal(workshop.institutionType,'复原工作室');
  assert.ok(readFileSync(new URL('../public'+workshop.cover,import.meta.url)).length);
  assert.deepEqual(workshop.relatedResources,[site.id]);
  assert.deepEqual(site.relatedResources,[museum.id,workshop.id]);
  assert.deepEqual(museum.relatedResources,[site.id,'limis','limis-pinikai','limis-spinning']);
  assert.ok(entries.find(r=>r.id==='limis').relatedResources.includes(museum.id));
  const {lat,lng}=museum.coordinates;
  assert.ok(readFileSync(new URL('../public/assets/research/locations/'+lat+','+lng+'.webp',import.meta.url)).length);
  assert.equal(site.siteImages[0].src,museum.logo);
  const images=new Set([museum.cover,...site.siteImages.map(i=>i.src)]);
  assert.equal(images.size,3);
  for(const src of images)assert.ok(readFileSync(new URL('../public'+src,import.meta.url)).length);
});

test('盖蒂波斯展的官方展页、互动体验、馆舍和官网分开收录并互链',()=>{
  const all=withResearchPresets();
  const ids=['getty-villa','getty','persepolis','getty-persia'];
  const group=ids.map(id=>all.find(x=>x.id===id));
  assert.deepEqual(group.map(x=>x.kind),['institutions','websites','websites','exhibitions']);
  for(const x of group){
    assert.ok(ids.every(id=>id===x.id||x.relatedResources.includes(id)));
    assert.ok(readFileSync(new URL('../public'+x.cover,import.meta.url)).length>1000);
  }
  assert.equal(group[2].summary.split('\n\n').length,2);
  assert.equal(group[2].url,'https://persepolis.getty.edu/');
  assert.equal(group[3].url,'https://www.getty.edu/art/exhibitions/persia/index.html');
  assert.equal(group[3].host,group[0].title);
});

test('时尚史年表与 FIT 大学双向关联，项目保留艺术史系署名',()=>{
  const resources=withResearchPresets();
  const school=resources.find(x=>x.id==='fitnyc');
  const site=resources.find(x=>x.url==='https://fashionhistory.fitnyc.edu/');
  assert.equal(school.institutionType,'大学');
  assert.equal(site.host,school.title);
  assert.ok(site.relatedResources.includes(school.id)&&school.relatedResources.includes(site.id));
  assert.match(site.summary,/艺术史系/);
  for(const file of [school.logo,school.cover,site.logo,site.cover]){
    assert.ok(readFileSync(new URL('../public'+file,import.meta.url)).length>1000);
  }
});

test('Beskid Art Deco 工作室和波兰语站点分别入库并互链',()=>{
  const resources=withResearchPresets();
  const studio=resources.find(r=>r.id==='beskid-art-deco');
  const site=resources.find(r=>r.id==='beskid-art-deco-pl');
  assert.equal(studio.kind,'institutions');
  assert.equal(studio.institutionType,'复原工作室');
  assert.equal(site.kind,'websites');
  assert.equal(site.studioCategory,studio.institutionType);
  assert.ok(studio.relatedResources.includes(site.id)&&site.relatedResources.includes(studio.id));
  assert.match(studio.coordinates.label,/村庄/);
  for(const entry of [studio,site]){
    assert.equal(entry.regionId,'world-616');
    assert.ok(entry.sections.every(s=>entry.sources.some(c=>c.url===s.sourceUrl)));
  }
});

test('ToyByToy 与 Ellis Island Vintage 的原文分属各自网站，首页、历史页和分期目录可回查',()=>{
  const sites=withResearchPresets().filter(row=>row.kind==='websites');
  const toy=sites.find(r=>r.id==='toybytoy');
  assert.match(toy.summaryQuote,/игрушек/);
  assert.ok(toy.sources.some(s=>s.url.endsWith('/Polish_dolls_in_national_costumes')));
  const rows=sites.filter(r=>r.id==='ellis-island-vintage');
  assert.equal(rows.length,1);
  const [site]=rows;
  assert.match(site.summaryQuote,/Our mission/);
  assert.equal(site.summaryReference.url,'http://www.ellisislandvintage.com/');
  const section=site.sections.find(s=>s.key==='preservation');
  assert.match(section.quote,/Jan Letowski/);
  assert.equal(section.reference.url,'http://www.ellisislandvintage.com/about-us/');
  assert.ok(!site.sources.some(s=>s.url.includes('toybytoy')));
});

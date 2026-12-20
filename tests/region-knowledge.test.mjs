import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ETHNIC_TAGS} from '../public/tag-presets.js';
import {validateKnowledge,renderKnowledgeArticle,regionEthnicities,tagHref,readTagRoute,recommendEthnicities} from '../public/library/knowledge-base.js';
const base=new URL('../public/library/research/',import.meta.url);
const read=name=>JSON.parse(readFileSync(new URL(name,base),'utf8'));
const data={ethnicities:[...read('ethnic-a.json'),...read('ethnic-b.json')],provinces:read('provinces.json')};
const knowledge=validateKnowledge(data);

test('受控词表覆盖现有56民族名单，34地域与地图代码一致',()=>{
  assert.deepEqual(data.ethnicities.map(row=>row.name),ETHNIC_TAGS);
  const geo=JSON.parse(readFileSync(new URL('../public/library/china.geo.json',import.meta.url),'utf8'));
  assert.deepEqual(data.provinces.map(row=>row.id).sort(),geo.features.filter(f=>f.properties.name).map(f=>String(f.properties.adcode)).sort());
  for(const [i,row] of data.ethnicities.entries())assert.equal(row.id,`ethnic-${String(i+1).padStart(2,'0')}`);
});

test('各字段来源可解析，缺少来源或非法来源协议会阻止加载',()=>{
  const bad=structuredClone(data);bad.ethnicities[0].fieldSources.clothing=['missing'];
  assert.throws(()=>validateKnowledge(bad),/缺少有效来源/);
  const unsafe=structuredClone(data);unsafe.ethnicities[0].sources[0].url='javascript:alert(1)';
  assert.throws(()=>validateKnowledge(unsafe),/不支持的来源/);
});

test('省页与民族页从同一分布关系生成双向链接，无反向链接漂移',()=>{
  for(const ethnic of data.ethnicities){
    const ethnicHTML=renderKnowledgeArticle(ethnic.id,knowledge);
    assert.ok(ethnicHTML.includes(`class="region-cover-title"><h1>${ethnic.name}</h1>`));
    assert.match(ethnicHTML,/region-cover-legend[\s\S]*data-cover-country="china"[\s\S]*region-cover-switch/);
    for(const edge of ethnic.distribution){
      assert.ok(regionEthnicities(knowledge,edge.region).some(row=>row.id===ethnic.id));
      if(ethnic.id!=='ethnic-01')assert.ok(ethnicHTML.includes(`href="${tagHref(edge.region)}"`));
      assert.ok(renderKnowledgeArticle(edge.region,knowledge).includes(`href="${tagHref(ethnic.id)}"`));
    }
  }
});

test('页面来源统一置于尾部，正文进行HTML转义',()=>{
  for(const row of [...data.provinces,...data.ethnicities]){
    const html=renderKnowledgeArticle(row.id,knowledge);
    assert.ok(!html.includes('rm-citation'));assert.ok(html.includes('参考资料与注释'));
    for(const source of row.sources)assert.ok(html.includes(source.url.replaceAll('&','&amp;')));
  }
  const changed=structuredClone(data);changed.provinces[0].geography='<img src=x onerror=alert(1)>';
  const html=renderKnowledgeArticle('110000',validateKnowledge(changed));
  assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img src=x'));
});

test('民族层级独立于省级层级，直达链接与旧地域链接兼容',()=>{
  assert.equal(readTagRoute('#/ethnic/ethnic-15'),'ethnic-15');
  assert.equal(readTagRoute('#/region/420000'),'420000');
  assert.equal(readTagRoute('#/ethnic'),'ethnic-index');
  assert.equal(readTagRoute('#/bad'),'china');
  assert.equal(tagHref('ethnic-15'),'#/ethnic/ethnic-15');
  assert.equal(tagHref('420000'),'#/region/420000');
});

test('汉族广泛分布关系保留口径，高山族及纳西族边界说明不丢失',()=>{
  const han=knowledge.ethnicMap.get('ethnic-01');
  assert.equal(han.distribution.length,34);
  assert.ok(han.fieldSources.distribution.includes('han-regions'));
  const uy=knowledge.ethnicMap.get('ethnic-05');
  const counties=JSON.parse(readFileSync(new URL('../public/library/china-divisions/ethnic-counties.json',import.meta.url)));
  assert.deepEqual(uy.distribution.flatMap(edge=>edge.localities||[]),
    counties.features.map(({properties:p})=>({id:String(p.adcode),name:p.name})));
  assert.match(JSON.stringify(han),/广泛/);
  assert.match(JSON.stringify(knowledge.ethnicMap.get('ethnic-23')),/原住民/);
  assert.match(JSON.stringify(knowledge.ethnicMap.get('ethnic-27')),/摩梭/);
});


test('索引精简汉族与卡片说明，旧中国入口显示地域目录',()=>{
  const html=renderKnowledgeArticle('ethnic-index',knowledge);
  assert.ok(html.includes('rm-han-overview'));
  assert.ok(!html.includes('已整理地域'));
  assert.ok(!renderKnowledgeArticle('ethnic-01',knowledge).includes('rm-distribution-links'));
  assert.equal(tagHref('china'),'#/regions');
  assert.equal(readTagRoute('#/regions'),'china');
  assert.ok(renderKnowledgeArticle('china',knowledge).includes('<h1>中国地域索引</h1>'));
});

test('地域推荐优先明确分布关系，民族推荐使用共同地域且排除自身',()=>{
  const geo=JSON.parse(readFileSync(new URL('../public/library/china.geo.json',import.meta.url),'utf8'));
  const regions=geo.features.filter(f=>f.properties.name).map(feature=>({id:String(feature.properties.adcode),feature}));
  const taiwan=recommendEthnicities(knowledge,'710000',regions);
  assert.equal(taiwan[0].row.name,'高山族');
  const salar=recommendEthnicities(knowledge,'ethnic-35',regions);
  assert.ok(salar.length);
  assert.ok(salar.every(item=>item.row.id!=='ethnic-35'&&item.row.id!=='ethnic-01'));
  assert.ok(salar[0].reason.includes('关联地域'));
});

test('所有展示词条使用简洁陈述',()=>{
  for(const row of [...data.provinces,...data.ethnicities,{id:'china'},{id:'ethnic-index'}]){
    const html=renderKnowledgeArticle(row.id,knowledge);
    assert.doesNotMatch(html,/不是|不能|不应|不宜|不代表|不等于|不表示|不构成|不意味着|不等同|不必|不作为|并非/,row.id);
  }
});

test('蒙古族保留省区入口和分布来源，省名下不重复同一条概况',()=>{
  const html=renderKnowledgeArticle('ethnic-02',knowledge);
  const row=knowledge.ethnicMap.get('ethnic-02');
  assert.ok(!html.includes(row.distribution[0].note));
  for(const edge of row.distribution)assert.ok(html.includes(tagHref(edge.region)));
  assert.ok(html.includes('参考资料与注释'));
  assert.ok(html.includes(row.sources.find(s=>s.id===row.fieldSources.distribution[0]).url));
});

test('布里亚特蒙古族与凉山彝族复用地方支系入口和所属民族栏',()=>{
  for(const [parent,child,name] of [['ethnic-02','ethnic-buryat','布里亚特蒙古族'],['ethnic-07','ethnic-07-liangshan','凉山彝族']]){
    const main=renderKnowledgeArticle(parent,knowledge),branch=renderKnowledgeArticle(child,knowledge);
    assert.ok(main.includes('<h2>地方支系</h2><a href="#/ethnic/'+child+'">'+name+'</a>'));
    assert.ok(!main.includes('<h2>'+name+'</h2>'));
    assert.ok(branch.includes('<dt>所属民族</dt><dd><a href="#/ethnic/'+parent+'">'));
    assert.ok(!branch.includes('穿戴与影像'));
  }
});
test('花瑶作为瑶族支系关联隆回、溆浦非遗项目，独立于民族词表',()=>{
  const page=renderKnowledgeArticle('ethnic-huayao',knowledge);
  assert.match(renderKnowledgeArticle('ethnic-13',knowledge),/#\/ethnic\/ethnic-huayao/);
  assert.match(page,/data-ai-section="ethnic-huayao:clothing"/);
  assert.match(page,/ethnic-13">瑶族/);
  const catalog=JSON.parse(readFileSync(new URL('../ich/china-catalog.json',base)));
  const projects=catalog.entries.filter(r=>r.ethnicIds.includes('ethnic-huayao'));
  assert.deepEqual(projects.map(p=>p.id),['13995','13997']);
  for(const p of projects)assert.ok(page.includes('#/research/techniques/china/'+p.id));
});

test('仅显示当前族群的历史图斑，混居区保留，缺少对应类别时使用分布记录',async()=>{
  const {ethnicGregId,singleGroupRows}=await import('../public/library/greg.js');
  const rows=JSON.parse(readFileSync(new URL('../greg/030.json',base)))['156'];
  const unmatched=[];
  for(const e of data.ethnicities){
    const id=ethnicGregId(e.name);
    if(!id){unmatched.push(e.name);assert.ok(e.distribution.length);continue;}
    const filtered=singleGroupRows(rows,id);
    assert.ok(filtered.length>0&&filtered.length<rows.length);
    assert.ok(filtered.every(([ids])=>ids.length===1&&ids[0]===id));
  }
  assert.deepEqual(unmatched.sort(),['普米族','俄罗斯族','门巴族','基诺族'].sort());
  assert.equal(ethnicGregId('花瑶'),undefined);
  assert.deepEqual(singleGroupRows([[[275,1229],'a'],[[275],'b']],1229),[[[1229],'a']]);
});

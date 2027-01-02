import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {limisImages} from '../public/library/limis-images.js';
import {limisEntry,topicDirectory} from '../public/library/limis-image-pages.js';
import {applyLimisPictures,pictureKey} from '../public/library/limis-pictures.js';
import {modelsForImage,props,relatedProps} from '../public/library/prop-catalog.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {buildRelations} from '../public/library/relations.js';

const tools=limisImages.filter(t=>t.slide||t.tool);
const wheel=props.find(p=>p.craft==='wheel');
const catalog=withResearchPresets([]);
const graph=buildRelations({data:{records:[],collections:[]}});
const auditPair=(a,b)=>{
  for(const [from,to] of [[a,b],[b,a]])assert.ok(graph.get(from)?.edges.some(e=>e.href===to),from+' → '+to);
};

test('条目样式随首页打包，展览缩略图在样式加载前已有尺寸',()=>{
  const head=readFileSync(new URL('../public/index.html',import.meta.url),'utf8').split('</head>')[0];
  assert.match(head,/<link rel="stylesheet" href="\/library\/limis-images\.css">/);
  const directory=topicDirectory(tools[0].topic,tools,'textile-tools');
  for(const {html} of [directory,...tools.map(row=>limisEntry(row))]){
    assert.doesNotMatch(html,/<link rel="stylesheet"/);
    const posters=[...html.matchAll(/<button [^>]*class="limis-poster"[^>]*><img ([^>]+)>/g)];
    assert.equal(posters.length,html===directory.html?2:1);
    for(const [,attrs] of posters){
      assert.match(attrs,/width="[1-9]\d?"/);
      assert.match(attrs,/height="[1-9]\d?"/);
    }
  }
});

test('纺织工具目录两展同排，筛选保留目录与分类，逐幅编辑键唯一',()=>{
  const list=tag=>topicDirectory(tools[0].topic,tools,'textile-tools',tag).html;
  const html=list();
  assert.equal(tools.length,60);
  assert.equal(html.match(/class="limis-poster"/g).length,2);
  assert.equal(html.match(/class="limis-tile"/g).length,60);
  assert.doesNotMatch(html,/纺车展 →|topic=limis&tag=/);
  const views=tools.flatMap(t=>t.views);
  assert.equal(views.length,85);
  assert.equal(new Set(views.map(pictureKey)).size,85);
  for(const type of new Set(tools.map(t=>t.type))){
    const page=list(type);
    for(const row of tools)assert.equal(page.includes('href="'+row.href+'"'),row.tags.includes(type));
  }
});

test('工具地名用详情标签，逐级嵌套并可返回地图或对应筛选，不混淆旧区划',()=>{
  const paths=new Map(),filters=new Map();
  for(const row of tools){
    const {html}=limisEntry(row);
    const group=html.match(/<span data-geo-path class="limis-place" role="group"[^>]*><span class="ap-bookmark-chain" data-primary-tag data-title-path>(.*?)<\/span><\/span>/s);
    assert.ok(group,row.href);
    const links=[...group[1].matchAll(/<a class="ap-bookmark-tag"[^>]*href="([^"]+)">([^<]+)<\/a>/g)];
    const names=links.map(m=>m[2]);
    assert.ok(names.length>=2&&names.includes('立陶宛'));
    assert.equal(new Set(names).size,names.length);
    paths.set(row.slide||'图'+row.page,names);
    for(const [,link,name] of links){
      if(link.startsWith('#/region/'))continue;
      assert.equal(link.replaceAll('&amp;','&'),row.shelf+'&tag='+encodeURIComponent(name));
      if(!filters.has(name))filters.set(name,topicDirectory(row.topic,tools,'textile-tools',name).html);
      assert.ok(filters.get(name).includes('href="'+row.href+'"'));
    }
  }
  assert.deepEqual(paths.get('图2'),['立陶宛','乌捷纳县']);
  assert.deepEqual(paths.get('图1'),['北欧','立陶宛']);
  assert.deepEqual(paths.get(15),['北欧','立陶宛']);
  assert.deepEqual(paths.get(19),['立陶宛','旧 Švenčionys 县','旧 Ceikiniai 乡','Dainiai']);
  assert.deepEqual(paths.get(28),['立陶宛','维尔纽斯县','维尔纽斯']);
  assert.deepEqual(paths.get(34),['立陶宛','泰尔夏伊县','Plungė 区','Žlibinų apyl.','Purvaičiai']);
  assert.deepEqual(paths.get(42),['立陶宛','泰尔夏伊县','里塔瓦斯区','Giliogiris']);
  assert.deepEqual(paths.get(44),['立陶宛','克莱佩达县','Kretinga 区','Klausgalvai']);
  assert.equal(filters.get('莫莱泰区').match(/class="limis-tile"/g).length,2);
  assert.equal(filters.get('旧 Švenčionys 县').match(/class="limis-tile"/g).length,7);
});

test('两馆的每件工具具有真实参展页、馆方回链、地点范围、标准图注及关联图谱',()=>{
  for(const row of tools){
    const {html}=limisEntry(row);
    const id=row.show||'limis-spinning';
    const museum=catalog.find(r=>r.id===row.institution),show=catalog.find(r=>r.id===id);
    assert.ok(museum.relatedLinks.some(t=>t.href===row.href)&&museum.relatedResources.includes(id));
    assert.ok(show.relatedResources.includes(museum.id));
    assert.ok(show.sections.some(s=>(s.tools||s.plates)?.some(t=>t.href===row.href&&(t.page||t.slide)===(row.page||row.slide))));
    for(const key of [id,row.institution,'limis'])auditPair(row.href,'#/research/item/'+key);
    if(row.place)auditPair(row.href,row.place.href);
    assert.ok(html.includes('#/research/exhibitions/entries/'+id)&&html.includes('#/research/institutions/entries/'+museum.id));
    assert.match(html,/ap-bookmark-chain/);
    assert.match(html,/data-tool-map=/);
    assert.doesNotMatch(html,/地图检索|<dt>参展记录|class="page-title"/);
    assert.equal(html.match(/data-enlarge/g).length,row.views.length);
    const captions=[...html.matchAll(/<figcaption class="ap-caption"[^>]*>(.*?)<\/figcaption>/gs)];
    assert.doesNotMatch(html,/编辑版|data-edit-note/);
    assert.equal(captions.length,row.views.filter(v=>row.views.length>1||v.member.attachment?.author?.trim()).length);
    for(const [,caption] of captions){
      assert.doesNotMatch(caption,/×|CC BY|LIMIS ·|未注明/);
      assert.ok(!caption.includes(row.title));
      if(row.views.length>1)assert.match(caption,/图 \d+/);
      if(row.record.attachment)assert.ok(caption.includes(row.record.attachment.author.trim()));
    }
    if([5,13,20].includes(row.slide))assert.match(html,/data-tool-map=""[^>]+data-place="旧/);
    if(!row.place)assert.match(html,/data-role="馆藏国家"/);
    if(row.record.id===532576653)assert.match(html,/data-tool-map="WW-LT-COUNTY-UT" data-role="制作地" data-place="乌捷纳县"/);
  }
});

test('纺织工具正文只展示当前馆图及说明，著录和出处由侧栏承载',()=>{
  for(const row of tools){
    const {html}=limisEntry(row);
    assert.doesNotMatch(html,/<pre\b|<details\b|<summary\b|数字图版与著录|未注明开放许可|class="ich-facts"/);
    assert.match(html,/data-inline-citations/);
    assert.match(html,/<template data-source-site><div class="rm-toc-site limis-exhibit">/);
    assert.match(html,/<template data-source-site><div class="rm-toc-site limis-source">/);
    assert.match(html,/data-image-original/);
    const article=html.replace(/<template\b[^>]*>[\s\S]*?<\/template>/g,'');
    assert.doesNotMatch(article,/<a [^>]*href="https?:|\.tiff?\b|\.jpg　|原始记录/);
    assert.equal((article.match(/<figure>/g)||[]).length,1);
    assert.equal((article.match(/<figure hidden>/g)||[]).length,row.views.length-1);
    assert.equal((article.match(/data-tool-view=/g)||[]).length,row.views.length===1?0:row.views.length);
    if(row.record.id===532576653){
      assert.match(html,/<template data-asset-metadata><dl class="kamon-metadata limis-meta"/);
      assert.match(html,/class="ich-facts ap-entry-metadata ap-sampler-facts"/);
      assert.match(html,/<dt>尺寸<\/dt><dd>高 35 cm<br>直径 2.9 cm<\/dd>/);
      assert.match(html,/<dt>工艺<\/dt><dd>车木<\/dd>/);
      assert.equal(html.match(/aria-label="馆藏号 ČDM Lt 2165"/g).length,1);
    }
  }
});

test('原型、部件参考、展品复刻分别回链，无模型的展品不占用整机入口',()=>{
  const refs=tools.filter(r=>modelsForImage(r.href).length);
  assert.deepEqual(refs.map(r=>r.slide),[27,28,29]);
  assert.deepEqual(refs.map(r=>modelsForImage(r.href)[0].role),['车腿与轮毂参考','整机原型','轮辐参考']);
  for(const r of refs){
    auditPair(wheel.href,r.href);
    assert.ok(limisEntry(r).html.includes(wheel.href));
  }
  for(const id of [wheel.museum,wheel.exhibition]){
    auditPair(wheel.href,'#/research/item/'+id);
    assert.ok(relatedProps(id).some(p=>p.href===wheel.href));
  }
  auditPair(wheel.href,wheel.areaHref);
});

test('圆帽纺锤编辑后及恢复后均不生成空图注或修订标记',()=>{
  const row=tools.find(t=>t.record.id===532576653),[view]=row.views;
  const original=view.src;
  for(const [revision,path] of [[1,'/media/spindle.png'],[2,'']]){
    applyLimisPictures([{id:pictureKey(view),revision,changes:JSON.stringify([[0,'cover',path]])}]);
    assert.equal(view.src,path||original);
    assert.doesNotMatch(limisEntry(row).html,/<figcaption|编辑版|data-edit-note/);
  }
});

test('图版修订绑定数字对象，忽略旧修订、非本站地址和禁止改编的图版',()=>{
  const row=tools.find(t=>t.slide===28),[a,b]=row.views;
  const original=row.cover,other=b.src;
  const save=(v,path,revision)=>applyLimisPictures([{id:pictureKey(v),revision,changes:JSON.stringify([[0,'cover',path]])}]);
  save(a,'/media/example.png',1);
  assert.equal(row.cover,'/media/example.png');
  assert.doesNotMatch(limisEntry(row).html,/编辑版|data-edit-note/);
  assert.equal(b.src,other);
  save(a,'https://example.org/b.png',2);
  assert.equal(a.src,row.cover);
  save(a,'',2);
  save(a,'/media/example.png',1);
  assert.equal(row.cover,original);
  for(const v of tools.flatMap(r=>r.views).filter(v=>!v.obj.licence.abbreviation||v.obj.licence.abbreviation.endsWith('ND'))){
    const src=v.src;
    save(v,'/media/example.png',1);
    assert.equal(v.src,src);
  }
});

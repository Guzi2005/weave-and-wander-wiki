import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {karaori} from '../public/experience/sansheng/palettes.js';
import {terms,ancestors,evidence,skosDocument,matchEvidence,pages} from '../public/library/motif-vocabulary.js';
import {motifSubject,subjectLinks} from '../public/library/motif-subjects.js';
import {appendNode,makeNode,parsePattern,removePoint,deriveKaraori,studyRecipe,syntax,compile} from '../public/experience/sansheng/recipe.js';
import {shapes,instances,layout,patternSvg} from '../public/experience/sansheng/render.js';
import {packRecipe,unpackRecipe} from '../public/experience/recipe-node.js';
import {timeline,rowCopies} from '../public/experience/sansheng/playback.js';
import {addTextileObjects} from '../lib/japan-textiles.mjs';
import {textiles,textileSources} from '../public/library/japan-textiles.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import fixture from './fixtures/library-data.mjs';
import {clothSvg} from '../public/experience/sansheng/fill.js';

test('梅纹的多语检索、按来源对照和地域筛选保留原图版编号',()=>{
  const groups=JSON.parse(readFileSync(new URL('../public/library/black-silk-catalog.json',import.meta.url),'utf8'));
  const plum=groups.find(g=>g.slug==='crest-plum-blossom');
  for(const row of evidence.filter(r=>r.number)){
    const index=Number(row.href.split('slot=')[1])-1;
    assert.equal(plum.variants[index].number,row.number);
    assert.equal(plum.variants[index].name,row.title);
  }
  for(const text of ['捻梅','捻じ梅','ねじ梅','捻り梅'])assert.deepEqual(matchEvidence({text}).map(r=>r.number||r.source),['0396','0397','0402','OR 3925-7523']);
  assert.deepEqual(matchEvidence({view:'带枝'}).map(r=>r.region),['CN','JP']);
  assert.equal(matchEvidence({view:'带枝',region:'JP'})[0].number,'0458');
  assert.deepEqual(matchEvidence({text:'NS63'}),[]);
});

test('SKOS 词表有唯一标识和分语言首选名，地域独立，花卉只作相关映射',()=>{
  const graph=skosDocument()['@graph'];
  const ids=new Set(graph.map(n=>n['@id']));
  assert.equal(ids.size,terms.length+1);
  for(const node of graph.slice(1)){
    const labels=node['skos:prefLabel'];
    assert.equal(labels.length,new Set(labels.map(a=>a['@language'])).size);
    for(const parent of [node['skos:broader']].flat().filter(Boolean))assert(ids.has(parent['@id']));
    assert(!node['skos:exactMatch']);
  }
  assert.deepEqual(ancestors('twisted'),['twisted','plum','flower','plants']);
  assert.match(graph.find(n=>n['@id'].endsWith('#flower'))['skos:relatedMatch'][0]['@id'],/concept10945$/);
  const keys=Object.keys(pages).flatMap(id=>[...motifSubject(id).matchAll(/data-ai-section="([^"]+)"><h2>/g)].map(m=>m[1]));
  assert(keys.length>=9);assert.equal(new Set(keys).size,keys.length);
});

test('题材页只保留一条站内面包屑，分类与关联使用图鉴书签，正文与来源分开',()=>{
  for(const id of Object.keys(pages)){
    const html=motifSubject(id);
    assert.equal(html.match(/class="rm-breadcrumb"/g)?.length,1);
    assert.doesNotMatch(html,/<article[^>]*>[\s\S]*›|mi-lead|mi-links|<p>[^<]*<a /);
    assert.match(html,/<header class="ap-detail-heading">.*?<div class="mp-asset-links mi-tags"><a class="ap-bookmark-tag" data-primary-tag/);
    assert.match(html,/<template data-source-site>/);
    assert.doesNotMatch(html.replace(/<template[\s\S]*?<\/template>/g,''),/href="https?:|图例出处|mi-references/);
    assert.doesNotMatch(html,/香合|香炉|竹編|碧璽|wakayama|taichung|nabeshima/);
    assert.match(html,/class="ap-detail-section" data-ai-section="[^"]+"><h2>/);
  }
  const index=motifSubject('WW-PAT-PLUM');
  for(const name of ['植物纹','花卉纹','梅纹 × 日本','捻梅','纹样 Pattern','花卉 Flowers']){
    assert(index.includes('>'+name+'<'));
  }
  assert.match(index,/role="search".*?data-filter="text".*?data-filter="region".*?data-filter="view"/);
  assert.equal(subjectLinks().match(/class="ap-bookmark-tag"/g).length,6);
  assert.equal(subjectLinks('WW-PAT-038').match(/class="ap-bookmark-tag"/g).length,3);
  assert.equal(subjectLinks('unrelated'),'');
});

test('SKOS-XL 给捻梅的日语异写分别标出处，保留基础 SKOS 的检索关系',()=>{
  const graph=skosDocument({extendLabels:true})['@graph'];
  const fix=graph.find(n=>n['@id'].endsWith('#twisted'));
  assert.equal(fix['skosxl:prefLabel'].length,1);
  assert.equal(fix['skosxl:altLabel'].length,4);
  const labels=graph.filter(n=>n['@type']==='skosxl:Label');
  assert.equal(labels.length,5);
  for(const k of ['prefLabel','altLabel']){
    const attested=fix['skosxl:'+k].map(ref=>{
      const l=labels.find(n=>n['@id']===ref['@id']);
      assert.match(l['dcterms:source']['@id'],/^https:\/\//);
      return l['skosxl:literalForm']['@value'];
    });
    assert.deepEqual(attested,fix['skos:'+k].filter(x=>x['@language']==='ja').map(x=>x['@value']));
  }
  assert(!skosDocument()['@context'].skosxl);
});

test('预设独立保存可变长度的颜色，短卡替换长卡不丢失色位',()=>{
  for(const [id,count] of [[260,3],[1680,4],[1000,2]]){
    const p=studyRecipe(id),color=p.nodes.at(-1).scope.color;
    assert.equal(color.palette.length,count);
    assert.equal(color.presets.length,5);
    for(const size of [1,2,7,16]){
      color.palette=Array.from({length:size},(_,i)=>'#'+(i+1).toString(16).padStart(6,'0'));
      color.presets.push({name:'试色 '+size,palette:[...color.palette]});
      const reloaded=unpackRecipe(packRecipe({name:'换卡',payload:p})).payload;
      assert.deepEqual(reloaded,p);
      assert.doesNotMatch(patternSvg(reloaded,2),/NaN|undefined|Infinity/);
      assert.equal(color.presets[0].palette.length,count);
    }
    color.presets[1].palette=['abc'];
    assert.throws(()=>parsePattern(p));
  }
});

test('捻梅先排一整行，再斜移半格，最后从中心向上下两侧扩展',()=>{
  const p=studyRecipe(260);
  const labels=timeline(p).steps.map(s=>s.label);
  assert.deepEqual(labels.slice(-5,-1),['单花','从中间向左右排成一行','斜移插空','向上下两侧铺开']);
  const cells=(stage,t=1)=>rowCopies(.5,stage,t,3,4);
  assert.equal(cells(0,0).length,1);
  assert.deepEqual(cells(0).map(c=>c.x),[-3,-2,-1,0,1,2,3]);
  assert.deepEqual(cells(1,.5).filter(c=>!c.col).map(c=>[c.x,c.y]),[[.25,-.5],[0,0],[.25,.5]]);
  assert.deepEqual(cells(1),cells(2,0));
  assert.equal(cells(2).length,63);
  for(const {x,y,col,alpha} of cells(2)){
    assert.equal(x-col,Math.abs(y)%2*.5);
    assert.equal(alpha,1);
  }
});

test('日本染织五件藏品可回查机构与题材，保留录入过的版本',()=>{
  const db={records:[]};
  addTextileObjects(db);db.records[0].revision=4;addTextileObjects(db);
  assert.equal(db.records.length,5);assert.equal(db.records[0].revision,4);
  for(const r of db.records){
    assert(textileSources.find(s=>s.id===r.source.site_id&&s.kind==='institutions'&&s.coordinates));
    assert.equal(r.source.regionHref,'#/region/world-392');
    assert(subjectLinks(r.id));
    assert(textiles.find(o=>o.id===r.id&&o.href.endsWith(r.id)));
    for(const m of r.media)assert(readFileSync(new URL('../public'+m.path,import.meta.url)).length>1000);
  }
  const refs=motifSubject('WW-PAT-NEJIUME',s=>'<template data-source-book>'+s.record_id+'</template>');
  assert.match(refs,/WW-BIB-TERADA-UME-2013/);
  assert.match(refs,/WW-BIB-KOBAYASHI-UME-2007/);
});

test('撤下 NS63 和对照图，I-2027 仍有独立图集和籠目关联',()=>{
  const db={records:[]};
  addTextileObjects(db);
  const tnm=db.records.find(r=>r.id==='WW-TNM-I-2027');
  assert.equal(tnm.source.site_id,'tnm');
  assert.equal(tnm.museumObject.accession,'I-2027');
  assert.equal(tnm.museumObject.photographed,'2018-11-05');
  assert.equal(tnm.media.length,1);
  assert.match(subjectLinks(tnm.id),/WW-PAT-KAGOME/);
  assert.doesNotMatch(subjectLinks(tnm.id),/WW-PAT-(?:PLUM|NEJIUME)/);
  const preview=createAssetPreview({...fixture,records:[...fixture.records,...db.records]});
  assert.match(preview.render('asset:WW-NTJ-NS63'),/data-asset-missing/);
  const html=preview.render('asset:images-'+tnm.id);
  assert.match(html,/https:\/\/webarchives\.tnm\.jp\/imgsearch\/show\/E0096353/);
  assert.match(html,/E0096353\.jpg/);
  assert.match(motifSubject('WW-PAT-KAGOME'),/images-WW-TNM-I-2027/);
  const visible=[db,textileSources,pages,evidence,html,...Object.keys(pages).map(id=>motifSubject(id)),studyRecipe(1000),studyRecipe(1680)];
  assert.doesNotMatch(JSON.stringify(visible),/NS63|浅红地籠目花丸|薄紅地籠目花丸|ap-textile-comparison|对照藏品|上面那件唐织/);
});

test('I-2027 单宽带取自三色带，地色和宽带色可从背面局部复算',async()=>{
  const db={records:[]};
  addTextileObjects(db);
  const tnm=db.records.find(r=>r.id===karaori.source);
  assert.equal(tnm.museumObject.imageNumber,karaori.imageNumber);
  const {data,info}=await sharp(readFileSync(new URL('../public'+tnm.media[0].path,import.meta.url)))
    .toColourspace('srgb').removeAlpha().raw().toBuffer({resolveWithObject:true});
  const [x0,y0,w,h]=karaori.crop;
  assert.equal(info.channels,3);
  assert(x0>=0&&y0>=0&&x0+w<=info.width&&y0+h<=info.height);
  const palette=karaori.samples.map(({x,y,hex})=>{
    assert(x>x0&&y>y0&&x+1<x0+w&&y+1<y0+h);
    const rgb=[0,1,2].map(channel=>{
      const values=[];
      for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)values.push(data[(j*info.width+i)*3+channel]);
      return values.sort((a,b)=>a-b)[4];
    });
    assert.equal('#'+Buffer.from(rgb).toString('hex'),hex);
    return hex;
  });
  const preview=createAssetPreview({...fixture,records:[...fixture.records,...db.records]});
  const html=preview.render('asset:'+tnm.id);
  assert.match(html,/data-ai-section="WW-TNM-I-2027:palette"><h2>背面局部与取色/);
  assert.ok(html.includes('viewBox="'+karaori.detail.join(' ')+'"'));
  assert.equal(html.match(/data-sample-index=/g).length,2);
  assert(html.includes('study=I-2027'));
  assert(!html.includes('palette='+tnm.id));
  for(const id of [1000,1680]){
    const color=studyRecipe(id).nodes.at(-1).scope.color;
    assert(!color.presets.some(c=>c.source===tnm.id));
  }
  const parent=studyRecipe(1680),p=deriveKaraori(parent),color=p.nodes.at(-1).scope.color;
  assert.deepEqual(parent,studyRecipe(1680));
  assert.deepEqual(p,studyRecipe('I-2027'));
  assert.throws(()=>deriveKaraori(studyRecipe(1000)));
  const band=p.nodes[0];
  assert.equal(band.vertical,true);
  assert.equal(band.lines,1);
  assert.equal(band.coverage,100);
  assert.equal(band.stripes,undefined);
  assert.equal(shapes(band).length,1);
  assert(Math.abs(band.bandWidth/(100*Math.sqrt(3))-.25)<.005);
  assert(Math.abs(layout(p).height/layout(p).width-1/Math.sqrt(3))<.001);
  assert.deepEqual(color.palette,palette);
  const [card]=color.presets;
  assert.equal(card.source,tnm.id);
  assert.deepEqual(card.palette,palette);
  assert.notEqual(color.palette,card.palette);
  const svg=patternSvg(p,3);
  for(const hex of palette)assert(svg.includes(hex));
  assert.deepEqual(unpackRecipe(packRecipe({name:'唐织取色',payload:p})).payload,p);
  assert.deepEqual(compile(syntax(p)).nodes,p.nodes);
  card.palette[0]='#000000';
  assert(!parsePattern(p).nodes.at(-1).scope.color.presets.some(c=>c.source));
});

test('46 个原页各有五套可用原色，三色带按分条位置映射，改色后不冒用出处',async()=>{
  const {bgPatterns}=await import('../public/experience/sansheng/bg-patterns.js');
  const {bgCard,readPresets,studyColors}=await import('../public/experience/sansheng/palettes.js');
  assert.equal(new Set(bgPatterns.map(p=>p.id)).size,46);
  for(const page of bgPatterns){
    const cards=studyColors(page.id);
    assert.equal(cards.length,5);
    assert.deepEqual(readPresets(cards),cards);
    assert.equal(new Set(cards.map(c=>c.palette.join())).size,5);
    assert.deepEqual(cards.map(c=>c.palette),page.palettes);
    cards[0].palette[0]='#012345';
    assert.equal(readPresets(cards)[0].source,undefined);
    assert.notEqual(bgCard(cards[0].source).palette[0],'#012345');
  }
  assert.deepEqual(studyColors('1680')[1].palette,['#dbdcdc','#00e3c1','#00381c','#c79f62']);
  assert.deepEqual(studyColors('2087')[4].palette,['#231815','#ffffff']);
  assert.equal(studyColors('I-2027').length,1);
  for(const key of ['bg260-7','bg260-1@','bg00-0','bg1000-0/'])assert.equal(bgCard(key),undefined);
});
test('捻梅五套原站色卡按底、圆片、边线保存，改动后不沿用来源',()=>{
  const p=studyRecipe(260),color=p.nodes.at(-1).scope.color;
  assert.deepEqual(color.presets.map(c=>c.palette.join('')),[
    '#f9f2a7#ea6e64#92cfb8','#5b5660#56aa90#e8e8e7','#fbf5c0#d0de59#f8f5ae',
    '#5b5660#e8e8e7#ee7e77','#ee7e77#f6cc5b#56aa90'
  ]);
  for(const [i,card] of color.presets.entries()){
    assert.equal(card.source,'bg260-'+i);
    color.palette=[...card.palette];
    const svg=patternSvg(p,3);
    for(const hex of card.palette)assert(svg.includes(hex));
  }
  color.presets[1].palette[0]='#000000';
  assert.equal(parsePattern(p).nodes.at(-1).scope.color.presets[1].source,undefined);
});

test('三份配方均可重载、进入工坊填充和 SVG，未嵌入原站素材',()=>{
  for(const id of [1000,1680,260]){
    const p=studyRecipe(id),spec=layout(p);
    assert.equal(spec.width,128);
    assert.equal(Math.round(spec.height*100),id===260?12800:22200);
    assert.deepEqual(unpackRecipe(packRecipe({name:'本地试做',payload:p})).payload,p);
    assert.deepEqual(compile(syntax(p)).nodes,p.nodes);
    const svg=patternSvg(p,3);
    assert.doesNotMatch(svg,/<image|data:image|NaN|Infinity/);
    assert.match(clothSvg({pattern:p,repeat:3},'cloth',0,0,200,220),/url\(#cloth\)/);
  }
});

test('两款籠目可以通过同一套参数构建，六个交点逐个反转与全局反转相符',()=>{
  const a=studyRecipe('1000').nodes[0],b=studyRecipe('1680').nodes[0];
  assert.equal(shapes(a).length,5);
  assert.deepEqual(shapes(b).map(p=>p.slot),[1,2,3]);
  const paths=v=>shapes(v).map(l=>l.path).join('/');
  const singles=Array.from({length:6},(_,i)=>paths({...a,flips:[i]}));
  assert.equal(new Set([...singles,paths(a)]).size,7);
  assert.equal(paths({...a,flips:[0,1,2,3,4,5]}),paths({...a,reverse:true}));
  assert.notEqual(paths({...a,hiddenAxes:[1]}),paths(a));
  for(const offset of [-50,0,50])assert.doesNotMatch(paths({...b,offset,bandWidth:45,lines:9}),/NaN|Infinity/);
});

test('捻梅五枚圆片逐一环压，尾首相接，可逆向或解开，局部变化只重算相邻遮挡',()=>{
  const p=studyRecipe(260),[source,ring]=p.nodes;
  const petals=()=>instances(parsePattern(p)).filter(i=>i.n.kind==='disc');
  const all=petals();
  assert.equal(all.length,5);
  assert.equal(all.filter(i=>i.n.undercoat).length,1);
  assert.equal(source.kind,'disc');
  for(const {n} of all){
    assert(Math.abs(n.coverDisc[1]-Math.sin(2*Math.PI/5))<1e-8);
    for(const layer of shapes(n)){
      assert.equal(layer.path.match(/ A/g).length,2);
      assert.doesNotMatch(layer.path,/[CQ]/);
    }
  }
  ring.overrides={0:{turn:35,stretch:70,x:3}};
  const modified=petals();
  for(const i of [0,4])assert.notDeepEqual(modified[i].n.coverDisc,all[i].n.coverDisc);
  for(const i of [1,2,3])assert.deepEqual(modified[i].n.coverDisc,all[i].n.coverDisc);
  assert.doesNotMatch(patternSvg(p,3),/NaN|Infinity/);
  delete ring.overrides;
  ring.overlap=-1;
  assert(petals().every(i=>i.n.coverDisc[1]<0));
  ring.overlap=0;
  assert(petals().every(i=>!i.n.coverDisc));
  ring.overlap=2;
  assert.throws(()=>parsePattern(p));
});

test('单瓣调整保留其余联动，份数缩减后恢复，跟随原型不留颜色',()=>{
  const p=studyRecipe(260),[source,ring]=p.nodes;
  ring.overrides={2:{turn:12,scale:75,stretch:68,color:'#114488'}};
  const m=instances(p);
  assert.equal(m[2].n.scope.instanceInk,'#114488');
  assert(!m[1].n.scope?.instanceInk);
  source.rim=14;
  assert.equal(instances(p)[2].n.rim,14);
  ring.copies=2;
  const saved=parsePattern(p);
  assert(!patternSvg(saved).includes('#114488'));
  saved.nodes[1].copies=5;
  assert(patternSvg(saved).includes('#114488'));
  delete saved.nodes[1].overrides;
  assert(!patternSvg(saved).includes('#114488'));
  Object.assign(source,{kind:'curl',twist:33,curve:47,outline:14});
  ring.copies=5;ring.overrides={3:{twist:-18}};
  assert.equal(instances(parsePattern(p))[3].n.twist,-18);
  assert.equal(instances(p)[2].n.twist,source.twist);
  ring.overrides={3:{color:'not a colour'}};
  assert.throws(()=>parsePattern(p));
  ring.overrides={2:{turn:210}};
  assert.throws(()=>parsePattern(p));
});

test('布点删除中间一处不会错配后续局部属性，沿路径同样支持颜色和变换',()=>{
  for(const op of ['scatter','path']){
    const n=makeNode(op,'repeat',['seed']);
    n.overrides={1:{color:'#00acda'},2:{color:'#123456',x:12}};
    const p={schema:'ww-tessellation',version:1,nodes:[makeNode('motif','seed'),n]};
    const tile=appendNode(p,'tile',['repeat']);appendNode(p,'out',[tile.id]);
    assert(patternSvg(parsePattern(p)).includes('#00acda'));
    if(op==='scatter'){
      removePoint(n,'points',1);
      assert.equal(n.overrides[1].color,'#123456');
      assert(!patternSvg(parsePattern(p)).includes('#00acda'));
    }
  }
});

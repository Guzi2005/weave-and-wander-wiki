import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {imageLibrary} from '../public/library/image-library.js';
import {clothing,directoryClothing,regionalStamps,series,stamps,topic} from '../public/library/stamps/catalog.js';
import {readFile} from 'node:fs/promises';

const render=href=>imageLibrary({},new URLSearchParams(href.split('?')[1])).html;
test('仅技艺与目录筛选专名，邮票专题保留地区、节庆和部件',()=>{
  const names=directoryClothing.map(d=>d.title);
  assert.ok(names.includes('中式传统袍褂裙褂'));
  assert.ok(names.includes('科科什尼克头冠'));
  for(const id of ['by-costume','ua-costume','fo-costume','fo-bib','hk-wedding','ru-headwear']){
    const row=clothing.find(d=>d.id===id);
    assert.ok(row&&!directoryClothing.includes(row));
    assert.ok(render(row.href).includes(row.title));
    assert.ok(render(row.examples[0].href).includes(row.href));
  }
});
test('民族大团结的票序、名称与民族页逐一对应，发行地区菜单有唯一选中态',async()=>{
  const rows=stamps.filter(s=>s.group.id==='cn');
  const people=(await Promise.all(['a','b'].map(async key=>
    JSON.parse(await readFile('public/library/research/ethnic-'+key+'.json','utf8'))))).flat();
  assert.deepEqual(rows.map(s=>[s.ethnic,s.title]),people.map(p=>[p.id,p.name]));
  for(const s of rows){
    assert.ok(regionalStamps(s.ethnic).some(r=>r.href===s.href));
    assert.ok(render(s.href).includes('#/ethnic/'+s.ethnic));
  }
  for(const group of series){
    if(group.onCover)continue;
    const html=render(group.href).match(/<nav class="stamp-regions"[^>]*>(.*?)<\/nav>/s)[1];
    assert.equal(html.match(/aria-current="page"/g)?.length,1);
    assert.ok(html.includes('href="'+topic+'&issuer='+group.region+'" aria-current="page"'));
    assert.doesNotMatch(html,/&series=/);
    assert.equal(html.match(/&issuer=china"/g).length,1);
    const filtered=render(topic+'&issuer='+group.region);
    for(const g of series)assert.equal(filtered.includes('href="'+g.href+'"'),g.region===group.region);
  }
});
test('邮票主图使用公共看图入口，旗帜置于标题前，缩略图以独立登记号区分同题票',()=>{
  for(const g of series){
    const s=stamps.find(row=>row.group===g);
    const html=render(s.href);
    assert.match(html,/<details class="stamp-picker">.*?<\/details><h1/);
    assert.doesNotMatch(html,/关系图|stamp-tabs/);
    assert.doesNotMatch(html,/发行档案/);
    assert.match(html,/<\/header><div class="stamp-issue"><div class="stamp-detail">/);
    assert.match(html,/class="stamp-zoom" type="button" aria-haspopup="dialog"/);
    assert.ok(html.includes(g.setKey?g.title:'《'+(s.issueTitle?s.title:g.title)+'》'));
    if(!g.setKey&&!g.names[0].lang.startsWith('zh'))assert.ok(html.includes('<i lang="'+g.names[0].lang+'">'+g.original+'</i>'));
    if(g.id==='xz2005'){assert.ok(html.includes('family=regions'));continue;}
    const related=html.match(/:related"><h2>同(?:套|系列)邮票<\/h2>(.*?)<\/section>/s)[1];
    for(const [,line] of related.matchAll(/<small>(.*?)<\/small>/g))assert.match(line,/^(?:\d{4}|[A-Z]{2}\d{3}\.\d{4})$/);
  }
});
test('黑底扫描票的外缘透明且中心保持不透明',async()=>{
  for(const s of stamps.filter(s=>s.id.startsWith('by-')||['cn','hk','by','ru','ua','dz','dance','xz47','gx33','nx29','xj119'].includes(s.group.id))){
    const {data,info:{width,height}}=await sharp('public'+s.cover).extractChannel('alpha').raw().toBuffer({resolveWithObject:true});
    assert.ok(data.includes(0),s.id);
    assert.equal(data[Math.floor(height/2)*width+Math.floor(width/2)],255,s.id);
  }
});
test('邮票专题按发行地和版别分组，保留票图、来源和地区双向链接',async()=>{
  const album=render(topic);
  for(const group of series){
    assert.ok(album.includes(group.href));
    assert.ok(regionalStamps(group.region).some(r=>r.href===group.href));
    const page=render(group.href);
    for(const s of stamps.filter(s=>s.group===group)){
      assert.ok(page.includes(s.href));
      const html=render(s.href);
      const leaf=s.title.replace(/ · 带边纸$/,'').split(' · ').at(-1);
      const expected=s.issueTitle?'《'+leaf+'》':leaf;
      if(!group.single)assert.ok(html.includes('>'+group.title+'</a>'),s.id);
      assert.ok(html.includes('data-entry-title>'+expected+'<'),s.id);
      assert.match(s.source,/^https:\/\//);
      for(const field of [s.source.replaceAll('&','&amp;'),s.date,s.title,s.value,s.issuer||group.issuer,s.cover])assert.ok(html.includes(field),field);
      const image=await sharp('public'+s.cover).metadata();
      assert.equal(image.format,'webp');
      for(const area of s.area||[]){
        const country=area.startsWith('by')?'112':'643';
        assert.ok(html.includes('#/region/world-'+country+'/adm1/'+area));
        assert.ok(regionalStamps('world-'+country+'-'+area).some(r=>r.href===s.href));
      }
    }
  }
});
test('服饰部件逐层可达并回链单票，所有页面的一级小节具有唯一标识',()=>{
  const sections=new Set(),pages=[topic,...[...series,...stamps,...clothing].map(r=>r.href)];
  assert.equal(new Set(pages).size,pages.length);
  for(const d of clothing){
    if(d.parent){
      const parent=clothing.find(p=>p.id===d.parent);
      assert.ok(render(parent.href).includes(d.href));
      assert.ok(render(d.href).replaceAll('&amp;','&').includes(parent.href));
      assert.ok(d.examples.every(s=>parent.examples.includes(s)));
    }
    for(const s of d.examples)assert.ok(render(s.href).includes(d.href));
  }
  for(const href of pages){
    const html=render(href);
    const keys=[...html.matchAll(/<section\b[^>]*\bdata-ai-section="([^"]+)"[^>]*><h2>/g)];
    assert.ok(keys.length);
    for(const [,key] of keys){
      assert.ok(!sections.has(key),key);
      sections.add(key);
    }
  }
});

test('专题词条使用站内面包屑和多语标题，目录与影像路径分开',()=>{
  for(const [query,title,native,lang,root] of [
    ['dress=kebaya','可峇雅','Kebaya','ms','#/research/techniques'],
    ['dress=sg-sulam','刺绣可峇雅','Kebaya Sulam','ms','#/research/techniques'],
    ['dress=ru-yar','科科什尼克头冠','Кокошник','ru','#/research/techniques'],
    ['dress=charro','查罗礼服','Traje de charro','es','#/research/techniques'],
    ['series=ua','乌克兰民间服装','Український народний одяг','uk','#/assets?type=images'],
    ['stamp=by-kobryn','19世纪科布林历史民族志区服饰','Кобрынскі строй','be','#/assets?type=images']
  ]){
    const html=render(topic+'&'+query);
    const nav=html.match(/<nav class="rm-breadcrumb".*?<\/nav>/s)[0];
    assert.ok(nav.includes('href="'+root+'"'));
    assert.ok(nav.includes('aria-current="page">'+title+'<'));
    assert.equal(html.match(/aria-label="当前位置"/g).length,1);
    assert.equal(html.match(/<h1\b/g).length,1);
    const heading=html.match(/<h1\b.*?<\/h1>/s)[0];
    const display=title;
    assert.ok(heading.includes('data-entry-title>'+display+'<'));
    assert.ok(heading.includes('entry-inline-names'));
    assert.ok(heading.includes('lang="'+lang+'"'));
    assert.ok(heading.includes(native));
    assert.ok(!nav.includes(native));
  }
});

test('邮票发行档案使用站内链接和书签标签，外部资料集中列入引用区',()=>{
  const page=id=>render(stamps.find(s=>s.id===id).href);
  const facts=page('ru-yar').match(/<dl class="ich-facts">([\s\S]*?)<\/dl>/)[1];
  assert.match(facts,/class="wiki-link" href="#\/region\/world-643\/adm1\/ru-yar">雅罗斯拉夫尔州/);
  assert.match(facts,/class="ap-bookmark-tag" data-primary-tag href="[^"]+">科科什尼克头冠/);
  assert.doesNotMatch(facts,/https?:\/\//);
  assert.match(page('cn-10'),/ap-bookmark-tag ap-community-tag/);
  const hk=page('hk-140');
  assert.match(hk,/entry-references" data-ai-section="stamp-hk-140:sources"><h2>资料来源/);
  assert.equal(hk.match(/class="reference-address"/g).length,1);
  assert.equal(hk.match(/data-work="WW-BIB-HK-WEDDING-2013"/g).length,2);
  assert.equal(new Set(hk.match(/WW-BIB-HK-WEDDING-2013\?pdfPage=\d+/g)).size,2);
  assert.equal(hk.match(/target="_blank" rel="noopener noreferrer"/g).length,3);
});

test('非遗关联按项目和表现内容双向索引，区分题材和延伸对照',async()=>{
  const {heritageFor,stampLinksFor,stampKeywords}=await import('../public/library/stamps/heritage.js');
  const {buildRelations}=await import('../public/library/relations.js');
  const catalog=JSON.parse(await readFile('public/library/ich/catalog.json','utf8'));
  const graph=buildRelations({data:{records:[]}},[],undefined,[],catalog);
  const lookup=(type,id)=>type.find(row=>row.id===id);
  const ids=row=>heritageFor(row).map(p=>p.id);
  assert.deepEqual(ids(lookup(clothing,'kebaya')),['02090']);
  assert.deepEqual(ids(lookup(clothing,'charro')),['00575','01108']);
  assert.deepEqual(ids(lookup(stamps,'us-guitar')),['00575']);
  assert.deepEqual(ids(lookup(stamps,'dz-2087')),['02139']);
  assert.deepEqual(ids(lookup(stamps,'cn-10')),['00213']);
  assert.equal(stampLinksFor('00213').project.context,true);
  assert.ok(stampKeywords('02090').includes('可峇雅'));
  for(const id of ['pe-pallas','by-kalinkavichy','cn-12','cn-53','ua-2140'])assert.deepEqual(ids(lookup(stamps,id)),[]);
  for(const [id,size] of [['00087',10],['02090',10],['02139',8],['00575',7],['01108',1],['00213',1]]){
    const {project,rows}=stampLinksFor(id);
    assert.equal(rows.length,size);
    const source=lookup(catalog.entries,id);
    assert.equal(Number(source.year),project.year);
    assert.ok(source.titleZh.startsWith(project.title));
    for(const row of rows){
      const html=render(row.href);
      assert.ok(html.includes(project.href));
      assert.ok(html.includes('<template data-source-site><div class="rm-toc-site"><small>世界非遗名录</small>'));
      assert.ok(html.includes('class="ich-reference" data-ich="'+id+'"'));
      assert.doesNotMatch(html,/<h2>世界非遗名录|class="stamp-heritage"/);
      assert.ok(graph.get(row.href).edges.some(e=>e.href===project.href));
      assert.ok(graph.get(project.href).edges.some(e=>e.href===row.href));
    }
  }
});

test('影像筛选与专题入口分离，系列、套票与单列票并排展示',()=>{
  const gallery=imageLibrary({records:[]},new URLSearchParams('kind=photo')).html;
  assert.ok(gallery.includes('href="'+topic+'"'));
  assert.equal(gallery.match(/<select data-gallery-filter>/g).length,2);
  assert.doesNotMatch(gallery,/option value="[^"]*topic=stamps/);
  const index=render(topic);
  assert.equal(index.match(/class="stamp-series-card"/g).length,series.length);
  const singles=stamps.filter(s=>s.group.single);
  assert.ok(singles.length);
  for(const s of singles){
    assert.ok(index.includes('href="'+s.href+'"'));
    assert.ok(render(topic+'&issuer='+s.group.region).includes(s.href));
    assert.doesNotMatch(render(s.href),/本站专题|<dt>(系列|套票|组别)<|同系列邮票|同套邮票|&series=/);
    assert.ok(regionalStamps(s.group.region).some(r=>r.href===s.href));
  }
  for(const g of series){
    const page=render(g.href);
    for(const stamp of stamps.filter(s=>s.group===g))assert.equal(page.split('href="'+stamp.href+'"').length,g.onCover?3:2);
  }
});

test('未加载非遗名录时，邮票仍能按编目关系双向检索',async()=>{
  const {buildRelations}=await import('../public/library/relations.js');
  const graph=buildRelations({data:{records:[]}});
  const pair=(a,b)=>{
    assert.ok(graph.get(a)?.edges.some(e=>e.href===b),a);
    assert.ok(graph.get(b)?.edges.some(e=>e.href===a),b);
  };
  for(const g of series)pair(g.href,topic);
  for(const s of stamps){
    pair(s.href,s.group.href||topic);
    assert.equal(graph.get(s.href).cover,s.cover);
    if(!s.group.single)assert.ok(graph.get(s.group.href).cover);
    if(s.ethnic)pair(s.href,'#/ethnic/'+s.ethnic);
    if(s.depicts)pair(s.href,'#/region/'+s.depicts);
    for(const area of s.area||[])pair(s.href,'#/region/world-'+(area.startsWith('by')?'112':'643')+'/adm1/'+area);
  }
  for(const d of clothing){
    if(d.parent)pair(d.href,clothing.find(p=>p.id===d.parent).href);
    for(const s of d.examples)pair(s.href,d.href);
  }
});

test('中国邮政与印制局邮票按票序编排，民族名与票名分别著录',()=>{
  const issues=stamps.filter(s=>s.group.region==='china'&&s.group.id!=='cn');
  assert.equal(issues.length,63);
  assert.equal(new Set(issues.map(s=>s.source)).size,18);
  assert.equal(new Set(issues.map(s=>s.number)).size,63);
  for(const s of issues){
    assert.ok(['stampprint.chinapost.com.cn','www.chinapost.com.cn'].includes(new URL(s.source).hostname));
    if(s.ethnic)assert.ok(render(s.href).includes('href="#/ethnic/'+s.ethnic+'">'+s.ethnicName+'</a>'));
    if(s.depicts)assert.ok(regionalStamps(s.depicts).some(r=>r.href===s.href));
  }
  const dance=issues.filter(s=>s.group.id==='dance');
  assert.equal(new Set(dance.map(s=>s.ethnic)).size,18);
  assert.equal(dance[10].title,'苗族芦笙舞');
  assert.ok(render(dance[10].href).includes('s53.jpg'));
  assert.deepEqual(issues.filter(s=>s.group.id==='xj119').map(s=>s.title),['戈壁绿洲','油田、天池','天山牧场']);
});

test('香港婚俗选录三枚中式单票与十元小型张，邮折原文按页引用',()=>{
  const rows=stamps.filter(s=>s.group.id==='hk');
  assert.deepEqual(rows.map(s=>s.id),['hk-140','hk-240','hk-300','hk-1000']);
  const group=render(rows[0].group.href);
  for(const page of [2,3,4,5])assert.ok(group.includes('pdf#page='+page));
  assert.match(group,/執子之手，與子偕老/);
  assert.doesNotMatch(group,/西式婚服|切婚礼蛋糕|婚礼钟声|全套六枚/);
  assert.match(render(rows[1].href),/礼金、礼饼、椰子和茶叶/);
  assert.match(render(rows[2].href),/合卺酒/);
  const sheet=rows[3];
  assert.ok(sheet.source.endsWith('#page=3'));
  assert.match(render(sheet.href),/龙凤手镯/);
  assert.ok(!clothing.some(d=>d.id==='hk-western'));
  for(const id of ['hk-chinese','hk-wedding','hk-kwa','hk-robe']){
    const d=clothing.find(d=>d.id===id);
    assert.deepEqual(d.examples,[rows[0],sheet]);
    assert.ok(render(sheet.href).includes(d.href));
  }
});

test('条目中的书影和邮票各自保留完整图像及年份',async()=>{
  const {regionCardGrid,recordCard}=await import('../public/library/region-entry-cards.js');
  const rows=regionalStamps('ethnic-02');
  const book=recordCard({id:'WW-BIB-DEMO',title:'图录',source:{year:'2024'},media:[{path:'a.pdf',role:'source'},{path:'cover.webp'}]});
  const html=regionCardGrid([...rows,book],new Set([rows[0].cover,book.cover]));
  assert.match(html,/data-publication="stamp".*?<small>1999<\/small>/);
  assert.match(html,/data-publication="book".*?cover.webp.*?《图录》.*?<small>2024<\/small>/);
  assert.doesNotMatch(html,/a\.pdf/);
});

test('邮票采用发行地与原号，系列、单枚和旧地址分别唯一解析',async()=>{
  const {codeIndex,routeCode,primaryCode}=await import('../public/library/archive-identity.js');
  const {archiveRoute}=await import('../public/library/authority.js');
  for(const code of ['WNS-AM','AM-WNS-AM'])assert.equal(archiveRoute('#/id/WW-POST-SERIES-'+code),'#/id/WW-POST-SERIES-'+code);
  const rows=[...series,...stamps];
  const items=codeIndex(rows.map(({href})=>({href,search:''})));
  assert.equal(new Set(items.map(i=>i.code)).size,items.length);
  for(const {href,code} of items){
    const old=routeCode(href);
    assert.equal(archiveRoute('#/id/'+old,items),href);
    assert.equal(archiveRoute('#/id/'+code,items),href);
    assert.match(code,/^WW-POST-(STAMP|SERIES|SET)-[A-Z]{2}(-[A-Z0-9]+)+$/);
    assert.equal(primaryCode(code),code);
  }
  assert.equal(primaryCode('WW-POST-STAMP-CN-01'),'WW-POST-STAMP-CN-1999-11-J-56-1');
  assert.equal(primaryCode('WW-POST-STAMP-BY-DAVYD'),'WW-POST-STAMP-BY-161');
  assert.equal(primaryCode('WW-POST-STAMP-RU-YAR'),'WW-POST-STAMP-RU-1358');
  assert.equal(primaryCode('WW-POST-STAMP-XZ47-1'),'WW-POST-STAMP-CN-S47-238');
  for(const s of stamps){
    assert.equal(s.postalKey.includes('-TEMP-'),!s.number);
    if(s.number)assert.ok(render(s.href).includes(s.number));
    else assert.doesNotMatch(render(s.href),/原始编号|待核/);
  }
});

test('白俄罗斯邮票按本国目录号定位，整张保留逐枚 WNS 登记号',()=>{
  const rows=stamps.filter(s=>s.group.code==='112');
  const numbers=rows.flatMap(s=>s.wns||[]);
  assert.equal(numbers.length,new Set(numbers).size);
  assert.equal(clothing.find(d=>d.id==='by-costume').examples.length,20);
  assert.equal(rows.filter(s=>s.group.id==='by').length,10);
  assert.equal(rows.find(s=>s.id==='by-920').group.setKey,'BY032.2012');
  assert.equal(rows.find(s=>s.id==='by-419').group.id,'by01');
  assert.deepEqual(rows.find(s=>s.number==='№ 775-778').wns,['BY005.2009','BY006.2009','BY007.2009','BY008.2009']);
  for(const s of rows){
    assert.equal(s.postalKey,'BY-'+s.number.slice(2));
    for(const code of s.wns||[]){
      assert.match(code,/^BY\d{3}\.\d{4}$/);
      assert.equal(code.slice(-4),s.date.slice(0,4));
      assert.ok(render(s.href).includes('#/research/standards/wns?code='+code));
    }
  }
});

test('WNS 登记号跨专题唯一，发行地与实际描绘地独立检索',()=>{
  const codes=stamps.flatMap(s=>s.wns||[]);
  assert.equal(codes.length,new Set(codes).size);
  for(const s of stamps.filter(row=>row.wnsOnly)){
    assert.match(s.number,/^[A-Z]{2}\d{3}\.\d{4}$/);
    assert.equal(s.number.slice(0,2),s.group.prefix);
    assert.ok(s.source.includes(s.number));
  }
  for(const [number,issuer,place] of [['FJ009.2020','world-242','world-156'],['PT010.2025','world-620','world-356'],['RO072.2018','world-642','world-764'],['BY059.2023','world-112','world-051']]){
    const s=stamps.find(row=>row.wns?.includes(number));
    assert.equal(s.group.region,issuer);
    assert.ok(render(topic+'&issuer='+issuer+'&cross=1').includes(s.href));
    assert.equal(s.depicts,place);
    assert.ok(regionalStamps(place).some(row=>row.href===s.href));
    assert.ok(render(s.href).includes('#/region/'+place));
  }
  for(const region of ['world-031','world-112'])assert.ok(regionalStamps(region).some(r=>r.id==='bydance-953-954'));
});

test('票名不拼入面值或 WNS 号，地区书签不在元数据重复',()=>{
  for(const s of stamps){
    assert.ok(!s.title.includes('（'+s.value+'）'),s.id);
    for(const number of s.wns||[])assert.ok(!s.title.includes(number),s.id);
    const places=s.places||(s.depicts?[[s.depicts,s.place]]:[]);

    const html=render(s.href);
    const header=html.slice(html.indexOf('</h1>'),html.indexOf('</header>'));
    if(!places.length)assert.ok(header.includes('>'+s.group.country+'</a>'),s.id);
    for(const [region,name] of places){
      assert.ok(header.includes('class="ap-bookmark-tag" data-primary-tag href="#/region/'+region+'">'+name+'</a>'),s.id);
      assert.ok(!html.includes('<dt>描绘地区</dt>'),s.id);
    }
  }
  const armenia=stamps.filter(s=>s.group.prefix==='AM');
  assert.equal(armenia.length,6);
  assert.deepEqual([...new Set(armenia.map(s=>s.group.setKey))],['AM008.2006','AM012.2007','AM043.2014']);
  const page=render(topic+'&stamp=wns-am-012-2007');
  assert.match(page,/stamp=wns-am-013-2007/);
  assert.match(page,/setw=AM012\.2007/);
  assert.doesNotMatch(page,/《亚美尼亚民族服装》|本站专题|同系列邮票|stamp=wns-am-008-2006|stamp=wns-am-043-2014/);
  imageLibrary({},new URLSearchParams('type=images&topic=stamps&series=wns-am')).mount();
  assert.match(render(topic+'&series=wns-am'),/未找到套票/);
  for(const g of series.filter(g=>g.setKey)){
    assert.ok(g.original&&g.title&&!g.title.startsWith('WNS '));
    if(!g.onCover)assert.match(render(g.href),/WNS 登记题名节译/);
  }
  const by=render(topic+'&series=set-by058-2023');
  assert.match(by,/《白俄罗斯与亚美尼亚联合发行》/);
  assert.match(by,/发行主题<\/dt><dd>民间舞蹈/);
  assert.match(by,/BelpostNews\/9234/);
  assert.equal(new Set(armenia.map(s=>s.title)).size,4);
  assert.ok(!page.includes('<small>AM013.2007</small>'));
  assert.ok(armenia.every(s=>s.depicts==='world-051'));
});

test('越南戏服关联越南，亚美尼亚票图保留逐枚来源和更高分辨率',async()=>{
  const vn=stamps.find(s=>s.id==='wns-vn-008-2002');
  assert.equal(vn.depicts,'world-704');
  assert.ok(render(vn.href).includes('href="#/region/world-704">越南</a>'));
  for(const s of stamps.filter(s=>s.group.prefix==='AM')){
    assert.ok(render(s.href).includes(s.scanSource.url));
    const scan=await sharp('public'+s.cover).metadata();
    const original=await sharp('public'+s.wnsCover).metadata();
    assert.ok(scan.height>original.height);
    if(s.date.startsWith('2007'))assert.ok(scan.height>=500);
  }
});

test('单枚邮票独立替换和恢复，拒绝目录外图片地址',async()=>{
  const {applyStampPictures,pictureKey}=await import('../public/library/stamps/pictures.js');
  const [a,b]=stamps,original=a.cover,other=b.cover;
  const set=path=>applyStampPictures([{id:pictureKey(a),revision:3,changes:JSON.stringify([[0,'cover',path]])}]);
  try{
    set('/media/ww-research-abc.png');
    assert.equal(a.cover,'/media/ww-research-abc.png');
    assert.equal(a.pictureRevision,3);
    assert.equal(b.cover,other);
    set('https://example.org/bad.png');
    assert.equal(a.cover,original);
    set('');
    assert.equal(a.cover,original);
  }finally{applyStampPictures([]);}
});

test('可峇雅款式只作服饰分类，组别仅取明确记录',()=>{
  for(const s of stamps){
    const page=render(s.href);
    assert.equal(page.includes('<dt>组别</dt>'),s.group.id==='dance',s.id);
    if(s.group.id==='sg')assert.doesNotMatch(page,/可峇雅的四种款式|可[巴芭]雅/);
  }
  assert.match(render(topic+'&series=sg'),/philately\.singpost\.com/);
  assert.match(render(topic+'&dress=sg-pendek'),/Kebaya Pendek/);
});

test('WNS 单票使用登记题名及其中文译名，同题不按画面另取名',()=>{
  const translations=new Map();
  for(const row of stamps.filter(s=>s.wnsOnly)){
    assert.equal(row.names[0].text,row.registeredTitle.replaceAll('&amp;','&'));
    if(translations.has(row.registeredTitle))assert.equal(row.title,translations.get(row.registeredTitle));
    translations.set(row.registeredTitle,row.title);
  }
  const vn=render(topic+'&stamp=wns-vn-028-2019');
  assert.match(vn,/<h1[^>]*>.*越南民族服装.*Vietnamese National Costume.*<\/h1>/);
  assert.doesNotMatch(vn,/粉色与蓝色奥黛/);
  assert.equal(translations.get('Cantonese Opera Costumes'),'粤剧戏服');
  assert.equal(translations.get('National Costumes'),'民族服装');
});

test('发行套名与票面说明分开，目录题名标明出处',()=>{
  const local=stamps.filter(s=>!s.wnsOnly);
  const stamp=id=>local.find(s=>s.id===id);
  for(const [key,count] of [['hk',4],['us',5],['dz',4],['fo',6]]){
    const rows=local.filter(s=>s.group.id===key);
    assert.equal(rows.length,count);
    for(const s of rows){
      assert.equal(s.original,s.group.original+(key==='fo'?' '+['I','II','III'][Number(s.date.slice(0,4))-2016]:''));
      assert.ok(render(s.href).includes('沿用发行套名'));
      if(s.motif)assert.ok(render(s.group.href).includes('class="stamp-variant">'+s.motif+'<'));
    }
  }
  assert.equal(clothing.find(d=>d.id==='dz-2087').names[0].text,'Caftan');
  assert.equal(clothing.find(d=>d.id==='ru-tve').names[0].text,'Мужская шляпа');
  assert.equal(stamp('pe-pallas').original,'Pallas');
  assert.equal(stamp('pe-shacshas').original,'Shacshas');
  assert.equal(stamp('bycraft-901').title,stamp('bycraft-902').title);
  assert.equal(stamp('bycraft-947').title,'十字绣');
  assert.match(render(stamp('bycraft-947').href),/白俄罗斯邮政电子目录、发行说明第 505 号/);
  assert.match(stamp('ru-tve').original,/Тверская губерния. Мужская шляпа. 2-я половина XIX в/);
  assert.match(stamp('ua-2141').reference,/odyag-kuban$/);
});

test('白俄罗斯官网目录按发行日期区分重号，1995 年三枚保留编年目录依据',()=>{
  const by=stamps.filter(s=>s.group.code==='112');
  const local=n=>by.find(s=>s.number==='№ '+n);
  assert.equal(by.length,53);
  for(const s of by){
    const early=s.date.startsWith('1995');
    assert.equal(s.names[0].lang,'ru');
    assert.equal(s.names[0].text,s.original);
    assert.equal(new URL(s.numberSource.url).hostname,early?'philately.by':'belpost.by');
    assert.ok(render(s.href).includes(s.numberSource.url));
  }
  assert.match(local(160).numberSource.url,/\/734$/);
  assert.equal(local(163).format,'无齿小型张 № 12');
  assert.equal(local(1417).original,'Колядки');
  assert.equal(local(947).original,'Вышивка крестом');
  assert.match(render(local(947).href),/Decorative Applied Art - Embroidery/);
  assert.equal(local(1064).title,'布偶');
  assert.match(render(local(1064).href),/EUROPA 2015 - Old toys/);
});

test('WNS 各枚独立著录，可从编号打开题名、面值和登记簿',async()=>{
  const records=JSON.parse(await readFile('public/library/stamps/wns-records.json','utf8'));
  assert.deepEqual(Object.keys(records).sort(),stamps.flatMap(s=>s.wns||[]).sort());
  for(const s of stamps.filter(row=>row.wns)){
    const html=render(s.href);
    assert.equal(html.match(/class="wns-trigger"/g).length,s.wns.length);
    for(const code of s.wns){
      const id='wns-'+code.replace('.','-');
      assert.ok(html.includes('aria-controls="'+id+'"'));
      assert.ok(html.includes('id="'+id+'" popover="auto"'));
      const row=records[code];
      assert.ok(row.Subject&&row.Denomination&&row['Issuing authority']);
      if(code.startsWith('BY')){
        assert.equal(row['Issuing date'],code==='BY011.2002'?'2002-02-01':s.date);
        if(s.id.startsWith('bygames-')){
          assert.equal(row.Denomination,'P');
          assert.equal(s.value,'M');
          assert.match(html,/WNS登记为P/);
        }else assert.equal(row.Denomination.split(' ')[0],s.value.split(' ').at(-1));
      }
    }
  }
});

test('白俄罗斯普通票选录、套票成员与不同年份的同题关联',async()=>{
  const by=id=>stamps.find(s=>s.id===id);
  for(const id of ['bygames-1498','bycraft-709','bycraft-1065']){
    const group=by(id).group;
    assert.equal(group.setSize,2);
    assert.equal(stamps.filter(s=>s.group===group).length,2);
  }
  assert.equal(stamps.filter(s=>s.group.id==='by4').length,12);
  assert.match(render(by('bydance-409').href),/stamp=bydance-1541/);
  assert.match(render(by('byfest-1418').href),/stamp=byfest-393/);
  assert.equal(by('bydance-506').date,'2003-06-02');
  assert.equal(by('bydance-455').date,'2002-02-12');
  for(const [id,min] of [['bydance-1541',2500],['bygames-1498',2600],['by-920',950],['bycraft-1009',1050]]){
    const m=await sharp('public'+by(id).cover).metadata();
    assert.ok(m.hasAlpha&&Math.max(m.width,m.height)>=min);
  }
});

test('多辑套票共享上级目录，自治区按地区和年份排列并保留单套档案',async()=>{
  const {families,familyFor}=await import('../public/library/stamps/families.js');
  for(const f of families){
    const page=render(topic+'&family='+f.id);
    const members=series.filter(g=>familyFor(g)===f);
    assert.equal(members.length,f.keys.length,f.id);
    for(const g of members){
      assert.ok(page.includes(g.href));
      assert.ok(render(g.href).includes('&amp;family='+f.id));
    }
  }
  const page=render(topic+'&family=regions');
  assert.ok(page.indexOf('series=xz116')<page.indexOf('series=xz2025'));
  assert.equal((page.match(/class="stamp-series-card"/g)||[]).length,14);
  assert.match(render(topic+'&series=nx29'),/series=nx2008/);
  assert.equal(stamps.filter(s=>familyFor(s.group)?.id==='regions').length,40);
});
test('WNS 可独立按任意字段匹配，序号不与年份混用',async()=>{
  const {matchWns}=await import('../public/library/authority-view.js');
  const match=q=>matchWns('VN028.2019','VN028.2019 越南民族服装 VIETNAMESE NATIONAL COSTUME',q);
  assert.ok(match(['VN','28','2019','民族 服装']));
  assert.ok(match(['','028','','']));
  assert.ok(match(['','','2019','NATIONAL']));
  assert.ok(!match(['','019','','']));
  assert.ok(!match(['BY','','','']));
});

test('立陶宛少数民族邮票保留首发双枚套票、后续五次发行及 LIMIS 馆藏号',async()=>{
  const {familyFor}=await import('../public/library/stamps/families.js');
  const rows=stamps.filter(s=>familyFor(s.group)?.id==='lt');
  assert.deepEqual(rows.map(s=>s.number),['LT014.2014','LT015.2014','LT023.2017','LT014.2018','LT016.2019','LT021.2020','LT011.2021']);
  assert.equal(rows.filter(s=>s.group.setKey==='LT014.2014').length,2);
  for(const s of rows){
    assert.ok(s.names.some(n=>n.lang==='lt'));
    assert.ok(render(s.href).includes(s.scanSource.url));
    const meta=await sharp('public'+s.cover).metadata();
    assert.ok(meta.hasAlpha&&meta.height>=700);
  }
  const stamp=rows[5],html=render(stamp.href);
  assert.match(html,/VDKM S 32772\/1/);
  assert.match(html,/805446\/625459470/);
  assert.match(html,/116.*#page=9/);
  assert.match(html,/Baltarusiai/);
  const {buildRelations}=await import('../public/library/relations.js');
  const graph=buildRelations({data:{records:[]}});
  for(const link of ['#/research/item/vdkm','#/research/item/limis']){
    assert.ok(graph.get(stamp.href).edges.some(e=>e.href===link));
    assert.ok(graph.get(link).edges.some(e=>e.href===stamp.href));
  }
});

test('单票和地区首日封将分类与立陶宛民族志区域分别嵌套',async()=>{
  const {sheetRegions,postalIssues}=await import('../public/library/lt-postal.js');
  function check(href,region,category){
    const header=render(href).split('</header>')[0].split('class="mp-asset-links">').at(-1);
    const chains=[...header.matchAll(/data-title-path>(.*?)<\/span>/g)].map(m=>m[1]);
    assert.equal(chains.length,2,href);
    assert.ok(chains[0].includes('>影像</a>')&&chains[0].includes('>'+category+'</a>'));
    assert.ok(chains[1].includes('href="#/region/world-440">立陶宛</a><a '));
    assert.ok(chains[1].endsWith('href="'+region.href+'">'+region.name+'</a>'));
    assert.equal(header.match(/>立陶宛<\/a>/g).length,1);
  }
  for(const r of sheetRegions)check(r.stamp,r,'民族服饰邮票');
  for(const c of postalIssues)for(const r of c.districts)check(c.href,r,'首日封');
});

test('民族志区域年首日封只列正面，贴票按小全张顺序分别关联五个区域',async()=>{
  const {coverHref,sheetHref,sheetRegions}=await import('../public/library/lt-postal.js');
  const {cardSets}=await import('../public/library/card-catalog.js');
  const card=cardSets.find(s=>s.href===coverHref);
  assert.deepEqual(card.images.map(p=>p.id),['front']);
  assert.deepEqual(card.faces[0].backs,[]);
  const {fdcHref,cardsHref}=await import('../public/library/image-navigation.js');
  const legacy=cardsHref+'&category=postcards&set=postcard-lt-2015';
  assert.equal(card.category.id,'first-day-covers');
  assert.ok(render(fdcHref).includes(coverHref));
  const {imageCatalog}=await import('../public/library/image-library.js');
  const coverRows=imageCatalog({records:[]}).rows.filter(r=>r.href===coverHref);
  assert.deepEqual(coverRows.map(r=>[r.source,r.titlePath]),[['first-day-covers',['首日封']]]);
  for(const route of [cardsHref,cardsHref+'&category=postcards']){
    assert.ok(!render(route).includes(coverHref)&&!render(route).includes(legacy));
  }
  const page=render(coverHref);
  assert.equal(render(legacy),page);
  assert.ok(page.includes(fdcHref.replaceAll('&','&amp;'))&&!page.includes('category=postcards'));
  const plate=render(sheetHref);
  assert.equal(plate,page);
  assert.ok(!plate.includes(sheetHref));
  const other=render(topic+'&series=set-lt014-2014');
  assert.equal(other.match(/data-plate-zoom/g).length,2);
  const grid=other.split('class="plate-sheet">')[1].split('</section>')[0];
  assert.doesNotMatch(grid.replace(/<[^>]*>/g,''),/LT01[45]\.2014|LTL|WNS|<b>/);
  const cn=render(topic+'&series=cn');
  assert.equal(cn.match(/data-plate-zoom/g).length,56);
  assert.doesNotMatch(cn,/<h2>1999-11 J|class="plate-caption"><b>/);
  assert.match(page,/VDKM S 26337\/2/);
  const strip=page.split('class="postal-strip">')[1].split('</section>')[0];
  assert.equal(strip.match(/<img /g).length,5);
  assert.deepEqual(sheetRegions.map(r=>r.lt),['Mažoji Lietuva','Žemaitija','Aukštaitija','Suvalkija','Dzūkija']);
  assert.ok(render(topic).includes(coverHref)&&!render(topic).includes(sheetHref));
  const preview=render(sheetRegions[0].stamp).split('class="fdc-preview">')[1].split('</a>')[0];
  assert.match(preview,/190000007173280\/false/);
  assert.ok(preview.includes(card.images[0].original));
  assert.ok(sheetRegions.every(r=>preview.includes(r.image)));
  for(const [i,r] of sheetRegions.entries()){
    const stamp=stamps.find(s=>s.href===r.stamp);
    assert.equal(stamp.number,'LT0'+(20+i)+'.2015');
    assert.equal(stamp.group.href,coverHref);
    assert.equal(stamp.cover,r.image);
    assert.ok(strip.includes(r.image)&&strip.includes(r.stamp)&&strip.includes(r.href));
    assert.ok(render(stamp.href).includes(coverHref)&&render(stamp.href).includes(r.href));
  }
});

test('波罗的海歌舞庆典只纳入可见服饰的七枚票，保留原始届次与馆藏来源',async()=>{
  const {stampLinksFor,stampKeywords}=await import('../public/library/stamps/heritage.js');
  const {plates,project}=stampLinksFor('00087');
  assert.equal(project.heading,'相关邮票');
  assert.ok(stampKeywords('00087').includes('歌唱节'));
  assert.deepEqual(plates.map(s=>s.number||s.original),['LV016.2013','LV017.2013','LT016.2014','Dziesma','Deja','LT011.2024','LT012.2024']);
  assert.equal(plates[0].registeredTitle,'XXV Dance and XV Song Festivals');
  assert.match(render(plates[0].href),/届次对调/);
  assert.equal(plates[2].holding,'VDKM S 25636');
  assert.match(render(plates[2].href),/805446\/190000003860897/);
  assert.equal(plates[6].group.setSize,4);
});

test('立陶宛邮政首日封逐件保留原题、正面和来源，已有六枚单票可往返',async()=>{
  const {postalIssues}=await import('../public/library/lt-postal.js');
  const {fdcHref}=await import('../public/library/image-navigation.js');
  const shelf=render(fdcHref);
  assert.equal(new Set(postalIssues.map(c=>c.href)).size,9);
  assert.equal(new Set(postalIssues.map(c=>c.scansByFace[0].original)).size,9);
  assert.equal(postalIssues.flatMap(c=>c.numbers).length,6);
  for(const c of postalIssues){
    assert.ok(shelf.includes(c.href));
    const page=render(c.href);
    assert.ok(page.includes(c.year)&&page.includes(c.source)&&page.includes(c.scansByFace[0].original));
    assert.ok(!page.includes('VDKM S 26337/2'));
    for(const n of c.numbers){
      const s=stamps.find(s=>s.number===n);
      assert.equal(s.date,c.year);
      assert.ok(page.includes(s.href)&&render(s.href).includes(c.href));
    }
  }
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,openSync,readSync,closeSync} from 'node:fs';
import {createAssetItems,createAssetPreview,assetHref,renderBookshelf} from '../public/library/asset-preview.js';
const read=file=>JSON.parse(readFileSync(new URL('../'+file,import.meta.url),'utf8'));
import data from './fixtures/library-data.mjs';
const seed=read('seed/records.json');
const items=createAssetItems(data);

test('贡献列表可打开尚未添加媒体或来源的文字条目',()=>{
  const record={id:'WW-L-TEXT-ONLY',title:'针法记录',record_type:'object',media:[]};
  const preview=createAssetPreview({...data,records:[record]});
  assert.match(preview.render('asset:'+record.id),/<h1>针法记录<\/h1>/);
});

test('资料展示引用项目档案，覆盖现有资料形式和套装部件',()=>{
  assert.deepEqual(data.records.map(row=>row.id),seed.records.map(row=>row.id));
  assert.deepEqual(new Set(items.map(row=>row.kind)),new Set(['models','images','drawings','nodes','books']));
  assert.equal(new Set(items.map(row=>row.id)).size,items.length);
  assert.equal(items.filter(row=>row.kind==='models'&&row.record.record_type==='ensemble').length,3);
  assert.equal(items.filter(row=>row.kind==='models'&&row.record.parent_id==='WW-MOS-001'&&row.record.record_type==='component').length,3);
  const nodes=items.filter(row=>row.kind==='nodes');
  // 发辫不再是顶层卡片，它收在「发型」父卡片下面；顶层只剩「发型」这一张。
  const hair=nodes.find(row=>row.id==='node-hair');
  assert.equal(hair.title,'发型');
  assert.equal(nodes.some(row=>row.id==='node-braids'),false);
  const families=hair.children.find(row=>row.id==='node-braids').families;
  assert.ok(families.some(f=>f.style==='wreath')&&families.some(f=>f.id==='node-bun'));
  const crown=data.nodes.filter(v=>v.parameters?.['辫半宽 / m']!=null).map(v=>v.id);
  crown.splice(crown.indexOf('double-yak')+1,0,'double-mosuo');
  assert.deepEqual(families.find(f=>f.style==='crown').variants.map(v=>v.id),crown);
  const hats=data.nodes.filter(row=>row.group==='hats');
  assert.deepEqual(hats.map(hat=>hat.id),['yi-adu-hat','yi-liberation-cap-plain','lhasa-black-hat','fez','povoynik','beret','doctorate','yuden','buryat-tassel','simuna-hat','fur-hat','birzai-felt','manchu-warm','mongol-warm','jobawi']);
  const summary=nodes.find(row=>row.id==='node-hats');
  assert.equal(summary.title,'帽子');
  assert.equal(summary.families,undefined);
  assert.deepEqual(summary.children.map(row=>row.id),hats.map(row=>'node-'+row.id));
  for(const hat of hats){
    const row=nodes.find(item=>item.id==='node-'+hat.id);
    assert.equal(row.group,'hats');
    assert.equal(row.cover,hat.image);
  }
  const ungrouped=data.nodes.filter(row=>!row.group&&row.parameters?.['辫半宽 / m']==null);
  assert.deepEqual(nodes.filter(row=>!row.group&&!row.families&&!row.children).map(row=>row.id),ungrouped.map(row=>'node-'+row.id));
  const preview=createAssetPreview(data);
  for(const family of families){
    assert.ok(preview.render('asset:node-braids').includes(assetHref(family.id)));
    assert.match(preview.render('asset:'+family.id),/data-braid/);
    for(const variant of family.variants){
      assert.match(preview.render('asset:node-'+variant.id),/data-braid/);
      assert.ok(existsSync(new URL('../public/assets/node-styles/previews/'+variant.id+'.webp',import.meta.url)),variant.id);
    }
  }
});

test('节点样式汇总页展示帽子子卡片，子详情与直接链接保持可用',()=>{
  const hats=data.nodes.filter(row=>row.group==='hats');
  const preview=createAssetPreview(data);
  const gallery=preview.render('assets','nodes');
  assert.ok(gallery.includes(assetHref('node-hats')));
  assert.ok(gallery.includes(assetHref('node-hair')));
  assert.match(gallery,/帽子/);
  for(const hat of hats)assert.equal(gallery.includes(assetHref('node-'+hat.id)),false,hat.id);

  // 发辫收在「发型」下面，汇总页不再直出；但旧链接必须继续可用。
  assert.equal(gallery.includes(assetHref('node-braids')),false);
  assert.match(preview.render('asset:node-braids'),/<h1>发辫<\/h1>/);
  assert.ok(preview.render('asset:node-hair').includes(assetHref('node-braids')));

  const summary=preview.render('asset:node-hats');
  assert.match(summary,/<h1>帽子<\/h1>/);
  for(const hat of hats){
    assert.ok(summary.includes(assetHref('node-'+hat.id)),hat.id);
    assert.ok(summary.includes(`src="${hat.image}"`),hat.id);
    const detail=preview.render('asset:node-'+hat.id);
    if(hat.id==='yi-adu-hat'){
      assert.match(detail,/<h1>圆盘八方帽<\/h1>/);
      assert.match(detail,/data-adu-stage/);
      for(const ext of ['glb','json'])assert.ok(detail.includes(`data-adu-download="${ext}"`));
      continue;
    }
    if(hat.id==='povoynik'){
      assert.match(detail,/data-sar-node="povoynik"/);
      assert.match(detail,/data-sar-download="glb"/);
      continue;
    }
    if(hat.id==='fez'){
      assert.match(detail,/<h1>菲兹帽 <small lang="en">Fez<\/small><\/h1>/);
      assert.match(detail,/data-portrait/);
      for(const ext of ['glb','json'])assert.ok(detail.includes(`data-fez-download="${ext}"`));
      continue;
    }
    assert.match(detail,new RegExp(`<h1>${(hat.id==='buryat-tassel'?'红缨角帽':hat.label).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}</h1>`),hat.id);
    if(hat.model){
      assert.match(detail,/data-view-mode="model"/,hat.id);
      assert.match(detail,/data-expand-media="model"/,hat.id);
      assert.ok(detail.includes(`href="/assets/models/${hat.model}.glb" download`),hat.id);
    }
    if(hat.recipe)assert.ok(detail.includes(`href="${hat.recipe}" download`),hat.id);
    else if(hat.id==='fur-hat'){
      assert.match(detail,/data-fur-download="glb"/);
      assert.match(detail,/data-fur-download="json"/);
      assert.ok(detail.includes('#/asset/images-WW-RO-STOMFF-2065?ref=node-fur-hat'));
    }
    else if(hat.id==='birzai-felt'){
      assert.match(detail,/data-birzai-download="glb"/);
      assert.match(detail,/data-birzai-download="json"/);
      assert.match(detail,/#\/asset\/WW-4DC-LT-FIG-15/);
    }
    else if(hat.id==='simuna-hat')assert.match(detail,/data-save="glb"/);
    else if(['manchu-warm','mongol-warm','jobawi'].includes(hat.id))assert.match(detail,/data-warm-download/);
    else assert.match(detail,/data-buryat-download/);
  }
});

test('封面图、图纸和配方都解析到项目真实文件',()=>{
  for(const row of items){
    if(row.kind==='books'&&!row.cover)continue;
    assert.match(row.cover,/^\/assets\//);
    assert.ok(existsSync(new URL('../public'+row.cover,import.meta.url)),row.cover);
    if(row.entry?.recipe)assert.ok(existsSync(new URL('../public'+row.entry.recipe,import.meta.url)));
    assert.ok(assetHref(row.id).startsWith('#/asset/'));
  }
});

test('图书形式标签将记录归入图书与文献书架，不进入影像',()=>{
  const book=read('public/library/patterns.json')[0];
  const archive={...data,records:[...data.records,{...book,_bookFormatIds:['book-format-illustrated']}]};
  const rows=createAssetItems(archive);
  assert.equal(rows.filter(row=>row.record?.id===book.id).length,1);
  assert.equal(rows.find(row=>row.id===book.id)?.kind,'books');
  assert.ok(existsSync(new URL('../public'+rows.find(row=>row.id===book.id).cover,import.meta.url)));
  const preview=createAssetPreview(archive);
  const shelf=renderBookshelf(rows.filter(row=>row.kind==='books'));
  assert.match(shelf,/href="#\/asset\/WW-BIB-HQS-2021"/);
  assert.match(preview.render('asset:'+book.id),/中国经典纹样图鉴/);
});

test('服饰资料库全部页以方块链接到各次级栏目',()=>{
  const preview=createAssetPreview(data);
  const html=preview.render('assets');
  assert.deepEqual([...html.matchAll(/href="([^"]+)"/g)].map(match=>match[1]),
    ['#/atlas',...['models','images','motifs','colors','nodes'].map(key=>'#/assets?type='+key),'#/relations']);
  assert.doesNotMatch(html,/<h2|data-toc-title|ap-card-grid/);
  assert.match(preview.render('assets','nodes'),/href="#\/asset\/node-hair"/);
});

test('纹样正文链接指向现有条目，保留较长名称和原文', () => {
  const records = read('public/library/patterns.json');
  const preview = createAssetPreview({...data, records});
  const example = records.find(record => record.title === '八达晕纹');
  const html = preview.render('asset:' + example.id);
  for (const name of ['龟背纹', '回纹', '锁子纹']) {
    const target = records.find(record => record.title === name);
    assert.ok(html.includes(`<a class="wiki-link" href="${assetHref(target.id)}">${name}</a>`));
    assert.match(preview.render('asset:' + target.id), new RegExp(`<h1>${name}</h1>`));
  }
  const coin = records.find(record => record.title === '钱纹');
  assert.ok(html.includes(`<a class="wiki-link" href="${assetHref(coin.id)}">古钱纹</a>`));
  assert.ok(!html.includes(`<a class="wiki-link" href="${assetHref(example.id)}">`));

  const cloud = records.find(record => record.title === '云纹');
  const cloudThunder = records.find(record => record.title === '云雷纹');
  const sample = {...example, pattern_text:[{heading:'结构', paragraphs:['<云雷纹>和云纹']}]};
  const overlap = createAssetPreview({...data, records:[sample, cloud, cloudThunder]});
  assert.ok(overlap.render('asset:' + sample.id).includes(
    `&lt;<a class="wiki-link" href="${assetHref(cloudThunder.id)}">云雷纹</a>&gt;和<a class="wiki-link" href="${assetHref(cloud.id)}">云纹</a>`
  ));
});

test('三维可用状态匹配文件魔数，兼容LFS指针和真实GLB',()=>{
  let available=0;
  for(const row of Object.values(data.assets)){
    const file=new URL('../public/assets/models/'+row.model+'.glb',import.meta.url);
    const descriptor=openSync(file,'r'),header=Buffer.alloc(4);
    try{readSync(descriptor,header,0,4,0);}finally{closeSync(descriptor);}
    assert.equal(row.modelAvailable,header.toString()==='glTF');
    if(row.modelAvailable)available++;
  }
  assert.ok(available>0);
  assert.equal(data.assets['WW-BASIC-006'].modelAvailable,true);
});

test('资产详情使用右下角放大图标和统一全屏层，不再输出旧式完整图片链接',()=>{
  const preview=createAssetPreview(data);
  const model=preview.render('asset:WW-BASIC-000');
  assert.match(model,/class="ap-expand"/);
  assert.match(model,/data-expand-media="model"/);
  assert.match(model,/class="ap-lightbox"/);
  assert.match(model,/data-lightbox-stage/);
  assert.match(model,/data-reset-view/);
  assert.equal((model.match(/id="motion-mode"/g)||[]).length,1,"全屏复用同一组动作控件");
  assert.doesNotMatch(model,/打开完整图片/);

  const still=preview.render('asset:images-WW-MOS-001');
  assert.match(still,/data-expand-media="image"/);
  assert.doesNotMatch(still,/ap-main-image"[^>]*button/);
  assert.doesNotMatch(still,/打开完整图片/);
});

test('图书形式标签使用研究资料的完整路径并标出当前书名',()=>{
  const record={id:'book-example',category:'其他',title:'中国经典纹样图鉴',_bookFormatIds:['book-format-illustrated'],media:[]};
  const preview=createAssetPreview({...data,records:[...data.records,record]});
  const trail=preview.render('asset:'+record.id).match(/<nav class="rm-breadcrumb"[^>]*>.*?<\/nav>/s)?.[0];
  assert.ok(trail);
  assert.match(trail,/href="#\/research">研究资料<\/a>.*href="#\/research\/books">图书与文献<\/a>.*aria-current="page">《中国经典纹样图鉴》<\/span>/);
});
test('绑带归集腰带、海贝和诺斯头环，腿套保留独立入口',()=>{
  const preview=createAssetPreview(data);
  const gallery=preview.render('assets','nodes');
  assert.ok(gallery.includes(assetHref('node-headbands')));
  assert.ok(gallery.includes(assetHref('node-leg-warmers')));
  const headbands=preview.render('asset:node-headbands');
  assert.match(headbands,/绑带：头带，发带，腰带等/);
  assert.match(preview.render('asset:node-waist-band'),/data-waist-editor/);
  assert.match(preview.render('asset:WW-MOS-001-C02'),/编辑白色腰带/);
  for(const id of ['node-shell-band','node-norse-band','node-waist-band']){
    assert.ok(headbands.includes(assetHref(id)));
    assert.ok(!gallery.includes(assetHref(id)));
  }
  assert.match(preview.render('asset:node-norse-band'),/羊毛/);
  assert.match(preview.render('asset:node-leg-warmers'),/下摆/);
});

test('书源纹样在首页只展示总目，详情可回到总目并访问来源书',()=>{
  const records=[
    {id:'WW-PAT-001',title:'八达晕纹',category:'纹样',source:{record_id:'WW-BIB-HQS-2021'},media:[{role:'source',path:'/sample.jpg'}]},
    {id:'WW-LSYI-P018-03',title:'纹饰局部',category:'纹样',source:{record_id:'WW-BIB-LSYZWWTP-2026'},media:[{role:'source',path:'/sample2.jpg'}]}
  ];
  const preview=createAssetPreview({...data,records});
  const home=preview.render('assets','motifs');
  assert.doesNotMatch(home,/八达晕纹|纹饰局部/);
  for(const [i,r] of records.entries()){
    const id=['WW-PAT-CN-CLASSIC-ATLAS','WW-PAT-CN-LIANGSHAN-YI'][i];
    assert.ok(home.includes('#/asset/'+id));
    const page=preview.render('asset:'+id);
    assert.ok(page.includes('#/asset/'+r.source.record_id));
    const group=id+'-FRONT';
    if(i===1){
      assert.ok(page.includes('#/asset/'+group));
      assert.ok(!page.includes('#/asset/images-'+r.id));
      assert.ok(preview.render('asset:images-'+r.id).includes('#/asset/'+group));
    }
    assert.ok((i===1?preview.render('asset:'+group):page).includes('#/asset/images-'+r.id));
    assert.ok(!page.includes(records[1-i].title));
    assert.ok(preview.render('asset:images-'+r.id).includes('#/asset/'+id));
  }
});

test('布里亚特和爱沙尼亚节点共用详情页标题、下载和参数布局',async()=>{
  const {buryatEditors}=await import('../public/library/buryat-page.js');
  const {estonianEditors}=await import('../public/library/estonian-page.js');
  for(const [id,editor] of [...buryatEditors,...estonianEditors]){
    const html=editor.page();
    assert.match(html,/<header class="ap-detail-heading">.*ap-download-menu.*="glb".*="json".*<\/header>/,id);
    assert.match(html,/class="shell-band-editor outfit-editor"><div class="ap-stage"/,id);
    assert.ok(html.includes(`data-ai-section="node-${id}:notes"`),id);
  }
});

test('雨袍的多文种字段只展示名称，字典与书目注号归入出处',async()=>{
  const {buryatEditors}=await import('../public/library/buryat-page.js');
  const html=new Map(buryatEditors).get('chaobu').page();
  const facts=html.match(/<dl class="ich-facts">([\s\S]*?)<\/dl>/)[1];
  assert.match(facts,/ᠴᠤᠪᠠ.*цув/);
  assert.match(facts,/суба/);
  assert.doesNotMatch(facts,/·|<a |注 51|布里亚特民族服装/);
  assert.match(html,/形制与出处[\s\S]*mongoltoli.mn[\s\S]*WW-BIB-SU-BNK-1987.*注 51/);
});

test('模型库展示西穆纳整套、参考影像与可编辑部件，沿用节点地址',()=>{
  const record={id:'WW-EST-002',title:'Simuna',media:[{role:'source',path:'/source.webp'}]};
  const preview=createAssetPreview({...data,records:[...data.records,record]});
  const html=preview.render('assets','models');
  assert.ok(html.includes('href="#/asset/node-simuna"'));
  assert.equal(html.match(/<h2>(.*?)<\/h2>/)?.[1],'西穆纳女装（Simuna）');
  assert.equal(html.match(/<h2>西穆纳女装/g)?.length,1);
  assert.ok(html.includes('src="/source.webp"'));
  for(const key of ['simuna-hat','simuna-braid','simuna-apron','simuna-beads','kaised','kirivoo','estonian-skirt']){
    assert.ok(html.includes('href="#/asset/node-'+key+'"'),key);
  }
});

test('中国经典纹样图鉴优先用兔纹作总目封面，缺图时回退到有图子项',()=>{
  const records=['001','062'].map(n=>({id:'WW-PAT-'+n,title:n==='062'?'兔纹':'八达晕纹',category:'纹样',
    source:{record_id:'WW-BIB-HQS-2021'},media:[{role:'source',path:'/pattern-'+n+'.jpg'}]}));
  const render=()=>createAssetPreview({...data,records}).render('assets','motifs');
  assert.match(render(),/pattern-062\.jpg/);
  records.pop();
  assert.match(render(),/pattern-001\.jpg/);
});

test('织纹腰带旧链接与预设共用独立编辑器，两款裙装共用腰带参数',()=>{
  const preview=createAssetPreview(data);
  for(const html of [
    preview.render('asset:node-kirivoo'),
    preview.render('asset:node-waist-band','all',new URLSearchParams('preset=kirivoo'))
  ]){
    assert.match(html,/data-waist-editor/);
    assert.match(html,/value="kirivoo" selected/);
    assert.match(html,/node-kirivoo:notes/);
    assert.doesNotMatch(html,/data-fabric|data-leather|data-est-stage/);
  }
  for(const id of ['kiutkuub','estonian-skirt']){
    const html=preview.render('asset:node-'+id);
    assert.match(html,/data-belt-fields/);
    assert.match(html,/name="thread"/);
    assert.match(html,/name="wraps"/);
  }
  assert.doesNotMatch(preview.render('asset:node-ethnic-accessories'),/href="#\/asset\/node-kirivoo"/);
});

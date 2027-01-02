import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {buildRelations} from '../public/library/relations.js';
import {mek} from '../public/library/mek-berlin.js';
import {researchEntryHref} from '../public/library/research-routes.js';
import data from './fixtures/library-data.mjs';
import {addDollRecords} from '../lib/mek-dolls.mjs';
import {dollTagHref} from '../public/library/doll-tags.js';
import {bookmarkChains} from '../public/library/bookmark-tags.js';
import {placeTags,findTags} from '../public/library/place-tags.js';
import {applyEntryTags} from '../public/library/entry-tags.js';
import {paperSheets} from '../lib/paper-sheets.mjs';
import {deriveLibrary,LIBRARY_KEYS} from '../public/library/library-store.js';
import {LIBRARY_TAGS} from '../public/library/tag-vocabulary.js';
import {imageLibrary,recordImages} from '../public/library/image-library.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {imageLibraryHref,stampsHref,dollsHref,paperDollsHref} from '../public/library/image-navigation.js';
import {dollGroups,dollHref,dollKinds,dollKind} from '../public/library/doll-directory.js';
import {stickerBooks} from '../public/library/stickers/books.js';
import {paperDollBooks} from '../public/library/paper-doll-books.js';
import {bookPlates,byId,people,players,slot,pageHref,pieceKind} from '../public/library/stickers/plates.js';
import {portraitScene,portraitGroup,coverCast} from '../public/library/stickers/portraits.js';
import {checkedPage,scene,playPiece,photoScene} from '../public/library/stickers/model.js';
import {connectAlbum} from '../public/library/stickers/catalog.js';
import {includeTextileBooks} from '../public/library/textile-books.js';

const db={records:[...stickerBooks,paperDollBooks.find(book=>book.id==='WW-BIB-PCE-1934')]};
includeTextileBooks(db);
const books=db.records.map(record=>({record,id:record.id,title:record.title,cover:record.media[0].path}));
addDollRecords(db);
const render=href=>plain(imageLibrary(db,new URLSearchParams(href.split('?')[1]),books).html);
const neprajz=db.records.filter(r=>r.collection_id==='neprajz-dolls');
const products=db.records.filter(r=>r.collection_id==='doll-catalogs');
const dollIds=[549322,549323,549324,549325,516627,516628,2004161,1512117,3247455,1515933,549062,538517,548756,1611581,1578689,572073].map(id=>'WW-MEK-'+id);
const others=['WW-DOLL-JP-FURISODE','WW-DOLL-JP-HAORI','WW-DOLL-PH-SIQUIJOR','WW-AM-2001-25-960'];
const plain=html=>html.replaceAll('&quot;','"').replaceAll('&amp;','&');

test('重复补入人偶保留人工校订和旧分类的归属',()=>{
  const saved={id:dollIds[0],revision:2,title:'校订题名'};
  const other={records:[saved]};
  addDollRecords(other);
  addDollRecords(other);
  assert.equal(other.records.length,dollIds.length+others.length+products.length+paperSheets().length+1+45+neprajz.length);
  assert.equal(other.records[0],saved);
  assert.equal(dollKind({museumObject:{topic:'dolls',type:'萨米服饰人偶'}}).id,'souvenir');
  assert.equal(dollKind({museumObject:{topic:'dolls',type:'换装纸偶'}}).id,'paper');
});

test('影像、邮票、纸偶、人偶共用栏目导航，各自只选中一个栏目',()=>{
  const tabs=[imageLibraryHref,stampsHref,dollsHref,paperDollsHref];
  for(const href of tabs){
    const nav=render(href).match(/<nav class="image-tabs".*?<\/nav>/s)[0];
    for(const item of tabs)assert.ok(nav.includes('href="'+item+'"'));
    assert.match(nav,/>邮票<\/a>/);
    assert.doesNotMatch(nav,/民族服饰邮票/);
    assert.equal(nav.match(/aria-current/g).length,1);
    assert.ok(nav.includes('href="'+href+'" aria-current="page"'));
  }
});

test('纸偶和人偶各有入口与筛选项，旧纸偶链接仍指向原分组',()=>{
  const paper=render(paperDollsHref),dolls=render(dollsHref);
  for(const [i,id] of dollIds.entries()){
    const record=db.records.find(r=>r.id===id);
    assert.equal(record.category,'图像');
    assert.ok(record.media[0].path.startsWith('/assets/research/mek-berlin/dolls/'));
    const detail=i<4?render(dollHref(dollKind(record))):dolls;
    assert.ok(detail.includes('href="#/asset/'+id+'"'));
    assert.ok(detail.includes('src="'+record.media[0].path+'"'));
    assert.equal(dolls.includes('href="#/asset/'+id+'"'),i>=4);
  }
  assert.doesNotMatch(paper+dolls,/馆藏人偶|柏林欧洲文化博物馆|search\.smb\.museum/);
  assert.doesNotMatch(paper,/旅行纪念品|Jenny|换装纸偶|data-doll-album|#\/asset\/WW-BIB-|&kind=paper/);
  assert.deepEqual([...paper.matchAll(/<h2 class="doll-cover" data-ip="([^"]+)"/g)].map(m=>m[1]),
    ['dolly','lettie','betty','perkins','world-traveler','little-americans','norske-bunader','bunad','popon','peasant-costumes','vanderpool','desdemona','mariette','kisekae','inge-maria','elfchen-hans-lutz','hildegard']);
  assert.doesNotMatch(dolls,/换装纸偶|data-doll-album|Dolly Dingle|Lettie Lane/);
  assert.ok(!mek.relatedLinks.some(link=>link.label==='馆藏人偶'));
  assert.equal(render(dollsHref+'&kind=unknown'),dolls);
  assert.equal(render(dollsHref+'&ip=%3Cscript%3E'),dolls);
  assert.equal(render(paperDollsHref+'&kind=souvenir'),paper);
  assert.equal(render(dollsHref+'&kind=paper'),paper);
  assert.equal(render(paperDollsHref+'&kind=paper'),paper);
  for(const group of dollGroups){
    const page=render(dollHref(group));
    const index=group.id==='jenny'?dolls:paper;
    assert.ok(index.includes('href="'+dollHref(group)+'"'));
    assert.equal(render(dollsHref+'&ip='+group.id),page);
    assert.equal(page.includes('data-doll-album'),!!group.albums);
    assert.doesNotMatch(page,/search\.smb\.museum|换装纸偶/);
    assert.ok(page.includes('value="'+dollHref(group)+'" selected'));
    for(const id of dollIds.slice(0,4))assert.equal(page.includes('#/asset/'+id),!!group.sheets?.some(s=>s.recordId===id));
    if(!group.paper)for(const id of group.books)assert.ok(index.includes('#/asset/'+id));
    for(const id of dollGroups.flatMap(row=>row.books))
      assert.equal(page.includes('#/asset/'+id),group.books.includes(id));
  }
});

test('纸偶系列中文标题保留外文原名和各自的收藏地址，单册标题直接打开图版',()=>{
  for(const group of dollGroups.filter(g=>g.paper)){
    const href=dollHref(group),html=render(href);
    const titles=[...html.matchAll(/<h1 class="doll-ip-title" data-paper-href="([^"]+)">([\s\S]*?)<\/h1>/g)];
    assert.equal(titles.length,1,group.id);
    assert.equal(titles[0][1],href);
    assert.match(titles[0][2],/\p{Script=Han}/u);
    assert.match(html,/class="doll-original"/);
    assert.doesNotMatch(html,/点人物换装|点名字看图版|收藏图版/);
    for(const album of group.albums||[])assert.ok(html.includes('href="'+album.href+'"'),album.key);
  }
  const popon=render(paperDollsHref+'&ip=popon');
  assert.match(popon,/换装娃娃波蓬<\/a><\/h1>/);
  assert.match(popon,/日本语|日语/);
  assert.match(popon,/きせかえ人形のポポンちゃん/);
});

test('图版、图册、馆图与工坊缩略图不强制铺白底',()=>{
  const targets={
    'library/doll-directory.css':['.doll-photos a img'],
    'library/bookcase.css':['.journal-dolls img'],
    'library/library.css':['.ap-paper-scan'],
    'library/node-detail.css':['.ap-paper-scan'],
    'library/wear-rail.css':['.fc-stock button','.wear-flying'],
    'library/lt-op-proof.css':['.lop-thumb svg'],
    'admin.css':['.bt-thumb-btn'],'research.css':['.site-collage-tile'],
    'experience/pattern/studio.css':['.mu-layer [data-pick] svg'],
    'experience/ribbon/editor.css':['.rb-ghost']
  };
  for(const [file,selectors] of Object.entries(targets)){
    const css=readFileSync(new URL('../public/'+file,import.meta.url),'utf8');
    for(const selector of selectors){
      const rules=[...css.matchAll(/([^{}]+)\{([^{}]+)\}/g)].filter(m=>m[1].trim().endsWith(selector));
      assert.ok(rules.length,selector);
      for(const rule of rules)assert.doesNotMatch(rule[2],/background(?:-color)?\s*:\s*(?:white|#fff(?:fff)?)\b/i,selector);
    }
  }
});

test('荷兰篇的多莉居中，十位旅伴分列两侧，玩偶宠物留在图集',()=>{
  const cast=coverCast('dolly',bookPlates);
  assert.equal(cast.length,11);
  const {page,doll}=cast[5];
  assert.equal(page.id,'holland');
  assert.equal(doll.id,'dolly');
  assert.deepEqual(portraitScene(page,doll).looks.dolly,{outfit:'costume',hat:'cap'});
  assert.equal(cast.filter(p=>p.doll.id==='dolly').length,1);
  assert.deepEqual(cast.filter(p=>p.doll!==doll).map(p=>p.doll.id),
    ['dalim','amul','beppo','hans','juan','zouave','hansie','mary','peggy','santa']);
});

test('旅行纪念品跨来源，实物分类和四个馆藏纸偶 IP 各自归档',()=>{
  const seen=new Set();
  const counts={souvenir:9+22+5+16+10+neprajz.length,costume:5+4+128+70+16+32+25+12+17+22+30+36+106+51+1+45,gifts:2,creative:9};
  for(const kind of [...dollKinds,...dollGroups.filter(g=>g.sheets)]){
    const page=render(dollHref(kind));
    assert.ok(page.includes('value="'+dollHref(kind)+'" selected'));
    assert.doesNotMatch(page,/data-doll-album|class="doll-books"/);
    const ids=[...page.matchAll(/href="#\/asset\/([^"]+)"/g)].map(m=>m[1]);
    if(kind.sheets)assert.deepEqual(ids,kind.sheets.map(s=>s.recordId));
    else assert.equal(ids.length,counts[kind.id]);
    assert.doesNotMatch(page,/mp-asset-links|class="doll-style"|doll-shortcuts/);
    if(!kind.sheets)assert.match(page,/class="doll-more"/);
    if(kind.id==='souvenir'){
      assert.match(page,/Peskinukke/);
      for(const id of ['WW-MEK-516627','WW-MEK-516628','WW-MEK-2004161',...others])assert.ok(ids.includes(id));
    }
    for(const id of ids){
      assert.ok(!seen.has(id));
      seen.add(id);
    }
  }
  assert.deepEqual(seen,new Set([...dollIds,...others,...neprajz.map(r=>r.id),...products.map(r=>r.id),'WW-GSM-39450',...db.records.filter(r=>r.collection_id==='swedish-dolls').map(r=>r.id)]));
});

test('按原目录著录，IP、目录国别和服饰文化区交叉筛选，不混入纸偶',async()=>{
  assert.equal(products.length,611);
  const preview=createAssetPreview({...data,records:db.records});
  const graph=buildRelations({data:structuredClone(db)});
  const ids=query=>[...render(dollsHref+'&'+query).matchAll(/href="#\/asset\/(WW-CAT-[^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(ids('country=美国&culture=中国&year=2012'),['WW-CAT-US-W3323']);
  assert.equal(ids('ip=miffy&catalog=usaburo').length,8);
  assert.equal(ids('ip=barbie&country=日本').length,0);
  assert.equal(ids('country=日本&kind=souvenir').length,10);
  assert.equal(ids('catalog=arctic-doll').length,22);
  assert.equal(ids('catalog=beskid').length,5);
  assert.equal(ids('catalog=suvenirny-promysel&culture=布里亚特人').length,1);
  assert.doesNotMatch(render(paperDollsHref),/WW-CAT-|Arctic Doll/);
  assert.equal(new Set(products.map(r=>r.id)).size,products.length);
  for(const record of products){
    const {id,media:[photo],museumObject:{catalog,model},source}=record;
    const page=plain(preview.render('asset:'+id));
    for(const value of [source.site,source.url,photo.originalUrl,catalog.country,model].filter(Boolean))
      assert.ok(page.includes(value),id+' 缺 '+value);
    if(/^WW-CAT-(FI|RU|US)-/.test(id)){
      assert.ok(record.title&&source.title.includes(record.title));
      assert.ok(page.includes(source.title));
    }else if(/^WW-CAT-(OKI|SET|KNK)-/.test(id))assert.ok(page.includes(source.title),id);
    else assert.equal(record.title,source.title);
    assert.doesNotMatch(page,/馆藏机构|入藏编号|馆方题名/);
    const {width,height}=await sharp('public'+photo.path).metadata();
    assert.deepEqual([width,height],[photo.width,photo.height]);
    for(const key of ['catalog='+catalog.id,...(catalog.ip?['ip='+catalog.ip]:[])]){
      const group=dollsHref+'&'+key,asset='#/asset/'+id;
      assert.ok(graph.get(group).edges.some(e=>e.href===asset));
      assert.ok(graph.get(asset).edges.some(e=>e.href===group));
    }
  }
  const polish=preview.render('asset:WW-CAT-PL-938');
  assert.match(polish,/固定眼/);
  assert.doesNotMatch(polish,/KRAWAL/);
  assert.doesNotMatch(preview.render('asset:WW-CAT-PL-971'),/固定眼/);
});

test('三丽鸥、丘比和不二家按服饰著录，藏家未标年的实物也可按文化区回查',async()=>{
  const rows=products.filter(r=>['sanrio','kewpie','peko'].includes(r.museumObject.catalog.ip));
  const matches=q=>[...render(dollsHref+'&'+q).matchAll(/href="#\/asset\/(WW-CAT-[^"]+)"/g)].map(m=>m[1]);
  assert.equal(matches('ip=sanrio').length,44);
  assert.equal(matches('ip=kewpie').length,47);
  assert.equal(matches('ip=peko').length,14);
  assert.equal(render(dollsHref+'&ip=peko').match(/class="doll-sources"/g).length,1);
  assert.doesNotMatch(render(dollsHref),/WW-CAT-JP-SR-/);
  assert.deepEqual(matches('ip=sanrio&year=1999&tag=琉装'),['WW-CAT-AS-467']);
  assert.deepEqual(matches('ip=sanrio&line=Hello+Kitty&tag=阿伊努服饰'),['WW-CAT-AS-3202']);
  assert.deepEqual(matches('ip=kewpie&region=斐济'),['WW-CAT-QP-590']);
  assert.equal(matches('ip=peko&year=1999').length,8);
  assert.equal(matches('tag=舞妓&culture=京都').length,5);
  const {records,nodes}=deriveLibrary({records:rows},LIBRARY_TAGS,(k,d)=>d);
  for(const r of records){
    const c=r.museumObject.catalog;
    assert.equal(r.museumObject.dollKind,'costume');
    assert.ok(r._tagIds.includes('ip-'+c.ip));
    const labels=nodes.filter(n=>n.dimension==='doll'&&r._tagIds.includes(n.id)).map(n=>n.label);
    for(const label of [...c.tags,...c.regions,c.series,r.culture.text].filter(Boolean))assert.ok(labels.includes(label),r.id+' '+label);
    if(c.id==='qpsuki')assert.ok(!c.year&&!r.date_text);
    for(const photo of r.media){
      const {width,height}=await sharp('public'+photo.path).metadata();
      assert.deepEqual([width,height],[photo.width,photo.height]);
    }
  }
});

test('按服饰选收创作人偶，实体目录和馆藏的标签都能回查',()=>{
  const creative=render(dollsHref+'&kind=creative');
  assert.doesNotMatch(creative,/雪の日|ドラえもん|ムーミン|ダルマ|ip=moomin|ip=doraemon/);
  assert.equal((render(dollsHref+'&ip=miffy&tag=和服').match(/href="#\/asset\/WW-CAT-/g)||[]).length,8);
  const dolls=db.records.filter(r=>r.museumObject?.topic==='dolls'&&!dollKind(r).paper);
  const {nodes,records}=deriveLibrary({records:dolls},LIBRARY_TAGS,(k,d)=>d);
  for(const r of records){
    const labels=nodes.filter(n=>n.parentId==='doll-tag'&&r._tagIds.includes(n.id));
    assert.ok(labels.length,r.id);
    assert.ok(labels.every(t=>r.tagIds.includes(t.id)&&t.recordIds.includes(r.id)),r.id);
  }
  assert.match(render(dollsHref+'&tag=羽织'),/WW-DOLL-JP-HAORI/);
  assert.match(render(dollsHref+'&tag=萨米服饰'),/WW-MEK-516627/);
});

test('冲绳题材和限定范围分别筛选，按年份和款式区分琉舞、エイサー',async()=>{
  const ids=q=>[...render(dollsHref+'&'+q).matchAll(/href="#\/asset\/(WW-CAT-[^"]+)"/g)].map(m=>m[1]);
  const all=ids('region=冲绳'),limited=ids('tag=冲绳限定');
  assert.equal(all.length,38);
  assert.equal(limited.length,29);
  assert.ok(limited.every(id=>all.includes(id)));
  assert.equal(ids('culture=冲绳·琉球&ip=sanrio').length,12);
  assert.equal(ids('tag=冲绳限定&ip=mochi').length,4);
  assert.equal(ids('tag=エイサー&ip=mochi').length,4);
  assert.equal(ids('tag=冲绳限定&ip=pikachu&year=2017').length,2);
  assert.equal(ids('region=冲绳&ip=pikachu&year=2022').length,4);
  assert.equal(ids('tag=冲绳限定&ip=pikachu&year=2022').length,0);
  assert.equal(ids('region=冲绳&tag=红型').length,2);
  const rows=products.filter(r=>r.id.startsWith('WW-CAT-OKI-'));
  assert.equal(new Set(rows.map(r=>r.media[0].originalUrl)).size,32);
  const photos=rows.flatMap(r=>r.media);
  assert.equal(photos.length,88);
  for(const r of rows){
    assert.equal(r.culture.text,'冲绳·琉球');
    assert.ok(r.museumObject.catalog.tags.includes('民族服饰'));
    if(r.museumObject.model)assert.equal([...r.museumObject.model].reduce((s,x,i)=>s+x*(i%2?3:1),0)%10,0,r.id);
    for(const m of r.media){
      assert.match(m.originalUrl,/^https:\/\//);
      const {width,height}=await sharp('public'+m.path).metadata();
      assert.deepEqual([m.width,m.height],[width,height]);
    }
  }
});

test('按套和文化区核对人偶明信片、民族套装与地方服饰',async()=>{
  const ids=q=>[...render(dollsHref+'&'+q).matchAll(/href="#\/asset\/(WW-CAT-SET-[^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids('line=Куклы+в+национальных+костюмах&year=1967').length,16);
  assert.equal(ids('tag=苏联15个加盟共和国&region=格鲁吉亚').length,1);
  assert.equal(ids('tag=中国56民族').length,4);
  assert.equal(ids('ip=licca&tag=冲绳限定').length,2);
  assert.deepEqual(ids('tag=壶装束'),['WW-CAT-SET-MATARO-8116']);
  for(const r of products.filter(r=>r.id.startsWith('WW-CAT-SET-'))){
    for(const m of r.media){
      const info=await sharp('public'+m.path).metadata();
      assert.deepEqual([info.width,info.height],[m.width,m.height]);
      if(m.path.endsWith('-cut.webp'))assert.ok(info.hasAlpha);
    }
  }
});

test('人偶先按 IP 聚合，再按款式选项展示，实拍角度留在详情页',()=>{
  const page=q=>render(dollsHref+'&'+q);
  const count=q=>(page(q).match(/href="#\/asset\/WW-CAT-/g)||[]).length;
  const pika=page('ip=pikachu');
  assert.doesNotMatch(pika,/class="doll-style"|mp-asset-links/);
  assert.match(pika,/class="doll-more" open/);
  assert.match(pika,/<span[^>]*>[^<]*琉舞ピカチュウ/);
  assert.equal(count('ip=pikachu&style=琉舞ピカチュウ'),4);
  assert.equal(count('ip=pikachu&style=琉舞ピカチュウ&year=2017'),2);
  assert.equal(count('ip=sanrio&style=琉装'),9);
  assert.equal(page('ip=sanrio').match(/class="doll-sources"/g).length,1);
  assert.equal(count('line=绢人&style=清宫格格'),2);
  assert.equal(count('line=文化人形&tag=和服'),2);
  assert.equal(count('line=套娃'),17);
  assert.equal(count('tag=复活节'),2);
  assert.equal(count('tag=面部十字纹'),3);
  assert.equal(count('tag=面部十字纹&culture=乌克兰·扎波罗热'),0);
  const folk=products.filter(r=>r.museumObject.catalog.family);
  assert.equal(folk.length,51);
  assert.equal(folk.flatMap(r=>r.media).length,84);
  for(const r of folk)assert.ok(r.museumObject.catalog.tags.includes('民族服饰'));
});

test('唐娃娃按款式区分尺寸，波罗的海人偶保留各地选项和目录国别',()=>{
  const {nodes,records}=deriveLibrary({records:products},LIBRARY_TAGS,(k,d)=>d);
  const count=q=>(render(dollsHref+'&'+q).match(/href="#\/asset\/WW-CAT-SET-BS-/g)||[]).length;
  assert.equal(count('ip=tangdoll&tag=中国56民族'),3);
  assert.equal(count('ip=tangdoll&variant=6寸Q版&tag=中国56民族'),0);
  assert.equal(count('ip=tangdoll&style=雅水苗'),2);
  assert.equal(count('region=拉脱维亚&culture=Zemgale'),2);
  assert.equal(count('region=拉脱维亚&style=Baiba'),6);
  assert.equal(count('region=拉脱维亚&style=Jānis'),4);
  assert.equal(count('region=立陶宛'),4);
  assert.equal(count('line=套娃&culture=哥萨克'),2);
  for(const [key,path] of [['TANG-10164134891983',['唐娃娃','雅水苗','9寸']],['9747',['Jānis','Zemgale']],['12129',['立陶宛','Dzūkija']]]){
    const r=records.find(r=>r.id==='WW-CAT-SET-BS-'+key);
    const tags=nodes.filter(n=>r._tagIds.includes(n.id));
    let node=tags.find(t=>t.label===path.at(-1)&&t.filter===(key==='12129'?'culture':'variant'));
    for(const label of path.reverse()){
      assert.equal(node.label,label);
      node=tags.find(t=>t.id===node.parentId);
    }
  }
});

test('同系列关联框保留单款缩略图和文字链接，组图不替代地区款',()=>{
  const preview=createAssetPreview({...data,records:db.records});
  for(const [key,total] of [['SU-13',15],['MORE-TANG-HUAXI',19],['BS-9213',14],['MORE-LT-10436',15]]){
    const id='WW-CAT-SET-'+key;
    const related=plain(preview.render('asset:'+id)).split('<h2>关联条目</h2>')[1].split('</section>')[0];
    assert.equal(related.match(/class="ap-related-thumb"><img src="\/assets\//g)?.length,total,id);
    assert.equal(related.match(/class="ap-related-title"/g)?.length,total);
    assert.ok(!related.includes('#/asset/'+id+'"'));
  }
  const fresh=products.filter(r=>r.id.startsWith('WW-CAT-SET-MORE-'));
  assert.equal(fresh.length,30);
  assert.ok(fresh.every(r=>r.museumObject.catalog.tags.includes('民族服饰')));
  assert.ok(fresh.every(r=>!r.museumObject.catalog.tags.includes('中国56民族')));
  const wen=preview.render('asset:WW-CAT-SET-MORE-TANG-WENLV');
  assert.match(wen,/平塘苗族男孩/);
  assert.match(wen,/黔南布依族女孩/);
});

test('舟溪苗按题签著录，立陶宛同框四地服饰平行嵌套，馆藏和服饰织造分栏',()=>{
  const count=q=>(render(dollsHref+'&'+q).match(/href="#\/asset\/WW-CAT-SET-DEC-/g)||[]).length;
  assert.equal(count('ip=tangdoll&region=贵州&tag=苗族服饰'),1);
  assert.equal(count('ip=tangdoll&tag=中国56民族'),0);
  assert.equal(count('catalog=tev&region=拉脱维亚'),27);
  assert.equal(count('catalog=balzekas&culture=Vilnija'),1);
  const {nodes}=deriveLibrary({records:products},LIBRARY_TAGS,(k,d)=>d);
  const country=nodes.find(n=>n.filter==='region'&&n.label==='立陶宛');
  for(const label of ['Aukštaitija','Klaipėdos Kraštas','Vilnija','Dzūkija']){
    assert.equal(nodes.find(n=>n.filter==='culture'&&n.label===label).parentId,country.id);
  }
  const html=createAssetPreview({...data,records:db.records}).render('asset:WW-CAT-SET-DEC-BAL-0');
  assert.match(html,/收藏机构<\/dt><dd>Balzekas Museum/);
  assert.match(html,/服饰制作<\/dt><dd>Aldona/);
});

test('人偶书签保留 IP 款式选项和真实地域层级，旧树与别名可回查',()=>{
  const id='WW-CAT-OKI-PK-348834';
  const {nodes:seeds}=deriveLibrary({records:products},LIBRARY_TAGS,(k,d)=>d);
  const old=seeds.filter(n=>n.id!=='doll-root').map(n=>n.dimension==='doll'?{...n,parentId:'doll-'+n.filter}:n);
  const {nodes,records}=deriveLibrary({records:products},LIBRARY_TAGS,(k,d)=>k===LIBRARY_KEYS.trees?old:d);
  const record=records.find(r=>r.id===id);
  const tags=nodes.filter(t=>record._tagIds.includes(t.id));
  const chain=names=>bookmarkChains(names.map(name=>'tag:'+tags.find(t=>t.label===name).id),nodes);
  assert.deepEqual(chain(['IP','皮卡丘 Pikachu','琉舞ピカチュウ','毛绒玩偶']),[[0,1,2,3]]);
  assert.deepEqual(chain(['日本','冲绳','冲绳·琉球']),[[0,1,2]]);
  const option=dollTagHref(tags.find(t=>t.filter==='variant'));
  const ids=href=>[...render(href).matchAll(/href="#\/asset\/(WW-CAT-[^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(ids(option+'&year=2022'),[id]);
  assert.deepEqual(ids(dollsHref+'&tag=壺装束'),ids(dollsHref+'&tag=壶装束'));
  assert.deepEqual(ids(dollsHref+'&tag=Eisa+舞'),ids(dollsHref+'&tag=エイサー'));
  for(const n of nodes.filter(n=>n.dimension==='doll')){
    assert.ok(nodes.some(p=>p.id===n.parentId),n.label);
    assert.ok(dollTagHref(n).startsWith(dollsHref+'&'));
  }
});

test('人偶侧栏合并主题、保留选项和原图入口，多国礼盒不串成地域上下级',()=>{
  const preview=createAssetPreview({...data,records:db.records});
  const page=id=>plain(preview.render('asset:'+id));
  const meta=id=>page(id).match(/<template data-asset-metadata>[\s\S]*?<\/template>/)[0];
  const id='WW-CAT-OKI-PK-348834',body=meta(id);
  assert.equal(body.match(/<dt>服饰与主题<\/dt>/g).length,1);
  assert.doesNotMatch(body,/日本<\/a> › /);
  assert.match(body,/服饰国家或地区<\/dt><dd><a [^>]+>冲绳/);
  assert.match(body,/款式<\/dt>.*琉球舞皮卡丘.*选项<\/dt>.*毛绒玩偶/);
  assert.match(body,/JAN 码<\/dt><dd>4521329348834/);
  assert.match(page(id),/<template data-source-site>[\s\S]*?rm-source-actions[\s\S]*?data-image-original/);
  assert.match(meta('WW-CAT-US-12043'),/中国<\/a>、<a [^>]+>荷兰/);
});

test('唐娃娃以实拍页的族属著录，套娃区分文化区、同款尺寸和多角度照片',()=>{
  const find=q=>[...render(dollsHref+'&'+q).matchAll(/href="#\/asset\/(WW-CAT-SET-FOLK2-[^"]+)"/g)].map(m=>m[1]);
  const tang=products.find(r=>r.id==='WW-CAT-SET-FOLK2-TANG-MIAO');
  assert.deepEqual(find('ip=tangdoll&tag=苗族服饰&region=贵州'),[tang.id]);
  assert.ok(tang.media[0].width>=5000);
  assert.equal(tang.museumObject.maker,'唐人坊');
  assert.ok(!tang.museumObject.catalog.tags.includes('中国56民族'));
  assert.equal(find('line=绢人').length,4);
  assert.equal(find('line=套娃&tag=乌德穆尔特服饰').length,3);
  assert.equal(find('line=套娃&culture=南乌德穆尔特&tag=新娘服').length,1);
  assert.equal(find('line=套娃&style=Ukrainian+Folk+Scene').length,2);
  assert.equal(find('line=套娃&culture=白俄罗斯').length,2);
  for(const r of products.filter(r=>r.id.startsWith('WW-CAT-SET-FOLK2-'))){
    assert.equal(r.museumObject.type,r.museumObject.catalog.series);
    assert.ok(r.source.url&&r.media.every(m=>m.originalUrl.startsWith('https://')));
  }
});

test('十六茶按包装顺序逐款核对，原题、文化区与编码分栏',()=>{
  const page=render(dollsHref+'&line=十六茶');
  const names='日本 中国 韓国 インド ベトナム タイ オランダ ギリシャ ロシア イタリア フランス ドイツ スペイン ブラジル アメリカ エジプト'.split(' ');
  const rows=products.filter(r=>r.museumObject.catalog.id==='asahi');
  assert.deepEqual(rows.map(r=>r.title),names);
  assert.deepEqual([...page.matchAll(/href="#\/asset\/(WW-CAT-[^"]+)"/g)].map(m=>m[1]),rows.map(r=>r.id));
  assert.doesNotMatch(page,/No\.\d/);
  const preview=createAssetPreview({...data,records:db.records});
  for(const [i,r] of rows.entries()){
    const number='No.'+String(i+1).padStart(2,'0');
    assert.equal(r.museumObject.model,number);
    assert.equal(r.media.length,2);
    assert.ok(r.media.every(m=>Math.max(m.width,m.height)>=1080&&m.originalUrl.includes('/orig/photos/')));
    const detail=preview.render('asset:'+r.id);
    assert.ok(detail.includes('<dt>包装编号</dt><dd>'+number+'</dd>'));
    assert.ok(detail.includes('包装仅标国家')&&detail.includes('全16款编号表'));
  }
  assert.match(render(dollsHref+'&line=十六茶&tag=阿尔萨斯'),/WW-CAT-ASAHI-11/);
  assert.match(render(dollsHref+'&line=十六茶&tag=弗拉门戈'),/WW-CAT-ASAHI-13/);
  const fi=products.find(r=>r.id==='WW-CAT-FI-1311');
  assert.equal(fi.title,'Peskinukke');
  assert.match(preview.render('asset:'+fi.id),/<dt>商品编号<\/dt><dd>1311<\/dd>/);
  assert.doesNotMatch(render(dollsHref+'&catalog=arctic-doll').replace(/<[^>]+>/g,''),/1311/);
});

test('芭比历年目录保留原厂年份、藏家异录、同国异版与可回查标签',async()=>{
  const rows=products.filter(r=>r.museumObject.catalog.ip==='barbie');
  assert.equal(rows.length,128);
  assert.ok(rows.every(r=>!/^Barbie®? dolls of the world|\d+(?:st|nd|rd|th) edition$/i.test(r.title)));
  assert.ok(rows.some(r=>r.museumObject.edition==='1st Edition'));
  assert.equal(new Set(rows.map(r=>r.museumObject.model)).size,127);
  assert.equal(rows.filter(r=>r.museumObject.listTitle).length,80);
  assert.equal(rows[0].date_text,'1980');
  assert.equal(rows.at(-1).date_text,'2014');
  const filter=q=>[...render(dollsHref+'&ip=barbie&'+q).matchAll(/href="#\/asset\/WW-CAT-US-([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(filter('region=挪威&year=1996'),['14450','14450-BLUE','15283']);
  assert.deepEqual(filter('culture=加泰罗尼亚'),['4963']);
  assert.deepEqual(filter('tag=弗拉门戈'),['L9583','X8421']);
  assert.deepEqual(filter('region=中国'),['11180','12043','53368','J0928','W3323']);
  const old=rows.find(r=>r.id==='WW-CAT-US-W3323');
  assert.equal(old.museumObject.otherYear,'2011');
  const {records,nodes}=deriveLibrary({records:rows},LIBRARY_TAGS,(k,d)=>
    k===LIBRARY_KEYS.trees?[]:k===LIBRARY_KEYS.records?{[old.id]:{tagIds:['representation-2']}}:d);
  const updated=records.find(r=>r.id===old.id);
  assert.ok(updated._tagIds.includes('ip-barbie'));
  for(const r of records){
    const labels=nodes.filter(n=>n.dimension==='doll'&&r._tagIds.includes(n.id));
    assert.ok(labels.some(n=>n.label===r.date_text));
    assert.ok(labels.some(n=>n.label===r.culture.text));
    assert.ok(labels.every(n=>dollTagHref(n).startsWith(dollsHref+'&')));
  }
  const images=rows.flatMap(r=>r.media);
  assert.equal(new Set(images.map(i=>i.path)).size,233);
  for(const photo of images){
    assert.match(photo.originalUrl,/\/800\//);
    const {width,height}=await sharp('public'+photo.path).metadata();
    assert.deepEqual([width,height],[800,800]);
  }
});

test('实物各成一图并返回各自目录，柏林馆藏归属与编号进入元数据栏',async()=>{
  const dolls=db.records.filter(record=>dollIds.includes(record.id));
  const images=recordImages(db.records).filter(row=>dollIds.includes(row.recordId));
  assert.equal(images.length,dollIds.length);
  assert.equal(new Set(dolls.map(record=>record.museumObject.accession)).size,dollIds.length);
  const preview=createAssetPreview({...data,records:db.records});
  const fromMuseum=render(mek.relatedLinks.find(link=>link.category==='图像').href);
  assert.equal(fromMuseum.match(/href="#\/asset\/WW-MEK-/g).length,dollIds.length);
  assert.doesNotMatch(fromMuseum,/WW-DOLL-|WW-AM-/);
  for(const record of dolls){
    const rows=images.filter(row=>row.recordId===record.id);
    assert.equal(rows.length,1);
    assert.equal(rows[0].cover,record.media[0].path);
    assert.equal(rows[0].href,'#/asset/'+record.id);
    assert.equal(rows[0].source,'mek-berlin');
    const page=preview.render('asset:'+record.id);
    const sidebar=page.match(/<template data-source-site[^>]*>[\s\S]*?<\/template>/)[0];
    assert.doesNotMatch(sidebar,/馆藏机构|入藏编号/);
    assert.ok(sidebar.indexOf('rm-source-identity')<sidebar.indexOf('rm-source-actions'));
    for(const value of ['收藏机构',mek.title,record.museumObject.accession,researchEntryHref(mek)])assert.ok(page.replace(sidebar,'').includes(value),value);
    assert.ok(page.includes(record.source.site));
    assert.ok(page.includes(record.source.url));
    assert.equal(page.includes('所属文化区</dt>'),Boolean(record.culture?.text));
    assert.doesNotMatch(page,/馆藏说明|品牌考证|:description"|:attribution"/);
    const photo=record.media[0];
    assert.ok(page.includes(photo.originalUrl));
    const {width,height}=await sharp('public'+photo.path).metadata();
    assert.deepEqual([width,height],[photo.width,photo.height]);
    assert.ok(plain(page).includes('href="'+(dollIds.slice(0,4).includes(record.id)?paperDollsHref:dollsHref)+'"'));
    assert.ok(plain(page).includes('href="'+dollHref(dollKind(record))+'"'));
  }
});

test('影像来源不作收藏机构，署名、许可、原图与照片尺寸保留',async()=>{
  const preview=createAssetPreview({...data,records:db.records});
  for(const id of others){
    const record=db.records.find(r=>r.id===id),photo=record.media[0];
    const {width,height}=await sharp('public'+photo.path).metadata();
    assert.deepEqual([width,height],[photo.width,photo.height]);
    const html=preview.render('asset:'+id);
    for(const value of [photo.originalUrl,record.source.author,record.source.license,'creativecommons.org/',record.source.url])assert.ok(html.includes(value),value);
    assert.equal(html.includes('收藏机构'),id==='WW-AM-2001-25-960');
    assert.equal(html.includes('奥克兰战争纪念博物馆'),id==='WW-AM-2001-25-960');
  }
});

test('原题与馆方类型分开，文化区不按制作地、使用地或征集地推定',()=>{
  const preview=createAssetPreview({...data,records:db.records});
  const row=id=>db.records.find(r=>r.id===id);
  const metadata=id=>preview.render('asset:'+id).split('<template data-asset-metadata>')[1].split('</template>')[0];
  for(const id of [...dollIds,...others]){
    const record=row(id);
    assert.deepEqual(record.observations,[]);
    assert.equal(record.museumObject.study,undefined);
    assert.equal(metadata(id).includes('所属文化区'),Boolean(record.culture?.text));
    if(record.museumObject.original)assert.equal(record.title,record.museumObject.original);
    if(dollIds.includes(id))assert.equal(record.source.title,record.museumObject.original||record.museumObject.nativeType);
  }
  for(const [id,title] of [['WW-MEK-516627','冬装人偶'],['WW-MEK-516628','夏装人偶']]){
    assert.equal(row(id).title,title);
    assert.equal(row(id).museumObject.maker,undefined);
    const html=metadata(id);
    assert.match(html,/所属文化区<\/dt><dd>萨米地区（Sápmi，北欧）/);
    assert.match(html,/征集地<\/dt><dd>瑞典卡雷苏安多/);
    assert.match(html,/品牌<\/dt><dd>未详/);
    assert.doesNotMatch(html,/馆方题名|Karesuando Hemslöjd/);
    assert.ok(preview.render('asset:'+id).includes('#/asset/WW-MEK-'+(id.endsWith('7')?'516628':'516627')));
  }
  assert.match(metadata('WW-MEK-549062'),/实物标记<\/dt><dd>Made in Poland, Podimex/);
  assert.match(metadata('WW-MEK-538517'),/施普雷森林[\s\S]*制作地[\s\S]*科尔克维茨[\s\S]*使用地<\/dt><dd>柏林[\s\S]*制作者<\/dt><dd>VEB Spreewaldpuppe/);
  assert.match(metadata('WW-MEK-548756'),/所属文化区<\/dt><dd>巴伐利亚[\s\S]*制作地<\/dt><dd>德国图林根州/);
  assert.match(metadata('WW-MEK-572073'),/赠送日期<\/dt><dd>1986-04-18/);
  assert.match(metadata('WW-MEK-549323'),/信封邮戳 Berlin-Charlottenburg，1929-07-06/);
  assert.match(metadata('WW-MEK-1515933'),/馆方推测可能来自克拉科夫一带/);
  assert.doesNotMatch(preview.render('asset:WW-MEK-1515933'),/Polish-Dolls|花冠人偶/);
});

test('Commons 文件题名与摄影者的服饰说明分开，保留来源和拍摄地点',()=>{
  const preview=createAssetPreview({...data,records:db.records});
  const jp=preview.render('asset:WW-DOLL-JP-HAORI');
  assert.match(jp,/日本纪念人偶（背着孩子的女子）/);
  assert.match(jp,/服饰（摄影者）<\/dt><dd>短羽织下穿着两层和服/);
  assert.match(jp,/相似类型（摄影者）<\/dt><dd>toso dolls/);
  assert.match(jp,/原文件名<\/dt><dd>Japanese souvenir doll of woman carrying a child on her back 1\.jpg/);
  assert.match(jp,/所属文化区<\/dt><dd>日本[\s\S]*拍摄地<\/dt><dd>瑞典/);
  assert.doesNotMatch(jp,/绿色短羽织|背孩子的羽织女子|形制与来历/);
  assert.match(jp,/Japanese_souvenir_doll_of_woman_carrying_a_child_on_her_back_1.jpg/);
});

test('图书和期刊的侧栏只列出所属 IP，图谱连接馆藏、书目与各自的目录',()=>{
  const preview=createAssetPreview({...data,records:db.records});
  const graph=buildRelations({data:structuredClone(db)});
  function linked(a,b){
    assert.ok(graph.get(a).edges.some(edge=>edge.href===b));
    assert.ok(graph.get(b).edges.some(edge=>edge.href===a));
  }
  for(const id of [...dollIds,...others]){
    const paper=dollIds.slice(0,4).includes(id);
    linked('#/asset/'+id,paper?paperDollsHref:dollsHref);
    assert.ok(!graph.get('#/asset/'+id).edges.some(edge=>edge.href===(paper?dollsHref:paperDollsHref)));
    linked('#/asset/'+id,dollHref(dollKind(db.records.find(row=>row.id===id))));
    linked('#/asset/'+id,'#/research/item/'+(dollIds.includes(id)?mek.id:'wikimedia-commons'));
  }
  const memberships=dollGroups.flatMap(group=>group.books.map(id=>({id,group})));
  connectAlbum(graph);connectAlbum(graph);
  assert.ok(!graph.has(paperDollsHref+'&kind=paper'));
  for(const group of dollGroups.filter(g=>g.sheets)){
    const ip=dollHref(group);
    linked(ip,paperDollsHref);
    for(const sheet of group.sheets){
      assert.equal(render(paperDollsHref+'&ip='+sheet.plate),render(ip));
      const url='#/research/books/stickers/berlin/dolls?plate='+sheet.plate;
      linked(ip,url);
      assert.equal(graph.get(ip).edges.filter(edge=>edge.href===url).length,1);
    }
  }
  assert.equal(memberships.length,stickerBooks.length+3);
  assert.equal(new Set(memberships.map(m=>m.id)).size,memberships.length);
  for(const {id,group} of memberships){
    const page=plain(preview.render('asset:'+id));
    const sidebar=[...page.matchAll(/<template data-source-site[^>]*>[\s\S]*?<\/template>/g)].map(match=>match[0]).join('');
    assert.ok(sidebar.includes('href="'+dollHref(group)+'"'),id+' 侧栏缺 IP 链接');
    assert.ok(sidebar.includes(group.name),id+' 侧栏缺 IP 名称');
    for(const other of dollGroups)if(other!==group)assert.ok(!sidebar.includes(dollHref(other)));
    linked('#/asset/'+id,dollHref(group));
    linked(dollHref(group),group.id==='jenny'?dollsHref:paperDollsHref);
  }
});

test('按篇区分旅伴、人形玩偶和具名宠物，普通玩具留在道具栏',()=>{
  const groups={lead:[],friends:[],toys:[],pets:[]};
  const graph=new Map([['#/research/books',{edges:[]}]]);
  connectAlbum(graph);
  for(const page of bookPlates)for(const p of page.pieces){
    const group=portraitGroup(p);
    if(!group)continue;
    groups[group].push(page.id+'/'+p.id);
    if(group==='toys'||group==='pets'){
      assert.ok(!players(page).includes(p));
      const node=graph.get(pageHref(page,p));
      assert.equal(node.kind,p.toy?'paperToy':'paperPet');
      const parent=graph.get(pageHref(page,byId(page,p.owner)));
      assert.ok(parent.edges.some(edge=>edge.href===node.href&&edge.label===pieceKind(p)));
    }
  }
  assert.equal(groups.lead.length,12);
  assert.deepEqual(groups.friends,['india/dalim','egypt/amul','italy/beppo','tyrol/hans','spain/juan','france/zouave','holland/hansie','scotland/mary','ireland/peggy','christmas/santa']);
  assert.deepEqual(groups.toys,['japan/cherry','china/figurine','egypt/toy','france/suzette','holland/katrinka','holland/wagon-doll','scotland/annie','christmas/alice','christmas/baby']);
  assert.deepEqual(groups.pets,['japan/dog','china/dog','scotland/duck','scotland/dog','ireland/kitty']);
});

test('旧图版校订保留新分类，移动玩偶和宠物不改变人物或增加虚构的衣橱',()=>{
  for(const base of bookPlates){
    const old=structuredClone(base);
    for(const p of old.pieces){delete p.toy;delete p.pet}
    const page=checkedPage(base,old);
    for(const p of page.pieces.filter(p=>p.toy||p.pet)){
      assert.equal(portraitGroup(p),portraitGroup(byId(base,p.id)));
      const s=scene(page,{actor:p.owner||'dolly'});
      const initial=structuredClone(s);
      playPiece(page,s,p);
      s.props[0].angle=25;
      playPiece(page,s,p,[320,400]);
      assert.equal(s.actor,initial.actor);
      assert.deepEqual(s.props,[{id:p.id,scale:1,angle:25,x:320,y:400}]);
      assert.deepEqual(photoScene(page,s),s);
      playPiece(page,s,p);
      assert.deepEqual(s,initial);
    }
  }
});

test('玩偶的衣裙和帽子可分开换，带进合影时保持角度和主角衣装',()=>{
  for(const [id,toy,dress,hat] of [['france','suzette','suzette-dress','suzette-hat'],['christmas','alice','street','alice-hat']]){
    const page=bookPlates.find(p=>p.id===id),s=scene(page);
    const put=key=>playPiece(page,s,byId(page,key));
    put('party');put(hat);put(dress);
    assert.equal(s.actor,'dolly');
    assert.equal(s.looks.dolly.outfit,'party');
    assert.deepEqual(s.props.map(p=>p.id),[toy]);
    s.props[0].angle=23;
    assert.deepEqual(s.looks[toy],{outfit:dress,hat});
    assert.deepEqual(photoScene(page,s),s);
    put(hat);assert.deepEqual(s.looks[toy],{outfit:dress});
    put(toy);assert.deepEqual(s.props,[]);assert.deepEqual(s.looks[toy],{});
  }
});

test('每个图版的多莉和旅伴都只展示本人的衣装，不混用同名部件',()=>{
  assert.equal(bookPlates.length,12);
  assert.equal(bookPlates.flatMap(people).length,26);
  for(const page of bookPlates){
    for(const doll of people(page)){
      const state=portraitScene(page,doll),look=state.looks[doll.id];
      assert.equal(state.actor,doll.id);
      if(['zouave','hansie','santa'].includes(doll.id))assert.deepEqual(look,{});
      else assert.ok(look.outfit,page.title+doll.name);
      for(const [key,id] of Object.entries(look)){
        const part=byId(page,id);
        assert.equal(part.owner,doll.id);
        assert.equal(slot(part),key);
      }
      if(page.id==='scotland'&&doll.id==='dolly')assert.deepEqual(look,{
        outfit:'costume',hat:'bonnet',rightShoe:'right-shoe',leftShoe:'left-shoe'
      });
    }
  }
});

test('同角色出版物在简介后按网格排列，采用最新书影，单册不显示空栏',()=>{
  const records=structuredClone(db.records);
  const other=records.find(r=>r.id==='WW-BIB-LLPD-1981');
  other.media[0].path='/media/admin-cover.webp';
  other.editedCover=true;
  const preview=createAssetPreview({...data,records});
  for(const group of dollGroups){
    for(const id of group.books){
      const html=preview.render('asset:'+id);
      assert.ok(!html.includes('<dt>同角色出版物'));
      const row=html.match(/<section class="ap-detail-section ip-publications">([\s\S]*?)<\/section>/)?.[1];
      if(group.books.length===1){assert.equal(row,undefined);continue;}
      assert.ok(row?.includes('<h2>同角色出版物</h2>'),id);
      assert.deepEqual([...row.matchAll(/href="#\/asset\/([^"]+)"/g)].map(m=>m[1]),group.books.filter(key=>key!==id));
      const nav=row.match(/<nav class="ip-editions"[^>]*>([\s\S]*?)<\/nav>/);
      assert.ok(nav,id);
      assert.doesNotMatch(nav[0],/\btabindex=/i);
      const cards=[...nav[1].matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)];
      assert.equal(cards.length,group.books.length-1,id);
      for(const [,body] of cards)assert.match(body,/<span class="ip-book-title">.+?<\/span><small>\d{4}(?:-\d{2}(?:-\d{2})?)?<\/small>/,id);
      if(id==='WW-BIB-MLLPD-1981'){
        assert.ok(html.indexOf('内容简介')>=0&&html.indexOf('内容简介')<html.indexOf(row));
        assert.match(row,/1910-12-15.*1911-03-15.*admin-cover.webp.*1981/);
        assert.ok(row.includes('<span>莱蒂·莱恩</span><span>纸娃娃</span></span><small>1981</small>'));
        assert.match(row,/<span class="ip-book-title">[^<]+<\/span><small>1910-12-15<\/small>/);
        assert.match(row,/<span class="ip-book-title">[^<]+<\/span><small>1911-03-15<\/small>/);
      }
    }
  }
});

test('国家检索、旧标签树和四国图版共用世界地图编号',()=>{
  for(const q of ['匈牙利','HU','hun','Hungary','Magyarország','magyarorszag']){
    assert.equal(findTags(placeTags,q)[0].id,'world-348');
  }
  const nodesById=new Map(placeTags.map(n=>[n.id,n]));
  assert.equal(nodesById.size,placeTags.length);
  for(const n of placeTags)if(n.parentId)assert.ok(nodesById.has(n.parentId));
  const sheet=paperSheets().find(r=>r.id==='WW-PD-6F2542F25AFD');
  const {records,nodes}=deriveLibrary({records:[sheet]},LIBRARY_TAGS,(key,fallback)=>key===LIBRARY_KEYS.trees?[]:fallback);
  assert.deepEqual(nodes.filter(n=>n.dimension==='country'&&records[0]._tagIds.includes(n.id)).map(n=>n.label).sort(),
    ['匈牙利','罗马尼亚','希腊','奥地利'].sort());
  const extra={id:'extra',_tagIds:[]};
  applyEntryTags([extra],nodes,new Map([['extra',{ids:['world-348']}]]));
  assert.deepEqual(extra._tagIds.map(id=>nodesById.get(id).label),['匈牙利','东欧','欧洲','地域']);
});

test('Rättvik 服饰人偶按服饰地点嵌套，收藏馆和手工艺店分开',async()=>{
  const {seedDollTags}=await import('../public/library/doll-tags.js');
  const db={records:[]};
  addDollRecords(db);
  const doll=db.records.find(r=>r.id==='WW-GSM-39450');
  assert.equal(doll.source.site_id,'goteborgs-stadsmuseum');
  assert.equal(doll.museumObject.accession,'GM:39450');
  assert.equal(doll.museumObject.maker,undefined);
  assert.equal(new Set(doll.media.map(m=>m.originalUrl)).size,4);
  const tags=seedDollTags(db.records);
  const area=tags.find(t=>t.label==='Rättvik'&&t.filter==='culture');
  const parent=t=>tags.find(n=>n.id===t.parentId);
  assert.equal(parent(area).label,'达拉纳');
  assert.equal(parent(parent(area)).label,'瑞典');
});

test('瑞典馆录按馆藏号去重，服饰地域嵌套且购藏地点不当作制作者',async()=>{
  const {seedDollTags}=await import('../public/library/doll-tags.js');
  const records=db.records.filter(r=>r.collection_id==='swedish-dolls');
  assert.equal(new Set(records.map(r=>r.id)).size,45);
  assert.equal(new Set(records.map(r=>r.source.url)).size,45);
  const photos=records.flatMap(r=>r.media);
  assert.equal(new Set(photos.map(p=>p.originalUrl)).size,65);
  for(const photo of photos){
    const {width,height}=await sharp('public'+photo.path).metadata();
    assert.deepEqual([width,height],[photo.width,photo.height]);
    assert.equal(Math.max(width,height),1200);
    assert.match(photo.credit,/CC BY 3.0/);
  }
  const tags=seedDollTags(db.records);
  for(const r of records){
    const o=r.museumObject;
    let leaf=tags.find(t=>t.label===r.culture.text&&t.filter==='culture'&&t.recordIds.includes(r.id));
    for(const label of ['瑞典',...o.culturePath].reverse()){
      assert.equal(leaf?.label,label,r.id);
      leaf=tags.find(t=>t.id===leaf.parentId);
    }
    if(o.purchase&&o.accession.startsWith('VM'))assert.equal(o.maker,undefined);
  }
  const set=records.find(r=>r.museumObject.accession==='DM 12134');
  assert.equal(set.museumObject.maker,'Anders Netzell');
  assert.match(set.museumObject.photoScope,/女像/);
  assert.equal(set.media.length,3);
});

test('波兰原刊五十期与订户赠品分开，图版、站点与地域可回查',()=>{
  const group=products.filter(r=>r.museumObject.catalog.id==='polskie-stroje');
  const pattern=readFileSync('build-public.mjs','utf8').match(/const publicMediaPath=\/(.+)\/;/)[1];
  const allowed=new RegExp(pattern);
  for(const r of group)assert.match(r.media[0].path,allowed);
  const gift=group.find(r=>r.id.endsWith('-GIFT'));
  assert.equal(group.length,51);
  assert.equal(gift.museumObject.model,'订户赠品');
  assert.equal(gift.date_text,undefined);
  const regular=group.filter(r=>r!==gift);
  assert.deepEqual(regular.map(r=>r.museumObject.model).sort(),Array.from({length:50},(_,i)=>'第 '+(i+1)+' 期').sort());
  assert.equal(regular.filter(r=>r.citations.length===3).length,43);
  for(const r of group){
    if(r.citations[2]){
      const issue=Number(r.id.split('-').at(-1));
      assert.ok(r.citations[2].url.split(/[^0-9]+/).includes(String(issue)),r.id);
    }
    assert.equal(r.source.website_id,'toybytoy');
    assert.ok(r.source.places.some(p=>p.href==='#/region/world-616'),r.id);
    assert.ok(r.media[0].originalUrl.startsWith('https://www.toybytoy.com/file/'));
    if(r!==gift)assert.equal(r.names[0].lang,'pl');
  }
  assert.equal(group.find(r=>r.id.endsWith('-049')).culture.text,'波兰');
});

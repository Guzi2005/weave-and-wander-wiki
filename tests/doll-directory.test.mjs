import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {buildRelations} from '../public/library/relations.js';
import {mek} from '../public/library/mek-berlin.js';
import {researchEntryHref} from '../public/library/research-routes.js';
import data from './fixtures/library-data.mjs';
import {addDollRecords} from '../lib/mek-dolls.mjs';
import {imageLibrary,recordImages} from '../public/library/image-library.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {imageLibraryHref,stampsHref,dollsHref} from '../public/library/image-navigation.js';
import {dollGroups,dollHref,dollKinds,dollKind} from '../public/library/doll-directory.js';
import {stickerBooks} from '../public/library/stickers/books.js';
import {bookPlates,byId,people,players,slot,pageHref,pieceKind} from '../public/library/stickers/plates.js';
import {portraitScene,portraitGroup} from '../public/library/stickers/portraits.js';
import {checkedPage,scene,playPiece,photoScene} from '../public/library/stickers/model.js';
import {connectAlbum} from '../public/library/stickers/catalog.js';
import {includeTextileBooks} from '../public/library/textile-books.js';

const db={records:[...stickerBooks]};
includeTextileBooks(db);
const books=db.records.map(record=>({record,id:record.id,title:record.title,cover:record.media[0].path}));
addDollRecords(db);
const render=href=>imageLibrary(db,new URLSearchParams(href.split('?')[1]),books).html;
const dollIds=[549322,549323,549324,549325,516627,516628,2004161,1512117,3247455,1515933,549062,538517,548756,1611581,1578689,572073].map(id=>'WW-MEK-'+id);
const others=['WW-DOLL-JP-FURISODE','WW-DOLL-JP-HAORI','WW-DOLL-PH-SIQUIJOR','WW-AM-2001-25-960'];
const plain=html=>html.replaceAll('&amp;','&');

test('重复补入人偶保留人工校订和旧分类的归属',()=>{
  const saved={id:dollIds[0],revision:2,title:'校订题名'};
  const other={records:[saved]};
  addDollRecords(other);
  addDollRecords(other);
  assert.equal(other.records.length,dollIds.length+others.length);
  assert.equal(other.records[0],saved);
  assert.equal(dollKind({museumObject:{topic:'dolls',type:'萨米服饰人偶'}}).id,'souvenir');
  assert.equal(dollKind({museumObject:{topic:'dolls',type:'换装纸偶'}}).id,'paper');
});

test('影像、邮票、人偶共用栏目导航，各自只选中一个栏目',()=>{
  const tabs=[imageLibraryHref,stampsHref,dollsHref];
  for(const href of tabs){
    const nav=render(href).match(/<nav class="image-tabs".*?<\/nav>/s)[0];
    for(const item of tabs)assert.ok(nav.includes('href="'+item+'"'));
    assert.match(nav,/>邮票<\/a>/);
    assert.doesNotMatch(nav,/民族服饰邮票/);
    assert.equal(nav.match(/aria-current/g).length,1);
    assert.ok(nav.includes('href="'+href+'" aria-current="page"'));
  }
});

test('同角色跨册聚合，目录去掉按馆藏分类，IP 参数只选已知分组',()=>{
  const index=render(dollsHref);
  const local=db.records.filter(record=>dollIds.includes(record.id));
  assert.deepEqual(local.map(record=>record.id).sort(),[...dollIds].sort());
  for(const record of local){
    assert.equal(record.category,'图像');
    assert.ok(record.media[0].path.startsWith('/assets/research/mek-berlin/dolls/'));
    assert.ok(index.includes('href="#/asset/'+record.id+'"'));
    assert.ok(index.includes('src="'+record.media[0].path+'"'));
  }
  assert.equal(index.match(/href="#\/asset\/WW-MEK-/g).length,dollIds.length);
  assert.doesNotMatch(index,/馆藏人偶|柏林欧洲文化博物馆|search\.smb\.museum/);
  assert.ok(!mek.relatedLinks.some(link=>link.label==='馆藏人偶'));
  assert.equal(render(dollsHref+'&kind=unknown'),index);
  assert.equal(render(dollsHref+'&ip=%3Cscript%3E'),index);
  for(const group of dollGroups){
    const html=render(dollHref(group));
    assert.ok(index.includes(dollHref(group)));
    assert.equal(html.includes('data-doll-album'),!!group.albums);
    assert.doesNotMatch(html,/search\.smb\.museum|#\/asset\/WW-MEK-/);
    for(const id of dollGroups.flatMap(row=>row.books)){
      assert.ok(index.includes('#/asset/'+id));
      assert.equal(html.includes('#/asset/'+id),group.books.includes(id));
    }
  }
});

test('旅行纪念品跨来源，四个分类互斥，礼品、换装纸偶和 IP 分开浏览',()=>{
  const seen=new Set();
  const counts={souvenir:9,costume:5,gifts:2,paper:4};
  for(const kind of dollKinds){
    const page=render(dollHref(kind));
    assert.ok(page.includes('value="'+dollHref(kind)+'" selected'));
    assert.doesNotMatch(page,/data-doll-album|class="doll-books"/);
    const ids=[...page.matchAll(/href="#\/asset\/([^"]+)"/g)].map(m=>m[1]);
    assert.equal(ids.length,counts[kind.id]);
    if(kind.id==='souvenir'){
      for(const id of ['WW-MEK-516627','WW-MEK-516628','WW-MEK-2004161',...others])assert.ok(ids.includes(id));
    }
    for(const id of ids){
      assert.ok(!seen.has(id));
      seen.add(id);
    }
  }
  assert.deepEqual(seen,new Set([...dollIds,...others]));
});

test('实物各成一图并返回人偶目录，柏林馆藏归属与编号进入侧栏',async()=>{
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
    for(const value of ['馆藏机构',mek.title,record.museumObject.accession,researchEntryHref(mek)])assert.ok(sidebar.includes(value),value);
    assert.ok(page.includes(record.source.site));
    assert.ok(page.includes(record.source.url));
    assert.ok(page.includes('data-ai-section="'+record.id+':description"><h2>'));
    const photo=record.media[0];
    assert.ok(page.includes(photo.originalUrl));
    const {width,height}=await sharp('public'+photo.path).metadata();
    assert.deepEqual([width,height],[photo.width,photo.height]);
    assert.ok(plain(page).includes('href="'+dollsHref+'"'));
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

test('实物标记、制作者与同类比对分开，萨米与波兰考证均可独立复核',()=>{
  const preview=createAssetPreview({...data,records:db.records});
  for(const id of ['WW-MEK-516627','WW-MEK-516628','WW-MEK-1515933']){
    const record=db.records.find(r=>r.id===id);
    const html=preview.render('asset:'+id);
    assert.ok(html.includes('data-ai-section="'+id+':attribution"><h2>'));
    const study=html.split(id+':attribution">')[1].split('</section>')[0];
    for(const ref of record.citations)assert.ok(study.includes('href="'+ref.url+'"'));
    assert.equal(record.museumObject.maker,undefined);
    if(id==='WW-MEK-1515933')assert.match(html,/Polish-Dolls[\s\S]*145/);
    else {
      assert.equal(record.museumObject.brand,'未详');
      assert.match(html,/Karesuando Hemslöjd/);
      assert.ok(html.includes('#/asset/WW-MEK-'+(id.endsWith('7')?'516628':'516627')));
    }
  }
  assert.match(preview.render('asset:WW-MEK-549062'),/实物标记<\/dt><dd>Made in Poland, Podimex/);
  assert.match(preview.render('asset:WW-MEK-538517'),/制作者<\/dt><dd>VEB Spreewaldpuppe/);
});

test('图书和期刊的侧栏只列出所属 IP，图谱连接馆藏、书目与各自的目录',()=>{
  const preview=createAssetPreview({...data,records:db.records});
  const graph=buildRelations({data:structuredClone(db)});
  function linked(a,b){
    assert.ok(graph.get(a).edges.some(edge=>edge.href===b));
    assert.ok(graph.get(b).edges.some(edge=>edge.href===a));
  }
  for(const id of [...dollIds,...others]){
    linked('#/asset/'+id,dollsHref);
    linked('#/asset/'+id,dollHref(dollKind(db.records.find(row=>row.id===id))));
    linked('#/asset/'+id,'#/research/item/'+(dollIds.includes(id)?mek.id:'wikimedia-commons'));
  }
  const memberships=dollGroups.flatMap(group=>group.books.map(id=>({id,group})));
  assert.equal(memberships.length,6);
  for(const {id,group} of memberships){
    const page=plain(preview.render('asset:'+id));
    const sidebar=[...page.matchAll(/<template data-source-site[^>]*>[\s\S]*?<\/template>/g)].map(match=>match[0]).join('');
    assert.ok(sidebar.includes('href="'+dollHref(group)+'"'),id+' 侧栏缺 IP 链接');
    assert.ok(sidebar.includes(group.name),id+' 侧栏缺 IP 名称');
    for(const other of dollGroups)if(other!==group)assert.ok(!sidebar.includes(dollHref(other)));
    linked('#/asset/'+id,dollHref(group));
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

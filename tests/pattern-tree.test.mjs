import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {patternTree,patternBrowser,treeKey,readFolders} from '../public/library/pattern-tree.js';
import {belarusAlbum,belarusPlates} from '../public/library/belarus-plates.js';
import {stamps} from '../public/experience/sansheng/stamps.js';
import {validSection,sectionPayload} from '../cloud/accounts.mjs';

const a='motif-dir-00000000-0000-4000-8000-000000000001';
const b='motif-dir-00000000-0000-4000-8000-000000000002';
const items=[{id:'one',title:'纹一'},{id:'two',title:'纹二'}];
const folders=[{id:a,title:'甲',parent:'',members:[]},{id:b,title:'乙',parent:a,members:['one']}];
const changes=[[0,'folders',JSON.stringify(folders)]];
const sections=[{id:treeKey,changes:sectionPayload({changes}),revision:1}];
const card=n=>'<a>'+n.title+'</a>';
test('白俄罗斯图版按题名表逐格对应剪贴资产，保留原名与可检索旧名',()=>{
  assert.deepEqual(belarusPlates.map(p=>p.stamp),Object.keys(stamps));
  assert.equal(belarusPlates.length,16);
  for(const plate of belarusPlates){
    assert.ok(existsSync('public'+plate.cover));
    assert.equal(stamps[plate.stamp].name,plate.title+' · '+plate.native);
    assert.ok(plate.alias);
  }
  const page=patternBrowser({},card);
  const album=page.render(belarusAlbum.id,items);
  assert.equal((album.match(/class="ap-card ap-kind-motifs"/g)||[]).length,16);
  assert.match(album,/SYMBAL.BY/);
  assert.match(page.render('by-ornament-10',items),/祖先.*Продкі/s);
  assert.match(page.render('by-ornament-10',items),/stamp=classic_2_1/);
});
test('管理员版本保存可嵌套的纹样入口，普通读者仅浏览，散项独立排列',()=>{
  assert.ok(validSection({id:treeKey,changes,revision:0}));
  assert.deepEqual(readFolders(sections[0]),folders);
  const tree=patternTree(items,folders);
  assert.equal(tree.nodes.get(a).count,1);
  assert.equal(tree.nodes.get(b).children[0].id,'one');
  const admin=patternBrowser({sections,canEditTags:true},card);
  const reader=patternBrowser({sections},card);
  assert.match(admin.render('',items),/甲<\/a>.*data-create-folder.*<\/nav>.*lr-masonry.*纹二/s);
  assert.doesNotMatch(reader.render('',items),/data-create-folder|纹一/);
  assert.match(admin.render(b,items),/甲.*乙.*data-edit-folder.*纹一/s);
  assert.doesNotMatch(reader.render(b,items),/data-edit-folder/);
  assert.throws(()=>patternTree(items,[{...folders[0],parent:b},folders[1]]),/自身/);
});
test('损坏的分类版本不会吞掉原条目或暴露编辑入口',()=>{
  const invalid=patternBrowser({sections:[{id:treeKey,changes:'invalid'}],canEditTags:true},card);
  assert.match(invalid.render('',items),/读取失败.*纹一.*纹二/s);
  assert.doesNotMatch(invalid.render('',items),/data-create-folder/);
});

test('苏格兰格纹仅展示可载入的公开配方，每款附有图样和根数出处',async()=>{
  const {CLANS,fromClan}=await import('../public/experience/plaid/catalogue.js');
  const album=patternTree([]).nodes.get('WW-PAT-SC-TARTAN');
  const page=patternBrowser({},card);
  assert.deepEqual(album.children.map(c=>c.tartan),CLANS.filter(t=>t.sett&&!t.restricted));
  assert.equal(new Set(album.children.map(c=>c.id)).size,album.children.length);
  const gallery=page.render(album.id,[]);
  assert.ok(gallery.includes('data-place="Appin"'));
  for(const {id,cover,tartan} of album.children){
    assert.ok(gallery.includes('#/asset/'+id));
    if(tartan.place)assert.ok(gallery.includes('data-place="'+tartan.place+'"'));
    if(tartan.ends){
      const {warp,mirror}=fromClan(tartan.id);
      assert.equal(mirror,false);
      assert.equal(warp.reduce((n,b)=>n+b.width,0),tartan.ends,tartan.name);
      assert.ok(tartan.countUrl.endsWith('#page='+tartan.page));
    }
    assert.ok(existsSync('public'+cover));
    assert.ok(fromClan(tartan.id).warp.length);
    const html=page.render(id,[]);
    assert.ok(html.includes('#/experience/plaid?preset='+tartan.id));
    assert.ok(html.includes(tartan.countUrl));
  }
});

import {nestedSetts} from '../public/library/tartan-groups.js';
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
  assert.ok(album.children.every(c=>c.folder));
  const entries=nestedSetts(album);
  assert.deepEqual(entries.map(c=>c.tartan.id).sort(),CLANS.filter(t=>t.sett&&!t.restricted).map(t=>t.id).sort());
  assert.equal(new Set(entries.map(c=>c.id)).size,entries.length);
  const gallery=page.render(album.id,[]);
  assert.ok(gallery.includes('data-place="Appin"'));
  for(const {id,cover,tartan} of entries){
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
    const [head,body]=html.split('<div class="sett-sheet">');
    assert.ok(head.includes('#/experience/plaid?preset='+tartan.id+'"'));
    if(tartan.sampleId)assert.ok(head.includes('#/experience/plaid?preset='+tartan.sampleId+'"'));
    assert.ok(!body.includes('#/experience/plaid?preset='));
    assert.ok(html.includes(tartan.countUrl));
    assert.equal(html.split(tartan.countUrl).length,2);
    assert.doesNotMatch(body.replace(/<template[\s\S]*?<\/template>/g,''),/href="https?:[^"]*\.pdf/);
    assert.match(html,/class="sett-strip"/);
    assert.match(html,/class="sett-tokens"/);
    assert.doesNotMatch(html,/纯文本配方|<code>/);
  }
});

test('MacInnes 站点图片、图集与直接访问共用 SRT 2473，重复记录不覆盖配方',async()=>{
  const {tartanSites}=await import('../public/library/tartan-sources.js');
  const site=tartanSites.find(s=>s.id==='clan-macinnes');
  const link=site.relatedLinks.find(l=>l.category==='SRT 2473');
  const id='WW-PAT-SC-TARTAN-macinnes-ancient-hunting-2473';
  assert.equal(link.href,'#/asset/'+id);
  const page=patternBrowser({},card);
  const records=[{id,title:'同名记录'}];
  for(const slug of [id,'WW-PAT-SC-TARTAN',id,'WW-PAT-SC-TARTAN-douglas-1949',id]){
    const html=page.render(slug,records);
    if(slug===id)assert.match(html,/<h1>MacInnes Ancient Hunting<\/h1>/);
    else assert.ok(html);
  }
});

test('旧页仅在发布版本变动且仍停留在缺失条目时重试一次',async()=>{
  const {recoverMissingAsset}=await import('../public/library/app-controller.js');
  const hash='#/asset/WW-PAT-SC-TARTAN-macinnes-ancient-hunting-2473';
  const version='library-wiki-01234567890123456789';
  let next=version,reloads=0;
  const status={textContent:'未找到'},node={isConnected:true,querySelector:()=>status};
  const cache=new Map();
  const win={location:{hash,reload:()=>reloads++},document:{querySelector:()=>({content:version})},
    sessionStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},
    fetch:async()=>({ok:true,json:async()=>({version:next})})};
  const check=(current=true)=>recoverMissingAsset(node,hash,()=>current,win);
  await check();
  next='library-wiki-12345678901234567890';
  await check(false);
  win.location.hash='#/assets';
  await check();
  assert.equal(reloads,0);
  win.location.hash=hash;
  await check();
  await check();
  assert.equal(reloads,1);
  assert.equal(status.textContent,'未找到');
});

test('苏格兰格纹共用地域书签，只有有据地名才向下连接',async()=>{
  const {bookmarkChains}=await import('../public/library/bookmark-tags.js');
  const {placeTrail}=await import('../public/library/scottish-places.js');
  const album=patternTree([]).nodes.get('WW-PAT-SC-TARTAN');
  for(const n of nestedSetts(album)){
    if(n.tartan.region){assert.equal(n.region,n.tartan.region);continue}
    const trail=placeTrail(n.tartan.place);
    assert.equal(trail[0].name,'苏格兰');
    if(n.tartan.place){
      assert.equal(trail.at(-1).key,n.tartan.place);
      assert.deepEqual(bookmarkChains(trail.map(p=>p.href)),[trail.map((_,i)=>i)]);
    }else assert.equal(trail.length,1);
  }
});

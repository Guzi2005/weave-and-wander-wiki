import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {patternTree,patternBrowser} from '../public/library/pattern-tree.js';
import {symbolGroups,symbols,symbolSheet,symbolAlbum,belarusRoot} from '../public/library/by-symbols.js';
import {recordImages} from '../public/library/image-library.js';
import {motifStamps} from '../public/experience/sansheng/stamps.js';
import {packedPreset,compile,syntax} from '../public/experience/sansheng/recipe.js';
import {patternSvg,shapes} from '../public/experience/sansheng/render.js';

test('白俄罗斯纹样合并目录，保留字母表及织造图集原链接',()=>{
  const {nodes,roots}=patternTree([]);
  const parent=nodes.get(belarusRoot.id);
  assert.ok(roots.includes(parent));
  assert.deepEqual(parent.children.map(c=>c.id),['by-ornaments','by-ornament-1953',symbolAlbum.id]);
  assert.equal(nodes.get('by-ornament-1953').title,'Беларускі народны арнамент');
  assert.deepEqual(symbolGroups.map(g=>g.entries.length),[7,7,7,12]);
  assert.equal(nodes.get(symbolAlbum.id).count,33);
  assert.equal(recordImages([symbolSheet])[0].href,'#/asset/'+symbolSheet.id);
  assert.ok(existsSync('public'+symbolSheet.media[0].path));
});
test('符号条目复用矢量图章、侧栏原图及独立下载',()=>{
  const page=patternBrowser({},n=>n.title);
  assert.equal(new Set(symbols.map(p=>p.path)).size,33);
  for(const p of symbols){
    assert.match(p.id,/^by-ornament-symbol-/);
    const html=page.render(p.id,[]);
    assert.ok(html.includes('download="'+p.id+'.svg"'));
    assert.match(html,/<template data-source-site>[^]*WW-IMG-BY-SYMBOLS/);
    assert.ok(html.includes('stamp='+p.stamp));
    assert.ok(decodeURIComponent(p.cover).includes('d="'+p.path+'"'));
    assert.doesNotMatch(p.path,/NaN|undefined|Infinity/);
    assert.deepEqual(motifStamps[p.stamp].paths,[p.path]);
    const recipe=packedPreset(),node=recipe.nodes[0];
    node.kind=p.stamp;delete node.detail;
    assert.equal(shapes(node)[0].even,false);
    assert.deepEqual(compile(syntax(recipe)),recipe);
    assert.ok(patternSvg(recipe).includes('d="'+p.path+'"'));
  }
});

import {regionalSymbols} from '../public/library/by-symbols.js';

test('逐图核对地域出处，未核定的符号不继承图集标签',()=>{
  const page=patternBrowser({},n=>n.title);
  const by=regionalSymbols('world-112'),ru=regionalSymbols('world-643');
  assert.deepEqual(by.map(p=>p.number),[27]);
  assert.ok(ru.includes(by[0]));
  assert.deepEqual(symbols.filter(p=>!p.regions.length).map(p=>p.number),[18,26,32]);
  for(const p of symbols){
    const html=page.render(p.id,[]);
    for(const r of p.regions){
      assert.ok(html.includes('#/region/'+r.id)&&html.includes(r.url)&&html.includes(r.locator));
    }
    assert.equal((html.match(/ap-bookmark-tag/g)||[]).length,p.regions.length);
  }
});

test('18、19 合为一枚，旧链接和旧配方仍能打开；折线不以圆点补角',()=>{
  const page=patternBrowser({},n=>n.title);
  const before='by-ornament-symbol-fertility-0';
  assert.equal(page.render(before+5,[]),page.render(before+4,[]));
  const recipe=packedPreset(),node=recipe.nodes[0];
  node.kind='bys_fertility_05';delete node.detail;
  assert.equal(compile(syntax(recipe)).nodes[0].kind,'bys_fertility_04');
  for(const n of [8,10,11,12,13,14,15,17,22,30,32,33,34]){
    const entry=symbols.find(p=>p.number===n);
    assert.doesNotMatch(entry.path,/[CQA]/);
  }
  const diamond=symbols.find(p=>p.number===31);
  assert.equal(diamond.path.match(/M/g).length,4);
});

test('生命之树 13 由三段箭头相接，六枚三角的下沿与枝干共线',()=>{
  const p=symbols.find(item=>item.stamp==='bys_tree_06');
  const parts=p.path.match(/M[^MZ]+Z/g);
  assert.equal(parts.length,3);
  assert.deepEqual(symbolSheet.tagIds,['world-112','world-643']);
  for(const part of parts){
  const pts=part.slice(1,-1).split('L').map(pair=>pair.split(' ').map(Number));
  const tips=pts.filter(([x])=>Math.abs(x)===62.1);
  assert.equal(tips.length,2);
  for(const tip of tips){
    const [x,y]=tip,dir=Math.sign(x),i=pts.indexOf(tip);
    const [endX,endY]=pts[i+dir];
    assert.ok(Math.abs(Math.abs(endX-x)-(endY-y))<1e-6);
    assert.equal(pts[i-dir][1],y);
    assert.ok(Math.abs(endX)<=4.5);
  }
  }
  const browser=patternBrowser({},()=>''),id='WW-PAT-PROOF-BY-TREE-06';
  assert.ok(browser.render(p.id,[]).includes('#/asset/'+id));
  const proof=browser.render(id,[]);
  assert.ok(proof.includes(p.cover)&&proof.includes(symbolSheet.media[0].path));
  assert.ok(proof.includes('data-mode="diff"')&&proof.includes('type="range"'));
});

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
  assert.deepEqual(symbolGroups.map(g=>g.entries.length),[7,7,8,12]);
  assert.equal(nodes.get(symbolAlbum.id).count,34);
  assert.equal(recordImages([symbolSheet])[0].href,'#/asset/'+symbolSheet.id);
  assert.ok(existsSync('public'+symbolSheet.media[0].path));
});
test('符号条目复用矢量图章、侧栏原图及独立下载',()=>{
  const page=patternBrowser({},n=>n.title);
  assert.equal(new Set(symbols.map(p=>p.path)).size,34);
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

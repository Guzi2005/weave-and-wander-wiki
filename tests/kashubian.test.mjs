import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {patternTree,patternBrowser} from '../public/library/pattern-tree.js';
import {kashubianSheet,kashubianRoot,kaszubianEntries} from '../public/library/kashubian.js';
import {placed,stampSvg} from '../public/experience/pattern/catalog.js';

test('卡舒比刺绣的图版行列、题名与多色矢量逐项对应',()=>{
  const {nodes}=patternTree([]);
  const groups=nodes.get(kashubianRoot.id).children;
  const families=groups.flatMap(g=>g.children),all=families.flatMap(f=>f.children);
  assert.equal(families.filter(f=>f.native).length,29);
  assert.equal(nodes.get(kashubianRoot.id+'-TULIPAN').count,11);
  assert.equal(all.length,50);
  assert.equal(all.filter(p=>!p.native).length,2);
  assert.equal(kaszubianEntries.size,50);
  assert.ok(existsSync('public'+kashubianSheet.media[0].path));
  const browser=patternBrowser({},()=>''),positions=new Set();
  for(const p of all){
    const [x,y,w,h]=p.rect;
    assert.ok(x>=0&&y>=0&&x+w<=1840&&y+h<=2560);
    positions.add(p.row+'-'+p.column);
    const svg=decodeURIComponent(p.cover.split(',')[1]);
    assert.doesNotMatch(svg,/NaN|Infinity|<image|<script|href=/);
    const html=browser.render(p.id,[]);
    assert.ok(html.includes(kashubianSheet.id)&&html.includes(p.stamp));
    const art=stampSvg(placed({w:200,h:200},p.stamp,100));
    assert.deepEqual(art.match(/fill="#.{6}"/g),svg.match(/fill="#.{6}"/g));
  }
  assert.equal(positions.size,50);
});

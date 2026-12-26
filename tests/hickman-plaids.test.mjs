import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {plaids,fromPlaid,plaidsAlbum,plaidsBook} from '../public/experience/plaid/hickman.js';
import {originInfo,parseBandCode,bandCode} from '../public/experience/plaid/catalogue.js';
import {validateProject,threadCount} from '../public/experience/plaid/weave.js';
import {chartWif} from '../public/experience/plaid/chart-formats.js';
import {patternTree,patternBrowser} from '../public/library/pattern-tree.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {includeTextileBooks} from '../public/library/textile-books.js';

test('Plaids 散列织样按原编号排列，书目与全部织样、工坊、扫描页互链',()=>{
  const data={records:[],assets:{},motifs:[],nodes:[]};
  includeTextileBooks(data);
  const preview=createAssetPreview(data),book=preview.render('asset:'+plaidsBook);
  const tree=patternTree([]), browser=patternBrowser({},()=>''),album=browser.render(plaidsAlbum,[]);
  const woven=tree.nodes.get('WW-PAT-YARN-DYED');
  assert.ok(!tree.nodes.has(plaidsAlbum));
  assert.ok(woven.children.some(n=>n.settGroup==='all'));
  assert.ok(woven.children.some(n=>n.title==='江南土布'));
  assert.equal(browser.render(woven.id,[]),album);
  assert.deepEqual(woven.children.filter(c=>c.plaid).map(c=>c.plaid.number),Array.from({length:24},(_,i)=>i+1));
  for(const p of plaids){
    const html=preview.render('asset:'+p.id);
    assert.equal(html.split('hew_plad.pdf#page=').length,2);
    assert.equal(html.split('data-source-book').length,2);
    assert.ok(html.includes('value="14"'));
    assert.ok(html.includes('<details open><summary>完整贴样</summary>'));
    assert.ok(book.includes('#/asset/'+p.id));
    assert.ok(album.includes('#/asset/'+p.id));
    assert.ok(html.includes('#/asset/'+plaidsBook));
    assert.ok(html.split('<div class="sett-sheet">')[0].includes('class="by-tool" href="#/experience/plaid?preset='+p.preset+'"'));
    assert.equal(html.split('#/experience/plaid?preset=').length,2);
    assert.ok(html.includes('hew_plad.pdf#page='+(Math.ceil(p.number/2)+1)));
    assert.ok(existsSync('public'+p.cover));
    assert.ok(existsSync('public/assets/patterns/hickman/scan-'+p.key+'.jpg'));
  }
});
test('经纬逐项复核、同经异纬、长交替色带、存档重载',()=>{
  const ends=[26,26,136,88,68,58,80,76,76,44,20,52,104,88,72,96,56,90,58,49,52,72,32,68];
  const shots=[35,24,82,88,68,82,92,40,48,82,20,40,60,88,72,77,40,84,29,49,54,72,32,68];
  for(const [i,p] of plaids.entries()){
    const draft=fromPlaid(p.preset);
    assert.deepEqual(validateProject(JSON.parse(JSON.stringify(draft))),draft);
    assert.equal(originInfo(draft).unchanged,true);
    assert.equal(threadCount(draft.warp,false),ends[i]);
    assert.equal(threadCount(draft.weft,false),shots[i]);
    for(const axis of [draft.warp,draft.weft])assert.deepEqual(parseBandCode(bandCode(axis)),axis);
    draft.warp[0].width++;
    assert.equal(originInfo(draft).unchanged,false);
  }
  assert.equal(plaids[7].warp,plaids[8].warp);
  assert.notEqual(plaids[7].weft,plaids[8].weft);
});
test('混合踏序、同梭口双投与未知绑综的示意标记保留到 WIF',()=>{
  const file=n=>chartWif(fromPlaid('hickman-'+n),'test');
  assert.match(file(21),/\[TREADLING\]\n1=1\n2=2\n3=3\n4=4\n5=3/);
  assert.match(file(22),/plain weave simulation only/);
  for(const part of ['THREADING','TREADLING']){
    const steps=file(23).split('['+part+']\n')[1].split('\n\n')[0].split('\n');
    assert.equal(steps.length,32);
    assert.deepEqual(steps.slice(0,4),['1=1','2=1','3=2','4=1']);
    assert.deepEqual(steps.slice(10,13),['11=2','12=2','13=1']);
  }
});

test('正式站主样式包包含织样图册和手机布局',async()=>{
  const {build}=await import('esbuild');
  const result=await build({entryPoints:['public/library/library.css'],write:false,bundle:true,minify:true,
    external:['/assets/*','/library/*','*.svg','*.png','*.woff2','*.webp']});
  assert.ok(result.outputFiles[0].text.includes('.folio-plate'));
  assert.ok(result.outputFiles[0].text.includes('.sett-sheet'));
});

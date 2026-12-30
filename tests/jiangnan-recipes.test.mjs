import test from 'node:test';
import assert from 'node:assert/strict';
import {threadSequence} from '../public/experience/plaid/weave.js';
import {draftFace} from '../public/experience/plaid/loom.js';
import sharp from 'sharp';
import {homespunBooks} from '../public/library/homespun-books.js';

import {supplyTitleSlip} from '../public/library/book-title-slips.js';
import {citedWorks} from '../public/library/cited-works.js';

test('江南土布史分开著录丛刊目录序号、书脊编号与套书号，俄文第 58 卷使用馆方书影',async()=>{
  const b=structuredClone(homespunBooks.find(r=>r.id==='WW-BIB-XU-JIANGNAN-2018'));
  supplyTitleSlip(b);
  supplyTitleSlip(b);
  assert.match(b.notes,/2018-05[\s\S]*第 18 种[\s\S]*书脊编号：46[\s\S]*全套书号：ISBN 978-7-03-056889-2/);
  assert.doesNotMatch(b.notes,/^ISBN：/m);
  assert.match(b.source.url,/ecsponline/);
  assert.ok(b.readingLinks.some(([,url])=>url.endsWith('#page=7')));
  assert.equal(b.media.length,2);
  assert.equal(b.coverNote,'复原封面');
  assert.equal(b.media[0].label,b.coverNote);
  assert.ok(b.readingLinks.some(([,url])=>url===b.coverSource));
  assert.equal((await sharp('public'+b.media[0].path).metadata()).format,'png');
  const volume=citedWorks.find(r=>r.id==='WW-BIB-MAE-58');
  assert.match(volume.coverSource,/228-9_oblozhka/);
  for(const [file,w,h] of [[b.media[1],1000,1000],[volume.media[0],1516,2404]]){
    const {width,height}=await sharp('public'+file.path).metadata();
    assert.deepEqual([width,height],[w,h]);
  }
});

test('南通土布书目使用对应版本书影',async()=>{
  const book=homespunBooks.find(b=>b.id==='WW-BIB-JIANG-NANTONG-2012');
  assert.match(book.notes,/9787567201736/);
  assert.match(book.notes,/江海文化丛书/);
  const {width,height}=await sharp('public'+book.media[0].path).metadata();
  assert.deepEqual([width,height],[600,878]);
});
import {originInfo} from '../public/experience/plaid/catalogue.js';
import {patternBrowser} from '../public/library/pattern-tree.js';
import {ballFlowers,fromBallFlower} from '../public/experience/plaid/ball-flower.js';

test('南通芦扉花按图版区分实测、推演和照片，图 17 保留全部交织点',async()=>{
  const root='WW-PAT-CN-JIANGNAN-NANTONG';
  const browser=patternBrowser({settReference:r=>r.record_id},n=>n.id);
  const list=browser.render(root,[]);
  assert.match(list,/aria-label="配方可信度"/);
  assert.doesNotMatch(list,/<summary[^>]*>配方可信度/);
  const rows=ballFlowers.filter(r=>r.region==='320600');
  assert.deepEqual(rows.map(r=>[r.figure,r.grade]),[[15,'A'],[19,'A'],[8,'C'],[7,'D'],[20,'C'],[21,'C']]);
  for(const r of rows){
    assert.ok(list.includes(r.id));
    const html=browser.render(r.id,[]);
    assert.match(html,/WW-BIB-SHAO-NANTONG-2019/);
    assert.equal(html.match(/data-cloth-align="translate/g)?.length,2);
    assert.match(html,/data-cloth-yarn="#[a-f0-9]{6}"/);
    assert.doesNotMatch(html,/跟头|嘉兴|cnacs/);
    assert.ok(html.includes('图 '+r.figure+'　'));
    const [iw,ih,x,y,a,b,w,h]=r.frame;
    const m=await sharp('public/assets/patterns/jiangnan/'+r.photo).metadata();
    assert.deepEqual([iw,ih],[m.width,m.height]);
    for(const u of [0,w])for(const v of [0,h]){
      assert.ok(x+u+a*v>=0&&x+u+a*v<=iw&&y+v+b*u>=0&&y+v+b*u<=ih);
    }
    const project=fromBallFlower(r.preset);
    assert.ok(originInfo(project).entry.description.includes(r.note));
    const count=axis=>axis.reduce((n,c)=>n+c.width,0);
    if(r.figure===15){
      assert.deepEqual([count(r.warp),count(r.weft)],[14,14]);
      assert.deepEqual(r.warp,r.weft);
      assert.deepEqual(r.warp.map(c=>c.width),[1,1,1,1,1,1,2,1,1,1,1,1,1]);
    }
    if(r.figure===19){
      const f=draftFace(project.draft);
      assert.deepEqual([count(r.warp),count(r.weft)],[47,49]);
      for(let y=0;y<49;y++)for(let x=0;x<47;x++){
        assert.equal(f(x,y),(x+y+Number(x>=35)+Number(y>=37))%2===0);
      }
    }
  }
});

test('嘉兴土布试配保留经纬色序，原图对照不越界',async()=>{
  const figures=new Set();
  for(const row of ballFlowers.filter(r=>r.frame&&r.region==='330400')){
    assert.ok(!figures.has(row.figure));
    figures.add(row.figure);
    const project=fromBallFlower(row.preset);
    assert.equal(project.weave,'plain');
    for(const axis of ['warp','weft']){
      assert.deepEqual(project[axis],row[axis]);
      assert.equal(row[axis].reduce((n,b)=>n+b.width,0)%2,0);
    }
    const [iw,ih,x,y,a,b,w,h]=row.frame;
    const photo=await sharp('public'+row.cover.replace('.webp','-ref.jpg')).metadata();
    assert.deepEqual([photo.width,photo.height],[iw,ih]);
    for(const u of [0,w])for(const v of [0,h]){
      assert.ok(x+u+a*v>=0&&x+u+a*v<=iw,row.key);
      assert.ok(y+v+b*u>=0&&y+v+b*u<=ih,row.key);
    }
    const cover=await sharp('public'+row.cover).metadata();
    assert.equal(cover.height,Math.round(cover.width*h/w));
  }
  for(const id of ['2a','2c','3a','3d','3e','4a','4c','5b','8a','8b','9c'])assert.ok(figures.has(id),id);
});

test('崇明六件样本独立归档并对应三张原照，试织不沿用嘉兴出处',async()=>{
  const root='WW-PAT-CN-JIANGNAN-CHONGMING';
  const browser=patternBrowser({},n=>n.id);
  const list=browser.render(root,[]);
  const rows=ballFlowers.filter(r=>r.region==='310151'&&!r.credit);
  assert.deepEqual(rows.map(r=>r.figure),['D-79','A1','A2','A3','A4','A-84']);
  assert.equal(rows.at(-1).warp.reduce((sum,r)=>sum+r.width,0),44);
  for(const row of rows){
    assert.equal(row.id,root+'-'+row.figure);
    assert.ok(list.includes(row.id));
    const html=browser.render(row.id,[]);
    assert.match(html,row.figure==='A-84'?/B　据样卡复原/:row.figure==='D-79'?/C　据资料试织/:/D　据图试配/);
    assert.match(html,/data-weave-locator="310151"/);
    assert.doesNotMatch(html,/嘉兴|cnacs/);
    const project=fromBallFlower(row.preset);
    assert.match(originInfo(project).entry.description,/崇明/);
    assert.deepEqual(project.warp,row.warp);
    assert.deepEqual(project.weft,row.weft);
    const [iw,ih,x,y,a,b,w,h]=row.frame;
    const [sx,sy]=html.match(/translate\(([-.\d]+)%,([-.\d]+)%\)/).slice(1).map(Number);
    const [xx,yx,xy,yy]=html.match(/matrix\(([^)]+)\)/)[1].split(',').map(Number);
    const ratio=row.tiles/row.rows;
    for(const u of [0,1])for(const v of [0,1]){
      const px=(x+w*u+a*h*v)/iw,py=(y+h*v+b*w*u)/ih;
      assert.ok(Math.abs(xx*px+xy*py/ratio+sx/100-u)<1e-6);
      assert.ok(Math.abs(yx*px*ratio+yy*py+sy/100-v)<1e-6);
    }
    const src=await sharp('public/assets/patterns/jiangnan/'+row.photo).metadata();
    assert.deepEqual([src.width,src.height],[iw,ih]);
    for(const u of [0,w])for(const v of [0,h]){
      assert.ok(x+u+a*v>=0&&x+u+a*v<=iw);
      assert.ok(y+v+b*u>=0&&y+v+b*u<=ih);
    }
    const cover=await sharp('public'+row.cover).metadata();
    assert.equal(cover.height,Math.round(cover.width*row.rows/row.tiles));
  }
});

test('崇明蓝格底梅花按列显竖瓣、按行显横瓣，格边点色相随',async()=>{
  const row=ballFlowers.find(r=>r.key==='blue-plum');
  const project=fromBallFlower(row.preset);
  const info=originInfo(project);
  const browser=patternBrowser({},n=>n.id);
  const html=browser.render(row.id,[]);
  assert.ok(browser.render('WW-PAT-CN-JIANGNAN-CHONGMING',[]).includes(row.id));
  for(const text of [html,info.entry.description]){
    assert.match(text,/小红书号 264505400/);
    assert.doesNotMatch(text,/木棉花开|上观新闻|shobserver/);
  }
  assert.ok(info.unchanged);
  assert.match(html,/D　据图试配/);
  assert.ok(html.includes(row.id+':repeat')&&html.includes(row.photo));
  const face=draftFace(project.draft);
  const xs=threadSequence(project.warp,false,1),ys=threadSequence(project.weft,false,1);
  assert.equal(xs.length,160);
  assert.deepEqual(xs,ys);
  const pixel=(x,y)=>face(x,y)?xs[x]:ys[y];
  const accent=['#a2162c','#0b5956'];
  for(const x of [0,1])for(const y of [0,1]){
    const cx=x*80+40,cy=y*80+40;
    for(const d of [-8,7,-40,39]){
      assert.equal(pixel(cx,cy+d),accent[x]);
      assert.equal(pixel(cx+d,cy),accent[y]);
    }
    assert.equal(pixel(cx,cy-3),'#f8ebc9');
    assert.equal(pixel(cx-3,cy),'#f8ebc9');
  }
  const photo=await sharp('public/assets/patterns/jiangnan/'+row.photo).metadata();
  assert.deepEqual(row.frame.slice(0,2),[photo.width,photo.height]);
  assert.equal((await sharp('public'+row.cover).metadata()).width,840);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {originInfo} from '../public/experience/plaid/catalogue.js';
import {patternBrowser} from '../public/library/pattern-tree.js';
import {ballFlowers,fromBallFlower} from '../public/experience/plaid/ball-flower.js';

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
  const rows=ballFlowers.filter(r=>r.region==='310151');
  assert.deepEqual(rows.map(r=>r.figure),['D-79','A1','A2','A3','A4','A-84']);
  assert.equal(rows.at(-1).warp.reduce((sum,r)=>sum+r.width,0),44);
  for(const row of rows){
    assert.equal(row.id,root+'-'+row.figure);
    assert.ok(list.includes(row.id));
    const html=browser.render(row.id,[]);
    assert.match(html,/据图试配/);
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

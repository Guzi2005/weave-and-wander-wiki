import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {swatches} from '../public/experience/plaid/hickman-alignment.js';
import {plaids,plaidsAlbum} from '../public/experience/plaid/hickman.js';
import {patternBrowser} from '../public/library/pattern-tree.js';
import {CLANS} from '../public/experience/plaid/catalogue.js';
import {settSources,patternCard} from '../public/library/tartan-sources.js';
import {bookmarkChains} from '../public/library/bookmark-tags.js';

const browser=patternBrowser({},()=>'');
const cards=browser.render(plaidsAlbum,[]);
const size=32;
// Compare colour profiles at band scale, averaging the individual crossings.
async function profiles(image){
  const data=await image.resize(size,size,{fit:'fill'}).removeAlpha().raw().toBuffer();
  const axes=[new Float64Array(size*3),new Float64Array(size*3)];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)for(let k=0;k<3;k++){
    const value=data[(y*size+x)*3+k];
    axes[0][k*size+x]+=value;
    axes[1][k*size+y]+=value;
  }
  return axes.map(axis=>{
    for(let k=0;k<3;k++){
      const plane=axis.subarray(k*size,(k+1)*size);
      const mean=plane.reduce((x,y)=>x+y)/size;
      for(let i=0;i<size;i++)plane[i]-=mean;
    }
    const length=Math.hypot(...axis);
    return axis.map(v=>v/length);
  });
}
// Yarn crossings share the same horizontal and vertical boundaries across
// the whole image. Skewing the weave spreads those edges across many pixels.
async function checkGrid(image){
  const {data,info:{width,height}}=await image.removeAlpha().raw().toBuffer({resolveWithObject:true});
  const xEdges=new Float64Array(width-1),yEdges=new Float64Array(height-1);
  for(let y=1;y<height;y++)for(let x=1;x<width;x++)for(let k=0;k<3;k++){
    const i=(y*width+x)*3+k;
    xEdges[x-1]+=Math.abs(data[i]-data[i-3]);
    yEdges[y-1]+=Math.abs(data[i]-data[i-3*width]);
  }
  const sum=v=>v.reduce((a,b)=>a+b,0);
  for(const edges of [xEdges,yEdges]){
    edges.sort();
    assert.ok(sum(edges.slice(-Math.ceil(edges.length*.3)))>sum(edges)*.53,'经纬交点偏离直线');
  }
}
for(const p of plaids)test('贴样同位 '+p.name,async()=>{
  const page=browser.render(p.id,[]);
  const [,,,,,warp,weft]=swatches[p.key];
  for(const html of [cards,page]){
    assert.ok(html.includes('data-pattern-browser'));
    assert.ok(html.includes(`data-comparison="${p.preset}" data-scan="/assets/patterns/hickman/aligned-${p.key}.webp"`));
  }
  for(const a of [warp,weft]){
    assert.equal(a.length%2,0);
    for(let i=2;i<a.length;i+=2){
      assert.ok(a[i]>a[i-2]);
      assert.ok((a[i+1]-a[i-1])*(a[3]-a[1])>0);
    }
  }
  assert.ok(page.includes(`src="/assets/patterns/hickman/scan-${p.key}.jpg"`));
  const scan=sharp('public/assets/patterns/hickman/aligned-'+p.key+'.webp');
  const {width,height}=await scan.metadata();
  assert.deepEqual([width,height],[600,600]);
  const sample=await profiles(scan);
  const cover=sharp('public'+p.cover);
  await checkGrid(cover.clone());
  const replica=await profiles(cover);
  for(const [i,v] of sample.entries()){
    const correlation=v.reduce((s,n,j)=>s+n*replica[i][j],0);
    assert.ok(correlation>.82,`${p.key} ${i?'纬':'经'} ${correlation}`);
  }
});

test('州格纹双版本共用登记备注，出处与配方分开',()=>{
  const notes=new Map();
  for(const t of CLANS.filter(t=>t.region)){
    if(notes.has(t.region))assert.equal(t.registration,notes.get(t.region));
    notes.set(t.region,t.registration);
    const id=patternCard(t).id,html=browser.render(id,[]);
    assert.ok(html.includes(`data-ai-section="${id}:registration"`));
    assert.ok(html.includes(t.registration.excerpt));
    assert.ok(settSources(t).some(s=>s.site_id==='scottish-register-of-tartans'&&s.url.endsWith('ref='+t.registration.ref)));
    assert.ok(!t.countUrl.includes('tartanregister'));
  }
  assert.equal(notes.size,5);
  const us='#/region/world-840',co=us+'/adm1/us-co',ut=us+'/adm1/us-ut';
  assert.deepEqual(bookmarkChains([co,us]),[[1,0]]);
  assert.deepEqual(bookmarkChains([us,co,ut]),[]);
});

test('公开的登记格纹保留独立的沿革、原文节选及出处',()=>{
  for(const t of CLANS.filter(t=>t.ref&&t.sett&&!t.restricted)){
    const id=patternCard(t).id,html=browser.render(id,[]);
    assert.ok(html.includes(`data-ai-section="${id}:registration"`));
    assert.ok(html.includes('<blockquote lang="en">'));
    assert.ok(settSources(t).some(s=>s.url.endsWith('ref='+t.ref)));
  }
});

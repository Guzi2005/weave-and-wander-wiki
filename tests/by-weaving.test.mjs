import test from 'node:test';
import assert from 'node:assert/strict';
import {blueCheck} from '../public/experience/ribbon/by1953.js';
import {weavePaths} from '../public/experience/ribbon/weave.js';
import {ribbonPreset,ribbonSvg,insertRow,changeRow,parseRibbon,colorsAt} from '../public/experience/ribbon/model.js';
import {patternBrowser} from '../public/library/pattern-tree.js';
import {packRecipe,unpackRecipe} from '../public/experience/recipe-node.js';

test('图版 8 · 花心、交点、列缝和跨周期对角相接',()=>{
  const {width,height}=weavePaths(blueCheck);
  assert.deepEqual([width,height],[41.8,38]);
  assert.deepEqual(blueCheck.rows.slice(5,10).map(r=>r.slice(5,10)),['10101','01010','10101','01010','10101']);
  assert.ok(blueCheck.rows.slice(15,19).every(r=>r.slice(15,19)==='1111'));
  const {paths}=weavePaths({...blueCheck,rows:['10','01']});
  assert.match(paths[1],/M0.05 0h1v1h-1Z/);
  assert.match(paths[1],/M1.05 1h0.05l-0.05 -0.1Z/);
  assert.equal(paths[1].match(/l/g).length,8);
  assert.throws(()=>weavePaths({...blueCheck,rows:['13']}));
});

test('图版 8 · 配方三色、插入、恢复双色与导出',()=>{
  const p=ribbonPreset(blueCheck.id);
  assert.deepEqual(colorsAt(p,0),['#205e8c','#e5e6ce','#b0b592']);
  p.colors=[['#112233','#abcdef','#674012']];
  const multi=insertRow(p,1,'01').recipe;
  assert.deepEqual(unpackRecipe(packRecipe({name:'织纹',payload:multi})).payload,multi);
  for(const surface of ['grid','cross']){
    const svg=ribbonSvg({...multi,surface});
    for(const c of p.colors[0])assert.ok(svg.includes(c));
    assert.ok(!/undefined|NaN/.test(svg));
  }
  assert.equal(changeRow(p,0,'replace','01').recipe.colors[0].length,2);
  assert.throws(()=>parseRibbon({...p,colors:[['#ffffff','#000000']]}));
});
test('图版 8 · 目录与扫描页、生成器互联，图版 4 和 8 支持双编辑器',()=>{
  const page=patternBrowser({},n=>n.title);
  const album=page.render('by-ornament-1953',[]);
  assert.match(album,/蓝灰格纹/);
  assert.match(album,/<h1>Беларускі народны арнамент<\/h1>[^]*?class="by-album-book" href="#\/asset\/WW-BIB-BY-1953"[^>]*><img src="\/assets\/research\/by1953\/1.jpg"/);
  const updated=patternBrowser({bookCover:id=>id===bookId?'/media/current.webp':''},n=>n.title);
  assert.ok(updated.render('by-ornament-1953',[]).includes('/media/current.webp'));
  assert.ok(!updated.render('by-ornaments',[]).includes('by-album-book'));
  const red=page.render('by-ornament-1953-04',[]);
  assert.ok(red.includes(scanId(12)));
  assert.match(red,/plaid\?preset=by1953-04/);
  assert.match(red,/ribbon\?preset=by1953-04/);
  const html=page.render('by-ornament-1953-08',[]);
  assert.ok(html.includes(scanId(16)));
  assert.match(html,/ribbon\?preset=by1953-08/);
});

import {blockTemplate} from '../public/experience/plaid/block-editor.js';
import {makeExchange,readExchange,blockSvg} from '../public/experience/plaid/exchange.js';
import {blockPaths} from '../public/experience/plaid/grid.js';
import {wovenCharts} from '../public/experience/ribbon/by1953.js';
import {recipeBand} from '../public/experience/ribbon/model.js';

test('格纹与织带共用图版色格，调列缝不改变外框，保存后可回读',()=>{
  for(const chart of wovenCharts){
    const p=blockTemplate(chart.id),g=p.geometry;
    const original=weavePaths(chart);
    assert.deepEqual(blockPaths(g,chart.palette),original);
    if(chart.id==='by1953-04')assert.ok(Math.abs(original.width/original.height-51/52)<1e-6);
    for(const gap of [0,.25,.5]){
      g.gap=gap;
      const saved=readExchange(makeExchange(p));
      const band=parseRibbon({...ribbonPreset(chart.id),gaps:{[chart.id]:gap}});
      const paths=blockPaths(saved.geometry,chart.palette);
      assert.equal(paths.width,original.width);
      assert.equal(paths.paths[1],recipeBand(band,chart.id).path);
      assert.ok(blockSvg(saved).includes(paths.paths[1]));
      assert.ok(ribbonSvg(band).includes(paths.paths[1]));
    }
    g.gap=-1;
    assert.throws(()=>makeExchange(p));
  }
});

test('第二批民间织纹 · 17 色完整输出，边饰单列下段与扫描页',()=>{
  const browser=patternBrowser({},n=>n.title);
  const album=browser.render('by-ornament-1953',[]);
  for(const [id,name,page] of [['09','多色棋盘格',17],['10','红白菱格边饰',18]]){
    assert.ok(album.includes(name));
    const detail=browser.render('by-ornament-1953-'+id,[]);
    assert.ok(detail.includes(scanId(page)));
    for(const editor of ['plaid','ribbon'])assert.ok(detail.includes(editor+'?preset=by1953-'+id));
    if(id==='10')assert.match(detail,/图版 10 下段/);
  }
  const p=ribbonPreset('by1953-09'),colors=[...colorsAt(p,0)];
  assert.equal(colors.length,17);
  const project=blockTemplate(p.rows[0]);
  assert.equal(project.geometry.cells.length,18*72);
  assert.equal(new Set(project.geometry.cells.map(c=>c.colors[0])).size,17);
  colors[16]='#5678ab';
  const edited=parseRibbon({...p,colors:[colors]});
  for(const surface of ['grid','cross']){
    const svg=ribbonSvg({...edited,surface});
    for(const color of colors)assert.ok(svg.includes(color));
    assert.doesNotMatch(svg,/undefined|NaN/);
  }
});
import {weavingRecords,bookId,scanId} from '../public/library/by1953-sources.js';
import {recordImages} from '../public/library/image-library.js';
import {folkPlates} from '../public/library/by-weaving.js';
import {blockRole} from '../public/experience/plaid/grid.js';

test('白俄罗斯图版独立入图像库，关联原书及单纹，边饰展示三段',()=>{
  const images=recordImages(weavingRecords);
  assert.equal(images.length,11);
  for(const plate of folkPlates){
    const id=scanId(plate.page);
    assert.ok(images.some(i=>i.href==='#/asset/'+id));
    assert.equal(weavingRecords.find(r=>r.id===id).source.record_id,bookId);
    const html=patternBrowser({settReference:source=>{
      assert.equal(source.record_id,bookId);
      assert.ok(source.url.endsWith('arnamient.html#'+plate.page));
      return `<template data-source-book><a href="#/asset/${source.record_id}"></a></template>`;
    }},()=>null).render(plate.id,[]);
    assert.match(html,/<template data-source-site>[^]*?<small>参考图<\/small>/);
    assert.doesNotMatch(html.replace(/<template[^]*?<\/template>/g,''),/by-source|WW-IMG-BY|WW-BIB-BY|knihi.com|题名取自/);
    assert.ok(html.includes('#/asset/'+id)&&html.includes('#/asset/'+bookId));
    if(plate.chart.id==='by1953-10'){
      const width=weavePaths(plate.chart).width;
      assert.ok(decodeURIComponent(plate.cover).includes('viewBox="0 0 '+width*3+' 10"'));
      assert.equal(ribbonPreset(plate.chart.id).length,Math.round(width*3));
    }
  }
});
test('格纹按格心取色并保留跨列斜角',()=>{
  const grid=blockTemplate('by1953-04').geometry;
  grid.columns=grid.rows=2;
  grid.cells=[1,0,0,1].map(color=>({shape:'solid',colors:[color],rotation:0}));
  grid.cell=10;grid.pitchX=1.1;grid.gap=.1;
  assert.equal(blockRole(grid,10.8,9.9),1);
  assert.equal(blockRole(grid,10.8,5),0);
  assert.equal(blockRole(grid,11.2,10.1),1);
});

import {upperOctagons,octagonRepeat} from '../public/experience/ribbon/by1953.js';
import {motifStamps,chartStamps} from '../public/experience/sansheng/stamps.js';
import {packedPreset,compile,syntax} from '../public/experience/sansheng/recipe.js';
import {patternSvg} from '../public/experience/sansheng/render.js';

test('图版 10 上部保留收边，格纹与三生万物共用整幅色格',()=>{
  const {rows,id,stamp}=upperOctagons;
  assert.equal(rows.length,76);
  assert.deepEqual(rows.slice(8),octagonRepeat.rows.map(r=>r.repeat(3)));
  assert.ok(rows.slice(0,8).some(r=>r!==r.slice(0,22).repeat(3)));
  const grid=blockTemplate(id).geometry;
  assert.deepEqual([grid.columns,grid.rows],[66,76]);
  assert.equal(grid.cells.map(c=>c.colors[0]).join(''),rows.join(''));
  const r=packedPreset(),n=r.nodes[0];
  n.kind=stamp;
  delete n.detail;
  assert.deepEqual(compile(syntax(r)),r);
  assert.equal(motifStamps[stamp].chart,upperOctagons);
  assert.ok(patternSvg(r).includes('d="'+weavePaths(upperOctagons,true).paths[1]+'"'));
});

test('同一条目可在三个工坊打开，所有图版可回读配方并保留分色',()=>{
  for(const {id,chart} of folkPlates){
    const html=patternBrowser({},()=>null).render(id,[]);
    for(const tool of ['ribbon','plaid','sansheng'])assert.ok(html.includes(tool+'?preset='+chart.id));
    const r=packedPreset(),n=r.nodes[0];
    n.kind=chartStamps.get(chart.id);
    delete n.detail;
    assert.deepEqual(compile(syntax(r)),r);
    const stamp=motifStamps[n.kind];
    assert.equal(stamp.chart,chart);
    assert.equal(stamp.paths.length,chart.palette.length-1);
    const svg=patternSvg(r);
    for(const path of stamp.paths)assert.ok(svg.includes('d="'+path+'"'));
    for(const ink of chart.palette.slice(5))assert.ok(svg.includes(ink));
  }
});

test('图版 11 默认没有列缝，同色方块连续绘制，仍可手动分列',()=>{
  const chart=wovenCharts.find(c=>c.id==='by1953-11');
  assert.equal(chart.gap,0);
  const patch={...chart,rows:['2222','2222']};
  assert.equal(weavePaths(patch).paths[2],'M0 0H3.986799V2H0Z');
  assert.equal(weavePaths(patch,true).paths[2],'M-100 -100H100V100H-100Z');
  assert.equal(weavePaths({...patch,gap:.1}).paths[2].match(/M/g).length,4);
  assert.equal(blockTemplate(chart.id).geometry.gap,0);
  assert.match(ribbonSvg(ribbonPreset(chart.id)),/shape-rendering="crispEdges"/);
});

test('图版 13 下缘展示七组，图版 14 保留半高行与三枚空心斜十字',()=>{
  const border=folkPlates.find(p=>p.chart.id==='by1953-13'),flowers=folkPlates.find(p=>p.page===22);
  for(const [p,cols,rows,count] of [[border,10,13,7],[flowers,30,27,1]]){
    const grid=blockTemplate(p.chart.id).geometry;
    assert.deepEqual([grid.columns,grid.rows],[cols,rows]);
    const span=weavePaths(p.chart).width*count;
    assert.ok(decodeURIComponent(p.cover).includes('viewBox="0 0 '+span+' '+rows+'"'));
    assert.equal(ribbonPreset(p.chart.id).length,Math.round(span*(p===flowers?3:1)));
  }
  for(const row of [22,79,137])assert.equal(plate14.rows[row].slice(45,52),'0110110');
});

test('织纹标题行直接列出工坊图标，下载键仅在有多个文件时展开',()=>{
  const browser=patternBrowser({},()=>null);
  for(const {id,chart} of folkPlates){
    const html=browser.render(id,[]);
    const heading=html.match(/<div class="ap-detail-heading by-heading">([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(heading);
    assert.equal(heading.match(/class="by-tool"/g)?.length,chart===plate16?4:3);
    assert.equal(heading.includes('#/experience/pattern?preset='+chart.id+'"'),chart===plate16);
    for(const tool of ['plaid','ribbon','sansheng']){
      assert.ok(heading.includes(`href="#/experience/${tool}?preset=${chart.id}" aria-label=`));
    }
    assert.equal(heading.match(/class="ap-download-icon"/g)?.length,1);
    assert.equal(heading.includes('ap-download-menu'),chart===upperOctagons||chart===redFlower);
    assert.equal(heading.includes('by1953-10-repeat.svg'),chart===upperOctagons);
    assert.ok(heading.includes(`download="${id}.svg"`));
    assert.doesNotMatch(html,/打开编辑器|<summary>下载 SVG/);
  }
});

import {plate14,redFlower,plate15,birds} from '../public/experience/ribbon/by1953.js';
test('双鸟、单花与格纹细横线保留色格边界',()=>{
  assert.equal(birds.rows.length,95);
  assert.equal(birds.rows[0].length,72);
  assert.ok(redFlower.rows[0].split('').every(c=>c==='0'));
  assert.equal(redFlower.palette[0],'#eadbc6');
  const g=blockTemplate(plate15.id).geometry;
  assert.equal(g.rowEdges.length,92);
  assert.ok(Math.abs((g.rowEdges[2]-g.rowEdges[1])*46/91-.12)<1e-6);
  assert.equal(blockRole(g,1,91/46*g.cell),4);
});
import {resizeSelection,fillSelection,layerHeight,patternScale,moveGroup} from '../public/experience/ribbon/model.js';
test('选区等比调高，长度共用，混合模式随排序保存',()=>{
  const p={...ribbonPreset('01'),rows:['01','02','03'],fill:'fit'};
  const h=p.rows.map((_,i)=>layerHeight(p,i));
  const resized=resizeSelection(p,[0,2],(h[0]+h[2])*2);
  assert.deepEqual(resized.layers.map(l=>l.height),[2*h[0],h[1],2*h[2]]);
  const tile=fillSelection(resized,[0],'tile');
  const stretch=fillSelection(tile,[2],'stretch');
  const long=parseRibbon({...stretch,length:p.length*2});
  assert.deepEqual(patternScale(long,2),[4,2]);
  assert.deepEqual(patternScale(long,0),[1,1]);
  const next=moveGroup(long,[2],0);
  assert.deepEqual(next.layers.map(l=>l.fill),['stretch','tile','fit']);
  assert.deepEqual(parseRibbon(JSON.parse(JSON.stringify(next))),next);
  assert.match(ribbonSvg(next),/scale\(4 2\)/);
  assert.throws(()=>parseRibbon({...long,layers:[]}));
});

import {plate16,plate17} from '../public/experience/ribbon/measured.js';
import {cellBounds} from '../public/experience/ribbon/weave.js';

test('图版 16 保留逐格孔眼与变列宽，色格命中和交换数据一致',()=>{
  const project=blockTemplate(plate16.id);
  const g=readExchange(makeExchange(project)).geometry;
  assert.equal(g.boxes.filter(Boolean).length,253);
  assert.equal(weavePaths(plate16).paths[1].match(/M/g).length,253);
  const role=(x,y)=>blockRole(g,x*23/380*g.cell,y*23/380*g.cell);
  assert.equal(role(.4,1),0);
  assert.equal(role(.5,1),1);
  assert.equal(role(9.5,1),0);
  for(const [i,b] of g.boxes.entries()){
    if(!b)continue;
    const x=i%22,y=Math.floor(i/22);
    const px=(g.columnEdges[x]+g.columnEdges[x+1])/2*g.pitchX*g.cell;
    const py=(g.rowEdges[y]+g.rowEdges[y+1])/2*g.cell;
    assert.equal(blockRole(g,px,py),1);
    assert.equal(blockRole(g,px+g.columns*g.pitchX*g.cell,py+g.rows*g.cell),1);
  }
  project.geometry.boxes[0]=[0,0,2,1];
  assert.throws(()=>makeExchange(project));
});

test('图版 17 菱形列缝等宽，上下角各三格保持满格',()=>{
  const grid=blockTemplate(plate17.id).geometry;
  for(const [x,y] of [[17,0],[16,1],[18,1],[17,16],[16,15],[18,15]]){
    assert.deepEqual(cellBounds(grid,36*y+x),[0,0,1,1]);
    assert.equal(blockRole(grid,(x+.001)*grid.pitchX*grid.cell,(y+.5)*grid.cell),1);
  }
  for(const [y,row] of plate17.rows.entries())for(let x=9;x<25;x++){
    if(row.slice(x,x+2)!=='11')continue;
    const i=y*36+x;
    assert.ok(Math.abs((1-cellBounds(grid,i)[2]+cellBounds(grid,i+1)[0])*33.25-2.85)<1e-8);
  }
});

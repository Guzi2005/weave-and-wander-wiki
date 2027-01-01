import layers from '../public/experience/pattern/lt-op-layers.json' with {type:'json'};
import variants from '../public/library/lt-alternates.json' with {type:'json'};
import {imageInfo} from '../public/library/image-attribution.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ltOpRecords,ltSheet,opSheet,op08Sheet,op08Layout,op10Sheet,op10Layout,op12Sheet,op12Layout,op14Sheet,op14Layout,op16Sheet,op16Layout,plateNames,plateDir} from '../public/library/lt-op-sources.js';
import {proofId} from '../public/library/lt-op-proof.js';
import samples from '../public/library/lt-op-grid.json' with {type:'json'};
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {patternBrowser,patternTree} from '../public/library/pattern-tree.js';

test('三份文献和二十一份原页可反查，审核图不混入正式目录',()=>{
  const db={records:[]};
  includePrintBook(db);includePrintBook(db);
  for(const record of ltOpRecords){
    assert.equal(db.records.filter(r=>r.id===record.id).length,1);
    if(record.category==='图像')assert.ok(ltOpRecords.some(b=>b.id===record.source.record_id));
    const media=record.media[0],png=readFileSync('public'+media.path);
    assert.equal(png.readUInt32BE(16),media.width);
    assert.equal(png.readUInt32BE(20),media.height);
  }
  assert.equal(samples.length,86);
  const browser=patternBrowser({settReference:s=>s.record_id},()=>''),tree=patternTree([]);
  const index=browser.render('WW-PAT-LT-10',[]);
  assert.equal(index.match(/:style-/g).length,8);
  for(const cls of ['lt-line','lt-grid'])assert.equal(index.split('class="'+cls+'"').length-1,26);
  for(const [key,[x,y,w,h],units,marks,box] of samples){
    const id=proofId(key),html=browser.render(id,[]),sheet=key.startsWith('lt')?ltSheet:ltOpRecords.find(r=>r.id==='WW-IMG-PL-OPOLE-'+key.slice(3,5));
    assert.ok(!tree.nodes.has(id));
    assert.ok(html.includes(sheet.id)&&html.includes(sheet.source.record_id));
    assert.ok(x>=0&&y>=0&&x+w<=sheet.media[0].width&&y+h<=sheet.media[0].height);
    const svg=readFileSync('public'+plateDir+key+'.svg','utf8');
    assert.doesNotMatch(svg,/<image|href=|<script/);
    assert.ok(!html.includes('PDF 第'));
    const node=[...tree.nodes.values()].find(n=>n.plateKey===key);
    const approved=key.startsWith('op-')||!key.endsWith('b')&&!['12','28','31','06','08','09','10','11','15','20','21','36'].includes(key.slice(-2));
    assert.equal(Boolean(node),approved,key);
    assert.ok(html.includes(proofId(key)));
    if(sheet===op12Sheet)assert.ok(html.includes(op12Layout.id)&&node);
    assert.ok(plateNames[key].every(n=>n&&html.includes(n)));
    if(sheet===op14Sheet)assert.ok(html.includes(op14Layout.id)&&node);
    if(sheet===op16Sheet)assert.ok(html.includes(op16Layout.id)&&node);
    if(sheet===op10Sheet)assert.ok(html.includes(op10Layout.id)&&!html.includes(opSheet.id));
    assert.equal(html.match(/class="lop-thumb"/g).length,key.startsWith('lt')?(approved?26:9):samples.filter(r=>r[0].startsWith(key.slice(0,6))).length);
    if(sheet===op08Sheet)assert.ok(html.includes(op08Layout.id)&&!html.includes(opSheet.id));
    if(node){
      assert.ok(layers.find(([id])=>id===key)?.[1].layers.length,key);
      const detail=browser.render(node.id,[]);
      assert.ok(detail.includes('preset='+key)&&detail.includes(sheet.id));
      assert.ok(!detail.includes('叠合审核'));
    }
    if(units.lines){
      assert.equal(units.lines.filter(line=>line.endsWith('Z')).length,{'lt-10-25':3,'lt-10-07':1,'lt-10-24':5,'lt-10-32':0}[key]);
      assert.ok(svg.includes('fill="none"')&&svg.includes(units.lines.join(' ')));
      assert.ok(svg.includes('stroke-width="'+units.stroke+'"'));
    }else if(Array.isArray(units)){
      const n=Number(key.slice(-2));
      const newSample=[4,5,6,8,9,10,11,15,18,20,21,30,33,36,37].includes(n);
      if(key==='lt-10-28'){
        assert.notDeepEqual(units,units.slice().reverse());
      }else if(key==='lt-10-37b'){
        assert.equal(units.join(''),[...units.join('')].reverse().join(''));
      }else if(newSample){
        if([4,5,6,8,15,18,30,33].includes(n))assert.deepEqual(units,units.slice().reverse());
        if([4,5,8,9,15,18,30,33,37].includes(n))for(const r of units)assert.equal(r,[...r].reverse().join(''));
        if([10,11,21].includes(n))assert.equal(units.join(''),[...units.join('')].reverse().join(''));
      }else{
      const central=['lt-10-27','lt-10-34','lt-10-35'].includes(key);
      if(central)assert.equal(units.join(''),[...units.join('')].reverse().join(''));
      else if(['lt-10-29','lt-10-29b','lt-10-09b','lt-10-38'].includes(key))assert.notDeepEqual(units,units.slice().reverse());
      else if(key!=='lt-10-22')assert.deepEqual(units,units.slice().reverse());
      else assert.deepEqual(units.map(r=>r.slice(6,12)),units.map(r=>r.slice(12,18)));
      if(!central&&!['lt-10-13','lt-10-16'].includes(key))for(const r of units)assert.equal(r,[...r].reverse().join(''));
      }
      assert.equal(svg.match(/h1v1/g).length,units.join('').match(/1/g).length);
      assert.equal(html.match(/<rect /g)?.length||0,marks.length);
      assert.ok(box[0]+box[2]<w&&box[1]+box[3]<h);
    }else{
      assert.equal(svg.match(/<path /g).length,({"op-17-a":1,"op-17-b":1,"op-17-c":1,"op-17-d":1,"op-18-a":1,"op-18-b":2,"op-18-c":2,"op-18-d":2,"op-18-e":2,"op-18-f":3,"op-19-a":25,"op-19-b":9,"op-19-c":12,"op-20-a":11,"op-20-b":6,"op-20-c":5,'op-14-a':73,'op-14-b':12,'op-14-c':5,'op-14-d':21,'op-14-e':20,'op-16-a':1,'op-16-b':1,'op-16-c':12,'op-16-d':2,'op-16-e':1,'op-12-a':12,'op-12-b':6,'op-12-c':3,'op-12-d':2,'op-10-a':16,'op-10-b':3,'op-10-c':6,'op-10-d':7,'op-08-a':7,'op-08-b':14,'op-08-c':10,'op-08-d':4}[key]??units*2+(key.endsWith('c')?-1:0)));
      assert.ok(svg.includes('viewBox="'+[x,y,w,h].map(v=>v/4).join(' ')+'"'));
    }
  }
});

test('同一表号共用原图局部，方格和折线都能独立下载，引用不生成标签',()=>{
  const browser=patternBrowser({},()=>'');
  for(const [key,[,,w,h],unit] of samples.filter(([k])=>k.startsWith('lt-'))){
    const html=browser.render(proofId(key),[]);
    assert.equal(html.match(/data-variant=/g).length,2);
    const [other]=variants[key];
    const suffix=unit.lines?'-grid':'-line';

    for(const kind of ['grid','line']){
      const file=kind===suffix.slice(1)?key+suffix:key;
      assert.ok(html.includes('data-file="'+file+'"'));
      const source=readFileSync('public'+plateDir+file+'.svg','utf8');
      assert.doesNotMatch(source,/<image|href=|<script|round/);
      if(kind==='grid'){
        const [sx,sy=sx]=source.match(/scale\(([^)]+)\)/)[1].split(/[ ,]+/).map(Number);
        assert.equal(sx,sy,key);
      }else if(!key.endsWith('26')){
        assert.match(source,/stroke-linejoin="miter"/);
        assert.match(source,/stroke-linecap="square"/);
        for(const [,d] of source.matchAll(/ d="([^"]+)"/g)){
          for(const segment of d.split('M').slice(1)){
            const points=Array.from(segment.matchAll(/(-?[\d.]+) (-?[\d.]+)/g),m=>[+m[1],+m[2]]);
            if(segment.trim().endsWith('Z'))points.push(points[0]);
            for(let i=1;i<points.length;i++){
              const dx=Math.abs(points[i][0]-points[i-1][0]),dy=Math.abs(points[i][1]-points[i-1][1]);
              assert.ok(Math.min(dx,dy,Math.abs(dx-dy))<.002,key+' '+segment);
            }
          }
        }
      }
    }
    assert.equal(html.match(/class="lop-original"/g).length,key.endsWith('-36')?3:2);
    assert.equal(html.match(/class="lop-distribution"/g).length,1);
    assert.ok(html.includes('WW-BIB-LT-TUMENAS-2002'));

    const svg=readFileSync('public'+plateDir+key+suffix+'.svg','utf8');
    assert.ok(svg.includes('viewBox="0 0 '+w+' '+h+'"'));
    if(unit.lines)assert.equal(svg.match(/h1v1/g).length,other.join('').match(/1/g).length);
    else assert.ok(svg.includes(other.lines.join(' ')));
  }
  for(const record of ltOpRecords.filter(r=>r.category==='图像')){
    const info=imageInfo({record,entry:record.media[0]});
    assert.ok(info.includes(record.source.record_id+'?pdfPage='));
    assert.ok(info.includes(record.source.shortCitation));
    assert.equal(info.replace(/<[^>]+>/g,'').split(record.date_text).length,2);
    assert.ok(!info.includes('ap-image-description')&&!info.includes('tag'));
  }
});

test('23 号四个 V 形的黑白宽度比为 2∶1',()=>{
  const key='lt-10-23';
  const [, ,grid]=samples.find(r=>r[0]===key);
  const [line]=variants[key];
  const [x,y]=line.lines[0].slice(1).split('L')[0].split(' ').map(Number);
  const [a,b]=line.lines[1].slice(1).split('L')[0].split(' ').map(Number);
  const pitch=Math.abs((x-y)-(a-b))/Math.SQRT2;
  assert.ok(Math.abs(line.stroke/(pitch-line.stroke)-2)<.001);
  assert.equal(grid.length,13);
  for(let i=2;i<=10;i++)assert.equal(grid[i][i]+grid[i][12-i],'00');
  assert.equal(grid[6],'0001110111000');
});

test('表 10 已收录条目逐项匹配表 XIX，双版透底并共用原图',()=>{
  const browser=patternBrowser({settReference:s=>s.record_id},()=>''),tree=patternTree([]);
  for(const [number,no,count] of [['01',1,5],['02',2,5],['17',16,2],['19',18,2],['22',21,3],['25',24,2],['04',4,4],['05',5,5],['18',17,2],['30',29,2],['33',32,2],['37',36,1]]){
    const id='WW-PAT-LT-10-'+number,node=tree.nodes.get(id),html=browser.render(id,[]);
    assert.equal(node.regionalType.no,no);
    assert.equal(node.regionHrefs.length,count);
    assert.equal(node.tagIds.length,count+1);
    if(number==='25')assert.deepEqual(node.tagIds,['world-440','lt-dzukija','lt-suvalkija']);
    assert.ok(html.includes(node.nameZh)&&html.includes(node.native));
    assert.equal(html.match(/class="lop-original"/g).length,2);
    assert.equal(html.match(/class="lop-vector"/g).length,2);
    for(const {file} of node.variants){
      assert.ok(html.includes('download="'+file+'.svg"'));
      assert.doesNotMatch(readFileSync('public'+plateDir+file+'.svg','utf8'),/fill="(?:white|#fff(?:fff)?)"/i);
    }
    for(const href of node.regionHrefs)assert.ok(html.includes(href));
    for(const ref of node.related_ids)assert.ok(ltOpRecords.find(r=>r.id===ref).related_ids.includes(id));
  }
});

test('36 号整段与三连拼共用叠合工具，循环下载不带原图',()=>{
  const html=patternBrowser({},()=>'').render(proofId('lt-10-36'),[]);
  assert.equal(html.match(/viewBox="2346 1376 122 200"/g).length,3);
  assert.ok(html.includes('download="lt-10-36-repeat.svg"'));
  const tile=readFileSync('public'+plateDir+'lt-10-36-repeat.svg','utf8');
  assert.match(tile,/viewBox="0 0 122 200"/);
  assert.doesNotMatch(tile,/<image|href=|<script/);
});

test('09 折带黑白等宽，10 号仅三条平行带',()=>{
  const [chevrons]=variants['lt-10-09'];
  const tips=chevrons.lines.map(path=>[...path.matchAll(/(?:M|L)49\.5 ([.\d]+)/g)].map(m=>Number(m[1])).sort((a,b)=>a-b)).flat();
  assert.equal(tips.length,8);
  for(let i=1;i<tips.length;i++)assert.ok(Math.abs(tips[i]-tips[i-1]-25.2)<.001);
  assert.equal(variants['lt-10-10'][0].lines.length,3);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BEAD_SAMPLES,SHAPES,MATERIALS,PRESETS,makePreset,minimumLength,parseStrand,strandDrawing,strandLayout,exportStrandSvg} from '../public/experience/beads/model.js';
import {beadStamp} from '../public/experience/beads/facets.js';
import {readTray,saveTray} from '../public/experience/beads/tray.js';

test('珠盘重开后保留自由珠、常规珠和手动样珠，保存不覆盖其他标签页的不同样珠',()=>{
  let raw=null;
  const storage={getItem:()=>raw,setItem:(_,value)=>{raw=value;}};
  const tray=readTray(storage);
  const add=[...tray,{key:'custom-a',name:'手作珍珠',bead:{...tray[0].bead,shape:'baroque'}}];
  saveTray(storage,tray,add);
  const edit=tray.map((s,i)=>i<2?{...s,bead:{...s.bead,size:12.8}}:s);
  saveTray(storage,tray,edit);
  const saved=readTray(storage);
  assert.equal(saved.filter(s=>s.key==='free').length,1);
  assert.deepEqual(saved,[...edit,add.at(-1)]);
  saveTray(storage,saved,saved.filter(s=>s.key!=='custom-a'));
  assert.deepEqual(readTray(storage),edit);
});

test('观察角度改变投影与切面受光，不改变图纸和默认缩略图',()=>{
  const strand=makePreset(0), original=structuredClone(strand),thumb=exportStrandSvg(strand);
  const view={yaw:Math.PI/2,pitch:-.9};
  assert.notDeepEqual(strandLayout(strand).positions,strandLayout(strand,view).positions);
  for(const shape of ['nugget','baroque','pip','lentil']){
    const bead={...strand.beads[0],shape};
    assert.notEqual(beadStamp(bead,0,'sample',0),beadStamp(bead,0,'sample',1));
  }
  assert.doesNotMatch(strandDrawing(strand,view),/NaN|Infinity/);
  assert.deepEqual(strand,original);
  assert.equal(exportStrandSvg(strand),thumb);
});

test('所有珠形与材质都以有面积的可见切面着色，转动珠子会改变受光',()=>{
  for(const shape of Object.keys(SHAPES))for(const material of Object.keys(MATERIALS)){
    const bead={shape,material,color:'#749280'};
    const stamp=beadStamp(bead,.45,'sample');
    const outline=stamp.match(/<clipPath[^>]*><path d="([^"]+)"/)?.[1];
    assert.match(outline??'',/^M.*Z$/);
    assert.ok(new Set(stamp.match(/fill="#[0-9a-f]{6}"/g)).size>3);
    assert.doesNotMatch(stamp,/NaN|Infinity|stroke=/);
    assert.notEqual(stamp,beadStamp(bead,1.7,'sample'));
  }
});

test('串珠预设可独立改珠，导出后保留材质、形状、颜色与顺序',()=>{
  for(const [i] of PRESETS.entries()){
    const strand=makePreset(i), first={...strand.beads[0]};
    strand.beads[0]={shape:'disc',material:'glass',color:'#935cba',size:4.5};
    assert.deepEqual(makePreset(i).beads[0],first);
    assert.deepEqual(parseStrand(JSON.parse(JSON.stringify(strand))),strand);
    assert.match(exportStrandSvg(strand),/fill="#935cba"/);
  }
});

test('扩展珠型各有独立轮廓，混串图纸重开后保留线长与每颗珠型',()=>{
  const beads=Object.keys(SHAPES).map(shape=>({...BEAD_SAMPLES[0].bead,shape}));
  const outlines=beads.map(bead=>beadStamp(bead,.48,'sample').match(/<clipPath[^>]*><path d="([^"]+)"/)[1]);
  assert.equal(new Set(outlines).size,beads.length);
  const strand={...makePreset(0),beads,length:minimumLength(beads)};
  const reopened=parseStrand(JSON.parse(JSON.stringify(strand)));
  assert.deepEqual(reopened,strand);
  assert.ok(strandLayout(reopened).positions.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
});

test('线长独立于颗数和珠径，增长后露线，过短和无效图纸不予导入',()=>{
  const strand=makePreset(0), short=strandLayout(strand),long=strandLayout({...strand,length:180});
  assert.equal(short.positions.length,long.positions.length);
  assert.ok(long.positions[0].scale<short.positions[0].scale);
  assert.throws(()=>parseStrand({...strand,length:minimumLength(strand.beads)-.1}));
  for(const bead of [{...BEAD_SAMPLES[0].bead,color:'" onload="alert(1)'},{...BEAD_SAMPLES[0].bead,shape:['round']}]){
    assert.throws(()=>exportStrandSvg({...strand,beads:[bead]}));
  }
  const empty=parseStrand({...strand,length:3,beads:[]});
  assert.deepEqual(strandLayout(empty).positions,[]);
  assert.doesNotMatch(exportStrandSvg(empty),/NaN|Infinity/);
});

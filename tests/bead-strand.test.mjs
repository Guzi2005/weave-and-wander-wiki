import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BEAD_SAMPLES,SHAPES,MATERIALS,PRESETS,makePreset,minimumLength,parseStrand,strandDrawing,strandLayout,exportStrandSvg} from '../public/experience/beads/model.js';
import {beadStamp} from '../public/experience/beads/facets.js';
import {isSpecialSlot,readTray,saveTray} from '../public/experience/beads/tray.js';
import {preparePlacement} from '../public/experience/beads/placement.js';
import {cowriePoint,slitCentre,COWRIE_COLOR} from '../public/library/cowrie.js';
import {pressedMould} from '../public/experience/beads/pressed-mould.js';
import {pressedShadow} from '../public/experience/beads/pressed-glass.js';

test('旧陶瓷图纸和样珠按瓷打开，陶与瓷在同色混串中分别渲染并保存',()=>{
  const old={shape:'round',material:'ceramic',color:'#6eaaa1',size:9};
  const clay={...old,material:'earthenware'};
  assert.equal(MATERIALS[old.material],'瓷');
  assert.equal(MATERIALS[clay.material],'陶');
  const stored=[{key:'custom-old',name:'旧样珠',bead:old}];
  const tray=readTray({getItem:()=>JSON.stringify(stored)});
  assert.deepEqual(tray.find(slot=>slot.key==='custom-old').bead,old);
  assert.ok(tray.some(slot=>slot.name==='赤陶'&&slot.bead.material===clay.material));
  const strand={...makePreset(0),beads:[old,clay]};
  assert.deepEqual(parseStrand(JSON.parse(JSON.stringify(strand))),strand);
  for(const shape of Object.keys(SHAPES)){
    const porcelain=beadStamp({...old,shape},.72,'sample');
    const earthenware=beadStamp({...clay,shape},.72,'sample');
    assert.notEqual(porcelain,earthenware);
    assert.doesNotMatch(earthenware,/NaN|Infinity|undefined/);
  }
  assert.match(exportStrandSvg(strand),/fill="#583e31"/);
});

test('拖珠预览按最终珠宽在旋转后的串线上落位，原串在松手前保持原序',()=>{
  const strand=makePreset(0), original=structuredClone(strand);
  const shell=BEAD_SAMPLES.find(s=>s.bead.shape==='cowrie').bead;
  for(const view of [{yaw:0,pitch:0},{yaw:5.98,pitch:-1.35},{yaw:-3.1,pitch:.6}]){
    for(const from of [-1,0,4,strand.beads.length-1]){
      const bead=from===-1?shell:strand.beads[from];
      const plan=preparePlacement(strand,bead,from,view);
      const lifted=strand.beads.filter((_,i)=>i!==from);
      assert.deepEqual(plan.at(-1).strand.beads,lifted);
      assert.equal(plan.locate({x:0,y:0},4),null);
      for(let i=0;i<=lifted.length;i++){
        const preview=plan.at(i);
        assert.equal(preview.order[i],from);
        assert.equal(preview.strand.beads[i],bead);
        assert.deepEqual(preview.strand.beads.filter((_,j)=>j!==i),lifted);
        const {positions}=strandLayout(preview.strand,view);
        assert.equal(plan.locate(positions[i],3)?.slot,i);
      }
    }
  }
  assert.deepEqual(strand,original);
});

test('空串裸线能吸附第一颗，珠数和线长达到上限时禁止新增',()=>{
  const sample=BEAD_SAMPLES[0].bead,view={yaw:0,pitch:.5};
  const empty={...makePreset(0),beads:[]}, plan=preparePlacement(empty,sample,-1,view);
  const {radius}=strandLayout(plan.at(0).strand,view);
  const target=plan.locate({x:radius,y:0},4);
  assert.equal(target.slot,0);
  assert.ok(Math.abs(target.yaw-Math.PI/2)<.001);
  assert.equal(plan.locate({x:radius+5,y:0},4,0)?.slot,0);
  assert.equal(plan.locate({x:radius+8,y:0},4,0),null);
  const full={...empty,beads:Array(256).fill(sample),length:500};
  assert.equal(preparePlacement(full,sample,-1,view),null);
  assert.ok(preparePlacement(full,sample,0,view));
  const wide={...sample,shape:'cowrie',size:24};
  assert.equal(preparePlacement({...full,beads:Array(136).fill(wide)},wide,-1,view),null);
});

test('已有珠盘自动补上海贝，保留旧样珠和头带海贝的齿缝与壳背',()=>{
  const previous=[{key:'regular-0',name:'我的老样珠',bead:{...BEAD_SAMPLES[0].bead,size:12}}];
  const tray=readTray({getItem:()=>JSON.stringify(previous)});
  assert.deepEqual(tray.find(s=>s.key==='regular-0'),previous[0]);
  const {bead}=tray.find(s=>s.key==='special-cowrie');
  assert.equal(bead.shape,'cowrie');
  assert.equal(bead.color,COWRIE_COLOR);
  for(const x of [-.6,0,.6]){
    const y=slitCentre(x), z=Math.sqrt(1-x*x-y*y);
    assert.equal(cowriePoint(x,y,z)[3],1);
    assert.equal(cowriePoint(x,y,-z)[3],0);
  }
  const strand={...makePreset(0),beads:[bead]};
  assert.equal(parseStrand(strand).beads[0].shape,'cowrie');
  assert.match(exportStrandSvg(strand),/fill="#463a39"/);
});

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

test('所有珠形与材质都有独立轮廓和明暗，转动珠子会改变投影',()=>{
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

test('海贝和巴洛克珍珠使用连续曲面，特殊捷克珠兼容已编辑的旧珠盘',()=>{
  const old={key:'regular-10',name:'花瓣旧样',bead:{shape:'pip',color:'#cb7782',material:'glass',size:13}};
  const tray=readTray({getItem:()=>JSON.stringify([old])});
  assert.deepEqual(tray.find(s=>s.key===old.key),old);
  assert.deepEqual(tray.filter(s=>isSpecialSlot(s.key)).map(s=>s.bead.shape),['pip','lentil','cowrie','czechFlower','czechBird']);
  for(const shape of ['cowrie','baroque']){
    const bead=tray.find(s=>s.bead.shape===shape).bead;
    const svg=beadStamp(bead,.4,'brush',1.25);
    assert.match(svg,/<clipPath id="brush"><path d="M[^"]*C/);
    assert.doesNotMatch(svg,/crispEdges|stroke=/);
    assert.match(svg,/url\(#brush-tone\)/);
    assert.notEqual(svg,beadStamp({...bead,material:'metal'},.4,'brush',1.25));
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

test('捷克模压花珠和鸟珠有实体侧壁、双面起伏及沿串线的穿孔',()=>{
  for(const shape of ['czechFlower','czechBird']){
    const mesh=pressedMould(shape),flower=shape==='czechFlower';
    const heightAt=(x,y)=>{
      let nearest=Infinity,z=0;
      for(const p of mesh.vertices){
        const d=Math.hypot(p[0]-x,p[1]-y);
        if(d<nearest){nearest=d;z=p[2];}
        else if(d===nearest)z=Math.max(z,p[2]);
      }
      return z;
    };
    const crown=flower?heightAt(0,-6):heightAt(1.5,0);
    const recess=flower?heightAt(3,-3):heightAt(1.5,3.2);
    assert.ok(crown-recess>.8);
    assert.ok(mesh.indices.some(f=>f.kind==='bore')&&mesh.indices.some(f=>f.kind==='rim'));
    assert.ok(mesh.vertices.every(([x,y,z])=>Number.isFinite(x)&&Math.hypot(y,z)>.81));
    assert.ok(mesh.vertices.some(p=>p[2]<-3));
    const bead=BEAD_SAMPLES.find(s=>s.bead.shape===shape).bead;
    const shadow=(pitch)=>pressedShadow(shape,.38,pitch,'glass').match(/d="([^"]+)"/)[1];
    assert.notEqual(shadow(0),shadow(1.33));
    const stamp=beadStamp(bead,.38,'embossed',1.33);
    assert.notEqual(stamp,beadStamp(bead,.38,'embossed',-1.33));
    assert.ok(stamp.includes(shadow(1.33)));
    assert.match(stamp,/mask="url\(#embossed-density\)"/);
    assert.doesNotMatch(stamp,/Gradient|stroke=|Specular|NaN|Infinity/);
    assert.doesNotMatch(beadStamp({...bead,material:'ceramic'},.38,'clay',1.33),/<mask/);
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

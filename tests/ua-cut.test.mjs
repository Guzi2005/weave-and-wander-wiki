import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createForm} from '../public/experience/flat-cut/mannequin.js';
import {start,fitGraph,readGraph,bounds} from '../public/experience/flat-cut/graph.js';
import {assemble,tessellate} from '../public/experience/flat-cut/assembly.js';
import {sheet} from '../public/experience/flat-cut/sheet.js';
import {skirtMarks,uaCutInfo,uaCutColors,uaCutVariants,uaPreset,uaPresetVariant,uaTuckedSkirtRecipe,seamAllowance,uaSkirtSize,uaWaistSize,uaTuckHeight} from '../public/experience/flat-cut/ua-cut.js';

const han=/[\u4e00-\u9fff]/;
const rectangle=p=>{
  const b=bounds(p.points);
  return p.points.length===4&&p.points.every(([x,y])=>
    (x===b.x||x===b.x+b.w)&&(y===b.y||y===b.y+b.h));
};
const seam=(g,a,ae,b,be)=>g.seams.some(({a:left,b:right})=>
  (left[0]===a&&left[1]===ae&&right[0]===b&&right[1]===be)||
  (left[0]===b&&left[1]===be&&right[0]===a&&right[1]===ae));
const byName=(g,name)=>g.pieces.findIndex(p=>p.name===name);

test('乌克兰抽褶裙预设可通过路由键加载并往返保存',()=>{
  const g=start(uaPreset);
  assert.equal(g.name,uaCutInfo.name);
  assert.equal(g.source.group,'乌克兰');
  assert.equal(g.source.preset,uaPreset);
  assert.equal(g.source.variant,'green');
  assert.equal(g.source.seamAllowance,seamAllowance+' cm 缝份已计入裁片');
  assert.deepEqual(readGraph(JSON.parse(JSON.stringify(g))),g);
  assert.deepEqual(start(uaPreset+'-green'),g);
  assert.equal(uaPresetVariant(uaPreset),'green');
  assert.equal(uaPresetVariant(uaPreset+'-black'),'black');
  assert.equal(uaPresetVariant('long'),null);
  for(const p of g.pieces)assert.match(p.name,han);
  const svg=sheet(g,'',true);
  assert.doesNotMatch(svg,/data-grip|NaN|undefined/);
  for(const p of g.pieces)assert.ok(svg.includes(p.name),p.name);
});

test('乌克兰抽褶裙为两片矩形裙身、侧缝与含缝份腰头',()=>{
  const g=start(uaPreset);
  const panels=g.pieces.filter(p=>p.name.endsWith('裙片'));
  assert.deepEqual(panels.map(p=>p.name),['前裙片','后裙片']);
  for(const p of panels){
    assert.ok(rectangle(p),p.name);
    const {w,h}=bounds(p.points);
    assert.equal(w,uaSkirtSize.finishedWidth+2*seamAllowance);
    assert.equal(h,uaSkirtSize.finishedLength+2*seamAllowance+4*uaTuckHeight);
  }
  const waists=g.pieces.filter(p=>p.name.endsWith('腰头'));
  assert.deepEqual(waists.map(p=>p.name),['前腰头','后腰头']);
  for(const p of waists){
    assert.ok(rectangle(p),p.name);
    const {w,h}=bounds(p.points);
    assert.equal(w,uaWaistSize.finishedLength/2+2*seamAllowance);
    assert.equal(h,uaWaistSize.finishedHeight+2*seamAllowance);
  }
  const front=byName(g,'前裙片'),back=byName(g,'后裙片');
  const fw=byName(g,'前腰头'),bw=byName(g,'后腰头');
  assert.ok(seam(g,front,1,back,1));
  assert.ok(seam(g,front,3,back,3));
  const join=g.seams.find(s=>s.a[0]===front&&s.a[1]===0);
  assert.deepEqual(join,{a:[front,0],b:[fw,2],flip:true});
  assert.ok(seam(g,back,0,bw,2));
  assert.ok(seam(g,fw,1,bw,1));
  assert.ok(seam(g,fw,3,bw,3));
  assert.equal(g.seams.length,6);
});

test('横折在两幅裙身内留量并标记，饰带不生成悬空裁片',()=>{
  for(const key of ['green','black']){
    const g=start(uaPreset+'-'+key);
    assert.equal(g.pieces.length,4);
    const marks=skirtMarks(key,bounds(g.pieces[0].points).h);
    assert.equal(marks.filter(m=>!m.color).length,4);
    assert.equal(marks.filter(m=>m.color).length,key==='green'?1:2);
    assert.equal(sheet(g).match(/stroke-dasharray="2 1"/g).length,8);
  }
});

test('乌克兰抽褶裙裁片可三角化、缝合与垂挂求解',()=>{
  for(const key of [uaPreset,uaPreset+'-black']){
    const g=start(key);
    for(const p of g.pieces){
      const {samples,tri}=tessellate(p.points,9);
      assert.equal(new Set(tri).size,samples.length,p.name);
      for(let i=0;i<tri.length;i+=3){
        const [a,b,c]=tri.slice(i,i+3);
        const [[x,y],[u,v],[m,n]]=[samples[a],samples[b],samples[c]];
        assert.ok((u-x)*(n-y)-(v-y)*(m-x)>1e-8,key+p.name);
      }
    }
    const model=assemble(g);
    assert.equal(model.children.length,g.pieces.length);
    for(let i=0;i<20;i++)model.userData.advance();
    for(const mesh of model.children){
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite),mesh.userData.index);
      assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite),mesh.userData.index);
    }
  }
});

test('平裁编辑器为预设提供中文入口、配色切换与纸样选项',()=>{
  const editor=readFileSync(new URL('../public/experience/flat-cut/editor.js',import.meta.url),'utf8');
  assert.match(editor,/uaPresetVariant/);
  assert.match(editor,/value="ua-tucked-skirt"/);
  assert.match(editor,/乌克兰/);
  assert.match(editor,/fc-ua-variant/);
  assert.match(editor,/uaCutVariants/);
  for(const {label} of Object.values(uaCutVariants))assert.match(label,han);
});

test('平裁读取裙节点参数，按指定折数留布，完整缝合才启用裙装求解',()=>{
 const g=readGraph({schema:'ww-node-recipe-v1',id:uaPreset,parameters:{
  uaBlack:'black',uaLength:1.1,uaFull:1.1,uaDepth:.015,uaAbove:1,uaBelow:0
 }});
 assert.equal(sheet(g).match(/stroke-dasharray="2 1"/g).length,2);
 assert.ok(Math.abs(bounds(g.pieces[0].points).h-(76*1.1+2+.03*76/1.09))<1e-6);
 assert.deepEqual(readGraph(JSON.parse(JSON.stringify(g))),g);
 const a=assemble(g);
 assert.equal(a.userData.gathered,true);
 assert.equal(a.children[0].children.length,2);
 assert.equal(a.userData.advance(1/60,.05),true);
 g.seams.pop();
 assert.equal(assemble(g).userData.gathered,undefined);
});

test('罩裙四幅直布平行经线、腰头抽褶，试穿与入库配方共用六道折和绿紫绿黄经条',()=>{
 const g=start(uaPreset+'-stripe'),s=assemble(g);
 assert.equal(g.seams.length,10);
 assert.deepEqual(readGraph(g),g);
 assert.ok(s.userData.gathered);
 assert.equal(g.pieces.length,6);
 const panels=g.pieces.slice(0,4);
 assert.ok(panels.every(rectangle));
 assert.equal(panels.reduce((n,p)=>n+bounds(p.points).w-2,0),272);
 const stripes=[...sheet(g).matchAll(/<polygon points="([^"]+)" fill="#(?:07313b|302e40|998451)"\/>/gi)];
 assert.equal(stripes.length,28*4);
 for(const [,points] of stripes){
  const [a,b,c,d]=points.split(' ').map(p=>p.split(',').map(Number));
  assert.equal(a[0],d[0]);assert.equal(b[0],c[0]);
 }
 assert.equal(g.source.variant,'stripe');
 const marks=skirtMarks('stripe',100);
 assert.equal(marks.length,6);
 assert.ok(marks.every(m=>!m.color));
 const motif=JSON.parse(readFileSync('public/assets/motifs/manifest.json','utf8')).entries[0].parameters;
 assert.deepEqual(motif.sequence.map(s=>s.role),['green','purple','green','yellow']);
 assert.equal(motif.repeat_count,28);
 for(const panel of s.children.slice(0,4)){
  assert.equal(panel.children.length,0);
  const tex=panel.material.map;
  assert.equal(Math.abs(tex.repeat.x),7);
  const bytes=Buffer.from(tex.image.data);
  motif.sequence.forEach(({color,u0,u1},i)=>{
   assert.equal(u0,[0,3,5,8][i]/280);assert.equal(u1,[3,5,8,10][i]/280);
   for(let k=Math.round(u0*280);k<Math.round(u1*280);k++)assert.equal(bytes.subarray(k*4,k*4+4).toString('hex'),color);
  });
  const a=panel.geometry.attributes.position,step=85;
  const ring=j=>Array.from({length:step},(_,i)=>a.getY(j+i));
  const hem=ring(a.count-step);
  assert.ok(Math.max(...hem)-Math.min(...hem)<.1);
  const span=j=>ring(j).slice(1).reduce((total,_,i)=>total+Math.hypot(
    a.getX(j+i+1)-a.getX(j+i),a.getZ(j+i+1)-a.getZ(j+i)),0);
  assert.ok(span(a.count-step)>2.7*span(0));
  let returns=0;
  for(let i=step;i<a.count;i+=step)if(a.getY(i)>a.getY(i-step))returns++;
  assert.equal(returns,6);
 }
});

test('条纹罩裙按布点独立摆动，缝边共享位移，腰口固定',()=>{
 const s=assemble(start(uaPreset+'-stripe'));
 const [a,b]=s.children.map(o=>o.geometry.attributes.position);
 const x=a.array.slice();
 for(let i=0;i<12;i++)s.userData.advance(1/60,.04);
 assert.equal(a.getY(0),x[1]);
 const last=a.count-85;
 assert.ok(Math.abs(a.getX(last)-x[3*last])>.001);
 assert.ok(Math.abs(a.getX(last+84)-b.getX(last))<1e-6);
 assert.ok(Math.abs(a.getY(last+84)-b.getY(last))<1e-6);
 s.userData.reset();
 assert.deepEqual(a.array,x);
});

test('成人条纹罩裙按人台截面收腰，保留直幅裙长和垂坠量',()=>{
 const data=Uint8Array.from(readFileSync('public/experience/flat-cut/forms.bin')).buffer;
 for(const kind of ['female','male']){
  const body=createForm(data,kind),form=body.userData.form;
  const skirt=assemble(fitGraph(start(uaPreset+'-stripe'),kind),body);
  const ring=skirt.children.slice(4).map(m=>m.geometry.attributes.position);
  const zs=ring.flatMap(a=>Array.from({length:97},(_,i)=>a.getZ(a.count-1-i)+skirt.position.z));
  const waist=form.tape.waist.map(v=>v.z);
  for(const extremum of [Math.max,Math.min])
   assert.ok(Math.abs(extremum(...zs)-extremum(...waist))<.007);
  const panel=skirt.children[0].geometry.attributes.position;
  const drop=panel.getY(0)-panel.getY(panel.count-1);
  assert.ok(drop>.40*form.H&&drop<.52*form.H);
  assert.ok(Math.abs(panel.getX(panel.count-1))<.20*form.H);
 }
});

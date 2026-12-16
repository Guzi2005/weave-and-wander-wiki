import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {handleAccounts} from '../cloud/accounts.mjs';
import {accounts} from '../lib/accounts.mjs';
import {packRecipe,unpackRecipe} from '../public/experience/recipe-node.js';
import {defaultSkirt,parseSkirt,exportSkirtSvg} from '../public/experience/skirt-model.js';
import {rules,ruleProgram,domain,edgeKnots,vertex,point} from '../public/experience/sansheng/symmetry.js';
import {scopeAt,ruleSettings,chain,compile,syntax,parsePattern,patternPreset,packedPreset,titles,splitMotif,silkPreset,partNames} from '../public/experience/sansheng/recipe.js';
import {collection,sourceUrl,specimen} from '../public/experience/sansheng/collection.js';
import {timeline} from '../public/experience/sansheng/playback.js';
import {ruleArtwork} from '../public/experience/sansheng/rule-motion.js';
import {drawRepeat,spaced,instances,layout,patternSvg,catIcon} from '../public/experience/sansheng/render.js';
import {repeatCount} from '../public/experience/sansheng/fill.js';
import {projection,graph,insert,removeNode,setWire} from '../public/experience/sansheng/graph.js';

test('三生万物 · 各连续图标用同色深浅区分原猫和副本',()=>{
  for(const [id] of rules){
    const tones=[...ruleArtwork(id,'M0 0').matchAll(/fill-opacity="([\d.]+)"/g)].map(m=>Number(m[1]));
    assert.equal(tones.length,ruleProgram(id).marks.length);
    assert.equal(tones[0],1);
    assert.ok(tones[1]<.6 && tones.every(t=>t>=.4 && t<=1));
  }
});

test('三生万物 · 动画的透明纹样层不填底，底布层不绘制猫身',t=>{
  const original=globalThis.Path2D;
  t.after(()=>{if(original)globalThis.Path2D=original;else delete globalThis.Path2D});
  globalThis.Path2D=class{constructor(d){this.d=d}};
  const recipe=patternPreset(collection.length),{fabric,color,tile}=chain(recipe);
  Object.assign(color,{cycle:2,step:1,alternate:true});
  fabric.kind='paper';tile.line=2;
  const spec=layout(recipe),cat=spec.tileArt[0].paths[0].path;
  function capture(layer){
    const fills=[],ctx={
      save(){},restore(){},scale(){},transform(){},clip(){},stroke(){},
      fillRect(){fills.push('background')},fill(path){fills.push(path.d)}
    };
    drawRepeat(ctx,spec,400,200,layer);
    return fills;
  }
  const ground=capture('ground'),art=capture('art');
  assert.ok(ground.includes('background')&&ground.includes(spec.contour));
  assert.ok(!ground.includes(cat));
  assert.ok(art.includes(cat));
  assert.ok(!art.includes('background')&&!art.includes(spec.contour));
  assert.deepEqual(capture('all'),[...ground,...art]);
});

test('三生万物 · 播放按输入依赖展开，完成后各层与原配方相同',()=>{
  for(const i of titles.keys()){
    const recipe=patternPreset(i),before=syntax(recipe);
    const {steps,duration}=timeline(recipe);
    assert.equal(steps[0].start,0);
    assert.equal(steps.at(-1).end,duration);
    assert.equal(steps.at(-1).id,chain(recipe).out.id);
    steps.forEach((s,j)=>{
      if(j)assert.equal(s.start,steps[j-1].end);
      assert.ok(s.end>s.start);
      assert.ok(['tile','stitch'].includes(chain(recipe).byId.get(s.view).op));
    });
    const evaluated=instances(recipe,null,null,()=>1);
    assert.ok(evaluated.every(a=>a.opacity===1));
    assert.deepEqual(evaluated.map(({n,m})=>({n,m})),instances(recipe));
    assert.equal(syntax(recipe),before);
  }
  const silk=silkPreset(),joins=timeline(silk).steps.filter(s=>chain(silk).byId.get(s.id).op==='stitch');
  assert.equal(joins.length,2);
  assert.equal(joins[1].id,chain(silk).plane.id);
  const dots=patternPreset(titles.indexOf('方点八瓣花'));
  assert.ok(timeline(dots).steps.some(s=>s.label.includes('布点')));
  const scatter=dots.nodes.find(n=>n.op==='scatter');
  const half=instances(dots,null,scatter.id,()=>.5);
  assert.ok(half.some(a=>a.opacity>0&&a.opacity<1));
});

test('三生万物 · 全部连续语法从单个原型逐步生成并还原真实排布',()=>{
  for(const [id] of rules){
    const {marks,steps}=ruleProgram(id),d=domain(id);
    const visible=new Set([0]);
    assert.deepEqual(marks[0],[1,0,0,1,0,0]);
    for(const {copies,op} of steps){
      assert.ok(copies.length);
      for(const {from,to,replace,mid} of copies){
        assert.ok(visible.has(from),id);
        assert.equal(visible.has(to),!!replace);
        if(op==='slide')assert.deepEqual(mid.slice(0,4),marks[to].slice(0,4));
      }
      copies.forEach(({to})=>visible.add(to));
    }
    assert.equal(visible.size,marks.length);
    assert.deepEqual(new Set(marks.slice(0,d.group.length)),new Set(d.group));
    assert.equal(steps.some(x=>x.op==='down'),!d.band&&d.group.length<4);
  }
  assert.deepEqual(ruleProgram('pg').steps.map(x=>x.op),['reflect','slide','across','down']);
  assert.deepEqual(ruleProgram('p6m').steps.map(x=>x.copies.length),[1,1,1,1,1,6,12]);
});

test('三生万物 · 原型分解保留图层，部件可独立变换与移除',()=>{
  for(const [i,item] of collection.entries()){
    const r=packedPreset(i),split=patternPreset(i);
    assert.deepEqual(splitMotif(r,'n0'),split);
    const leaves=split.nodes.filter(n=>n.op==='motif');
    assert.ok(leaves.length>=2);
    for(const leaf of leaves){
      assert.equal(leaf.kind,item.kind);
      assert.ok(partNames(item.kind)[leaf.part]);
      assert.ok(instances(split).some(a=>a.n===leaf));
    }
    const first=instances(split)[0].n;
    const before=patternSvg(split);
    first.ink=3;
    assert.notEqual(patternSvg(split),before);
    const [removed]=removeNode(split,first.id);
    assert.ok(instances(removed).length<instances(split).length);
    assert.deepEqual(compile(syntax(removed)),removed);
  }
});

test('三生万物 · 方点共用一个原型，长短瓣分别环列，跨缝方点只需一个锚点',()=>{
  const recipe=patternPreset(titles.indexOf('方点八瓣花'));
  const rings=recipe.nodes.filter(n=>n.op==='radial');
  assert.deepEqual(rings.map(n=>[n.copies,n.angle]),[[4,0],[4,45]]);
  const stamps=recipe.nodes.find(n=>n.op==='scatter');
  const count=()=>instances(recipe).filter(({n})=>n.id===stamps.inputs[0]).length;
  assert.equal(count(),40);
  stamps.points[0]=[-.7,-.5];
  assert.equal(count(),39);
  stamps.points[0]=[.99,.99];
  assert.equal(count(),42);
  stamps.points[0]=[1.2,0];
  assert.throws(()=>parsePattern(recipe),/范围/);
});

test('三生万物 · 丝织品拼接、嵌套边纹、节点方向与边界',()=>{
  const r=silkPreset(),{plane,tiles}=chain(r),spec=layout(r);
  assert.equal(tiles.length,3);
  assert.equal(spec.sections.length,3);
  assert.equal(spec.sections[0].mirror,true);
  assert.equal(spec.sections[0].index,spec.sections[2].index);
  assert.equal(spec.children[1].sections.length,2);
  const html=graph(r,plane.id);
  assert.deepEqual([...html.matchAll(/data-op="(\w+)"/g)].map(m=>m[1]).sort(),r.nodes.map(n=>n.op).sort());
  assert.equal(html.match(/data-preview=/g).length,r.nodes.length);
  assert.equal(html.match(/marker-end=/g).length,r.nodes.reduce((s,n)=>s+n.inputs.length,0));
  assert.deepEqual(compile(syntax(r)),r);
  plane.axis='x';
  assert.match(patternSvg(r),/rotate\(90\)/);
  assert.equal(chain(removeNode(r,plane.id)[0]).tiles.length,1);
  assert.equal(chain(insert(patternPreset(),'n2','stitch')[0]).tiles.length,2);
  assert.throws(()=>setWire(r,plane.id,plane.id,0),/循环/);
  plane.repeatA=99;
  assert.throws(()=>parsePattern(r),/范围/);
});

test('三生万物 · 旧配方的色卡与材质迁入全局域，时间线只剩构成操作',()=>{
  const recipe=packedPreset(),{out,color,fabric,tile}=chain(recipe);
  const legacy={...recipe,nodes:[...recipe.nodes.filter(n=>n!==out),
    {id:'paint',op:'color',inputs:[tile.id],...color},
    {id:'cloth',op:'fabric',inputs:['paint'],...fabric},
    {id:out.id,op:'out',inputs:['cloth']}]};
  assert.deepEqual(parsePattern(legacy),recipe);
  assert.deepEqual(compile(syntax(legacy)),recipe);
  assert.equal(patternSvg(legacy),patternSvg(recipe));
  assert.deepEqual(timeline(recipe).steps.map(s=>s.id).filter(id=>id!==tile.id),['n0',out.id]);
  assert.equal((graph(recipe,out.id).match(/data-domain=/g)||[]).length,1);
  assert.deepEqual(out.inputs,[tile.id]);
  legacy.nodes.at(-2).inputs=[tile.id];
  assert.throws(()=>parsePattern(legacy));
});

test('三生万物 · 嵌套域按分支继承，色卡和材质可独立覆盖',()=>{
  const r=patternPreset(collection.length),{byId,out,plane}=chain(r);
  const branch=r.nodes.find(n=>n.catIndex===1);
  const pair=r.nodes.find(n=>n.inputs.includes(branch.id));
  const paint=structuredClone(out.scope.color);
  paint.palette[2]='#227755';paint.step=1;paint.cycle=3;
  pair.scope={color:paint};
  branch.scope.fabric={kind:'silk',amount:51,grain:5};
  const spec=layout(r);
  assert.equal(spec.stride,3);
  assert.equal(spec.mixed,true);
  assert.deepEqual(spec.tileArt.map(a=>a.color.palette[2]),['#227755','#227755','#52393a','#52393a']);
  assert.deepEqual(spec.tileArt.map(a=>a.fabric.kind),['linen','silk','linen','linen']);
  assert.equal(scopeAt(r,branch.id).color,paint);
  assert.equal(scopeAt(r,'n0').color,out.scope.color);
  assert.equal(scopeAt(r,plane.id).fabric,out.scope.fabric);
  assert.equal(byId.get(branch.id).inputs[0],'n0');
  const svg=patternSvg(r);
  assert.match(svg,/#227755/);
  for(const [,id] of svg.matchAll(/href="#([^"]+)"/g))assert.ok(svg.includes('id="'+id+'"'));
  pair.folded=true;
  assert.equal(patternSvg(compile(syntax(r))),svg);
  assert.deepEqual(unpackRecipe(packRecipe({name:'域',payload:r})).payload,r);
  delete pair.scope;
  assert.equal(scopeAt(r,branch.id).color,out.scope.color);
  assert.equal(scopeAt(r,branch.id).fabric.kind,'silk');
  branch.scope.fabric.kind='invalid';
  assert.throws(()=>parsePattern(r));
});

test('三生万物 · 拼接域只覆盖所选纹带，解除后恢复原配方',()=>{
  const r=silkPreset(),{plane,byId,fabric,color}=chain(r),original=patternSvg(r);
  const trim=byId.get(plane.inputs[1]),edge=byId.get(trim.inputs[0]);
  trim.scope={fabric:{kind:'paper',amount:0,grain:1}};
  edge.scope={color:structuredClone(color)};
  edge.scope.color.palette[0]='#002266';
  const [main,border]=layout(r).children;
  assert.equal(main.fabric,fabric);
  assert.deepEqual(border.children.map(c=>c.fabric.kind),['paper','paper']);
  assert.equal(border.children[0].color.palette[0],'#002266');
  assert.equal(border.children[1].color,color);
  assert.match(patternSvg(r),/#002266/);
  delete trim.scope;delete edge.scope;
  assert.equal(patternSvg(r),original);
});

test('三生万物 · 四猫排布、折尾单猫与旧版原型兼容',()=>{
  const recipe=patternPreset(titles.indexOf('安第斯猫纹'));
  const {color,tile}=chain(recipe);
  assert.equal(tile.aspect,85);
  const cat=specimen('cats');
  assert.ok(cat.note.includes('待考'));
  assert.ok(readFileSync(new URL('../public/experience/sansheng/sources/'+cat.image,import.meta.url)).length>1000);
  const icon=catIcon();
  assert.doesNotMatch(icon,/NaN|undefined|<image/);
  for(const hex of cat.palette)assert.ok(icon.includes(hex));
  const svg=patternSvg(recipe);
  for(const hex of cat.palette)assert.ok(svg.includes(hex));
  color.palette[1]='#010203';
  assert.notEqual(color.palette[1],cat.palette[1]);
  const legacy=packedPreset(collection.length);
  assert.equal(layout(recipe).tileArt[0].paths.length*4,layout(legacy).tileArt[0].paths.length);
  assert.deepEqual(layout(recipe).tileArt.flatMap(a=>a.paths.map(p=>p.slot)),layout(legacy).tileArt[0].paths.map(p=>p.slot));
  assert.equal(recipe.nodes.filter(n=>n.op==='motif').length,1);
  assert.equal(recipe.nodes[0].kind,'cat');
  const poses=recipe.nodes.filter(n=>n.scope?.local);
  assert.deepEqual(poses.map(n=>n.inputs),Array(4).fill(['n0']));
  assert.deepEqual(poses.map(n=>n.flip),[false,false,true,true]);
  poses[2].scope.local[3]='#223344';
  const art=layout(recipe).tileArt;
  assert.deepEqual(art.map(a=>a.paths.some(p=>p.slot==='#223344')),[false,false,true,false]);
  assert.ok(patternSvg(recipe).includes('#223344'));
  assert.throws(()=>parsePattern({...recipe,nodes:[...recipe.nodes,{...poses[0],id:'bad',local:['url(x)',1,2,3,4]}]}));
  assert.deepEqual(parsePattern(legacy),legacy);
  assert.deepEqual(compile(syntax(recipe)),recipe);
  recipe.nodes[0].kind='flag';
  delete recipe.nodes[0].detail;
  assert.deepEqual(parsePattern(recipe),recipe);
});

test('三生万物 · 上游组合可嵌套打包、复用和重新展开，保留外部共享连接',()=>{
  const recipe=patternPreset(collection.length),original=patternSvg(recipe);
  const {byId,tile}=chain(recipe),group=byId.get(byId.get(tile.inputs[0]).inputs[0]);
  const pair=byId.get(group.inputs[0]);
  pair.folded=true;
  const view=projection(recipe);
  assert.deepEqual(view.nodes.find(n=>n.id===pair.id).inputs,['n0']);
  assert.ok(view.nodes.some(n=>n.id==='n0'));
  group.folded=true;
  assert.equal(projection(recipe).owner.get('n0'),group.id);
  assert.ok(!graph(recipe,group.id,null).includes('data-preview="n0"'));
  assert.equal(patternSvg(compile(syntax(recipe))),original);
  const [r]=insert(recipe,group.id,'reuse');
  assert.equal(instances(r).length,8);
  assert.equal(r.nodes.filter(n=>n.op==='motif').length,1);
  delete group.folded;delete pair.folded;
  assert.equal(projection(recipe).nodes.length,recipe.nodes.length);
  assert.equal(patternSvg(recipe),original);
});

test('三生万物 · 连续方式独立记忆几何与移色参数',()=>{
  const recipe=packedPreset(collection.length),{tile}=chain(recipe);
  tile.settings={};
  for(const [i,[id]] of rules.entries()){
    tile.rule=id;
    const original=patternSvg(recipe);
    tile.settings[id]={...ruleSettings(tile),scale:70+i,x:8,y:-5,angle:24};
    const moved=patternSvg(recipe);
    assert.notEqual(original,moved);
    Object.assign(tile.settings[id],{mirrorInk:1,turnInk:1});
    if(domain(id).group.length>1)assert.notEqual(patternSvg(recipe),moved);
  }
  assert.deepEqual(compile(syntax(recipe)),recipe);
  tile.rule=rules[0][0];
  assert.equal(ruleSettings(tile).scale,70);
  tile.settings[tile.rule].scale=0;
  assert.throws(()=>parsePattern(recipe));
});

test('三生万物 · 间距只移动单元中心，保留原型比例、角度与周期配色',()=>{
  const r=packedPreset(collection.length),{tile,color}=chain(r);
  Object.assign(color,{cycle:3,step:1});
  for(const [id] of rules){
    tile.rule=id;
    const before=layout(r),d=before.d;
    tile.settings={[id]:{...ruleSettings(tile),gapX:35,gapY:-20}};
    const after=layout(r);
    near(after.width,before.width*1.35);
    near(after.height,before.height*(d.band?1:.8));
    assert.deepEqual(after.tileArt,before.tileArt);
    for(const m of d.group){
      const shifted=spaced(after,m),[x,y]=point(m,d.s),[u,v]=point(shifted,d.s);
      assert.deepEqual(shifted.slice(0,4),m.slice(0,4));
      near(u,x*1.35);near(v,y*(d.band?1:.8));
    }
    const svg=patternSvg(r);
    assert.ok(svg.includes('width="'+after.width+'" height="'+after.height+'"'));
    assert.doesNotMatch(svg,/undefined|NaN|Infinity/);
    assert.deepEqual(compile(syntax(r)),r);
  }
  const options=tile.settings[tile.rule];
  for(const value of [-41,151,NaN]){
    options.gapX=value;
    assert.throws(()=>parsePattern(r),/范围/);
  }
  delete options.gapX;delete options.gapY;
  assert.equal(ruleSettings(chain(parsePattern(r)).tile).gapX,0);
});

test('三生万物 · 馆藏图谱的原图、参数边界与旧配方兼容',()=>{
  assert.equal(collection.length,7);
  assert.equal(new Set(collection.map(s=>s.object)).size,6);
  for(const [i,item] of collection.entries()){
    const recipe=packedPreset(i),motif=recipe.nodes[0];
    assert.equal(specimen(motif.kind),item);
    assert.equal(titles[i],item.title);
    assert.equal(sourceUrl(item),'https://www.metmuseum.org/art/collection/search/'+item.object);
    const image=readFileSync(new URL('../public/experience/sansheng/sources/'+item.object+'.jpg',import.meta.url));
    assert.equal(image.readUInt16BE(0),0xffd8);
    const original=patternSvg(recipe);
    assert.doesNotMatch(original,/NaN|Infinity|undefined|<image/);
    for(const detail of [65,120]){
      motif.detail=detail;
      assert.notEqual(patternSvg(recipe),original);
      assert.deepEqual(compile(syntax(recipe)),recipe);
    }
    for(const bad of [64,121,99.5]){
      motif.detail=bad;
      assert.throws(()=>parsePattern(recipe),/参数超出范围/);
    }
  }
  const legacy=packedPreset();
  legacy.nodes[0].kind='bud';
  delete legacy.nodes[0].detail;
  assert.deepEqual(parsePattern(legacy),legacy);
});

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} ≠ ${b}`);
test('三生万物 · 七种带纹与十七种平面群的单元面积、变换和接边',()=>{
  const counts=[1,2,2,2,2,4,4, 1,2,2,4,2,4,4,4,8,6,12,12,4,8,8,12,24];
  assert.deepEqual(rules.map(([rule])=>domain(rule).group.length),counts);
  for(const [rule] of rules){
    const d=domain(rule),r=patternPreset(),{tile}=chain(r);
    tile.rule=rule;
    const area=d.edges.reduce((sum,{p,q})=>sum+p[0]*q[1]-p[1]*q[0],0)/2;
    near(area*d.group.length,d.h);
    for(const [a,b,c,f] of d.group)near(Math.abs(a*f-b*c),1);
    for(const [i,e] of d.edges.entries()){
      if(e.pair<0){assert.ok(d.band);continue}
      const other=d.edges[e.pair];
      assert.equal(other.pair,i);
      tile.edges=[{edge:i,t:.23,bend:.21,smooth:true}];
      if(e.locked){assert.throws(()=>parsePattern(r),/镜轴/);continue}
      const k=edgeKnots(d,tile.edges,e.pair).find(k=>k.bend<0);
      const goal=vertex(e,.23,.21,d.radius);
      const mate=vertex(other,k.t,k.bend,d.radius);
      // The neighbour sends both endpoints and the curved control point back.
      const same=([x,y],[u,v])=>Math.hypot(x-u,y-v)<1e-6;
      assert.ok(d.group.some(m=>{
        const [x,y]=point(m,e.reverse?other.q:other.p);
        const tx=e.p[0]-x,ty=e.p[1]-y;
        if(!same([tx,ty],[Math.round(tx),d.band?0:Math.round(ty/d.h)*d.h]))return false;
        const transform=p=>{const [a,b]=point(m,p);return [a+tx,b+ty]};
        return same(transform(e.reverse?other.p:other.q),e.q)&&same(transform(mate),goal);
      }),rule+' 边 '+i);
      assert.doesNotMatch(patternSvg(r),/NaN|Infinity/);
    }
  }
});

test('三生万物 · 语法、可移植节点、裙片和矢量平铺同步',()=>{
  titles.forEach((name,i)=>{
    const payload=patternPreset(i),node=packRecipe({name,payload});
    assert.deepEqual(unpackRecipe(node),{name,kind:'drawing',payload});
    assert.deepEqual(compile(syntax(payload)),payload);
    const design=defaultSkirt(),layer=design.layers[0];
    Object.assign(layer,{pattern:payload,syncPleats:true,repeat:2,pleats:40});
    const result=parseSkirt(design);
    assert.equal(repeatCount(result.layers[0]),20);
    assert.deepEqual(result.layers[0].pattern,payload);
    assert.match(exportSkirtSvg(result),/<pattern id="print0"/);
  });
  const r=patternPreset(),{color}=chain(r);
  Object.assign(color,{cycle:3,step:1});
  assert.equal(layout(r).width,chain(r).tile.period*3);
  color.palette[0]='"><script>';
  assert.throws(()=>patternSvg(r));
  assert.throws(()=>compile('alert(1)'));
});

test('三生万物 · 分支复用、复制与回接，拒绝环和过度展开',()=>{
  const base=packedPreset();
  const [copy,id]=insert(base,'n1','duplicate');
  assert.equal(instances(copy).length,2);
  assert.equal(instances(base).length,1);
  assert.throws(()=>setWire(copy,id,id,0),/循环/);
  assert.throws(()=>setWire(copy,'n2','n1',0),/类型/);
  const linked=setWire(copy,'n0',id,0);
  assert.equal(instances(linked)[1].n.id,'n0');
  const [single]=removeNode(linked,chain(linked).tile.inputs[0]);
  assert.equal(instances(single).length,1);
  const [ring,ringId]=insert(base,'n0','radial');
  const [rings,outer]=insert(ring,ringId,'radial');
  assert.equal(instances(rings).length,25);
  assert.throws(()=>insert(rings,outer,'radial'),/48/);
});

test('公共图谱 · 本地读取、云端发布与派生、匿名隔离及作者撤回',async t=>{
  const local=accounts(':memory:');
  t.after(()=>local.close());
  assert.deepEqual(await local.patterns({headers:{},method:'GET'}),[200,{more:false,rows:[]}]);
  const sqlite=new DatabaseSync(':memory:');
  t.after(()=>sqlite.close());
  sqlite.exec(readFileSync(new URL('../cloud/accounts.sql',import.meta.url),'utf8'));
  const db={prepare(sql){
    const q=sqlite.prepare(sql);
    const stmt=(...args)=>({bind:stmt,first:()=>q.get(...args),run:()=>q.run(...args),all:()=>({results:q.all(...args)})});
    return stmt();
  }};
  const origin='https://example.test';
  const send=async(method,user='',data,site=origin)=>{
    const res=await handleAccounts(new Request(origin+'/api/auth/patterns',{
      method,headers:{origin:site,'Content-Type':'application/json',cookie:'ww_session='+user.repeat(64)},
      body:JSON.stringify(data)
    }),db);
    return [res.status,await res.json()];
  };
  for(const id of ['a','b']){
    sqlite.prepare("INSERT INTO users(id,email,salt,hash) VALUES(?,?,'','')").run(id,id+'@example.test');
    sqlite.prepare("INSERT INTO account_profiles VALUES(?,?,'','')").run(id,'织工'+id);
    sqlite.prepare('INSERT INTO sessions VALUES(?,?,?)').run(createHash('sha256').update(id.repeat(64)).digest('hex'),id,Date.now()+60000);
  }
  const design={name:'青花',payload:patternPreset()};
  assert.equal((await send('POST','',design))[0],401);
  assert.equal((await send('POST','a',design,'https://other.test'))[0],403);
  assert.equal((await send('POST','a',{name:'坏配方'}))[0],422);
  const [status,{id}]=await send('POST','a',design);
  assert.equal(status,201);
  assert.equal((await send('POST','a',design))[0],409);
  const [row]=(await send('GET'))[1].rows;
  assert.equal(row.author,'织工a');
  assert.equal(row.canRemove,false);
  assert.ok(!('owner' in row)&&!('email' in row));
  assert.equal((await send('POST','b',{name:'新花',parent:id,payload:patternPreset(1)}))[0],201);
  const child=(await send('GET','b'))[1].rows.find(r=>r.parent===id);
  assert.equal(child.original,design.name);
  assert.equal(child.canRemove,true);
  assert.equal((await send('DELETE','b',{id}))[0],404);
  assert.equal((await send('DELETE','a',{id}))[0],200);
  assert.equal((await send('GET'))[1].rows.length,1);
});

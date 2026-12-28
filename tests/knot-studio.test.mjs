import test from 'node:test';
import assert from 'node:assert/strict';
import {accessSync} from 'node:fs';
import {recipe,catalog,groups,knotFamily,knotMatches} from '../public/experience/knots/routes.js';
import {weave} from '../public/experience/knots/weave.js';
import {relax} from '../public/experience/knots/space.js';
import {authority} from '../public/library/authority.js';
import {knotBooks} from '../public/library/knot-books.js';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import bibliography from '../public/library/research/book-bibliography.json' with {type:'json'};
import knotEntries from '../public/library/knot-books.json' with {type:'json'};

test('结艺书目仅展示有出处和位置的原文，无摘录时隐藏简介',()=>{
  assert.equal(knotEntries.length,54);
  assert.ok(knotEntries.every(b=>!('intro' in b)));
  const preview=createAssetPreview({records:knotBooks,assets:{},nodes:[]});
  for(const {id,notes} of knotBooks){
    assert.doesNotMatch(notes,/^简介[：:]/mu);
    const intro=bibliography[id]?.introduction;
    const html=preview.render('asset:'+id);
    assert.ok(html.includes('基本信息'),id);
    assert.equal(html.includes('<h2>内容简介</h2>'),!!intro,id);
    assert.equal(html.includes('data-ai-section="'+id+':intro"'),!!intro,id);
    if(!intro)continue;
    assert.ok(intro.text.trim()&&intro.language,id);
    assert.match(intro.source,/·.+原文节选/u);
    assert.match(intro.url,/^https:\/\//);
    assert.ok(html.includes(intro.source.replaceAll('&','&amp;')),id);
  }
  assert.equal(bibliography['WW-BIB-CK-CHEN3'].introduction.text,'《中國結3》的內容分為「技法篇」與「賞析篇」。');
});
test('结艺书目可重复加载，原本与译本分册，排除手环和仅有编号的 DIY 3',()=>{
  const db={records:[]};
  includePrintBook(db);
  includePrintBook(db);
  const ids=db.records.map(r=>r.id);
  for(const b of knotBooks){
    assert.equal(ids.filter(id=>id===b.id).length,1);
    assert.match(b.catalogUrl,/^https:\/\/chineseknotting\.org\/book\/#/);
    accessSync('public'+b.media[0].path);
    assert.ok(!/自己做幸運手環/.test(b.title));
  }
  for(const key of ['CHEN1','CHEN2','CHEN2E','CHEN3','CHEN3E','ASHLEY'])assert.ok(ids.includes('WW-BIB-CK-'+key));
  assert.ok(!ids.includes('WW-BIB-CK-DIY10')&&!ids.includes('WW-BIB-CK-DIY3'));
  assert.ok(ids.includes('WW-BIB-GB-ABOK-1993'));
});
test('catalog covers and independent technique identifiers',()=>{
  for(const key of Object.keys(groups))assert.ok(authority(key).code);
  for(const {id} of catalog){
    accessSync('public/experience/knots/'+id+'.webp');
    const s=recipe(id),g=weave(s);
    assert.ok(g.cuts.length);
    assert.equal(g.lines.reduce((n,l)=>n+l.hits.length,0),2*g.cuts.length);
    for(const {pair:[a,b]} of g.cuts)assert.notEqual(a.up,b.up);
    s.flip[0]=true;
    assert.deepEqual(weave(s).cuts.map(c=>c.pair[0].up),g.cuts.map((c,i)=>i?c.pair[0].up:!c.pair[0].up));
  }
});
test('folded rectangular panel retains both tails across dimensions',()=>{
  for(let w=1;w<=4;w++)for(let h=1;h<=4;h++){
    const s={...recipe('pan2'),w,h};
    const g=weave(s);
    assert.equal(g.lines.length,1);
    assert.equal(g.lines[0].closed,false);
    assert.equal(g.cuts.length,16*w*h+2*(w+h));
  }
});
test('tile rerouting changes link count without leaving loose ends',()=>{
  const s=recipe('panel'),g=weave(s);
  s.tiles['0,0']=1;
  const changed=weave(s);
  assert.equal(changed.cuts.length,g.cuts.length-1);
  assert.notEqual(changed.lines.length,g.lines.length);
  assert.ok(changed.lines.every(l=>l.closed));
});
test('free two-cord crossing can be reversed in space',()=>{
  const s={...recipe('coin'),paths:[{points:[[-30,0],[30,0]]},{points:[[0,-30],[0,30]]}]};
  for(const flip of [true,false]){
    s.flip[0]=flip;
    const g=weave(s),[a,b]=relax(g,s);
    const middle=l=>l[Math.floor(l.length/2)].z;
    assert.equal(middle(a)>middle(b),!flip);
    assert.ok(Math.abs(middle(a)-middle(b))>.95*s.diameter);
  }
});
test('all families settle into finite curves, cinching changes rest state',()=>{
  for(const id of ['pan2','awaji','border','square']){
    const s=recipe(id),g=weave(s),a=relax(g,s).flat(),b=relax(g,{...s,tension:100}).flat();
    assert.ok(a.every(p=>Number.isFinite(p.length())));
    assert.ok(a.some((p,i)=>p.distanceTo(b[i])>.01));
  }
});
import {readKnot} from '../public/experience/knots/file.js';
test('project format preserves settings and rejects malformed paths',()=>{
  const s=recipe('pan2'),save=()=>JSON.stringify({schema:'ww-knot-1',recipe:s});
  s.flip[0]=true;
  assert.deepEqual(readKnot(save()),s);
  s.paths=[{points:[[0,0],[0,0]]}];
  assert.throws(()=>readKnot(save()));
  s.paths=null;s.colors[0]='not a color';
  assert.throws(()=>readKnot(save()));
});
import {simulate} from '../public/experience/knots/physics.js';
import {moduleFor,project,addModule,compose,plug,removeModule,hang,hangingEnds} from '../public/experience/knots/assembly.js';

test('three new routes have paired crossings and repeatable snake units',()=>{
  const s=recipe('snake'),g=weave(s);
  assert.equal(g.lines.length,2);
  assert.equal(g.cuts.length,8*s.w);
  s.w=6;assert.equal(weave(s).cuts.length,48);
  for(const id of ['button','luck']){
    const node=moduleFor(id);
    assert.equal(project(node).ports.length,2);
    assert.ok(weave(node.state).cuts.length>=8);
  }
});
test('pulling preserves centreline length and separates nonadjacent capsules',()=>{
  for(const p of catalog){
    const s={...recipe(p.id),tension:100};
    const r=simulate(weave(s),s);
    assert.ok(Math.abs(1-r.length/r.rest)<.005,p.id);
    assert.ok(r.clearance>=s.diameter*.99,p.id);
  }
});
test('connect, reverse, disconnect, and reopen bead and tassel assembly',()=>{
  const s=recipe('coin'),graph=s.graph={nodes:[],edges:[]};
  for(const id of ['snake','bead','tassel'])addModule(graph,moduleFor(id));
  assert.equal(graph.edges.length,2);
  const g=compose(s);
  assert.equal(g.lines.length,2);
  assert.equal(g.modules[1].line,g.modules[2].line);
  const data=JSON.stringify({schema:'ww-knot-1',recipe:s});
  const loaded=readKnot(data);
  assert.deepEqual(compose(loaded).paths,g.paths);
  plug(graph,'0:0','1:0');assert.equal(compose(s).lines.length,2);
  removeModule(graph,1);assert.equal(graph.edges.length,0);
  assert.equal(compose(s).lines.length,3);
  graph.edges=[['0:0','0:0']];
  assert.throws(()=>readKnot(JSON.stringify({schema:'ww-knot-1',recipe:s})));
});

test('打包保留每款原始绳长与交叉上下顺序',()=>{
  for(const {id} of catalog){
    const s=recipe(id),before=weave(s);
    const after=compose({...s,graph:{nodes:[moduleFor(id,s)],edges:[]}});
    assert.deepEqual(after.cuts.map(c=>c.pair[0].up),before.cuts.map(c=>c.pair[0].up),id);
    assert.equal(after.lines.length,before.lines.length,id);
    after.lines.forEach((l,i)=>assert.ok(Math.abs(l.len-before.lines[i].len)<1e-6,id));
  }
});

test('分步图的读绳顺序在重复、改宽与打包后保持一致',()=>{
  const code=l=>l.hits.map(h=>h.up?'O':'U').join('');
  for(const ear of [16,22,40]){
    for(const id of ['snake','button','luck']){
      const s={...recipe(id),ear},g=weave(s);
      if(id==='snake'){
        assert.deepEqual(g.lines.map(code),['OUUUOOOU','UOOOUUUO'].map(x=>x.repeat(s.w)));
      }else if(id==='button'){
        assert.equal(code(g.lines[0]),'OOUUUOOUUOUOUUOOUOUOOUOUUOOUOU');
      }else{
        assert.equal(g.cuts.length,112);
        const crowns=[0,0,0];
        for(const {x,y,pair} of g.cuts){
          const [over,under]=pair[0].up?pair:[pair[1],pair[0]];
          if(over.layer===under.layer){
            crowns[over.layer]++;
            assert.equal(over.vertical,over.layer===2?x*y>0:x*y<0);
          }else assert.ok(over.layer>under.layer);
        }
        assert.deepEqual(crowns,[0,16,16]);
      }
      const packed=compose({...s,graph:{nodes:[moduleFor(id,s)],edges:[]}});
      assert.deepEqual(packed.lines.map(code),g.lines.map(code));
    }
  }
});

test('抓绳尾逐帧传力，释放后保持位移和绳长',()=>{
  for(const id of ['snake','button','luck']){
    const s=recipe(id),r=simulate(weave(s),s),advance=r.grip(0,1);
    const line=r.strands[0],tail=line.at(-1),start=tail.clone(),target=start.clone();
    target.y-=70;
    const before=line.map(p=>p.clone());
    advance(target);
    const moved=tail.distanceTo(start);
    assert.ok(moved>0&&moved<20,id);
    for(let i=0;i<30;i++)advance(target);
    const end=advance(target,true);
    assert.ok(tail.distanceTo(start)>moved+10,id);
    assert.ok(before.slice(0,-5).some((p,i)=>p.distanceTo(line[i])>2),id);
    assert.ok(Math.abs(end.length/end.rest-1)<.005,id);
    assert.ok(end.clearance>=s.diameter*.99,id);
  }
});

import {cordMaterial,styles} from '../public/experience/knots/cord.js';

test('绳纹使用独立贴图参数，粗细变化保持整周重复，调光泽无需重建纹理',()=>{
  for(const style of Object.keys(styles)){
    const s={...recipe('double-button'),style};
    const a=cordMaterial('#a73432',s,220,4),b=cordMaterial('#a73432',s,220,4);
    const n=a.normalMap.repeat.x;
    assert.equal(a.normalMap.image.data,b.normalMap.image.data);
    assert.ok(Number.isInteger(n)&&n>1);
    const rough=a.roughness;
    a.userData.tune({...s,relief:0,density:100,lustre:90},'#a73432');
    assert.equal(a.normalScale.x,0);
    assert.equal(a.aoMapIntensity,0);
    assert.ok(a.roughness<rough&&a.normalMap.repeat.x>n);
    assert.equal(b.normalMap.repeat.x,n);
    a.dispose();b.dispose();
  }
});

test('绳面参数随配方保存，旧配方补齐默认值',()=>{
  const s=recipe('double-button');
  const roundTrip=r=>readKnot(JSON.stringify({schema:'ww-knot-1',recipe:r}));
  const custom={...s,style:'wrapped',material:'velvet',density:84,lustre:10,relief:20};
  assert.deepEqual(roundTrip(custom),custom);
  for(const key of ['density','lustre','relief']){
    assert.throws(()=>roundTrip({...s,[key]:101}));
    assert.deepEqual(roundTrip({...s,[key]:undefined}),s);
  }
});

test('跨语种结名可检索，日语菊結び与韩语국화매듭分属两系',()=>{
  const matches=q=>catalog.filter(p=>knotMatches(p,q)).map(p=>p.id);
  assert.deepEqual(matches('菊結び'),['luck']);
  assert.ok(matches('국화 매듭').includes('pan2'));
  assert.deepEqual(matches('玉房結び'),['pan2','pan3','pan4','long']);
  assert.notEqual(knotFamily('gukhwa'),knotFamily('luck'));
  assert.deepEqual(matches('双钱结'),['coin']);
  assert.deepEqual(matches('날개매듭'),['coin']);
  assert.deepEqual(weave(recipe('coin')).paths,weave(recipe('awaji5')).paths);
  assert.deepEqual(matches('酢浆草结'),[]);
  assert.deepEqual(matches('생쪽매듭'),['ginger']);
});

test('左右接珠后串穗，接满或闭环不覆盖现有接线，存档可重开',()=>{
  const graph={nodes:[moduleFor('pan2')],edges:[]};
  const s={...recipe('coin'),graph};
  assert.deepEqual(hang(graph,0,'bead','both'),[1,2]);
  assert.ok(graph.nodes[1].x<graph.nodes[2].x);
  assert.deepEqual(hang(graph,0,'facet','both'),[]);
  assert.deepEqual(hang(graph,1,'tassel',1),[3]);
  assert.deepEqual(hangingEnds(graph,3),[]);
  assert.deepEqual(hang(graph,3,'bead',0),[]);
  assert.equal(graph.edges.length,3);
  const restored=readKnot(JSON.stringify({schema:'ww-knot-1',recipe:s}));
  assert.deepEqual(restored.graph,graph);
  assert.equal(compose(restored).cuts.length,weave(recipe('pan2')).cuts.length);
  assert.deepEqual(hangingEnds({nodes:[moduleFor('cross')],edges:[]},0),[]);
  const full={nodes:[moduleFor('pan2'),...Array.from({length:14},()=>moduleFor('bead'))],edges:[]};
  assert.deepEqual(hang(full,0,'bead','both'),[]);
  assert.equal(full.nodes.length,15);
});

test('四种绳样的绳面明暗贴图有纤维细节，换绳材单独缓存',()=>{
  for(const style of Object.keys(styles)){
    const s={...recipe('coin'),style};
    const a=cordMaterial('#997744',s,240,4),b=cordMaterial('#997744',{...s,material:'cotton'},240,4);
    assert.notEqual(a.map.image.data,b.map.image.data);
    assert.equal(a.map.repeat.x,a.normalMap.repeat.x);
    assert.ok(new Set(a.map.image.data).size>30);
    a.dispose();b.dispose();
  }
});

import {labMesh} from '../public/experience/knots/space.js';
import {catalogue,applyShape} from '../public/experience/beads/library.js';
import {parseBead} from '../public/experience/beads/recipe.js';
import {knotTiles} from '../public/experience/knots/palette.js';

test('按实例的资料来源归类，外语别名不让同系结式进入另一传统',()=>{
  const ids=(t,q='')=>[...knotTiles(q,'',false,t).matchAll(/data-related="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(ids('kr'),['ginger','gukhwa']);
  assert.deepEqual(ids('jp'),['awaji','awaji5']);
  assert.deepEqual(ids('mn'),['sampin']);
  assert.deepEqual(ids('jp','菊結び'),[]);
  assert.deepEqual(ids('kr','盘长结'),[]);
  assert.deepEqual(ids('kr','菊花结'),['gukhwa']);
  assert.deepEqual(ids('cn','淡路結び'),['coin']);
  assert.deepEqual(ids('jp','双钱结'),[]);
  assert.equal(ids('cn').length,10);
  assert.equal(ids('ce').length,4);
  assert.equal((knotTiles('','',true).match(/data-hang=/g)||[]).length,catalog.length);
});
test('下接各结式，天然上端或回环接入，不抢占原有绳尾',()=>{
  for(const {id} of catalog){
    const graph={nodes:[moduleFor('coin')],edges:[]};
    assert.deepEqual(hang(graph,0,id,1),[1]);
    const child=graph.nodes[1],port=+graph.edges[0][1].split(':')[1];
    assert.ok(project(child).ports.some(o=>o.key===port&&o.p[1]<child.y));
    assert.equal(hangingEnds(graph,0).length,1);
  }
});
test('回环串结、珠、流苏往返，保留股数及材质并校验边界',()=>{
  const graph={nodes:[moduleFor('pan2')],edges:[]};
  const s={...recipe('coin'),graph};
  hang(graph,0,'awaji5',1);
  hang(graph,1,catalogue().presets[0],0);
  hang(graph,2,'tassel',1);
  graph.nodes[3].fringe={length:130,gauge:116,density:41,strands:25};
  const read=()=>readKnot(JSON.stringify({schema:'ww-knot-1',recipe:s}));
  assert.deepEqual(read(),s);
  const g=compose(read());
  assert.equal(g.eyes.length,1);
  assert.equal(g.lines[g.modules[2].line].count,5);
  const r=simulate(g,s);
  assert.ok(Math.abs(r.length/r.rest-1)<.01);
  assert.ok(r.strands.flat().every(p=>Number.isFinite(p.length())));
  graph.nodes[3].fringe.strands=1000;assert.throws(read);
  graph.nodes[3].fringe.strands=25;
  graph.nodes[2].bead.material='invalid';assert.throws(read);
});
test('实验室珠样、珠盘与自选珠形可用相同网格生成立体接饰',()=>{
  const c=catalogue();
  for(const row of [...c.presets,...c.samples,...c.shapes]){
    const bead=parseBead(row.bead||applyShape({shape:'round',material:'glass',size:10,color:'#308779'},row));
    const m=labMesh({bead,color:bead.color,size:100});
    assert.ok(m.geometry.attributes.color.array.every(Number.isFinite),row.name);
    assert.ok(m.geometry.index.count>0,row.name);
    m.geometry.dispose();m.material.dispose();
  }
});

import {CatmullRomCurve3,Vector3} from '../public/vendor/three/build/three.module.js';
import {buildCord,carrier} from '../public/experience/knots/plies.js';

test('eight carriers alternate over and under at each of eight successive picks',()=>{
  for(let i=0;i<4;i++)for(let k=0;k<8;k++){
    const a=carrier('braid',i,k/8),b=carrier('braid',4+(i+k)%4,k/8);
    assert.ok(Math.cos(a.angle-b.angle)>.999999);
    assert.equal(a.orbit>b.orbit,k%2===0);
    assert.ok(Math.abs(a.orbit-b.orbit)>=a.height+b.height);
  }
});
test('each strand has its own surface with continuous closed seams and playback range',()=>{
  const path=new CatmullRomCurve3([new Vector3(8,0),new Vector3(0,8),new Vector3(-8,0),new Vector3(0,-8)],true);
  for(const [style,count,sides] of [['twist',3,12],['braid',8,8]]){
    const c=buildCord(path,1,{style},'#892220');
    assert.equal(c.group.children.length,count);
    assert.equal(new Set(c.plies.map(p=>p.mesh.geometry)).size,count);
    c.range(1,4,false);
    for(const {mesh} of c.plies){
      assert.equal(mesh.geometry.drawRange.count,18*sides);
      assert.equal(mesh.material.displacementScale,0);
      const a=mesh.geometry.attributes.position.array;
      assert.ok(a.every(Number.isFinite));
      assert.deepEqual(a.slice(0,(sides+1)*3),a.slice(-(sides+1)*3));
    }
    c.dispose();
  }
});

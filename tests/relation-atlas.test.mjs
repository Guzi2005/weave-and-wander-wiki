import test from 'node:test';
import assert from 'node:assert/strict';
import provinces from '../public/library/research/provinces.json' with {type:'json'};
import first from '../public/library/research/ethnic-a.json' with {type:'json'};
import second from '../public/library/research/ethnic-b.json' with {type:'json'};
import world from '../public/library/world-m49.json' with {type:'json'};
import ethno from '../public/library/china-ethno-regions.geo.json' with {type:'json'};
import {buildRelations} from '../public/library/relations.js';
import {overviewGraph} from '../public/library/relation-overview.js';
import {arrange,growBranch} from '../public/library/relation-layout.js';
import {clearance,footprints} from '../public/library/relation-packing.js';
import {motion} from '../public/library/relation-motion.js';
import {neighborhood} from '../public/library/relation-neighborhood.js';
import {illustrate} from '../public/library/relation-art.js';

const ethnicities=[...first,...second];
const knowledge={provinces,ethnicities,ethnicMap:new Map(ethnicities.map(r=>[r.id,r])),provinceMap:new Map(provinces.map(r=>[r.id,r]))};
const graph=buildRelations({data:{records:[]}},[],knowledge,[],undefined,undefined,ethno,illustrate);
const index=overviewGraph(graph);
const group=id=>index.get('#/relations?group='+id);
const labels=id=>group(id).members.map(n=>n.label);

test('地域按大洲和国别穷举，国家下分开行政区划和民族志区域',()=>{
  const countries=group('region').members.flatMap(n=>n.members);
  assert.equal(countries.length,world.countries.length);
  assert.equal(new Set(countries.map(n=>n.href)).size,countries.length);
  assert.ok(labels('continent-142').includes('中国'));
  assert.equal(labels('country-156-adm1').length,34);
  assert.equal(labels('country-156-ethno').length,12);
  assert.equal(labels('country-156-macro').length,7);
  assert.ok(labels('cn-513400').includes('布拖县'));
  assert.ok(labels('cn-522727').includes('甲茶镇'));
  assert.equal(labels('country-392-adm1').length,47);
  assert.deepEqual(labels('jp-26'),['京都市']);
  assert.equal(labels('country-643-ethno').length,11);
  assert.equal(labels('country-100-adm1').length,28);
  assert.ok(group('country-643-ethno').members.every(n=>n.shapeLayer==='russia-ethnography'));
});

test('中华民族一次展开56个民族，支系只在相应父节点内展开',()=>{
  const root=group('zhonghua');
  const model=neighborhood(index,root.href,{depth:2,capacity:25});
  assert.equal(model.root.children.length,56);
  assert.equal(new Set(labels('zhonghua')).size,56);
  assert.ok(!labels('ethnic').includes('布里亚特蒙古族'));
  assert.ok(!labels('ethnic').includes('摩梭人'));
  assert.ok(labels('ethnic-02').includes('四川左所摩梭人'));
  assert.ok(labels('ethnic-27').includes('云南摩梭人'));
  assert.ok(labels('ethnic-02').includes('布里亚特蒙古族'));
  assert.ok(labels('ethnic-06').includes('箐苗'));
  assert.deepEqual(labels('miao-qing'),['纳雍箐苗','梭戛箐苗']);
  assert.ok(labels('ethnic-07').includes('凉山彝族'));
  assert.equal(labels('ethnic-07-liangshan').length,7);
  assert.ok(!model.nodes.some(n=>n.label==='义诺'));
  assert.ok(!graph.get('#/ethnic/ethnic-07').catalog);
});

test('模型目录中的套装保留人物封面和部件层级',()=>{
  const items=[{id:'s',kind:'models',title:'套装',cover:'/person.png',record:{record_type:'ensemble'}},
    {id:'hat',kind:'models',title:'帽子',record:{parent_id:'s'}}];
  const node=overviewGraph(graph,items).get('#/relations?group=s');
  assert.equal(node.cover,'/person.png');
  assert.equal(node.kind,'ensemble');
  assert.equal(node.art,'model');
  assert.equal(node.members[0].partOf,node.href);
  const rain={href:'#/asset/node-chaobu?look=buryat',kind:'ensemble',edges:[]};
  illustrate(new Map([[rain.href,rain]]),{records:[]},[]);
  assert.equal(rain.art,'model');
  assert.match(rain.cover,/chaobu\.webp$/);
});

test('逐级展开民族支系和收起时保持扇环与原有节点坐标',()=>{
  const branches=new Map(),root=group('zhonghua');
  const draw=()=>neighborhood(index,root.href,{depth:2,branches});
  const view={x:480,y:340,width:960,height:680,scale:.36};
  let model=draw(),bounds=arrange(model,960,'classic');
  for(const [id,open] of [['ethnic-07',true],['ethnic-07-liangshan',true],['ethnic-07',false]]){
    for(const n of model.nodes){n.px=n.x;n.py=n.y}
    const key=group(id).href;
    branches.set(key,open);
    const next=draw(),layout=growBranch(next,model,bounds,key,view);
    assert.equal(layout.sectors[0].members.length,56);
    const parent=next.nodes.find(n=>n.href===key);
    const hub=next.nodes.find(n=>n.children.includes(parent));
    for(const child of parent.children){
      assert.ok((child.x-parent.x)*(parent.x-hub.x)+(child.y-parent.y)*(parent.y-hub.y)>0);
    }
    for(const n of next.nodes){n.px=n.x;n.py=n.y}
    const field=motion(next,layout,{center:1,repel:1,link:1});
    for(let i=0;i<25;i++)field.step();
    for(const n of next.nodes){
      const prior=model.nodes.find(p=>p.href===n.href);
      if(prior)assert.deepEqual([n.px,n.py],[prior.px,prior.py]);
    }
    model=next;bounds=layout;
  }
});

test('大洲、国别、行政区划逐级原位展开，收起只移除子树',()=>{
  const branches=new Map(),root=group('region');
  const draw=()=>neighborhood(index,root.href,{depth:2,branches});
  const view={x:504,y:364,width:1024,height:720,scale:.93};
  let model=draw(),bounds=arrange(model,1024,'classic');
  for(const [id,count] of [['continent-142',47],['country-156',group('country-156').members.length],['country-156-adm1',34],['country-156-adm1',0]]){
    const key=group(id).href;
    branches.set(key,!!count);
    for(const n of model.nodes){n.px=n.x;n.py=n.y}
    const old=model.nodes.find(n=>n.href===key);
    const next=draw(),layout=growBranch(next,model,bounds,key,view);
    const parent=next.nodes.find(n=>n.href===key);
    assert.equal(parent.children.length,count);
    assert.ok(next.nodes.every(n=>Number.isFinite(n.x+n.y+n.r)));
    for(const n of next.nodes){n.px=n.x;n.py=n.y}
    const field=motion(next,layout,{center:1,repel:1,link:1});
    for(let i=0;i<30;i++)field.step();
    assert.deepEqual([parent.px,parent.py],[old.px,old.py]);
    assert.ok(layout.sectors.every(s=>s.members.every(m=>next.nodes.includes(m))));
    model=next;bounds=layout;
  }
});

test('非目录图谱只让碰撞邻居移位，保留点击节点、远处节点与套装归属',()=>{
  const root={href:'root',x:0,y:0,r:25,edges:[],children:[]};
  const hub={href:'s',kind:'ensemble',x:160,y:0,r:40,edges:[],children:[]};
  const near={href:'near',x:260,y:0,r:30,edges:[],children:[]};
  const far={href:'far',x:-600,y:0,r:30,edges:[],children:[]};
  const nodes=[root,hub,near,far];
  for(const n of nodes){n.px=n.x;n.py=n.y}
  const part={href:'hat',kind:'component',partOf:'s',edges:[],children:[]};
  root.children=[hub,near,far];hub.children=[part];
  const next={root,nodes:[...nodes,part],edges:[{from:hub,to:part,tree:true}]};
  const layout=growBranch(next,{nodes},{layout:'经典',sectors:[]},'s',{x:700,y:360,width:1300,height:720,scale:1});
  assert.ok(layout.links[0].orbit);
  part.px=part.x=near.px+3;part.py=part.y=near.py;
  const field=motion(next,layout,{center:1,repel:1,link:1});
  for(let i=0;i<12;i++)field.step();
  assert.notEqual(near.px,260);
  assert.equal(hub.px,160);
  assert.equal(far.px,-600);
});

test('亚洲、区划入口与省份整块避让，扇形分源，圆环同心',()=>{
  const root=group('region'),branches=new Map();
  const draw=()=>neighborhood(index,root.href,{depth:2,branches});
  const view={x:480,y:310,width:960,height:620,scale:.9};
  function verify(model,bounds,ring){
    const bands=footprints(bounds.sectors,model.root);
    const countries=bands.find(b=>b.sector.hub.href===group('continent-142').href);
    const provinces=bands.find(b=>b.sector.hub.href===group('country-156-adm1').href);
    assert.equal(countries.sector.members.length,47);
    assert.equal(provinces.sector.members.length,34);
    for(const b of [countries,provinces]){
      const center=ring?model.root:b.sector.hub;
      assert.deepEqual([b.x,b.y],[center.x,center.y]);
      const radii=new Set(b.sector.members.map(n=>Math.hypot(n.x-b.x,n.y-b.y).toFixed(6)));
      const pitch=(b.outer-b.inner)/radii.size;
      for(const n of b.sector.members){
        const row=(Math.hypot(n.x-b.x,n.y-b.y)-b.inner)/pitch-.5;
        assert.ok(Math.abs(row-Math.round(row))<1e-6);
      }
      for(const other of bands.filter(o=>o.sector!==b.sector)){
        // Include empty gaps along both curved edges and both ribs.
        for(let i=0;i<=80;i++)for(let j=0;j<=10;j++){
          const t=b.start+b.span*i/80,r=b.inner+(b.outer-b.inner)*j/10;
          assert.ok(clearance(other,b.x+r*Math.cos(t),b.y+r*Math.sin(t))>0);
        }
      }
    }
    for(const n of model.nodes){n.px=n.x;n.py=n.y}
    const field=motion(model,bounds,{center:1,repel:1,link:1});
    for(let i=0;i<50;i++)field.step();
    for(const b of [countries,provinces])for(const n of b.sector.members){
      assert.ok(clearance(b,n.px,n.py)<0);
      assert.ok(clearance(b===countries?provinces:countries,n.px,n.py)>0);
    }
  }
  for(const mode of ['classic','fan','ring']){
    branches.clear();
    let model=draw(),bounds=arrange(model,960,mode);
    for(const id of ['continent-142','country-156','country-156-adm1']){
      const key=group(id).href;
      branches.set(key,true);
      for(const n of model.nodes){n.px=n.x;n.py=n.y}
      const next=draw();
      bounds=growBranch(next,model,bounds,key,view);
      model=next;
    }
    verify(model,bounds,mode==='ring');
    const rebuilt=draw();
    verify(rebuilt,arrange(rebuilt,960,mode),mode==='ring');
  }
});

test('布里亚特雨具只直连支系，经支系到达蒙古族',()=>{
  const data={records:[{id:'photo',collection_id:'buryat',title:'穿着'}],
    nodes:['chaobu','yuden'].map(id=>({id,record_id:'photo',label:id}))};
  const network=buildRelations({data},[],knowledge,[],undefined,undefined,ethno,illustrate);
  const rain='#/asset/node-chaobu?look=buryat',branch='#/ethnic/ethnic-buryat',parent='#/ethnic/ethnic-02';
  const model=neighborhood(network,rain,{depth:2,limit:30});
  assert.deepEqual(model.root.children.filter(n=>n.kind==='ethnic').map(n=>n.href),[branch]);
  assert.ok(model.root.children.find(n=>n.href===branch).children.some(n=>n.href===parent));
  assert.ok(network.get(branch).edges.some(e=>e.href===rain));
  assert.ok(!network.get(parent).edges.some(e=>e.href===rain));
});

test('圆环缩放后逐级展开仍沿用第一圈的宽度',()=>{
  const root=group('region'),branches=new Map();
  const draw=()=>neighborhood(index,root.href,{depth:2,branches});
  let model=draw(),bounds=arrange(model,960,'ring');
  const pitch=bounds.ringPitch;
  assert.ok(pitch>0);
  for(const [id,scale] of [['continent-142',1],['country-156',.54],['country-156-adm1',.28]]){
    const key=group(id).href;
    branches.set(key,true);
    for(const n of model.nodes){n.px=n.x;n.py=n.y}
    const next=draw();
    bounds=growBranch(next,model,bounds,key,{x:480,y:310,width:960,height:620,scale});
    const band=bounds.sectors.find(s=>s.hub.href===key);
    const rows=new Set(band.members.map(n=>Math.round(Math.hypot(n.x,n.y))));
    assert.ok(Math.abs((band.outer-band.inner)/rows.size-pitch)<.001);
    model=next;
  }
});

test('窄屏和宽屏的扇形首层与外层均按等半径圆弧排列',()=>{
  for(const width of [360,1440]){
    const root={href:'root',kind:'directory',children:[],depth:0,edges:[]};
    root.children=Array.from({length:14},(_,i)=>({href:String(i),kind:'image',depth:1,children:[],edges:[]}));
    const edges=root.children.map(to=>({from:root,to,tree:true}));
    arrange({root,nodes:[root,...root.children],edges},width,'fan');
    const radii=new Set(root.children.map(n=>Math.hypot(n.x,n.y).toFixed(6)));
    assert.equal(radii.size,width===360?3:2);
  }
});

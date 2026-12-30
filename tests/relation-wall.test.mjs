import {imagePageCapacity,packSector,clearance as sectorClearance} from '../public/library/relation-packing.js';
import {ringDrag,turnSector} from '../public/library/relation-turn.js';
import {motion} from '../public/library/relation-motion.js';
import {searchIndex} from '../public/library/relation-search.js';
import {regionInfo,regionGlyph} from '../public/library/relation-region.js';
import {buildRelations} from '../public/library/relations.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {illustrate,illustrateEntries,arrowFor} from '../public/library/relation-art.js';
import {neighborhood} from '../public/library/relation-neighborhood.js';
import {arrange,sectorColor,growBranch} from '../public/library/relation-layout.js';
import {overviewGraph} from '../public/library/relation-overview.js';
import {tabSections} from '../public/library/navigation-sections.js';
import {clearance,outlinePoint} from '../public/library/relation-outline.js';

test('同类图像在中心、相邻圈与新分支内等大，扇形树冠互相错开',()=>{
  const graph=new Map();
  function add(href,parent){
    const node={href,kind:'image',label:href,edges:[]};
    graph.set(href,node);
    if(parent){
      parent.edges.push({href,label:'下辖条目'});
      node.edges.push({href:parent.href,label:'所属地区'});
    }
    return node;
  }
  const root=add('root');
  for(let i=0;i<4;i++){
    const hub=add('branch'+i,root);
    for(let j=0;j<12-2*i;j++)add(hub.href+'/'+j,hub);
  }
  const draw=depth=>neighborhood(graph,root.href,{depth,limit:40,secondaryLimit:20});
  for(const mode of ['fan','ring','classic']){
    const initial=draw(1),bounds=arrange(initial,1050,mode);
    for(const n of initial.nodes){n.px=n.x;n.py=n.y}
    const model=draw(2);
    const grown=growBranch(model,initial,bounds,undefined,{width:1050,height:770,x:525,y:380,scale:.8});
    assert.equal(new Set(model.nodes.map(n=>n.r)).size,1);
    if(mode==='fan'){
      assert.ok(grown.crown);
      assert.ok(model.root.children.every(h=>h.y<0&&h.children.every(n=>n.y<h.y)));
      assert.ok(model.root.children.some(n=>n.x<0)&&model.root.children.some(n=>n.x>0));
    }
    if(mode==='ring'){
      assert.ok(grown.sectors.filter(s=>s.hub!==model.root).every(s=>s.concentric));
      assert.ok(model.root.children.every(h=>h.children.every(n=>Math.hypot(n.x,n.y)>Math.hypot(h.x,h.y))));
    }
    const rebuilt=draw(2);
    arrange(rebuilt,1050,mode);
    assert.equal(new Set(rebuilt.nodes.map(n=>n.r)).size,1);
  }
});

test('逐个展开多个来源时同类合算圈数，跨圈仍按来源分扇段，收起后回填',()=>{
  const view={width:960,height:700,x:480,y:350,scale:.75};
  const draw=open=>{
    const root={href:'root',kind:'topic',depth:0,children:[],edges:[]};
    const nodes=[root],edges=[];
    const add=(parent,href,kind)=>{
      const n={href,kind,depth:parent.depth+1,children:[],edges:[]};
      parent.children.push(n);nodes.push(n);
      parent.edges.push({href,label:'参考'});
      edges.push({from:parent,to:n,tree:true});
      return n;
    };
    for(let j=0;j<4;j++){
      const hub=add(root,'hub'+j,'topic');
      if(!open.includes(j))continue;
      for(let i=0;i<6;i++)add(hub,j+'/'+i,'image');
      add(hub,'book'+j,'book');
    }
    return {root,nodes,edges};
  };
  let model=draw([]),bounds=arrange(model,view.width,'ring');
  for(const open of [[3],[3,1],[3,1,0],[3,1,0,2],[0,1]]){
    for(const n of model.nodes){n.px=n.x;n.py=n.y}
    const next=draw(open);
    bounds=growBranch(next,model,bounds,'hub'+open.at(-1),view);
    model=next;
    const images=model.nodes.filter(n=>n.kind==='image');
    const rows=new Set(images.map(n=>Math.round(Math.hypot(n.x,n.y))));
    assert.equal(rows.size,open.length<=3?1:2);
    const wedges=bounds.sectors.filter(s=>s.members[0].kind==='image');
    assert.equal(wedges.length,open.length);
    for(const wedge of wedges){
      assert.equal(wedge.members.length,6);
      for(const n of wedge.members){
        assert.ok(wedge.hub.children.includes(n));
        assert.ok((wedge.bands||[wedge]).some(b=>sectorClearance({...b,x:0,y:0},n.x,n.y)<0));
      }
    }
  }
});

test('地域只补可见端点间的区划，补入的州县不自动扩散',()=>{
  const cn='#/region/world-156',sc='#/region/510000',ls='#/region/513400',mg='#/region/513436';
  const graph=buildRelations({data:{records:[{id:'photo',title:'美姑影像',source:{
    places:[{href:cn,label:'中国'},{href:mg,label:'美姑县'}]
  }}]}},[],undefined,[],undefined,{entries:[{id:'other',title:'其他地方',regionIds:['513431']}],tagNames:{513431:'昭觉县'}});
  const model=neighborhood(graph,'#/asset/photo',{depth:8});
  const has=(a,b)=>model.edges.some(({from,to})=>
    (from.href===a&&to.href===b)||(from.href===b&&to.href===a));
  assert.ok(has(cn,sc)&&has(sc,ls)&&has(ls,mg)&&has(mg,'#/asset/photo'));
  assert.ok(!has(mg,sc));
  assert.deepEqual(model.nodes.filter(n=>n.connector).map(n=>n.href),[sc,ls]);
  assert.ok(!model.nodes.some(n=>n.href==='#/region/513431'||n.href==='#/region/abroad'));
  // 四川另有摩梭文化直连。单独检查行政区划与影像，不把真实文化数据当作空图。
  const province=neighborhood(graph,sc,{depth:8});
  assert.deepEqual(province.nodes.map(n=>n.href).filter(h=>h.startsWith('#/region/')||h==='#/asset/photo'),[sc]);
});

test('支系可向下展开，上溯只见直属民族，分布地不反查其他民族',()=>{
  const graph=new Map();
  for(const href of ['root','parent','ancestor','sibling','child','leaf','place','other'])
    graph.set(href,{href,kind:href==='place'?'region':'ethnic',edges:[]});
  for(const [from,to] of [['ancestor','parent'],['parent','root'],['parent','sibling'],['root','child'],['child','leaf']]){
    graph.get(from).edges.push({href:to,label:'地方支系'});
    graph.get(to).edges.push({href:from,label:'所属民族'});
  }
  graph.get('root').edges.push({href:'place',label:'分布地域'});
  graph.get('place').edges.push({href:'other',label:'相关民族'});
  const visible=branches=>neighborhood(graph,'root',{depth:9,branches}).nodes.map(n=>n.href);
  assert.deepEqual(visible().sort(),['child','leaf','parent','place','root']);
  const manual=visible(new Map([['parent',true],['place',true]]));
  assert.ok(manual.includes('sibling')&&manual.includes('ancestor')&&manual.includes('other'));
});

test('圆环让完整的小类补空，不把相邻大类截开',()=>{
  const root={href:'root',edges:[]},graph=new Map([[root.href,root]]);
  for(const [kind,count] of [['book',6],['image',8],['region',4]]){
    for(let i=0;i<count;i++){
      const href=kind+i;
      root.edges.push({href,label:'参考'});
      graph.set(href,{href,kind,edges:[]});
    }
  }
  const model=neighborhood(graph,root.href,{depth:1,limit:30});
  arrange(model,960,'ring');
  const rings=kind=>new Set(model.root.children.filter(n=>n.kind===kind).map(n=>Math.round(Math.hypot(n.x,n.y))));
  assert.equal(rings('image').size,1);
  assert.equal(rings('book').size,1);
  assert.deepEqual(rings('book'),rings('region'));
  assert.notDeepEqual(rings('book'),rings('image'));
  const branch=graph.get('book0');
  for(let i=0;i<3;i++){
    const href='city'+i;
    branch.edges.push({href,label:'下辖地区'});
    graph.set(href,{href,kind:'division',edges:[]});
  }
  const expanded=neighborhood(graph,root.href,{depth:2,limit:30});
  arrange(expanded,960,'ring');
  const cities=expanded.nodes.filter(n=>n.kind==='division');
  assert.equal(cities.length,3);
  assert.deepEqual(new Set(cities.map(n=>Math.round(Math.hypot(n.x,n.y)))),rings('image'));
});

test('同类节点可用同圈不相连的两段空位，且不侵入已有扇环',()=>{
  const blocks=[0,Math.PI].map(start=>({start,span:1,inner:200,outer:300,x:0,y:0}));
  const plan=packSector({origin:{x:0,y:0},inner:200,pitch:100,count:8,angle:0,
    ring:true,protectedNodes:[],scale:1,blocks,score:()=>0});
  assert.equal(plan.bands.length,2);
  assert.equal(plan.slots.length,8);
  for(const p of plan.slots){
    assert.ok(Math.abs(Math.hypot(p.x,p.y)-250)<1e-6);
    assert.ok(blocks.every(b=>sectorClearance(b,p.x,p.y)>=50));
    for(const q of plan.slots)if(q!==p)assert.ok(Math.hypot(q.x-p.x,q.y-p.y)>=99.999);
  }
});

test('零散空位不够整格时，挪动现有扇环腾出连续空间',()=>{
  const root={x:0,y:0};
  const blocks=[0,1,2,3].map(i=>{
    const start=i*Math.PI/2;
    const sector={hub:root,packed:true,inner:200,outer:300,start,span:.9,members:[{x:250*Math.cos(start),y:250*Math.sin(start)}]};
    return {...sector,sector,x:0,y:0};
  });
  const plan=packSector({origin:root,inner:200,pitch:100,count:6,angle:0,
    ring:true,protectedNodes:[],scale:1,blocks,score:()=>0});
  assert.equal(plan.inner,200);
  assert.ok(plan.turns.length>0);
  for(const [sector,angle] of plan.turns)turnSector(sector,root,angle);
  for(const slot of plan.slots)for(const {sector} of blocks){
    assert.ok(sectorClearance({...sector,x:0,y:0},slot.x,slot.y)>=50);
  }
});

test('沿圆周拖动扇环，先消耗空位再推动邻居，其他圈不动',()=>{
  const root={x:0,y:0};
  function wedge(start,r){
    const x=r*Math.cos(start+.25),y=r*Math.sin(start+.25);
    return {hub:root,start,span:.5,inner:r-50,outer:r+50,members:[{x,y,px:x,py:y}]};
  }
  const a=wedge(0,200),b=wedge(1,200),c=wedge(1,300);
  const sectors=[a,b,c],nodes=sectors.flatMap(s=>s.members);
  const drag=ringDrag({root,nodes},{layout:'圆环',ringPitch:100,sectors,links:[]},nodes[0]);
  drag(200*Math.cos(.55),200*Math.sin(.55));
  assert.equal(b.start,1);
  drag(200*Math.cos(1.1),200*Math.sin(1.1));
  assert.ok(Math.abs(a.start-.85)<1e-6);
  assert.ok(b.start>=a.start+a.span);
  assert.equal(c.start,1);
  assert.equal(nodes[0].homeX,nodes[0].px);
  assert.ok(Math.abs(Math.hypot(nodes[0].x,nodes[0].y)-200)<1e-6);
});

test('海南图谱剪影按本岛取景，不改变地图中的离岛数据',()=>{
  const island=[[[109,18],[111,18],[110,20],[109,18]]];
  const geometry={type:'MultiPolygon',coordinates:[[[[114,7],[114.1,7],[114,7.1],[114,7]]],island]};
  const before=structuredClone(geometry);
  assert.equal(regionGlyph('460000',geometry),regionGlyph('460000',{type:'Polygon',coordinates:island}));
  assert.deepEqual(geometry,before);
});

test('圆环与扇形优先聚拢交错的同类节点，近邻圈接排并为大组扩大半径',()=>{
  function plot(mode,kinds){
    const root={href:'root',edges:[]},graph=new Map([[root.href,root]]);
    kinds.forEach((kind,i)=>{
      const href='child'+i;
      root.edges.push({href,label:'下辖条目'});
      graph.set(href,{href,kind,edges:[{href:root.href,label:'所属地区'}]});
    });
    const model=neighborhood(graph,root.href,{depth:1,limit:100});
    arrange(model,960,mode);
    return model.root.children;
  }
  const r=n=>Math.round(Math.hypot(n.x,n.y));
  for(const mode of ['ring','fan']){
    const mixed=plot(mode,Array.from({length:36},(_,i)=>['book','image','region'][i%3]));
    const rows=[...new Set(mixed.map(r))].sort((a,b)=>a-b);
    const sequence=rows.flatMap((radius,i)=>mixed.filter(n=>r(n)===radius)
      .sort((a,b)=>(Math.atan2(a.y,a.x)-Math.atan2(b.y,b.x))*(i%2?-1:1)).map(n=>n.kind));
    assert.equal(sequence.filter((kind,i)=>sequence[i-1]!==kind).length,3);
    const dense=plot(mode,Array(mode==='ring'?10:5).fill('image'));
    assert.equal(new Set(dense.map(r)).size,1);
    assert.ok(r(dense[0])>r(plot(mode,Array(4).fill('image'))[0]));
  }
});

test('地域箭头使用剪影的实际半径和偏移，不使用地名矩形',()=>{
  const mask=new Uint8Array(96*96);
  mask.fill(1,48*96+30,48*96+60);
  const n={word:true,textWidth:200,textHeight:60,px:10,py:20,shift:5,mag:2,
    landMask:{mask,x:0,y:0},landRadius:24};
  assert.deepEqual(outlinePoint(n),{x:15,y:20,r:48});
  assert.ok(Math.abs(clearance(n,1,0)-12)<1);
  assert.ok(Math.abs(clearance(n,-1,0)-18)<1);
  assert.equal(regionInfo({kind:'region',href:'#/region/world-440/ethno/aukstaitija'},'奥克施泰蒂亚').ethnographic,true);
  assert.equal(regionInfo({kind:'ethnoRegion',href:'#/region/ethno/huabei',regionLevel:'macro'},'华北地区').ethnographic,false);
});

test('交互图谱只保留真实图书栏目，排除筛选属性及指向它们的边',()=>{
  const records=[{id:'WW-BIB-TEST',title:'书',collection_id:'costume_books'}];
  const graph=buildRelations({data:{records}});
  const book=graph.get('#/asset/WW-BIB-TEST');
  const hidden=['chinaYear','chinaGroup','chinaProject','chinaCategory','category'];
  for(const kind of hidden){
    const href='#/atlas/'+(kind==='category'?'category/tag':kind);
    graph.set(href,{href,kind,edges:[]});
    book.edges.push({href,label:'属性'});
  }
  const nodes=illustrateEntries(graph,{records},[]);
  assert.equal(nodes.get('#/research/books').label,'图书与文献');
  assert.deepEqual(book.edges.map(e=>e.label),['所属栏目']);
  assert.ok([...nodes.values()].every(n=>!n.kind.startsWith('china')&&!n.href.startsWith('#/atlas/category/')));
  assert.ok([...nodes.values()].some(n=>n.kind==='category')); // 独立的服饰类别条目
});

test('摩梭五件部件围绕套装，不画连线，采用关系仍指向节点样式',()=>{
  const id='WW-MOS-001',main='#/asset/'+id;
  const records=['','-C01','-C02','-C03','-C04','-P01'].map(s=>({id:id+s}));
  const graph=new Map(records.map(r=>['#/asset/'+r.id,{href:'#/asset/'+r.id,edges:[]}]));
  illustrate(graph,{records},[]);
  const model=neighborhood(graph,main);
  assert.equal(model.total,5);
  const {layout,links}=arrange(model,920,'auto');
  assert.equal(layout,'扇形');
  const parts=links.filter(e=>e.from.href===main);
  assert.equal(parts.length,5);
  assert.ok(parts.every(e=>e.orbit));
  assert.ok(links.filter(e=>e.label==='采用').every(e=>!e.orbit));
  for(const e of parts)assert.equal(arrowFor(e.to,e.from).from.href,main);
  assert.equal(parts.find(e=>e.to.href.endsWith('P01')).label,'手持');
  assert.equal(parts.find(e=>e.to.href.endsWith('C04')).label,'穿戴');
  assert.deepEqual(links.filter(e=>e.label==='采用').map(e=>e.to.label).sort(),['盘辫','腰带']);
  assert.equal(links.find(e=>e.label==='采用'&&e.from.href.endsWith('C01')).to.href,'#/asset/node-braid');
  for(const n of model.nodes)assert.ok(Number.isFinite(n.x+n.y+n.r));
});

test('摩梭腰带的条目互引不产生与上衣的搭配关系',()=>{
  const id='WW-MOS-001',records=[
    {id,title:'摩梭套装',record_type:'ensemble'},
    {id:id+'-C02',title:'外衣',record_type:'component',parent_id:id},
    {id:id+'-C04',title:'白色腰带',record_type:'component',parent_id:id,related_ids:[id,id+'-C02']}
  ];
  const graph=buildRelations({data:{records}},[],undefined,[],undefined,undefined,undefined,illustrate);
  const edges=graph.get('#/asset/'+id+'-C04').edges;
  assert.ok(!edges.some(e=>e.href.endsWith('-C02')));
  assert.equal(edges.filter(e=>e.href==='#/asset/'+id).length,1);
});

test('扬博尔来源与地域共用一个节点，以州界为地图参照',()=>{
  const id='WW-4DC-BG-YAMBOL',title='扬博尔地区（Yambol）',href='#/region/world-100/area/yambol';
  const records=[{id,title},{id:'WW-4DC-BG-FIG-18',title:'短衬衫',region_parent_id:id,
    source:{places:[{href:'#/asset/'+id,label:title}]}}];
  const graph=buildRelations({data:{records}});
  assert.ok(!graph.has('#/asset/'+id));
  assert.equal(graph.get('#/asset/WW-4DC-BG-FIG-18').edges.filter(e=>e.href===href).length,1);
  const region=regionInfo(graph.get(href),title);
  assert.equal(region.reference.id,'BG-28');
  assert.deepEqual(region.lines,['扬博尔地区','Yambol','Ямбол']);
});

test('自动布局优先扇形，复杂图改用多层圆环，忽略本站收录边',()=>{
  const root={href:'a',label:'示例',edges:[]},graph=new Map([['a',root]]);
  for(let i=0;i<24;i++){
    const href='s'+i;
    graph.set(href,{href,label:href,edges:[]});
    root.edges.push({href,label:i?'对照':'收录在本站'});
  }
  const model=neighborhood(graph,'a',{limit:24});
  assert.equal(model.total,23);
  assert.equal(arrange(model,740,'auto').layout,'圆环');
  assert.equal(arrowFor(root,graph.get('s1')).label,'参考');
  root.edges[1].label='同片';
  assert.ok(arrowFor(root,graph.get('s1')).contact);
  for(const w of [320,760,1240]){
    for(const mode of ['fan','ring','classic']){
      const bounds=arrange(model,w,mode);
      for(const n of model.nodes){
        assert.ok(Math.abs(n.x-bounds.cx)+n.r<=bounds.width/2);
        assert.ok(Math.abs(n.y-bounds.cy)+n.r<=bounds.height/2);
      }
    }
  }
});


test('全站按导航逐级列出每个次级页签，保留独立条目的检索索引',()=>{
  assert.deepEqual(tabSections.atlas.slice(-2).map(n=>n.key),['nodes','relations']);
  const graph=new Map(['style','ensemble','image','region','book','other'].map(kind=>[kind,{href:kind,kind,label:kind,edges:[]}]));
  const index=overviewGraph(graph);
  const root=index.get('#/relations');
  assert.equal(root.label,'W&W Wiki');
  assert.equal(root.art,'logo');
  assert.equal(root.cover,'/assets/ww-logo.jpg');
  assert.deepEqual(root.members.map(n=>n.label),['游戏指南','服饰图鉴','研究资料','工坊体验']);
  for(const [i,key] of ['guide','atlas','research','experience'].entries()){
    assert.deepEqual(root.members[i].members.map(n=>n.label),tabSections[key].map(t=>t.label));
    assert.deepEqual(root.members[i].members.map(n=>n.tabIcon),tabSections[key].map(t=>t.icon));
  }
  for(const [href,node] of graph)assert.equal(index.get(href),node);
  assert.equal(graph.has('#/relations'),false);
});

test('独立切换分支不重排共享节点的父级，手动展开可以越过默认层数',()=>{
  const graph=new Map();
  const add=(href,...children)=>graph.set(href,{href,label:href,edges:children.map(href=>({href,label:'参考'}))});
  add('a','b','c');add('b','d');add('c','d','e');add('d','f');add('e');add('f','g');add('g','h');add('h');
  const branches=new Map();
  const ids=(depth=3)=>neighborhood(graph,'a',{depth,branches}).nodes.map(n=>n.href).join('');
  assert.equal(ids(),'abcdef');
  branches.set('b',false);assert.equal(ids(),'abce');
  branches.set('b',true);assert.equal(ids(),'abcdef');
  branches.set('f',true);assert.equal(ids(),'abcdefg');
  branches.set('f',false);assert.equal(ids(),'abcdef');
  branches.clear();assert.equal(ids(5),'abcdefgh');
  assert.equal(ids(1),'abc');
});

test('透明边距不计入箭头的端点，切圆后使用圆周',()=>{
  const mask=new Uint8Array(96*96);
  for(let y=36;y<60;y++)mask.fill(1,y*96+36,y*96+84);
  const node={r:48,px:0,py:0,mag:1,mask:{mask,x:.25,y:0}};
  assert.equal(outlinePoint(node).x,12);
  assert.ok(Math.abs(clearance(node,1,0)-24)<1.5);
  assert.ok(Math.abs(clearance(node,0,1)-12)<1.5);
  node.mask=null;
  assert.equal(clearance(node,1,0),48);
});

test('去除机构栏目泛化边，站点从属边始终由上级指向下级且不写关系',()=>{
  const graph=buildRelations({data:{records:[]}},[
    {id:'example-institution',kind:'institutions',title:'示例机构'},
    {id:'example-site',kind:'websites',title:'示例站点'}
  ]);
  const institution=graph.get('#/research/item/example-institution');
  assert.ok(!institution.edges.some(edge=>edge.href==='#/research/institutions'));
  const directory=graph.get('#/research/websites'),site=graph.get('#/research/item/example-site');
  for(const arrow of [arrowFor(site,directory),arrowFor(directory,site)]){
    assert.equal(arrow.from,directory);
    assert.equal(arrow.to,site);
    assert.equal(arrow.label,'');
  }
});

test('民族节点保留已有英文和本土名称，去掉重复标注',()=>{
  const graph=buildRelations({data:{records:[]}},[],{ethnicMap:new Map(),provinceMap:new Map(),provinces:[],ethnicities:[
    {id:'ethnic-test',name:'示例',english:'Example',native:'例'},
    {id:'ethnic-test2',name:'示例二',english:'Other',native:'Other'}
  ]});
  assert.deepEqual(graph.get('#/ethnic/ethnic-test').alternateNames,['Example','例']);
  assert.deepEqual(graph.get('#/ethnic/ethnic-test2').alternateNames,['Other']);
});

test('地域节点按中文、英文、本土名称分行，只取本地轮廓',()=>{
  const place=(href,title,kind='region')=>regionInfo({href,kind},title);
  assert.deepEqual(place('#/region/world-233','爱沙尼亚').lines,['爱沙尼亚','Estonia','Eesti']);
  assert.deepEqual(place('#/research/techniques/country/country_45','中国','ichCountry').lines,['中国','China']);
  assert.deepEqual(place('#/atlas/region/110000','北京市').lines,['北京市','Beijing']);
  assert.deepEqual(place('#/region/world-440/adm1/1','阿利图斯县').lines,['阿利图斯县','Alytus','Alytaus apskritis']);
  assert.equal(typeof place('#/region/ethno/huabei','华北地区','ethnoRegion').shape,'function');
  assert.equal(place('#/region/world-276/place/munich','慕尼黑').shape,undefined);
  assert.equal(place('#/ethnic/ethnic-01','汉族','ethnic'),undefined);
});

test('家纹图版按编号合并，具体款式只向题材汇聚，植物纹是上级类别',()=>{
  const source={country:'日本',regionHref:'#/region/world-392',site_id:'black-silk'};
  const shared={category:'纹样',collection_id:'jp_sakura',tagIds:['植物纹'],source};
  const variants=Array.from({length:20},(_,i)=>[String(i+1),'图版'+i]);
  const records=[
    {...shared,id:'family',title:'樱纹',blackSilk:{variants,cols:5,rows:4,sheet:'/sheet.webp'}},
    {...shared,id:'matched',title:'细川樱',blackSilkNumber:'1'},
    {...shared,id:'extra',title:'五角樱'}
  ];
  const graph=buildRelations({data:{records}},[{id:'black-silk',kind:'institutions',title:'黑染屋'}],
    undefined,[],undefined,undefined,undefined,illustrate);
  const hub=graph.get('#/asset/family');
  assert.ok(hub.inkPattern);
  const children=[...graph.values()].filter(n=>n.motifOf===hub.href);
  assert.equal(children.length,21);
  assert.equal(children.filter(n=>n.plate).length,19);
  for(const c of children){
    assert.deepEqual(c.edges.map(e=>e.href),[hub.href]);
    for(const edge of [arrowFor(c,hub),arrowFor(hub,c)]){
      assert.equal(edge.from,c);assert.equal(edge.to,hub);assert.equal(edge.label,'题材');
    }
  }
  const parent=graph.get('#/atlas/category/'+encodeURIComponent('植物纹'));
  assert.equal(arrowFor(hub,parent).from,parent);
  assert.equal(arrowFor(parent,hub).label,'');
  for(const mode of ['fan','ring','classic']){
    const model=neighborhood(graph,hub.href,{limit:5,depth:1});
    const layout=arrange(model,760,mode);
    assert.equal(model.pages,1);
    assert.equal(layout.sectors[0].members.length,21);
    assert.ok(layout.sectors[0].inward);
    assert.ok(model.nodes.every(n=>Number.isFinite(n.x+n.y+n.r)));
  }
  const root='#/region/world-392';
  const branches=new Map();
  const count=()=>neighborhood(graph,root,{depth:2,branches,secondaryLimit:2}).nodes.filter(n=>n.motifOf===hub.href).length;
  assert.equal(count(),0);
  branches.set(root,true);assert.equal(count(),21);
  branches.set(hub.href,false);assert.equal(count(),0);
});

test('扇形和环形合并同方向的连续关系，反向边独立保留',()=>{
  for(const mode of ['fan','ring']){
    const graph=new Map(),root={href:'root',label:'中心',edges:[]};
    graph.set(root.href,root);
    for(let i=0;i<5;i++){
      const href='leaf'+i,direction=i===4?root.href:href;
      root.edges.push({href,label:'采用',direction});
      graph.set(href,{href,edges:[{href:root.href,label:'采用',direction}]});
    }
    const layout=arrange(neighborhood(graph,root.href),960,mode);
    assert.ok(layout.sectors.length);
    for(const sector of layout.sectors){
      assert.equal(sector.label,'采用');assert.ok(sector.inward);
      assert.ok(!sector.members.some(n=>n.href==='leaf4'));
    }
  }
});

test('纹样展开图鉴的全部总目，按家纹分类穷举题材，禁止越级、分页或带入来源',()=>{
  const graph=new Map(),items=[];
  function add(id,record){
    const href='#/asset/'+encodeURIComponent(id);
    graph.set(href,{href,label:id,kind:'pattern',edges:[]});
    items.push({kind:'motifs',id:'images-'+id,cover:'/test.png',record:{id,category:'纹样',...record}});
  }
  add('classic',{source:{record_id:'WW-BIB-HQS-2021'}});
  add('yi',{source:{record_id:'WW-BIB-LSYZWWTP-2026'}});
  for(let i=0;i<61;i++)add('植物'+i,{blackSilk:{tags:['植物纹']}});
  const hub=graph.get('#/asset/'+encodeURIComponent('植物0'));
  hub.motifFamily=true;
  hub.edges.push({href:'#/asset/yi',label:'来源地域'});
  for(let i=0;i<73;i++){
    const href='variant-'+i;
    graph.set(href,{href,label:href,kind:'pattern',motifOf:hub.href,edges:[{href:hub.href,label:'题材'}]});
    hub.edges.push({href,label:'题材'});
  }
  const index=overviewGraph(graph,items),branches=new Map();
  const draw=()=>neighborhood(index,'#/relations',{depth:3,limit:1,secondaryLimit:1,branches});
  const open=label=>{
    const parent=draw().nodes.find(n=>n.label===label);
    assert.ok(parent);branches.set(parent.href,true);
    return draw().nodes.find(n=>n.label===label).children;
  };
  assert.ok(!draw().nodes.some(n=>n.label==='日本家纹'));
  assert.deepEqual(open('纹样').map(n=>n.label),['格纹与色织','卡舒比刺绣','立陶宛挑织带','奥波莱刺绣','白俄罗斯纹样','日本家纹','中国经典纹样图鉴','凉山彝族服饰纹样']);
  assert.deepEqual(open('卡舒比刺绣').map(n=>n.label),['花卉纹','枝叶与果实纹','小型构件','其他题名','原图未题名']);
  assert.equal(open('花卉纹').length,12);
  assert.equal(open('郁金香').length,11);
  assert.deepEqual(open('日本家纹').map(n=>n.label),['自然纹','植物纹','动物纹','建筑纹','器物纹','几何纹','文字纹']);
  assert.equal(open('植物纹').length,61);
  assert.equal(open('植物0').length,73);
  assert.ok(!draw().nodes.some(n=>n.label==='yi'));
  branches.set('#/relations?group=pattern',false);
  assert.ok(!draw().nodes.some(n=>n.href===hub.href));
});

test('搜索将节点类型、国别、民族和名称取交集，题材下的具体款式继承地域',()=>{
  const place={href:'#/region/world-392',kind:'region',label:'日本',edges:[]};
  const person={href:'#/ethnic/ainu',kind:'ethnic',label:'阿伊努民族',edges:[{href:place.href}]};
  const family={href:'family',kind:'pattern',label:'示例题材',edges:[{href:person.href},{href:place.href}]};
  const variant={href:'detail',kind:'pattern',label:'示例款',motifOf:family.href,edges:[]};
  const nodes=[place,person,family,variant];
  const {groups,match}=searchIndex(new Map(nodes.map(n=>[n.href,n])),nodes,n=>n.kind);
  assert.equal(groups.get('国别').get('亚洲').get('c:392'),'日本');
  assert.equal(groups.get('民族').get('日本').get('e:'+person.href),person.label);
  assert.deepEqual(match('pattern','款',['c:392','e:'+person.href]).map(r=>r.n),[variant]);
  assert.equal(match('region','Japan',[]).length,1);
  assert.equal(match('pattern','',['c:156']).length,0);
});

test('超出画布容量才对当前目录分页，保留同级顺序和其余分支',()=>{
  const members=Array.from({length:165},(_,i)=>({label:String(i),href:String(i),kind:'image',edges:[]}));
  const root={href:'root',catalog:true,label:'影像',members,edges:[]};
  const graph=new Map([[root.href,root]]);
  const page=(capacity,i)=>neighborhood(graph,root.href,{capacity,catalogPages:new Map([[root.href,i]])}).root;
  assert.equal(page(165,0).pageInfo,undefined);
  assert.deepEqual(page(80,1).pageInfo,{page:1,pages:3});
  assert.equal(page(80,2).children.length,5);
  assert.deepEqual([0,1,2].flatMap(i=>page(80,i).children.map(n=>n.href)),members.map(n=>n.href));
});

test('图谱过滤无说明的互引，机构来源在两端保持同向',()=>{
  const records=[{id:'a',title:'图版',source:{site_id:'archive'},related_ids:['b']},{id:'b',title:'另页'}];
  const graph=buildRelations({data:{records}},[{id:'archive',title:'馆',kind:'institutions'}],
    undefined,[],undefined,undefined,undefined,illustrate);
  const page=graph.get('#/asset/a'),museum=graph.get('#/research/item/archive');
  assert.ok(!page.edges.some(e=>e.href==='#/asset/b'));
  for(const link of [arrowFor(page,museum),arrowFor(museum,page)]){
    assert.equal(link.label,'来源机构');
    assert.equal(link.from,page);
    assert.equal(link.to,museum);
  }
});

test('展开沿父节点向外延伸，拖动通过弹簧影响邻居，松手后停稳',()=>{
  const graph=new Map(['a','b','c','d'].map(href=>[href,{href,label:href,edges:[]}]));
  for(const [a,b] of ['ab','ad','bc']){
    graph.get(a).edges.push({href:b,label:'参考'});
    graph.get(b).edges.push({href:a,label:'参考'});
  }
  for(const mode of ['fan','ring','classic']){
    const model=neighborhood(graph,'a',{depth:1,branches:new Map([['b',true]])});
    const {root,nodes}=model;
    const parent=nodes.find(n=>n.href==='b'),child=parent.children[0];
    const bounds=arrange(model,960,mode);
    assert.ok(Math.hypot(child.x,child.y)>Math.hypot(parent.x,parent.y));
    for(const n of nodes){n.px=n.x;n.py=n.y}
    const field=motion(model,bounds,{center:1,repel:1,link:1,distance:1});
    field.drag(parent,parent.x+65,parent.y+50);
    for(let i=0;i<18;i++)field.step();
    assert.equal(parent.px,parent.x+65);
    assert.ok(Math.hypot(child.px-child.x,child.py-child.y)>1);
    field.release();
    for(let i=0;i<140;i++)field.step();
    assert.ok(field.step()<.05);
    assert.equal(root.px,0);
    assert.equal(root.py,0);
  }
});

test('部件占据套装内圈，附属资料仍连线，专题归属只显示一次',()=>{
  for(const mode of ['fan','ring','classic']){
    const graph=new Map();
    const hub={href:'s',kind:'ensemble',edges:[]};
    graph.set(hub.href,hub);
    for(const href of ['1','2','3','4','5','6','photo','topic']){
      const part=href.length===1;
      hub.edges.push({href,label:part?'套装部件':href==='topic'?'所属专题':'附属资料'});
      const edges=[{href:'s',label:'所属条目'}];
      if(part)edges.push({href:'topic',label:'所属专题'});
      graph.set(href,{href,kind:part?'component':'record',partOf:part?'s':null,edges});
    }
    const model=neighborhood(graph,'s',{depth:1});
    const {links,sectors}=arrange(model,960,mode);
    const parts=model.nodes.filter(n=>n.partOf);
    assert.equal(links.filter(e=>e.orbit).length,6);
    assert.equal(links.filter(e=>!e.orbit).length,2);
    assert.equal(sectors.length,0);
    const radius=n=>Math.hypot(n.x,n.y);
    for(const part of parts){
      assert.ok(Math.abs(radius(part)-radius(parts[0]))<.001);
      assert.ok(radius(part)<radius(model.nodes.find(n=>n.href==='photo')));
      if(mode==='fan')assert.ok(part.y<0);
    }
    const reverse=neighborhood(graph,'1',{depth:1});
    assert.ok(arrange(reverse,960,mode).links.some(e=>e.orbit));
    assert.equal(reverse.root.x,0);
    assert.equal(reverse.root.y,0);
  }
});

test('同类关系跨圈相连，扇形与圆环沿用同一颜色',()=>{
  const root={href:'root',edges:[]},graph=new Map([[root.href,root]]);
  for(let i=0;i<24;i++){
    const href='leaf'+i;
    root.edges.push({href,label:'参考',direction:root.href});
    graph.set(href,{href,kind:'image',edges:[{href:root.href,label:'参考',direction:root.href}]});
  }
  for(const mode of ['fan','ring']){
    const model=neighborhood(graph,root.href,{limit:24,depth:1});
    const {sectors}=arrange(model,840,mode);
    assert.equal(sectors.length,1);
    const [sector]=sectors;
    assert.equal(sector.members.length,24);
    assert.ok(sector.bands.length>1);
    for(let i=1;i<sector.bands.length;i++)assert.equal(sector.bands[i-1].outer,sector.bands[i].inner);
    assert.equal(sectorColor(sector),sectorColor({label:'参考'}));
    assert.notEqual(sectorColor(sector),sectorColor({label:'采用'}));
  }
});

test('同层套装大于部件和影像，类别图标最小',()=>{
  const root={href:'root',edges:[]},graph=new Map([[root.href,root]]);
  for(const kind of ['ensemble','component','image','category']){
    root.edges.push({href:kind,label:'参考'});
    graph.set(kind,{href:kind,kind,edges:[]});
  }
  const model=neighborhood(graph,root.href);
  arrange(model,960,'classic');
  const [look,part,image,category]=model.root.children;
  assert.ok(look.r>part.r*1.4&&part.r>image.r&&image.r>category.r);
});

test('影像扇环扩大圆心角并按整行分页，末页往返保持扇骨与原有槽位',()=>{
  const imageCapacity=imagePageCapacity(400000);
  assert.ok(imageCapacity>Math.floor(400000/3000));
  const members=Array.from({length:imageCapacity+6},(_,i)=>({href:'img'+i,kind:'image',edges:[]}));
  const root={href:'root',catalog:true,kind:'directory',label:'影像',members,edges:[]};
  const graph=new Map([[root.href,root]]);
  const draw=page=>neighborhood(graph,root.href,{capacity:90,imageCapacity,catalogPages:new Map([[root.href,page]])});
  let model=draw(0),bounds=arrange(model,800,'classic');
  const first=bounds.sectors[0],positions=model.root.children.map(n=>[n.x,n.y]);
  assert.ok(first.span>1.47*Math.PI);
  assert.equal(first.members.length,imageCapacity);
  for(const page of [1,0]){
    for(const n of model.nodes){n.px=n.x;n.py=n.y}
    const next=draw(page);
    bounds=growBranch(next,model,bounds,root.href,{x:400,y:250,width:800,height:500,scale:.6});
    model=next;
    assert.equal(bounds.sectors[0].ribAngle,first.ribAngle);
    assert.equal(bounds.sectors[0].outer,first.outer);
    assert.equal(model.root.children.length,page?6:imageCapacity);
  }
  assert.deepEqual(model.root.children.map(n=>[n.x,n.y]),positions);
});

test('影像目录在小窗口一次排完 275 张，外圈保持紧凑等距',()=>{
  const members=Array.from({length:275},(_,i)=>({href:'img'+i,kind:'image',edges:[]}));
  const root={href:'root',catalog:true,kind:'directory',label:'影像',members,edges:[]};
  const graph=new Map([[root.href,root]]);
  for(const mode of ['classic','fan','ring']){
    const model=neighborhood(graph,root.href,{capacity:80,imageCapacity:imagePageCapacity(360*520)});
    assert.equal(model.root.pageInfo,undefined);
    const {sectors:[sector]}=arrange(model,360,mode);
    assert.equal(sector.members.length,275);
    assert.ok(sector.span>Math.PI*1.75);
    const rows=new Map();
    for(const n of sector.members){
      const r=Math.round(Math.hypot(n.x-model.root.x,n.y-model.root.y));
      rows.set(r,(rows.get(r)||0)+1);
    }
    assert.ok(rows.size>=8);
    let previous=0;
    for(const [radius,count] of rows){
      const spacing=2*radius*Math.sin(sector.span/(2*count));
      assert.ok(spacing>=43.99&&spacing<51);
      if(previous)assert.equal(radius-previous,44);
      previous=radius;
    }
  }
});

test('圆环跨深度合并图书，已有整组外移，收起后回到内圈',()=>{
  const view={width:960,height:680,x:480,y:340,scale:.74};
  function draw(count){
    const root={href:'root',kind:'topic',depth:0,children:[],edges:[]};
    const nodes=[root],edges=[];
    function add(parent,kind,id){
      const node={href:id,kind,children:[],edges:[],depth:parent.depth+1};
      nodes.push(node);parent.children.push(node);
      parent.edges.push({href:id,label:'参考'});
      edges.push({from:parent,to:node,tree:true});
      return node;
    }
    const hub=add(root,'ethnic','hub');
    for(let i=0;i<4;i++)add(root,'book','direct'+i);
    for(let i=0;i<3;i++)add(root,'stamp','stamp'+i);
    if(count){
      const branch=add(hub,'institutions','branch');
      for(let i=0;i<3;i++)add(hub,'book','second'+i);
      for(let i=0;i<count;i++)add(branch,'book','third'+i);
    }
    return {root,nodes,edges};
  }
  let model=draw(0),bounds=arrange(model,960,'ring');
  const radius=n=>Math.round(Math.hypot(n.x,n.y));
  const initial=radius(model.nodes.find(n=>n.kind==='book'));
  for(const count of [6,0,6]){
    for(const n of model.nodes){n.px=n.x;n.py=n.y}
    const next=draw(count);
    bounds=growBranch(next,model,bounds,'hub',view);
    model=next;
    const books=model.nodes.filter(n=>n.kind==='book');
    assert.equal(new Set(books.map(radius)).size,1);
    assert.equal(radius(books[0])>initial,!!count);
    assert.equal(bounds.sectors.filter(s=>s.members[0].kind==='book').length,count?3:1);
    assert.equal(bounds.sectors.flatMap(s=>s.members).length,model.nodes.length-1);
    for(const [i,n] of model.nodes.entries())for(const p of model.nodes.slice(i+1))
      assert.ok(Math.hypot(n.x-p.x,n.y-p.y)>=n.r+p.r);
  }
});

test('图书与文献在条目、中心和全站目录一次展开所有书目，收起后可重新展开',()=>{
  const shelf='#/research/books',tab='#/relations?group=book';
  const books=Array.from({length:274},(_,i)=>({href:'#/asset/b'+i,kind:'book',label:'书'+i,edges:[{href:shelf,label:'所属栏目'}]}));
  const graph=new Map(books.map(n=>[n.href,n]));
  graph.set(shelf,{href:shelf,label:'图书与文献',kind:'directory',edges:books.map(({href})=>({href,label:'收录图书'}))});
  const options={limit:5,secondaryLimit:6,capacity:12};
  const fromBook=(depth,open)=>neighborhood(graph,books[0].href,{...options,depth,branches:open===undefined?new Map():new Map([[shelf,open]])});
  assert.equal(fromBook(2,false).nodes.length,2);
  const index=overviewGraph(graph);
  assert.equal(fromBook(5).nodes.length,2);
  const opened=[fromBook(1,true),fromBook(2,true)];
  for(const [network,href] of [[graph,shelf],[index,tab]]){
    const draw=open=>neighborhood(network,href,{...options,depth:4,branches:open===undefined?new Map():new Map([[href,open]])});
    assert.equal(draw().nodes.length,1);
    assert.equal(draw().root.expandable,true);
    assert.equal(draw(false).nodes.length,1);
    opened.push(draw(true));
  }
  const research=neighborhood(index,'#/relations?group=nav-research',{depth:4});
  assert.equal(research.nodes.find(n=>n.href===tab).children.length,0);
  for(const model of opened){
    const ids=model.nodes.filter(n=>n.kind==='book').map(n=>n.href);
    assert.equal(ids.length,books.length);
    assert.deepEqual(new Set(ids),new Set(books.map(b=>b.href)));
    assert.equal(model.pages,1);
    assert.equal(model.root.pageInfo,undefined);
  }
});

test('任意条目自动扩层和手动展开均穷举同级，去重共享节点且不越级',()=>{
  const graph=new Map();
  const add=(href,children=[])=>graph.set(href,{href,label:href,kind:'record',edges:children.map(href=>({href,label:'参考'}))});
  const parents=Array.from({length:40},(_,i)=>'p'+i);
  add('root',parents);
  add('shared');
  for(const p of parents){
    const children=Array.from({length:25},(_,i)=>p+'-'+i);
    add(p,['shared',...children]);
    for(const c of children)add(c,['deeper']);
  }
  add('deeper');
  const draw=(depth,branches=new Map())=>neighborhood(graph,'root',{depth,branches,limit:4,secondaryLimit:2});
  const full=draw(2);
  assert.equal(full.root.children.length,40);
  assert.equal(full.nodes.length,1042);
  assert.equal(new Set(full.nodes.map(n=>n.href)).size,1042);
  assert.ok(!full.nodes.some(n=>n.href==='deeper'));
  const branches=new Map([['p0',true],['p1',true]]);
  assert.equal(draw(1,branches).nodes.length,92);
  branches.set('p1',false);
  assert.equal(draw(1,branches).nodes.length,67);
  branches.set('p1',true);
  assert.equal(draw(1,branches).nodes.length,92);
});

test('全站目录不因画布小而截断文字或图像同级节点',()=>{
  for(const kind of ['region','ethnic','image','pattern','style','institutions']){
    const members=Array.from({length:321},(_,i)=>({href:kind+i,kind,edges:[]}));
    const root={href:'root',catalog:true,members,edges:[]};
    const {root:shown}=neighborhood(new Map([['root',root]]),'root',{depth:2,capacity:12,imageCapacity:20});
    assert.deepEqual(shown.children.map(n=>n.href),members.map(n=>n.href));
    assert.equal(shown.pageInfo,undefined);
  }
});

test('汇聚入口仅点击后穷举，来源与机构同名反向边不自动带出其他图像',()=>{
  const source={site_id:'archive',record_id:'WW-BIB-SOURCE'};
  const records=[{id:source.record_id,title:'图册'},...Array.from({length:45},(_,i)=>({id:'photo'+i,title:'影像'+i,source}))];
  const graph=buildRelations({data:{records}},[{id:'archive',title:'馆',kind:'institutions'}]);
  const photo='#/asset/photo0';
  const initial=neighborhood(graph,photo,{depth:3});
  assert.equal(initial.nodes.filter(n=>n.href.startsWith('#/asset/photo')).length,1);
  for(const href of ['#/research/item/archive','#/asset/WW-BIB-SOURCE']){
    const node=initial.nodes.find(n=>n.href===href);
    assert.ok(node.partial&&node.expandable);
    const count=(focus,open)=>neighborhood(graph,focus,{depth:2,branches:open?new Map([[href,true]]):new Map()}).nodes.filter(n=>n.href.startsWith('#/asset/photo')).length;
    assert.equal(count(href,false),0);
    assert.equal(count(href,true),45);
    assert.equal(count(photo,true),45);
  }
  const index=overviewGraph(graph);
  for(const key of ['images','ich','china-ich']){
    const href='#/relations?group='+key;
    const group=index.get(href);
    group.members=records.slice(1,46).map(r=>graph.get('#/asset/'+r.id));
    assert.equal(neighborhood(index,href,{depth:4}).nodes.length,1);
    assert.equal(neighborhood(index,href,{branches:new Map([[href,true]])}).nodes.length,46);
  }
});

test('非遗项目自动指向叙词、国家和 SDG，只有 SDG 自动反查全部项目',()=>{
  const heritage={countries:[{id:'cn',label:'中国'}],concepts:[{id:'goal',type:'sdg',label:'目标'},{id:'term',type:'thesaurus',label:'服饰'}],
    entries:Array.from({length:24},(_,i)=>({id:'demo'+i,title:'项目'+i,countryIds:['cn'],conceptIds:['goal','term']}))};
  const graph=buildRelations({data:{records:[]}},[],undefined,[],heritage);
  const prefix='#/research/techniques/';
  const items=(key,open=false)=>neighborhood(graph,prefix+key,{depth:1,branches:open?new Map([[prefix+key,true]]):new Map()}).root.children;
  assert.equal(items('element/demo0').length,3);
  assert.equal(items('concept/goal').length,24);
  for(const key of ['concept/term','country/cn']){
    assert.equal(items(key).length,0);
    assert.equal(items(key,true).length,24);
  }
});

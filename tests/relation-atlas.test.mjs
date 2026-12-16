import test from 'node:test';
import assert from 'node:assert/strict';
import provinces from '../public/library/research/provinces.json' with {type:'json'};
import first from '../public/library/research/ethnic-a.json' with {type:'json'};
import second from '../public/library/research/ethnic-b.json' with {type:'json'};
import world from '../public/library/world-m49.json' with {type:'json'};
import ethno from '../public/library/china-ethno-regions.geo.json' with {type:'json'};
import {buildRelations} from '../public/library/relations.js';
import {overviewGraph} from '../public/library/relation-overview.js';
import {arrange,growEthnicBranch} from '../public/library/relation-layout.js';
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
    const next=draw(),layout=growEthnicBranch(next,model,bounds,key,view);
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

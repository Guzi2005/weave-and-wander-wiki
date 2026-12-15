import {test} from 'node:test';
import assert from 'node:assert/strict';
import {neighborhood,layoutNeighborhood} from '../public/library/relation-neighborhood.js';
import {moveMarks,toggleMark,validMarks} from '../public/library/section-marks.js';

const graphOf=rows=>new Map(Object.entries(rows).map(([href,links])=>[href,{
  href,label:href,edges:links.map(href=>({href,label:'关联'}))
}]));

test('局部图逐层遍历，删除自环、重复边，保留交叉关联',()=>{
  const graph=graphOf({a:['a','b','b','c','e'],b:['c','d','e'],c:['a','d','f'],d:['g','b'],e:[],f:[],g:[]});
  assert.equal(neighborhood(graph,'missing'),null);
  const near=neighborhood(graph,'a');
  assert.deepEqual(near.nodes.map(n=>n.href),['a','b','c','e','d','f']);
  assert.deepEqual(near.nodes.map(n=>n.depth),[0,1,1,1,2,2]);
  const all=neighborhood(graph,'a',{depth:3});
  assert.equal(all.edges.filter(e=>!e.tree).length,3);
  assert.deepEqual(all.nodes.at(-1).path,['a','b','d']);
  layoutNeighborhood(all);
  assert.equal(new Set(all.nodes.map(n=>[n.x,n.y].join(','))).size,all.nodes.length);
  assert.deepEqual([all.root.x,all.root.y],[0,0]);
});

test('局部图直接关联分页后不降级，图鉴与条目同一节点',()=>{
  const home='#/ethnic/ethnic-02',alias='#/atlas/ethnic/ethnic-02';
  const graph=graphOf({[home]:[alias,'a','b','c'],[alias]:[home,'d'],a:['c'],b:[],c:[],d:[]});
  const first=neighborhood(graph,home,{limit:2});
  assert.equal(first.total,4);
  assert.equal(first.pages,2);
  assert.deepEqual(first.nodes.map(n=>n.href),[home,'a','b']);
  assert.deepEqual(neighborhood(graph,home,{limit:2,page:1}).nodes.map(n=>n.href),[home,'c','d']);
});

const mark={kind:'bold',i:1,start:2,end:5};
test('换行和首行缩进移动选区，删掉引文后移除标记，别的字段不受影响',()=>{
  const before='原文甲乙丙。';
  assert.deepEqual(moveMarks([mark],1,before,'　　原文甲乙丙。'),[{...mark,start:4,end:7}]);
  assert.deepEqual(moveMarks([mark],1,before,'原文甲\n乙丙。'),[{...mark,end:6}]);
  assert.deepEqual(moveMarks([mark],1,before,'原文。'),[]);
  assert.deepEqual(moveMarks([mark],0,before,''),[mark]);
  assert.deepEqual(toggleMark([mark],[{i:1,start:3,end:4}],'bold'),[{...mark,end:3},{...mark,start:4}]);
  assert.deepEqual(toggleMark([mark],[{i:1,start:5,end:6}],'bold'),[{...mark,end:6}]);
});

test('选区必须能在指定文本中定位，书目须有原书位置，网页拒绝不安全链接',()=>{
  const changes=[[1,'原文','原文甲乙丙。']];
  const source={id:'ref-2',title:'测试',bookId:'WW-BOOK',locator:'p24'};
  const citation={...mark,kind:'citation',source};
  const ok=m=>validMarks([mark,{...citation,...m}],changes);
  assert.ok(ok({}));
  for(const bad of [{i:3},{start:5},{end:7},{kind:'html'},{source:{...source,locator:'  '}}])assert.ok(!ok(bad));
  const web={id:'ref-2',title:'测试网页',locator:'',url:'https://example.org/info'};
  assert.ok(ok({source:web}));
  for(const url of ['javascript:alert(1)','file:///x','https://user:pass@example.org/','/a'])assert.ok(!ok({source:{...web,url}}));
  assert.ok(!validMarks([citation,{...citation,source:web}],changes));
});

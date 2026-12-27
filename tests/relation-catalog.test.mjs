import test from 'node:test';
import assert from 'node:assert/strict';
import {createAssetItems} from '../public/library/asset-preview.js';
import {buildRelations,relationRecords} from '../public/library/relations.js';
import {illustrateEntries} from '../public/library/relation-art.js';
import {overviewGraph,catalogSearchNodes} from '../public/library/relation-overview.js';
import {patternTree,treeKey} from '../public/library/pattern-tree.js';
import {imageCatalog,galleryImages} from '../public/library/image-library.js';
import {mediaIdentity} from '../public/library/media-identity.js';
import {findPaintCharts} from '../public/library/paint-charts/browser.js';
import {tabSections} from '../public/library/navigation-sections.js';

const book='WW-BIB-DEMO',folder='motif-dir-'+'a'.repeat(36);
const sections=[
  {id:'entry-tags:'+book,changes:JSON.stringify([[0,'tags',JSON.stringify(['book-subject-ethnic-color'])]])},
  {id:'book-cover:'+book,changes:JSON.stringify([[0,'cover',JSON.stringify({path:'/media/new.webp',original:'/media/old.webp'})]])},
  {id:treeKey,changes:JSON.stringify([[0,'folders',JSON.stringify([{id:folder,parent:'',title:'新分类',members:['images-print']}])]])}
];
const bootstrap={data:{records:[
  {id:book,title:'原名',media:[{path:'/media/old.webp',label:'封面'}]},
  {id:'print',title:'印花',category:'纹样',media:[{role:'source',path:'/print.jpg'}]},
  {id:'photos',title:'多图',mediaOrder:['media:/b.jpg'],media:[{role:'source',path:'/a.jpg'},{role:'source',path:'/b.jpg'}]},
  {id:'dup',title:'同图',media:[{role:'source',path:'/a.jpg'}]}
],nodes:[],assets:{},motifs:[]},state:{records:{[book]:{title:'新题名'}}}};
const records=relationRecords(bootstrap,sections);
const resources=[{id:'show',kind:'exhibitions',title:'新展',gallery:['/show.jpg']}];
const data={...bootstrap.data,records,researchResources:resources};
const items=createAssetItems(data);
const graph=buildRelations(bootstrap,resources,undefined,[],undefined,undefined,undefined,illustrateEntries,records);
const extra=[{href:'#/research/techniques/element/1?photo=7',cover:'/seven.jpg',title:'非遗影像',source:'unesco'}];
const images=galleryImages(imageCatalog(data,items).rows,extra,{[mediaIdentity('/b.jpg')]:{title:'新图注'}});
const index=overviewGraph(graph,items,null,{records,sections,images});
const group=id=>index.get('#/relations?group='+id);
const rows=id=>catalogSearchNodes(group(id),graph,index);
test('图书、民族色与条目关系图共用改名和修订封面，不修改原始书目',()=>{
  const node=graph.get('#/asset/'+book);
  assert.equal(node.label,'新题名');
  assert.equal(node.cover,'/media/new.webp');
  assert.equal(bootstrap.data.records[0].media[0].path,'/media/old.webp');
  assert.ok(rows('book').includes(node));
  assert.ok(rows('colors').includes(node));
  assert.equal(group('paint').members.length,findPaintCharts('').length);
});
test('影像与图库按同一规则去重，保留逐图定位、图注、展览及非遗图片',()=>{
  assert.equal(graph.get('#/asset/photos').cover,'/b.jpg');
  assert.equal(bootstrap.data.records[2].media[0].path,'/a.jpg');
  const found=rows('images');
  const byPath=path=>found.filter(n=>n.cover===path);
  assert.equal(byPath('/a.jpg').length,1);
  assert.equal(byPath('/b.jpg')[0].label,'新图注');
  assert.match(byPath('/b.jpg')[0].href,/photos\?media=/);
  assert.match(byPath('/show.jpg')[0].href,/entries\/show\?photo=/);
  assert.equal(byPath('/seven.jpg')[0].href,extra[0].href);
  const all=new Set(found.map(n=>n.href));
  for(const image of images)assert.ok(all.has(image.href),image.href);
  assert.ok(group('images-stamps').members.length);
});
test('纹样同步编辑后的目录和图鉴内置图版，全站搜索可打开独立图版',()=>{
  const patterns=rows('pattern');
  assert.equal(group(folder).members[0].href,'#/asset/print');
  assert.equal(group('pattern').members.some(n=>n.href==='#/asset/print'),false);
  const global=new Set(catalogSearchNodes(index.get('#/relations'),graph,index).map(n=>n.href));
  for(const n of patternTree([]).nodes.values()){
    const href=n.folder?'#/relations?group='+n.id:'#/asset/'+encodeURIComponent(n.id);
    assert.ok(patterns.some(p=>p.href===href),href);
    if(!n.folder)assert.ok(global.has(href),href);
  }
  for(const [key,tabs] of Object.entries(tabSections))
    assert.deepEqual(group('nav-'+key).members.map(n=>n.landing),tabs.map(t=>t.href));
});

test('各国名录随登记表同步，项目及地方分项均可从技艺目录中查找',async()=>{
  const {nations,nationalHref}=await import('../public/library/ich/national.js');
  const {readFile}=await import('node:fs/promises');
  const national=await Promise.all(Object.keys(nations).map(async key=>[key,
    JSON.parse(await readFile(new URL('../public/library/ich/'+key+'.json',import.meta.url),'utf8'))]));
  const heritage={national,entries:[],countries:[],concepts:[]};
  const graph=buildRelations({data:{records:[]}},[],undefined,[],heritage);
  const index=overviewGraph(graph);
  const catalogs=index.get('#/relations?group=catalogs').members;
  for(const [key,rows] of national){
    const group=catalogs.find(g=>g.landing===nationalHref(key));
    assert.equal(group.label,nations[key].title);
    assert.deepEqual(group.members.map(n=>n.href),rows.map(r=>nationalHref(key,r.id)));
  }
});

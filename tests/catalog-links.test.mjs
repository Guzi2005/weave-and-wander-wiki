import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogData,valueChoices} from '../public/library/catalog-options.js';
import {catalogTargets} from '../public/library/catalog-targets.js';
import {catalogEdges,catalogSource,connectCatalog} from '../public/library/catalog-links.js';
import {bookFieldChanges,readBookFields} from '../public/library/book-fields.js';
import {neighborhood} from '../public/library/relation-neighborhood.js';

test('著录候选保留目标、区分同名机构、排除自身并兼容自由文本',()=>{
  const resources=['a','b'].map(id=>({id,title:'博物馆',kind:'institutions'}));
  const records=[{museumObject:{repository:'博物馆',material:'陶土'}}];
  catalogData(records,resources,catalogTargets(records,resources,{provinces:[{name:'北京市',id:'110000'}]}));
  const picks=valueChoices('馆藏','博物馆');
  assert.deepEqual(picks.map(p=>p.href),['#/research/institutions/entries/a','#/research/institutions/entries/b']);
  assert.notEqual(picks[0].detail,picks[1].detail);
  assert.equal(valueChoices('所属机构','博物','#/research/item/a').length,1);
  assert.equal(valueChoices('文化','俄罗斯族')[0].href,'#/ethnic/ethnic-44');
  assert.equal(valueChoices('民族','苗族')[0].href,'#/ethnic/ethnic-06');
  assert.equal(valueChoices('产地','俄罗斯')[0].href,'#/region/world-643');
  assert.equal(valueChoices('地域','北京市')[0].href,'#/region/110000');
  assert.equal(valueChoices('地区','圣彼得堡')[0].href,'#/region/world-643/adm1/ru-spe');
  assert.deepEqual(valueChoices('材质','陶'),[{text:'陶土'}]);
});
const id='#/asset/A|metadata',from='#/asset/A',to='#/research/item/m';
const link={key:'+0',field:'收藏机构',text:'馆',kind:'institutions',href:'#/research/institutions/entries/m'};
const extra={rows:[['收藏机构','馆']],intro:'',order:['+0','0:地区'],removed:['0:年代'],links:[link],title:'藏品'};
const edit=data=>({id,changes:JSON.stringify({changes:bookFieldChanges(data)})});
test('同一修订保存顺序、删除和引用，空白、自指、内容不符或非法链接不生成边',()=>{
  for(const data of [extra,{rows:[],intro:'',removed:['0:年代']},{rows:[],intro:'',order:['0:乙','0:甲']}]){
    assert.deepEqual(readBookFields(bookFieldChanges(data)),data);
  }
  assert.equal(catalogSource('book-text:ABC:catalog'),'#/asset/ABC');
  assert.equal(catalogSource('ABC:catalog'),'#/asset/ABC');
  assert.equal(catalogSource('#/record/images-A|metadata|1'),from);
  assert.equal(catalogSource('#/research/institutions/entries/m|metadata'),to);
  assert.equal(catalogSource('#/region/world-156|lead'),'');
  for(const data of [{...extra,links:[]},{...extra,rows:[]},{...extra,rows:[['来源','馆']]},{...extra,links:[{...link,href:'javascript:alert(1)'}]}]){
    assert.deepEqual(catalogEdges(id,data),[]);
  }
  assert.deepEqual(catalogEdges(to+'|metadata',extra),[]);
});
test('著录自动进入正反图谱，改选不遗留旧边，删除仅撤下本次著录的引用',()=>{
  const graph=()=>new Map([[from,{href:from,label:'甲',kind:'record',edges:[{href:'#/asset/B',label:'独立关联'}]}]]);
  const nodes=graph();
  connectCatalog(nodes,[{id,changes:'{}'},edit(extra),edit(extra)]);
  assert.equal(nodes.get(from).edges.length,2);
  assert.equal(nodes.get(to).edges.length,1);
  assert.ok(neighborhood(nodes,from).nodes.some(n=>n.href===to));
  assert.ok(neighborhood(nodes,to).nodes.some(n=>n.href===from));
  const revised=graph();
  connectCatalog(revised,[edit({...extra,links:[{...link,href:'#/research/institutions/entries/n'}]})]);
  assert.ok(!revised.has(to)&&revised.has('#/research/item/n'));
  const deleted=graph();
  connectCatalog(deleted,[edit({rows:[],intro:'',removed:['0:地区']})]);
  assert.deepEqual(deleted,graph());
});

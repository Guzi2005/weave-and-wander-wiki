import test from 'node:test';
import assert from 'node:assert/strict';
import {limisImages} from '../public/library/limis-images.js';
import {limisEntry,looseDirectory} from '../public/library/limis-image-pages.js';
import {photoLocation} from '../public/library/limis-photo-place.js';
import {regionByHref,regionTrail} from '../public/library/region-bookmarks.js';
import {museumPaths,geoTags} from '../public/library/museum-place-tags.js';
import {bookmarkChains} from '../public/library/bookmark-tags.js';
import {filterDolls} from '../public/library/doll-filters.js';

const labels=path=>path.map(([name])=>name);
const photos=limisImages.filter(row=>!row.slide&&!row.tool);
test('馆照、明信片与织带按原始地点分层，各级能回到地图或含本件的筛选结果',()=>{
  const lists=new Map();
  for(const row of photos){
    const {record,place,href}=row;
    const {role,path}=photoLocation(row);
    const html=limisEntry(row).html;
    if(!path.length){
      assert.ok(!place&&!record.creationLocation&&!record.manufactureLocation&&!row.tags.includes('立陶宛'),href);
      assert.doesNotMatch(html,/data-geo-path/);
      continue;
    }
    assert.ok(path.length>=2&&new Set(labels(path)).size===path.length,href);
    assert.ok(html.includes(geoTags(path,role)),href);
    for(const [label,url] of path){
      if(regionByHref(url))continue;
      const query=new URLSearchParams(url.split('?')[1]);
      assert.equal(query.get('topic'),'limis',url);
      assert.equal(query.get('tag'),label);
      if(!lists.has(label))lists.set(label,looseDirectory(label).html);
      assert.ok(lists.get(label).includes('href="'+href+'"'),href);
    }
  }
  const names=id=>labels(photoLocation(photos.find(r=>r.record.id===id)).path);
  assert.deepEqual(names(50000015471013),['立陶宛','旧 Panevėžio apskr.','旧 Kupiškio vls.','Pyragiai']);
  assert.deepEqual(names(1309732419),['俄罗斯帝国','Uralskas']);
  assert.deepEqual(names(212019457),['立陶宛','考纳斯县','凯代尼艾']);
  assert.deepEqual(names(1318204531),[]);
});

test('织样保留乡镇、馆录原有地名和存疑限定，不以收藏地补空缺',()=>{
  const sample=(acquisitionPlace,regionHref)=>museumPaths({museumObject:{topic:'textile-samples',acquisitionPlace},source:{regionHref}})[0];
  const path=sample('贵州省台江县施洞镇','#/region/522630');
  assert.deepEqual(labels(path),['中国','贵州省','黔东南苗族侗族自治州','台江县','施洞镇']);
  assert.deepEqual(path,regionTrail(regionByHref('#/region/522630101')).map(p=>[p.label,p.href]));
  const village=sample('贵州省台江县施洞一带黄泡苗寨','#/region/522630').at(-1);
  assert.equal(new URLSearchParams(village[1].split('?')[1]).get('locality'),'施洞一带黄泡苗寨');
  assert.deepEqual(labels(sample('苏格兰','#/region/world-826')),['英国','苏格兰']);
  assert.deepEqual(labels(sample('瑞典（馆方存疑）','#/region/world-752')),['瑞典（馆方存疑）']);
  assert.equal(sample(),undefined);
});

test('同级地点不互嵌，历史地名不指向现代国家，著录地点可以反查',()=>{
  const href='#/region/world-440';
  assert.deepEqual(bookmarkChains([href,href+'/adm1/6',href+'/adm1/8']),[]);
  const doll=place=>({place,museumObject:{topic:'dolls',placeRole:'制作地'}});
  const items=['苏联','哈萨克苏维埃社会主义共和国','德国柏林'].map(doll);
  assert.deepEqual(labels(museumPaths(items[2])[0]),['德国','柏林']);
  const path=museumPaths(items[1])[0];
  assert.deepEqual(labels(path),['苏联','哈萨克苏维埃社会主义共和国']);
  for(const [i,[,url]] of path.entries()){
    const query=new URLSearchParams(url.split('?')[1]);
    const result=filterDolls(query,items,[],()=>({id:'souvenir',name:'纪念品'}));
    assert.deepEqual(result.visible,items.slice(i,2));
  }
  assert.deepEqual(museumPaths({museumObject:{},source:{site:'柏林'}}),[]);
});

test('旧图版的来源字段也能提供国家、地区与并列村镇，不将族群链接当作地图',()=>{
  const photo=source=>museumPaths({media:[{}],source}).map(labels);
  assert.deepEqual(photo({regionHref:'#/region/world-440'}),[['北欧','立陶宛']]);
  assert.deepEqual(photo({places:[{href:'#/ethnic/ethnic-07-liangshan-ganluo',regionId:'513435'}]}),
    [['中国','四川省','凉山彝族自治州','甘洛县']]);
  assert.deepEqual(photo({regionHref:'#/region/world-100',places:[
    {label:'扬博尔地区 Yambol',href:'#/asset/WW-4DC-BG-YAMBOL'},
    {label:'扬博尔地区的 Kamenets 村',href:'#/asset/WW-4DC-BG-KAMENETS'},
    {label:'扬博尔地区的 Malomir 村',href:'#/asset/WW-4DC-BG-MALOMIR'}
  ]}),[['保加利亚','扬博尔地区','Kamenets 村'],['Malomir 村']]);
});

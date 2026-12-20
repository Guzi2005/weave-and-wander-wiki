import {validISBN,bookIdentity} from '../public/library/book-archive.js';
import sources from '../public/library/book-isbn-sources.json' with {type:'json'};
import {bookMetadata} from '../public/library/book-metadata.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {primaryCode,codeIndex,routeCode} from '../public/library/archive-identity.js';
import {archiveRoute} from '../public/library/authority.js';
import {badgeHTML,codeColor} from '../public/library/archive-badge.js';
import assignments from '../public/library/archive-assignments.json' with {type:'json'};

test('档案主号固定且不占用旧号，同 ISBN 分卷可区别',()=>{
  const keys=Object.keys(assignments).map(primaryCode);
  assert.equal(new Set(keys).size,keys.length);
  for(const code of keys){
    assert.match(code,/^WW-[A-Z0-9]+(-[A-Z0-9]+)*$/);
    assert.equal(primaryCode(code),code);
    assert.ok(!Object.hasOwn(assignments,code));
  }
  assert.equal(primaryCode('WW-BIB-ZGFSYJ-2011'),'WW-BIB-ZGGDFSYJ-ISBN13-9787100086233');
  assert.notEqual(primaryCode('WW-BIB-FSZH-2011-1'),primaryCode('WW-BIB-FSZH-2011-2'));
});
test('来源键、旧号和新号保留同一个图版及查询参数',()=>{
  const href='#/asset/images-WW-KAMON-CREST-BRACKEN?no=4545&slot=14';
  const [item]=codeIndex([{href,code:'WW-PAT-JP-KAMON-BRACKEN-4545',search:''}]);
  for(const code of [item.code,...item.aliases])assert.equal(archiveRoute('#/id/'+code+'?review=1',[item]),href+'&review=1');
  assert.equal(primaryCode(routeCode('#/region/world-036')),'WW-GEO-M49-036');
  assert.equal(routeCode('#/region/513437'),'WW-GEO-GBT2260-513437');
  assert.equal(routeCode('#/research/techniques/element/02088'),'WW-ICH-UNESCO-ELEMENT-02088');
});
test('色差稳定，标准优先，拒绝非法标记',()=>{
  const code='WW-ETH-GBT3304-02-MG';
  assert.equal(codeColor(code),codeColor(code,'GBT3304'));
  assert.notEqual(codeColor(code),codeColor('WW-ETH-GBT3304-01-HA'));
  assert.match(badgeHTML(code),/archive-hue-167 archive-tone-\d/);
  assert.doesNotMatch(badgeHTML(code),/style=/);
  assert.equal(badgeHTML('<script>'),'');
});

test('书名键与书号成对核验，兼容原书目号、旧主号和待核书目',()=>{
  assert.ok(validISBN('0-8044-2957-X'));
  assert.ok(!validISBN('3572111139'));
  assert.ok(!validISBN('9787100086234'));
  const ids=[...Object.keys(assignments),...Object.keys(sources),'WW-BIB-MTC','WW-GEO-TW-123','WW-R-DEMO'];
  const items=codeIndex(ids.map(code=>({code,href:'#/asset/'+code,search:''})));
  assert.equal(new Set(items.map(x=>x.code)).size,ids.length);
  for(const [i,item] of items.entries()){
    assert.doesNotMatch(item.code,/-LOCAL-/);
    assert.equal(primaryCode(item.code),item.code);
    if(item.code.includes('-ISBN'))assert.ok(validISBN(bookIdentity(item.code).isbn));
    for(const code of [item.code,...item.aliases,assignments[ids[i]]].filter(Boolean)){
      assert.equal(primaryCode(code),item.code);
      assert.equal(archiveRoute('#/id/'+code,items),item.href);
    }
  }
  assert.equal(primaryCode('WW-BIB-LOCAL-MTC'),'WW-BIB-MTC');
  assert.equal(primaryCode('WW-BIB-LOCAL-HXYC'),'WW-BIB-HXYC-ISBN13-9787121443657');
  const mismatch='#/id/WW-BIB-HXYC-ISBN13-9787100086233';
  assert.equal(archiveRoute(mismatch,items),mismatch);
});

test('补录的书号在著录与档案中一致，保留书目来源',()=>{
  for(const [id,{isbn,url}] of Object.entries(sources)){
    assert.equal(new URL(url).protocol,'https:');
    assert.equal(bookMetadata({id}).main.find(([label])=>label==='ISBN')[1],isbn);
    assert.equal(bookIdentity(id).isbn,isbn);
  }
  assert.equal(primaryCode('WW-BIB-HQS-2021').split('-')[2],'ZGJDWYTJ');
});

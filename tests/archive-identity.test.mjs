import test from 'node:test';
import assert from 'node:assert/strict';
import {primaryCode,codeIndex,routeCode} from '../public/library/archive-identity.js';
import {archiveRoute} from '../public/library/authority.js';
import {badgeHTML,codeColor} from '../public/library/archive-badge.js';
import assignments from '../public/library/archive-assignments.json' with {type:'json'};

test('档案主号固定且不占用旧号，同 ISBN 分卷可区别',()=>{
  const keys=Object.values(assignments);
  assert.equal(new Set(keys).size,keys.length);
  for(const code of keys){
    assert.match(code,/^WW-[A-Z0-9]+(-[A-Z0-9]+)*$/);
    assert.equal(primaryCode(code),code);
    assert.ok(!Object.hasOwn(assignments,code));
  }
  assert.equal(primaryCode('WW-BIB-ZGFSYJ-2011'),'WW-BIB-ISBN13-9787100086233');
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

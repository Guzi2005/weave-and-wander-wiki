import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizePreferences,validateProfile,withProfile} from '../cloud/accounts.mjs';
import {suggestPaths} from '../public/library/profile-identity.js';
import directory from '../public/library/profile-directory.json' with {type:'json'};

test('常住地与籍贯共用分级地名，联想包含上级区划和民族志区域',()=>{
  assert.deepEqual(suggestPaths(directory.places,'四川 美姑')[0],['中国','四川省','凉山彝族自治州','美姑县']);
  assert.deepEqual(suggestPaths(directory.places,'京都市')[0],['日本','京都府','京都市']);
  assert.ok(suggestPaths(directory.culture.爱沙尼亚,'simuna')[0].length===2);
  assert.ok(suggestPaths(directory.culture.中国,'川西').length);
  assert.ok(directory.places.every(path=>path.every(name=>typeof name==='string'&&name.length>0)));
});

test('籍贯、常住地附加区域、阅读书签和推荐随账户保存且局部编辑互不覆盖',()=>{
  const fields={origin:'中国 / 四川省',originRegion:'川西',residenceRegion:'岭南',ethnicity:'彝族',occupation:'教师'};
  const favorites=['在读','想读','已读'].map((reading,i)=>({href:'#/asset/WW-BIB-'+i,title:'书'+i,kind:'书目',reading,recommended:true}));
  const patch={...fields,favorites};
  assert.equal(validateProfile(patch),'');
  const saved=JSON.parse(normalizePreferences(patch)[3]);
  const extras=normalizePreferences({occupation:'',interests:['服饰']},saved)[3];
  const user=withProfile({id:'test'},{city:'广州'},{extras});
  assert.equal(user.occupation,'');
  assert.equal(user.originRegion,'川西');
  assert.equal(user.residenceRegion,'岭南');
  assert.deepEqual(user.favorites,favorites);
  for(const invalid of [{ethnicity:[]},{origin:'a'.repeat(81)},{favorites:[{...favorites[0],reading:'unknown'}]},{favorites:[{...favorites[0],recommended:'true'}]}])assert.ok(validateProfile(invalid));
});
import {isBookFavorite,reorderBooks} from '../public/library/profile-books.js';
test('旧书目入架，书架首尾排序不改变其他收藏槽位',()=>{
  const book={href:'#/asset/WW-BIB-ZOT-9Z86FQAV',kind:'资产',reading:'想读'};
  const site={href:'#/research/websites/entries/a',kind:'站点'};
  const second={href:'#/asset/WW-BOOK',kind:'书目',recommended:true};
  assert.ok(isBookFavorite(book));
  assert.deepEqual(reorderBooks([book,site,second],0,1),[second,site,book]);
});

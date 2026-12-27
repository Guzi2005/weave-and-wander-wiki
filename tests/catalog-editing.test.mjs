import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogData,fieldOptions,hasField,managed,valueOptions} from '../public/library/catalog-options.js';
import {moveMarks,toggleMark,validMarks} from '../public/library/section-marks.js';
import {bookFieldChanges,readBookFields} from '../public/library/book-fields.js';

test('著录候选按对象分组，过滤同义重复项与系统标识',()=>{
  assert.ok(fieldOptions('book','作者').includes('著者'));
  assert.ok(fieldOptions('paper','doi').includes('DOI'));
  assert.ok(fieldOptions('object','工艺').includes('技法'));
  assert.ok(fieldOptions('node','佩戴').includes('佩戴方式'));
  assert.ok(fieldOptions('research','机构').includes('所属机构'));
  assert.deepEqual(fieldOptions('object','ISBN'),[]);
  assert.ok(!fieldOptions('book','',['作者']).includes('著者'));
  assert.ok(!fieldOptions('paper','',['关键词']).includes('主题词'));
  assert.ok(hasField(['ISBN'],'ＩＳＢＮ'));
  assert.ok(managed(' 档案编号 '));
  assert.ok(managed('ＩＤ'));
  assert.deepEqual(valueOptions('constructor',''),[]);
  assert.ok(!managed('入藏编号'));
});

test('联想只匹配相应字段，重载数据后去掉旧候选',()=>{
  catalogData([{museumObject:{material:'丝绒、金线',repository:'俄罗斯博物馆'},source:{publisher:'人民出版社'}}],
    [{kind:'institutions',title:'俄罗斯博物馆'},{kind:'websites',title:'俄罗斯数字馆藏'}]);
  assert.deepEqual(valueOptions('馆藏','俄罗'),['俄罗斯博物馆']);
  assert.deepEqual(valueOptions('出版者','人民'),['人民出版社']);
  assert.deepEqual(valueOptions('材质','丝绒'),['丝绒、金线']);
  assert.deepEqual(valueOptions('年代','丝绒'),[]);
  catalogData([],[]);
  assert.deepEqual(valueOptions('收藏机构','俄罗斯'),[]);
});

test('补充著录与旧校改、选区标记互不覆盖',()=>{
  const extra={rows:[['制作者','工坊'],['题记','第一行\n第二行']],intro:''};
  const changes=[[0,'原文','甲乙丙丁'],...bookFieldChanges(extra)];
  const range={i:0,start:1,end:3};
  const marks=toggleMark([],[range],'highlight');
  assert.ok(validMarks(marks,changes));
  assert.ok(!validMarks([{...marks[0],kind:'style'}],changes));
  assert.ok(!validMarks([{...marks[0],end:6}],changes));
  assert.deepEqual(moveMarks(marks,0,'甲乙丙丁','新甲乙丙丁'),[{...range,kind:'highlight',start:2,end:4}]);
  assert.deepEqual(toggleMark(marks,[range],'highlight'),[]);
  assert.deepEqual(readBookFields(changes),extra);
});

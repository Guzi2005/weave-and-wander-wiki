import test from 'node:test';
import assert from 'node:assert/strict';
import {contentsList,contentsLocator,paginationDetails} from '../public/library/book-contents.js';

test('目录呈现三级标题，页码保留罗马数字及原书范围',()=>{
  const html=contentsList([{title:'篇',level:1,locator:'原书 vii'},{title:'章',level:2,locator:'原书 007–010'},{title:'节',level:3},{title:'附录',level:1}]);
  assert.equal((html.match(/<ol/g)||[]).length,3);
  assert.match(html,/pvii/);assert.match(html,/p7–p10/);
  assert.match(html,/节<\/span><\/div><\/li><\/ol><\/li><\/ol><\/li><li>/);
});

test('PDF 页序仅在已核对的区间转换，印刷页码优先',()=>{
  const segments=[{pdfStart:7,pdfEnd:155,printStart:1}];
  assert.equal(contentsLocator({locator:'PDF 15'},segments),'p9');
  assert.equal(contentsLocator({locator:'PDF 6'},segments),'PDF 6');
  assert.equal(contentsLocator({locator:'原书 15'},segments),'p15');
  assert.match(paginationDetails({pagination:{segments}}),/<details class="ap-pagination">/);
});

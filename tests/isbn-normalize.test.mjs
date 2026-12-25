import assert from 'node:assert/strict';
import test from 'node:test';
import {isbnKeys} from '../public/library/isbn-normalize.js';

const KEY_A = '9787532779888';
const KEY_B = '9780306406157';
const KEY_C = '9791090636071';
const KEY_X = '9780804429573';

test('默认和无效输入返回空数组', () => {
  assert.deepEqual(isbnKeys(), []);
  assert.deepEqual(isbnKeys([]), []);
  assert.deepEqual(isbnKeys(''), []);
  assert.deepEqual(isbnKeys('没有书号，12345'), []);
});

test('校验 ISBN-13 校验位并只接受 978/979 前缀', () => {
  assert.deepEqual(isbnKeys('978-7-5327-7988-8'), [KEY_A]);
  assert.deepEqual(isbnKeys('979-10-90636-07-1'), [KEY_C]);
  assert.deepEqual(isbnKeys('978-7-5327-7988-9'), []);
  assert.deepEqual(isbnKeys('979-10-90636-07-2'), []);
  assert.deepEqual(isbnKeys('9777532779889'), []);
});

test('合法 ISBN-10 转为等价 978 开头 ISBN-13，并支持末尾 x', () => {
  assert.deepEqual(isbnKeys('7-5327-7988-2'), [KEY_A]);
  assert.deepEqual(isbnKeys('0-8044-2957-X'), [KEY_X]);
  assert.deepEqual(isbnKeys('0-8044-2957-x'), [KEY_X]);
  assert.deepEqual(isbnKeys('7-5327-7988-2 0-8044-2957-x 0-8044-2957-X'), [KEY_A, KEY_X]);
  assert.deepEqual(isbnKeys('7532779883 0804429571'), []);
});

test('兼容分隔符、ISBN 前缀、全角 NFKC、连接号和书号内空格', () => {
  const text = [
    'ＩＳＢＮ－１３：９７８—７—５３２７—７９８８—８',
    'ISBN-10: 7 5327 7988 2',
    '979 10 90636 07 1',
    'ISBN 978-0-306-40615-7',
    '0306406152',
  ].join('；/, ');
  assert.deepEqual(isbnKeys(text), [KEY_A, KEY_C, KEY_B]);
});

test('空格分隔的多本书号可连续解析', () => {
  assert.deepEqual(
    isbnKeys('978 0 306 40615 7 7 5327 7988 2 979 10 90636 07 1'),
    [KEY_B, KEY_A, KEY_C],
  );
});

test('数组输入保持首次出现顺序并按规范化结果去重', () => {
  assert.deepEqual(
    isbnKeys([
      '9791090636071 978-7-5327-7988-8',
      '7-5327-7988-2; 0306406152',
      '9780306406157',
    ]),
    [KEY_C, KEY_A, KEY_B],
  );
});

test('丢弃坏号且不在长数字串或残缺号码里误命中', () => {
  assert.deepEqual(
    isbnKeys('9787532779888123 19787532779888 9787532779888-1 12345678901234567890'),
    [],
  );
  assert.deepEqual(isbnKeys('编号1239787532779888'), []);
  assert.deepEqual(
    isbnKeys('9787532779888 9787532779889 7532779882 7532779883'),
    [KEY_A],
  );
  assert.deepEqual(isbnKeys('（ISBN 978-7-5327-7988-8）'), [KEY_A]);
});

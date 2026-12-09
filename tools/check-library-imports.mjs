import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {findBrokenRefs} from '../lib/versioned-mirror.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const problems = await findBrokenRefs(path.join(root, 'public', 'library'), {
  root: path.join(root, 'public'),
  label: 'public/library',
});

if (problems.length) {
  console.error('模块引用检查失败：\n' + problems.join('\n'));
  process.exit(1);
}
console.log('模块引用检查通过：public/library 下的模块引用都能解析到实际文件。');

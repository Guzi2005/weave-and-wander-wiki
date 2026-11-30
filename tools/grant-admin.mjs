import { accounts } from '../lib/accounts.mjs';
import { fileURLToPath } from 'node:url';
const store = accounts(fileURLToPath(new URL('../data/accounts.sqlite', import.meta.url)));
try {
  if (!store.promote(process.argv[2] || '')) throw new Error('账户编号不存在');
  console.log('管理员权限已授予');
} finally { store.close(); }

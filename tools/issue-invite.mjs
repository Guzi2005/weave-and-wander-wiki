import { accounts } from '../lib/accounts.mjs';
import { fileURLToPath } from 'node:url';
const store = accounts(fileURLToPath(new URL('../data/accounts.sqlite', import.meta.url)));
try {
  console.log(store.issueInvite().code);
} finally { store.close(); }

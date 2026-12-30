import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {addNotes,blank,readBackup,mergeBackup} from '../public/experience/receipt/book.js';
import {checklist,setTask,copyText} from '../public/experience/receipt/tasks.js';
import {receive,readInbox,format} from '../public/experience/receipt/mail.js';
import {collect} from '../tools/receipt-inbox.mjs';

test('同名待办独立勾选，按完成次序沉底，取消后恢复原序',()=>{
  const book=blank();
  const [n]=addNotes(book,[{text:'# 清单\r\n- [ ] 甲\n乙\n\n甲\n- [x] 丙',tag:'待办',todo:true}]);
  assert.deepEqual(checklist(n.text).items,['甲','乙','甲','丙']);
  setTask(n,1,true);
  setTask(n,0,true);
  assert.equal(copyText(n),'# 清单\n- [ ] 甲\n- [x] 丙\n- [x] 乙\n- [x] 甲');
  setTask(n,1,false);
  assert.equal(copyText(n),'# 清单\n- [ ] 乙\n- [ ] 甲\n- [x] 丙\n- [x] 甲');
  const restored=readBackup(JSON.stringify(book));
  assert.deepEqual(restored,book);
  setTask(n,1,true);
  setTask(n,2,true);
  assert.ok(n.done);
  delete n.checked;
  assert.deepEqual(readBackup(JSON.stringify(book)).notes[0].checked,[0,1,2,3]);
  for(const invalid of [[1,1],[4],[-1],'bad',['1']]){
    n.checked=invalid;
    assert.throws(()=>readBackup(JSON.stringify(book)));
  }
});

test('本地收件箱只接收新事项，重复读取保留手动勾选、删除和备份',async t=>{
  const root=await mkdtemp(join(tmpdir(),'ww-inbox-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const file=join(root,'小票收件箱.json');
  const send=(value)=>collect(root,'add',JSON.stringify(value));
  const load=async()=>readInbox(await readFile(file,'utf8'));
  const todo=join(root,'TODO.md');
  const old='## 模块\n### 专题\n- [ ] 以前的待办\n';
  await writeFile(todo,old);
  await collect(root,'init');
  await writeFile(todo,old+'- [ ] 甲\n- [ ] 乙');
  await Promise.all([send([{text:'教程\nhttps://example.org'}]),collect(root,'sync')]);
  assert.equal((await send([{text:'教程\nhttps://example.org'}])).added,0);
  const book=blank();
  book.tags[1].color='#abcd00';
  assert.equal(receive(book,await load()).added,2);
  assert.ok(!JSON.stringify(book).includes('以前的待办'));
  const n=book.notes.find(n=>n.todo);
  assert.equal(n.color,'#abcd00');
  assert.equal(n.text,'# 专题\n甲\n乙');
  setTask(n,1,true);
  book.notes=[n];
  await writeFile(todo,old+'- [x] 甲\n- [ ] 乙');
  assert.equal((await collect(root,'sync')).changed,1);
  assert.deepEqual(receive(book,await load()),{added:0,changed:1});
  assert.deepEqual(n.checked,[1,0]);
  const restored=blank();
  mergeBackup(restored,readBackup(JSON.stringify(book)));
  assert.deepEqual(receive(restored,await load()),{added:0,changed:0});
  assert.equal(restored.notes.length,1);
  assert.ok(restored.notes[0].done);
  await writeFile(todo,old+'- [ ] 甲\n- [ ] 乙');
  await collect(root,'sync');
  receive(restored,await load());
  assert.deepEqual(restored.notes[0].checked,[1]);
  await writeFile(file,'not-json');
  await assert.rejects(collect(root,'sync'));
  assert.equal(await readFile(file,'utf8'),'not-json');
});

test('拒绝其他文件、重复标识及非法勾选，收件箱不能导入颜色或模型配置',()=>{
  const row={text:'读书',todo:true,id:crypto.randomUUID(),created:Date.now(),color:'#000000',key:'private'};
  const read=entries=>readInbox(JSON.stringify({format,entries}));
  assert.throws(()=>readInbox(JSON.stringify([row])));
  assert.throws(()=>read([row,row]));
  assert.throws(()=>read([{...row,checked:[1]}]));
  const book=blank();
  receive(book,read([row]));
  assert.ok(!JSON.stringify(book).includes('private'));
  assert.equal(book.notes[0].color,book.tags[1].color);
});

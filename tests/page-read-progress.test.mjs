import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readPageJSON} from '../public/library/read-page-json.js';

test('持续收到数据的慢响应可以超过单次空闲超时', async () => {
  let requests=0;
  const server=http.createServer((req,res)=>{
    requests++;
    res.writeHead(200,{'Content-Type':'application/json'});
    res.write('[');
    let count=0;
    const timer=setInterval(()=>{
      if (++count===10) {clearInterval(timer); res.end('1]');}
      else res.write(' ');
    },40);
    res.on('close',()=>clearInterval(timer));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    assert.deepEqual(await readPageJSON('http://127.0.0.1:'+server.address().port,{},250),[1]);
    assert.equal(requests,1);
  } finally { await new Promise(resolve=>server.close(resolve)); }
});

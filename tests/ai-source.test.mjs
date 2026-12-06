import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { readWebSource } from '../lib/ai-source.mjs';

const publicIp = {address:'93.184.215.14',family:4};
const resolve = async () => [publicIp];
function response(body,headers={'content-type':'text/html'},statusCode=200) {
  return Object.assign(Readable.from([Buffer.from(body)]),{headers,statusCode});
}

test('extracts readable cited text and pins approved DNS answers', async () => {
  let lookups = 0;
  const text = await readWebSource('https://museum.example/page',{
    resolve: async()=>{lookups++;return [publicIp];},
    request: async(url,options)=>{
      assert.equal(url.hostname,'museum.example');
      options.lookup(url.hostname,{all:false},(err,ip,family)=>{
        assert.equal(err,null);assert.equal(ip,publicIp.address);assert.equal(family,4);
      });
      return response('<head><title>omit</title></head><p>服饰&amp;纹样</p><script>omit</script><p>刺&#x7EE3;</p>');
    },
  });
  assert.equal(text,'服饰&纹样\n刺绣');
  assert.equal(lookups,1);
});

test('local destinations, mixed DNS answers and nonstandard URLs are rejected before connection', async()=>{
  let calls=0;
  const request=async()=>{calls++;throw new Error();};
  for (const url of ['http://127.0.0.1','http://[::1]','http://[::ffff:c0a8:101]','https://169.254.169.254','ftp://museum.example','https://user@museum.example','https://museum.example:8080'])
    await assert.rejects(readWebSource(url,{resolve,request}),/公网|公开/);
  await assert.rejects(readWebSource('https://museum.example',{resolve:async()=>[publicIp,{address:'10.1.2.3',family:4}],request}),/公网/);
  assert.equal(calls,0);
});

test('checks redirect destinations independently',async()=>{
  let calls=0;
  await assert.rejects(readWebSource('https://museum.example',{resolve,request:async()=>{
    calls++;return response('',{location:'http://192.168.1.1'},302);
  }}),/公网/);
  assert.equal(calls,1);
});

test('limits bytes, content type and total time',async()=>{
  for(const [result,message] of [
    [response('x'.repeat(1024*1024+1)),/超过/],
    [response('pdf',{'content-type':'application/pdf'}),/仅支持/],
  ]) await assert.rejects(readWebSource('https://museum.example',{resolve,request:async()=>result}),message);
  await assert.rejects(readWebSource('https://museum.example',{resolve:()=>new Promise(()=>{}),timeoutMs:10}),/超时/);
});

test('image collection keeps DNS pinning and rejects private redirects and non-image MIME', async () => {
  const bytes = Buffer.from('fixture image bytes');
  const result = await readWebSource('https://museum.example/image.png', {binaryImage:true, resolve, request:async(_url, options)=>{
    options.lookup('museum.example', {all:false}, (_error, address)=>assert.equal(address, publicIp.address));
    return response(bytes, {'content-type':'image/png'});
  }});
  assert.deepEqual(result.bytes, bytes);
  assert.equal(result.mime, 'image/png');
  await assert.rejects(readWebSource('https://museum.example/image', {binaryImage:true, resolve, request:async()=>response('<svg/>', {'content-type':'image/svg+xml'})}), /图片网址/);
  await assert.rejects(readWebSource('https://museum.example/image', {binaryImage:true, resolve, request:async()=>response('', {location:'http://127.0.0.1/private'}, 302)}), /公网/);
});

test('remote image downloads enforce the 8 MiB byte limit', async () => {
  await assert.rejects(readWebSource('https://museum.example/large', {binaryImage:true, resolve, request:async()=>response(Buffer.alloc(8*1024*1024+1), {'content-type':'image/png'})}), /8 MiB/);
});

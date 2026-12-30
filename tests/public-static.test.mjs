import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {workerRoutes,publishStatic,digest} from '../lib/public-static.mjs';
import {mediaIdentity,sameIllustration} from '../public/library/media-identity.js';
import {mediaAnnotationsMap,parseMediaAnnotationInput} from '../cloud/accounts.mjs';
import {recordImages} from '../public/library/image-library.js';

test('材质实验室的版本随珠库脚本和样式变化，不受其他页面发布影响',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'ww-lab-version-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const beads=join(dir,'experience','beads');
  await mkdir(beads,{recursive:true});
  async function build(){
    await writeFile(join(dir,'index.html'),'<head></head>');
    await publishStatic(dir,{},'library-test');
    const {version}=JSON.parse(await readFile(join(dir,'bead-version.json'),'utf8'));
    assert.match(version,/^[a-f0-9]{24}$/);
    assert.ok((await readFile(join(dir,'index.html'),'utf8')).includes('name="ww-bead-version" content="'+version+'"'));
    return version;
  }
  await writeFile(join(beads,'lab.js'),'one');
  const old=await build();
  await writeFile(join(dir,'unrelated.js'),'two');
  assert.equal(await build(),old);
  await writeFile(join(beads,'lab.css'),'styles');
  const styled=await build();
  assert.notEqual(styled,old);
  await writeFile(join(beads,'lab.js'),'three');
  assert.notEqual(await build(),styled);
});

test('主文档、动态请求和分片原址路由到 Worker，普通资源仍走静态站',()=>{
  const {include}=workerRoutes({'/assets/models/test.glb':{}},'library-wiki-test');
  const routed=url=>include.some(r=>r.endsWith('*')?url.startsWith(r.slice(0,-1)):url===r);
  // Only the standalone document needs a specific connect-src for the user's AI provider.
  assert.ok(routed('/experience/receipt/'));
  assert.ok(routed('/experience/receipt/index.html'));
  assert.ok(!routed('/experience/receipt/press.js'));
  for(const url of ['/','/index.html','/api/relations','/api/admin/media-annotations','/media/ww-research-abc.jpg','/entry/WW-X',
    '/research-entry/a','/assets/models/test.glb','/experience/papercut/','/library/subject-worker.js'])assert.ok(routed(url),url);
  for(const url of ['/assets/models/test.glb.part0','/assets/ich-photos/a.webp','/library/boot.js',
    '/experience/papercut/a.css','/vendor/three.js','/static-hashes.json','/media/a.jpg'])assert.ok(!routed(url),url);
});

test('只更新发生变化的资源哈希，不改写外部链接',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'ww-hash-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  async function build(content){
    await writeFile(join(dir,'a.js'),content);
    await writeFile(join(dir,'b.webp'),'image');
    await writeFile(join(dir,'index.html'),'<head><script src="/a.js?v=old"></script></head><img src="https://other.invalid/b.webp">');
    return publishStatic(dir,{},'library-test');
  }
  const first=await build('one'),second=await build('two');
  assert.equal(first['/b.webp'],second['/b.webp']);
  assert.notEqual(first['/a.js'],second['/a.js']);
  const html=await readFile(join(dir,'index.html'),'utf8');
  assert.ok(html.includes('/a.js?v='+digest('two').slice(0,24)));
  assert.ok(html.includes('https://other.invalid/b.webp"'));
});

test('旧版文件名、内容版文件名和查询版本共用标注，其他来源不混用',()=>{
  const path='/assets/node-styles/hat.png',hash=digest('same');
  const old=path.replace('.png','-wiki-0f6c133b-12345678.png');
  const fresh=path.replace('.png','-ww-'+hash.slice(0,24)+'.png');
  const query=path+'?v='+hash.slice(0,24);
  for(const url of [old,fresh,query])assert.equal(parseMediaAnnotationInput({path:url}).path,path);
  for(const url of [query+'&crop=1','https://example.com'+query,'/media/ww-research-'+hash+'.jpg'])assert.equal(mediaIdentity(url),url);
  const annotations=mediaAnnotationsMap([{path:old,title:'新',updatedAt:3},{path,title:'旧',updatedAt:1}]);
  const [item]=recordImages([{id:'a',media:[{path:fresh,role:'image'},{path:query,role:'image'}]}],annotations);
  assert.equal(item.title,'新');
  assert.equal(item.cover,fresh);
  assert.ok(sameIllustration({path,sha256:hash},{path:'/media/copy.png',sha256:hash}));
  assert.ok(!sameIllustration({path},{path:'/media/copy.png'}));
  assert.ok(!annotations['/media/copy.png']);
});

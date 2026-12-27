import {checkIdentity} from '../tools/china-ich-photos.mjs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {patternBrowser} from '../public/library/pattern-tree.js';
import photos from '../public/library/ich/project-images.json' with {type:'json'};
import catalog from '../public/library/ich/china-catalog.json' with {type:'json'};

test('土布类别与散列纹样分流，余姚织法共用表格和文段注记',()=>{
  const browser=patternBrowser({},n=>'<a href="'+n.id+'">'+n.title+'</a>');
  const id='WW-PAT-CN-JIANGNAN',html=browser.render(id,[]);
  const nav=html.match(/<nav class="ap-pattern-directories"[\s\S]*?<\/nav>/)[0];
  assert.match(nav,/余姚土布/);
  assert.match(nav,/崇明土布/);
  assert.doesNotMatch(html.slice(html.indexOf('lr-masonry')),/余姚土布|崇明土布/);
  const detail=browser.render(id+'-YUYAO',[]);
  assert.match(detail,/class="ich-reference" href="#\/research\/techniques\/china\/14478"/);
  assert.equal(detail.match(/scope="row"/g).length,3);
  assert.doesNotMatch(detail,/<h3|<a href="https:|directory\/show\/119/);
  assert.match(detail,/data-section-cite/);
});
test('地方图录逐项关联国家级子项，禁止复用占位图',async()=>{
  const seen=new Set();
  for(const row of catalog.entries.filter(e=>e.title.includes('土布')))assert.ok(photos[row.id],row.title);
  assert.ok(photos['13980'].gallery.length>0);
  for(const [id,cover] of Object.entries(photos))for(const photo of [cover,...(cover.gallery||[])] ){
    assert.ok(catalog.entries.some(e=>e.id===id));
    assert.ok(photo.site&&photo.title&&photo.caption&&new URL(photo.url)&&new URL(photo.image));
    const bytes=await readFile(new URL('../public'+photo.src,import.meta.url));
    assert.ok(bytes.length>2000,id);
    if(photo.sha256){
      checkIdentity(catalog.entries.find(r=>r.id===id),{...photo,id});
      assert.equal(createHash('sha256').update(bytes).digest('hex'),photo.sha256,id);
    }
    const signature=bytes.toString('base64');
    assert.ok(!seen.has(signature),id);
    seen.add(signature);
  }
});
test('同名同编号的南京云锦不能互换申报单位或子项编号',()=>{
  const pair=catalog.entries.filter(r=>r.title==='南京云锦木机妆花手工织造技艺');
  const a=pair.find(r=>r.area==='江苏省南京市');
  const b=pair.find(r=>r.area==='江苏汉唐织锦科技有限公司');
  assert.equal(a.projectCode,b.projectCode);
  const meta={id:a.id,projectTitle:a.title,area:a.area,projectCode:a.projectCode};
  checkIdentity(a,meta);
  for(const wrong of [{area:b.area},{id:b.id},{projectCode:'未知'},{projectTitle:'云锦'}]){
    assert.throws(()=>checkIdentity(a,{...meta,...wrong}),/不匹配/);
  }
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collageLayouts,collageTarget,collageLimit} from '../public/library/collage-layout.js';
import {collagePayload,websiteCollageKey} from '../public/library/website-collage.js';
import {validSection} from '../cloud/accounts.mjs';

test('站点拼图按容器和素材比例选版，横长标志给首页截图留出空间',()=>{
  const images=[{aspect:6.14,logo:true},{aspect:1.5}];
  const wide=collageLayouts(images,collageTarget(1100,770,2));
  const narrow=collageLayouts(images,collageTarget(375,770,2));
  assert.equal(wide[0].cells[1][1],0);
  assert.ok(wide[0].cells[1][2]>.5);
  assert.equal(narrow[0].cells[1][0],0);
  assert.ok(narrow[0].cells[1][3]>.5);
  assert.notDeepEqual(wide[1].cells,wide[0].cells);
  assert.notDeepEqual(collageLayouts([{aspect:1},{aspect:1}],1.2)[0].cells,narrow[0].cells);
});

test('从单图到九张混排，各候选版式完整覆盖画布，格子不重叠、不越界',()=>{
  const images=[6,.65,1.8,1,3.1,.8,NaN,0,1.6].map(aspect=>({aspect}));
  assert.deepEqual(collageLayouts([],2),[]);
  assert.equal(collageLimit,9);
  for(let n=1;n<=collageLimit;n++){
    for(const target of [1,2.65,4]){
      const versions=collageLayouts(images.slice(0,n),target);
      assert.ok(versions.length>=(n>1?2:1));
      for(const {cells,ratio} of versions){
        assert.equal(cells.length,n);
        assert.ok(ratio>0&&Number.isFinite(ratio));
        let area=0;
        for(const [i,[x,y,w,h]] of cells.entries()){
          assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1.000001&&y+h<=1.000001);
          area+=w*h;
          for(const [a,b,c,d] of cells.slice(0,i)){
            assert.ok(x+w<=a+1e-8||a+c<=x+1e-8||y+h<=b+1e-8||b+d<=y+1e-8);
          }
        }
        assert.ok(Math.abs(1-area)<1e-8);
      }
    }
  }
});

test('大拼图在保存时按需转存，保留次序、背景、缩放和版本，不重复上传',async()=>{
  const images=Array.from({length:6},(_,i)=>({
    alt:'图'+i,src:'data:image/webp;base64,'+'A'.repeat(70000),aspect:1+i/10,
    view:{x:0,y:.1,scale:1.2},background:'#123456'
  }));
  const draft={layout:'auto',variant:1,images};
  let calls=0;
  const api=async(url,{body})=>{
    const data=JSON.parse(body);
    assert.equal(url,'/api/media');
    assert.equal(data.mime,'image/webp');
    assert.equal(data.data_base64.length,70000);
    return {path:'/media/ww-research-'+(++calls)+'.webp'};
  };
  const body=await collagePayload('nmp-collections',8,draft,api);
  assert.ok(Buffer.byteLength(body)<=262144);
  assert.equal(calls,3);
  const parsed=JSON.parse(body);
  assert.ok(validSection(parsed));
  assert.equal(parsed.id,websiteCollageKey('nmp-collections'));
  assert.equal(parsed.revision,8);
  const value=JSON.parse(parsed.changes[0][2]);
  assert.equal(value.variant,1);
  assert.deepEqual(value.images.map(i=>i.alt),['图0','图1','图2','图3','图4','图5']);
  assert.equal(value.images[2].background,'#123456');
  assert.equal(value.images[2].view.scale,1.2);
  assert.equal(await collagePayload('nmp-collections',8,draft,api),body);
  assert.equal(calls,3);
});

import {collageSlots,assignSlot} from '../public/library/collage-controls.js';

test('站点拼图按登记用途补全旧图，换位和重新分配不丢取景',()=>{
  const entry={logo:'/brand.png',siteImages:[{homepage:true,src:'/home.png'}]};
  const images=collageSlots(entry,[{src:'/art.png'},{src:'/brand.png',crop:[.1,.1,.8,.8]},{src:'/home.png'}]);
  assert.deepEqual(images.map(i=>i.slot),['picture','logo','home']);
  assignSlot(images,0,'logo');
  assert.deepEqual(images.map(i=>i.slot),['logo','picture','home']);
  assert.deepEqual(collageSlots(entry,images.reverse()).map(i=>i.slot),['home','picture','logo']);
  assert.deepEqual(images[1].crop,[.1,.1,.8,.8]);
});

test('独立槽位、缩放、背景和裁边随拼图一起保存',async()=>{
  const draft={layout:'auto',variant:0,images:[
    {slot:'logo',src:'/media/a.png',alt:'标志',view:{scale:.84,x:0,y:0},crop:[.25,.2,.75,.8],background:'#ffffff'},
    {slot:'home',src:'/media/b.png',alt:'首页',background:'transparent'}
  ]};
  const section=JSON.parse(await collagePayload('example',4,draft));
  assert.ok(validSection(section));
  assert.deepEqual(JSON.parse(section.changes[0][2]),draft);
});

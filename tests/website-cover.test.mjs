import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withResearchPresets} from '../public/library/research-presets.js';
import {additionalNames} from '../public/library/web-reference.js';
import {websiteCardConfig,websiteCardKey} from '../public/library/website-card.js';
import {websiteThumbnail,websiteCollageKey} from '../public/library/website-collage.js';

const site=withResearchPresets().find(row=>row.id==='rahvaroivad');
const row=(field,data)=>({changes:JSON.stringify([[0,field,JSON.stringify(data)]])});

test('爱沙尼亚民俗服饰站点使用标志，首页截图、标志与演出照片组成独立拼图',()=>{
  assert.equal(site.cover,site.logo.replace(/\.svg$/,'.png'));
  assert.equal(site.coverFit,'contain');
  assert.match(additionalNames(site.title,site.names),/🇪🇪.*lang="et".*Eesti Rahvarõivad/);
  assert.equal(site.siteImages.length,3);
  assert.equal(site.siteImages[0].src,site.logo);
  const home=site.siteImages[2];
  assert.match(home.alt,/首页/);
  const png=readFileSync(new URL('../public'+home.src,import.meta.url));
  assert.equal(png.subarray(1,4).toString(),'PNG');
  assert.ok(png.readUInt32BE(16)>=1200);
});

test('列表封面和详情拼图独立存储，卡片恢复上传路径、背景与缩放模式',()=>{
  assert.notEqual(websiteCardKey(site.id),websiteCollageKey(site.id));
  const config={src:'/media/cover.webp',fit:'contain',background:'transparent'};
  for(const background of ['transparent','#caeb41']){
    const desired={...config,background};
    assert.deepEqual(websiteCardConfig(site,row('cover',desired)),desired);
  }
  for(const change of [{src:'//external.test/test.png'},{fit:'stretch'},{background:'url(/test.png)'}]){
    assert.equal(websiteCardConfig(site,row('cover',{...config,...change})).src,site.cover);
  }
});

test('侧栏拼图沿用各格独立背景，忽略无法识别的颜色值',()=>{
  const el=(tag,attrs,children)=>({tag,attrs,children,style:{setProperty(){}}});
  const colors=['transparent','#aa33dd','url(/invalid.png)'];
  const images=site.siteImages.map((image,i)=>({...image,background:colors[i]}));
  const thumbnail=websiteThumbnail(el,site,row('layout',{images,layout:'left',split:30,upper:45}));
  assert.deepEqual(thumbnail.children.map(tile=>tile.style.backgroundColor),['transparent','#aa33dd',undefined]);
});

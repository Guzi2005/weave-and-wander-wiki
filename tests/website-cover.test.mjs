import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withResearchPresets} from '../public/library/research-presets.js';
import {additionalNames} from '../public/library/web-reference.js';
import {cardCaption,cardPosition,websiteCardConfig,websiteCardKey,websiteCardSources} from '../public/library/website-card.js';
import {panPosition} from '../public/library/website-card-editor.js';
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

test('首页截图由站点显式标注，不随拼图顺序变化，不把馆藏页、建筑或首页选图当成截图',()=>{
  const sites=withResearchPresets().filter(item=>item.kind==='websites');
  const sources=id=>{
    const entry=sites.find(item=>item.id===id);
    return websiteCardSources(entry,websiteCardConfig(entry));
  };
  for(const id of ['nmp-collections','rahvaroivad','fourdculture','wikipedia','lnm-lt','bunka']){
    const [home,logo]=sources(id);
    assert.equal(home.kind,'home');
    assert.ok(home.src,id);
    assert.equal(logo.kind,'logo');
    assert.notEqual(home.src,logo.src);
  }
  for(const id of ['colbase','fashion-history-timeline','australian-museum-site','shadow-digital-museum']){
    assert.equal(sources(id)[0].src,undefined,id);
  }
  for(const entry of sites){
    const items=websiteCardSources(entry,websiteCardConfig(entry));
    assert.equal(new Set(items.map(item=>item.src)).size,items.length,entry.id);
    for(const {src} of items.filter(item=>item.src)){
      const config={src,fit:'cover',background:'#ffffff',position:[50,0],caption:false};
      assert.deepEqual(websiteCardConfig(entry,row('cover',config)),config,entry.id);
    }
  }
});

test('切换标志后仍保留上传的首页截图，可继续选用预设截图或详情图片',()=>{
  const config={src:site.logo,fit:'contain',caption:false,position:[15,25],background:'transparent',homepage:'/media/screen.jpg'};
  const saved=websiteCardConfig(site,row('cover',config));
  const items=websiteCardSources(site,saved,[{src:'/media/screen.jpg'},{src:'/media/extra.webp'},{src:'https://else.test/x.png'}]);
  assert.deepEqual(saved,config);
  assert.equal(items[0].src,config.homepage);
  assert.equal(items.filter(item=>item.src===config.homepage).length,1);
  assert.ok(items.some(item=>item.src===site.siteImages[2].src));
  assert.ok(items.some(item=>item.src==='/media/extra.webp'));
  assert.ok(!items.some(item=>item.src.startsWith('https:')));
  assert.equal(cardPosition(saved),'');
  assert.equal(cardPosition({...saved,fit:'cover'}),'15% 25%');
  assert.equal(cardCaption(saved),false);
  assert.equal(cardCaption({...saved,caption:true}),true);
  assert.equal(cardCaption({fit:'cover'}),true);
  assert.equal(cardCaption({fit:'contain'}),true);
  assert.equal(cardCaption({fit:'cover',background:'transparent'}),true);
  assert.equal(cardCaption({fit:'contain',background:'transparent'}),true);
});

test('站点卡片拒绝越界取景、外部截图、行内图片与跨站预设路径',()=>{
  const config={src:site.logo,fit:'contain',background:'#ffffff'};
  const invalid={...config,position:[-2,101],caption:'false',homepage:'//other.invalid/a.png'};
  assert.deepEqual(websiteCardConfig(site,row('cover',invalid)),config);
  for(const src of ['data:image/png;base64,abc','/assets/research/lnm/home.png','/media/../a.jpg']){
    assert.equal(websiteCardConfig(site,row('cover',{...config,src})).src,site.cover);
  }
});

test('拖动只移动铺满后被裁掉的方向，取景限制在画面两端',()=>{
  assert.deepEqual(panPosition([50,0],90,-25,200,100,1),[50,25]);
  assert.deepEqual(panPosition([50,75],150,-50,200,100,3),[0,75]);
  assert.deepEqual(panPosition([50,75],-150,50,200,100,3),[100,75]);
  assert.deepEqual(panPosition([50,0],200,200,200,100,2),[50,0]);
});

import {mainColors} from '../public/library/website-palette.js';

test('缩略图主色按面积排序，排除透明像素并合并相近色',()=>{
  const pixels=[0,0,0,0,255,255,255,0,255,0,0,255,250,0,0,255,225,0,0,255,0,0,255,255];
  assert.deepEqual(mainColors(pixels),['#fd0000','#0000ff']);
  assert.deepEqual(mainColors([255,255,255,0]),[]);
});

test('无预设时保留首页与标志两个槽位，两个上传路径独立保存',()=>{
  const entry={id:'empty'};
  const empty=websiteCardSources(entry,{});
  assert.deepEqual(empty.map(item=>item.kind),['home','logo']);
  assert.ok(empty.every(item=>!item.src));
  const config={src:'/media/new.png',fit:'contain',background:'#445566',homepage:'/media/page.jpg',logo:'/media/new.png'};
  const saved=websiteCardConfig(entry,row('cover',config));
  assert.deepEqual(saved,config);
  assert.deepEqual(websiteCardSources(entry,saved).map(item=>item.src),[config.homepage,config.logo]);
  assert.equal(websiteCardConfig(entry,row('cover',{...config,logo:'https://example.org/x.png'})).logo,undefined);
});

test('各封面槽位独立保存取景并过滤无效缩放和裁边参数',()=>{
  const home={fit:'cover',position:[50,0],background:'#fffabc',zoom:1.5,offset:[.05,-.3]};
  const logo={fit:'contain',background:'transparent',zoom:.84,crop:[.2,.1,.8,.9]};
  const config={src:site.logo,...logo,slots:{home,logo}};
  assert.deepEqual(websiteCardConfig(site,row('cover',config)),config);
  const invalid={...logo,zoom:10,crop:[.6,.1,.1,.3],offset:[1,7]};
  assert.deepEqual(websiteCardConfig(site,row('cover',{...config,slots:{logo:invalid}})).slots.logo,{fit:'contain',background:'transparent'});
});

import {analyzePixels} from '../public/library/website-palette.js';
test('边缘主色和主体范围不受透明角影响，纯白图片不误裁',()=>{
  const white=[255,255,255,255],clear=[0,0,0,0],red=[220,0,0,255];
  const pixels=[clear,white,white,white,white,red,red,white,white,white,white,white].flat();
  assert.deepEqual(analyzePixels(pixels,4,3),{edge:'#ffffff',bounds:[.25,1/3,.75,2/3]});
  assert.equal(analyzePixels(white,1,1).bounds,null);
});

test('透明底白色标志按透明边裁切，不丢失白色字形',()=>{
  const blank=[0,0,0,0],white=[255,255,255,255];
  assert.deepEqual(analyzePixels([blank,blank,blank,blank,white,blank,blank,blank,blank].flat(),3,3),
    {bounds:[1/3,1/3,2/3,2/3],edge:'transparent'});
});

test('TextileBase 新拼版完整显示四幅，保留后续编辑的取景',async()=>{
  const {savedSitePictures}=await import('../public/library/website-collage.js');
  const entry=withResearchPresets().find(item=>item.id==='textilebase');
  const view={scale:1.42,x:.13,y:0};
  const data=row('layout',{layout:'auto',images:[{src:entry.cover,alt:'TextileBase',view}]});
  const read=revision=>savedSitePictures(entry,async()=>[{...data,revision}]);
  assert.equal((await read(1))[0].view,undefined);
  assert.deepEqual((await read(2))[0].view,view);
});

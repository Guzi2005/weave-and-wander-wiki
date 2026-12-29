import test from 'node:test';
import assert from 'node:assert/strict';
import {mountSwatches, parseColorSet, swatchThumbnail} from '../public/experience/swatches.js';
import {parsePalette} from '../public/experience/skirt-model.js';

test('enumerated colors retain their identity separately from ordered stripe patterns', () => {
  const colors = ['#aabbcc', '#112233'];
  const payload = {schema: 'ww-color-set', version: 1, colors};
  assert.deepEqual(parseColorSet({...payload, colors: ['#AAbbCC', '#112233']}), payload);
  for (const invalid of [[], ['#123'], ['#aabbcc','#AABBCC'], Array(513).fill('#000000')]) {
    assert.throws(() => parseColorSet({...payload, colors: invalid}));
  }
  assert.throws(() => parsePalette(payload));
  assert.match(swatchThumbnail(payload), /fill="#112233"/);
});

test('IrisLoom JSON export retains repeated bands and their relative width', () => {
  const stripes = [
    {color_name: '蓝', hex_code: '#104f82', weight_percent: 55},
    {color_name: '白', hex_code: '#ffffff', weight_percent: 15},
    {color_name: '蓝', hex_code: '#104f82', weight_percent: 30},
  ];
  const parsed = parsePalette({palette_meta: {title: '靛青'}, stripes});
  assert.deepEqual(parsed.stripes, stripes.map(row => ({color: row.hex_code, weight: row.weight_percent})));
});

test('sources round-trip as canonical Wiki image paths with bounded labels', () => {
  const base = {schema: 'ww-color-set', version: 1, colors: ['#000000']};
  const imported = parseColorSet({...base, sourceImage:'/assets/蓝 布.png', sourceName:'蓝'.repeat(120)});
  assert.equal(imported.sourceImage, '/assets/%E8%93%9D%20%E5%B8%83.png');
  assert.equal(imported.sourceName.length, 100);
  assert.deepEqual(parseColorSet(imported), imported);
  for (const sourceImage of ['https://other.example/a.png','/assets/%2e%2e/private.png',null]) {
    assert.deepEqual(parseColorSet({...base, sourceImage, sourceName:'来源'}), base);
  }
});

test('色彩分析校色与重开留在原视图，草稿只在确认名字后写入抽屉', () => {
  const origin = 'https://wiki.example', frames = [], messages = [], entries = [];
  let onMessage;
  const frame = html => frames.push({html, contentWindow: {postMessage: data => messages.push(data)}});
  const root = {querySelector: () => frames.at(-1)};
  const shelf = {list: () => entries, put: row => {entries.push({...row, id:'test'}); return entries.at(-1);}};
  const asset = '/assets/cloth.png';
  const payload = {schema:'ww-color-set', version:1, colors:['#123456','#ffffff']};
  const deliver = (data, source=frames.at(-1).contentWindow) => onMessage({origin, source, data});
  const oldWindow = globalThis.window, oldLocation = globalThis.location;
  globalThis.window = {addEventListener: (_type, listener) => {onMessage=listener;}};
  globalThis.location = {origin};
  try {
    let confirmName,draft,save;
    const adjust=(_root,_signal,row,commit)=>{draft=row;save=commit};
    mountSwatches({root, frame, shelf, adjust, sourceImage:asset, sourceName:'布样', notice:assert.fail,
      requestName:(_root,_signal,name,save)=>{assert.equal(name,'手工色样');confirmName=save;}});
    assert.match(frames[0].html, /palettemaker\/original\/\?embed=1/);
    deliver({type:'ww-swatches-ready'});
    assert.deepEqual(messages.pop(), {type:'ww-swatches-image', name:'布样', url:asset});
    deliver({type:'ww-swatches-edit', name:'手工色样', sourceImage:asset, payload});
    assert.equal(entries.length, 0);
    assert.equal(frames.length,1);
    assert.equal(draft.payload.sourceImage,asset);
    assert.deepEqual(draft.payload.colors,payload.colors);
    deliver({type:'ww-swatches-save',name:'过期消息',payload},{});
    assert.equal(confirmName,undefined);
    save(draft);
    assert.equal(entries.length,0);
    confirmName('手工色样');
    assert.deepEqual(entries[0].payload,draft.payload);
    draft=null;
    mountSwatches({root,frame,shelf,adjust,drawing:'test',notice:assert.fail});
    assert.match(frames.at(-1).html,/palettemaker\/original\/\?embed=1/);
    deliver({type:'ww-swatches-ready'});
    assert.equal(draft.name,'手工色样');
    assert.deepEqual(draft.payload,entries[0].payload);
  } finally {
    if (oldWindow === undefined) delete globalThis.window; else globalThis.window=oldWindow;
    if (oldLocation === undefined) delete globalThis.location; else globalThis.location=oldLocation;
  }
});

import {rectangle,rectify,validRegion,withShare,moveEdge,sampleLine,validLine} from '../public/experience/irisloom/region.js';
import {extractBands} from '../public/experience/irisloom/extract.js';

test('条带 · 保留长图里的一像素细线和前后同色条带',()=>{
  const data=new Uint8ClampedArray(1200*4);
  for(let i=0;i<1200;i++)data.set(i===784?[255,255,255,255]:[0,102,51,255],i*4);
  for(const vertical of [true,false]){
    const image=rectify({width:vertical?1200:1,height:vertical?1:1200,data},rectangle(),vertical);
    assert.deepEqual(extractBands(image,vertical),[
      {color:'#006633',weight:784},{color:'#ffffff',weight:1},{color:'#006633',weight:415}
    ]);
  }
});

test('条带 · 四角按斜幅逐行采样，归并最后才舍入',()=>{
  const data=new Uint8ClampedArray(8*4*4);
  for(let y=0;y<4;y++)for(let x=0;x<8;x++){
    const on=x>=y&&x<y+2;
    data.set(on?[2*y,10,20,255]:[255,255,255,255],(y*8+x)*4);
  }
  const region=[[0,0],[.25,0],[.625,1],[.375,1]];
  const img=rectify({width:8,height:4,data},region,false);
  assert.deepEqual(extractBands(img,false,22,{x:0,y:0,w:1,h:1}),[{color:'#030a14',weight:5}]);
  assert.equal(validRegion([[0,0],[1,1],[1,0],[0,1]]),false);
  assert.throws(()=>rectify(img,rectangle(0,0,0,0),false));
  const gradient={width:1,height:5,data:new Uint8ClampedArray([0,0,0,255,1,0,0,255,1,0,0,255,0,0,0,255,0,0,0,255])};
  assert.equal(extractBands(gradient)[0].color,'#000000');
});

test('条带 · 调整占比保持其余比例，只保存站内图像和有效角点',()=>{
  const stripes=[{color:'#112233',weight:1},{color:'#aabbcc',weight:2},{color:'#112233',weight:3}];
  const next=withShare(stripes,1,12.5);
  assert.deepEqual(next.map(s=>s.weight),[21.875,12.5,65.625]);
  assert.throws(()=>withShare(next,1,100));
  const recipe=parsePalette({stripes:next,direction:'vertical',region:rectangle(),sourceImage:'/assets/demo.webp'});
  assert.deepEqual(parsePalette(JSON.parse(JSON.stringify(recipe))),recipe);
  assert.equal(recipe.direction,'vertical');
  assert.equal(recipe.sourceImage,'/assets/demo.webp');
  assert.equal(parsePalette({...recipe,sourceImage:'blob:local'}).sourceImage,undefined);
  assert.equal(parsePalette({...recipe,region:[]}).region,undefined);
});

test('条带 · 平移斜边保持角度，禁止越界或跨过对边',()=>{
  const quad=[[.1,.1],[.8,.3],[.9,.9],[.2,.8]];
  const next=moveEdge(quad,0,.1,.2,800,400);
  assert.deepEqual(next.slice(2),quad.slice(2));
  for(const i of [0,1])assert.ok(Math.abs((next[0][i]-quad[0][i])-(next[1][i]-quad[1][i]))<1e-9);
  assert.ok(next[0][1]>.1);
  const box=rectangle(.25,.25,.5,.5);
  assert.deepEqual(moveEdge(box,1,.125,.25,200,100),rectangle(.25,.25,.625,.5));
  for(const dy of [-2,2]){
    const moved=moveEdge(box,0,0,dy,200,100);
    assert.ok(validRegion(moved));
    assert.ok(moved[0][1]<=.73);
    assert.ok(Math.abs(moved[0][1]-(dy<0?0:.73))<1e-5);
  }
});

test('条带 · 斜线包含两端，反向取样逐像素反转',()=>{
  const data=new Uint8ClampedArray(5*3*4);
  for(let i=0;i<15;i++)data.set([i,0,0,255],i*4);
  const pixels={width:5,height:3,data},line=[[0,0],[1,1]];
  const forward=sampleLine(pixels,line,true),reverse=sampleLine(pixels,[...line].reverse(),false);
  const reds=image=>Array.from(image.data).filter((_,i)=>i%4===0);
  assert.deepEqual([forward.width,forward.height,reverse.width,reverse.height],[5,1,1,5]);
  assert.deepEqual(reds(forward),[0,6,7,13,14]);
  assert.deepEqual(reds(reverse),reds(forward).reverse());
  assert.deepEqual(reds(sampleLine(pixels,[[1,1],[1,0]],false)),[14,9,4]);
  assert.throws(()=>sampleLine(pixels,[[0,0],[0,0]],false));
});

test('条带 · 站内图随配方保存取样线和归并值',()=>{
  const line=[[.13,.01],[.4,.72]];
  const recipe=parsePalette({stripes:[{color:'#113355',weight:1}],sourceImage:'/assets/demo.png',region:rectangle(),sampleLine:line,merge:0});
  assert.deepEqual(recipe.sampleLine,line);
  assert.equal(recipe.merge,0);
  assert.deepEqual(parsePalette(JSON.parse(JSON.stringify(recipe))),recipe);
  for(const invalid of [[],[[0,0],[2,1]],[[0,0],[0,0]],[[0,0],[1,NaN]]]){
    assert.equal(validLine(invalid),false);
    assert.equal(parsePalette({...recipe,sampleLine:invalid}).sampleLine,undefined);
  }
  assert.equal(parsePalette({...recipe,merge:101}).merge,undefined);
  assert.equal(parsePalette({...recipe,sourceImage:'blob:local'}).sampleLine,undefined);
});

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

import {rectangle,rectify,validRegion,withShare,moveEdge,sampleLine,validLine,centerLine,linePosition,translateSelection} from '../public/experience/irisloom/region.js';
import {extractBands,mergeBands,scanColors} from '../public/experience/irisloom/extract.js';
import {adjustedBand,panelRegions,skirtVertical,skirtProfile,paintRecipe,sleeveRegions,sleeveSample} from '../public/experience/irisloom/modes.js';
import {panelAt,renderOverlay} from '../public/experience/irisloom/overlay.js';

test('色动袖 · 两袖默认横向取样、竖拼，左右独立保存并在原图定位',()=>{
  for(const demo of [true,false]){
    const panels=sleeveRegions(demo).map((region,i)=>{
      const sampleLine=centerLine(region,true);
      assert.ok(validRegion(region)&&validLine(sampleLine));
      assert.equal(sampleLine[0][1],sampleLine[1][1]);
      assert.ok(sampleLine[0][0]<sampleLine[1][0]);
      return {stripes:[{color:i?'#0000ff':'#ff0000',weight:1}],direction:'vertical',region,sampleLine,merge:46};
    });
    assert.ok(panels[0].sampleLine[1][0]<panels[1].sampleLine[0][0]);
    const recipe=parsePalette({...panels[1],panels,mode:'sleeves',activePanel:1,sourceImage:sleeveSample});
    assert.equal(recipe.mode,'sleeves');
    assert.deepEqual(parsePalette(JSON.parse(JSON.stringify(recipe))),recipe);
    assert.deepEqual(recipe.panels.map(p=>p.sampleLine),panels.map(p=>p.sampleLine));
    assert.throws(()=>parsePalette({...recipe,panels:panels.slice(0,1)}));
    assert.throws(()=>parsePalette({...recipe,activePanel:2}));
    const image={width:256,height:207,data:new Uint8ClampedArray(256*207*4)};
    renderOverlay(image,panels.map(p=>({...p,line:p.sampleLine,vertical:true})));
    const pixel=(x,y)=>[...image.data.slice(4*(y*256+x),4*(y*256+x+1))];
    assert.deepEqual(pixel(55,38),[255,0,0,255]);
    assert.deepEqual(pixel(205,38),[0,0,255,255]);
    assert.equal(pixel(128,38)[3],0);
  }
});

test('邦典叠合 · 三幅横竖及反向取样各自对齐，拼缝无透明裂隙',()=>{
  const image={width:12,height:8,data:new Uint8ClampedArray(12*8*4)};
  const stripes=[{weight:1,color:'#ff0000'},{weight:3,color:'#0000ff'}];
  const panes=[
    {stripes,region:rectangle(0,0,1/3,1)},
    {stripes,region:rectangle(1/3,0,1/3,1),vertical:true},
    {stripes,region:rectangle(2/3,0,1/3,1),line:[[5/6,1],[5/6,0]]}
  ];
  renderOverlay(image,panes);
  for(let y=0;y<8;y++)for(let x=0;x<12;x++){
    const i=(12*y+x)*4,red=x<4?y<2:x<8?x===4:y>=6;
    assert.deepEqual([...image.data.slice(i,i+4)],red?[255,0,0,255]:[0,0,255,255]);
  }
  assert.equal(panelAt(panes,0,[.5,.4],600,400),1);
  assert.equal(panelAt(panes,1,[5/6+.01,.3],600,400),2);
  assert.equal(panelAt(panes,1,[.94,.3],600,400),-1);
  renderOverlay(image,[panes[1]]);
  assert.equal(image.data[3],0);
});

test('邦典叠合 · 斜框按两侧边插值，拖动取样线后覆盖范围随之改变',()=>{
  const image={width:10,height:10,data:new Uint8ClampedArray(400)};
  const panel={region:[[0,0],[.4,0],[.8,1],[.4,1]],stripes:[{weight:1,color:'#ab3498'}]};
  const alpha=(x,y)=>image.data[(10*y+x)*4+3];
  renderOverlay(image,[panel]);
  assert.deepEqual([alpha(0,0),alpha(0,9),alpha(7,9),alpha(7,0)],[255,0,255,0]);
  renderOverlay(image,[{...panel,line:[[.2,.2],[.2,.8]]}]);
  assert.deepEqual([alpha(0,0),alpha(0,4),alpha(4,4),alpha(0,8)],[0,255,0,0]);
});

test('IrisLoom · 权重以原宽为零点，保存后继续调整也不累乘',()=>{
  const original={color:'#123456',weight:7};
  const doubled=adjustedBand(original,1);
  const saved=parsePalette({mode:'skirt',stripes:[doubled]});
  assert.equal(saved.mode,'skirt');
  assert.equal(saved.stripes[0].weight,14);
  assert.equal(adjustedBand(saved.stripes[0],-.5).weight,3.5);
  assert.deepEqual(adjustedBand(doubled,0),original);
  for(const v of [NaN,-1,-2,1500])assert.throws(()=>adjustedBand(doubled,v));
  assert.throws(()=>parsePalette([{...original,baseWeight:0}]));
});

test('IrisLoom · 邦典保留分幅及当前幅，绘制时各幅独立归一化',()=>{
  const panels=['#112233','#445566','#778899'].map((color,i)=>({
    stripes:[{color,weight:i+1}],region:rectangle(i/3,0,1/3,1),merge:25+i
  }));
  const recipe=parsePalette({...panels[1],panels,mode:'bangdian',activePanel:1,sourceImage:'/assets/a.png'});
  assert.deepEqual(parsePalette(JSON.parse(JSON.stringify(recipe))),recipe);
  assert.deepEqual(recipe.stripes,panels[1].stripes);
  assert.equal(recipe.panels[2].merge,27);
  assert.throws(()=>parsePalette({...recipe,activePanel:3}));
  assert.throws(()=>parsePalette({...recipe,panels:[...panels,panels[0]]}));
  const rects=[];
  paintRecipe({width:10,height:8,getContext:()=>({fillRect(...coords){rects.push([this.fillStyle,...coords])}})},recipe);
  assert.deepEqual(rects,[['#112233',0,0,3,8],['#445566',3,0,4,8],['#778899',7,0,3,8]]);
});

test('IrisLoom · 不等宽拼缝、横竖拼识别与细线过滤',()=>{
  const image={width:200,height:20,data:new Uint8ClampedArray(200*20*4)};
  for(let i=0;i<4000;i++)image.data.set(i%200<84?[255,0,0,255]:[0,0,255,255],i*4);
  const [left,right]=panelRegions(image,2);
  assert.ok(left[1][0]<.42&&right[0][0]>.42&&right[0][0]<.46);
  assert.ok(panelRegions(image,3).every(validRegion));
  assert.equal(skirtVertical(image),true);
  assert.equal(skirtVertical({...image,width:10,height:400}),false);
  const scan=scanColors(image,true,{x:0,y:0,w:1,h:1});
  scan[28]={rgb:[255,255,255],count:1};
  assert.deepEqual(mergeBands(skirtProfile(scan),22),[{color:'#ff0000',weight:84},{color:'#0000ff',weight:116}]);
  assert.equal(mergeBands(scan,22).length,4);
});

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

test('条带 · 上千条交替细纹逐条保留，反复调节归并值不改变原始采样',()=>{
  const height=1703,data=new Uint8ClampedArray(height*4);
  for(let y=0;y<height;y++)data.set(y%2?[120,10,5,255]:[100,10,5,255],y*4);
  const image={data,width:1,height};
  const scan=scanColors(image,false,{x:0,y:0,w:1,h:1});
  const stripes=mergeBands(scan,0);
  assert.equal(stripes.length,height);
  assert.equal(mergeBands(scan,50).length,1);
  assert.deepEqual(mergeBands(scan,0),stripes);
  assert.deepEqual(stripes,extractBands(image,false,0));
  assert.ok(stripes.every((s,i)=>s.weight===1&&s.color===(i%2?'#780a05':'#640a05')));
  const recipe=parsePalette({stripes,manual:true});
  assert.deepEqual(parsePalette(JSON.parse(JSON.stringify(recipe))),recipe);
  assert.equal(recipe.manual,true);
  assert.equal(recipe.stripes.length,height);
  assert.throws(()=>parsePalette([]));
});

test('条带 · 框选中线随斜幅和走向变化，点击位置沿实际像素投影',()=>{
  const quad=[[0,0],[.75,0],[1,1],[.25,1]];
  assert.deepEqual(centerLine(quad,false),[[.375,0],[.625,1]]);
  assert.deepEqual(centerLine(quad,true),[[.125,.5],[.875,.5]]);
  const axis=[[0,0],[1,1]];
  assert.equal(linePosition(axis,[1,0],200,100),.8);
  assert.equal(linePosition(axis.slice().reverse(),[1,0],200,100),.2);
  assert.equal(linePosition(centerLine(quad,true),[0,.9],200,100),0);
  assert.equal(linePosition(centerLine(quad,true),[1,.1],200,100),1);
});

test('条带 · 整体平移选框和取样线保持尺寸及方向',()=>{
  const box=rectangle(.25,.25,.5,.5);
  assert.deepEqual(translateSelection(box,-1,.125),rectangle(0,.375,.5,.5));
  assert.deepEqual(translateSelection([[.25,.75],[.5,.25]],2,-2),[[.75,.5],[1,0]]);
});

import {levelBands} from '../public/experience/irisloom/level.js';

test('条带 · 横竖取平对齐倾斜和起伏边界，原图不变，边缘不填杂色',()=>{
  const across=121,along=240;
  for(const vertical of [false,true]){
    const width=vertical?along:across,height=vertical?across:along;
    const offset=(x,y)=>4*(vertical?x*width+y:y*width+x);
    const data=new Uint8ClampedArray(width*height*4);
    for(let x=0;x<across;x++)for(let y=0;y<along;y++){
      const shift=Math.round((x-60)*.18+Math.sin((x-60)/17)*3);
      const band=Math.floor((y-shift+44)/11);
      data.set([band%2*205,30,band%3*74,255],offset(x,y));
    }
    const image={width,height,data},copy=data.slice();
    const out=levelBands(image,vertical);
    assert.deepEqual(data,copy);
    assert.equal(out.width,width);
    assert.equal(out.height,height);
    let before=0,after=0;
    for(let x=0;x<across;x++)for(let y=24;y<along-24;y++){
      const i=offset(x,y),ref=data[offset(60,y)];
      assert.equal(out.data[i+3],255);
      if(data[i]!==ref)before++;
      if(out.data[i]!==ref)after++;
    }
    assert.ok(after<before*.15);
    assert.deepEqual(levelBands(image,vertical).data,out.data);
    assert.ok(extractBands(out,vertical,22,{x:0,y:0,w:1,h:1}).every(s=>s.color!=='#000000'));
  }
});

test('条带 · 已取平、透明或过窄的选区原样返回，取平开关随配方保存',()=>{
  const width=80,height=90,data=new Uint8ClampedArray(width*height*4),image={width,height,data};
  assert.equal(levelBands(image),image);
  for(let i=0;i<width*height;i++)data.set([Math.floor(i/width)%3*80,30,80,255],i*4);
  assert.equal(levelBands(image),image);
  const narrow={width:1,height,data:data.slice(0,height*4)};
  assert.equal(levelBands(narrow),narrow);
  const stripes=[{color:'#0099aa',weight:1}];
  assert.equal(parsePalette({stripes,level:true}).level,true);
  assert.equal(parsePalette({stripes,level:'false'}).level,undefined);
});

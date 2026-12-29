import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {withFill,moveGroup,colorsAt,patternScale,bands,plateBands,changeRow,insertRow,maxRows,maxLength,moveRow,parseRibbon,resizeRibbon,ribbonHeight,ribbonNaturalHeight,ribbonPreset,ribbonSvg} from '../public/experience/ribbon/model.js';
import {repeats} from '../public/experience/ribbon/repeats.js';
import {packRecipe,unpackRecipe,recipeEditor} from '../public/experience/recipe-node.js';
import {techniques,matchTechniques} from '../public/library/technique-catalog.js';
import {ribbonPage} from '../public/library/ich/ribbon-page.js';

test('织带 · 六条原图版链接与九个独立配方，保留织带目录、地区与正文复核标记',()=>{
  const row=matchTechniques({region:'world-112'}).find(t=>t.id==='belarus-ribbons');
  assert.equal(techniques.find(t=>t.id===row.parent).title,'织带');
  const links=[],keys=[];
  const el=(tag,attrs,children=[])=>{
    if(attrs.href?.includes('ribbon?preset='))links.push(attrs.href);
    if(attrs['data-ai-section']){
      assert.equal(children[0].tag,'h2');
      keys.push(attrs['data-ai-section']);
    }
    return {tag,append(){}};
  };
  ribbonPage(el,row);
  assert.equal(new Set(keys).size,3);
  assert.deepEqual(links,plateBands.map(({id})=> '#/experience/ribbon?preset='+id));
  assert.deepEqual(bands.map(b=>[b.id,b.width,b.height]),[
    ['01',72,39],['02',30,19],['03',116,57],['04',40,19],['05',24,48],['06',10,9],
    ['07',20,11],['08',20,15],['09',20,19]
  ]);
  for(const {id} of bands){
    const payload=ribbonPreset(id);
    assert.equal(recipeEditor(payload),'ribbon');
    assert.deepEqual(unpackRecipe(packRecipe({name:id,payload})),{name:id,kind:'drawing',payload});
  }
});

test('织带 · 正文脚注定位文末对应资料，重复引用共用一项',()=>{
  const notes=[],targets=new Map(),external=[];
  let focused,scrolled;
  const el=(tag,attrs,children=[])=>{
    const node={append(){},querySelector:key=>targets.get(key),
      focus(){focused=this},scrollIntoView(){scrolled=this}};
    if(attrs.class==='ribbon-cite')notes.push(node);
    if(attrs.href?.startsWith('https:'))external.push(node);
    if(tag==='li'&&attrs.id){
      assert.equal(attrs.tabindex,-1);
      assert.ok(external.includes(children[0]));
      targets.set('#'+attrs.id,node);
    }
    return node;
  };
  ribbonPage(el,techniques.find(t=>t.id==='belarus-ribbons'));
  assert.equal(external.length,2);
  assert.equal(notes.length,3);
  for(const [i,n] of [1,1,2].entries()){
    notes[i].onclick();
    assert.equal(scrolled,targets.get('#belarus-ribbons-source-'+n));
    assert.equal(focused,scrolled);
  }
});

test('织带 · 上下拼接、替换、调整层序和移除互不改写原配方',()=>{
  const initial=ribbonPreset('03');
  const top=changeRow(initial,0,'above','02');
  const {recipe,index}=changeRow(top.recipe,1,'below','06');
  assert.equal(index,2);
  assert.deepEqual(initial.rows,['03']);
  assert.deepEqual(recipe.rows,['02','03','06']);
  assert.equal(ribbonHeight(recipe),85);
  assert.deepEqual(changeRow(recipe,2,'up').recipe.rows,['02','06','03']);
  assert.deepEqual(changeRow(recipe,0,'down').recipe.rows,['03','02','06']);
  assert.deepEqual(changeRow(recipe,1,'replace','01').recipe.rows,['02','01','06']);
  assert.deepEqual(changeRow(recipe,1,'remove').recipe.rows,['02','06']);
  assert.throws(()=>changeRow(initial,0,'remove'));
  assert.throws(()=>changeRow(initial,0,'down'));
  for(const rows of [[],['00'],[null],Array(2),Array(maxRows+1).fill('01')]){
    assert.throws(()=>parseRibbon({...initial,rows}));
  }
  for(const length of [0,-1,3.5,Infinity,NaN,maxLength+1]){
    assert.throws(()=>parseRibbon({...initial,length}));
  }
  const long=ribbonSvg({...initial,rows:Array(maxRows).fill('03'),length:maxLength});
  assert.equal(long.match(/<pattern /g).length,1);
  assert.match(long,/width="1000000mm"/);
});

test('织带 · 旧配方不含附加字段，画布长宽写入配方并影响 SVG 导出',async()=>{
  const old=ribbonPreset('03');
  const parsed=parseRibbon(old);
  assert.deepEqual(parsed,old);
  assert.equal('width' in parsed,false);
  assert.equal(ribbonNaturalHeight(parsed),57);
  assert.doesNotMatch(ribbonSvg(old),/scale\(1 /);
  const resized=resizeRibbon(old,{length:480,width:70});
  assert.equal(resized.length,480);
  assert.equal(resized.width,70);
  assert.equal(ribbonHeight(resized),70);
  assert.deepEqual(resized.rows,['03']);
  const svg=ribbonSvg(resized);
  assert.match(svg,/width="480mm" height="70mm"/);
  assert.match(svg,/scale\(1 /);
  assert.doesNotMatch(ribbonSvg(old),/width="480mm"/);
  const natural=resizeRibbon(resized,{width:57});
  assert.equal('width' in natural,false);
  assert.equal(ribbonHeight(natural),57);
  assert.deepEqual(parseRibbon(resized),resized);
  assert.equal(recipeEditor(resized),'ribbon');
  assert.deepEqual(unpackRecipe(packRecipe({name:'宽度',payload:resized})),{name:'宽度',kind:'drawing',payload:resized});
  for(const width of [0,-1,3.5,Infinity,NaN,maxLength+1])
    assert.throws(()=>parseRibbon({...old,width}));
  // 宽度缩放仍导出真实毫米尺寸，而不是只改变预览。
  const rendered=ribbonSvg({...ribbonPreset('06'),length:100,width:20});
  const input=rendered.replace(/(\d+)mm/g,(_,v)=>2*v+'px');
  const {info}=await sharp(Buffer.from(input)).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height],[200,40]);
});

test('织带 · 样本拖入任意位置及已有条带排序沿用配方校验且不修改原配方',()=>{
  const initial=ribbonPreset('03');
  const first=insertRow(initial,0,'01');
  assert.deepEqual(first.recipe.rows,['01','03']);
  assert.equal(first.index,0);
  const end=insertRow(first.recipe,2,'06');
  assert.deepEqual(end.recipe.rows,['01','03','06']);
  assert.equal(end.index,2);
  assert.deepEqual(initial.rows,['03']);
  assert.throws(()=>insertRow(initial,2,'01'));
  assert.throws(()=>insertRow(initial,0,'00'));
  assert.throws(()=>insertRow({...initial,rows:Array(maxRows).fill('01')},0,'01'));
  const moved=moveRow(end.recipe,0,2);
  assert.deepEqual(moved.recipe.rows,['03','06','01']);
  assert.equal(moved.index,2);
  assert.deepEqual(end.recipe.rows,['01','03','06']);
  const same=moveRow(end.recipe,1,1);
  assert.deepEqual(same.recipe.rows,['01','03','06']);
  assert.equal(same.index,1);
  assert.throws(()=>moveRow(initial,0,1));
  assert.throws(()=>moveRow(initial,1,0));
});

test('织带 · 极简方块界面使用无衬线中文且不引入宋体、自画图标或圆球拉杆',()=>{
  const css=readFileSync(new URL('../public/experience/ribbon/editor.css',import.meta.url),'utf8');
  const js=readFileSync(new URL('../public/experience/ribbon/editor.js',import.meta.url),'utf8');
  assert.doesNotMatch(css,/var\(--serif\)|Songti|STSong|SimSun|宋体/);
  assert.match(css,/--rb-font:[^;]*sans-serif/);
  assert.doesNotMatch(css,/input\[type=range\]|::-webkit-slider-thumb/);
  assert.doesNotMatch(js,/<svg/);
  assert.match(js,/setPointerCapture/);
  assert.match(js,/stage\.insertion/);
  assert.match(css,/transition:transform/);
});

test('织带 · 非整周期裁切，六层导出的红白位置和半格边饰逐行匹配图谱',async()=>{
  const length=239,svg=ribbonSvg({...ribbonPreset(),length,rows:plateBands.map(b=>b.id)});
  assert.match(svg,/width="239mm" height="191mm"/);
  // Two pixels per millimetre so the narrow selvedge is also sampled.
  const input=svg.replace(/(\d+)mm/g,(_,v)=>2*v+'px');
  const {data,info}=await sharp(Buffer.from(input)).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height],[478,382]);
  let y=0;
  for(const {rows,step,id} of repeats){
    for(const row of rows)for(let i=0;i<2*step;i++,y++){
      const actual=Array.from({length:info.width},(_,x)=>data[(y*info.width+x)*3+1]<135?'#':'.').join('');
      const repeat=row.replace(/./g,'$&$&');
      assert.equal(actual,repeat.repeat(Math.ceil(info.width/repeat.length)).slice(0,info.width),id+' 行 '+y);
    }
  }
});

test('织带 · 三种排布共用画布和导出比例，保存与改尺寸保留模式',async()=>{
  const original={...ribbonPreset(),width:78};
  assert.deepEqual(patternScale(original,bands[0]),[1,2]);
  assert.throws(()=>parseRibbon({...original,fill:'bad'}));
  for(const [fill,sx,sy] of [['fit',2,2],['tile',1,1],['stretch',1,2]]){
    const p=parseRibbon({...original,fill});
    assert.equal(unpackRecipe(packRecipe({name:'织带',payload:p})).payload.fill,fill);
    assert.equal(resizeRibbon(p,{length:400}).fill,fill);
    assert.deepEqual(patternScale(p,bands[0]),[sx,sy]);
    const svg=ribbonSvg(p).replaceAll('mm','px');
    const {data,info}=await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer({resolveWithObject:true});
    const source=repeats[0].rows;
    for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
      const ink=source[Math.floor(y/sy/repeats[0].step)%source.length][Math.floor(x/sx)%72]==='#';
      assert.equal(data[(y*info.width+x)*3+1]<135,ink,fill+' '+x+','+y);
    }
  }
});

test('织带 · 拉伸从切换瞬间整幅图取样，非整周期与多层端点不变',()=>{
  for(const fill of ['tile','fit']){
    const p={...ribbonPreset(),rows:['01','02'],width:116,length:271,fill};
    const base=withFill(p,'stretch');
    assert.equal(ribbonSvg(base),ribbonSvg(p));
    const resized=resizeRibbon(resizeRibbon(base,{length:300}),{length:542,width:174});
    for(const b of bands.slice(0,2)){
      const [x,y]=patternScale(p,b);
      assert.deepEqual(patternScale(resized,b),[2*x,1.5*y]);
    }
    assert.deepEqual(unpackRecipe(packRecipe({name:'拉伸',payload:resized})).payload,resized);
    assert.equal('source' in withFill(resized,'fit'),false);
    assert.throws(()=>parseRibbon({...resized,source:{...base.source,length:0}}));
  }
});

test('织带 · 重复纹样独立配色，分散多选移动带走配色，基础条带可回读',()=>{
  const p={...ribbonPreset(),rows:['solid','check','solid','01'],
    colors:['#ab1200','#ebcc00','#0012ab','#441112'].map(c=>[c,'#ffffff'])};
  const next=moveGroup(p,[0,2],1);
  assert.deepEqual(next.rows,['check','solid','solid','01']);
  assert.deepEqual(next.colors,[p.colors[1],p.colors[0],p.colors[2],p.colors[3]]);
  assert.deepEqual(colorsAt(changeRow(next,0,'remove').recipe,1),p.colors[2]);
  assert.deepEqual(insertRow(next,0,'solid').recipe.colors.slice(1),next.colors);
  assert.match(ribbonSvg(next),/#0012ab/);
  assert.throws(()=>parseRibbon({...p,colors:[['bad']]}));
  assert.deepEqual(unpackRecipe(packRecipe({name:'基础',payload:p})).payload,p);
});

test('织带 · 07–09 旋转回竖图后还原两侧与中央的八个周期',async()=>{
  const p={...ribbonPreset('07'),length:160,rows:['07','08','09','08','07']};
  const svg=ribbonSvg(p).replace(/([0-9]+)mm/g,'$1px');
  const {data,info}=await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height],[160,71]);
  // Scan the reference across the first three bands. Keep the two blank
  // separator cells, reflect the first ten scanlines, then close the repeat.
  const scan=['505514547af1','62362236f57b','45144115edbd','68b688b7dddf','50551c543de1',
    '6236363638e3','471463143061','6db6f7b62223','58d5a2d50705','727708778d8f'];
  const cycle=[...scan,...scan.slice(0,-1).reverse(),'78f788f60503'];
  for(let x=0;x<160;x++){
    const bits=parseInt(cycle[x%20],16).toString(2).padStart(47,'0');
    const left=bits.slice(0,11)+bits.slice(12,27);
    const expected=left+bits.slice(28)+[...left].reverse().join('');
    const actual=Array.from({length:71},(_,y)=>data[(y*160+x)*3+1]<135?'1':'0').join('');
    assert.equal(actual,expected,'图版第 '+(x+1)+' 行');
  }
});

test('织带 · 格子兼容旧配方，绣面随拼接、拉伸和抽屉回读保留',()=>{
  const p=ribbonPreset('06');
  assert.deepEqual(parseRibbon({...p,surface:'grid'}),p);
  assert.throws(()=>parseRibbon({...p,surface:'unknown'}));
  const stitched=withFill(insertRow({...p,surface:'cross'},1,'solid').recipe,'stretch');
  assert.equal(stitched.surface,'cross');
  assert.deepEqual(unpackRecipe(packRecipe({name:'绣面',payload:stitched})).payload,stitched);
  const svg=ribbonSvg(stitched);
  assert.match(svg,/height="0.5" viewBox="0 0 8 8"/);
  assert.ok(ribbonSvg({...stitched,length:maxLength}).length<svg.length+100);
  assert.doesNotMatch(ribbonSvg(p),/linearGradient/);
});

test('织带 · 十字绣只使用配方两色，按像素交叉留白',async()=>{
  const svg=ribbonSvg({...ribbonPreset('check'),length:10,surface:'cross'})
    .replaceAll('10mm','480px');
  const data=await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer();
  const green=(x,y)=>data[(y*480+x)*3+1];
  for(const [x,y] of [[12,12],[33,9],[21,21],[9,33],[33,33]])assert.ok(green(x,y)<125);
  assert.ok(green(21,3)>175);
  assert.deepEqual(new Set(data.filter((_,i)=>i%3===1)),new Set([33,253]));
  assert.doesNotMatch(svg,/Gradient|filter=|opacity=/);
});

test('织带 · 小数列距、留缝和多色格谱按原色直接重复，长带仍只定义一次图样',async()=>{
  const {catalogBands,defaultColors}=await import('../public/experience/ribbon/model.js');
  for(const {id} of catalogBands){
    const p=ribbonPreset(id),svg=ribbonSvg(p);
    assert.match(svg,/shape-rendering="crispEdges"/);
    assert.match(svg,/<use href="#r/);
    const long=ribbonSvg({...p,length:maxLength});
    assert.match(long,/<pattern /);
    assert.doesNotMatch(long,/<use /);
    if(!['by1953-04','by1953-08','by1953-09','by1953-15'].includes(id))continue;
    const data=await sharp(Buffer.from(svg),{density:105}).removeAlpha().raw().toBuffer();
    const colors=new Set(defaultColors(id).map(c=>parseInt(c.slice(1),16)));
    const seen=new Set();
    for(let i=0;i<data.length;i+=3)seen.add(data.readUIntBE(i,3));
    assert.deepEqual(seen,colors,id);
  }
});

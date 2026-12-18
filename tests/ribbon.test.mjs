import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {bands,changeRow,maxRows,maxLength,parseRibbon,ribbonHeight,ribbonPreset,ribbonSvg} from '../public/experience/ribbon/model.js';
import {repeats} from '../public/experience/ribbon/repeats.js';
import {packRecipe,unpackRecipe,recipeEditor} from '../public/experience/recipe-node.js';
import {techniques,matchTechniques} from '../public/library/technique-catalog.js';
import {ribbonPage} from '../public/library/ich/ribbon-page.js';

test('织带 · 六个编号各自打开一份配方，保留织带目录、地区与正文复核标记',()=>{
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
  assert.deepEqual(links,bands.map(({id})=> '#/experience/ribbon?preset='+id));
  assert.deepEqual(bands.map(b=>[b.id,b.width,b.height]),[
    ['01',72,39],['02',30,19],['03',116,57],['04',40,19],['05',24,48],['06',10,9]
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
  for(const rows of [[],['07'],[null],Array(2),Array(maxRows+1).fill('01')]){
    assert.throws(()=>parseRibbon({...initial,rows}));
  }
  for(const length of [0,-1,3.5,Infinity,NaN,maxLength+1]){
    assert.throws(()=>parseRibbon({...initial,length}));
  }
  const long=ribbonSvg({...initial,rows:Array(maxRows).fill('03'),length:maxLength});
  assert.equal(long.match(/<pattern /g).length,1);
  assert.match(long,/width="1000000mm"/);
});

test('织带 · 非整周期裁切，六层导出的红白位置和半格边饰逐行匹配图谱',async()=>{
  const length=239,svg=ribbonSvg({...ribbonPreset(),length,rows:bands.map(b=>b.id)});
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

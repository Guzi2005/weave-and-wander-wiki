import test from 'node:test';
import assert from 'node:assert/strict';
import {ceramic,fir,medieval,initial,normalize,defaults,publishDefault,loadDefault} from '../public/library/atlas-style.js';
import neighbors from '../public/library/atlas-neighbors.json' with {type:'json'};
import {paperLab,paletteRows,currentStyle,atlasInks,neutral,adjustedInk,setPalette,tint,divisionTint,relatedColor,focusScore,overviewColor} from '../public/library/atlas-colors.js';
import {chinaChildren} from '../public/library/china-prefectures.js';
import {readFile} from 'node:fs/promises';
import {PALETTE} from '../public/library/ethno-regions.js';
import {findLabelBand,labelName} from '../public/library/atlas-lettering.js';

test('同级区划在跨市界及切换调色台后仍按实际纸面色差避色',t=>{
  t.after(()=>setPalette(ceramic));
  assert.ok(neighbors.some(row=>row.includes('330281')&&row.includes('330604')&&['330281','330604'].includes(row[0])));
  for(const style of [ceramic,fir,medieval]){
    setPalette(style);
    const seen=new Map();
    for(const [id,...peers] of neighbors){
      const color=paperLab(...divisionTint(id,0));
      for(const peer of peers){
        const other=seen.get(peer);
        assert.ok(Math.hypot(...color.map((c,i)=>c-other[i]))>=.075,id+' / '+peer);
      }
      seen.set(id,color);
    }
  }
});

test('地图语言优先级覆盖国名、州省、市州和民族志区域，缺少译名保留可读地名',()=>{
  const labels=data=>['zh','en','native'].map(language=>labelName(data,language));
  assert.deepEqual(labels({name:'俄罗斯',iso:'RU'}),['俄罗斯','Russia','Россия']);
  assert.deepEqual(labels({region:'RU-KYA',name:'克拉斯诺亚尔斯克边疆区',english:'Krasnoyarsk Krai'}),
    ['克拉斯诺亚尔斯克边疆区','Krasnoyarsk Krai','Красноярский край']);
  assert.deepEqual(labels({region:'522700',division:'china',mapLabel:'黔南',name:'黔南布依族苗族自治州'}),
    ['黔南','Qiannan','黔南']);
  assert.deepEqual(labels({region:'RU-ETH-VII',name:'西西伯利亚 · Западно-Сибирская',nativeName:'Западно-Сибирская'}),
    ['西西伯利亚','West Siberia','Западно-Сибирская']);
  assert.deepEqual(labels({name:'无译名'}),Array(3).fill('无译名'));
});

test('地名只排在足够宽的连续陆地内，避开离岛间的空隙',()=>{
  const islands=(x,y)=>y>0&&y<46&&(x>0&&x<25||x>64&&x<150);
  const band=findLabelBand(150,46,islands,48);
  assert.ok(band.x>64&&band.x<150);
  assert.equal(band.degrees,0);
  assert.equal(findLabelBand(150,46,islands,110),null);
});

test('狭长地区的文字顺着斜向延伸，窄至不足排字时隐藏',()=>{
  const strip=(x,y)=>x>0&&x<150&&y>0&&y<95&&Math.abs(y-.625*x)<15;
  assert.equal(findLabelBand(150,95,strip,55).degrees,32);
  assert.equal(findLabelBand(150,10,(x,y)=>y>0&&y<10,36),null);
});

test('调色台方卡按实际分区色排列，任意色数不遗漏、不改变当前地图',()=>{
  const before=divisionTint('',0);
  for(const count of [6,7,8,11,19,32]){
    const plan=normalize(initial);
    for(let i=6;i<count;i++)plan.inks['extra'+(i-5)]='#12ab'+i.toString(16).padStart(2,'0');
    const rows=paletteRows(plan),widths=rows.map(row=>row.length);
    assert.ok(Math.max(...widths)-Math.min(...widths)<=1);
    assert.deepEqual(rows.flat(),Object.values(plan.inks).map(ink=>adjustedInk(ink,plan.tune)));
  }
  assert.deepEqual(divisionTint('',0),before);
});

test('冷杉保留原调色参数，Medieval 保留二十种颜料原色，海水与国界同色',()=>{
  assert.deepEqual(paletteRows(fir).flat(),['#bddac9','#e7dac4','#afa8b5','#a1b4bf','#a2bba0','#95bfc7']);
  const pigments=paletteRows(medieval).flat();
  assert.equal(new Set(pigments).size,20);
  assert.deepEqual(pigments,Object.values(medieval.inks));
  for(const [plan,sea] of [[medieval,'#ede9e0'],[fir,'#eff3f6']]){
    assert.equal(plan.sea,sea);
    assert.equal(plan.lines.national,sea);
    assert.equal(plan.lines.visible,true);
    assert.deepEqual(normalize(JSON.parse(JSON.stringify(plan))),plan);
  }
  assert.deepEqual(defaults(),ceramic);
});

test('海水颜色独立保存，旧方案及无效色值恢复原渐变',()=>{
  const draft=normalize({...ceramic,sea:'#124678'});
  try{
    const land=setPalette(ceramic);
    assert.deepEqual(setPalette(normalize(JSON.parse(JSON.stringify(draft)))),land);
    assert.equal(currentStyle.sea,'#124678');
    assert.equal(normalize({sea:'url(x)'}).sea,null);
    setPalette(normalize({inks:ceramic.inks}));
    assert.equal(currentStyle.sea,null);
  }finally{setPalette(ceramic);}
});

test('Ceramic 为默认，多色色卡可保存、分色并切回六色',()=>{
  assert.deepEqual(defaults(),ceramic);
  assert.deepEqual(Object.values(ceramic.inks),['#a8cbc5','#fef5e6','#c2aeae','#d8c4b7','#e5d89f','#9a4333']);
  const draft=normalize({...ceramic,inks:{...ceramic.inks,extra1:'#012345',extra2:'#abcdef',extra3:'bad'}});
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(draft))),draft);
  try{
    const colors=Object.values(setPalette(draft));
    assert.equal(colors.length,8);
    assert.deepEqual(colors,colors.map((_,i)=>divisionTint('',i)[0]));
    assert.match(divisionTint('',14)[0],/^#[a-f0-9]{6}$/);
  }finally{setPalette(ceramic);}
  assert.equal(Object.keys(setPalette(ceramic)).length,6);
});

test('初始方案的区划和中国民族志区域使用参考图六色及其浅色',async t=>{
  setPalette(initial);
  t.after(()=>setPalette(ceramic));
  const {tags}=JSON.parse(await readFile(new URL('../public/library/china-ethno-regions.geo.json',import.meta.url)));
  const colors=Array.from({length:90},(_,i)=>tint(...divisionTint('',i)));
  assert.equal(new Set(colors).size,colors.length);
  for(const {id,level} of tags)if(level==='ethno')colors.push(PALETTE[id]);
  assert.deepEqual(Object.values(atlasInks),['#b5ddd6','#fbf6bd','#c9c0de','#ffa99a','#c6e0b4','#f8cba6']);
  const tuned=Object.values(initial.inks).map(c=>adjustedInk(c,initial.tune));
  assert.deepEqual(tuned,['#c5dccc','#fffac1','#cbbcce','#eab3a3','#c4dec0','#f2cdac']);
  const extremes=hex=>{
    const channels=hex.slice(1).match(/../g).map(c=>parseInt(c,16));
    return [Math.min(...channels),Math.max(...channels)];
  };
  for(const [i,ink] of tuned.entries()){
    const variants=Array.from({length:12},(_,rank)=>divisionTint('',i+6*rank)[0]);
    assert.equal(variants[0],ink);
    assert.ok(new Set(variants).size>=9);
    for(const v of variants)assert.deepEqual(extremes(v),extremes(ink));
  }
  const world=Object.keys(JSON.parse(await readFile(new URL('../public/library/atlas-color-index.json',import.meta.url))))
    .filter(id=>/^world-\d{3}$/.test(id));
  assert.ok(world.length>200);
  // Check the actual 8-bit fill after mixing with the paper.
  const fills=world.map(id=>{
    if(id==='world-010')return '#fffef9';
    const [ink,strength]=divisionTint(id,0);
    return '#'+ink.slice(1).match(/../g).map((channel,i)=>{
      const paper=[250,249,242][i];
      return Math.round(paper+(parseInt(channel,16)-paper)*strength/100).toString(16);
    }).join('');
  });
  assert.equal(new Set(fills).size,world.length);
  for(const color of colors){
    assert.match(color,/color-mix\(in srgb, #[a-f0-9]{6}/);
    assert.match(color,/var\(--paper,/);
  }
});

test('世界总览的代表色与分区顺序无关，邻国和相邻省份分色',()=>{
  assert.equal(overviewColor('world-010'),'#fffef9');
  for(const group of [['world-643','world-156','world-496','world-398'],['520000','510000','530000']]){
    assert.equal(new Set(group.map(id=>divisionTint(id,0)[0])).size,group.length);
    for(const id of group)assert.equal(overviewColor(id),tint(...divisionTint(id,99)));
  }
});

test('全国省级区划和波兰民族志区域的填色在各自图层内不重复',async()=>{
  for(const file of ['china','poland-ethnography']){
    const geo=JSON.parse(await readFile(new URL('../public/library/'+file+'.geo.json',import.meta.url)));
    const regions=geo.features.map(f=>f.properties).filter(p=>p.name);
    const colors=regions.map((p,index)=>tint(...divisionTint(String(p.adcode||p.id),index)));
    assert.equal(new Set(colors).size,regions.length);
  }
});

test('贵州各市州在全国图使用同一杏橙色系，省内比较时各用独立颜色',t=>{
  setPalette(initial);
  t.after(()=>setPalette(ceramic));
  const parent=divisionTint('520000',23),apricot=adjustedInk(initial.inks.apricot,initial.tune);
  const isApricot=ink=>ink.slice(0,3)===apricot.slice(0,3)&&ink.slice(-2)===apricot.slice(-2);
  assert.ok(isApricot(parent[0]));
  assert.deepEqual(divisionTint('520000',0),parent);
  for(const id of ['510000','530000','450000','500000','430000']){
    assert.ok(!isApricot(divisionTint(id,0)[0]));
  }
  const cities=chinaChildren('520000');
  assert.equal(cities.length,9);
  const shades=cities.map((_,index)=>relatedColor(parent,index));
  assert.equal(new Set(shades).size,9);
  const inks=shades.map(color=>color.match(/#[a-f0-9]{6}/)[0]);
  assert.ok(new Set(inks).size>=8);
  assert.ok(inks.every(isApricot));
  const local=cities.map(({id},i)=>tint(...divisionTint(id,i)));
  assert.equal(new Set(local).size,9);
  assert.ok(local.every(color=>color.includes('--paper')));
});

test('区划配色只跟随可见的主要区域，缩放临界处保留上一层级',()=>{
  const province={x:30,y:10,width:36,height:20};
  const view=[0,0,100,55];
  assert.equal(focusScore(province,view,0,false),0);
  assert.equal(focusScore(province,view,.25,false),0);
  assert.ok(focusScore(province,view,.25,true)>0);
  assert.ok(focusScore(province,[5,0,80,42],.25,false)>0);
  assert.equal(focusScore(province,[60,0,80,42],.25,true),0);
  assert.equal(focusScore(province,[0,0,200,100],.25,true),0);
});

test('调色台单色与全局参数同步到地图和民族志图例，重置后恢复默认',()=>{
  const original=PALETTE['neimenggu-caoyuan'];
  const inks={...atlasInks,mint:'#124578'};
  assert.equal(adjustedInk(inks.mint,neutral),inks.mint);
  assert.equal(adjustedInk('#888888',{...neutral,warmth:100}),'#a88c68');
  assert.equal(adjustedInk('#ff0000',{...neutral,hue:60}),'#ffff00');
  try{
    setPalette({inks,tune:{...neutral,jitter:0}});
    assert.ok(overviewColor('world-124').includes(inks.mint));
    assert.ok(PALETTE['neimenggu-caoyuan'].includes(inks.mint));
    assert.equal(divisionTint('',6)[0],inks.mint);
  }finally{setPalette(ceramic);}
  assert.equal(PALETTE['neimenggu-caoyuan'],original);
});

test('狭窄国土可容纳略越界的国名，地方标注保留原边距',()=>{
  const land=(x,y)=>x>=0&&x<30&&y>=0&&y<13;
  assert.ok(findLabelBand(30,13,land,27,4));
  assert.equal(findLabelBand(30,13,land,27),null);
});
test('全站样式限制字体与色值，四个模式互相独立',()=>{
  const draft=normalize({labels:{world:{zh:'url(x)',size:999,spacing:-1}},lines:{division:'none'}});
  assert.equal(draft.labels.world.zh,'zhuan');
  assert.equal(draft.labels.world.size,28);
  assert.equal(draft.labels.world.spacing,0);
  assert.equal(draft.labels.distribution.size,15);
  assert.equal(draft.lines.division,initial.lines.division);
  draft.inks.leaf='#000000';
  assert.notEqual(defaults().inks.leaf,draft.inks.leaf);
});

test('全站默认通过管理员版本接口发布，冲突时保留已有方案',async t=>{
  let row;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    if(options.method==='PUT'){
      assert.equal(url,'/api/admin/section-edits');
      const body=JSON.parse(options.body);
      assert.equal(body.id,'atlas:palette-v1');
      if(body.revision!==(row?.revision||0))return new Response('',{status:409});
      row={revision:body.revision+1,changes:JSON.stringify(body.changes)};
      return Response.json({revision:row.revision});
    }
    return Response.json(row?[row]:[]);
  });
  const next=defaults();
  next.sea='#346d9b';
  next.lines={national:'#693025',division:'#293295',visible:true};
  next.labels.admin.foreign='roman';
  await publishDefault(next);
  assert.deepEqual(await loadDefault(),next);
  row.revision++;
  await assert.rejects(publishDefault(initial),/刷新/);
  assert.deepEqual(defaults(),next);
  row=null;
  await loadDefault();
});

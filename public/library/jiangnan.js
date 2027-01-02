import {note,projectPhoto,projectReference} from './ich/project-citations.js';
import projectImages from './ich/project-images.json' with {type:'json'};
import {ballPaper,clothPapers} from './research-papers.js';
import {settReference} from './sett-references.js';
import {nantongPaper,homespunBooks} from './homespun-books.js';
import {ballFlowers,gradeLabels} from '../experience/plaid/ball-flower.js';
import {lineIcon} from './line-icons.js';
import {patternHeading,plaidTool} from './pattern-heading.js';
export const wovenId='WW-PAT-YARN-DYED';
export const jiangnanId='WW-PAT-CN-JIANGNAN';
const images='/assets/patterns/jiangnan/';


const report='https://www.yynews.com.cn/17006/202305/';
const chongming='https://www.shcm.gov.cn/xwzx/002003/20240530/e4531c36-b417-4ffd-ad3a-cddf3c37375e.html';
const photos='https://export.shobserver.com/wx/detail.do?id=757615';
// Pedal count is documented separately from the number of shafts in a reconstruction.
export const clothTraits=[
  {id:'treadles-2',name:'两脚布',pedals:2},
  {id:'treadles-3',name:'三脚布',pedals:3},
  {id:'treadles-4',name:'四脚布',pedals:4}
];
export function clothFilters(rows){
  const traits=clothTraits.filter(t=>rows.some(r=>r.traits?.includes(t.id)));
  if(!traits.length)return '';
  return `<div class="mp-asset-links cloth-filter" aria-label="按踏板数筛选">${traits.map(t=>`<button class="ap-bookmark-tag" type="button" data-cloth-trait="${t.id}" aria-pressed="false">${t.name}</button>`).join('')}</div>`;
}
export function mountClothFilters(ui,rows){
  const buttons=ui.querySelectorAll('[data-cloth-trait]');
  for(const btn of buttons)btn.onclick=()=>{
    const trait=btn.getAttribute('aria-pressed')==='true'?'':btn.dataset.clothTrait;
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.clothTrait===trait));
    for(const a of ui.querySelectorAll('.ap-pattern-directories a.ap-card,.ap-filter-results a.ap-card')){
      const row=rows.find(r=>(r.href||'#/asset/'+r.id)===a.getAttribute('href'));
      a.hidden=!!trait&&!row?.traits?.includes(trait);
    }
  };
}
export function addJiangnan(add){
  add({id:jiangnanId,title:'江南土布',cover:images+'yuyao.jpg'},wovenId,true);
  add({id:jiangnanId+'-NANTONG',title:'江苏 · 南通土布',cover:images+'three.webp'},jiangnanId,true);
  for(const ball of ballFlowers)add({id:ball.id,title:ball.title,cover:ball.cover,ball},ball.region==='320600'?jiangnanId+'-NANTONG':ball.region==='310151'?jiangnanId+'-CHONGMING':jiangnanId);
  add({id:jiangnanId+'-YUYAO',title:'浙江 · 余姚土布',cover:images+'yuyao.jpg',yuyao:true,traits:clothTraits.map(t=>t.id)},jiangnanId,true);
  add({id:jiangnanId+'-CHONGMING',title:'上海 · 崇明土布',cover:images+'chongming.jpg',cloth:true},jiangnanId,true);
}
// The public site blocks inline style attributes. Set only the expected CSS properties.
export function mountClothProof(root){
  for(const img of root.querySelectorAll('img[data-cloth-align]')){
    img.style.transformOrigin='0 0';
    img.style.objectFit='fill';
    img.style.transform=img.dataset.clothAlign;
  }
  for(const bar of root.querySelectorAll('.cloth-check')){
    const proof=bar.previousElementSibling,photo=proof.querySelector('.cloth-original');
    const range=bar.querySelector('input'),value=bar.querySelector('output');
    const mode=bar.querySelector('select');
    function refresh(){
      const wipe=mode.value==='wipe';
      const pct=range.valueAsNumber;
      photo.style.opacity=wipe?'1':String(pct/100);
      photo.style.mixBlendMode=mode.value==='diff'?'difference':'normal';
      photo.style.clipPath=wipe?'inset(0 '+(100-pct)+'% 0 0)':'none';
      value.textContent=pct+'%';
      range.setAttribute('aria-label',wipe?'原图宽度':'原图透明度');
    }
    mode.onchange=()=>{range.value=mode.value==='diff'?100:50;refresh()};
    range.oninput=refresh;
    proof.onclick=()=>{mode.value='blend';range.value=range.value==='100'?0:100;refresh()};
    refresh();
  }
  for(const yarn of root.querySelectorAll('.cloth-yarn[data-cloth-yarn]')){
    yarn.style.setProperty('--yarn',yarn.dataset.clothYarn);
  }
}
// Invert the photographed axes in field coordinates, keeping the original JPEG intact.
function photoStyle(frame,aspect){
  if(!frame)return '';
  const [iw,ih,x,y,a,b,w,h]=frame,det=1-a*b;
  const shift=[100*(a*y-x)/det/w,100*(b*x-y)/det/h];
  // CSS matrix operates in display pixels. Correct for foreshortening on oblique sample cards.
  const ratio=aspect||w/h;
  const matrix=[iw/w/det,-b*iw/h/det/ratio,-a*ih/w/det*ratio,ih/h/det,0,0];
  return ` data-cloth-align="translate(${shift[0]}%,${shift[1]}%) matrix(${matrix})"`;
}
function clothPlace(id){
  const label=({'330400':'嘉兴市','320600':'南通市','310151':'崇明区'})[id];
  return label?'<a class="ap-bookmark-tag" href="#/region/'+id+'">'+label+'</a>':'';
}
function clothReference(ball){
  if(ball.credit)return `<template data-source-site><div class="rm-toc-site" data-weave-locator="${ball.region}"></div>
    <div class="rm-toc-site"><small>布样照片</small>
    <a class="ich-reference" href="${images+ball.photo}" target="_blank" rel="noopener">
    <img src="${images+ball.photo}" alt="${ball.figure}全图"><strong>${ball.credit}</strong></a>
    <span class="ref-location">用户提供图片、名称与来源号。原帖、拍摄者和拍摄时间待核。</span></div></template>`;
  const card=ball.figure==='A-84';
  const isCM=ball.region==='310151';
  const title=card?'上海崇明':isCM?'上观新闻':'中国工艺美术学会';
  const url=card?'https://sghexport.shobserver.com/html/baijiahao/2024/05/25/1332305.html':
    isCM?photos:'https://www.cnacs.net.cn/19/202509/7463.html';
  const location=card?'样卡':ball.figure==='D-79'?'样本册左下角':isCM?'电子纹样':'图';
  return `<template data-source-site><div class="rm-toc-site" data-weave-locator="${ball.region}"></div>
    <div class="rm-toc-site"><small>${title}</small>
    ${card?`<a href="${images+ball.photo}" target="_blank" rel="noopener"><img style="width:100%" src="${images+ball.photo}" alt="A-84 手写样卡"></a>`:''}
    <a class="rm-site-original" href="${url}" target="_blank" rel="noopener">查看原文</a>
    <span class="ref-location">${location} ${ball.figure}</span></div></template>`;
}
function nantongReference(ball,reference){
  const url=nantongPaper.links.find(([,url])=>url.endsWith('-'+ball.plate+'-l.jpg'))[1];
  return '<template data-source-site><div class="rm-toc-site" data-weave-locator="320600"></div></template>'+
    settReference({record_id:'WW-BIB-'+nantongPaper.key,title:nantongPaper.title,pages:ball.location,url},reference);
}
export function clothStudies(slug,reference){
  const nt=slug===jiangnanId+'-NANTONG';
  if(!nt&&slug!==jiangnanId)return '';
  const refs=homespunBooks.filter(b=>nt?b.id.includes('NANTONG'):b.id.includes('JIANGNAN')||b.id.includes('TUZHIBU'));
  return (nt?'<template data-source-site><div class="rm-toc-site" data-weave-locator="320600"></div></template>':'')+
    studies(nt?'NANTONG':'JIANGNAN',reference)+refs.map(b=>reference?.({record_id:b.id,title:b.title})||'').join('');
}
export function mountGradeKey(root,signal){
  const box=root.querySelector('.cloth-grades');
  if(!box)return;
  const button=box.querySelector('button'),key=button.nextElementSibling;
  let pinned=false;
  function show(open){
    key.hidden=!open;
    button.setAttribute('aria-expanded',String(open));
    if(!open)pinned=false;
  }
  box.onpointerenter=e=>{if(e.pointerType==='mouse')show(true);};
  box.onpointerleave=()=>{if(!pinned)show(false);};
  button.onclick=()=>{pinned=!pinned;show(pinned);};
  box.onfocusout=e=>{if(!box.contains(e.relatedTarget))show(false);};
  document.addEventListener('pointerdown',e=>{if(!box.contains(e.target))show(false);},{signal});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!key.hidden)show(false);},{signal});
}
export function clothHeading(heading){
  return patternHeading(heading,`<div class="cloth-grades">
    <button type="button" class="by-tool" aria-label="配方可信度" aria-controls="cloth-grade-key" aria-expanded="false">${lineIcon('info-circle')}</button>
    <div id="cloth-grade-key" hidden><b>配方可信度</b>
      <dl><dt>A　据实测复原</dt><dd>实测参数、组织图和经纬色序齐全。</dd>
      <dt>B　据样卡复原</dt><dd>工坊样卡或原始织造记录可读。</dd>
      <dt>C　据资料试织</dt><dd>部分参数有据，其余由同类样本推演。</dd>
      <dt>D　据图试配</dt><dd>仅据布样外观估算色带与根数。</dd></dl>
      <p>分级说明配方依据，屏幕用色均为近似色。</p></div></div>`);
}
function trialNotes(ball){
  const d=ball.draft;
  const parameters=ball.tex?`<tr><th>线密度<br>（tex）</th><td>${ball.tex[0]}</td><td>${ball.tex[1]}</td></tr>
    <tr><th>织缩率（%）</th><td>${ball.shrink[0]}</td><td>${ball.shrink[1]}</td></tr>`:'';
  return `<tr><th>${ball.tex?'实测':'试设'}密度<br>（根/cm）</th><td>${d.ends}</td><td>${d.picks}</td></tr>${parameters}
    <tr><th>组织</th><td colspan="2">${ball.key==='modern'?'平纹变化':'平纹'}</td></tr>`;
}
function trialPair(ball,style){
  const label=ball.figure<10?'原布':'试织';
  return `<div class="cloth-pair">
    <figure><img src="${ball.cover}" alt=""><figcaption>数字织样</figcaption></figure>
    <figure><a href="${images+ball.photo}" target="_blank" rel="noopener" aria-label="查看图 ${ball.figure} 所在图版">
    <img src="${images+ball.photo}" alt="论文${label}局部"${style}></a><figcaption>图 ${ball.figure}　${label}</figcaption></figure></div>`;
}
function plumStudy(ball){
  const ref='布样照片 · '+ball.credit;
  const observed='以左幅一朵全红小花为起点，同一行的花横瓣都红，同一列的花竖瓣都红。向右一格换绿竖瓣，向下一格换绿横瓣，右下格便是全绿。格边中央的小色点也随行、列交替。';
  return `<section data-ai-section="${ball.id}:repeat"><h2>蓝格里的四朵梅花</h2>
    <p>${observed}${note(observed,ref,images+ball.photo,'左幅上部，第二至第三列相邻四格')}</p>
    <p>一个完整循环为 2 × 2 格。试配把深蓝粗细条分列在格界两侧。米白地按平纹交错，彩线只在小花和格边显露。色序每两格重复，单格内的显色位置每格重复。</p>
    <p>“梅花”沿用来图名称。试织只模拟正面，两组彩线在花心交织，花心比照片中偏深。根数、密度、穿综与提综均为试设，实际组织和背面走线待核。</p></section>`;
}
export function ballPage({ball},reference){
  const {draft:d}=ball;
  const count=b=>b.reduce((sum,x)=>sum+x.width,0);
  const weft=count(ball.weft),warp=count(ball.warp);
  const nt=ball.region==='320600';
  const ratio=nt?warp*ball.tiles*d.picks/(weft*ball.rows*d.ends):ball.photo&&ball.tiles/ball.rows;
  const style=photoStyle(ball.frame,ratio);
  const sequence=bands=>bands.map(b=>`<span class="cloth-yarn" data-cloth-yarn="${b.color}">${b.width}</span>`).join(' ');
  const source={record_id:'WW-BIB-'+ballPaper.key,title:ballPaper.title,url:ballPaper.fullText+'#page=4',
    pages:`第 41 页图 ${ball.figure}、第 42 页表 2`};
  return `<article data-pattern-browser class="folio-plate">
    ${patternHeading(`<h1>${ball.title}</h1>`,plaidTool(ball.preset))}
    <div class="mp-asset-links"><span class="ap-bookmark-tag">纹样</span>${clothPlace(ball.region)}</div>
    <div class="sett-sheet"><div><button class="cloth-proof" aria-label="切换原图和织样"><img src="${ball.cover}" alt="${ball.title}织样"><span class="cloth-original"><img src="${images}${ball.photo||ball.key+'-ref.jpg'}" alt="原图 ${ball.figure}"${style}></span></button>
      <div class="cloth-check"><select aria-label="对照方式"><option value="blend">叠合</option><option value="wipe">划分</option><option value="diff">差异</option></select><input type="range" aria-label="原图透明度" min="0" max="100" value="0"><output>0%</output></div>
      <small>拖动叠合原图，点图切换。差异图中越暗越接近。</small>
      ${nt?trialPair(ball,style):''}</div>
      <section data-ai-section="${ball.id}:draft"><h2>经纬配方</h2>
      <table class="cloth-table"><thead><tr><th scope="col">${ball.grade}　${gradeLabels[ball.grade]}</th><th scope="col">经线</th><th scope="col">纬线</th></tr></thead>
      <tbody><tr><th scope="row">${ball.tiles?'色序（根）':'纱色'}</th><td>${ball.tiles?sequence(ball.warp):ball.key==='pointed'?'蓝、白':'蓝'}</td><td>${ball.tiles?sequence(ball.weft):ball.key==='pointed'?'红':'白'}</td></tr>
      <tr><th scope="row">一循环</th><td>${warp} 根</td><td>${weft} 梭</td></tr>
      ${ball.credit?'<tr><th scope="row">组织试设</th><td colspan="2">平纹地，局部显色</td></tr>':nt?trialNotes(ball):ball.tiles?'<tr><th scope="row">组织</th><td colspan="2">平纹</td></tr>':`<tr><th scope="row">密度（根/cm）</th><td>${d.ends}</td><td>${d.picks}</td></tr>`}</tbody></table>
      ${nt?`<h3>图 ${ball.figure}　${ball.figure<10?'原布':'试织'}对照</h3><p>${ball.note}</p>
      <details><summary>上机推演</summary><p>两综直提，色序按图版从左到右、从上到下读。综号自 1 起算。</p>
      <p>穿综　${d.threading.map(i=>i+1).join(' ')}</p><p>提综　${d.treadling.join(' ')}</p>
      ${ball.key==='three'?'<p>表 1、2 所列五组纬线长度均值为 22.04 cm，刊表均值栏作 20.04 cm。线密度沿用表 3 刊值。</p>':''}</details>`:''}
      ${ball.figure==='A-84'?'<p>样卡记一组色序，合计 44 根。经纬暂按同序试织。</p>':''}
      </section></div>
    ${ball.credit?plumStudy(ball):''}
    ${nt?nantongReference(ball,reference):ball.tiles?clothReference(ball):settReference(source,reference)}
    </article>`;
}
function studies(area,reference){
  return clothPapers.filter(r=>r.area===area).map(r=>reference?.({record_id:'WW-BIB-'+r.key,title:r.title})||'').join('');
}
export function chongmingPage(row,reference,card){
  const quoted=(text,part)=>text+note(text,'崇明区人民政府《崇明土布数据库正在建立——记录“经纬间的美好”》',chongming,'2024-05-30，'+part);
  const excerpt='就拿最普遍的“芦扉花”纹样来说，其取材于岛上常见的芦苇，基础纹样是三横三纵，几何图案简洁又美观。';
  return `<article data-pattern-browser class="folio-plate"><h1>崇明土布</h1>
    <div class="mp-asset-links"><a class="ap-bookmark-tag" href="#/region/310000">上海市</a><a class="ap-bookmark-tag" href="#/region/310151">崇明区</a></div>
    <template data-source-site><div class="rm-toc-site" data-weave-locator="310151"></div></template>
    ${studies('CHONGMING',reference)}
    <section data-ai-section="${row.id}:recipes"><h2>经纬配方</h2>
      <div class="lr-masonry ap-filter-results">${row.children.map(n=>card(n)).join('')}</div>
    </section>
    ${projectPhoto({src:row.cover,caption:'木棉花开工坊的二页综纹样本',site:'上观新闻',title:'织土布只能靠口传心授？上海崇明，两位“淡人”为土布打造纹样数据库',url:photos,date:'2024-06-05'})}
    <section data-ai-section="${row.id}:samples" data-content-origin="original"><h2>二页综纹样本</h2>
    <p>${quoted(excerpt,'芦扉花')}</p><p>${quoted('“桂花芦扉花”土布，融合了桂花、芦扉花两种纹样，使用了红、白、芷青三种颜色的棉线。','桂花芦扉花')}</p></section></article>`;
}
const weaves=[
  ['两脚布','不像两脚布一天可以织十多尺，三脚布一天最多织四五尺。',3],
  ['三脚布','有时一只脚要同时踩住两块脚踏板。',3],
  ['四脚布','四脚布中的四脚是指需要用到织布机的四个踏板，四脚布的花纹都是斜纹，所以四脚布也被称为斜纹布。',4]
];
function source(text,key){
  const [name,path]=key===3?['潘爱芬：潜心研究织就“三脚布”','515390']:['小曹娥镇非遗传承出新成果：“四脚布”重新面世','505916'];
  return note(text,'余姚新闻网《'+name+'》',report+'t20230518_'+path+'.shtml','2022-11-30，'+(text.startsWith('不像')?'织造进度':text.startsWith('一个')?'桂花纹':'踏板'));
}
export function yuyaoPage(row,reference){
  const quote='一个个蓝色方格和黑底白色方格井然有序，蓝色方格中还有黄蓝相间的小方格，形成了精巧美丽的桂花纹样。';
  return `<article data-pattern-browser class="folio-plate"><h1>余姚土布</h1>
    <div class="mp-asset-links"><a class="ap-bookmark-tag" href="#/region/330000">浙江省</a><a class="ap-bookmark-tag" href="#/region/330200">宁波市</a><a class="ap-bookmark-tag" href="#/region/330281">余姚市</a><a class="ap-bookmark-tag" href="#/region/330281102">小曹娥镇</a><a class="ap-bookmark-tag" href="#/region/330281102203">朗海村</a></div>
    <template data-source-site><div class="rm-toc-site" data-weave-locator="330281102"></div></template>
    ${studies('YUYAO',reference)}
    ${projectReference('14478','传统棉纺织技艺（余姚土布制作技艺）','Ⅷ-100')}
    ${projectPhoto(projectImages['14478'])}
    <section data-ai-section="${row.id}:weaves" data-content-origin="original"><h2>织法与布样</h2>
    <table class="cloth-table"><thead><tr><th scope="col">织法</th><th scope="col">踏板数</th><th scope="col">织造记录</th></tr></thead><tbody>
    ${weaves.map(([name,text,key],i)=>`<tr><th scope="row">${name}</th><td>${clothTraits[i].pedals}</td><td>${text+source(text,key)}</td></tr>`).join('')}
    </tbody></table><p>桂花纹三脚布　${quote}${source(quote,3)}</p></section></article>`;
}

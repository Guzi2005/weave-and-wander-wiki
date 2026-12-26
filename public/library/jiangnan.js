import {ballFlowers,ballSource} from '../experience/plaid/ball-flower.js';
import {patternHeading,plaidTool} from './pattern-heading.js';
export const wovenId='WW-PAT-YARN-DYED';
export const jiangnanId='WW-PAT-CN-JIANGNAN';
const images='/assets/patterns/jiangnan/';
const yuyao='#/research/techniques/china/14478';
const archive='https://www.ihningbo.cn/';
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
  return `<div class="mp-asset-links" aria-label="按踏板数筛选">${traits.map(t=>`<button class="ap-bookmark-tag" type="button" data-cloth-trait="${t.id}" aria-pressed="false">${t.name}</button>`).join('')}</div>`;
}
export function mountClothFilters(ui,rows){
  const buttons=ui.querySelectorAll('[data-cloth-trait]');
  for(const btn of buttons)btn.onclick=()=>{
    const trait=btn.getAttribute('aria-pressed')==='true'?'':btn.dataset.clothTrait;
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.clothTrait===trait));
    for(const a of ui.querySelectorAll('.ap-filter-results a.ap-card')){
      const row=rows.find(r=>(r.href||'#/asset/'+r.id)===a.getAttribute('href'));
      a.hidden=!!trait&&!row?.traits?.includes(trait);
    }
  };
}
export function addJiangnan(add){
  add({id:jiangnanId,title:'江南土布',cover:images+'yuyao.jpg'},wovenId,true);
  for(const ball of ballFlowers)add({id:ball.id,title:ball.title,cover:ball.cover,ball},jiangnanId);
  add({id:jiangnanId+'-YUYAO',title:'浙江 · 余姚土布',cover:images+'yuyao.jpg',href:yuyao,traits:clothTraits.map(t=>t.id)},jiangnanId);
  add({id:jiangnanId+'-CHONGMING',title:'上海 · 崇明土布',cover:images+'chongming.jpg',cloth:true},jiangnanId);
}
const external=(url,title)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a>`;
export function ballPage({ball}){
  const {draft:d}=ball;
  const count=b=>b.reduce((sum,x)=>sum+x.width,0);
  const weft=count(ball.weft),warp=count(ball.warp);
  return `<article data-pattern-browser class="folio-plate">
    ${patternHeading(`<h1>${ball.title}</h1>`,plaidTool(ball.preset))}
    <div class="sett-sheet"><img src="${ball.cover}" alt="${ball.title}完整循环">
      <section data-ai-section="${ball.id}:draft"><h2>经纬配方</h2>
      <p>江南　据图复原</p>
      <p>经线 ${warp} 根　经密 ${d.ends} 根／厘米<br>纬线 ${weft} 梭　纬密 ${d.picks} 根／厘米</p>
      <p>${ball.key==='pointed'?'蓝白色经与红纬交织，山形斜纹分九层换向。':'蓝经与白纬交织，四种斜纹交替构成大小相间的方格。'}</p>
      <p>据邓璐瑶等《江南色织土布组织结构变化规律研究》图 ${ball.figure}、表 2 复原。纱色近似，穿综和踏序为推演方案。样本的具体采集地未标明。</p>
      </section></div>
    <template data-source-site><div class="rm-toc-site"><small>产业用纺织品　2024 年第 5 期<br>第 41–42 页</small><a class="rm-site-original" href="${ballSource}" target="_blank" rel="noopener noreferrer">查看原文</a></div></template>
    </article>`;
}
export function chongmingPage(row){
  return `<article data-pattern-browser class="folio-plate"><h1>崇明土布</h1>
    <div class="mp-asset-links"><a class="ap-bookmark-tag" href="#/region/310000">上海市</a><a class="ap-bookmark-tag" href="#/region/310151">崇明区</a></div>
    <template data-source-site><div class="rm-toc-site" data-weave-locator="310151"></div></template>
    <figure class="cloth-figure"><img src="${row.cover}" alt="崇明土布实样与手写的经纬配色记录"><figcaption>木棉花开工坊的二页综纹样本　${external(photos,'上观新闻')}</figcaption></figure>
    <section data-ai-section="${row.id}:samples"><h2>二页综纹样本</h2>
    <p>宋荣耀团队把布样和逐根清点的经纬记录放在一起，按色序和根数录入织造软件。2024 年崇明区公布的进度为六百余种二页综纹样。</p>
    <h3>芦扉花</h3><p>纹样取意于芦席，基本图形由三横三纵构成。</p>
    <h3>桂花芦扉花</h3><p>桂花与芦扉花组合，棉线有红、白、芷青三色。公开记录只刊出部分色序，尚不能据此还原完整循环。</p>
    <template data-source-site><div class="rm-toc-site"><small>崇明区人民政府　2024-05-30</small><a class="rm-site-original" href="${chongming}" target="_blank" rel="noopener noreferrer">查看原文</a></div></template></section></article>`;
}

export function yuyaoSection(el){
  const intro=el('section',{'data-ai-section':'ich-14478:weaves'},[el('h2',{text:'织法与布样'})]);
  const figure=el('figure',{class:'cloth-figure'},[el('img',{src:images+'yuyao.jpg',alt:'余姚土布织造，织机上排列着多色经线'})]);
  const caption=el('figcaption',{text:'宁波市非物质文化遗产网　'});
  const cite=(url,title)=>el('a',{href:url,text:title,target:'_blank',rel:'noopener noreferrer'});
  caption.append(cite(archive+'directory/show/32','国家级项目图录'),'　',cite(archive+'directory/show/119','省级项目图录'));
  figure.append(caption);
  intro.append(el('div',{class:'mp-asset-links'},['330000','330200','330281'].map((id,i)=>el('a',{class:'ap-bookmark-tag',href:'#/region/'+id,text:['浙江省','宁波市','余姚市'][i]}))));
  intro.append(figure,el('p',{text:'小曹娥镇的织布人按织机所用脚踏板的数量区分织法。格子、条子和桂花等名称描述布面花样，可与织法合用。当地日用土布中，格子布常用于衣裙，条子布常用于裤装。'}));
  const tags=el('nav',{class:'mp-asset-links','aria-label':'织法标签'});
  intro.append(tags);
  for(const [name,text] of [
    ['两脚布','两块踏板交替控制经线。'],
    ['三脚布','潘爱芬复织的桂花纹三脚布，蓝格与黑底白格相间，蓝格内又有黄蓝小格。织造时部分梭次需要同时踩下两块踏板。'],
    ['四脚布','小曹娥镇余姚土布展示馆曾组织复织斜纹四脚布。除经线排列外，投梭时还要按花色更换梭子。']
  ]){
    const trait=clothTraits.find(t=>t.name===name);
    const heading=el('h3',{text:name,'data-trait':trait.id});
    const button=el('button',{class:'ap-bookmark-tag',type:'button',text:name});
    button.onclick=()=>heading.scrollIntoView({block:'center',behavior:'smooth'});
    tags.append(button);
    intro.append(heading,el('p',{text}));
  }
  intro.append(el('p',{},[el('a',{href:'#/asset/'+jiangnanId,class:'ap-bookmark-tag',text:'江南土布'})]));
  const sources=el('details',{},[el('summary',{text:'织造记录'})]);
  for(const [name,url] of [['王桂凤与余姚土布',archive+'news/show/2353'],['潘爱芬复织三脚布',report+'t20230518_515390.shtml'],['小曹娥镇复织四脚布',report+'t20230518_505916.shtml']])sources.append(el('p',{},[cite(url,name)]));
  const locator=el('template',{'data-source-site':''});
  locator.content.append(el('div',{class:'rm-toc-site','data-weave-locator':'330281'}));
  intro.append(sources,locator);
  return intro;
}

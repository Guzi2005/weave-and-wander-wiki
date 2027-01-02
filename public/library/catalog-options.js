import {catalogRoute} from './catalog-links.js';
// 候选名称沿用本站著录栏用词。标识符与网页关联由档案自身提供。
const common='原名 异名 题名 语言 类别 年代 地区 民族 文化 关联机构 主题词 来源 来源题名 原图号 拍摄日期 摄影 影像权利 备注';
const profiles={
  object:'馆方题名 收藏机构 入藏编号 所属收藏 馆方分类 制作者 产地 使用地 采集地 材质 技法 尺寸 数量 入藏来源 采集者 捐赠人 展厅 图注 图像尺寸 图像许可',
  node:'原名 地域 年代 馆藏 编号 尺寸 材质与技法 服饰类别 用途 佩戴方式 制作者 所据档案 证据状态',
  book:'中文书名 外文书名 副标题 著者 责任者 编著 主编 编者 译者 绘者 摄影 版次 出版地 出版社 出版年 出版日期 ISBN 统一书号 丛书 册次 页数 开本 装帧 印刷 印数 定价 文献类型',
  paper:'原题名 译题 作者 期刊 所属出版物 出版者 发表日期 卷 期 页码 DOI ISSN 文献类型 正文语种 关键词',
  research:'原名 异名 机构类型 所属机构 成立时间 所在地 馆址 主办机构 举办地点 展期 开放时间 运营机构 网站名称',
  region:'原名 行政区类型 所属地区 上级行政区 驻地 地理坐标 面积 人口 统计年份 官方语言'
};
const aliases={
  收藏机构:'馆藏 博物馆 repository',入藏编号:'馆藏号 藏品号 accession',制作者:'创作者 maker',材质:'材料 面料 material',技法:'工艺 technique',
  尺寸:'大小 dimensions',年代:'年代 时间 date',地区:'地域 地点 place',影像权利:'版权 许可 rights',出版年:'出版时间 year',出版社:'出版者 publisher',
  著者:'作者 creator author',题名:'名称 title',语言:'语种 language',主题词:'关键词 subject',ISBN:'国际标准书号',来源:'出处 source'
};
const fold=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
// 兼容旧模板中的标准徽标，保护整行，包括徽标旁的概念名称。
export const standardValue=dd=>dd?.matches('dd')&&(
  dd.matches('.ref-topics,[data-standard-value]')||
  !!dd.querySelector('.archive-badge,.archive-permalink,a[href^="#/research/standards/"]')
);
export const managed=label=>/^(档案编号|档案号|本地标识|站内代码|区划代码|行政区划代码|县代码|标准号|名录编号|国家名录编号|gb\/t3304-1991|glottocode|iso639-3|wikidata|gettyaat|wns登记号|页面地址|修订号|id)$/.test(fold(label));
const equivalent=new Map(Object.entries({作者:'著者',馆藏:'收藏机构',地域:'地区',出版者:'出版社',语种:'语言',正文语种:'语言',关键词:'主题词',材料:'材质'}));
const key=s=>equivalent.get(fold(s))||fold(s);
export function hasField(names,name){return names.some(other=>key(other)===key(name));}
export function fieldOptions(profile,query,used=[]){
  const skip=new Set(used.map(key)),q=fold(query);
  const names=(profiles[profile]+' '+common).split(' ');
  return names.filter(name=>{
    const k=key(name);
    if(skip.has(k))return false;
    skip.add(k);
    return fold(name+' '+k+' '+(aliases[name]||aliases[k]||'')).includes(q);
  })
    .sort((a,b)=>Number(fold(b).startsWith(q))-Number(fold(a).startsWith(q)));
}

let data,values,targets;
const catalogEvents=new EventTarget();
const kinds=new Map([
  ['机构','机构 收藏机构 责任机构 关联机构 所属机构 主办机构 运营机构 上级机构 合作机构 收藏单位 馆藏机构 博物馆 所藏机构 出版社 出版机构'],
  ['地区','地区 区域 所属地区 所属地域 地点 地名 国家 国家与地区 产地 出土地 使用地 拍摄地 采集地 所在地 出版地 发行地 举办地点 上级行政区 驻地 馆址 来源地'],
  ['民族','民族 族群 文化 所属民族 支系 相关民族 涉及民族 民族支系'],
  ['材质','材质 材料 面料'],['技法','技法 工艺 技艺'],['主题词','主题词 关键词 材质与技法'],
  ['服饰类别','服饰类别 服装 部件 饰物'],['纹样','纹样 纹饰 图案'],['工具','工具'],['人物','著者 作者 人物 责任者'],
  ['站点','网站名称 站点 网站 来源站点'],['来源','来源 所据档案 参考文献 著录出处']
].flatMap(([type,names])=>names.split(' ').map(s=>[key(s),type])));

export function valueChoices(label,query,current='',excluded=new Set()){
  const q=fold(query),type=kinds.get(key(label));
  const list=targets?.get(type);
  const hits=[],seen=new Set();
  if(list)for(const item of list.values()){
    const name=item.normalized;
    if(q&&!name.includes(q)&&!item.search.includes(q))continue;
    seen.add(name);
    if(catalogRoute(item.href)===catalogRoute(current)||excluded.has(catalogRoute(item.href)))continue;
    hits.push({...item,rank:name===q?0:name.startsWith(q)?1:name.includes(q)?2:3});
    if(!q&&hits.length===30)break;
  }
  const result=hits.sort((a,b)=>a.rank-b.rank).slice(0,30);
  const ambiguous=result.filter(item=>result.some(x=>x!==item&&x.text===item.text&&x.detail===item.detail));
  for(const item of ambiguous)item.detail+=' · '+decodeURIComponent(item.href.split('/').pop());
  for(const v of valueOptions(label,query)){
    if(result.length>=30)break;
    if(!seen.has(fold(v)))result.push({text:v});
  }
  return result;
}
export const supportsLinks=label=>kinds.has(key(label));
export function catalogData(records,resources,groups){
  targets=groups;
  for(const list of groups?.values()||[])for(const item of list.values()){
    item.normalized=fold(item.text);
    item.search=fold([item.detail,item.aliases].join(' '));
  }
  data={records,resources};values=null;
  catalogEvents.dispatchEvent(new Event('ready'));
}
function options(){
  if(values)return values;
  values=new Map();
  function add(label,value){
    if(typeof value!=='string'||!value.trim()||value.length>95||/[\n<>]/.test(value))return;
    const k=key(label);
    if(!values.has(k))values.set(k,new Set());
    values.get(k).add(value.trim());
  }
  for(const name of '平装 精装 线装 胶装 骑马订'.split(' '))add('装帧',name);
  for(const name of '中文 英语 俄语 日语 法语 德语 西班牙语 意大利语'.split(' '))add('语言',name);
  for(const name of '图书 论文 期刊论文 学位论文 会议论文 研究报告 图录 画册'.split(' '))add('文献类型',name);
  for(const name of '棉 麻 丝 羊毛 皮革 木 玻璃 银 金 铜'.split(' '))add('材质',name);
  for(const {kind,title,institutionType} of data?.resources||[]){
    if(kind==='institutions'){
      for(const k of ['收藏机构','主办机构','所属机构','运营机构'])add(k,title);
      add('机构类型',institutionType);
    }else if(kind==='websites')add('网站名称',title);
    add('来源',title);
  }
  for(const r of data?.records||[]){
    const o=r.museumObject||{},s=r.source||{};
    for(const [k,v] of Object.entries({收藏机构:o.repository,所属收藏:o.department,类别:o.type,制作者:o.maker,年代:r.date_text,材质:o.material,技法:o.technique,
      地区:s.regionLabel||r.place,产地:r.place,使用地:o.usePlace,出版社:s.publisher,出版地:s.place,著者:s.author,来源:s.site,文化:r.culture?.text}))add(k,v);
    if(r.bookFormat||s.publisher||r.category==='图书'||String(r.collection_id).includes('book'))for(const line of String(r.notes||'').split('\n')){
      const m=/^(出版社|出版地|主编|译者|著者|丛书|装帧|编者)[：:](.+)$/.exec(line);
      if(m)add(m[1],m[2]);
    }
  }
  return values;
}
export function valueOptions(label,query){
  const q=fold(query),list=options().get(key(label));
  return [...(list||[])].filter(v=>fold(v)!==q&&fold(v).includes(q))
    .sort((a,b)=>Number(fold(b).startsWith(q))-Number(fold(a).startsWith(q))).slice(0,30);
}

// 单个弹层跟随当前栏，脱离侧栏滚动容器；输入法确认字词时不接管方向键和回车。
let sequence=0;
export function catalogMenu(){
  const menu=document.createElement('div'),abort=new AbortController(),opts={signal:abort.signal};
  menu.className='catalog-options';menu.id='catalog-options-'+(++sequence);menu.setAttribute('role','listbox');
  let current,index,choices;
  function close(){
    current?.setAttribute('aria-expanded','false');
    current?.removeAttribute('aria-activedescendant');current=null;menu.remove();
  }
  function position(){
    if(!current?.isConnected)return close();
    const rect=current.getBoundingClientRect(),below=innerHeight-rect.bottom-10;
    const above=below<185&&rect.top>below;
    menu.style.width=Math.min(innerWidth-16,Math.max(248,Math.min(350,rect.width)))+'px';
    menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,rect.left))+'px';
    menu.style.maxHeight=Math.max(48,Math.min(272,above?rect.top-12:below))+'px';
    menu.style.top=(above?rect.top-5-menu.offsetHeight:rect.bottom+5)+'px';
  }
  menu.onmousedown=e=>e.preventDefault();
  window.addEventListener('resize',position,opts);
  window.addEventListener('scroll',e=>{if(current&&e.target!==menu)position()},{capture:true,...opts});
  function bind(input,list,pick,label){
    input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',menu.id);
    input.setAttribute('aria-expanded','false');input.autocomplete='off';
    function choose(i){const value=choices[i];close();pick(value);}
    function show(){
      close();choices=list();
      if(!choices.length)return;
      index=-1;current=input;input.setAttribute('aria-expanded','true');
      menu.setAttribute('aria-label',label);
      menu.replaceChildren(...choices.map((name,i)=>{
        const b=document.createElement('button');
        b.type='button';b.tabIndex=-1;b.id=menu.id+'-'+i;b.setAttribute('role','option');
        b.textContent=name.text||name;
        if(name.href){
          const note=document.createElement('span');
          note.textContent=name.detail;b.title=name.href;b.dataset.target=name.href;b.append(note);
        }
        b.onclick=()=>choose(i);
        return b;
      }));
      document.body.append(menu);position();
    }
    input.addEventListener('focus',show,opts);
    catalogEvents.addEventListener('ready',()=>{
      if(document.activeElement===input&&input.isConnected)show();
    },opts);
    input.addEventListener('click',()=>{if(current!==input)show()},opts);
    input.addEventListener('input',show,opts);
    input.addEventListener('blur',()=>{if(current===input)close()},opts);
    input.addEventListener('keydown',e=>{
      if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
      if(e.key==='ArrowDown'&&!current)show();
      if(current!==input)return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        index=(index<0?(e.key==='ArrowDown'?0:choices.length-1):index+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length;
        const item=menu.children[index];
        for(const b of menu.children)b.setAttribute('aria-selected',String(b===item));
        input.setAttribute('aria-activedescendant',item.id);item.scrollIntoView({block:'nearest'});
      }else if(e.key==='Enter'&&index>=0)choose(index);
      else if(e.key==='Escape')close();
      else return;
      e.preventDefault();e.stopImmediatePropagation();
    },{...opts,capture:true});
  }
  return {bind,close,dispose(){close();abort.abort()}};
}

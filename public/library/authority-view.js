import {breadcrumb} from './breadcrumb.js';
import {codeColor} from './archive-badge.js';
import {GB_ETHNIC} from '../tag-presets.js';
import {authority,relatedAuthorities,gbSource} from './authority.js';

export function mountAuthority(root,row){
  if(!row||root.querySelector('[data-authority]'))return;
  const heading=root.querySelector('h1');
  if(!heading)return;
  const current=root.querySelector('dl.ich-facts');
  const facts=current||document.createElement('dl');
  facts.classList.add('ich-facts');
  facts.dataset.authority=row.id;
  const pairs=new Map();
  function link(label,text,href){
    const anchor=document.createElement('a');
    anchor.textContent=text;
    anchor.href=href;
    if(!href.startsWith('#')){
      anchor.target='_blank';
      anchor.rel='noreferrer';
    }
    if(!pairs.has(label)){
      const term=document.createElement('dt'),value=document.createElement('dd');
      term.textContent=label;
      facts.append(term,value);
      pairs.set(label,value);
    }
    const value=pairs.get(label);
    if(value.childNodes.length)value.append('　');
    value.append(anchor);
  }
  link('档案编号',row.code,'#/id/'+row.code);
  for(const ref of row.refs){
    if(ref.system==='GB'||ref.system==='GBalpha')link('GB/T 3304-1991',ref.value,ref.url);
    else link(ref.relation,ref.label+' '+ref.value,ref.url);
  }
  for(const other of relatedAuthorities(row))link('相关'+other.kind,other.name,other.href);
  if(!current)(heading.closest('.region-cover')||root.querySelector('.rm-lead,.mp-topic-lead')||heading).after(facts);
}
export function renderLanguage(view,el,row){
  const page=el('article',{class:'metadata-guide'},[
    el('a',{href:'#/research/metadata?section=authority',text:'元数据著录规范'}),
    el('h1',{text:row.name}),el('p',{text:row.native})
  ]);
  view.replaceChildren(page);
  document.title=row.name+' · W&W Wiki';
  mountAuthority(page,row);
}

export function renderGbStandard(view,el,code){
  const number='GB/T 3304-1991';
  const phrases=['中国各民族名称的','罗马字母','拼写法和代码'];
  const search=el('button',{type:'button',text:'检索','aria-expanded':'false','aria-controls':'gb-search'});
  const input=el('input',{id:'gb-search',type:'search',placeholder:'民族名称、数字码或字母码','aria-label':'检索民族代码',hidden:''});
  const count=el('span',{'aria-live':'polite'});
  const list=el('div',{class:'gb-list',tabindex:'0','aria-label':'民族代码列表',role:'region'});
  const badge=text=>el('code',{class:'archive-badge '+codeColor(text,'GBT3304'),text});
  const rows=GB_ETHNIC.map(([num,alpha,name])=>{
    const item=el('a',{href:authority('ethnic-'+num).href},[badge(num),badge(alpha),name]);
    if([num,alpha].includes(code?.toUpperCase()))item.setAttribute('aria-current','true');
    list.append(item);
    return {item,text:[num,alpha,name].join(' ')};
  });
  function filter(){
    const q=input.value.trim().toUpperCase();
    for(const {item,text} of rows)item.hidden=!text.includes(q);
    const matches=rows.filter(r=>!r.item.hidden).length;
    count.textContent=matches?matches+' 项':'无匹配';
    list.scrollTop=0;
  }
  search.onclick=()=>{
    input.hidden=!input.hidden;
    search.setAttribute('aria-expanded',String(!input.hidden));
    search.textContent=input.hidden?'检索':'收起';
    if(input.hidden){input.value='';filter();search.focus();}
    else input.focus();
  };
  input.oninput=filter;
  input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();search.click();}};
  filter();
  const facts=el('dl',{class:'ich-facts'},[
    ['标准号',number],['发布日期','1991-08-30'],['实施日期','1992-04-01'],
    ['标准原文',el('a',{href:gbSource,target:'_blank',rel:'noopener',text:'国家标准全文公开系统 ↗'})]
  ].flatMap(([key,value])=>[el('dt',{text:key}),el('dd',{},value)]));
  view.replaceChildren(el('div',{class:'gb-standard'},[
    el('article',{class:'rm-article'},[
      breadcrumb(el,['研究资料','#/research'],['元数据著录规范','#/research/metadata?section=authority'],number),
      el('div',{class:'ap-detail-heading'},[el('div',{class:'ap-title-row'},[el('h1',{},phrases.map(text=>el('span',{text})))])]),facts,
      el('section',{'data-ai-section':'gbt3304-1991:scope'},[el('h2',{text:'编码方案'}),
        el('p',{text:'该标准规定中国各民族名称的罗马字母拼写法和代码。本站收录 56 个民族的两位数字代码和双字母代码。'}),
        el('div',{class:'entry-example',role:'note'},[
          el('strong',{text:'示例'}),'蒙古族的数字码为 ',badge('02'),'，字母码为 ',badge('MG'),'。'
        ]),
        el('p',{text:'民族条目同时列出两种代码。支系另设档案编号，历史分布图沿用 GREG 的族群编号。'})])]),
    el('aside',{'aria-label':'民族代码表'},[el('header',{},[el('h2',{text:'民族代码'}),count,search]),input,list])
  ]));
  const current=list.querySelector('[aria-current]');
  if(current)list.scrollTop=current.offsetTop-(list.clientHeight-current.offsetHeight)/2;
  document.title=number+' '+phrases.join('')+' · W&W Wiki';
}

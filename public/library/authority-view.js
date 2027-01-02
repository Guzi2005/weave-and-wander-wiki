import {lineIcon} from './line-icons.js';
import {wikiNames} from './authority-data.js';
import {systems,relations,systemHref,subjectRoles} from './authority-systems.js';
import {register} from './authority-register.js';
import wnsRecords from './stamps/wns-records.json' with {type:'json'};
import {stamps} from './stamps/catalog.js';
import {breadcrumb} from './breadcrumb.js';
import {codeColor} from './archive-badge.js';
import {GB_ETHNIC} from '../tag-presets.js';
import {catalogTerms,authority,relatedAuthorities,gbSource} from './authority.js';

const subjectLabels=new Map([authority('knotting'),...catalogTerms].flatMap(t=>
  t.refs.filter(r=>r.system==='AAT'||r.system==='Wikidata').map(r=>[r.url,t.name])));
function subjectSource(row,ref){
  const basis=row.subjectEvidence?.[ref.url];
  if(!basis)return '';
  if(basis.startsWith('national:'))return basis.slice(9);
  if(basis.includes('/'))return 'Wikidata P10221　'+basis;
  if(basis==='text')return 'UNESCO 项目介绍';
  if(basis.startsWith('Q'))return '关联概念　'+basis;
  return 'UNESCO 主题词　'+basis;
}
export function mountSubjects(root,row){
  if(!row?.subject||root.querySelector('[data-authority]'))return;
  const facts=root.querySelector('dl.ich-facts');
  if(!facts)return;
  facts.dataset.authority=row.id;
  const groups=new Map();
  for(const r of row.refs){
    if(r.status!=='verified')continue;
    const role=r.role||'规范词';
    if(!groups.has(role))groups.set(role,new Map());
    const concepts=groups.get(role);
    const direct=row.subjectEvidence?.[r.url]?.includes('/');
    const name=subjectLabels.get(r.url)||(direct?'':r.original);
    const label=(r.relation==='related'?'':relations[r.relation]+'　')+name;
    if(!concepts.has(label))concepts.set(label,[]);
    concepts.get(label).push(r);
  }
  for(const role of [...subjectRoles,'规范词']){
    if(!groups.has(role))continue;
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=role;dd.className='ref-topics';
    for(const [label,refs] of groups.get(role)){
      const group=document.createElement('span');
      group.textContent=label;
      for(const r of refs){
        const a=document.createElement('a');
        a.href=r.url;
        a.className='archive-badge '+codeColor(r.value,systems[r.system].badge);
        a.textContent=systems[r.system].badge+' '+r.value;
        a.title=[r.label+'　'+r.original+'（'+relations[r.relation]+'）',subjectSource(row,r)].filter(Boolean).join('\n');
        group.append(a);
      }
      dd.append(group);
    }
    facts.append(dt,dd);
  }
}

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
      value.dataset.standardValue='';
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
    else if(ref.status==='verified')link(relations[ref.relation],ref.label+' '+ref.value,ref.url);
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

function codeList(el,id,title,placeholder,entries){
  const search=el('button',{type:'button',text:'检索','aria-expanded':'false','aria-controls':id});
  const input=el('input',{id,type:'search',placeholder,'aria-label':'检索'+title,hidden:''});
  const count=el('span',{'aria-live':'polite'});
  const list=el('div',{class:'gb-list',tabindex:'0','aria-label':title+'列表',role:'region'});
  const rows=entries.map(({href,current,children,text})=>{
    const item=el('a',{href},children);
    if(current)item.setAttribute('aria-current','true');
    list.append(item);
    return {item,text:text.toUpperCase()};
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
  return el('aside',{'aria-label':title+'表'},[el('header',{},[el('h2',{text:title}),count,search]),input,list]);
}

export function renderGbStandard(view,el,code){
  const number='GB/T 3304-1991';
  const phrases=['中国各民族名称的','罗马字母','拼写法和代码'];
  const badge=text=>el('code',{class:'archive-badge '+codeColor(text,'GBT3304'),text});
  const sidebar=codeList(el,'gb-search','民族代码','民族名称、数字码或字母码',
    GB_ETHNIC.map(([num,alpha,name])=>({href:authority('ethnic-'+num).href,current:[num,alpha].includes(code?.toUpperCase()),
      children:[badge(num),badge(alpha),name],text:[num,alpha,name].join(' ')})));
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
    sidebar
  ]));
  const list=sidebar.querySelector('.gb-list');
  const current=list.querySelector('[aria-current]');
  if(current)list.scrollTop=current.offsetTop-(list.clientHeight-current.offsetHeight)/2;
  document.title=number+' '+phrases.join('')+' · W&W Wiki';
}

const normalizeWns=value=>value.normalize('NFKC').trim().toUpperCase();
export function matchWns(number,text,[prefix,serial,year,words]){
  if(!number.startsWith(prefix)||!number.slice(6).startsWith(year))return false;
  if(serial&&(!/^\d{1,3}$/.test(serial)||number.slice(2,5)!==serial.padStart(3,'0')))return false;
  return words.split(/\s+/).every(term=>text.includes(term));
}
function wnsList(el,records,code,badge){
  const fields=['字母代码','登记序号','发行年份','题目、登记号或本国目录号'].map((name,i)=>
    el('input',{type:'search',placeholder:name,'aria-label':name,id:i===3?'wns-search':'wns-filter-'+i,
      inputmode:i===1||i===2?'numeric':'text',autocomplete:'off'}));
  const reset=el('button',{type:'button',text:'清空'});
  const count=el('span',{'aria-live':'polite'});
  const list=el('div',{class:'gb-list',tabindex:'0',role:'region','aria-label':'本站登记号列表'});
  const rows=records.map(({number,s})=>{
    const item=el('a',{href:s.href},[badge(number),s.title]);
    if(number===code?.toUpperCase())item.setAttribute('aria-current','true');
    list.append(item);
    return {item,number,text:normalizeWns([number,s.title,s.original,s.number,s.group.title,s.group.country,
      s.place,wnsRecords[number]?.Subject,...s.names.map(n=>n.text)].join(' '))};
  });
  function filter(){
    const query=fields.map(field=>normalizeWns(field.value));
    let total=0;
    for(const {number,text,item} of rows){
      item.hidden=!matchWns(number,text,query);
      if(!item.hidden)total++;
    }
    count.textContent=total+' 项';
    list.scrollTop=0;
  }
  reset.onclick=()=>{for(const field of fields)field.value='';filter();fields[0].focus();};
  for(const field of fields){
    field.oninput=filter;
    field.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();field.value='';filter();}};
  }
  filter();
  return el('aside',{'aria-label':'本站登记号表'},[
    el('header',{},[el('h2',{text:'本站登记号'}),count,reset]),
    el('div',{class:'wns-filters',role:'search'},fields),list]);
}

export function renderWnsStandard(view,el,code){
  const title='WNS 邮票编号系统';
  const badge=text=>el('code',{class:'archive-badge '+codeColor(text,'WNS'),text});
  const records=stamps.flatMap(s=>(s.wns||[]).map(number=>({number,s})))
    .sort((a,b)=>a.s.date.localeCompare(b.s.date)||a.number.localeCompare(b.number));
  const sidebar=wnsList(el,records,code,badge);
  const external=(href,text)=>el('a',{href,text,target:'_blank',rel:'noopener'});
  const facts=el('dl',{class:'ich-facts'},[
    ['原名','WADP Numbering System'],['启用日期','2002-01-01'],
    ['方案说明',external('https://www.wnsstamps.post/Home/About?lang=en','万国邮政联盟 ↗')],
    ['登记簿',external('https://www.wnsstamps.post/?lang=en','WNS 邮票检索 ↗')]
  ].flatMap(([key,value])=>[el('dt',{text:key}),el('dd',{},value)]));
  view.replaceChildren(el('div',{class:'gb-standard wns-standard'},[
    el('article',{class:'rm-article'},[
      breadcrumb(el,['研究资料','#/research'],['元数据著录规范','#/research/metadata?section=authority'],'WNS'),
      el('div',{class:'ap-detail-heading'},[el('div',{class:'ap-title-row'},[el('h1',{text:title})])]),facts,
      el('section',{'data-ai-section':'wns:scope'},[el('h2',{text:'登记范围'}),
        el('p',{text:'万国邮政联盟（UPU）与世界集邮发展协会（WADP）共同建立 WNS。参与的发行方提交正式发行的邮票，由万国邮联国际局核验。登记时区分图案、面值或邮资等级、颜色、尺寸和齿孔。登记簿的覆盖范围取决于发行方的参与和送交情况。'})]),
      el('section',{'data-ai-section':'wns:number'},[el('h2',{text:'编号读法'}),
        el('div',{class:'entry-example',role:'note'},[el('strong',{text:'示例'}),badge('BY033.2011'),
          ' 对应',el('a',{href:records.find(r=>r.number==='BY033.2011')?.s.href||'#/id/WW-POST-STAMP-BY-894',text:'卡林科维奇区服饰'}),
          '。BY 是白俄罗斯的两位字母代码，033 为当年的登记序号，点号后的 2011 是发行年份。']),
        el('p',{text:'同一枚票在白俄罗斯本国目录中编为 № 894。本站沿用本国目录号分配档案地址，另记经核对的 WNS 号。仅查得 WNS 号时，档案编号注明 WNS。小全张按整张展示，各枚的登记号分别列出。'})])
    ]),sidebar
  ]));
  const current=sidebar.querySelector('[aria-current]');
  if(current)current.parentElement.scrollTop=current.offsetTop;
  document.title=title+' · W&W Wiki';
}

const languages={en:'英语','zh-hans':'简中',zh:'中文',ja:'日语',ko:'韩语',fr:'法语',de:'德语',ru:'俄语',mn:'蒙古语',lt:'立陶宛语',pl:'波兰语',uk:'乌克兰语',et:'爱沙尼亚语',el:'希腊语'};
const summary={
  Wikidata:'维基数据',AAT:'艺术与建筑叙词表',Glottolog:'语言、方言与语系 · 5.4',
  ISO:'三字母语言代码',DPLACE:'民族志调查样本',OCM:'文化资料分类表'
};
function iconLink(el,href,title){
  return el('a',{class:'ref-out',href,title,'aria-label':title,target:'_blank',rel:'noopener noreferrer',text:'↗'});
}
function refBadge(el,ref){
  return el('code',{class:'archive-badge '+codeColor(ref.value,systems[ref.system].badge),text:ref.value});
}

function conceptPanel(el,key,item){
  const {value,original,uses}=item;
  const ref=uses[0].ref;
  const term=uses.find(u=>!u.row.id)?.row;
  const names=new Set([original,term?.name]);
  const rows=[];
  function add(label,content){
    if(content?.length===0)return;
    rows.push(el('dt',{text:label}),el('dd',{},content));
  }
  const peers=(term?.refs||[]).filter(r=>r.system!==key&&r.status==='verified');
  for(const r of peers)add(r.label,el('a',{class:'ref-jump',href:r.url},[refBadge(el,r),r.original]));
  const data=key==='Wikidata'?wikiNames[value]:null;
  if(data&&data.version===ref.edition){
    const labels=[];
    for(const [lang,text] of Object.entries(data.names)){
      if(names.has(text))continue;
      names.add(text);
      labels.push(el('span',{lang},[el('small',{text:languages[lang]||lang}),text]));
    }
    if(labels.length)add('多语名称',el('div',{class:'ref-names'},labels));
    add('别称',data.aliases.filter(x=>!names.has(x)).join('、'));
    add('其他标识',Object.entries(data.ids).map(([k,v])=>({P214:'VIAF',P227:'GND',P244:'LCCN',P213:'ISNI'}[k]||k)+' '+v.join('、')).join('　'));
  }
  const links=new Map();
  for(const {row,ref:r} of uses){
    if(!row.id)continue;
    const type=row.kind+(r.role?'　'+r.role:'')+(row.subject&&r.relation==='related'?'':'　'+relations[r.relation])+(r.status==='pending'?'（待核）':'');
    if(!links.has(type))links.set(type,[]);
    links.get(type).push(el('a',{href:row.href,text:row.name,title:subjectSource(row,r),class:'ref-entry'}));
  }
  for(const [type,items] of links){
    const content=el('div',{class:'ref-entries'},items.slice(0,12));
    if(items.length>12){
      const more=el('button',{type:'button',text:'展开其余 '+(items.length-12)+' 项'});
      more.onclick=()=>more.replaceWith(...items.slice(12));
      content.append(more);
    }
    add(type,content);
  }
  const edition=key==='Wikidata'&&/^\d+$/.test(ref.edition)
    ?el('a',{href:'https://www.wikidata.org/wiki/Special:PermanentLink/'+ref.edition,target:'_blank',rel:'noopener',text:'修订 '+ref.edition}):ref.edition;
  return el('section',{class:'ref-panel'},[
    el('div',{class:'ref-name'},[refBadge(el,ref),el('h2',{text:term?.name||original}),iconLink(el,ref.source,'查看原始记录')]),
    term?el('div',{class:'ref-native',text:[term.name!==original?original:'',term.kind,ref.relation==='exact'?'':relations[ref.relation]].filter(Boolean).join('　')}):null,
    el('dl',{class:'ref-facts'},rows),
    el('div',{class:'ref-version'},[edition,el('span',{text:(ref.status==='pending'?'待核　':'核对　')+ref.date})])
  ]);
}
const fold=text=>text.normalize('NFKC').toLocaleLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
const filters=new Map();
function indexSearch(el,key,items,selected){
  const input=el('input',{type:'search',autocomplete:'off',placeholder:'编码、名称或别称','aria-label':'检索'+systems[key].label,id:'external-search'});
  const glyph=el('span',{'aria-hidden':'true'});glyph.innerHTML=lineIcon('search');
  const count=el('span',{class:'ref-count','aria-live':'polite'});
  const list=el('div',{class:'ref-list'});
  const rows=items.map(item=>{
    const row=item.uses[0].row;
    const title=row.id&&!['exact','close'].includes(item.uses[0].ref.relation)?item.original:row.name;
    const native=title===item.original?'':item.original;
    const node=el('a',{class:'ref-item',href:item.href,...(item===selected?{'aria-current':'page'}:{})},[
      refBadge(el,item.uses[0].ref),el('span',{class:'ref-term'},[title,native?el('small',{text:native}):null]),
      el('span',{class:'ref-kind',text:item.uses[0].ref.role||row.kind})
    ]);
    list.append(node);
    return {node,code:fold(item.value),haystack:fold(item.text+' '+item.uses.map(u=>u.row.kind).join(' '))};
  });
  function update(){
    const q=fold(input.value.trim()).split(/\s+/);
    const exact=q.length===1&&rows.find(r=>r.code===q[0]);
    let n=0;
    for(const r of rows){
      r.node.hidden=exact?r!==exact:!q.every(t=>r.haystack.includes(t));
      if(!r.node.hidden)n++;
    }
    count.textContent=n===items.length?n+' 项':n+' / '+items.length;
    empty.hidden=n>0;
    filters.set(key,input.value);
    list.scrollTop=0;
  }
  const empty=el('p',{class:'ref-none',text:'无匹配项'});
  input.oninput=update;
  input.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();input.value='';update();}
    if(e.key==='Enter')list.querySelector('a:not([hidden])')?.click();
  };
  input.value=filters.get(key)||'';
  update();
  if(selected&&list.querySelector('[aria-current]')?.hidden){input.value='';update();}
  return el('aside',{class:'ref-directory','aria-label':'本站编码'},[
    el('label',{class:'ref-search'},[glyph,input,count]),empty,list
  ]);
}

export function renderExternalStandard(view,el,key,code,loaded){
  const scheme=systems[key],items=register(key);
  const selected=items.find(i=>i.value.toLowerCase()===code?.toLowerCase());
  const directory=items.length?indexSearch(el,key,items,selected):null;
  const overview=code?el('a',{href:systemHref(key),text:'方案介绍',class:'ref-back'}):null;
  const content=el('div',{class:'ref-content'},[
    !loaded?el('p',{role:'alert',text:'修订加载失败，仅显示内置记录。'}):null,
    selected?conceptPanel(el,key,selected):code?el('p',{text:'本站暂未收录该编码。'}):
      el('section',{class:'ref-scope','data-ai-section':'standard-'+scheme.slug+':scope'},[
        el('h2',{text:'编码方案'}),
        el('p',{},[scheme.scope,el('sup',{},[el('a',{href:scheme.source,title:scheme.label,target:'_blank',rel:'noopener',text:'[1]'})])]),
        el('dl',{class:'ref-facts'},[
          el('dt',{text:'参照版本'}),el('dd',{text:scheme.edition}),
          el('dt',{text:'本站收录'}),el('dd',{text:items.length+' 个编码'})
        ])
      ]),
    directory
  ]);
  view.replaceChildren(el('article',{class:'ref-standard'+(directory?' ref-split':'')},[
    breadcrumb(el,['研究资料','#/research'],['元数据著录规范','#/research/metadata?section=authority'],scheme.label),
    el('div',{class:'ap-detail-heading'},[el('div',{class:'ap-title-row'},[
      el('h1',{text:scheme.label}),iconLink(el,scheme.source,'打开'+scheme.label+'官网'),
      el('span',{class:'ref-intro',text:summary[key]}),overview
    ])]),content
  ]));
  const current=directory?.querySelector('[aria-current]');
  if(current&&!current.hidden&&current.parentElement.scrollHeight>current.parentElement.clientHeight)
    current.parentElement.scrollTop=current.offsetTop;
  document.title=scheme.label+(selected?' '+selected.value:'')+' · W&W Wiki';
}

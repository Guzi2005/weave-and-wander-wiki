import {authority,relatedAuthorities} from './authority.js';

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

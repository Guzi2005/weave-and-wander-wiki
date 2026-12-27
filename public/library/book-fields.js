import {paintBlocks,enableBlocks,blockText,levels} from './section-blocks.js';
import {parseSheet,checkNumber} from './section-sheet.js';
import {catalogMenu,fieldOptions,hasField,managed,valueOptions} from './catalog-options.js';
// Keep additions outside the numbered source text nodes so annotations retain their offsets.
const slot=1000000, key='book-fields-v1';
export const isBookFields=([index,label])=>index===slot&&label===key;
export function readBookFields(changes){
  const raw=changes.find(isBookFields)?.[2];
  if(!raw)return {rows:[],intro:''};
  const data=JSON.parse(raw);
  if(typeof data.intro!=='string'||!Array.isArray(data.rows)||!data.rows.every(r=>Array.isArray(r)&&r.length===2&&r.every(v=>typeof v==='string')))throw Error('无效的书目补充记录');
  return data;
}
export function bookFieldChanges({rows,intro,outline}){
  return rows.length||intro?[[slot,key,JSON.stringify({rows,intro,outline})]]:[];
}
function node(tag,text){
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  return el;
}
function button(text,action){
  const b=node('button',text);
  b.type='button';b.onclick=action;
  return b;
}
export function mountBookFields(section,state){
  const book=section.matches('.ap-book-catalog')&&section.closest('.ap-book-overview');
  const list=book?section.querySelector(':scope > dl'):section;
  if(!list)return;
  const profile=book?(list.querySelector('.ap-copy-citation')?'paper':'book'):
    list.matches('.research-info')?'research':/^#\/asset\/node-/.test(location.hash)?'node':
    /^#\/(region|atlas)/.test(location.hash)?'region':'object';
  const anchor=[...list.children].find(el=>el.matches('dt')&&el.textContent.trim()==='档案编号');
  const intro=node('div');
  intro.className='ap-detail-section book-added-intro';
  const existing=book&&[...book.parentElement.querySelectorAll('.ap-book-introduction')].find(el=>el.querySelector('h2')?.textContent.trim().startsWith('内容简介'));
  if(book)book.after(intro);
  const pairs=new Set();
  function pair(){
    const term=node('dt'),value=node('dd');
    term.className=value.className='book-added-field';
    list.insertBefore(term,anchor||null);list.insertBefore(value,anchor||null);
    const row={term,value};
    pairs.add(row);
    return row;
  }
  function remove(row){
    row.term.remove();row.value.remove();pairs.delete(row);
  }
  function clear(){
    pairs.forEach(remove);
    intro.replaceChildren();intro.hidden=true;
  }
  function render(){
    clear();
    for(const [label,text] of state.extra.rows){
      const {term,value}=pair();
      term.textContent=label;value.textContent=text;
    }
    if(state.extra.intro){
      intro.hidden=false;
      const content=node('div');
      content.className='section-blocks';
      paintBlocks(content,state.extra.intro,state.extra.outline);
      intro.append(node('h2',existing?'补充简介':'内容简介'),content);
    }
  }

  render();
  return function edit(save,cancel,inputs){
    clear();
    const menu=catalogMenu();
    for(const input of inputs){
      const name=input.getAttribute('aria-label');
      if(!name||!input.isContentEditable||!input.matches(':only-child'))continue;
      menu.bind(input,()=>valueOptions(name,input.textContent),v=>{
        input.textContent=v;input.dispatchEvent(new Event('input'));
        const selection=getSelection();selection.selectAllChildren(input);selection.collapseToEnd();
      },name+'候选');
    }
    function shortcut(e){
      if(e.isComposing)return;
      if(e.key==='Escape'){e.preventDefault();cancel.click();}
      if((e.ctrlKey||e.metaKey)&&['s','Enter'].includes(e.key)){e.preventDefault();save.click();}
    }
    const actions=node('div');actions.className='book-field-actions';
    if(book)section.append(actions);
    else section.after(actions);
    const labels=except=>[...list.querySelectorAll(':scope > dt')].map(dt=>dt.querySelector('input')||dt)
      .filter(field=>field!==except).map(field=>(field.value??field.textContent).trim());
    function add(label='',text='',saved=false){
      const row=pair();
      if(saved)row.originalLabel=label;
      const name=node('input'),value=node('textarea');
      name.placeholder='著录项';name.setAttribute('aria-label','著录项');name.value=label;
      value.placeholder='填写内容';value.setAttribute('aria-label','栏位内容');value.rows=1;value.value=text;
      const del=button('×',()=>remove(row));del.setAttribute('aria-label','删除栏位');
      row.term.append(name);row.value.append(value,del);
      menu.bind(name,()=>fieldOptions(profile,name.value,labels(name)),v=>{
        name.value=v;hint();value.focus();
      },'候选著录项');
      menu.bind(value,()=>valueOptions(name.value.trim(),value.value),v=>{
        value.value=v;hint();
      },'候选内容');
      name.onkeydown=e=>{
        if(e.key==='Enter'&&!e.isComposing&&!e.ctrlKey&&!e.metaKey){e.preventDefault();value.focus();}
        else shortcut(e);
      };
      value.onkeydown=shortcut;
      const hint=()=>{value.title=checkNumber(name.value.trim(),value.value);};
      name.oninput=value.oninput=hint;
      name.onpaste=e=>{
        const text=e.clipboardData.getData('text/plain');
        if(name.value||value.value||!/[：:\t]/.test(text))return;
        let parsed;
        try{parsed=parseSheet(text,[],true)}catch{return;}
        if(!parsed.rows.length||parsed.intro)return;
        e.preventDefault();
        [name.value,value.value]=parsed.rows.shift();
        for(const [k,v] of parsed.rows)add(k,v);
        hint();value.focus();
      };
      return name;
    }
    for(const row of state.extra.rows)add(...row,true);
    const area=node('div');
    area.className='section-blocks section-edit-field';
    paintBlocks(area,state.extra.intro,state.extra.outline);
    enableBlocks(area);
    area.onkeydown=shortcut;
    area.setAttribute('aria-label','内容简介');
    const show=()=>{
      intro.hidden=false;addIntro.hidden=true;
      intro.append(node('h2',existing?'补充简介':'内容简介'),area);
    };
    const addIntro=button(existing?'＋ 补充简介':'＋ 添加简介',()=>{show();area.focus()});
    actions.append(button('＋ 添加著录项',()=>add().focus()));
    if(book)actions.append(addIntro);
    if(book&&state.extra.intro)show();
    const observer=new MutationObserver(()=>{if(!actions.isConnected)cleanup()});
    function cleanup(){observer.disconnect();menu.dispose();}
    observer.observe(document.body,{childList:true,subtree:true});
    return {
      focus(){actions.firstChild.focus({preventScroll:true});},
      read(){
        const rows=[];
        for(const {term,value,originalLabel} of pairs){
          const fields=[term.firstChild,value.firstChild];
          const values=fields.map(f=>f.value.trim());
          if(!values.some(Boolean))continue;
          const missing=values.indexOf('');
          if(missing!==-1){fields[missing].focus();throw Error('请补全栏名和内容');}
          if(originalLabel!==values[0]&&managed(values[0])){
            fields[0].focus();throw Error('该标识由系统管理');
          }
          if(originalLabel!==values[0]&&hasField(labels(fields[0]),values[0])){
            fields[0].focus();throw Error('该著录项已存在');
          }
          rows.push(values);
        }
        const outline=levels(area);
        return {rows,intro:blockText(area),...(outline.some(Boolean)&&{outline})};
      },
      lock(flag){
        actions.inert=intro.inert=flag;
        for(const {term,value} of pairs)term.inert=value.inert=flag;
      },
      finish(){cleanup();actions.remove();intro.inert=false;render();}
    };
  };
}

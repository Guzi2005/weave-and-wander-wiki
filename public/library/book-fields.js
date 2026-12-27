import {paintBlocks,enableBlocks,blockText,levels} from './section-blocks.js';
import {parseSheet,checkNumber} from './section-sheet.js';
import {catalogMenu,fieldOptions,hasField,managed,valueChoices} from './catalog-options.js';
import {catalogRows} from './catalog-rows.js';
import {validLink} from './catalog-links.js';
// Keep additions outside the numbered source text nodes so annotations retain their offsets.
const slot=1000000, key='book-fields-v1';
export const isBookFields=([index,label])=>index===slot&&label===key;
export function readBookFields(changes){
  const raw=changes.find(isBookFields)?.[2];
  if(!raw)return {rows:[],intro:''};
  const data=JSON.parse(raw);
  if(typeof data.intro!=='string'||!Array.isArray(data.rows)||!data.rows.every(r=>Array.isArray(r)&&r.length===2&&r.every(v=>typeof v==='string')))throw Error('无效的书目补充记录');
  for(const prop of ['order','removed','links']){
    if(data[prop]!==undefined&&(!Array.isArray(data[prop])||!data[prop].every(v=>prop==='links'?validLink(v):typeof v==='string')))throw Error('无效的著录信息');
  }
  if(data.overrides&&(!Array.isArray(data.overrides)||!data.overrides.every(r=>Array.isArray(r)&&r.length===2&&r.every(x=>typeof x==='string'))))throw Error('无效的著录值');
  return data;
}
export function bookFieldChanges(data){
  return data.rows.length||data.intro||data.links?.length||data.order?.length||data.overrides?.length||data.removed?.length?[[slot,key,JSON.stringify(data)]]:[];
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
  const layout=catalogRows(list,state);
  state.unwrapCatalog=layout.unwrap;
  function pair(index){
    const term=node('dt'),value=node('dd');
    term.className=value.className='book-added-field';
    list.insertBefore(term,anchor||null);list.insertBefore(value,anchor||null);
    const row={term,value};
    layout.register(row,index==null?'new':'+'+index);
    return row;
  }
  function clear(){
    layout.reset();
    intro.replaceChildren();intro.hidden=true;
  }
  function render(){
    clear();
    state.extra.rows.forEach(([label,text],i)=>{
      const {term,value}=pair(i);
      term.textContent=label;value.textContent=text;
    });
    layout.arrange(false);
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
    function suggest(row,input,name){
      const text=()=>input.value??input.textContent;
      function update(){
        if(row.link&&(row.link.field!==name()||row.link.text!==text().trim()))row.link=null;
        if(row.link)row.value.dataset.linked=row.link.href;
        else delete row.value.dataset.linked;
      }
      input.addEventListener('input',update);
      menu.bind(input,()=>valueChoices(name(),text(),location.hash),choice=>{
        if(input.matches('textarea'))input.value=choice.text;
        else{
          input.textContent=choice.text;
          const selection=getSelection();selection.selectAllChildren(input);selection.collapseToEnd();
        }
        input.dispatchEvent(new Event('input'));
        row.link=choice.href?{...choice,field:name()}:null;
        menu.close();update();
      },'候选内容');
      update();
      row.update=update;
    }
    for(const row of layout.rows.values()){
      let input=inputs.find(el=>el.parentElement===row.value&&el.isContentEditable&&el.matches(':only-child'));
      if(row.original){
        input=row.override=node('textarea');
        input.value=row.link?.text??state.extra.overrides?.find(([id])=>id===row.key)?.[1]??row.original.textContent.trim();
        input.rows=1;input.className='catalog-override';input.setAttribute('aria-label',row.field);
        input.onkeydown=shortcut;
        row.value.replaceChildren(input);
      }
      if(input&&row.values.length===1)suggest(row,input,()=>row.field);
      layout.controls(row);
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
    function add(label='',text='',index){
      const row=pair(index);
      if(index!=null)row.originalLabel=label;
      const name=node('input'),value=node('textarea');
      name.placeholder='著录项';name.setAttribute('aria-label','著录项');name.value=label;
      value.placeholder='填写内容';value.setAttribute('aria-label','栏位内容');value.rows=1;value.value=text;
      row.term.append(name);row.value.append(value);
      layout.controls(row);
      menu.bind(name,()=>fieldOptions(profile,name.value,labels(name)),v=>{
        name.value=v;hint();value.focus();
      },'候选著录项');
      suggest(row,value,()=>name.value.trim());
      name.onkeydown=e=>{
        if(e.key==='Enter'&&!e.isComposing&&!e.ctrlKey&&!e.metaKey){e.preventDefault();value.focus();}
        else shortcut(e);
      };
      value.onkeydown=shortcut;
      const hint=()=>{row.update();value.title=checkNumber(name.value.trim(),value.value);};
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
    state.extra.rows.forEach((row,i)=>add(...row,i));
    layout.arrange(true);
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
        const fieldsData=layout.serialize(({term,value,originalLabel})=>{
          const fields=[term.querySelector('input'),value.querySelector('textarea')];
          const values=fields.map(f=>f.value.trim());
          if(!values.some(Boolean))return;
          const missing=values.indexOf('');
          if(missing!==-1){fields[missing].focus();throw Error('请补全栏名和内容');}
          if(originalLabel!==values[0]&&managed(values[0])){
            fields[0].focus();throw Error('该标识由系统管理');
          }
          if(originalLabel!==values[0]&&hasField(labels(fields[0]),values[0])){
            fields[0].focus();throw Error('该著录项已存在');
          }
          return values;
        });
        const outline=levels(area);
        return {...fieldsData,intro:blockText(area),...(outline.some(Boolean)&&{outline})};
      },
      lock(flag){
        actions.inert=intro.inert=flag;
        for(const {term,values} of layout.rows.values())for(const el of [term,...values])el.inert=flag;
      },
      finish(){cleanup();actions.remove();intro.inert=false;render();}
    };
  };
}

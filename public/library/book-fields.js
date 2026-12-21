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
export function bookFieldChanges({rows,intro}){
  return rows.length||intro?[[slot,key,JSON.stringify({rows,intro})]]:[];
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
  const book=section.closest('.ap-book-overview');
  const list=section.querySelector(':scope > dl');
  if(!book||!list)return;
  const anchor=[...list.children].find(el=>el.matches('dt')&&el.textContent.trim()==='档案编号');
  const intro=node('div');
  intro.className='ap-detail-section book-added-intro';
  const existing=[...book.parentElement.querySelectorAll('.ap-book-introduction')].find(el=>el.querySelector('h2')?.textContent.trim().startsWith('内容简介'));
  book.after(intro);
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
      intro.append(node('h2',existing?'补充简介':'内容简介'),node('p',state.extra.intro));
    }
  }
  state.renderBook=render;
  render();
  return function edit(){
    clear();
    const actions=node('div');actions.className='book-field-actions';
    section.append(actions);
    function add(label='',text=''){
      const row=pair();
      const name=node('input'),value=node('textarea');
      name.placeholder='栏名';name.setAttribute('aria-label','栏名');name.value=label;
      value.placeholder='填写内容';value.setAttribute('aria-label','栏位内容');value.rows=1;value.value=text;
      const del=button('×',()=>remove(row));del.setAttribute('aria-label','删除栏位');
      row.term.append(name);row.value.append(value,del);
      return name;
    }
    for(const row of state.extra.rows)add(...row);
    const area=node('textarea');
    area.placeholder='填写内容简介，可分段';area.setAttribute('aria-label','内容简介');
    area.rows=4;area.value=state.extra.intro;
    const show=()=>{
      intro.hidden=false;addIntro.hidden=true;
      intro.append(node('h2',existing?'补充简介':'内容简介'),area);
    };
    const addIntro=button(existing?'＋ 补充简介':'＋ 添加简介',()=>{show();area.focus()});
    actions.append(button('＋ 新增栏位',()=>add().focus()),addIntro);
    if(area.value)show();
    return {
      read(){
        const rows=[];
        for(const {term,value} of pairs){
          const fields=[term.firstChild,value.firstChild];
          const values=fields.map(f=>f.value.trim());
          if(!values.some(Boolean))continue;
          const missing=values.indexOf('');
          if(missing!==-1){fields[missing].focus();throw Error('请补全栏名和内容');}
          rows.push(values);
        }
        return {rows,intro:area.value.trim()};
      },
      lock(flag){
        actions.inert=intro.inert=flag;
        for(const {term,value} of pairs)term.inert=value.inert=flag;
      },
      finish(){actions.remove();intro.inert=false;render();}
    };
  };
}

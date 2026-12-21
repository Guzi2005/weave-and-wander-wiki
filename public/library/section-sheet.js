import {validISBN} from './book-archive.js';
import {moveMarks} from './section-marks.js';

const isbnLabel=/^ISBN(?:[- ]?(10|13))?(?=$|[（( ])/i;
const introLabel=/^(?:内容简介|补充简介|简介)$/;
const line=(label,value)=>label+'：'+value.replace(/\n/g,'\n  ');

export function parseSheet(text,fields,book){
  const rows=[],values=[],pending=fields.map((f,i)=>({...f,i}));
  let intro=null;
  for(const raw of text.split('\n')){
    if(intro!==null){intro+='\n'+raw;continue;}
    if(/^(?:  |\t)/.test(raw)&&rows.length){
      rows.at(-1)[1]+='\n'+raw.replace(/^(?:  |\t)/,'');continue;
    }
    if(!raw.trim())continue;
    const match=/^([^：:\t]+)[：:\t](.*)$/.exec(raw);
    if(!match||!match[1].trim())throw Error('请按「栏名：内容」填写，续行请缩进两格。');
    const label=match[1].trim(),value=match[2].trim();
    if(book&&introLabel.test(label)){intro=value;continue;}
    if(!value)throw Error('请补全「'+label+'」的内容。');
    rows.push([label,value]);
  }
  const added=[];
  for(const [name,value] of rows){
    const index=pending.findIndex(f=>f.label===name);
    if(index!==-1){
      const [field]=pending.splice(index,1);
      values[field.i]=value===field.value.trim()?field.value:value;
      continue;
    }
    if(!book)throw Error('无法新增「'+name+'」，请保留原栏名。');
    if(name==='档案编号')throw Error('档案编号由系统管理。');
    added.push([name,value]);
  }
  if(pending.length)throw Error('请保留原有栏位「'+pending[0].label+'」。');
  return {values,extra:book?{rows:added,intro:(intro||'').trim()}:undefined};
}

export function checkNumber(label,value){
  const type=isbnLabel.exec(label);
  if(!type)return '';
  const digits=value.replace(/[\s-]/g,'').toUpperCase();
  if(!validISBN(digits)||type[1]&&Number(type[1])!==digits.length)return '请核对书号位数和校验位，每行填写一个书号。';
  return 'ISBN-'+digits.length;
}

// Keep unchanged inline fragments attached to their original links and formatting.
export function splitInline(before,after){
  if(before.length===1)return [after];
  if(before.join('')===after)return before;
  let start=0,end=before.length;
  while(start<end-1&&after.startsWith(before[start])){
    after=after.slice(before[start].length);start++;
  }
  while(end>start+1&&after.endsWith(before[end-1])){
    end--;after=after.slice(0,after.length-before[end].length);
  }
  if(end!==start+1)throw Error('这段包含链接或多种格式，请用「排版与引注」调整，避免错配。');
  return before.map((part,i)=>i===start?after:part);
}

function documentModel(section,state){
  const book=!!state.editBook;
  const facts=book||section.matches('dl');
  const values=state.values;
  const fields=[],groups=[];
  state.nodes.forEach((node,i)=>{
    const parent=node.parentElement;
    if(facts){
      const dd=parent.closest('dd');
      const label=dd?.previousElementSibling?.textContent.trim();
      if(!label||/^[；、，/ ]+$/.test(values[i]))return;
      fields.push({label,value:values[i],i});
    }else{
      const block=parent.closest('p,li,h2,h3,h4,summary,dt,dd,td,th,blockquote,figcaption,div');
      if(!groups.length||groups.at(-1).block!==block)groups.push({block,indices:[]});
      groups.at(-1).indices.push(i);
    }
  });
  if(facts){
    const rows=[...fields.map(f=>[f.label,f.value]),...(state.extra?.rows||[])];
    const lines=rows.map(([k,v])=>line(k,v));
    if(book){
      const original=section.closest('.ap-book-overview').parentElement.querySelector('.ap-book-introduction');
      lines.push('',(original?.querySelector('h2')?.textContent.trim().startsWith('内容简介')?'补充简介：':'简介：')+state.extra.intro);
    }
    return {book,facts,text:lines.join('\n'),read(text){
      const parsed=parseSheet(text,fields,book);
      const next=values.slice();
      fields.forEach((f,i)=>next[f.i]=parsed.values[i]);
      return {values:next,extra:parsed.extra};
    }};
  }
  const originals=groups.map(g=>g.indices.map(i=>values[i]));
  const paragraphs=originals.map(parts=>parts.join(''));
  return {facts,text:paragraphs.join('\n\n'),read(text){
    const next=values.slice();
    // Single-block edits may contain arbitrary paragraph breaks.
    let a=0,b=paragraphs.length;
    while(a+1<b&&text.startsWith(paragraphs[a]+'\n\n'))text=text.slice(paragraphs[a++].length+2);
    while(a+1<b&&text.endsWith('\n\n'+paragraphs[b-1]))text=text.slice(0,-paragraphs[--b].length-2);
    let chunks=b-a===1?[text]:text.split('\n\n');
    if(chunks.length!==b-a&&groups.slice(a,b).every(g=>g.block?.matches('p')&&g.indices.length===1)){
      if(chunks.length>b-a)chunks=[...chunks.slice(0,b-a-1),chunks.slice(b-a-1).join('\n\n')];
      while(chunks.length<b-a)chunks.push('');
    }
    if(chunks.length!==b-a)throw Error('请保留原有段落间的空行，段内换行可直接按回车。');
    chunks.forEach((chunk,j)=>{
      const i=a+j;
      splitInline(originals[i],chunk).forEach((v,k)=>next[groups[i].indices[k]]=v);
    });
    return {values:next};
  }};
}

export function openSheet(section,state,advanced,commit,initial){
  const model=documentModel(section,state);
  const dialog=document.createElement('dialog');
  dialog.className='wiki-sheet';
  dialog.setAttribute('aria-label','编辑条目');
  dialog.innerHTML='<header><strong></strong><button type="button" data-advanced>排版与引注</button></header><small></small><textarea autofocus spellcheck="false" aria-label="编辑内容"></textarea><footer><output role="status"></output><button type="button" data-close>取消</button><button type="button" data-save>保存</button></footer>';
  const area=dialog.querySelector('textarea'),status=dialog.querySelector('output');
  const save=dialog.querySelector('[data-save]'),cancel=dialog.querySelector('[data-close]'),more=dialog.querySelector('[data-advanced]');
  dialog.querySelector('strong').textContent=model.book?'编辑书目与简介':model.facts?'编辑元数据':'编辑本节';
  dialog.querySelector('small').textContent=model.book?'每行一项，栏名与内容用冒号分隔。新增栏位写在简介上方，简介可分段。':
    model.facts?'每行一项，保留原栏名。':'段落之间留一空行。选用排版与引注可编辑链接文字和来源。';
  area.value=model.text;
  const close=()=>dialog.close();
  cancel.onclick=close;
  more.onclick=()=>{close();advanced()};
  area.oninput=()=>{
    more.disabled=area.value!==model.text;
    status.textContent='';
    if(model.book){
      const line=area.value.slice(0,area.selectionStart).split('\n').at(-1);
      const m=/^([^:：]+)[:：](.*)$/.exec(line);
      if(m)status.textContent=checkNumber(m[1],m[2]);
    }
  };
  dialog.oncancel=e=>{if(save.disabled)e.preventDefault()};
  dialog.onclose=()=>{observer.disconnect();dialog.remove()};
  const observer=new MutationObserver(()=>{if(!section.isConnected)close()});
  observer.observe(document.body,{subtree:true,childList:true});
  area.onkeydown=e=>{
    if(!e.isComposing&&(e.ctrlKey||e.metaKey)&&['s','Enter'].includes(e.key)){
      e.preventDefault();save.click();
    }
  };
  save.onclick=async()=>{
    if(area.value===model.text)return close();
    try{
      const {values,extra}=model.read(area.value);
      let marks=state.marks;
      values.forEach((v,i)=>{marks=moveMarks(marks,i,state.values[i],v)});
      if(marks.length<state.marks.length&&!window.confirm('修改将移除部分格式或引注，继续保存吗？'))return;
      area.readOnly=save.disabled=cancel.disabled=true;
      status.textContent='保存中…';
      await commit(values,marks,extra);
      close();
    }catch(e){
      area.readOnly=save.disabled=cancel.disabled=false;
      status.textContent=e.message;
      area.focus();
    }
  };
  document.body.append(dialog);dialog.showModal();area.setSelectionRange(0,0);
  if(initial?.length){
    const excerpt=initial.map(({i,start,end})=>state.values[i].slice(start,end)).join('');
    const offset=area.value.indexOf(excerpt);
    if(offset>=0)area.setSelectionRange(offset,offset+excerpt.length);
  }
}

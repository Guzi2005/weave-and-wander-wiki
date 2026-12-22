import {breadcrumb} from './breadcrumb.js';
import {stamps} from './stamps/catalog.js';
import {stampMasks} from './stamp-masks.js';

const prefix='practice-mask:',format='stamp-mask-v1';
export function maskRows(rows){
  const result=new Map();
  for(const row of rows||[]){
    if(!row.id?.startsWith(prefix))continue;
    try{
      const [change]=JSON.parse(row.changes);
      if(change[1]!==format)continue;
      const boxes=JSON.parse(change[2]);
      if(Array.isArray(boxes)&&boxes.length<=32&&boxes.every(b=>{
        if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite))return false;
        const [x,y,w,h]=b;
        return x>=0&&y>=0&&w>0&&h>0&&x+w<=100.001&&y+h<=100.001;
      }))result.set(row.id.slice(prefix.length),boxes);
    }catch{/* An unreadable override leaves the printed edition's preset intact. */}
  }
  return result;
}

function tape(el,[x,y,w,h]){
  const node=el('span',{class:'pr-tape'});
  Object.assign(node.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
  return node;
}
export function stampFigure(el,src,boxes=[]){
  const img=el('img',{alt:'服饰邮票',draggable:'false'});
  const frame=el('div',{class:'pr-print'},[img,...boxes.map(b=>tape(el,b))]);
  img.onload=()=>frame.style.width='min(100%, calc(var(--pr-height) * '+img.naturalWidth/img.naturalHeight+'))';
  img.onerror=()=>{
    const retry=el('button',{type:'button',text:'重试加载题图'});
    retry.onclick=()=>{retry.remove();img.src=src};
    frame.append(retry);
  };
  img.src=src;
  return frame;
}

export async function manageMasks({view,el,api,isStale,token,params}){
  const page=el('section',{class:'pr-page pr-editor'});
  const message=el('span',{role:'status'});
  view.replaceChildren(page);
  page.append(breadcrumb(el,['答题练习','#/practice'],'题目管理'),message);
  let rows;
  try{rows=await api('/api/section-edits',{cache:'no-store'})}
  catch{message.textContent='读取遮挡失败，请刷新后重试。';return}
  if(isStale(token))return;
  const masks=maskRows(rows);
  const input=el('input',{type:'search',placeholder:'国家、题名或编号','aria-label':'搜索邮票'});
  const select=el('select',{'aria-label':'选择邮票'});
  const canvas=el('div',{class:'pr-canvas'});
  const tools=el('div',{class:'pr-controls'});
  const button=(text,action)=>{
    const b=el('button',{type:'button',text});
    b.onclick=action;return b;
  };
  let current=stamps.find(s=>s.id===params.get('id'))||stamps[0],boxes,history,original=false;
  function list(){
    const matching=stamps.filter(s=>[s.group.country,s.title,s.number,s.id].join(' ').toLowerCase().includes(input.value.trim().toLowerCase()));
    select.replaceChildren(...matching.map(s=>el('option',{value:s.id,text:s.group.country+' · '+s.title+' · '+s.id})));
    if(matching.includes(current))select.value=current.id;
    else if(matching.length)open(matching[0]);
    else select.append(el('option',{value:'',text:'无匹配邮票'}));
  }
  function step(n){
    const option=select.options[select.selectedIndex+n];
    if(option){select.value=option.value;select.onchange()}
  }
  function open(s){
    current=s;boxes=masks.get(s.id)??stampMasks[s.id]??[];
    history=[];original=false;message.textContent='';draw();
  }
  function change(next){
    history.push(boxes);boxes=next;original=false;message.textContent='未保存';draw();
  }
  function draw(){
    const frame=stampFigure(el,current.cover,original?[]:boxes);
    canvas.replaceChildren(frame);
    const undo=button('撤销',()=>{boxes=history.pop();message.textContent=history.length?'未保存':'';draw()});
    undo.disabled=!history.length;
    const save=button('保存',async()=>{
      const id=prefix+current.id,row=rows.find(r=>r.id===id);
      const revision=row?.revision||0;
      const changes=[[0,format,JSON.stringify(boxes)]];
      page.inert=true;
      try{
        await api('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,revision,changes})});
        if(row)row.revision++;else rows.push({id,revision:1});
        masks.set(current.id,boxes);history=[];message.textContent='已保存';draw();
      }catch(error){message.textContent=error.message}
      finally{page.inert=false}
    });
    save.className='pr-next';
    tools.replaceChildren(button(original?'显示胶带':'看原图',()=>{original=!original;draw()}),undo,
      button('清空',()=>change([])),button('恢复预设',()=>change(stampMasks[current.id]||[])),save,message);
    frame.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||!frame.firstChild.naturalWidth)return;
      e.preventDefault();
      const bounds=frame.getBoundingClientRect();
      const pct=n=>Math.max(0,Math.min(100,Math.round(n*10000)/100));
      const point=p=>[pct((p.clientX-bounds.left)/bounds.width),pct((p.clientY-bounds.top)/bounds.height)];
      const [x,y]=point(e);
      const rect=p=>{
        const [u,v]=point(p);
        return [Math.min(x,u),Math.min(y,v),Math.abs(x-u),Math.abs(y-v)].map(a=>+a.toFixed(2));
      };
      frame.setPointerCapture(e.pointerId);
      let preview;
      frame.onpointermove=p=>{
        if(p.pointerId!==e.pointerId)return;
        preview?.remove();preview=tape(el,rect(p));frame.append(preview);
      };
      frame.onpointercancel=()=>{preview?.remove();frame.onpointermove=frame.onpointerup=null};
      frame.onpointerup=p=>{
        if(p.pointerId!==e.pointerId)return;
        frame.onpointercancel();
        const b=rect(p);
        if(b[2]>=1&&b[3]>=1){
          if(boxes.length<32)change([...boxes,b]);
          else message.textContent='最多 32 段胶带';
        }else if(!original&&b[2]<1&&b[3]<1){
          const index=boxes.findLastIndex(([a,c,w,h])=>x>=a&&x<=a+w&&y>=c&&y<=c+h);
          if(index>=0)change(boxes.filter((_,i)=>i!==index));
        }
      };
    };
  }
  select.onchange=()=>open(stamps.find(s=>s.id===select.value));
  input.oninput=list;
  page.append(el('h2',{text:'邮票遮挡'}),el('div',{class:'pr-controls'},[input,select,button('上一枚',()=>step(-1)),button('下一枚',()=>step(1))]),
    el('p',{text:'拖动框选国名、面值和币种，点胶带移除。切换邮票前请保存。'}),canvas,tools);
  list();open(current);
}

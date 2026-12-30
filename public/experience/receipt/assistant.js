import {chatURL,instruction,tagColor} from './book.js';
import {parseReceipts} from './parse.js';

export function setupAssistant({$,el,copy,paint,getBook,print}){
  const dialog=$('#assistant'), message=$('#aiMessage'), previews=$('#previews');
  const material=$('#material'), json=$('#json'), organize=$('#organize');
  const endpoint=$('#endpoint'), key=$('#key'), model=$('#model');
  let direct=true, request;
  function mode(useAPI){
    direct=useAPI;
    $('#direct').setAttribute('aria-pressed',direct);
    $('#paste').setAttribute('aria-pressed',!direct);
    $('#connect').hidden=!direct;
    $('#import').hidden=direct;
    $('#sources').hidden=false;
    $('#review').hidden=true;
    message.textContent='';
  }
  function cancel(){
    request?.abort();
    request=null;
    organize.disabled=false;
    organize.textContent='整理并预览';
  }
  $('#ai').onclick=()=>{
    mode(direct);
    if(!material.value || material.value===material.defaultValue){
      material.value=material.defaultValue=$('#memo').value;
    }
    dialog.showModal();
  };
  dialog.onclose=cancel;
  endpoint.oninput=()=>{key.value='';};
  $('#direct').onclick=()=>mode(true);
  $('#paste').onclick=()=>{cancel();mode(false);};
  $('#return').onclick=()=>mode(direct);
  $('#forget').onclick=()=>{
    cancel();
    endpoint.value=key.value=model.value='';
    message.textContent='连接信息已清除';
  };
  $('#prompt').onclick=async()=>{
    message.textContent=await copy(instruction)?'已复制，和资料一起发给 AI 即可。':instruction;
  };
  $('#file').onchange=async event=>{
    const file=event.target.files[0];
    if(!file) return;
    event.target.value='';
    if(file.size>960000){message.textContent='文件太大，请拆成小批导入';return;}
    try{json.value=await file.text();review(json.value);}
    catch{message.textContent='无法读取文件';}
  };
  $('#parse').onclick=()=>review(json.value);
  organize.onclick=async()=>{
    let url;
    try{url=chatURL(endpoint.value);}catch(e){message.textContent=e.message;return;}
    if(!material.value.trim() || !model.value.trim()){
      message.textContent='请填写待整理的材料和模型名称';return;
    }
    endpoint.value=url;
    const controller=request=new AbortController();
    const timer=setTimeout(()=>controller.abort(),90000);
    const headers={'Content-Type':'application/json'};
    if(key.value.trim()) headers.Authorization='Bearer '+key.value.trim();
    organize.disabled=true;
    organize.textContent='整理中…';
    message.textContent='';
    try{
      const response=await fetch(url,{
        method:'POST',headers,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
        cache:'no-store',signal:controller.signal,
        body:JSON.stringify({model:model.value.trim(),stream:false,messages:[
          {role:'system',content:instruction},{role:'user',content:material.value.trim()}
        ]})
      });
      if(!response.ok){message.textContent='接口返回 '+response.status+'，请检查地址、密钥、模型或余额。';return;}
      const data=await response.json();
      if(request!==controller) return;
      const result=data?.choices?.[0]?.message?.content;
      if(typeof result!=='string'){message.textContent='没有收到模型文本，请检查接口格式。';return;}
      review(result);
    }catch{
      if(request===controller) message.textContent=controller.signal.aborted?'请求超时，请减少材料后再试。':'连接失败，请检查地址和跨域支持。也可以从 AI 对话导入。';
    }finally{
      clearTimeout(timer);
      if(request===controller) cancel();
    }
  };

  function review(raw){
    let rows;
    try{rows=parseReceipts(raw);}catch(e){message.textContent=e.message;return;}
    message.textContent='';
    $('#connect').hidden=$('#import').hidden=$('#sources').hidden=true;
    $('#review').hidden=false;
    previews.replaceChildren();
    for(const [i,row] of rows.entries()){
      const preview=el('div','preview'), head=el('div','review-head');
      const include=el('input','include'), tag=el('input','name'), text=el('textarea'), todo=el('input','todo');
      include.type=todo.type='checkbox';
      include.checked=true;
      include.setAttribute('aria-label','打印第 '+(i+1)+' 张');
      tag.setAttribute('aria-label','标签');
      tag.maxLength=20;
      tag.value=row.tag;
      tag.oninput=()=>paint(preview,tagColor(getBook(),tag.value.trim()));
      tag.oninput();
      text.setAttribute('aria-label','正文');
      text.rows=3;
      text.maxLength=4000;
      text.value=row.text;
      todo.checked=row.todo;
      const label=el('label','tick','待办');
      label.prepend(todo);
      head.append(include,tag,label);
      preview.append(head,text);
      if(row.url){
        const link=el('input','source-url');
        link.type='text';
        link.setAttribute('aria-label','来源链接');
        link.value=row.url;
        preview.append(link);
      }
      preview.dataset.art=row.art||'';
      preview.dataset.label=row.label||'';
      previews.append(preview);
    }
    previews.scrollTop=0;
    updateCount();
  }
  function selected(){
    return [...previews.children].filter(p=>p.querySelector('.include').checked);
  }
  function updateCount(){
    const n=selected().length;
    $('#batch').textContent='打印 '+n+' 张';
    $('#batch').disabled=!n;
  }
  previews.onchange=updateCount;
  $('#batch').onclick=()=>{
    const rows=selected().map(p=>({
      text:p.querySelector('textarea').value,tag:p.querySelector('.name').value,todo:p.querySelector('.todo').checked,
      url:p.querySelector('.source-url')?.value,label:p.dataset.label,art:p.dataset.art
    }));
    try{
      const notes=parseReceipts(JSON.stringify(rows));
      if(!print(notes)) return;
      dialog.close();
      previews.replaceChildren();
      if(direct) material.value='';
      else json.value='';
    }catch(e){message.textContent=e.message;}
  };
}

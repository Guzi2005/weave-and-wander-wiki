const fields=['x','y','scale'];
const limits=[[-1000,1000],[-800,800],[25,200]];
const defaults=()=>[[0,0,100],[0,0,100]];
export const compositionKey=id=>'institution:'+id+':composition';

export function compositionValues(row){
  const values=defaults();
  for(const [index,key,text] of JSON.parse(row?.changes||'[]')){
    const axis=index%3,layer=Math.floor(index/3),n=Number(text);
    if(layer<2 && key===fields[axis] && Number.isFinite(n) && n>=limits[axis][0] && n<=limits[axis][1])values[layer][axis]=n;
  }
  return values;
}
export function applyComposition(svg,values){
  Array.from(svg.children).forEach((image,i)=>{
    const [x,y,scale]=values[i],left=image.x.baseVal.value,top=image.y.baseVal.value;
    image.setAttribute('transform',`translate(${x+left} ${y+top}) scale(${scale/100}) translate(${-left} ${-top})`);
  });
}

export function compositionViewer(el,image,entry,row,canEdit,api,composite=image){
  const holder=el('div',{class:'institution-picture'+(entry.id==='cnarts-library'?' compact':'')});
  const zoom=el('button',{type:'button',class:'institution-zoom','aria-label':'放大查看'+entry.title},[image]);
  holder.append(zoom);
  const editable=entry.backdropLogo && canEdit;
  function open(edit){
    const preview=(edit?composite:image).cloneNode(true);
    preview.removeAttribute('class');
    const close=el('button',{type:'button',class:'btn btn-quiet',text:'关闭'});
    const dialog=el('dialog',{class:'institution-dialog','aria-label':edit?'编辑机构拼图':'放大查看机构图片'},[close,preview]);
    holder.append(dialog);
    close.onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    if(edit){
      const values=compositionValues(row);
      for(const [i,label] of ['机构标志','建筑'].entries()){
        const group=el('fieldset',{},[el('legend',{text:label})]);
        for(const [axis,name] of ['左右','上下','缩放'].entries()){
          const input=el('input',{type:'range',min:limits[axis][0],max:limits[axis][1],value:values[i][axis]});
          input.oninput=()=>{values[i][axis]=Number(input.value);applyComposition(preview,values);};
          group.append(el('label',{},[name,input]));
        }
        dialog.append(group);
      }
      const save=el('button',{type:'button',class:'btn',text:'保存拼图'});
      const status=el('span',{role:'status'});
      dialog.append(save,status);
      save.onclick=async()=>{
        const changes=values.flat().map((n,index)=>[index,fields[index%3],String(n)]);
        const payload={id:compositionKey(entry.id),revision:row?.revision||0,changes};
        save.disabled=true;
        dialog.querySelectorAll('input').forEach(input=>input.disabled=true);
        try{
          const result=await api('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
          row={revision:result.revision,changes:JSON.stringify(changes)};
          applyComposition(composite,values);
          if(dialog.open)dialog.close();
        }catch(error){status.textContent=error.message;save.disabled=false;dialog.querySelectorAll('input').forEach(input=>input.disabled=false);}
      };
    }
    dialog.showModal();
  }
  zoom.onclick=()=>open(false);
  if(editable){
    const edit=el('button',{type:'button',class:'institution-edit',title:'编辑拼图','aria-label':'编辑拼图',text:'✎'});
    edit.onclick=()=>open(true);
    holder.append(edit);
  }
  return holder;
}

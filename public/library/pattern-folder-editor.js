import {treeKey,readFolders,patternTree} from './pattern-tree.js';

export function editFolder(ui,tree,folders,here,editing,revision,signal){
  const id=editing?here:'motif-dir-'+crypto.randomUUID();
  const parent=editing?tree.nodes.get(here).parent:here;
  const siblings=parent?tree.nodes.get(parent).children:tree.roots;
  const own=editing?tree.nodes.get(id).children:[];
  const choices=[...own,...siblings.filter(n=>n.id!==id)];
  const selected=new Set(own.map(n=>n.id));
  const dialog=document.createElement('dialog');
  dialog.className='pt-dialog';
  dialog.innerHTML=`<form><h2>${editing?'编辑分类':'新建分类'}</h2>
    <label>分类名称<input name="title" maxlength="60" required autocomplete="off"></label>
    <label>上级分类<select name="parent"></select></label>
    <label>收录分类和纹样<input type="search" placeholder="筛选当前层级"></label>
    <div class="pt-options"></div><small></small>
    <div role="alert"></div>
    <footer>${editing?'<button type="button" data-remove>解散分类</button>':''}<button type="button" data-cancel>取消</button><button class="btn" type="submit">保存</button></footer></form>`;
  ui.append(dialog);
  const form=dialog.querySelector('form'),input=form.elements.namedItem('title');
  const parentBox=form.elements.namedItem('parent'),list=form.querySelector('.pt-options');
  const status=form.querySelector('[role=alert]'),search=form.querySelector('[type=search]');
  input.value=editing?tree.nodes.get(id).title:'';
  parentBox.add(new Option('纹样总目',''));
  function append(nodes,depth){
    for(const node of nodes)if(node.folder&&node.id!==id){
      parentBox.add(new Option('　'.repeat(depth)+node.title,node.id));
      append(node.children,depth+1);
    }
  }
  append(tree.roots,1);
  parentBox.value=parent;
  function count(){form.querySelector('small').textContent='已选 '+selected.size+' 项 · 可先创建空分类'}
  function draw(){
    list.replaceChildren();
    const q=search.value.trim().toLowerCase();
    for(const item of choices){
      if(![item.title,item.native,item.alias].some(s=>s?.toLowerCase().includes(q)))continue;
      const label=document.createElement('label'),box=document.createElement('input');
      box.type='checkbox';box.checked=selected.has(item.id);
      box.onchange=()=>{if(box.checked)selected.add(item.id);else selected.delete(item.id);count()};
      label.append(box);
      if(item.cover){
        const img=new Image(32,32);img.alt='';img.loading='lazy';img.src=item.cover;label.append(img);
      }
      label.append((item.folder?'分类 · ':'')+item.title+(item.native?' · '+item.native:''));
      list.append(label);
    }
    if(!list.children.length)list.textContent=q?'没有匹配项':'当前层级暂无条目';
    count();
  }
  draw();search.oninput=draw;
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  signal.addEventListener('abort',()=>dialog.close(),{once:true});
  let busy=false;
  dialog.oncancel=e=>{if(busy)e.preventDefault()};
  async function save(remove=false){
    if(busy)return;
    const title=input.value.trim(),target=parentBox.value;
    const peers=target?tree.nodes.get(target).children:tree.roots;
    if(!remove&&(!title||peers.some(n=>n.folder&&n.id!==id&&n.title===title))){
      status.textContent=title?'该层级已有同名分类':'请填写分类名称';return;
    }
    const next=structuredClone(folders.filter(f=>f.id!==id));
    if(!remove)next.push({id,title,parent:target,members:[]});
    const byId=new Map(next.map(f=>[f.id,f]));
    function place(item,destination){
      if(item.editable){byId.get(item.id).parent=destination;return}
      for(const f of next)f.members=f.members.filter(k=>k!==item.id);
      byId.get(destination)?.members.push(item.id);
    }
    for(const item of choices){
      if(!remove&&selected.has(item.id))place(item,id);
      else if(own.includes(item))place(item,parent);
    }
    busy=true;
    form.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{
      const changes=[[0,'folders',JSON.stringify(next)]];
      readFolders({changes:JSON.stringify(changes)});
      const records=[...tree.nodes.values()].filter(n=>!n.folder&&!n.stamp);
      patternTree(records,next);
      const response=await fetch('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:treeKey,revision,changes})});
      if(!response.ok)throw Error(response.status===409?'分类已被其他管理员修改，请刷新后重试':'保存失败，请检查内容编辑权限');
      if(signal.aborted)return;
      const route=remove?parent:id;
      history.replaceState(null,'',route?'#/asset/'+encodeURIComponent(route):'#/assets?type=motifs');
      location.reload();
    }catch(e){
      status.textContent=e.message;busy=false;
      form.querySelectorAll('button').forEach(b=>b.disabled=false);
    }
  }
  form.onsubmit=e=>{e.preventDefault();save()};
  const remove=form.querySelector('[data-remove]');
  if(remove)remove.onclick=()=>{if(confirm('解散这个分类？保留子分类和纹样，解除当前归类。'))save(true)};
  dialog.showModal();input.focus();
}

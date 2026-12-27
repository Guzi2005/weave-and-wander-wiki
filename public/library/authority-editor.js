import {systems,relations,subjectRoles,refPrefix,parseMappings,externalURL} from './authority-systems.js';
import {mappedRows} from './authority.js';
import {register} from './authority-register.js';

export function mappingEditor(el,row){
  const form=el('form',{class:'mapping-form'}),fields=el('div'),message=el('output',{'aria-live':'polite'});
  const button=text=>el('button',{type:'button',text});
  const add=button('＋ 添加标识'),save=el('button',{type:'submit',text:'保存修订'});
  const cache=new Map(),lists=new Map();
  const entries=key=>{
    if(!cache.has(key))cache.set(key,register(key));
    return cache.get(key);
  };
  const options=Object.keys(systems).filter(k=>systems[k].kinds.includes(row.kind));
  const select=(name,entries,value)=>{
    const node=el('select',{name},entries.map(([k,text])=>el('option',{value:k,text})));
    if(value)node.value=value;
    return node;
  };
  function append(ref={}){
    const system=select('system',options.map(k=>[k,systems[k].label]),ref.system);
    const input=(name,value='',type='text')=>el('input',{type,name,value,required:'',maxlength:'200'});
    const value=input('value',ref.value),original=input('original',ref.original),edition=input('edition',ref.edition);
    const date=input('date',ref.date||new Date().toISOString().slice(0,10),'date');
    const relation=select('relation',Object.entries(relations),ref.relation||'related');
    const status=select('status',[['pending','待核'],['verified','已核对']],ref.status);
    const remove=button('移除'),source=el('a',{target:'_blank',rel:'noopener',text:'核对原页 ↗'});
    const role=row.kind==='非遗项目'?select('role',[['','未分组'],...subjectRoles.map(k=>[k,k])],ref.role):null;
    const field=el('fieldset',{},[
      ...[['规范',system],['编码',value],['原名',original],['关系',relation],...(role?[['主题类别',role]]:[]),['版本或修订号',edition],['记录日期',date],['核验',status]]
        .map(([text,node])=>el('label',{},[text,node])),source,remove
    ]);
    function preview(){
      const code=value.value.trim(),key=system.value;
      source.href=systems[key].pattern.test(code)?externalURL(key,code):systems[key].source;
    }
    function refresh(){
      const key=system.value,sample=key==='DPLACE';
      if(sample)relation.value='sample';
      else if(relation.value==='sample')relation.value='related';
      for(const o of relation.options)o.disabled=(o.value==='sample')!==sample;
      if(!lists.has(key)){
        const list=el('datalist',{id:'codes-'+crypto.randomUUID()},entries(key).map(item=>el('option',{value:item.value,text:item.original})));
        lists.set(key,list);
        form.append(list);
      }
      value.setAttribute('list',lists.get(key).id);
      if(!edition.value)edition.value=systems[key].edition;
      preview();
    }
    refresh();
    system.onchange=()=>{if(role)role.value='';value.value=original.value=edition.value='';status.value='pending';refresh();};
    value.oninput=()=>{
      if(role)role.value='';
      status.value='pending';
      const entry=entries(system.value).find(e=>e.value===value.value.trim());
      original.value=entry?.original||'';
      edition.value=entry?.uses[0]?.ref.edition||systems[system.value].edition;
      preview();
    };
    remove.onclick=()=>field.remove();
    fields.append(field);
  }
  for(const r of row.refs)if(Object.hasOwn(systems,r.system))append(r);
  add.onclick=()=>append();
  form.append(fields,add,save,message);
  form.onsubmit=async event=>{
    event.preventDefault();
    save.disabled=true;
    try{
      const inputs=[...fields.children].map(group=>Object.fromEntries([...group.elements].filter(n=>n.name).map(n=>[n.name,n.value.trim()])));
      const refs=parseMappings(row.kind,inputs);
      for(const ref of refs)if(ref.status==='verified'&&ref.relation==='exact'){
        const conflict=mappedRows.find(a=>a!==row&&a.refs.some(r=>r.status==='verified'&&r.relation==='exact'&&r.system===ref.system&&r.value===ref.value));
        if(conflict)throw Error('该编码已与「'+conflict.name+'」等同，请核对范围');
      }
      const response=await fetch('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:refPrefix+row.id,revision:row.revision||0,changes:[[0,'references',JSON.stringify(inputs)]]})});
      if(!response.ok)throw Error((await response.json()).error||'保存失败');
      location.reload();
    }catch(e){message.textContent=e.message;save.disabled=false;}
  };
  return el('details',{class:'mapping-editor'},[el('summary',{text:'编辑外部标识'}),form]);
}

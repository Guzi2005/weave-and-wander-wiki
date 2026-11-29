export function catalogSearch(form,query,el){
  form.id='ich-catalog-filter';
  const button=el('button',{type:'button',class:'ich-search-toggle',title:'筛选名录','aria-label':'筛选名录','aria-controls':form.id,'aria-expanded':'false'});
  button.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>';
  const field=query.closest('label');
  field.classList.add('ich-search-field');
  function expand(value){
    if(form.classList.contains('query-expanded')===value)return;
    const before=query.getBoundingClientRect().width;
    form.classList.toggle('query-expanded',value);
    const after=query.getBoundingClientRect().width;
    if(before&&after&&before!==after&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      query.getAnimations().forEach(animation=>animation.cancel());
      query.animate([{width:before+'px'},{width:after+'px'}],{duration:240,easing:'cubic-bezier(.2,.7,.25,1)'});
    }
  }
  function toggle(open){
    button.setAttribute('aria-expanded',String(open));
    form.hidden=!open;
    if(!open){form.classList.remove('query-expanded');button.focus();}
  }
  form.hidden=true;
  button.onclick=()=>toggle(form.hidden);
  query.addEventListener('focus',()=>expand(true));
  form.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();toggle(false);}});
  return el('section',{class:'ich-search-tools'},[button,form]);
}

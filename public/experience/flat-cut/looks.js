import {lookFor,styles} from './portrait.js';

export function installLooks(q,listen,view,expand){
  const box=q('.fc-form'),toggle=document.createElement('button'),panel=document.createElement('section');
  toggle.textContent='外观';toggle.hidden=true;toggle.type='button';
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-controls','fc-looks');
  box.querySelector('nav').append(toggle);
  panel.id='fc-looks';panel.hidden=true;
  const buttons=(field,values)=>Object.entries(values).map(([k,v])=>
    '<button type="button" data-look="'+field+'" value="'+k+'">'+v+'</button>').join('');
  panel.innerHTML='<div>'+buttons('mode',{skin:'肤色',white:'白模'})+
    '<button type="button" data-focus>看脸</button><button type="button" data-full>全身</button></div>'+
    '<div>'+buttons('hair',styles)+'</div><div data-pigment>'+
    Object.entries({skin:'肤色',iris:'瞳色',locks:'发色'}).map(([k,v])=>
      '<label><input type="color" data-tone="'+k+'">'+v+'</label>').join('')+'</div>';
  q('.fc-model').append(panel);
  let kind,look;
  function show(open){
    panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
    if(open){
      q('.fc-measures').hidden=true;q('[data-measure]').setAttribute('aria-expanded','false');
      view().measure();
    }
  }
  function sync(){
    view().appearance(look);
    for(const b of panel.querySelectorAll('[data-look]'))b.setAttribute('aria-pressed',String(look[b.dataset.look]===b.value));
    for(const b of panel.querySelectorAll('[data-tone]'))b.value=look[b.dataset.tone];
    panel.querySelector('[data-pigment]').hidden=look.mode==='white';
  }
  const key=()=>'workshop.flat-cut.look.'+kind;
  function change(field,value){
    look[field]=value;sync();
    try{localStorage.setItem(key(),JSON.stringify(look))}catch{}
  }
  listen(toggle,'click',()=>show(panel.hidden));
  listen(panel,'click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.look)change(b.dataset.look,b.value);
    if(b.hasAttribute('data-focus')){
      if(q('.fc-stage').clientHeight<540)expand();
      requestAnimationFrame(()=>view()?.portraitView());
    }
    if(b.hasAttribute('data-full'))view().fit();
  });
  listen(panel,'input',e=>{if(e.target.dataset.tone)change(e.target.dataset.tone,e.target.value)});
  listen(q('.fc'),'pointerdown',e=>{if(!panel.contains(e.target)&&e.target!==toggle&&!e.target.hasAttribute('data-form'))show(false)});
  listen(window,'keydown',e=>{if(e.key==='Escape')show(false)});
  return next=>{
    kind=next;
    toggle.hidden=kind==='doll';
    q('.fc-relief').hidden=!toggle.hidden;
    if(toggle.hidden){show(false);return}
    look=lookFor(kind);
    try{
      const saved=JSON.parse(localStorage.getItem(key()));
      if(saved){
        if(Object.hasOwn(styles,saved.hair))look.hair=saved.hair;
        if(saved.mode==='white')look.mode='white';
        for(const k of ['skin','iris','locks'])if(/^#[0-9a-f]{6}$/i.test(saved[k]))look[k]=saved[k];
      }
    }catch{}
    sync();
  };
}

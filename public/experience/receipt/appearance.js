const key='ww.memo-press.look.v1';
const defaults={typeface:'dot',fontSize:14,leading:1.65,photoStyle:'color',autoArt:true,showCode:true,showDate:true};
export function setupAppearance({$,example,notice}){
  const dialog=$('#appearance'), root=document.documentElement;
  const ranges=[['fontSize','sizeValue'],['leading','leadingValue']];
  const switches=['autoArt','showCode','showDate'];
  let saved={...defaults}, values;
  try{
    const stored=JSON.parse(localStorage.getItem(key));
    for(const k of Object.keys(defaults)){
      if(typeof stored?.[k]===typeof defaults[k]) saved[k]=stored[k];
    }
  }catch{/* Show defaults when storage isn't available. */}
  function apply(){
    root.dataset.font=values.typeface;
    root.dataset.photos=values.photoStyle;
    root.classList.toggle('no-motifs',!values.autoArt);
    root.classList.toggle('no-code',!values.showCode);
    root.classList.toggle('no-date',!values.showDate);
    root.style.setProperty('--ticket-size',values.fontSize+'px');
    root.style.setProperty('--leading',values.leading);
  }
  function sync(source){
    values={...source};
    for(const [k,id] of ranges){
      const range=$('#'+k);
      range.value=values[k];
      values[k]=range.valueAsNumber;
      $('#'+id).value=range.value;
    }
    for(const k of switches) $('#'+k).checked=values[k];
    for(const k of ['photoStyle','typeface']){
      const buttons=[...$('#'+k).children];
      if(!buttons.some(b=>b.dataset.value===values[k])) values[k]=defaults[k];
      for(const b of buttons){
        b.setAttribute('aria-pressed',b.dataset.value===values[k]);
        b.onclick=()=>sync({...values,[k]:b.dataset.value});
      }
    }
    apply();
  }
  for(const [k,id] of ranges){
    const range=$('#'+k), number=$('#'+id);
    range.oninput=()=>sync({...values,[k]:range.valueAsNumber});
    number.oninput=()=>{
      if(!number.validity.valid||number.value==='') return;
      values[k]=number.valueAsNumber;
      range.value=number.value;
      apply();
    };
    number.onchange=number.onblur=()=>sync({...values,[k]:number.value===''?values[k]:number.valueAsNumber});
  }
  for(const k of switches) $('#'+k).onchange=e=>sync({...values,[k]:e.target.checked});
  $('#look').onclick=()=>{
    sync(saved);
    $('#proof').replaceChildren(example());
    $('#proof').inert=true;
    dialog.querySelector('[role=alert]').textContent='';
    dialog.showModal();
  };
  $('#defaults').onclick=()=>sync(defaults);
  $('#saveLook').onclick=()=>{
    try{localStorage.setItem(key,JSON.stringify(values));}
    catch{dialog.querySelector('[role=alert]').textContent='保存失败，请检查浏览器存储空间。';return;}
    saved={...values};
    dialog.close();
    notice('已保存外观');
  };
  dialog.addEventListener('close',()=>{
    $('#proof').replaceChildren();
    sync(saved);
  });
  sync(saved);
}

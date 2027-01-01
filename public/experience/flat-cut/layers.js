import {isCrown} from '../../library/wardrobe-hair.js';
import {formHats} from './doll-outfit.js';
import {placeWear} from '../../library/wear-order.js';
import {fillCloset,wardrobe} from '../../library/wear-closet.js';
import {apronSettings} from '../../library/plain-apron.js';
import {createWearRail} from '../../library/wear-rail.js';
import {adultShirt,start,readGraph,schema} from './graph.js';
import {PLEATED_SKIRT_PRESETS} from '../../library/profile-wardrobe-nodes.js';
import {esc} from './sheet.js';

export function createCutLayers({q,listen,signal,shelf,notice,getView,current,show,recolor}){
  const toggle=q('[data-layers]'),panel=q('.fc-stack'),host=q('.fc-outfit');
  const closet=q('.fc-closet'),stock=q('.fc-stock'),remove=q('[data-remove]'),visible=q('[data-visible]');
  const choices={},state={},items=new Map(),hidden=new Set();
  let plan={order:['current'],groups:[]},active='current',seq=0,kind,adapt;
  const options=q('.fc-layer-options'),stage=q('.fc-model');
  const tools=document.createElement('div');tools.className='fc-model-tools';
  tools.append(toggle,q('.fc-form'),q('.fc-cloth'));stage.append(tools);
  let expanded=false;
  const graphFor=id=>id==='current'?current():items.get(id);
  function position(){
    if(panel.hidden)return;
    const tile=[...host.querySelectorAll('[data-wear]')].find(t=>t.dataset.wear.split(',').includes(active));
    if(!tile)return;
    const bounds=stage.getBoundingClientRect(),rect=tile.getBoundingClientRect();
    const list=tile.parentNode.getBoundingClientRect();
    if(rect.bottom<list.top||rect.top>list.bottom){panel.hidden=true;expanded=false;return}
    panel.style.left=(rect.right-bounds.left+8)+'px';
    panel.style.top=Math.max(tools.offsetHeight+16,Math.min(rect.top-bounds.top,bounds.height-panel.offsetHeight-q('.fc-pose').offsetHeight-18))+'px';
  }
  const close=()=>{expanded=false;panel.hidden=true};
  listen(q('[data-dismiss]'),'click',close);
  listen(stage,'pointerdown',e=>{if(!panel.contains(e.target)&&!host.contains(e.target))close()});
  listen(stage,'keydown',e=>{if(e.key==='Escape')close()});
  const observer=new ResizeObserver(()=>{
    stage.style.setProperty('--fc-stack-top',(tools.offsetHeight+17)+'px');
    stage.style.setProperty('--fc-stack-bottom',(q('.fc-pose').offsetHeight+18)+'px');
    position();
  });
  for(const el of [stage,panel,tools,q('.fc-pose')])observer.observe(el);
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  function settings(g){
    options.replaceChildren();
    if(g.apron)return;
    function field(label,input){
      const row=document.createElement('label');
      row.append(label,input);options.append(row);
    }
    const rebuild=()=>{g.version=(g.version||0)+1;apply()};
    if(g.style==='pleated'){
      const select=document.createElement('select');
      for(const [id,title] of PLEATED_SKIRT_PRESETS)select.add(new Option(title,id));
      select.value=g.pleatedPreset||'blue';
      select.onchange=()=>{g.pleatedPreset=select.value;delete g.tint;rebuild()};
      field('预设',select);
    }
    const colors=g.slot?(['top','bottom'].includes(g.slot)?[g.tint]:[]):[...new Set(g.pieces.map(p=>p.color))];
    colors.forEach((color,i)=>{
      const input=document.createElement('input');input.type='color';input.value=color||'#ffffff';
      input.onchange=()=>{
        if(active==='current')return recolor(color,input.value);
        if(g.slot)g.tint=input.value;
        else for(const p of g.pieces)if(p.color===color)p.color=input.value;
        rebuild();
      };
      field(g.slot?'染色':colors.length>1?'布色 '+(i+1):'布色',input);
    });
    if(g.tint){
      const reset=document.createElement('button');reset.textContent='原色';
      reset.onclick=()=>{delete g.tint;rebuild()};options.append(reset);
    }
  }
  const rail=createWearRail(host,choices,()=>getView()?.layerParts(),id=>{
    expanded=active!==id||!expanded;active=id;draw();
  },()=>{plan=JSON.parse(state.wearLayers);apply()},()=>plan,openCloset);
  signal.addEventListener('abort',()=>rail.reset(),{once:true});
  function openCloset(){
    close();
    if(!closet.hidden){closet.hidden=true;return}
    if(q('.fc').dataset.layout!=='both')show('both');
    closet.hidden=false;
    q('[data-close-closet]').focus();
    const entries=wardrobe.filter(([,slot,key])=>slot==='plainApron'||key==='ukrainian'||slot==='hat'&&formHats.has(key)||kind==='doll'&&key!=='ua-tucked-skirt');
    entries.push(['上衣','paper','short','短罩衫','/experience/flat-cut/short.webp'],['上衣','paper','coat','对襟外衣','/experience/flat-cut/coat.webp']);
    for(const [key,name] of Object.entries({stripe:'条纹罩裙',green:'绿裙单带',black:'黑裙双带'}))
      entries.push(['下装','paper','ua-tucked-skirt-'+key,name,'/experience/flat-cut/ua-tucked-skirt-'+key+'.webp']);
    for(const row of shelf.list())if(row.payload?.schema===schema)
      entries.push(['抽屉','paper','saved:'+row.id,row.name,'/library/icons/tabler/hanger.svg']);
    fillCloset(stock,entries.sort((a,b)=>Number(a[0]==='围裙')-Number(b[0]==='围裙')),add,rail);
  }
  listen(q('[data-close-closet]'),'click',()=>closet.hidden=true);
  listen(closet,'keydown',e=>{if(e.key==='Escape')closet.hidden=true});
  function draw(){
    if(host.hidden)return;
    const name=id=>id==='current'?current().name:items.get(id).name;
    for(const id of plan.order)choices[id]=[['default',esc(name(id))]];
    panel.querySelector('span').textContent=name(active);
    remove.hidden=active==='current';
    visible.textContent=hidden.has(active)?'显示':'隐藏';
    const g=graphFor(active);
    panel.hidden=!expanded;
    if(expanded)settings(g);
    if(g?.slot&&kind!=='doll'&&!formHats.has(g.style))panel.querySelector('span').textContent+=' · 仅小人';
    const controls=q('.fc-apron');
    controls.hidden=!g?.apron;
    if(g?.apron)for(const el of controls.querySelectorAll('[name]')){
      el.value=g.apron[el.name];if(el.type==='range')el.nextElementSibling.value=el.value;
    }
    rail.render(state,active);
    for(const [id,g] of items)if(g.slot==='hat'||g.slot==='braidStyle'){
      const thumb=host.querySelector('[data-thumb="'+id+'"]');
      const row=wardrobe.find(([,slot,key])=>slot===g.slot&&key===g.style);
      if(thumb&&row)thumb.src=row[4]||'/assets/node-styles/'+g.style+'.webp';
    }
    host.querySelector('.wear-list').onscroll=position;
    position();
    for(const tile of host.querySelectorAll('[data-wear]'))
      tile.style.opacity=tile.dataset.wear.split(',').every(id=>hidden.has(id))?'.45':'';
  }
  function apply(){
    getView()?.setLayers(items,kind,adapt,plan.order,hidden);
    draw();
  }
  listen(toggle,'click',()=>{
    close();host.hidden=!host.hidden;
    if(!host.hidden){
      if(q('[data-measure]').getAttribute('aria-expanded')==='true')q('[data-measure]').click();
      if(!q('#fc-wear-options').hidden)q('[data-fc=wear]').click();
    }
    toggle.setAttribute('aria-expanded',String(!host.hidden));
    if(host.hidden){rail.reset();closet.hidden=true}
    else draw();
  });
  for(const el of [q('[data-measure]'),q('[data-fc=wear]')])listen(el,'click',()=>{
    queueMicrotask(()=>{if(!host.hidden&&el.getAttribute('aria-expanded')==='true')toggle.click()});
  });
  // A crown braid and a fitted hat occupy the same volume.
  function makeRoom(graph){
    const crown=g=>g?.slot==='braidStyle'&&isCrown(g.style);
    for(const [id,g] of items){
      if((graph.slot==='hat'&&crown(g))||(crown(graph)&&g.slot==='hat'))hidden.add(id);
    }
  }
  function add([,slot,key,name],before){
    const saved={active,plan:structuredClone(plan),hidden:new Set(hidden),items:new Map(items)};
    try{
      const graph=slot==='plainApron'?{name,apron:apronSettings({apronStyle:key})}:
        key==='ukrainian'?adultShirt():
        slot!=='paper'?{name,slot,style:key}:
        key.startsWith('saved:')?readGraph(shelf.list().find(r=>String(r.id)===key.slice(6))?.payload):start(key);
      // A hat or hairstyle replaces its previous selection in place.
      makeRoom(graph);
      const replace=!['paper','top','bottom','plainApron'].includes(slot)&&
        plan.order.find(id=>graphFor(id)?.slot===slot);
      if(replace){
        graph.version=(items.get(replace).version||0)+1;
        active=replace;items.set(active,graph);hidden.delete(active);
        placeWear(plan,active,before);expanded=false;apply();return;
      }
      active='cut'+(++seq);
      items.set(active,graph);
      // The first tile is outermost. A manual drop overrides default dressing order.
      const rank=g=>['hat','braidStyle','kraika','barkBelt'].includes(g.slot)?-1:g.slot==='shoes'?3:g.apron?0:g.slot==='bottom'||g.source?.preset==='ua-tucked-skirt'?1:2;
      const anchor=plan.order.find(id=>rank(graphFor(id))>=rank(graph));
      const first=plan.groups.find(group=>group.includes(anchor))?.[0]??anchor;
      plan.order.splice(first===undefined?plan.order.length:plan.order.indexOf(first),0,active);
      expanded=false;
      placeWear(plan,active,before);
      apply();
    }catch(error){
      console.error(error);
      plan=saved.plan;active=saved.active;
      hidden.clear();items.clear();
      saved.hidden.forEach(id=>hidden.add(id));saved.items.forEach((g,id)=>items.set(id,g));
      apply();notice('这件作品无法试穿',true);
    }
  }
  listen(q('.fc-apron'),'input',e=>{
    const el=e.target,g=items.get(active);
    if(!g?.apron)return;
    g.apron={...g.apron,[el.name]:el.type==='range'?el.valueAsNumber:el.value};
    apply();
  });
  listen(visible,'click',()=>{
    if(hidden.delete(active))makeRoom(graphFor(active));
    else hidden.add(active);
    apply();
  });
  listen(remove,'click',()=>{
    if(!items.delete(active))return;
    hidden.delete(active);
    const keep=id=>id!==active;
    plan.order=plan.order.filter(keep);
    plan.groups=plan.groups.map(group=>group.filter(keep)).filter(group=>group.length>1);
    active='current';close();apply();
  });
  return (body,fit)=>{
    if(kind!==body){close();closet.hidden=true}
    kind=body;adapt=fit;apply();
  };
}

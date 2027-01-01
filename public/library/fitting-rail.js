import {createWearRail} from './wear-rail.js';
import {wearPlan,reverseWear,addWear,revealWear} from './wear-order.js';
import {openWardrobe,wardrobe} from './wear-closet.js';
import {PLEATED_SKIRT_PRESETS} from './profile-wardrobe-nodes.js';

export function fittingRail({host,fields,choices,parts,change,select,entries=wardrobe,primary,openPanel,external}){
  const hanger=document.createElement('button'),box=document.createElement('section');
  hanger.type='button';hanger.className='wear-hanger';hanger.title='穿搭层次';
  hanger.setAttribute('aria-label',hanger.title);
  hanger.innerHTML='<img src="/library/icons/tabler/hanger.svg" alt="">';
  box.className='wear-edit';box.hidden=true;
  host.classList.add('wear-viewport');host.append(hanger,box);
  let state,active,editing,plan;
  const close=()=>{editing=null;box.hidden=true};
  const view=s=>{
    const plan=reverseWear(wearPlan(s));
    // Keep ungrouped footwear below the garments in the visual stack.
    if(!plan.groups.some(g=>g.includes('shoes'))&&plan.order[0]==='shoes')plan.order.push(plan.order.shift());
    return plan;
  };
  const rail=createWearRail(host,choices,parts,idSelect,()=>{
    state.wearLayers=JSON.stringify(reverseWear(JSON.parse(state.wearLayers)));close();change();
  },view,()=>{
    close();openPanel?.();
    openWardrobe(fields,(slot,key,name,before)=>{
      active=addWear(state,slot,key,before);
      change(active);
    },entries,rail);
  });
  const nav=rail.element;
  function toggle(open){
    nav.hidden=!open;hanger.setAttribute('aria-expanded',String(open));
    if(!open){close();fields.querySelector('.wear-closet')?.remove();rail.reset()}
    else if(state)render(state,active);
  }
  toggle(false);
  hanger.onclick=()=>toggle(nav.hidden);
  function idSelect(id,tab){
    const prev=editing;close();active=id;
    fields.querySelector('.wear-closet')?.remove();
    select?.(id,tab);
    if(prev!==id){editing=id;menu()}
  }
  function position(){
    if(!editing)return;
    const tile=Array.from(nav.querySelectorAll('[data-wear]')).find(b=>b.dataset.wear===editing);
    if(!tile)return close();
    const a=tile.getBoundingClientRect(),r=host.getBoundingClientRect(),b=tile.parentElement.getBoundingClientRect();
    if(a.bottom<=b.top||a.top>=b.bottom)return close();
    box.style.left=a.right-r.left+7+'px';
    box.style.top=Math.max(5,Math.min(a.top-r.top,r.height-box.offsetHeight-6))+'px';
  }
  function menu(){
    const id=editing;if(!id||!plan.order.includes(id))return close();
    const [slot,extra]=id.split(':'),key=extra||state[slot]||'default';
    const title=nav.querySelector('[data-wear="'+id+'"]')?.title;
    box.replaceChildren();
    const label=document.createElement('strong');label.textContent=external&&id==='bottom'?'百褶裙':title;
    box.append(label);
    const update=()=>{state.wearLayers=JSON.stringify(plan);change(id)};
    function button(title,fn){
      const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;box.append(b);
    }
    function field(text,input){
      const row=document.createElement('label');row.append(text,input);box.append(row);
    }
    if(external&&id==='bottom')button('裙片与预设',external);
    else{
      if(slot==='bottom'&&key==='pleated'){
        const presets=document.createElement('select');
        for(const [value,name] of PLEATED_SKIRT_PRESETS)presets.add(new Option(name,value));
        presets.value=state.pleatedPreset||'blue';
        presets.onchange=()=>{state.pleatedPreset=presets.value;update()};
        field('预设',presets);
      }
      const prop=primary==='plainApron'&&slot==='plainApron'?'apronColor':({top:'topColor',bottom:'bottomColor',shoes:'shoesColor',plainApron:'plainColor',hat:'hatColor',sockLength:'sockColor'})[slot];
      if(prop){
        const input=document.createElement('input');input.type='color';
        const target=extra?plan.colors:state,k=extra?id:prop;
        input.value=target[k]||'#ffffff';
        input.onchange=()=>{target[k]=input.value;update()};
        field('配色',input);
        if(target[k])button('原色',()=>{delete target[k];update()});
      }
    }
    const hidden=new Set(plan.hidden);
    button(hidden.has(id)?'显示':'隐藏',()=>{
      if(hidden.has(id))revealWear(plan,state,id);
      else plan.hidden=[...hidden,id];
      update();
    });
    if(id!==primary&&(extra||state[slot]&&state[slot]!=='default'))button('移除',()=>{
      close();
      if(extra){
        plan.order=plan.order.filter(x=>x!==id);delete plan.colors[id];
        plan.groups=plan.groups.map(g=>g.filter(x=>x!==id)).filter(g=>g.length>1);
      }else delete state[slot];
      if(plan.hidden)plan.hidden=plan.hidden.filter(x=>x!==id);
      state.wearLayers=JSON.stringify(plan);
      state.wearLayers=JSON.stringify(wearPlan(state));change();
    });
    box.hidden=false;position();
  }
  function render(s,id){
    state=s;active=id;plan=wearPlan(s);
    if(nav.hidden)return;
    rail.render(s,id);
    for(const b of nav.querySelectorAll('[data-wear]')){
      b.style.opacity=b.dataset.wear.split(',').every(k=>plan.hidden?.includes(k))?'.45':'';
    }
    nav.querySelector('.wear-list').onscroll=position;
    if(editing)menu();
  }
  const outside=e=>{if(!nav.contains(e.target)&&!box.contains(e.target))close()};
  host.addEventListener('pointerdown',outside,true);
  box.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};
  return {render,element:nav,enable(on){hanger.hidden=!on;if(!on)toggle(false)},reset(){toggle(false)},
    dispose(){rail.reset();host.removeEventListener('pointerdown',outside,true);box.remove();hanger.remove();nav.remove()}};
}

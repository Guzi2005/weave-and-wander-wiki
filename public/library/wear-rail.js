import {BRAID_STYLE_CHOICES} from './wardrobe-hair.js';
import {wearPlan,combine,moveTogether} from './wear-order.js';
import {preview} from './wear-preview.js';
import {lineIcon} from './line-icons.js';

const menus={braidStyle:'hair',plainApron:'bottom',simunaBeads:'ensemble',glasses:'eyewear',sockLength:'socks',legWarmers:'socks',umbrella:'hand',staffBadge:'modern',armband:'modern',
  simunaApron:'ensemble',kraika:'bottom',barkBelt:'bottom',estonianBelt:'bottom',waistKnot:'bottom'};
const labels={plainApron:'基础围裙',simunaBeads:'西穆纳珠串',hat:'帽子',headband:'绑带',glasses:'眼镜',earrings:'耳饰',flower:'装饰花',jewelry:'项链',pendant:'挂件',
  heroBand:'英雄带',bracelet:'手串',sockLength:'袜子',legWarmers:'腿套',umbrella:'手持',staffBadge:'工牌',armband:'袖章',
  simunaApron:'围裙',kraika:'织腰带',barkBelt:'树皮腰带',estonianBelt:'织带',waistKnot:'腰结'};
const covers={simunaBeads:'simuna-beads',heroBand:'yi-hero-band',legWarmers:'leg-warmers-model',glasses:'glasses',simunaApron:'simuna-apron',
  kraika:'kraika',barkBelt:'bark-belt',estonianBelt:'kirivoo',bracelet:'ainu-bracelet',umbrella:'yi-yellow-umbrella',staffBadge:'staff-badge',armband:'armband',
  jewelry:'ainu-necklace',flower:'five-petal-flower',pendant:'knotting',headband:'norse-band',hat:'beret'};
const icon=name=>'/library/icons/tabler/'+name+'.svg';
export function createWearRail(host,choices,getParts,select,save,planFor=wearPlan,add){
  const rail=document.createElement('nav');
  rail.className='wear-rail';rail.setAttribute('aria-label','穿搭层次');
  host.append(rail);
  let state,plan,active,drag,skipClick=false,pick=false,selected=new Set(),open=new Set(),timer;
  function commit(){
    state.wearLayers=JSON.stringify(plan);
    save();
  }
  const title=id=>{
    const [slot,value]=id.split(':');
    if(slot==='braidStyle')return BRAID_STYLE_CHOICES.find(([id])=>id===state[slot])?.[1]||'发型';
    if(slot==='plainApron'&&state[slot]==='rear-apron-blue')return '蓝地屁股帘';
    if(slot==='plainApron'&&state[slot]==='rear-apron-anhui')return '安徽屁股帘';
    return choices[slot]?.find(([v])=>v===(value||state[slot]||'default'))?.[1]||labels[id]||slot;
  };
  function thumb(id){
    const slot=id.split(':')[0];
    const cover=slot==='plainApron'&&['plain-apron','rear-apron-blue','rear-apron-anhui'].includes(state[slot])?state[slot]:slot==='jewelry'&&state.necklacePreset==='nmp-seeds'?'nmp-seeds':slot==='bracelet'&&['shibazi-daci','shibazi-jiming'].includes(state.bracelet)?state.bracelet:covers[id];
    const url=cover?'/assets/node-styles/'+cover+'.webp':icon(({shoes:'shoe',sockLength:'sock',earrings:'ear',top:'shirt'})[slot]||'hanger');
    return '<img alt="" data-thumb="'+id+'" src="'+url+'">';
  }
  const observed=new WeakSet();
  function images(attempt=0){
    if(!rail.isConnected||rail.closest('dialog')?.open===false)return;
    const parts=getParts?.();
    // A slow GLB may replace a perfectly valid placeholder mesh.
    for(const task of parts?.pendingWear||[]){
      if(observed.has(task))continue;
      observed.add(task);
      task.then(()=>{clearTimeout(timer);timer=setTimeout(images,50)},()=>{});
    }
    let wait=!parts;
    if(parts)for(const img of rail.querySelectorAll('[data-thumb]')){
      const id=img.dataset.thumb;
      if(!parts[id]){if(choices[id.split(':')[0]])wait=true;continue;}
      const url=preview(parts[id]);
      if(url)img.src=url;
    }
    if(wait&&attempt<8)timer=setTimeout(()=>images(attempt+1),350);
  }
  function render(s,key){
    clearTimeout(timer);
    state=s;active=key;plan=planFor(s);
    for(const id of selected)if(!plan.order.includes(id))selected.delete(id);
    for(const id of open)if(!plan.groups.some(g=>g[0]===id))open.delete(id);
    const scroll=rail.querySelector('.wear-list')?.scrollTop||0;
    const tiles=[];
    for(const id of plan.order){
      const group=plan.groups.find(g=>g.includes(id));
      const expanded=group&&open.has(group[0]);
      if(group&&id!==group[0]&&!expanded)continue;
      if(!group||id===group[0]){
        const ids=group||[id];
        const text=group?(expanded?'收起组合':'展开组合')+' · '+ids.map(title).join('、'):title(id);
        tiles.push('<button type="button" data-wear="'+ids.join(',')+'" aria-label="'+text+'" title="'+text+'" '+
          (group?'aria-expanded="'+!!expanded+'"':'')+' aria-pressed="'+ids.some(x=>pick?selected.has(x):x===key)+'">'+ids.slice(0,4).map(thumb).join('')+'</button>');
      }
      if(expanded)tiles.push('<button type="button" class="wear-child" data-wear="'+id+'" aria-label="'+title(id)+'" title="'+title(id)+'" aria-pressed="'+(pick?selected.has(id):id===key)+'">'+thumb(id)+'</button>');
    }
    const action=(name,label,art,pressed=false)=>'<button type="button" data-action="'+name+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+pressed+'">'+art+'</button>';
    rail.innerHTML='<div class="wear-list">'+tiles.join('')+'</div>'+
      (add?action('add','打开衣橱','<img alt="" src="'+icon('plus')+'">'):'')+
      action('group',pick?(selected.size>1?'确认合并':'取消合并'):'合并 · 选择多层后确认',pick?lineIcon('check'):'<img alt="" src="'+icon('hierarchy')+'">',pick)+
      (pick?'<small>选择多层<br>点勾合并</small>':plan.groups.some(g=>open.has(g[0]))?action('split','拆分已展开组合','<img alt="" src="'+icon('scissors')+'">'):'');
    rail.querySelector('.wear-list').scrollTop=scroll;
    timer=setTimeout(images,60);
  }
  rail.onclick=e=>{
    if(skipClick)return;
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.action==='add')return add();
    if(b.dataset.action==='group'){
      if(pick&&selected.size>1)combine(plan,[...selected]);
      const changed=pick&&selected.size>1;
      pick=!pick;selected.clear();
      if(changed)commit();else render(state,active);
      return;
    }
    if(b.dataset.action==='split'){
      plan.groups=plan.groups.filter(g=>!open.has(g[0]));open.clear();commit();return;
    }
    const ids=b.dataset.wear.split(','),id=ids[0];
    if(pick){
      const remove=ids.every(x=>selected.has(x));
      for(const x of ids)remove?selected.delete(x):selected.add(x);
    }else if(ids.length>1){
      open.has(id)?open.delete(id):open=new Set([id]);
    }else{
      const slot=id.split(':')[0];
      select(id,menus[slot]||(choices[slot]||['hat','headband','earrings'].includes(slot)?slot:'jewelry'));
      return;
    }
    render(state,active);
  };
  rail.onkeydown=e=>{
    if(!e.altKey||!['ArrowUp','ArrowDown'].includes(e.key))return;
    const b=e.target.closest('[data-wear]');
    if(!b)return;
    e.preventDefault();
    const buttons=[...b.parentNode.children].filter(n=>n.classList.contains('wear-child')===b.classList.contains('wear-child'));
    const next=buttons[buttons.indexOf(b)+(e.key==='ArrowDown'?1:-1)];
    if(!next)return;
    const ids=b.dataset.wear.split(','),other=next.dataset.wear.split(',');
    const dest=plan.order.indexOf(other[0])+(e.key==='ArrowDown'?other.length-ids.length:0);
    moveTogether(plan,ids,dest);commit();
    rail.querySelector('[data-wear="'+ids.join(',')+'"]')?.focus();
  };
  rail.onpointerdown=e=>{
    const b=e.target.closest('[data-wear]');
    if(!b||e.button!==0||pick||drag)return;

    const rect=b.getBoundingClientRect();
    drag={b,x:e.clientX,y:e.clientY,pointer:e.pointerId,rect,started:performance.now(),scroll:b.parentNode.scrollTop};
    b.setPointerCapture(e.pointerId);
  };
  rail.onpointermove=e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    const {b,rect,x,y}=drag;
    if(!drag.ghost){
      if(Math.hypot(e.clientX-x,e.clientY-y)<5)return;
      if(e.pointerType==='touch'&&b.parentNode.scrollHeight>b.parentNode.clientHeight&&(drag.pan||performance.now()-drag.started<220)){
        drag.pan=true;b.parentNode.scrollTop=drag.scroll+y-e.clientY;return;
      }
      if(!b.classList.contains('wear-child'))for(const n of b.parentNode.querySelectorAll('.wear-child'))n.hidden=true;
      const ghost=b.cloneNode(true);
      ghost.classList.add('wear-ghost');
      ghost.style.width=rect.width+'px';ghost.inert=true;
      rail.append(ghost);drag.ghost=ghost;b.classList.add('wear-gap');
    }
    const list=b.parentNode,box=list.getBoundingClientRect();
    const {ghost}=drag;
    ghost.style.left=rect.left+e.clientX-x+'px';
    ghost.style.top=rect.top+e.clientY-y+'px';
    if(e.clientY<box.top+20)list.scrollTop-=10;
    if(e.clientY>box.bottom-20)list.scrollTop+=10;
    const child=b.classList.contains('wear-child');
    const ids=b.dataset.wear.split(',');
    const siblings=[...list.children].filter(n=>n.classList.contains('wear-child')===child);
    const before=siblings.find(n=>{
      return e.clientY<rail.getBoundingClientRect().top+n.offsetTop-list.scrollTop+n.offsetHeight/2;
    });
    if(before===b){
      drag.to=null;
      siblings.forEach(n=>n.style.transform='');
      return;
    }
    const index=before?plan.order.indexOf(before.dataset.wear.split(',')[0]):child?plan.order.indexOf(siblings.at(-1).dataset.wear)+1:plan.order.length;
    drag.to=index-ids.filter(id=>plan.order.indexOf(id)<index).length;
    const pos=siblings.indexOf(b),target=before?siblings.indexOf(before):siblings.length;
    siblings.forEach((n,i)=>n.style.transform='translateY('+((i>pos&&i<target?-1:i<pos&&i>=target?1:0)*(rect.height+6))+'px)');
  };
  rail.onpointerup=e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    const {ghost,b,to,pan}=drag;drag=null;
    if(ghost||pan){skipClick=true;setTimeout(()=>{skipClick=false;},0);}
    if(!ghost)return;
    if(to!=null)moveTogether(plan,b.dataset.wear.split(','),to);
    commit();
  };
  rail.onpointercancel=()=>{drag=null;render(state,active);};
  return {element:rail,render,reset(){clearTimeout(timer);pick=false;selected.clear();open.clear();drag=null;}};
}

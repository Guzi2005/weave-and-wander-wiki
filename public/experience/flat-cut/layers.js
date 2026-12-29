import {placeWear} from '../../library/wear-order.js';
import {fillCloset,wardrobe} from '../../library/wear-closet.js';
import {apronSettings} from '../../library/plain-apron.js';
import {createWearRail} from '../../library/wear-rail.js';
import {start,readGraph,schema} from './graph.js';
import {esc} from './sheet.js';

export function createCutLayers({q,listen,signal,shelf,notice,getView,current,show}){
  const toggle=q('[data-layers]'),panel=q('.fc-stack'),host=q('.fc-outfit');
  const closet=q('.fc-closet'),stock=q('.fc-stock'),remove=q('[data-remove]'),visible=q('[data-visible]');
  const choices={},state={},items=new Map(),hidden=new Set();
  let plan={order:['current'],groups:[]},active='current',seq=0,kind,adapt;
  const rail=createWearRail(host,choices,()=>getView()?.layerParts(),id=>{
    active=id;draw();
  },()=>{plan=JSON.parse(state.wearLayers);apply()},()=>plan,openCloset);
  signal.addEventListener('abort',()=>rail.reset(),{once:true});
  function openCloset(){
    if(!closet.hidden){closet.hidden=true;return}
    if(q('.fc').dataset.layout!=='both')show('both');
    closet.hidden=false;
    q('[data-close-closet]').focus();
    const entries=wardrobe.filter(([,slot,key])=>slot==='plainApron'||key==='ukrainian'||kind==='doll'&&key!=='ua-tucked-skirt'&&['top','bottom'].includes(slot));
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
    const g=items.get(active);
    if(g?.slot&&kind!=='doll')panel.querySelector('span').textContent+=' · 仅小人';
    const controls=q('.fc-apron');
    controls.hidden=!g?.apron;
    if(g?.apron)for(const el of controls.querySelectorAll('[name]')){
      el.value=g.apron[el.name];if(el.type==='range')el.nextElementSibling.value=el.value;
    }
    rail.render(state,active);
    for(const tile of host.querySelectorAll('[data-wear]'))
      tile.style.opacity=tile.dataset.wear.split(',').every(id=>hidden.has(id))?'.45':'';
  }
  function apply(){
    getView()?.setLayers(items,kind,adapt,plan.order,hidden);
    draw();
  }
  listen(toggle,'click',()=>{
    panel.hidden=host.hidden=!host.hidden;
    toggle.setAttribute('aria-expanded',String(!host.hidden));
    if(host.hidden){rail.reset();closet.hidden=true}
    else draw();
  });
  function add([,slot,key,name],before){
    try{
      const graph=slot==='plainApron'?{name,apron:apronSettings({apronStyle:key})}:
        key==='ukrainian'?start('long'):
        slot!=='paper'?{name,slot,style:key}:
        key.startsWith('saved:')?readGraph(shelf.list().find(r=>String(r.id)===key.slice(6))?.payload):start(key);
      active='cut'+(++seq);
      items.set(active,graph);
      if(current().source?.preset==='ua-tucked-skirt'&&!graph.source?.variant&&!graph.apron&&slot!=='bottom')plan.order.push(active);
      else plan.order.unshift(active);
      placeWear(plan,active,before);
      apply();
    }catch{items.delete(active);plan.order=plan.order.filter(id=>id!==active);active='current';notice('这份纸样无法试穿',true)}
  }
  listen(q('.fc-apron'),'input',e=>{
    const el=e.target,g=items.get(active);
    if(!g?.apron)return;
    g.apron={...g.apron,[el.name]:el.type==='range'?el.valueAsNumber:el.value};
    apply();
  });
  listen(visible,'click',()=>{
    if(!hidden.delete(active))hidden.add(active);
    apply();
  });
  listen(remove,'click',()=>{
    if(!items.delete(active))return;
    hidden.delete(active);
    const keep=id=>id!==active;
    plan.order=plan.order.filter(keep);
    plan.groups=plan.groups.map(group=>group.filter(keep)).filter(group=>group.length>1);
    active='current';apply();
  });
  return (body,fit)=>{
    if(kind!==body&&!closet.hidden)closet.hidden=true;
    kind=body;adapt=fit;apply();
  };
}

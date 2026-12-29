import {createWearRail} from '../../library/wear-rail.js';
import {start,readGraph,schema} from './graph.js';
import {esc} from './sheet.js';

export function createCutLayers({q,listen,signal,shelf,notice,getView,current}){
  const toggle=q('[data-layers]'),panel=q('.fc-stack'),host=q('.fc-outfit');
  const select=panel.querySelector('select'),remove=q('[data-remove]'),visible=q('[data-visible]');
  const choices={},state={},items=new Map(),hidden=new Set();
  let plan={order:['current'],groups:[]},active='current',seq=0,kind,adapt;
  const rail=createWearRail(host,choices,()=>getView()?.layerParts(),id=>{
    active=id;draw();
  },()=>{plan=JSON.parse(state.wearLayers);apply()},()=>plan);
  signal.addEventListener('abort',()=>rail.reset(),{once:true});
  function options(){
    select.replaceChildren(new Option('添加衣物…',''));
    for(const [key,label] of Object.entries({long:'乌克兰长衬衫',short:'短罩衫',coat:'对襟外衣',
      'ua-tucked-skirt-stripe':'条纹罩裙','ua-tucked-skirt-green':'绿裙单带','ua-tucked-skirt-black':'黑裙双带'}))
      select.add(new Option(label,key));
    for(const row of shelf.list())if(row.payload?.schema===schema)
      select.add(new Option('抽屉 · '+row.name,'saved:'+row.id));
  }
  function draw(){
    if(host.hidden)return;
    const name=id=>id==='current'?current().name:items.get(id).name;
    for(const id of plan.order)choices[id]=[['default',esc(name(id))]];
    panel.querySelector('span').textContent=name(active);
    remove.hidden=active==='current';
    visible.textContent=hidden.has(active)?'显示':'隐藏';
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
    if(host.hidden)rail.reset();
    else{options();draw()}
  });
  listen(select,'change',()=>{
    const key=select.value;select.value='';
    if(!key)return;
    try{
      const graph=key.startsWith('saved:')?readGraph(shelf.list().find(r=>String(r.id)===key.slice(6))?.payload):start(key);
      active='cut'+(++seq);
      items.set(active,graph);
      if(current().source?.preset==='ua-tucked-skirt'&&!graph.source?.variant)plan.order.push(active);
      else plan.order.unshift(active);
      apply();
    }catch{notice('这份纸样无法试穿',true)}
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
  return (body,fit)=>{kind=body;adapt=fit;apply()};
}

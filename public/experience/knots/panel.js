import {fibers,styles} from './cord.js';
import {catalog,recipe} from './routes.js';
import {ornaments,project} from './assembly.js';

export function params($,s,selected,mode,panel='form'){
  const p=catalog.find(r=>r.id===s.id),grid=p.type==='grid',pan=p.type==='pan',defaults=recipe(p.id);
  const sliders=[],markers=[];
  function add(name,label,min,max,step=1,source=s,base=defaults[name]){
    const n=source[name]??base;
    if(max-min<10&&step===1){
      sliders.push(`<fieldset><legend>${label}</legend><div class="kn-steps">${Array.from({length:max-min+1},(_,j)=>`<button data-step="${name}" data-value="${j+min}" aria-pressed="${n===j+min}" ${j+min===base?'class="kn-default" title="默认值"':''}>${j+min}</button>`).join('')}</div></fieldset>`);
    }else{
      markers.push((base-min)/(max-min)*100);
      sliders.push(`<label>${label}<output>${n}</output><span class="kn-track"><input type="range" aria-label="${label}" data-key="${name}" min="${min}" max="${max}" step="${step}" value="${n}"><i title="默认 ${base}"></i></span></label>`);
    }
  }
  const graph=s.graph,node=graph?.nodes[selected];
  if(panel==='cord'){
    for(const [field,title,values] of [['material','绳材',fibers],['style','绳样',styles]]){
      sliders.push(`<fieldset><legend>${title}</legend><div class="kn-steps">${Object.entries(values).map(([key,label])=>`<button data-cord="${field}" data-value="${key}" aria-pressed="${s[field]===key}">${label}</button>`).join('')}</div></fieldset>`);
    }
    add('diameter','绳束宽度',3,pan?8:12,.1);
    if(!graph)add('count','并线股数',1,5);
    add('density','纹理密度',0,100);
    add('relief','纹理深浅',0,100);
    add('lustre','光泽',0,100);
  }else{
    if(node){
      add('size','节点比例 %',40,200,1,node,100);
      add('angle','转角 °',-180,180,1,node,0);
      const st=node.state;
      if(st&&!st.paths){
        const type=catalog.find(r=>r.id===st.id).type;
        if(['pan','snake','square'].includes(type))add('width',type==='pan'?'横向回数':'重复次数',1,type==='pan'?4:8,1,{width:st.w},recipe(st.id).w);
        if(type==='pan')add('height','纵向回数',1,4,1,{height:st.h},recipe(st.id).h);
      }
    }else if(!s.paths){
      if(pan||grid){add('w',grid?'横格':'横向回数',grid?2:1,grid?10:4);add('h',grid?'纵格':'纵向回数',grid?2:1,grid?10:4);}
      if(['snake','square'].includes(p.type))add('w','重复次数',1,8);
      if(!grid)add('ear',['square','snake','button'].includes(p.type)?'结宽':'耳翼',16,40);
    }
    if(mode==='space'){
      add('tension','抽紧',0,100);
      add('stiffness','抗弯',0,100,1,s,30);
      add('friction','接触摩擦',0,100,1,s,35);
    }
  }
  $('.kn-params').innerHTML=sliders.join('');
  $('.kn-params').querySelectorAll('i').forEach((el,i)=>el.style.left=markers[i]+'%');
}
export function graphPanel($,s,selected,options){
  const graph=s.graph;
  const host=$('.kn-parts');
  if(!graph){
    host.innerHTML='<button data-pack>打包成节点</button>';
    return;
  }
  const ids=graph.nodes.map((n,i)=>`<button data-part="${i}" aria-pressed="${selected===i}">${i+1} · ${n.name}</button>`).join('');
  const label=k=>{const [n,p]=k.split(':').map(Number);return (n+1)+'·'+(p%2?'出':'入')+(1+(p>>1));};
  const wires=graph.edges.map(([a,b],i)=>`<button title="点击断开" data-unlink="${i}">${label(a)} ↔ ${label(b)} ×</button>`).join('');
  const inputs=graph.nodes.flatMap((node,i)=>project(node).ports.map(o=>i+':'+o.key)).filter(k=>!graph.edges.flat().includes(k));
  const ports=inputs.map(k=>`<option value="${k}">${label(k)}</option>`).join('');
  const prev=$('[data-pick]')?.value;
  host.innerHTML=`<div class="kn-inline"><select data-pick aria-label="要添加的节点"><optgroup label="配件">${Object.entries(ornaments).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</optgroup>${options}</select><button data-insert>添加</button></div>
    <div class="kn-list">${ids}</div>
    <div class="kn-inline"><button data-copy>复制</button><button data-remove ${graph.nodes.length===1?'disabled':''}>移除</button><button data-flatten>展开绳路</button>${graph.nodes[selected].state&&project(graph.nodes[selected]).ports.length===0?'<button data-split>剪开闭环</button>':''}</div>
    ${inputs.length>=2?`<div class="kn-inline"><select aria-label="接口一" data-port-a>${ports}</select><select aria-label="接口二" data-port-b>${ports}</select><button data-join>接线</button></div>`:''}
    <div class="kn-list">${wires}</div>`;
  if(prev)$('[data-pick]').value=prev;
  if(inputs.length>=2)$('[data-port-b]').selectedIndex=1;
}

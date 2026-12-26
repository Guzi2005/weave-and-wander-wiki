import {outline,prepareCutout} from './cutout.js';
import {cut} from './paint.js';

// A local draft. Only the approved outline goes into the plate revision.
export function reviewCutout(image,piece,neighbors,accept){
  const dialog=document.createElement('dialog');
  dialog.className='sb-editor sb-cutout';
  dialog.innerHTML='<header><h2>沿墨线抠图</h2><button data-close>取消</button></header>'+
    '<div class="sb-inspect"><div><canvas aria-label="在扫描贴片上涂抹修正"></canvas></div>'+
    '<div><canvas aria-label="抠图预览"></canvas></div></div>'+
    '<p>左图涂抹，右图检查切边。折耳和已标出的镂空单独保留。</p>'+
    '<div class="sb-actions"><label>墨线阈值<input type="range" min="6" max="90" value="29" data-ink><output>29</output></label>'+
    '<label>补断线<input type="range" min="0" max="5" value="2" data-gap><output>2</output></label>'+
    '<label>笔刷<input type="range" min="2" max="48" value="12" data-size><output>12</output></label>'+
    '<button data-brush="add" aria-pressed="true">补回</button><button data-brush="erase" aria-pressed="false">擦除</button>'+
    '<button data-back>撤回一笔</button><button data-bg>切换底色</button></div>'+
    '<footer><output role="status"></output><button class="sb-primary">采用轮廓</button></footer>';
  const q=s=>dialog.querySelector(s);
  const {pixels,left,top,trace}=prepareCutout(image,piece,neighbors);
  const {width:w,height:h}=pixels;
  const [source,preview]=dialog.querySelectorAll('canvas');
  for(const el of [source,preview]){el.width=w;el.height=h}
  const ctx=source.getContext('2d'),out=preview.getContext('2d');
  const strokes=[],status=q('[role=status]'),apply=q('.sb-primary');
  let mask,brush='add',drag,path;
  function update(retrace=false){
    ctx.putImageData(pixels,0,0);
    out.clearRect(0,0,w,h);
    q('[data-back]').disabled=!strokes.length;
    apply.disabled=true;
    try{
      if(retrace||!mask){
        mask=null;
        mask=trace({threshold:Number(q('[data-ink]').value),gap:Number(q('[data-gap]').value)});
      }
      const draft=mask.slice();
      for(const stroke of strokes){
        const r=stroke.radius;
        for(const [x,y] of stroke.points){
          for(let j=Math.max(2,y-r);j<=Math.min(h-3,y+r);j++){
            for(let i=Math.max(2,x-r);i<=Math.min(w-3,x+r);i++){
              if((x-i)**2+(y-j)**2<=r*r)draft[i+j*w]=stroke.value;
            }
          }
        }
      }
      path=outline(draft,w,left,top);
      ctx.save();ctx.translate(-left,-top);ctx.strokeStyle='#007c68';ctx.lineWidth=1.5;
      ctx.stroke(new Path2D(path));ctx.restore();
      out.save();out.translate(-left,-top);cut(out,image,{...piece,path});out.restore();
      apply.disabled=false;status.textContent='请检查白衣、发丝和相邻图注。';
    }catch(error){status.textContent=error.message}
  }
  for(const input of dialog.querySelectorAll('input')){
    input.oninput=()=>{input.nextElementSibling.value=input.value};
    if(!input.hasAttribute('data-size'))input.onchange=()=>update(true);
  }
  for(const b of dialog.querySelectorAll('[data-brush]'))b.onclick=()=>{
    brush=b.dataset.brush;
    for(const other of dialog.querySelectorAll('[data-brush]'))other.setAttribute('aria-pressed',b===other);
  };
  function sample(e){
    if(!drag||drag.id!==e.pointerId)return;
    const box=source.getBoundingClientRect();
    const x=Math.round((e.clientX-box.left)*w/box.width),y=Math.round((e.clientY-box.top)*h/box.height);
    const [u,v]=drag.points.at(-1)||[x,y];
    const n=Math.max(1,Math.ceil(Math.hypot(x-u,y-v)/Math.max(1,drag.radius/2)));
    ctx.fillStyle=drag.value?'#279670a8':'#cc493fa8';
    for(let i=1;i<=n;i++){
      const a=Math.round(u+(x-u)*i/n),b=Math.round(v+(y-v)*i/n);
      drag.points.push([a,b]);ctx.beginPath();ctx.arc(a,b,drag.radius,0,2*Math.PI);ctx.fill();
    }
  }
  source.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||drag)return;
    source.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,radius:Math.ceil(Number(q('[data-size]').value)/2),value:+(brush==='add'),points:[]};
    sample(e);
  };
  source.onpointermove=sample;
  source.onpointerup=source.onpointercancel=source.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return;
    if(e.type==='pointerup')strokes.push(drag);
    drag=null;update();
  };
  q('[data-back]').onclick=()=>{strokes.pop();update()};
  q('[data-bg]').onclick=()=>preview.parentElement.classList.toggle('sb-light');
  q('[data-close]').onclick=()=>dialog.close();
  apply.onclick=()=>{accept(path);dialog.close()};
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);dialog.showModal();update();
}

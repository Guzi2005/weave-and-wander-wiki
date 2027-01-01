import {dotFields,dotLines,dotPosition,locate} from './sam-tape.js';

const modes=['原图','叠合','模型','差异'];
export function dotStudy(){
  return `<div data-dot-study>
    <div class="sam-compare-controls">
      <select aria-label="菱块组别">${dotFields.map(({label},i)=>'<option value="'+i+'" '+(i===2?'selected':'')+'>'+label+'</option>').join('')}</select>
      <div role="group" aria-label="斜点对照方式">${modes.map((label,i)=>'<button type="button" data-dot-mode="'+i+'" aria-pressed="'+(i===1)+'">'+label+'</button>').join(' ')}</div>
      <label><input type="checkbox" data-dot-zoom> 放大中图</label>
    </div>
    <label class="sam-tape-opacity">模型不透明度<input type="range" min="0" max="100" value="50"><output>50%</output></label>
    <div class="sam-dot-views">${['馆图','叠合','模型'].map(s=>'<figure><figcaption>'+s+'</figcaption><canvas aria-label="斜点局部 · '+s+'"></canvas></figure>').join('')}</div>
    <div class="sam-compare-controls">
      <button type="button" data-dot-all aria-pressed="true">全部斜列</button>
      <small role="status">正在加载原图和模型…</small>
    </div>
    <table><caption>点击字母单看一列 · 起止按（列，行）标记</caption>
      <thead><tr><th>斜列</th><th>起点 → 终点</th><th>点数</th><th>错位</th><th>点距<br>馆图 / 模型</th></tr></thead>
      <tbody></tbody>
    </table>
    <small>每组左上角为（1，1），列向右、行向下。错位表示相对于穿过中间菱块的斜线，同列提前（−）或推后（+）的行数。点距按预测格位附近的红色重心估算，单位为原图像素。与菱块相接或受扭转遮挡的点位有误差。</small>
  </div>`;
}

const axis=20,step=28,width=15*axis;
function projected(long,p){
  const [x,y]=dotPosition(long,p);
  return locate(long,y,x);
}
const centre=(field,p)=>[(p.col+7.5)*axis,(p.row-field.start+.5)*step];

// Estimate centres independently in the two source rasters. Limit the
// search to the neighbouring half-cell so a nearby block cannot take over.
export function measureLine(field,line,pixel){
  const found=line.points.map(p=>{
    const [u,v]=projected(field.long,p);
    let sx=0,sy=0,total=0;
    for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
      const dx=i*.18,dy=j*.26;
      const [r,g]=pixel(u+dx,v+dy);
      const weight=Math.max(0,(r-g)/Math.max(r,1)-.24)**2;
      sx+=dx*weight;sy+=dy*weight;total+=weight;
    }
    return total?[u+sx/total,v+sy/total]:null;
  });
  if(found.includes(null)||found.length<2)return null;
  let sum=0;
  for(let i=1;i<found.length;i++){
    const [x,y]=found[i-1];
    sum+=Math.hypot(found[i][0]-x,found[i][1]-y);
  }
  return sum/(found.length-1);
}

// Interpolate a single rectification grid for the two images. Keeping the
// same warp in both views leaves the actual residual displacement visible.
function rectify(field,images,sample){
  const count=field.long&&field.start===276?21:27;
  const height=count*step;
  const frames=images.map(()=>new ImageData(width,height));
  const edge=j=>Array.from({length:16},(_,i)=>projected(field.long,{col:i-7.5,row:field.start+j-.5}));
  let top=edge(0);
  for(let j=0;j<count;j++){
    const bottom=edge(j+1);
    for(let t=0;t<step;t++){
      const f=(t+.5)/step;
      const row=top.map(([x,y],i)=>[x+(bottom[i][0]-x)*f,y+(bottom[i][1]-y)*f]);
      for(let x=0;x<width;x++){
        const i=Math.floor(x/axis),u=(x%axis+.5)/axis;
        const px=row[i][0]*(1-u)+row[i+1][0]*u,py=row[i][1]*(1-u)+row[i+1][1]*u;
        const k=4*((j*step+t)*width+x);
        for(let b=0;b<2;b++)sample(images[b],px,py,frames[b].data,k);
      }
    }
    top=bottom;
  }
  return frames;
}

export function mountDots(root,images,sample){
  const box=root.querySelector('[data-dot-study]');
  if(!box)return;
  const which=box.querySelector('select'),slider=box.querySelector('input[type=range]');
  const buttons=[...box.querySelectorAll('[data-dot-mode]')];
  const canvases=[...box.querySelectorAll('canvas')];
  const all=box.querySelector('[data-dot-all]');
  const body=box.querySelector('tbody');
  const status=box.querySelector('[role=status]');
  const pixels=images.map(src=>{
    const rgba=new Uint8ClampedArray(4);
    return (x,y)=>{sample(src,x,y,rgba,0);return rgba;};
  });
  let field,lines,frames,selected=-1,mode=1;

  function draw(){
    const [a,b]=frames;
    const middle=new ImageData(width,a.height);
    const opacity=mode===0?0:mode===2?1:slider.valueAsNumber/100;
    for(let i=0;i<a.data.length;i++){
      const delta=b.data[i]-a.data[i];
      middle.data[i]=i%4===3?255:mode===3?Math.abs(delta):a.data[i]+opacity*delta;
    }
    canvases.forEach((canvas,i)=>{
      const ctx=canvas.getContext('2d');
      ctx.putImageData([a,middle,b][i],0,0);
      if(selected<0)return;
      const points=lines[selected].points;
      const pos=p=>centre(field,p);
      const [x,y]=pos(points[0]),[u,v]=pos(points.at(-1));
      const angle=Math.atan2(v-y,u-x);
      ctx.save();
      ctx.beginPath();ctx.rect(0,0,width,a.height);
      ctx.translate(x,y);ctx.rotate(angle);
      ctx.roundRect(-17,-16,Math.hypot(u-x,v-y)+34,32,15);
      ctx.fillStyle='rgba(244,241,231,.85)';ctx.fill('evenodd');
      ctx.restore();
      ctx.strokeStyle='#173e38';ctx.lineWidth=2;
      for(const p of [points[0],points.at(-1)]){
        ctx.beginPath();ctx.arc(...pos(p),13,0,Math.PI*2);ctx.stroke();
      }
    });
    box.querySelector('output').value=mode===3?'—':Math.round(opacity*100)+'%';
    box.querySelectorAll('figcaption')[1].textContent=modes[mode]+(mode===1?' '+slider.value+'%':'');
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(mode===i)));
    all.setAttribute('aria-pressed',String(selected<0));
    body.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(selected===i)));
    const y=r=>Math.round(locate(field.long,r,0)[1]);
    status.textContent='馆图约第 '+y(field.start)+'–'+y(field.start+a.height/step-1)+' 行 · '+
      (selected<0?lines.length+' 条斜列':'圈出 '+String.fromCharCode(65+selected)+' 列首尾')+
      (field.long&&field.start>=226?' · 扭转段按前段规律推定':'');
  }
  function change(){
    field=dotFields[Number(which.value)];selected=-1;
    lines=dotLines(field);frames=rectify(field,images,sample);
    for(const c of canvases){c.width=width;c.height=frames[0].height;}
    const coords=p=>'('+(p.col+8)+', '+(p.row-field.start+1)+')';
    body.innerHTML=lines.map((line,i)=>{
      const {points,offset}=line,letter=String.fromCharCode(65+i);
      const pitch=pixels.map(p=>measureLine(field,line,p)?.toFixed(2)??'—');
      return '<tr><td><button type="button" aria-label="单看斜列 '+letter+'">'+letter+'</button></td>'+
        '<td>'+coords(points[0])+' → '+coords(points.at(-1))+'</td><td>'+points.length+'</td>'+
        '<td>'+(offset>0?'+':'')+offset+'</td><td>'+pitch.join(' / ')+'</td></tr>';
    }).join('');
    body.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{selected=selected===i?-1:i;draw();});
    draw();
  }
  box.querySelector('[data-dot-zoom]').onchange=e=>box.classList.toggle('sam-dot-zoom',e.target.checked);
  which.onchange=change;
  slider.oninput=()=>{mode=1;draw();};
  all.onclick=()=>{selected=-1;draw();};
  buttons.forEach((button,i)=>button.onclick=()=>{mode=i;draw();});
  change();
}

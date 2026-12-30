import {bands,elements,expandBand} from './lem-7241-pattern.js';

const number=n=>+n.toFixed(3);
function illustration(band,repeats){
  const vertical=band.axis==='vertical',extent=band.period*repeats;
  const breadth=band.edges?.at(-1)[0]*2||band.width+10;
  const rect=(x,y,w,h,fill,r=0)=>`<rect x="${number(x)}" y="${number(y)}" width="${number(w)}" height="${number(h)}" rx="${number(r)}" fill="${fill}"/>`;
  const stripes=band.edges?[...band.edges].reverse().map(([edge,c1,c2])=>
    rect(0,-edge,extent,edge*2,c1)+`<rect y="${-edge}" width="${extent}" height="${2*edge}" fill="${c2}" opacity=".48"/>`).join(''):'';
  const parts=expandBand(band);
  const layers=Object.keys(elements).map(type=>{
    const marks=[];
    for(const p of parts.filter(p=>p.type===type)){
      const advance=p.width/p.count;
      for(let k=-1;k<=repeats;k++)for(let j=0;j<p.count;j++){
        const x=p.at+k*band.period-p.length/2,y=p.cross-p.width/2+j*advance;
        if(x>=extent||x+p.length<=0)continue;
        marks.push(rect(x,y,p.length,advance*.89,type==='dots'?'#be9152':band.thread,advance*.4));
      }
    }
    return '<g data-part="'+type+'">'+marks.join('')+'</g>';
  });
  // Both skirt bands share an image scale even on a narrow screen.
  const half=Math.max(bands.umber.edges.at(-1)[0],bands.indigo.edges.at(-1)[0]);
  const box=vertical?[-half,0,half*2,extent]:[0,-breadth/2,extent,breadth];
  return `<svg role="img" aria-label="${band.name}，${repeats} 个循环" viewBox="${box.join(' ')}">
    <g transform="${vertical?'matrix(0 1 1 0 0 0)':'translate(0 0)'}">
      ${rect(0,-breadth/2,extent,breadth,band.ground)}
      <g data-part="edge">${stripes}</g>${layers.join('')}
      <g data-part="grid" stroke="#fff" stroke-width=".65" opacity=".78" stroke-dasharray="2 2">
        <path d="M0 0H${extent}"/>${Array.from({length:repeats-1},(_,i)=>'<path d="M'+((i+1)*band.period)+' '+(-breadth/2)+'v'+breadth+'"/>').join('')}
      </g>
    </g></svg>`;
}
export function study7241(record){
  const skirt=record.id.endsWith('-3'),keys=skirt?['umber','indigo']:['vest'];
  const ref=(url,s)=>'<a target="_blank" rel="noreferrer" href="'+url+'">'+s+' ↗</a>';
  const other=skirt?'2':'3';
  const photo=ref(record.media[1].originalUrl,'馆图 2');
  const info=skirt?
    '以两块并排长束的中心为起点，沿裙长方向读。先向左右外列展开，再向中间合拢，中央的细接点过渡到一组较疏的短束。褐底带与蓝底带都可分为中轴和左右各两列。褐底带的黄束较宽，两边依次是蓝白、红绿条。蓝底带的黄束收窄，外侧有浅色细线、褐边与黄绿红细条。':
    '取背中较平整的黄带，从两段高位长线之间的小接点起算。半个循环依次为接点、高位长束、上短束、下短束、低位长束。沿带长平移半个循环并上下翻转，就得到后半段。细点填在转折内侧。相邻横带再错半个花距，波峰对着下一行蓝花。';
  const checks=Object.entries(elements).map(([id,p])=>[id,p.name]);
  if(skirt)checks.push(['edge','边条']);
  checks.push(['grid','中轴与循环界线']);
  return `<section class="ap-detail-section lm7241" data-ai-section="${record.id}:band-analysis">
    <h2>黄花纹样拆解</h2>
    <p>${info} ${photo}</p>
    <div class="lm7241-layers" role="group" aria-label="显示纹样元素">
      ${checks.map(([id,title])=>'<label><input type="checkbox" data-layer="'+id+'" checked> '+title+'</label>').join('')}
    </div>
    <div class="lm7241-samples">${keys.map(k=>'<figure>'+illustration(bands[k],3)+'<figcaption>'+bands[k].name+'　3 个循环</figcaption></figure>').join('')}</div>
    <p>${skirt?'馆图 2 的花距约 131 像素，两条相邻异色带的轴距约 708 像素。':'馆图 2 背中的波长约 136 像素。'} 白色虚线标出中轴和每个循环的分界。线束根数用于区分粗细，未据此认定针法或穿综方式。 ${photo}</p>
    <p>图示和三维面料使用同一组单元。数据按带轴位置、离轴距离、长、宽和分股数列出各束，坐标以馆图局部为基准。 <button type="button" data-band-export="${keys.join(',')}">下载纹样 JSON</button></p>
    <p>同套藏品　<a href="#/asset/WW-LIMIS-LEM-AD-7241-${other}?view=model">LEM AD 7241/${other}　${skirt?'蓝地横纹女马甲':'双色花带竖纹裙'}</a>　${ref(record.source.url,'馆藏说明')}</p>
  </section>`;
}

export function mountBandStudy(root){
  const panel=root.querySelector('.lm7241');
  if(!panel||panel.dataset.bound)return;
  panel.dataset.bound='true';
  panel.addEventListener('change',({target})=>{
    if(target.dataset.layer)for(const g of panel.querySelectorAll('[data-part]')){
      if(g.dataset.part===target.dataset.layer)g.style.display=target.checked?'':'none';
    }
  });
  const button=panel.querySelector('[data-band-export]');
  button.addEventListener('click',()=>{
    const keys=button.dataset.bandExport.split(',');
    const data={version:1,units:'relative museum image pixels, not measured yarn counts',
      coordinates:'at = along axis, cross = signed transverse offset from centre. Tile modulo period. Edge stops are mirrored.',
      elements,bands:keys.map(k=>({...bands[k],parts:expandBand(bands[k])}))};
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    a.download='LEM-AD-7241-'+(keys.length===2?'3':'2')+'-bands.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  });
}

import {mountTape} from './sam-tape-study.js';
import {paragraphNote} from './web-reference.js';

import {axis,strips,knife,lap,picks} from './sam-bands.js';
const layers=['上外纹','上内纹','红色主纹','下内纹','下外纹'];
const diagram=()=>{
  const path=(first,last)=>knife.slice(first,last+1).map(([s,z],i)=>
    (i?'L':'M')+(s*100+lap(first+i,17,.55)*100/17)+','+(34-z*1.54)).join('');
  return `<svg viewBox="0 0 460 90" role="img" aria-label="俯视四道同向右压褶，绿色褶面、红色折回、褐色褶底" style="display:block;width:100%;max-width:710px">
    <text x="230" y="15" font-size="12" fill="currentColor" text-anchor="middle">正面　向右压叠 →</text>
    ${[0,1,2,3].map(i=>`<g transform="translate(${i*100+20},0)" stroke-width="3.5" stroke-linejoin="round" fill="none">
      <path d="${path(10,14)}" stroke="#a68256"/><path d="${path(6,10)}" stroke="#ad4536"/>
      <path d="${path(0,6)}" stroke="#386854"/></g>`).join('')}
    <text x="230" y="84" font-size="11" fill="currentColor" text-anchor="middle">绿色为褶面　红色为向左折回　褐色为藏在下面的布</text>
  </svg>`;
};
function swatch(even){
  const rows=picks.map((group,l)=>{
    const yellow=(l===0||l===4)!==even;
    const ink=l===2?'#c63236':yellow?'#f6c725':'#f6e6d2';
    const ground=l===2?'#362122':yellow?'#50304a':'#833d48';
    const y=[4,28,44,88,104][l];
    return group.flatMap((line,r)=>Array.from(line,(cell,k)=>
      '<rect x="'+(8+k*10)+'" y="'+(y+r*10)+'" width="9.6" height="9.6" fill="'+(cell==='1'?ink:ground)+'"/>')).join('');
  });
  return '<figure style="margin:0;flex:1 1 180px"><svg viewBox="0 0 216 128" role="img" aria-label="单循环排色" style="display:block;width:100%;background:#50582d">'+rows.join('')+'</svg><figcaption>'+
    (even?'第 2、4 道':'第 1、3、5 道')+'</figcaption></figure>';
}
function repeats(){
  return `<table style="width:100%;font-size:.89em;text-align:right;font-variant-numeric:tabular-nums">
    <caption>正面局部花距估计 · 原图像素</caption>
    <thead><tr><th>花带</th>${layers.map(l=>'<th>'+l.replace('红色','')+'</th>').join('')}</tr></thead>
    <tbody>${strips.map(({pitch},i)=>'<tr><th>第 '+(i+1)+' 道</th>'+pitch.map(p=>'<td>'+p.toFixed(1)+'</td>').join('')+'</tr>').join('')}</tbody></table>`;
}
// Rectify a patch using the same axis and sample positions on both projections.
function compareRow(photo,model,i,layer){
  const {x,count,offset,pitch}=strips[i];
  const center=layer<0?0:offset[layer],half=layer<0?58:layer===2?13:9;
  const n=layer<0?2:layer;
  const w=160*count,h=Math.round(160*2*half/pitch[n]);
  const buffer=document.createElement('canvas');
  buffer.width=w;buffer.height=h;
  const ctx=buffer.getContext('2d');
  const frames=[photo,model].map(image=>{
    for(let j=0;j<w;j++){
      const px=x+j*pitch[n]/160;
      ctx.drawImage(image,px,axis(i,px)+center-half,pitch[n]/160,half*2,j,0,1,h);
    }
    const copy=document.createElement('canvas');
    copy.width=w;copy.height=h;
    copy.getContext('2d').drawImage(buffer,0,0);
    return copy;
  });
  return {frames,w,h,name:'第 '+(i+1)+' 道 · '+(layers[layer]||'整带')+' · '+count+' 个周期 · 每格约 '+pitch[n].toFixed(1)+' px',count};
}

const id='WW-LIMIS-SAM-EO-23';
const folder='/assets/research/limis/';
const crops=[
  ['合穿',0,0,781,2048],['双圈项链',236,92,330,315],['门襟与格纹',102,165,590,620],
  ['腰线与褶摆',110,703,570,252],['围裙花带',443,1124,254,338],['两条织带',257,941,225,355],['长带扭转',260,1332,222,452],
  ['流苏与裙摆',26,1630,737,415],
  ['短带流苏',348,1660,144,215],['长带流苏',248,1749,104,198],
  ...strips.map((_,i)=>['第 '+(i+1)+' 道花带 · 展平检验'])
];
function comparison(single){
  return `    <div data-sam-study>
      <div class="sam-compare-controls">
        <select aria-label="对照部位" ${single?'hidden':''}>${crops.map(([name],i)=>'<option value="'+i+'" '+(single&&i===1?'selected':'')+'>'+name+'</option>').join('')}</select>
        <label hidden data-sam-layer>分层 <select aria-label="花带分层"><option value="-1">整带</option>${layers.map((l,i)=>'<option value="'+i+'">'+l+'</option>').join('')}</select></label>
        ${['原图','叠合','模型','差异'].map((name,i)=>'<button type="button" data-sam-mode="'+i+'" aria-pressed="'+(i===1)+'">'+name+'</button>').join('')}
      </div>
      <label class="sam-tape-opacity">模型不透明度
        <input type="range" min="0" max="100" value="50"><output>50%</output>
      </label>
      <canvas aria-label="同框原图和模型正面正交投影"></canvas>
      <small role="status">加载馆图和正面投影…</small>
    </div>
`;
}
export function necklaceStudy(record){
  if(record?.id!==id+'-NECKLACE')return '';
  const text='试作将透光的金珀色圆珠与乳浊的蜜蜡色珠交替穿起。蜜蜡色珠中段圆润，沿穿孔方向的两端稍扁。两圈在颈侧靠近，到胸前分开，垂点都略偏向画面左侧。馆方材料栏只列出琥珀，逐珠材质和背面排法未详。白色胸台仅供展示。';
  const note=paragraphNote(record.id+'-drape',{...record.source,section:'ŠAM E–O 23/1-5 · 材料栏与馆图 211140388 正面颈部'},text);
  return `<section class="ap-detail-section" data-ai-section="${record.id}:drape">
    <h2>双圈项链的走线</h2><p>${text}${note}</p>
    ${comparison(true)}
    <a href="${folder}limis-211140388.jpg">馆方正面图</a>　<a href="#/asset/${id}">查看合穿</a>
  </section>`;
}
export function samStudy(record){
  if(record.id!==id)return '';
  const ref=(text,key)=>paragraphNote(id+'-study-'+key,{...record.source,section:'ŠAM E–O 23/1-5 · 馆图 211140388 正面'},text);
  const fit='正面按馆图 781 × 2048 像素配准。两圈珠串的最低点约在第 328、364 行，前襟下缘在第 768 行。五道围裙花带逐道对位。按馆图左长右短，两根垂带的织面分别止于约第 1824、1749 行。';
  const fringe='按复刻要求，织带下缘只散出红白两色。每股彩线横贯带尾，两端从带边垂下。长带随扭转错开两侧出线点。遮挡处的穿线路径、股数与前后层次均为试作推定。';
  const gaps='试作以同一格纹制作马甲与半裙。共用面料和打结方式按复刻要求设定。馆录没有尺寸和背面照，后领、围度、褶内收量、腰结、珠数和织纹循环均为推定。模型按正面褶线分段定位，将折回的布面藏入褶底。两根垂带按各自的中线、带宽和左右边纹高度展平，分区排色见下方检验。实物经纱根数未详，侧褶、裙边、织带细纹与散穗仍有偏差。';
  const pleats='按正面视角，马甲下摆的褶面都向右盖住下一道。每道布从左向右铺开，到右缘折回，藏在下层再向右引出。截面取自模型折线，统一了褶距便于看清走向。右压方向按复刻要求设置，折深为试作值。';
  const apron='从上到下，第 1、3、5 道由中间的红纹向上下各排白纹、黄纹，第 2、4 道交换白黄次序。主纹的整块与碎点交替出现，只取半个花距会把两者混在一起。细色线作为分隔，随各道弧线延伸。';
  const logic='单循环用 20 格记录色位。第一排依次为三格显色、一格底色、三格显色、三格底色，再交替排四个单点，末尾留三格底色。记这一排为 A，显色和底色互换为 B。从上到下五层依次排 AB、B、ABBA、B、BA。图中省略分隔细线，格数只描述模型。';
  const sample='沿红色主纹中线展平，分五层分别对齐，按各层花距和起点循环排色。前四道从原图横坐标 478 起取四个周期。第五道右侧有阴影，改从左侧 178 起取三个周期。取样区用于拟合，边侧受褶曲和遮挡影响，花距不能换算为实际经线数。';
  return `<section class="ap-detail-section" data-ai-section="${id}:study">
    <h2>合穿叠合检验</h2>
    <p>${fit}${ref(fit,'fit')}</p>
    <h3>马甲 · 右压褶截面</h3><p>${pleats}${ref(pleats,'knife')}</p>${diagram()}
    <h3>围裙 · 五道花带</h3><p>${apron}${ref(apron,'order')}</p><div style="display:flex;flex-wrap:wrap;gap:1em">${swatch(false)}${swatch(true)}</div>
    <p>${logic}${ref(logic,'picks')}</p>${repeats()}
    <p>${sample}${ref(sample,'sampling')}</p>
    <h3>腰带 · 带尾与侧穗</h3><p>${fringe}${ref(fringe,'fringe')}</p>
    <p>在<a href="#/asset/WW-LIMIS-SAM-EO-23-BELT">腰带三维预览</a>中分别切换「红白散穗」和「横穿彩穗」。隐藏织带可查看彩线从一侧到另一侧的路径。</p>
    ${comparison(false)}
    <p>${gaps}${ref(gaps,'limits')}</p>
    <p>在三维预览中隐藏马甲可检查腰结，隐藏围裙可检查半裙。<a href="/assets/models/sam_eo_23_set.glb" download>下载合穿 GLB</a> ·
    <a href="${folder}limis-211140388.jpg">馆方正面图</a> · <a href="${folder}sam-eo-23-front.webp">正面投影</a></p>
    <p>${['双圈项链','马甲','半裙','腰带','围裙'].map((label,i)=>'<a href="#/asset/'+record.related_ids[i]+'">'+label+'</a>').join('　')}</p>
  </section>`;
}

export function mountSam(root){
  mountTape(root);
  const panel=root.querySelector('[data-sam-study]');
  if(!panel)return;
  const [photo,model]=['limis-211140388.jpg','sam-eo-23-front.webp'].map(file=>{
    const img=new Image();img.src=folder+file;return img;
  });
  const canvas=panel.querySelector('canvas'),ctx=canvas.getContext('2d');
  const slider=panel.querySelector('input'),select=panel.querySelector('select'),status=panel.querySelector('small');
  const buttons=[...panel.querySelectorAll('[data-sam-mode]')];
  const layer=panel.querySelector('[data-sam-layer]'),sub=layer.querySelector('select');
  let mode=1,cache;
  const first=crops.length-strips.length;
  function draw(){
    const index=Number(select.value),i=index-first;
    layer.hidden=i<0;
    if(i>=0&&!cache)cache=compareRow(photo,model,i,Number(sub.value));
    const [name,x,y,w,h]=cache?[cache.name,0,0,cache.w,cache.h]:crops[index];
    canvas.width=w;canvas.height=h;
    const paint=img=>ctx.drawImage(cache?cache.frames[img===photo?0:1]:img,x,y,w,h,0,0,w,h);
    if(mode!==2)paint(photo);
    if(mode===3){
      const a=ctx.getImageData(0,0,w,h);
      ctx.clearRect(0,0,w,h);paint(model);
      const b=ctx.getImageData(0,0,w,h);
      for(let i=0;i<a.data.length;i+=4){
        for(let k=i;k<i+3;k++)a.data[k]=b.data[i+3]?Math.abs(a.data[k]-b.data[k]):0;
      }
      ctx.putImageData(a,0,0);
    }else if(mode){
      ctx.globalAlpha=mode===1?slider.valueAsNumber/100:1;
      paint(model);
    }
    if(cache){
      ctx.globalAlpha=1;
      ctx.setLineDash([5,6]);
      ctx.strokeStyle='#fff9';
      for(let k=1;k<cache.count;k++){
        ctx.beginPath();ctx.moveTo(k*160,0);ctx.lineTo(k*160,h);ctx.stroke();
      }
    }
    buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===mode)));
    panel.querySelector('output').value=(mode===0?0:mode===2?100:mode===3?'—':slider.value)+(mode===3?'':'%');
    status.textContent=name+' · '+buttons[mode].textContent+(mode===3?' · 模型覆盖区的 RGB 绝对差，越亮差异越大，含光照偏差。':' · 馆方正面照与试作渲染，共用同一取景框。');
  }
  Promise.all([photo.decode(),model.decode()]).then(()=>{
    buttons.forEach((btn,i)=>btn.onclick=()=>{mode=i;draw();});
    slider.oninput=()=>{mode=1;draw();};
    select.onchange=sub.onchange=()=>{cache=null;draw();};
    draw();
  }).catch(()=>{status.textContent='图像未能载入，请使用下方原图与正面投影链接。';});
}

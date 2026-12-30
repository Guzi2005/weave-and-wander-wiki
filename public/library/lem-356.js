import {paragraphNote} from './web-reference.js';

// One pink pair to the next, split inside the same dark stripe. Widths
// are image distances, not picks. The two edge fragments form one band.
export const bands356=[
  [10,'4e4644'],[17,'d1695f'],[13,'3e4e45'],[10,'8e4243'],[15,'425248'],
  [10,'dcc4af'],[12,'dca250'],[10,'e16628'],[30,'3a4e45'],[4,'714445'],
  [5,'4c483e'],[28,'904243'],[11,'d1b8a5'],[27,'362634'],[28,'758c7d'],
  [8,'bc5245'],[31,'4a7385'],[30,'3b4f46'],[10,'df642f'],[13,'d19c50'],
  [9,'cdb199'],[248,'904544'],[13,'d1b59b'],[13,'cf9f56'],[9,'de6631'],
  [30,'41564d'],[27,'4d7887'],[7,'b15147'],[25,'7c8e7d'],[31,'38273a'],
  [10,'d5baa7'],[31,'9c4c4c'],[6,'5e4c44'],[6,'864f4d'],[29,'3f5046'],
  [8,'d8602c'],[12,'d09d55'],[12,'cfb49c'],[13,'435349'],[14,'934847'],
  [11,'455048'],[12,'ce7569'],[9,'4e4644']
];
const width=907,height=160;
// Approximate the packed plain weave with even interlacing counts so that
// both faces continue across the tile boundaries. No photo pixels are used.
export function tile356(){
  const pixels=new Uint8ClampedArray(width*height*4);
  let x=0;
  for(const [span,hex] of bands356){
    const color=hex.match(/../g).map(v=>parseInt(v,16));
    for(let end=x+span;x<end;x++){
      const u=(x+.5)*226/width;
      for(let y=0;y<height;y++){
        const v=(y+.5)/4;
        const crossing=Math.cos(Math.PI*u)*Math.cos(Math.PI*v);
        const fibre=Math.cos(2*Math.PI*(x*343/width+.045*Math.sin(v*Math.PI)));
        const relief=1+.087*crossing+.066*Math.cos(2*Math.PI*u)+.034*fibre+.018*Math.sin(2*Math.PI*v);
        const at=4*(y*width+x);
        for(let c=0;c<3;c++)pixels[at+c]=color[c]*relief;
        pixels[at+3]=255;
      }
    }
  }
  return pixels;
}

export function repeatStudy(record){
  const ref={author:record.source.author,title:'Lovatiesė',section:'LEM AD 356 · 图版 110000012061362，制作说明',url:record.source.url,accessed:'2026-12-31'};
  const a='沿馆图横向读色带。两组粉红细条中心之间约 907 像素，切口在两条粉红线之间的深色带中。首尾拼成同一条，合计 42 条。中央酒红地宽约 248 像素，两边的色序近似镜像，平移半周期无法重合。';
  const b='在原图第 730–749 行取列均色，以横坐标 230–970 为基准。在 25 至 879 像素的候选位移中，最小误差约 38。平移 453 像素时每通道平均绝对差约 48，平移 905 像素时降到 19（满量程 255）。手选的两处中心相距 907 像素。馆图有弯曲，叠合时只对模型逐行微调。';
  const c='馆录记载为平纹、用力打纬。图中的交织起伏为模拟，颜色取自馆图，未校准实物色。色带循环可辨，实际经纬密度和各色纬数待考。馆图由立陶宛民族志博物馆提供，依 CC BY-NC-ND 4.0 保持原文件，仅供对照。';
  const para=(t,k)=>'<p>'+t+paragraphNote('lem356-'+k,ref,t)+'</p>';
  return `<section class="ap-detail-section repeat356" data-ai-section="${record.id}:repeat" data-content-origin="original-edited" data-origin-url="${ref.url}">
    <h2>彩条最小循环 · 试作</h2>
    <div class="repeat-modes" role="group" aria-label="叠合检验">
      ${['馆图','叠合','复刻','差异','连续三次'].map((v,i)=>'<button type="button" data-mode="'+i+'" aria-pressed="'+(i===1)+'">'+v+'</button>').join('')}
    </div>
    <canvas width="907" height="160" aria-label="条纹循环叠合检验"></canvas>
    <label>复刻不透明度<input type="range" min="0" max="100" value="50"><output>50%</output></label>
    <small aria-live="polite">正在载入馆图…</small>
    <p><a download="LEM-AD-356-trial.png" href="/assets/research/limis/lem-356-trial.png">下载单循环 PNG</a>　<a href="${ref.url}" target="_blank" rel="noopener">LIMIS 馆图 ↗</a></p>
    ${para(a,'bands')}
    <details><summary>色带宽度、色值与对位误差</summary>
      <div class="repeat-swatches">${bands356.map(([n,h])=>'<span><i style="background:#'+h+'"></i>'+n+' px · #'+h+'</span>').join('')}</div>
      ${para(b,'offset')}${para(c,'weave')}
    </details></section>`;
}

export function mountRepeat(root){
  const section=root.querySelector('.repeat356');
  if(!section||section.dataset.ready)return;
  section.dataset.ready='loading';
  const canvas=section.querySelector('canvas'),ctx=canvas.getContext('2d');
  const range=section.querySelector('input'),output=section.querySelector('output');
  const buttons=section.querySelectorAll('[data-mode]'),note=section.querySelector('small');
  const model=tile356(),aligned=new Uint8ClampedArray(model.length);
  const tile=document.createElement('canvas');
  tile.width=width;tile.height=height;
  tile.getContext('2d').putImageData(new ImageData(model,width,height),0,0);
  for(let y=0;y<height;y++){
    const shift=Math.round((y-80)*.09);
    for(let x=0;x<width;x++){
      const i=4*(y*width+(x-shift+width)%width);
      aligned.set(model.subarray(i,i+4),4*(y*width+x));
    }
  }
  let original,mode=1,delta=0;
  function render(){
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.mode===mode)));
    range.disabled=mode!==1;
    output.value=range.value+'%';
    if(mode===4){
      const w=width/3;
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)ctx.drawImage(tile,i*w,j*height/3,w,height/3);
      note.textContent='宽度缩至三分之一，检查两处接缝。';
    }else if(mode===2){
      ctx.drawImage(tile,0,0);
      note.textContent='单循环 907 × 160 px · 横向为色带周期，纵向为平纹示意。';
    }else if(original){
      const out=ctx.createImageData(width,height),alpha=mode===0?0:range.value/100;
      for(let i=0;i<model.length;i++){
        const diff=aligned[i]-original[i];
        out.data[i]=i%4===3?255:mode===3?Math.abs(diff)*3:original[i]+diff*alpha;
      }
      ctx.putImageData(out,0,0);
      note.textContent='馆图局部 (587, 660) · 907 × 160 px　'+(mode===3?'绝对差放大 3 倍，越暗越接近。':'')+'平均绝对差 '+delta.toFixed(1)+' / 255';
    }
  }
  range.addEventListener('input',render);
  for(const b of buttons)b.addEventListener('click',()=>{mode=+b.dataset.mode;render();});
  const img=new Image();
  img.onload=()=>{
    ctx.drawImage(img,587,660,width,height,0,0,width,height);
    original=ctx.getImageData(0,0,width,height).data;
    for(let i=0;i<original.length;i++)delta+=Math.abs(original[i]-aligned[i]);
    delta/=width*height*3;
    section.dataset.ready='yes';
    render();
  };
  img.onerror=()=>{
    mode=2;render();
    for(const i of [0,1,3])buttons[i].disabled=true;
    note.textContent='馆图暂未载入，可通过 LIMIS 链接核对。';
  };
  img.src='/assets/research/limis/limis-110000012061362.jpg';
}

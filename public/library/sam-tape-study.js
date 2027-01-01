import {dotStudy,mountDots} from './sam-dot-study.js';
import {locate,tapeColour} from './sam-tape.js';
import {paragraphNote} from './web-reference.js';

const parent='WW-LIMIS-SAM-EO-23';
// Measured spans on the two drops. End points are exclusive.
const samples=[
  ['长带 · 一个完整循环',true,26,76],
  ['长带 · 两次接续',true,26,126],
  ['长带 · 菱块与斜点',true,26,53],
  ['长带 · 交叉与回钩',true,54,74],
  ['长带 · 扭转处',true,226,276],
  ['长带 · 收尾',true,290,308],
  ['短带 · 菱块与回钩',false,0,48],
  ['短带 · 错位菱块',false,48,74],
  ['短带 · 相向折角',false,92,106],
  ['短带 · 两组菱块间的折角',false,104,162],
  ['短带 · 末段交叉',false,202,231],
  ['短带 · 收尾',false,254,274],
  ['长带 · 四次边纹',true,30,38],
  ['短带 · 四次边纹',false,16,24]
];
// Each button crops the same colour function used to export the two GLBs.
// [label, sample, zone, first row, end row, left column, right column].
const details=[
  ['单菱',2,2,36,43,-3.5,3.5],
  ['斜点',2,2,33,44,0,7.5],
  ['回钩交叉',3,2,54,74,-7.5,7.5],
  ['相向折角',8,2,96,105,-7.5,7.5],
  ['左边格',12,1,30,38,-12,-7.5],
  ['右边格',13,3,16,24,7.5,12],
  ['收尾小格',11,0,265,274,-7.5,7.5]
];
const zones=[['整幅',-12,12],['左边纹',-12,-7.5],['中心纹',-7.5,7.5],['右边纹',7.5,12]];
const options=list=>list.map(([label],i)=>'<option value="'+i+'">'+label+'</option>').join('');
const modes=['原图','叠合','模型','差异'];
export function tapeStudy(record){
  if(![parent,parent+'-BELT'].includes(record?.id))return '';
  const craft='按挑织带示例，图案经线分两组交替起落。这里把一个红点试作成一小段浮出布面的红线，首尾沉入浅色地。下一行换到相邻的一列，浅色地把各点隔开。这个示例只用于模拟显线方式，馆图无法证实每根纱的穿法。';
  const reference={author:'Deborah Peters',title:'Baltic Weave',date:'2024-03-25',accessed:'2027-01-01',
    section:'图案经线与奇偶行示例',url:'https://deborahpeterscreations.blogspot.com/2024/03/baltic-weave.html'};
  const note=(key,text)=>'<p>'+text+paragraphNote(record.id+'-tape-'+key,{...record.source,
    section:'ŠAM E–O 23/1-5 · 正面 211140388 · 两根垂带，第 940 至 1824 行'},text)+'</p>';
  return `<section class="ap-detail-section" data-ai-section="${record.id}:tape">
    <h2>织带分区叠合检验</h2>
    ${note('field','试作把中心纹分成 15 列。沿长带从腰向下看，菱块先分向两边，再从左上向右下斜接，空隙里穿过斜排小点。下一组红色交叉纹中间留白，端部向内回钩。两组在模型中合成 50 行的循环。')}
    ${note('edge','从中心向外看，两侧依次是深色细条、浅黄短格、玫红横格和带浅点的绿边。短格和横格隔行再现。两边按相反次序排色，长带扭转处按各自的出线高度对齐。')}
    ${note('change','短带第二组菱块上半段偏左，随后两处交叉缩成相向折角，末段交叉的上端又直接接入菱块。模型将这几处分别排布，收尾处由三排长格转入红白小格。')}
    <h3>斜排红点 · 逐列叠合</h3>
    <p>${craft}${paragraphNote(record.id+'-tape-sheds',reference,craft)}</p>
    ${note('dots','试作按从腰向下的次序编号。常规菱块组的中间斜线两侧各排两列红点，错开 4 行。短带第 2 组随菱块移位，D 列末尾两处红色与下方菱块相接，试作按点距续到第 7 点。第 3、4 组每侧只排一列，移到原先两列之间。长带下端随扭转变窄，最末一组只比较收尾前的可见部分。')}
    ${dotStudy()}
    <h3>整带与边纹 · 横向展平</h3>
    <div data-tape-study>
      <div class="sam-compare-controls">
        <select aria-label="纹样段落">${options(samples)}</select>
        <select aria-label="织带分区">${options(zones)}</select>
        <div role="group" aria-label="织带对照方式">${modes.map((label,i)=>'<button type="button" data-tape-mode="'+i+'" aria-pressed="'+(i===1)+'">'+label+'</button>').join(' ')}</div>
      </div>
      <label class="sam-tape-opacity">模型不透明度<input type="range" min="0" max="100" value="50"><output>50%</output></label>
      <small>从腰端向带尾读图　→　上方为原图左边，下方为右边</small>
      <canvas aria-label="馆图与模型同部位展平叠合"></canvas>
      <small role="status">正在加载馆图和模型投影…</small>
      <h3>模型排色图</h3>
      <canvas aria-label="同区段的中心纹与两侧边纹排色"></canvas>
      <div class="sam-tape-details" role="group" aria-label="按元素定位">
        ${details.map(([name],i)=>'<button type="button" data-tape-part="'+i+'"><canvas aria-hidden="true"></canvas>'+name+'</button>').join('')}
      </div>
    </div>
    ${note('limits','排色图与三维模型共用一套纹样规则。格数只表示试作分辨率。原图最宽处的织带约 52 像素，两边的浅点、细线和扭转处挤在一起，仍有色位偏差。被马甲遮住的腰段沿用可见段纹样，实际排法和纱线根数未详。')}
    <p><a href="/assets/research/limis/limis-211140388.jpg">馆方正面图</a> ·
      ${record.id===parent?'<a href="#/asset/'+parent+'-BELT">单看腰带</a>':'<a href="#/asset/'+parent+'">查看合穿与流苏叠合</a>'}</p>
  </section>`;
}

function pixels(img){
  const canvas=document.createElement('canvas');
  canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0);
  return ctx.getImageData(0,0,canvas.width,canvas.height);
}

// Read one aligned point from both originals. Fractional positions matter
// because a single light accent can be less than two source pixels across.
function sample(src,x,y,out,k){
  const u=x-.5,v=y-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
  const n=(j*src.width+i)*4,m=n+src.width*4,d=src.data;
  for(let c=0;c<3;c++){
    out[k+c]=(1-b)*((1-a)*d[n+c]+a*d[n+c+4])+b*((1-a)*d[m+c]+a*d[m+c+4]);
  }
  out[k+3]=255;
}

function plate(images,[,long,start,end],[,left,right],chart){
  const w=(end-start)*12,h=(right-left)*8;
  chart.width=w;chart.height=h;
  const ctx=chart.getContext('2d');
  const layers=images.map(()=>new ImageData(w,h));
  for(let j=0;j<h;j++){
    const col=left+(j+.5)/8;
    for(let i=0;i<w;i++){
      const row=start-.5+(i+.5)/12;
      // Interpolate along one pick to avoid inverting the mesh at each subpixel.
      if(i%12===0){
        const a=locate(long,row,col),b=locate(long,row+1,col);
        for(let t=0;t<12;t++){
          const x=a[0]+(b[0]-a[0])*t/12,y=a[1]+(b[1]-a[1])*t/12;
          for(let s=0;s<2;s++)sample(images[s],x,y,layers[s].data,4*(j*w+i+t));
        }
      }
      ctx.fillStyle='#'+tapeColour(long,col,row);
      ctx.fillRect(i,j,1,1);
    }
  }
  return layers;
}

export function mountTape(root){
  const panel=root.querySelector('[data-tape-study]');
  if(!panel)return;
  const [section,zone]=panel.querySelectorAll('select');
  const [canvas,chart]=panel.querySelectorAll('canvas');
  const slider=panel.querySelector('input'),out=panel.querySelector('output');
  const buttons=[...panel.querySelectorAll('[data-tape-mode]')];
  const status=panel.querySelector('[role=status]');
  const parts=[...panel.querySelectorAll('[data-tape-part]')];
  parts.forEach((button,i)=>{
    const [,idx,,start,end,left,right]=details[i];
    const tile=button.querySelector('canvas'),ctx=tile.getContext('2d');
    tile.width=(end-start)*12;tile.height=(right-left)*8;
    for(let y=0;y<tile.height;y++)for(let x=0;x<tile.width;x++){
      ctx.fillStyle='#'+tapeColour(samples[idx][1],left+(y+.5)/8,start-.5+(x+.5)/12);
      ctx.fillRect(x,y,1,1);
    }
  });
  const files=['limis-211140388.jpg','sam-eo-23-front.webp'];
  Promise.all(files.map(async file=>{
    const img=new Image();img.src='/assets/research/limis/'+file;
    await img.decode();return pixels(img);
  })).then(images=>{
    let mode=1,frames;
    function draw(){
      const [a,b]=frames,alpha=mode===0?0:mode===2?1:slider.valueAsNumber/100;
      const result=new ImageData(a.width,a.height);
      let error=0;
      for(let k=0;k<a.data.length;k++){
        if(k%4===3){result.data[k]=255;continue;}
        const diff=Math.abs(a.data[k]-b.data[k]);
        error+=diff;
        result.data[k]=mode===3?diff:a.data[k]*(1-alpha)+b.data[k]*alpha;
      }
      canvas.getContext('2d').putImageData(result,0,0);
      out.value=mode===3?'—':Math.round(alpha*100)+'%';
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===mode)));
      const [,long,start,end]=samples[section.value];
      const y=n=>Math.round(locate(long,n,0)[1]);
      status.textContent=modes[mode]+' · 馆图中心线约第 '+y(start)+'–'+y(end)+' 行 · 展平后 RGB 平均绝对差 '+
        (error/(a.width*a.height*3)).toFixed(1)+' / 255，含光照差异。';
    }
    function change(){
      frames=plate(images,samples[section.value],zones[zone.value],chart);
      canvas.width=chart.width;canvas.height=chart.height;
      draw();
    }
    section.onchange=()=>{
      if(Number(section.value)>=samples.length-2)zone.value='1';
      change();
    };
    parts.forEach((button,i)=>button.onclick=()=>{
      const [,idx,part]=details[i];
      section.value=String(idx);zone.value=String(part);
      change();
      canvas.scrollIntoView({block:'center',behavior:'instant'});
    });
    zone.onchange=change;
    buttons.forEach((button,i)=>button.onclick=()=>{mode=i;draw();});
    slider.oninput=()=>{mode=1;draw();};
    change();
    mountDots(root,images,sample);
  }).catch(()=>{status.textContent='未能载入叠合图，请打开馆方正面图核对。';});
}

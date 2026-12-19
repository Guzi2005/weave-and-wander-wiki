const cloth={'丁香':'#c49fc2','瓷青':'#233e65','黛蓝':'#404c60','月白':'#d7e3e4','米黄':'#dbbf87','茶褐':'#825943','松绿':'#36584d','朱砂':'#a64237'};
const fonts={'楷体':'"Kaiti SC", KaiTi, STKaiti, cursive','宋体':'"Songti SC", SimSun, serif','黑体':'"Microsoft YaHei", sans-serif'};
const layouts=['线装','横排','竖排'];
export const defaults={layout:'线装',color:cloth.丁香,holes:'4',label:'双栏',font:'楷体',thread:'#f3e8d8',width:17,length:54};
export function coverDesign(raw={}){
  const result={...defaults};
  const choices={layout:layouts,holes:['4','6','8'],label:['素签','单栏','双栏','朱栏'],font:Object.keys(fonts)};
  for(const [key,list] of Object.entries(choices))if(list.includes(raw?.[key]))result[key]=raw[key];
  for(const key of ['color','thread'])if(/^#[0-9a-f]{6}$/i.test(raw?.[key]))result[key]=raw[key];
  for(const [key,min,max] of [['width',12,36],['length',38,90]])if(Number.isFinite(raw?.[key]))result[key]=Math.max(min,Math.min(max,raw[key]));
  return result;
}

function drawCover(canvas,title,d){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  c.fillStyle=d.color;c.fillRect(0,0,w,h);
  const line=(x,y,a,b)=>{c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();};
  const vertical=d.layout!=='横排',bound=d.layout==='线装';
  if(bound){
    c.strokeStyle='#0002';c.lineWidth=2;line(w-8,0,w-8,h);
    const x=w*.905;
    c.lineWidth=3;c.strokeStyle=d.thread;
    line(x,0,x,h);
    for(let i=0;i<Number(d.holes);i++){
      const y=h*(.085+.83*i/(d.holes-1));
      line(x,y,w,y);
      c.fillStyle='#24192d80';c.beginPath();c.arc(x,y,5,0,2*Math.PI);c.fill();
    }
  }
  const bw=vertical?w*d.width/100:w*.86,bh=vertical?h*d.length/100:h*.36;
  const x=bound?w*.065:(w-bw)/2,y=bound?h*.05:(h-bh)/2;
  c.fillStyle='#fffdf0';c.fillRect(x,y,bw,bh);
  c.strokeStyle=d.label==='朱栏'?'#a33228':'#646378';c.lineWidth=1.5;
  if(d.label!=='素签')c.strokeRect(x+10,y+10,bw-20,bh-20);
  if(d.label==='双栏')c.strokeRect(x+15,y+15,bw-30,bh-30);
  const text=Array.from(title.trim());
  c.fillStyle='#353249';c.textBaseline='middle';c.textAlign='center';
  const family=fonts[d.font];
  if(vertical&&!/[a-z]{3}/i.test(title)){
    const chars=text.filter(ch=>!(/\s/.test(ch)));
    const columns=Math.max(1,Math.round(Math.sqrt(chars.length*(bw-40)/(bh-48))));
    const rows=Math.ceil(chars.length/columns),step=Math.min((bw-40)/columns,(bh-48)/rows,90);
    c.font=step*.88+'px '+family;
    chars.forEach((ch,i)=>c.fillText(ch,x+bw/2+((columns-1)/2-Math.floor(i/rows))*step,y+bh/2+(i%rows-(rows-1)/2)*step,step));
  }else{
    c.save();c.translate(x+bw/2,y+bh/2);
    if(vertical)c.rotate(Math.PI/2);
    const width=(vertical?bh:bw)-48,height=(vertical?bw:bh)-48;
    let lines=[],size=Math.min(78,height);
    for(;size>=8;size-=1){
      c.font=size+'px '+family;lines=[''];
      for(const ch of text){
        if(c.measureText(lines.at(-1)+ch).width>width)lines.push('');
        lines[lines.length-1]+=ch;
      }
      if(lines.length*size*1.18<=height)break;
    }
    lines.forEach((line,i)=>c.fillText(line,0,(i-(lines.length-1)/2)*size*1.18,width));
    c.restore();
  }
}

export function mountDesign(area,book,raw){
  const canvas=document.createElement('canvas');
  canvas.width=900;canvas.height=1320;
  canvas.ariaLabel='本站题签预览';
  const stage=document.createElement('div');
  stage.className='bk-design-preview';
  stage.append(canvas);
  const inspector=document.createElement('aside');
  inspector.className='bk-inspector bk-design-controls';
  inspector.innerHTML='<h2>书衣</h2>';
  const d=coverDesign(raw);
  const refresh=()=>{
    for(const el of inspector.querySelectorAll('[data-bound]'))el.hidden=d.layout!=='线装';
    for(const el of inspector.querySelectorAll('[data-vertical]'))el.hidden=d.layout==='横排';
    for(const el of inspector.querySelectorAll('[data-value]'))el.setAttribute('aria-pressed',String(d[el.dataset.key]===el.dataset.value));
    drawCover(canvas,book.title,d);
  };
  function choices(key,name,values,mode){
    const row=document.createElement('fieldset');
    if(mode)row.dataset[mode]='';
    const legend=document.createElement('legend');
    legend.textContent=name;row.append(legend);
    for(const value of values){
      const btn=document.createElement('button');
      btn.type='button';btn.textContent=value;
      const color=key==='color';
      btn.dataset.key=key;btn.dataset.value=color?cloth[value]:value;
      if(color){
        btn.style.background=cloth[value];btn.title=btn.ariaLabel=value;btn.textContent='';
      }
      btn.onclick=()=>{d[key]=btn.dataset.value;refresh();};
      row.append(btn);
    }
    inspector.append(row);
  }
  choices('layout','样式',layouts);
  choices('color','书衣颜色',Object.keys(cloth));
  function control(key,name,type,mode,min,max){
    const row=document.createElement('label');
    row.textContent=name;
    if(mode)row.dataset[mode]='';
    const input=document.createElement('input');
    input.type=type;input.value=d[key];
    if(min){input.min=min;input.max=max;input.value=d[key];}
    input.oninput=()=>{d[key]=min?input.valueAsNumber:input.value;refresh();};
    row.append(input);inspector.append(row);return input;
  }
  const color=control('color','自选书衣色','color');
  inspector.addEventListener('click',()=>{color.value=d.color;});
  choices('holes','装订孔数',['4','6','8'],'bound');
  control('thread','线色','color','bound');
  inspector.insertAdjacentHTML('beforeend','<h2>题签</h2>');
  choices('label','栏线',['素签','单栏','双栏','朱栏']);
  choices('font','字体',Object.keys(fonts));
  control('width','签宽','range','vertical',12,36);
  control('length','签长','range','vertical',38,90);
  const images=area.querySelector('.bk-canvases'),tools=area.querySelector('.bk-inspector');
  images.hidden=tools.hidden=true;
  area.append(stage,inspector);
  const upload=document.createElement('button');
  upload.type='button';upload.className='btn btn-quiet';upload.textContent='上传封面';
  upload.onclick=()=>area.querySelector('#file').click();
  area.querySelector('.bk-actions').prepend(upload);
  area.querySelector('h1').textContent='编辑本站题签';
  refresh();
  return {canvas,design:d,close(){
    stage.remove();inspector.remove();upload.remove();
    images.hidden=tools.hidden=false;
    area.querySelector('h1').textContent='编辑封面';
  }};
}

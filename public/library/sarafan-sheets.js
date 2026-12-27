const fmt=v=>Number(v.toFixed(1));
function sheet(w,h,content,note){
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}cm" height="${h}cm" viewBox="0 0 ${w} ${h}" font-family="sans-serif" font-size="3.4" fill="#254754">${content}<text x="4" y="${h-3}">${note}</text></svg>`;
}
function piece(key,active,x,y,label,d,extra=''){
  return `<g data-panel="${key}" transform="translate(${x} ${y})"><title>${label}</title>
    <path d="${d}" fill="${key===active?'#f3ca85':'#dce9ec'}" stroke="#254754" stroke-width=".25"/>${extra}
    <text y="-3">${label}</text></g>`;
}
export function shirtDrawing(panels,active){
  const pos=[[4,10],[4,52],[49,10],[49,82],[103,10],[4,105],[92,105]];
  const shapes=panels.map(({key,label,width:w,length:h,count},i)=>{
    const d=key==='gusset'?'M0 0H11V8L8 11H0Z':`M0 0h${w}v${h}H0Z`;
    const gather=key==='sleeve'||key==='skirt'?`<path d="M0 1h${w}${key==='sleeve'?'M0 '+(h-1)+'h'+w:''}" stroke="#a9603d" stroke-width=".55" stroke-dasharray="1 .8"/>`:'';
    return piece(key,active,...pos[i],label+' × '+count,d,gather+`<text y="${h+5}">${w} × ${h}</text>`);
  }).join('');
  return sheet(147,131,shapes,'鲁巴哈 · 参考图 40 推绘　cm　虚线为抽褶处');
}
export function museumDrawing(p,pattern,active){
  const {length:h,shoulder:s,trim,front:w,back:b}=p,r=h-18;
  const x=fmt(r*Math.sin(p.sweep/r)),y=fmt(r*Math.cos(p.sweep/r));
  const buttons=Array.from({length:p.buttons},(_,i)=>`<circle cx=".85" cy="${6+i*(h-14)/(p.buttons-1)}" r=".56" fill="#72402b"/>`).join('');
  const front=piece('front',active,5,12,'前幅 × 2',`M0 4Q8 4 9 0h${s}Q${9+s} 15 ${w} 18V${h}H0Z`,
    `<path d="M2 4h${trim}V${h}H2Z M0 ${h-7}h${w}v6H0Z" fill="${p.trimColor}"/>${buttons}<text y="${h+6}">${w} × ${h}</text>`);
  const back=piece('back',active,49,12,'后幅 × 1',
    `M0 18Q${b/2} 14 ${b/2-5-s} 0h${s}q5 5 10 0h${s}Q${b/2} 14 ${b} 18V${h}H0Z`,
    `<path d="M0 ${h-7}h${b}v6H0Z" fill="${p.trimColor}"/><text y="${h+6}">${b} × ${h}</text>`);
  const wedge=piece('wedge',active,94,30,'楔片 × 12',`M0 0V${r}A${r} ${r} 0 0 0 ${x} ${y}Z`,
    `<text y="${r+6}">底弧 ${p.sweep}</text>`);
  return sheet(147,h+32,front+back+wedge,`红地金缘 · 推绘　cm　每侧六楔　摆弧合计 ${pattern.hem}`);
}

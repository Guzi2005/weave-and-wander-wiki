// A whole stencil is defined before any panel clips it. Units are in a 100-square.
export const cloths=[
 ['282',185.5,137,'横带与放射圆章','五类横纹包括叶形与三角、纵波、横线菱形、放射圆纹和深色菱形。纹带围绕中央数行展开，背面素净。','stripes','disc','h'],
 ['341',48.1,31.1,'人形围边与四花','人形纹带围住四朵花，外层用折线和三角作边。背面有 FJ 与编号，馆方推测与商品制作有关。','triangle','star','h'],
 ['345',48,32,'连菱与双列花','浅色树皮布上以黑、深褐印纹。上下连菱带分层围合，中央深浅两类花形相间。','peak','flower','h'],
 ['375',46,31.5,'三角折带','红褐色区块与黑白小三角组成折带。上下两列隔着细密中带，背面有 FJ 及编号。','teeth','comb','h'],
 ['395',50.2,32.7,'纵框与斜隔双花','两侧纵框内有折线和交环。中间一条斜带把红棕色底分作两区，各印一花。','triangle','flower','d'],
 ['408',48.2,33.8,'梳纹与双色花窗','馆方将周边纹样记作 ceru，指斐济传统梳子。黑、红棕两方之间的交叉纹记作 vua ni vono，释作「念珠藤果實」。','stripes','star','v'],
 ['454',47.7,32,'斜带与角花','黑框内有宽斜带，两个红底三角各见浅色放射花。背面有手写尺寸。','triangle','sun','d']
].map(([i,w,h,name,note,edge,motif,axis])=>({id:'20110800'+i,w,h,name,note,edge,motif,axis}));
export const vocabulary={
 comb:['梳纹','408','ceru · 馆方原名'],cross:['交叉果纹','408','vua ni vono · 馆方原名'],
 human:['人形','341'],star:['八角星花','341'],disc:['放射圆章','282'],sprig:['叶与折线','282'],
 waves:['纵波','282'],diamond:['连菱','345'],peak:['折角','345'],teeth:['对向三角','375'],
 triangle:['套三角','395'],flower:['八瓣花','395'],loop:['交环','395'],stripes:['间隔排线','408'],
 sun:['细瓣轮花','454'],bird:['叉尾形','454'],zig:['锯齿','341'],lozenge:['实心菱','282']
};
const keys=Object.keys(vocabulary);
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const path=d=>'<path d="'+d+'"/>';
const line=(d,w=5)=>'<path d="'+d+'" stroke="currentColor" stroke-width="'+w+'" fill="none"/>';
const rot=(a,s)=>'<g transform="rotate('+a+' 50 50)">'+s+'</g>';
const radial=(n,s)=>repeat(n,i=>rot(360*i/n,s));
const circle=r=>'<circle cx="50" cy="50" r="'+r+'"/>';
const cut=s=>'<g fill="var(--ground)">'+s+'</g>';
const teeth=path('M2 5H46L2 48ZM54 5H98V48ZM2 52L46 95H2ZM98 52V95H54Z');
const symbols={
 comb:repeat(2,i=>rot(i*180,path('M0 37H100V46H56V50H44V46H0Z')+repeat(7,j=>'<rect x="'+(2+j*14)+'" y="2" width="9" height="38"/>'))),
 cross:line('M0 15L100 85M0 85L100 15',8),
 human:circle(24)+path('M25 18H75V80H25Z M38 22L15 6L3 28L12 32L19 20L31 36 M62 22L85 6L97 28L88 32L81 20L69 36 M32 71L14 90L20 98L42 81H58L80 98L86 90L68 71')+cut(circle(13)+path('M42 15H58V28H42Z M42 68H58V82H42Z')),
 star:radial(8,path('M50 0L66 38L50 55L34 38Z'))+cut(radial(8,path('M50 23L54 39L50 45L46 39Z'))),
 disc:circle(46)+cut(radial(16,path('M50 20L54 42L50 47L46 42Z'))),
 sprig:line('M0 32L50 5L100 32M50 44V96M0 75L50 100L100 75')+path('M50 23Q87 52 50 70Q13 52 50 23'),
 waves:line('M30 0Q0 25 30 50T30 100M70 0Q40 25 70 50T70 100',10),
 diamond:line('M-2 50L50 8L102 50L50 92Z',10),peak:line('M5 86L50 18L95 86',18),
 teeth,triangle:line('M0 86L50 12L100 86ZM30 86L50 48L70 86M0 99H100',8),
 flower:radial(8,path('M49 52Q32 0 50 2Q68 0 51 52Z')),
 loop:line('M0 50Q50 -36 100 50Q50 136 0 50Z',8),
 stripes:repeat(9,i=>'<rect x="'+(4+i*6)+'" y="0" width="3" height="100"/>'),
 sun:radial(20,path('M47 49L46 4Q50 -2 54 4L53 49Z'))+cut(radial(18,path('M50 22L53 43L50 48L47 43Z'))),
 bird:path('M0 10L50 28L100 10L62 48L70 62H30L38 48Z')+repeat(6,i=>'<rect x="'+(30+7*i)+'" y="58" width="4" height="42"/>'),
 zig:path('M0 0L50 48L100 0V52L50 100L0 52Z'),lozenge:path('M0 50L50 5L100 50L50 95Z')
};
export function swatch(key){
 return '<svg viewBox="0 0 100 100" width="100%" color="#f5e5c9" fill="#f5e5c9"><rect width="100" height="100" fill="#352326"/>'+symbols[key].replaceAll('var(--ground)','#352326')+'</svg>';
}
export function clothRecipe(id){
 const c=cloths.find(v=>v.id===id)||cloths[0];
 return {schema:'ww-cloth',version:1,id:c.id,w:c.w,h:c.h,edge:c.edge,motif:c.motif,border:1,count:1,axis:c.axis,join:0,panels:[c.id],colors:['#efddbc','#251c1d','#753934']};
}
export function readCloth(input){
 const r=clothRecipe(input?.id);
 for(const [k,min,max] of [['w',5,600],['h',5,600],['count',.4,3],['border',.2,2],['join',0,1]]){
  if(Number.isFinite(input?.[k]))r[k]=Math.max(min,Math.min(max,input[k]));
 }
 for(const k of ['edge','motif'])if(keys.includes(input?.[k]))r[k]=input[k];
 if(['h','v','d'].includes(input?.axis))r.axis=input.axis;
 if(Array.isArray(input?.panels)&&input.panels[0]===r.id)r.panels=input.panels.filter(id=>cloths.some(c=>c.id===id)).slice(0,8);
 r.colors=r.colors.map((v,i)=>/^#[\da-f]{6}$/i.test(input?.colors?.[i])?input.colors[i]:v);
 return r;
}
function panel(r,prefix){
 const [paper,ink,red]=r.colors, key=r.id.slice(-3), parts=[], defs=[];
 const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
 const box=(...a)=>parts.push(rect(...a));
 const units=new Map();
 const motif=(m,x,y,w,h,fg=paper,bg=ink)=>{
  const ref=prefix+m+bg.slice(1);
  units.set(ref,symbols[m].replaceAll('var(--ground)',bg));
  return '<use href="#'+ref+'" transform="translate('+x+' '+y+') scale('+w/100+' '+h/100+')" color="'+fg+'" fill="'+fg+'"/>';
 };
 const row=(m,x,y,w,h,n,bg=ink,fg=paper,a=0)=>{
   n=Math.max(1,Math.round(n*r.count));
   parts.push('<g transform="translate('+x+' '+y+') rotate('+a+')">'+rect(0,0,w,h,bg)+repeat(n,i=>motif(m,i*w/n,0,w/n,h,fg,bg))+'</g>');
 };
 const frame=(m,x,y,w,h,d,n,bg,fg)=>{
  row(m,x,y,w,d,n,bg,fg);row(m,x+w,y+h,w,d,n,bg,fg,180);
  row(m,x+w,y+d,h-2*d,d,n*.6,bg,fg,90);row(m,x,y+h-d,h-2*d,d,n*.6,bg,fg,-90);
 };
 const flower=(x,y,d,bg=red,m=r.motif)=>parts.push(motif(m,x-d/2,y-d/2,d,d,paper,bg));
 const b=7*r.border;
 box(0,0,150,100,ink);
 frame(r.edge,0,0,150,100,b,key==='408'?4:key==='282'?14:11,key==='408'||key==='282'?paper:key==='341'?red:ink,key==='408'||key==='282'?ink:paper);
 const outer=parts.length;
 if(key==='282'){
  for(const y of [0,1]){
   parts.push('<g transform="'+(y?'translate(150 100) rotate(180)':'')+'">');
   row('sprig',7,7,136,9,26,paper,red);row('waves',7,17,136,6,42);
   row('diamond',7,24,136,8,22,paper,red);row('zig',7,32,136,2,34);
   parts.push('</g>');
  }
  row(r.motif,7,34,136,14,11,'#47261d');row('diamond',7,48,136,3,35);
  row('lozenge',7,51,136,6,20,paper,ink);row('diamond',7,57,136,3,35);
  row('sprig',7,60,136,7,27,paper,red);
 }else if(key==='341'){
  frame('zig',7,7,136,86,3,46,red);frame('human',12,12,126,76,17,10);
  frame('zig',30,29,90,42,3,22);row(r.motif,37,40,76,20,4,red);
 }else if(key==='345'){
  for(const y of [8,63]){
   row('zig',10,y,130,3,28);row('diamond',10,y+4,130,10,10,y===8?red:ink);
   row('diamond',10,y+16,130,10,10,y===8?ink:red);row('zig',10,y+27,130,2,26);
  }
  for(let i=0;i<6;i++){
   const x=10+i*22;
   if(i%2===0){box(x,39,17,22,red);flower(x+8.5,46,14,red,'star');flower(x+8.5,54,14,red,'star')}
   else flower(x+8,50,14,ink);
  }
 }else if(key==='375'){
  for(const y of [7,57]){
   box(7,y,136,36,red);
   for(let i=0;i<5;i++)row('teeth',7+27*i,y+(i%2?2:34),44,8,7,ink,paper,i%2?51:-51);
  }
  row('teeth',7,36,136,9,24);row(r.motif,7,45,136,10,24,red);row('teeth',7,55,136,9,24);
 }else if(key==='408'){
  box(7,7,136,86,paper);
  for(let i=0;i<5;i++)frame('lozenge',7+i*2.2,7+i*2.2,136-i*4.4,86-i*4.4,1.5,24,ink,ink);
  frame('zig',18,18,114,64,5,25,red,red);frame('comb',23,23,104,54,10,18,paper,ink);
  box(33,33,84,34,ink);box(83,35,32,30,red);flower(52,50,21,ink,'disc');flower(99,50,21);
  row('cross',81,36,28,12,8,ink,paper,90);
 }else{
  const wide=key==='454',x=wide?25:48,W=150-2*x;
  for(const side of [0,1]){
   parts.push('<g transform="'+(side?'translate(150 100) rotate(180)':'')+'">');
   row('loop',23,7,86,15,wide?14:9,ink,paper,90);
   if(!wide){row('zig',33,7,86,8,7,red,paper,90);row('loop',46,7,86,11,10,ink,paper,90)}
   parts.push('</g>');
  }
  box(x,7,W,86,red);
  flower(x+W*.21,75,wide?22:18);flower(150-x-W*.21,25,wide?22:18);
  defs.push('<clipPath id="'+prefix+'inside">'+rect(x,7,W,86,paper)+'</clipPath>');
  parts.push('<g clip-path="url(#'+prefix+'inside)"><g transform="translate(75 50) rotate('+Math.atan2(86,W)*180/Math.PI+')">');
  if(wide){row('bird',-100,-25,200,17,23);row('bird',100,25,200,17,23,ink,paper,180);row('diamond',-100,-8,200,16,18,red)}
  else row('loop',-70,-8,140,16,16);
  parts.push('</g></g>');
 }
 return '<defs>'+[...units].map(([k,unit])=>'<g id="'+k+'">'+unit+'</g>').join('')+defs.join('')+'</defs>'+parts.slice(0,outer).join('')+
 '<svg x="'+b+'" y="'+b+'" width="'+(150-2*b)+'" height="'+(100-2*b)+'" viewBox="7 7 136 86" preserveAspectRatio="none" overflow="hidden">'+parts.slice(outer).join('')+'</svg>';
}
export function clothSvg(input,uid='masi'){
 const r=readCloth(input),n=r.panels.length,w=r.w*10,h=r.h*10;
 const vertical=r.axis==='v',diagonal=r.axis==='d'&&n>1;
 const dx=vertical?0:w/(n+(diagonal?.5:0)),dy=vertical?h/n:0,tilt=diagonal?dx*.5:0;
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'">'+r.panels.map((id,i)=>{
   const x=i*dx,y=i*dy,W=vertical?w:dx+tilt,H=vertical?dy:h,p=uid+i+'-';
   const cut='<clipPath id="'+p+'cut"><polygon points="'+[[x+(i?tilt:0),y],[x+W,y],[x+W-(i<n-1?tilt:0),y+H],[x,y+H]].map(a=>a.join(',')).join(' ')+'"/></clipPath>';
   const local=i?{...clothRecipe(id),colors:r.colors,border:r.border,count:r.count}:r;
   return '<defs>'+cut+'</defs><g clip-path="url(#'+p+'cut)"><svg x="'+x+'" y="'+y+'" width="'+W+'" height="'+H+'" viewBox="0 0 150 100" preserveAspectRatio="none">'+panel(local,p)+'</svg></g>'+
    (i?'<path stroke="'+r.colors[1]+'" stroke-width="'+r.join*10+'" d="M'+(x+tilt)+' '+y+'l'+(vertical?W:-tilt)+' '+(vertical?0:H)+'"/>':'');
 }).join('')+'</svg>';
}

import {ratio} from './draft.js';

// One drawing unit is 1/100 of a model unit. Repeated pieces share a template.
export function paper(p,active='',exporting=false){
  const {height:h,chest:w,hem:b,width:s,length:l,insert:g,join:j}=p;
  const W=Math.max(w,b),left=18+W/2,right=left+W/2+24;
  const bottom=Math.max(h,l+g+47),a=j/2,slit=p.open?h:a*p.slit/10;
  const sideRows=Math.max(22,Math.round(h/3))-14;
  const stop=h-(h-a-g)*Math.round(sideRows*p.vent/100)/sideRows;
  const hemX=y=>w/2+(b-w)/2*Math.max(0,(y-a)/(h-a));
  const line=(x,y,X,Y,stroke='#487b7a',dash='')=>`<path d="M${x} ${y}L${X} ${Y}" stroke="${stroke}" stroke-width=".7" stroke-dasharray="${dash}"/>`;
  const label=(x,y,t,size=5)=>`<text x="${x}" y="${y}" fill="#284944" text-anchor="middle" font-size="${size}">${t}</text>`;
  const dot=(key,x,y)=>exporting?'':`<g data-grip="${key}" style="cursor:${['height','length','join','vent','slit'].includes(key)?'ns':'ew'}-resize"><circle cx="${x}" cy="${y}" r="5" fill="transparent"/><circle cx="${x}" cy="${y}" r="1.8" fill="#fff" stroke="#216e64" stroke-width=".9"/></g>`;
  function part(id,x,y,path,t){
    return `<g transform="translate(${x} ${y})" data-piece="${id}"><path fill="${active===id?'#d5e9df':'#fffdf6'}" stroke="#335a56" stroke-width=".55" d="${path}"/>${t}</g>`;
  }
  const grain=(id,x,y,n=7)=>`<g transform="translate(${x} ${y}) rotate(${p.cross.includes(id)?90:0})" fill="none" stroke="#698380" stroke-width=".55"><path d="M0 ${n}V-${n}m-2 2 2-2 2 2"/></g>`;
  const red='#c55536',blue='#446bb0',gold='#b57f22';
  const edge=side=>line(side*w/2,0,side*w/2,a,red)+line(side*w/2,a,side*hemX(a+g),a+g,blue)+line(side*hemX(a+g),a+g,side*hemX(stop),stop,'#547467','1 1');
  const cuffY=l+18,Y=cuffY+21;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${right+s+18} ${bottom+46}" font-family="sans-serif" role="img" aria-label="平裁图，单位为小人比例格">
  ${part('body',left,20,`M${-w/2} 0H${w/2}V${a}L${b/2} ${h}H${-b/2}L${-w/2} ${a}Z`,
    edge(1)+edge(-1)+line(-w/4,0,w/4,0,'#fffdf6')+line(-w/4,0,w/4,0,'#789994','2 1')+
    line(0,0,0,slit,'#7e4640','2 1')+label(0,-10,'衣身 × 2   ·   '+w)+label(-w/2-8,a/2,'A '+a)+label(-hemX(a+g)-5,a+g/2,'B')+
    label(-W/2-9,h-3,h)+label(0,h+8,'下摆  '+b)+label(0,-1.5,'前中',3.8)+grain('body',-w/4,h*.6)+
    dot('join',w/2,a)+dot('chest',w/2,0)+dot('hem',b/2,h)+dot('height',0,h)+dot('vent',-hemX(stop),stop)+(!p.open?dot('slit',0,slit):''))}
  ${part('sleeve',right,20,`M0 0h${s}v${l}H0Z`,
    label(s/2,-7,'袖片 × 2   ·   '+s)+line(0,0,s,0,red)+line(0,0,0,g,blue)+line(s,0,s,g,blue)+
    label(s/2,7,'A   '+ratio(s,j))+label(-5,g/2,'B')+label(s+7,l*.6,l)+grain('sleeve',s/2,l*.57,5)+
    (p.closed?line(0,l,s,l,gold)+label(s/2,l+7,'C   '+ratio(s,p.cuff)):'')+dot('width',s,0)+dot('length',s/2,l))}
  ${p.closed?part('band',right,20+cuffY,`M0 0h${p.cuff}v5.4H0Z`,line(0,0,p.cuff,0,gold)+label(p.cuff/2,12,'C   袖口 × 2   ·   '+p.cuff)+grain('band',5,2.7,2)+dot('cuff',p.cuff,2.7)):''}
  ${part('gusset',right,20+Y,`M0 0h${g}v${g}H0Z`,line(0,0,g,0,blue)+line(0,0,0,g,blue)+(p.square?'':line(g,0,0,g,blue,'1 1'))+grain('gusset',g*.32,g*.32,1.6)+dot('insert',g,0)+label(g+30,g/2+1,'B   '+(p.square?'方片 × 2':'三角片 × 4')+'   ·   '+g))}
  ${label((right+s+18)/2,bottom+39,'比例格   ·   箭头为经向   ·   同号配缝   ·   中线仅剪前片   ·   未含缝份',3.6)}
  </svg>`;
}
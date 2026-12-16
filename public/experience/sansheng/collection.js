// The Met Open Access. Titles describe the area sampled, not the museum's object title.
// Coordinates are local to a repeat, from -100 to 100. Slot zero cuts back to the ground.
const silk={object:454520,number:'2002.494.742',place:'西班牙',date:'15 世纪末至 16 世纪',cloth:'丝织残片'};
const cotton={place:'印度古吉拉特',date:'13–14 世纪',cloth:'印花棉布残片'};
export const collection=[
  {...cotton,object:448535,number:'30.112.41',kind:'vine',title:'联珠菱格卷草',part:'菱格与填花',period:201,aspect:127,palette:['#182333','#d6bb90','#c6ab81','#e3caa3','#ad946f'],tune:'联珠大小'},
  {...silk,kind:'medallion',title:'八芒星团花',part:'中央花带',rule:'f1',aspect:104,period:306,palette:['#edc4a3','#ae3446','#55416b','#bb7149','#687988'],tune:'花心直径'},
  {...cotton,object:448521,number:'30.112.27',date:'15–16 世纪',kind:'almond',title:'四叶眼纹带',part:'中段横带',rule:'f1',period:191,aspect:114,palette:['#d7b68b','#512e2b','#a54d37','#5d7474','#926745'],tune:'花心直径'},
  {...cotton,object:448533,number:'30.112.39',kind:'dots',title:'方点八瓣花',part:'错列方点与八瓣花',period:104,palette:['#171d24','#d6b68d','#d8bb91','#b6956e','#c8aa78'],tune:'方点大小'},
  {...cotton,object:448534,number:'30.112.40',kind:'sprig',title:'对向枝叶',part:'纵向连续枝叶',period:90,aspect:83,palette:['#192132','#d0ab80','#e5bf9a','#b49370','#f1d0a2'],tune:'叶片宽度'},
  {object:314528,number:'1982.365',kind:'steps',title:'阶梯菱纹带',part:'腰间横带',place:'秘鲁 · 印加',date:'1460–1540 年',cloth:'菱纹束腰衣',rule:'f1',period:135,aspect:116,palette:['#99332d','#dcaf5e','#32252a','#eee0bb','#95322b'],tune:'花心直径'},
  {...silk,kind:'octagon',title:'八角格花边',part:'团花上下边饰',rule:'f1',period:266,aspect:50,palette:['#f0c8a3','#a32c45','#5d547a','#c27452','#656651'],tune:'花瓣大小'}
];
// The supplied crop has a matching wider reproduction, but no verified accession.
export const cats={
  kind:'cats',title:'安第斯猫纹',part:'双色脚尖与折尾 · 上下反向',cloth:'四猫织物',
  image:'andean-cats.png',credit:'带边饰转载图',note:'作者、年代与产地待考',
  url:'https://www.pinterest.com/pin/426505027203477992/',
  period:332,aspect:85,palette:['#d5354f','#e5e149','#52393a','#fdfdfc','#6387c4'],tune:'眼睛大小'
};
export const singleCat={...cats,kind:'cat',title:'折尾单猫',period:166};
export const presets=[...collection,cats];
export const sourceUrl=item=>item.url||'https://www.metmuseum.org/art/collection/search/'+item.object;
export const specimen=kind=>kind===singleCat.kind?singleCat:presets.find(s=>s.kind===kind);

// Construct the repeated features with a common path vocabulary for SVG and canvas.
const num=x=>Math.round(x*100)/100;
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function pen(x=0,y=0,angle=0,sx=1,sy=sx){
  const c=Math.cos(angle),s=Math.sin(angle);
  return str=>str.replace(/(-?[.\d]+)[, ](-?[.\d]+)/g,(_,u,v)=>
    num(x+c*u*sx-s*v*sy)+' '+num(y+s*u*sx+c*v*sy));
}
const disk=(x,y,r)=>`M${num(x-r)} ${num(y)}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 -${2*r} 0Z`;
const spin=(n,path,x=0,y=0,scale=1,start=0)=>times(n,i=>pen(x,y,start+i*2*Math.PI/n,scale)(path));
const diamond='M0,-1 L1,0 0,1 -1,0Z';
function polygon(n,r,x=0,y=0,offset=Math.PI/n){
  return 'M'+times(n,i=>{
    const a=i*Math.PI*2/n+offset;
    return (i?'L':' ')+num(x+r*Math.cos(a))+' '+num(y+r*Math.sin(a));
  }).trim()+'Z';
}
function medallion(add,k){
  // A scalloped reserve, alternating foliated tips and a star enclosing an eight-petal rosette.
  const scallop='M-34,-71 Q-27,-86 -15,-84 Q0,-99 15,-84 Q27,-86 34,-71 L0,0Z';
  for(const [slot,r] of [[3,1],[0,.975],[3,.946],[0,.918],[3,.884],[0,.85]])add(slot,spin(8,scallop,0,0,r));
  add.part(1);
  const tip='M0,-73 L10,-63 7,-59 2,-63 2,-55 12,-60 17,-54 12,-49 11,-54 0,-47 -11,-54 -12,-49 -17,-54 -12,-60 -2,-55 -2,-63 -7,-59 -10,-63Z';
  for(let i=0;i<8;i++){
    const draw=pen(0,0,i*Math.PI/4);
    add(i%2?2:4,draw(tip));add(0,draw('M0,-69 L3,-66 0,-63 -3,-66Z'));
    add(i%2?4:2,pen(0,0,i*Math.PI/4+Math.PI/8)('M0,-62 L7,-56 5,-49 0,-46 -5,-49 -7,-56Z M0,-45 L9,-41 0,-37 -9,-41Z'));
  }
  add.part(2);
  for(const a of [0,Math.PI/2,Math.PI,1.5*Math.PI]){
    for(const flip of [-1,1]){
      const draw=pen(0,0,a,flip,1);
      add(3,draw('M1,-103 L1,-94 Q15,-99 27,-88 L38,-86 Q23,-91 22,-100Z'));
      add(3,draw('M16,-98 L21,-94 17,-91 13,-94Z M33,-98 L41,-90 46,-91 37,-98Z'));
      add(4,draw('M42,-82 L52,-76 45,-71 39,-77Z'));
    }
  }
  add.part(3);
  for(const x of [-100,100])for(const y of [-100,100]){
    const draw=pen(x,y,0,-x/100,-y/100);
    add(3,draw('M26,26 Q46,17 60,22 Q55,26 44,26 Q30,26 26,37Z M6,52 L13,59 6,66Z'));
    add(2,draw('M2,9 Q12,7 17,17 Q22,26 34,21 Q26,34 13,25 L2,18Z M0,30 Q8,38 21,32 Q16,43 6,43 L0,38Z M0,46 L6,53 0,60Z'));
    add(4,draw('M9,0 L18,8 29,0Z M25,8 L36,1 49,9 35,18Z M13,15 L19,10 29,16 22,20Z'));
    add(1,draw('M0,0 L6,0 12,6 5,13 0,15Z M14,0 L21,0 17,4Z'));
  }
  add.part(4);
  for(const a of [0,Math.PI/4]){
    add(1,polygon(4,44*k,0,0,a));add(0,polygon(4,39*k,0,0,a));
  }
  add(1,polygon(8,34*k));add(0,polygon(8,30*k));
  add.part(5);
  add(2,spin(8,'M0,-4 Q-2,-10 -6.7,-18 L-6,-24 0,-26 6,-24 6.7,-18 Q2,-10 0,-4Z',0,0,k));
  add(3,disk(0,0,num(4*k)));
}
const vineHook='M-1,-8 L4,-11 9,-8 15,-12 Q17,-5 26,-6 Q39,-6 46,-15 C49,-25 40,-27 38,-22 Q37,-15 43,-18 C45,-12 38,-10 34,-15 Q30,-20 26,-19 L13,-16 21,-23 Q38,-29 46,-25 C58,-20 50,-4 46,0 L35,0 Q29,-5 22,-2 L16,-6 12,0 -1,0Z';
const vineCrest='M-1,-6 L5,-10 3,-16 9,-22 4,-25 Q8,-38 16,-40 C23,-42 25,-56 14,-54 Q6,-55 9,-47 C14,-53 18,-47 14,-45 Q4,-42 0,-37 L-1,-41Z';
function vineHeart(add,draw){
    add(1,draw('M0,-21 L8,-15 10,-11 19,-8 15,0 19,8 10,11 8,15 0,21 -8,15 -10,11 -19,8 -15,0 -19,-8 -10,-11 -8,-15Z'));
    add(0,draw('M-9,-6 Q-8,-10 -2,-10 L7,-10 Q11,-9 10,-2 L10,6 Q8,11 3,10 L-6,10 Q-11,8 -9,-6Z'));
}
function vine(add,k){
  // Quarter of the scroll from 30.112.41. The second rosette is split over the corners.
  for(const x of [-100,0,100])for(const y of (x===0?[0]:[-100,100])){
    for(const u of [-1,1])for(const v of [-1,1]){
      const draw=pen(x,y,0,u,v);
      add(1,draw(vineHook));
      add(1,draw(vineCrest));
      add(1,draw('M15,-32 Q31,-33 34,-47 Q25,-34 15,-41 Q19,-37 15,-32Z M-1,-55 L9,-62 -1,-69Z M52,-1 L62,-9 69,-1Z'));
    }
    vineHeart(add,pen(x,y));
  }
  add.part(1);
  for(const sign of [-1,1])for(const v of [-1,1]){
    for(let j=0;j<10;j++)add(1,disk(sign*(5+j*10),v*(95-j*10),num(k*(j%2?3.45:3.85))));
    const draw=pen(0,0,0,sign,v);
    add(1,draw('M74,-1 L84,9 93,-1Z M-1,74 L9,84 -1,93Z'));
  }
}
const petal='M0,54 Q-32,2 0,-54 Q32,2 0,54Z';
function almond(add,k){
  for(let i=0;i<4;i++){
    const a=Math.PI/4+i*Math.PI/2;
    const dark=i%2===0;
    for(const [slot,s] of [[1,1],[dark?2:0,.91],[1,.53],[dark?0:2,.45]]){
      add(slot,pen(57*Math.sin(a),-57*Math.cos(a),a,s,s)(petal));
    }
  }
  add.part(1);
  for(const x of [-100,100]){
    add(1,spin(8,'M0,-47 L10,-29 0,-20 -10,-29Z',x,0,k));
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      for(const [slot,r] of [[1,11],[0,8]])add(slot,disk(x+23*k*Math.cos(a),23*k*Math.sin(a),num(r*k)));
    }
    add(1,disk(x,0,num(15*k)));add(3,disk(x,0,num(12*k)));
  }
  add.part(2);
  add(1,spin(2,'M-102,-92 L102,-92 102,-88 -102,-88Z M0,-77 L4,-64 0,-53 -4,-64Z M9,-75 L24,-85 28,-80Z M-9,-75 L-24,-85 -28,-80Z'));
}
const block='M-12,-6 Q-12,-13 -3,-13 L6,-13 Q12,-13 12,-6 L12,5 Q12,12 5,12 L-6,12 Q-12,12 -12,4Z';
const rows=[
    [-100,[-71,-40,-8,32,63,94]],[-70,[-55,-24,7,37,66,96]],
    [-30,[98]],[-20,[68]],[-12,[-72]],[0,[98]],[10,[68]],[17,[-72]],
    [29,[98]],[39,[68]],[47,[-72]],[70,[-71,-40,-8,23,68,98]]
  ];
export const dotSites=rows.flatMap(([y,xs])=>xs.map(x=>[x/100,y/100]));
const shortPetal='M0,-10 Q-14,-23 0,-44 Q14,-23 0,-10Z';
const longPetal='M0,-12 Q-14,-32 0,-55 Q14,-32 0,-12Z';
function dots(add,k){
  // The three columns of small squares step upwards from left to right.
  add(1,spin(4,shortPetal));
  add(1,spin(4,longPetal,0,0,1,Math.PI/4));
  add(1,disk(0,0,6));
  add.part(1);
  for(const [y,xs] of rows)for(const x of xs){
    for(const u of x>84?[x,x-200]:[x])for(const v of y===-100?[-100,100]:[y]){
      add(1,pen(u,v,0,k)(block));add(0,disk(u,v,num(6.4*k)));
    }
  }
}
function sprig(add,k){
  // A forked tip and its two long, curled arms, traced in one 314 × 270 repeat.
  const branch='M-1,0 C7,40 73,25 61,85 C55,97 50,58 28,65 C7,86 42,110 53,133 C68,152 96,146 111,192 Q118,208 139,214 C154,220 158,248 145,251 C133,239 116,224 104,249 Q99,280 136,293 Q150,299 158,352 L158,358 Q136,325 111,317 C86,310 94,275 75,257 C56,235 27,244 26,201 C42,225 92,223 80,189 C69,166 38,177 37,140 Q34,101 -1,110Z';
  // Preserve the two meeting points on the repeat boundary as the leaves broaden.
  const path=branch.replace(/(-?[.0-9]+),(-?[.0-9]+)/g,(_,x,y)=>
    num(+x+(k-1)*Math.max(0,Math.min(+x,157-x))*.65)+','+y);
  for(const sign of [-1,1])for(const y of [-270,0]){
    add.part(sign===1?1:0);
    add(1,pen(0,-98+y*200/270,0,sign*200/314,200/270)(path));
  }
}
function steps(add,k){
  const stair=Array.from({length:6},(_,i)=>`L${8+i*16},${-88+i*16} ${8+i*16},${-72+i*16}`).join(' ');
  add(1,pen(0,0,0,1.15,.976)(spin(4,'M0,-88 '+stair+' L0,0Z')));
  add.part(1);
  for(const [slot,r] of [[2,74],[1,55],[2,48],[4,32],[1,17]])add(slot,pen(0,0,0,r*k,.86*r*k)(diamond));
  add.part(2);
  add(3,spin(4,'M-4,-16 L4,-16 4,0 -4,0Z',0,0,k));
}
function octagon(add,k){
  for(const x of [-100,0,100]){
    add.part(x?0:1);
    for(const [slot,r] of [[3,46],[0,43],[3,40],[0,37]])add(slot,pen(x,0,0,.78,1.4)(polygon(8,r)));
    if(!x){
      for(const a of [0,Math.PI/2])add(a?4:2,pen(0,0,0,.82,1.42)(spin(2,'M0,-3 Q-12,-22 0,-32 Q12,-22 0,-3Z M0,-2 Q-11,-16 -21,-20 Q-22,-10 0,-2Z M0,-2 Q11,-16 21,-20 Q22,-10 0,-2Z',0,0,k,a)));
    }
    else for(const a of [0,Math.PI/2])add(a?4:2,pen(x,0,0,.8,1.42)(spin(2,'M0,-3 L-14,-19 -12,-26 0,-34 12,-26 14,-19Z',0,0,k,a)));
    add(1,disk(x,0,4));
  }
  add.part(2);
  for(const x of [-50,50])for(const y of [-17,17]){
    add(4,pen(x,y,0,11,14)(diamond));add(1,pen(x,y,0,4,6)(diamond));
    add(1,pen(x,y*2.55,0,6,8)(diamond));
  }
  add.part(3);
  add(1,spin(2,'M-101,-95 L101,-95 101,-90 -101,-90Z M-101,-68 L101,-68 101,-63 -101,-63Z'));
  for(let x=-100;x<=100;x+=20)for(const y of [-79,79])add(2,pen(x,y,0,9,10)(diamond));
}
// One stepped silhouette, also used by the symmetry thumbnails. Coordinates
// are relative to the centre of a cat, with its head on the left.
export const catOutline='M-92,-94 L-82,-94 -54,-65 -25,-94 -15,-94 -16,-39 -48,-5 -39,6 -11,-24 5,-27 20,-23 46,6 77,-30 44,-67 29,-50 51,-50 57,-41 9,-41 39,-78 49,-78 91,-31 41,30 39,88 18,88 17,40 -14,40 -15,88 -37,88 -39,36 -92,-36Z';
// Local channels: pupil, coat, eye, teeth, toe. Values index the shared palette.
export const catCopies=[
  {x:-52,y:-49,local:[0,1,2,2,4]}, {x:51,y:-49,local:[2,2,3,3,3]},
  {x:-52,y:51,local:[3,3,2,1,2]}, {x:51,y:51,local:[2,4,1,3,1]}
];
function drawCats(add,detail,single=false){
  // Adjacent colours also pick out the teeth, eyes and contrasting toes.
  for(const [x,y,body,eye,pupil,teeth,toe] of single?[[0,0,1,2,0,3,4]]:
    catCopies.map(({x,y,local:[pupil,body,eye,teeth,toe]})=>[x,y,body,eye,pupil,teeth,toe])){
    const dir=y<=0?1:-1,scale=single?1:.49,map=pen(x,y,0,scale*dir,scale);
    add.part(single?0:body-1);
    add(body,map(catOutline));
    if(single)add.part(1);
    add(toe,map('M-37,84 L-15,84 -15,92 -37,92Z M18,84 L39,84 39,92 18,92Z'));
    if(single)add.part(2);
    for(const cx of [-70,-36]){
      const at=pen(x+dir*cx*scale,y-49*scale,0,detail*scale);
      add(eye,at('M-13,-4 L-7,-10 6,-10 13,-5 13,5 6,10 -7,10 -13,5Z'));
      add(pupil,at('M-5,-7 L4,-7 5,6 -4,7Z'));
    }
    if(single)add.part(3);
    add(teeth,map('M-69,-31 L-38,-31 -40,-19 -67,-19Z'));
    for(const u of [-61,-54,-47])add(body,map(`M${u},-31 L${u+2},-31 ${u+1},-22Z`));
  }
}
const makers={cats:drawCats,cat:(add,detail)=>drawCats(add,detail,true),medallion,vine,almond,dots,sprig,steps,octagon};
export const parts={
  medallion:['波瓣外框','放射花枝','边缘叶片','四角卷草','八芒星框','花心'],
  octagon:['两侧半花','中央团花','菱形间花','上下边线'],
  vine:['卷草花心','联珠菱格'],almond:['四叶眼纹','两侧半花','边线与尖叶'],
  dots:['八瓣花','错列方点'],sprig:['左枝','右枝'],steps:['阶梯底纹','套菱','十字花心'],
  cats:['黄猫','黑猫','白猫','蓝猫'],cat:['猫身','脚尖','双眼','齿纹']
};
// Append primitive choices after historical part indices so saved recipes keep their meaning.
export const atoms={
  dots:[
    ['短瓣',add=>add(1,shortPetal)],['长瓣',add=>add(1,longPetal)],
    ['圆花心',add=>add(1,disk(0,0,6))],
    ['空心方点',(add,k)=>{add(1,pen(0,0,0,k)(block));add(0,disk(0,0,num(6.4*k)))}]
  ],
  almond:[true,false].map(dark=>[dark?'深底叶':'浅底叶',add=>{
    for(const [slot,s] of [[1,1],[dark?2:0,.91],[1,.53],[dark?0:2,.45]])add(slot,pen(0,0,0,s)(petal));
  }]),
  vine:[
    ['大珠',(add,k)=>add(1,disk(0,0,num(k*3.85)))],
    ['小珠',(add,k)=>add(1,disk(0,0,num(k*3.45)))],
    ['三角间花',add=>{
      for(const sign of [-1,1])for(const v of [-1,1])
        add(1,pen(0,0,0,sign,v)('M74,-1 L84,9 93,-1Z M-1,74 L9,84 -1,93Z'));
    }],
    ['横卷叶',add=>add(1,vineHook)],
    ['竖卷冠',add=>add(1,vineCrest)],
    ['弯叶',add=>add(1,'M15,-32 Q31,-33 34,-47 Q25,-34 15,-41 Q19,-37 15,-32Z')],
    ['竖尖叶',add=>add(1,'M-1,-55 L9,-62 -1,-69Z')],
    ['横尖叶',add=>add(1,'M52,-1 L62,-9 69,-1Z')],
    ['镂空花心',add=>vineHeart(add,pen(0,0))],
    ['菱尖间花',add=>add(1,'M-1,-10 L9,0 -1,9 -9,0Z')]
  ],
  steps:[1,2,4].map(slot=>['菱形 · 色 '+slot,(add,k)=>add(slot,pen(0,0,0,100*k,86*k)(diamond))])
};
export function printLayers(n){
  const layers=[];
  const atom=atoms[n.kind]?.[n.part-parts[n.kind]?.length];
  if(atom){
    atom[1]((slot,path)=>layers.push({slot,path}),(n.detail??100)/100);
    return layers;
  }
  let part=0;
  const add=(slot,path)=>{if(n.part===undefined||n.part===part)layers.push({slot:n.kind==='cat'&&!n.local&&slot===3?2:slot,path})};
  add.part=index=>{part=index};
  makers[n.kind](add,(n.detail??100)/100);
  return layers;
}

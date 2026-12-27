// All coordinates describe editable centre lines, in units of a tenth of a grid cell.
export const groups={'chinese-knotting':'中国结','celtic-knotwork':'凯尔特绳结',mizuhiki:'水引','hat-knots':'帽饰结艺'};
const cn='chinese-knotting',ce='celtic-knotwork',jp='mizuhiki';
export const catalog=[
  [cn,'盘长','pan2','二回盘长','pan',2,2,'盤長結 Pan Chang Mystic knot'],
  [cn,'盘长','pan3','三回盘长','pan',3,3,'盤長結 Pan Chang'],
  [cn,'盘长','pan4','四回盘长','pan',4,4,'盤長結 Pan Chang'],
  [cn,'盘长','long','一字盘长','pan',3,1,'盤長結'],
  [cn,'花结','coin','双钱结','coin',1,1,'雙錢結 Double Coin'],
  [cn,'连续编结','square','双向平结','square',3,1,'平結 Square knot'],
  [cn,'连续编结','snake','蛇结','snake',4,1,'蛇結 Snake knot'],
  [cn,'花结','luck','吉祥结','luck',1,1,'吉祥結 Good Luck 菊結び'],
  [cn,'扣结','button','单线纽扣结','button',1,1,'紐扣結 Chinese button knot'],
  [cn,'扣结','double-button','双线纽扣结','double',1,1,'雙線紐扣結 Diamond knot'],
  ['hat-knots','蒙古族','sampin','сампин','double',1,1,'сампин 蒙古帽顶结'],
  ['hat-knots','朝鲜族','ginger','生姜形结 · 생쪽매듭','ginger',1,1,'생쪽매듭'],
  ['hat-knots','朝鲜族','gukhwa','菊花结 · 국화매듭','flower',2,2,'국화매듭 두벌감개'],
  [ce,'连续边饰','braid','双行交织','grid',6,2,'Celtic braid'],
  [ce,'连续边饰','border','折返边饰','grid',8,3,'Celtic border'],
  [ce,'方形结纹','panel','四方交织','grid',4,4,'Celtic panel'],
  [ce,'方形结纹','cross','十字分隔','grid',5,5,'Celtic cross'],
  [jp,'あわじ結び','awaji','淡路结','coin',1,1,'あわび結び 鮑結び Awaji Mizuhiki'],
  [jp,'あわじ結び','awaji5','五股淡路结','coin',1,1,'あわび結び 鮑結び Awaji Mizuhiki']
].map(([group,category,id,title,type,w,h,alias])=>({group,category,id,title,type,w,h,alias}));
// Assign by the documented example used for this route, never by translation.
// These are craft contexts, not claims of priority or exclusive invention.
export const traditions=[
  {id:'cn',name:'中国结',ids:['pan2','pan3','pan4','long','coin','square','snake','luck','button','double-button']},
  {id:'jp',name:'日本水引',ids:['awaji','awaji5']},
  {id:'kr',name:'朝鲜半岛结艺',ids:['ginger','gukhwa']},
  {id:'mn',name:'蒙古结艺',ids:['sampin']},
  {id:'ce',name:'凯尔特结纹',ids:['braid','border','panel','cross']}
];
export const tradition=id=>traditions.find(t=>t.ids.includes(id));
export const sourceById={
  pan2:['二回盘长图解','https://zhongguojie.5000yan.com/62866.html'],
  coin:['双钱结图解','https://chineseknotting.org/coin/howto2/'],
  square:['平结图解','https://chineseknotting.org/square/howto-flat/'],
  snake:['蛇结图解','https://zhongguojie.5000yan.com/62814.html'],
  luck:['四耳吉祥结','https://chineseknotting.org/luck/howto4/'],
  button:['单线纽扣结','https://zhongguojie.5000yan.com/62822.html'],
  'double-button':['双线纽扣结','https://zhongguojie.5000yan.com/62823.html'],
  sampin:['E. Bolor · 图 1–23','https://ebolor.blogspot.com/2014/07/blog-post.html'],
  ginger:['Intro to Maedeup · p.3','https://dellacivetta.org/goldandjade/wp-content/uploads/sites/11/2020/02/IntroToMaedeup.pdf#page=3'],
  gukhwa:['《매듭장》图 116 起','https://koreantk.com/ktkp2014/asset/pdf/original/ko/0000000000003.view#page=101']
};
export function traditionSource(id){
  if(sourceById[id])return sourceById[id];
  const type=tradition(id).id;
  if(type==='jp')return ['淡路结 · 水引实践','https://asiawa.jpf.go.jp/partners/voice/blog/2018-08-14/'];
  if(type==='ce')return ['交织纹推演 · Kaplan & Cohen','https://diglib.eg.org/items/4318434a-0c0e-4ea9-b017-a9d84a526e2c'];
  return ['盘长结 · 结构推演','https://chineseknotting.org/mystic/'];
}
// Names identify a family. Only variants backed by the same route generator
// share a centre line. Similar flower names alone are not an equivalence.
export const knotIndex='https://chineseknotting.org/';
export const families=[
  {ids:['pan2','pan3','pan4','long','gukhwa'],names:['盘长结','玉房結び','국화매듭'],terms:'盤長結 菊花结 菊花結',source:knotIndex+'mystic/'},
  {ids:['coin','awaji','awaji5'],names:['双钱结','淡路結び','날개매듭'],terms:'雙錢結 あわじ結び あわび結び 鮑結び',source:knotIndex+'coin/'},
  {ids:['luck'],names:['吉祥结','菊結び','동심결매듭'],terms:'吉祥結 きくむすび',source:knotIndex+'luck/'},
  {ids:['ginger'],names:['酢浆草结','几帳結び','생쪽매듭'],terms:'酢漿草結 生姜形结',source:knotIndex},
  {ids:['button','double-button'],names:['纽扣结','玉結び','연봉매듭'],terms:'紐扣結 鈕扣結',source:knotIndex},
  {ids:['square'],names:['平结','平結び','평매듭'],terms:'平結',source:knotIndex}
];
export const knotFamily=id=>families.find(f=>f.ids.includes(id));
export function knotMatches(p,query){
  const family=knotFamily(p.id);
  const text=[p.title,p.alias,p.category,tradition(p.id).name,groups[p.group],...(family?.names||[]),family?.terms].join(' ');
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
  return norm(text).includes(norm(query));
}
export function recipe(id){
  const p=catalog.find(k=>k.id===id)||catalog[0];
  return {id:p.id,w:p.w,h:p.h,ear:22,material:id==="sampin"?"satin":"silk",style:id==="sampin"?"wrapped":"braid",diameter:p.type==='double'?(id==='sampin'?12:11):p.type==='flower'?7:p.type==='button'?8:p.type==='luck'?7:p.type==='snake'?9:p.type==='pan'?6.6:p.type==='grid'?8:9,
    count:p.group===jp?(id==='awaji'?3:5):1,colors:id==='ginger'?['#ba3428','#254477','#957030']:p.group===ce?['#216957','#c59646','#213f52']:['#b32e31','#f3dcb2','#bc8a37'],
    tension:20,density:50,relief:55,lustre:45,flip:{},tiles:{},paths:null};
}
const path=(points,closed=false)=>({points,closed});
// Two halves of one folded cord. Nested U turns on opposite borders;
// the return set fills the spaces between the first passes.
function pan({w,h,ear}){
  const X=40*w-10,Y=40*h-10;
  function side(n,m){
    const x=n*40-10,y=m*40-10,a=[];
    for(let i=0;i<n;i++){
      const u=40*i;
      a.push([u,-14],[u,y+ear],[u+30,y+ear],[u+30,-14]);
    }
    a.pop();
    a.push([x,-ear],[x+ear+12,-ear]);
    for(let j=0;j<m;j++){
      const v=40*j+10;
      a.push([x+ear+12,v],[-14,v],[-14,v+10],[x+ear+12,v+10]);
    }
    a.push([x+ear+12,y+ear-3],[x+ear+36,y+ear+21]);
    return a;
  }
  const a=side(w,h),b=side(h,w).map(([x,y])=>[y,x]);
  const points=[...a.reverse(),[-2,-ear],[-ear,-ear],[-ear,-2],...b]
    .map(([x,y])=>[(x-y)*Math.SQRT1_2,(x+y)*Math.SQRT1_2]);
  return {paths:[{...path(points),radius:14}],bounds:[X,Y]};
}
// Four ports per tile. Changing a crossing into either of the two elbows
// changes connectivity, so trace all components again after every edit.
function interlace({w,h,id,tiles}){
  const nodes=new Map(),cells=[],key=p=>p.join(',');
  function join(a,b,via){
    for(const [p,q] of [[a,b],[b,a]]){
      if(!nodes.has(key(p)))nodes.set(key(p),[]);
      nodes.get(key(p)).push({q,via});
    }
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i*24,y=j*24,k=i+','+j;
    const mode=tiles[k]??(id==='border'&&j===1&&i%3===1?1:id==='cross'&&
      ((i===Math.floor(w/2))!==(j===Math.floor(h/2)))?1+(i+j)%2:0);
    const t=[x,y-12],r=[x+12,y],b=[x,y+12],l=[x-12,y];
    cells.push({x,y,k,mode});
    if(!mode){join(t,b);join(l,r);}
    else if(mode===1){join(t,r,[x,y]);join(b,l,[x,y]);}
    else{join(t,l,[x,y]);join(b,r,[x,y]);}
  }
  const boundary=[...nodes.entries()].filter(([,a])=>a.length===1).map(([k])=>k.split(',').map(Number));
  const angle=([x,y])=>Math.atan2(y-12*(h-1),x-12*(w-1));
  boundary.sort((a,b)=>angle(a)-angle(b));
  const out=([x,y])=>[x+(x===-12?-15:x===w*24-12?15:0),y+(y===-12?-15:y===h*24-12?15:0)];
  for(let i=0;i<boundary.length;i+=2){
    const a=boundary[i],b=boundary[i+1],p=out(a),q=out(b);
    const corner=p[0]!==q[0]&&p[1]!==q[1];
    join(a,p);join(p,q,corner?(a[0]===p[0]?[q[0],p[1]]:[p[0],q[1]]):null);join(q,b);
  }
  const seen=new Set(),paths=[];
  for(const k of nodes.keys()){
    if(seen.has(k))continue;
    const points=[];let cur=k,prev;
    do{
      seen.add(cur);points.push(cur.split(',').map(Number));
      const {q,via}=nodes.get(cur).find(e=>key(e.q)!==prev);
      if(via)points.push(via);
      prev=cur;cur=key(q);
    }while(cur!==k);
    paths.push(path(points,true));
  }
  return {paths,cells};
}
// 매듭장, pp.100–108, photos 116–136. A paired winding, two side
// returns and the opposite picks. Keep the tuck loops short. In the open
// drawing each pair of face/back threads is separated by one grid pitch.
function chrysanthemum(ear){
  const reach=ear+24,outer=83;
  const p=[[126,108],[outer,outer-6]];
  // Read from one free foot back to the fold and out along the other end.
  for(const y of [60,20])p.push([outer,y],[-13,y],[-13,y-10],[outer,y-10]);
  p.push([outer,-7],[70+reach,-reach*.66],[70+reach*.65,-reach],[70,-12]);
  for(const x of [70,30]){
    const shift=x===70?6:-6;
    p.push([x,80],[x+shift,70+reach],[x-15+shift,78+reach],[x-30+shift,70+reach],[x-30,80],[x-30,-13]);
    if(x===70)p.push([30,-13]);
  }
  p.push([-2,-reach],[-reach,-reach],[-reach,-2],[-13,0]);
  for(const y of [0,40]){
    const shift=y===0?-6:6;
    p.push([80,y],[70+reach,y+shift],[78+reach,y+15+shift],[70+reach,y+30+shift],[80,y+30],[-13,y+30]);
    if(!y)p.push([-13,40]);
  }
  p.push([-reach*.7,70],[-reach,70+reach*.65],[-reach*.66,70+reach],[-7,outer]);
  for(const x of [10,50])p.push([x,outer],[x,-13],[x+10,-13],[x+10,outer]);
  p.push([outer-6,outer],[108,126]);
  return {paths:[{points:p.map(([x,y])=>[(x-y)*Math.SQRT1_2,(x+y-70)*Math.SQRT1_2]),closed:false,radius:19}],flower:true};
}
export function generate(s){
  const {type}=catalog.find(p=>p.id===s.id);
  if(s.paths)return {paths:s.paths};
  if(s.id==='sampin'){
    // E. Bolor, figs 8–13. Red at path start, blue at end. Project the
    // hidden return onto the rear plane. Its exact bends are conjectural.
    const k=.56*s.ear/22;
    const points=[[-22,4],[-144,0],[-159,-164],[-70,-157],[91,28],[67,132],[-121,128],[-124,9],[93,-94],[64,-168],[-6,-149],[-4,103],[-32,97],[-83,-103],[113,-101],[114,0],[-99,89],[104,170],[164,146],[20,-2]];
    return {paths:[{...path(points.map(([x,y])=>[x*k,y*k])),radius:24*k}],
      schedule:'UUOOUOUUUOUUUUU'};
  }
  if(type==='double'){
    // Fold to feet. The two working ends return through the centre in turn.
    const red=[[122,52],[69,110],[56,201],[90,295],[176,295],[259,226],[240,141],[168,132],[89,189],[54,277],[93,343],[228,351],[320,297],[342,168],[280,97],[196,121],[151,154],[144,330],[211,476]];
    const pink=[[122,52],[188,73],[218,164],[148,177],[16,184],[8,279],[100,321],[197,299],[215,208],[169,144],[103,118],[34,132],[39,202],[135,299],[142,480]];
    const k=.65*s.ear/22;
    const points=[...red.slice(1).reverse(),[176,4],...pink.slice(1)]
      .map(([x,y])=>[(x-176)*k,(y-225)*k]);
    return {paths:[{...path(points),radius:14*k/.65}],schedule:'OOOUUUUUOUUOUOUUOUUUUU'};
  }
  if(type==='ginger'){
    const side=[[-12,-104],[-12,34],[47,34],[47,16],[-74,16],[-105,10],[-113,-46],[-64,-60],[-29,-31],[-29,105]];
    const k=s.ear/22;
    return {paths:[side,side.map(([x,y])=>[-x,-y]).reverse()].map(ps=>({
      ...path(ps.map(([x,y])=>[x*k,y*k])),radius:14*k
    })),schedule:'OUOUUOOUOUOU'};
  }
  if(type==='flower')return chrysanthemum(s.ear);
  if(type==='pan')return pan(s);
  if(type==='grid')return interlace(s);
  if(type==='snake'){
    // Step 3, one open repeat per pair of working ends, folded start omitted.
    const a=[],b=[],k=(s.ear+24)/46;
    for(let i=0;i<s.w;i++){
      const loop=[[-26,-48],[-26,-8],[23,24],[58,24],[66,0],[58,-24],[23,-24],[-26,8],[-26,44]];
      for(const [x,y] of loop){
        a.push([x*k,y+i*94]);b.push([-x*k,y+3+i*94]);
      }
    }
    return {paths:[path(a),path(b)]};
  }
  if(type==='luck'){
    const points=[],long=96+s.ear*1.7,ear=62+s.ear*.65;
    // Two counter-rotating crowns. Double strips fold back through the
    // opposite quadrant. Keep front and return passes separate in plan.
    for(let i=0;i<4;i++){
      const rot=([x,y])=>[[x,y],[y,-x],[-x,-y],[-y,x]][i];
      points.push(...[[-15,long],[-15,72],[-15,-56],[-28,-ear-8],[-ear+8,-ear-10],[-45,-58],[-45,65],[5,65],[5,5],[55,5],[55,35],[-55,35],[-ear+15,40],[-ear+11,27],[-54,25],[65,25],[long,25]].map(rot));
    }
    return {paths:[{...path(points.map(([x,y])=>[-x,y])),radius:14}]};
  }
  if(type==='button'){
    // Single cord, step 5. Spread the crowded centre so crossings are distinct.
    const points=[[-100,340],[295,292],[553,287],[597,412],[501,499],[333,492],[276,361],[306,209],[484,202],[645,286],[605,416],[395,445],[309,222],[333,75],[529,75],[600,203],[483,415],[211,403],[140,158],[315,93],[490,185],[490,478],[490,745]];
    return {paths:[path(points.map(([x,y])=>[(x-360)*(s.ear+38)/210,(y-300)*.29]))]};
  }
  if(type==='square'){
    const a=[],b=[];
    for(let i=0;i<2*s.w;i++){
      const y=i*22,sign=i%2?-1:1;
      a.push([-s.ear,y],[-s.ear,y+9],[s.ear,y+9],[s.ear,y+22]);
      b.push([s.ear*.62,y],[s.ear*.62,y+16],[-s.ear*1.5,y+16],[-s.ear*.62,y+22]);
      if(sign<0){for(const p of [...a.slice(-4),...b.slice(-4)])p[0]*=-1;}
    }
    return {paths:[path([[-5,-10],[-5,s.w*44+10]]),path([[5,-10],[5,s.w*44+10]]),path(a),path(b)]};
  }
  const e=36+s.ear;
  return {paths:[path([[-42,72],[30,-43],[e+18,-18],[e+18,44],[16,42],[-47,-18],[0,-e-26],[47,-18],[-16,42],[-e-18,44],[-e-18,-18],[-30,-43],[42,72]])]};
}
export function smooth({points:p,closed,radius=Infinity}){
  if(p.length<3)return p.slice();
  const out=[],mid=(a,b)=>a.map((v,k)=>(v+b[k])/2);
  if(!closed)out.push(p[0]);
  for(let i=closed?0:1;i<p.length-(closed?0:1);i++){
    const b=p[i],trim=q=>{
      const k=Math.min(.5,radius/(Math.hypot(q[0]-b[0],q[1]-b[1])||1));
      return b.map((v,j)=>v+(q[j]-v)*k);
    };
    const a=trim(p[(i+p.length-1)%p.length]),c=trim(p[(i+1)%p.length]);
    const n=Math.max(5,Math.ceil(Math.hypot(a[0]-c[0],a[1]-c[1])/3));
    for(let j=0;j<=n;j++){
      const t=j/n;
      out.push(b.map((v,k)=>a[k]*(1-t)**2+2*t*(1-t)*v+t*t*c[k]));
    }
  }
  out.push(closed?out[0]:mid(p.at(-1),p.at(-2)));
  if(!closed)out.push(p.at(-1));
  return out;
}

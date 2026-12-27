import {rocailleNames} from './rocailles.js';
// One editable address per bead. The same coordinates drive the drawing,
// pattern sheet and material counts. A dot is an empty site, not white glass.
export const pieces={band:'手链',ear:'耳饰',collar:'珠领',choker:'贴颈圈',gerdan:'格尔丹',pin:'别针'};
export const grids={net4:'四珠边菱网',loom:'齐排',brick:'错半珠',cross:'四珠环',net:'管珠网',lace:'菱形珠网'};
export const finishes={glass:'玻璃',satin:'哑光陶瓷',metal:'金属',pearl:'珍珠',stone:'玉石',amber:'琥珀',wood:'木质'};
export const forms={seed:'米珠',round:'圆珠',square:'方珠',tube:'长管珠',...rocailleNames};
export const slots='0123456789abcdef';
const palette=['#faf1db','#168f98','#17333e','#cd3255','#d29a48','#619257','#8e5135','#6d9aca'];
const mod=(n,k)=>(n%k+k)%k;
const solid=(x,y)=>'0';
const flower=(x,y)=>{
  const u=mod(x,18)-9,v=y-(x%36<18?1:11),r=Math.hypot(u,v);
  if(r<3.1)return '3';
  if(r<7+1.4*Math.cos(8*Math.atan2(v,u)))return r>6?'4':'0';
  return (x+y)%4?'1':'5';
};
const diamonds=(x,y)=>Math.abs(mod(x,12)-6)+Math.abs(y-5);
const duo=['#efe3c3','#009cad','#124763','#d81d51','#cda763'];
const dark=['#fff9df','#60ad50','#182329','#ca4b2b','#edaf29'];
// One repeat runs between two red tips. A shared vertex joins adjacent diamonds.
function sylianka(x,y){
  const u=Math.abs(x%16-8),edge=10+u;
  if(y<2)return u<=1?'2':u===3?'1':'0';
  if(y<6){
    const r=Math.abs(u-3)+Math.abs(y-3);
    return r<=2?'1':u===0&&y===2?'2':'0';
  }
  if(y<=edge){
    const depth=edge-y;
    return depth<=2?'1':depth>=4&&depth<=6?'2':'0';
  }
  if(y<=18)return u===0||u===2&&y>=16?'2':'0';
  if(y>22||u%2)return '.';
  if(u===8)return y<22?'1':'.';
  if(u===2)return y===19||y===22?'2':'0';
  return u===4&&y<22?'0':'.';
}
function petals(x,y){
  const u=Math.abs(x%12-6),r=Math.abs(y-10)+u;
  if(y<5)return (u+y)%6===0?'3':y===0?'0':'2';
  if(r>6)return y<10?'2':'.';
  return r===6?'2':r===4?'0':r===2&&u===0?'3':'.';
}
function garnet(x,y){
  const u=Math.abs(x%12-6),r=u+Math.abs(y-7);
  if(y<3)return y===0?'1':u<2?'1':'2';
  if(y>=15)return x%2===0&&y<17?'1':'.';
  if(y>=13)return y===13?'1':'2';
  return r>=5?'2':r===3?'1':u===0?'3':'0';
}
// Museum Fund object 137538. Eleven diamonds mirror around the yellow centre.
// Inner edge first. The catalogue specifies the order of the frames.
// One address per junction or intermediate. Each interval x..x+1
// carries one diagonal, reversing direction at each junction row.
export function netColumn(x,y){
  const step=y%3;
  if(!step)return x;
  return x+((x+Math.floor(y/3))%2?step/3:1-step/3);
}
function museumBand(x,y){
  if(!netSite(155,x,y)||!y&&(x===0||x===154))return '.';
  if(y<3)return !y&&!(x%2)?'0':'1';
  const col=netColumn(x,y),stripe=Math.min(10,Math.floor(col/14));
  const u=Math.round(3*Math.abs(col-7-stripe*14)),v=Math.abs(y-12);
  const rank=Math.abs(stripe-5),radius=u+v;
  if(y>=20)return '7';
  if(radius<6)return '5a647a'[rank];
  if(radius<=10)return '341356'[rank];
  if(radius===12)return '2';
  if(u>=18&&v>=6&&u-v===12)return '2';
  return '9';
}
// The folded ends and per-loop bead count are inferred from the visible runs.
const loopBands='8888 0000 3333 bbbb ccc 111 dddd 3333 555 ccc 1111 ccc 555 3333 dddd 111 ccc bbbb 3333 0000 8888'.replaceAll(' ','');
export function weaveSlot(d){
  return ({ear:'earrings',band:'bracelet',collar:'necklace',choker:'necklace',gerdan:'necklace'})[d.kind];
}
function gerdan(x,y){
  const u=Math.abs(x-15);
  if(y<32&&(u<6||u>14))return '.';
  if(y>=50)return x%2||y>59-u/2?'.':y%4===0?'3':'2';
  const r=y<32?Math.abs(u-10)+Math.abs(y%10-5):u+Math.abs(y-41);
  return r%8===0?'2':r%8<=3?'3':'0';
}
const styles=[
  ['海蓝三角','band',65,7,'loom',(x,y)=>y===0||y===6?'4':Math.abs(mod(x,10)-5)<=y*.69?(x<30?'1':'2'):'0',duo],
  ['双色小花','band',61,5,'cross',(x,y)=>y===2?'0':Math.floor((x+2)/4)%2?'1':'3',duo],
  ['斜纹','band',68,6,'brick',(x,y)=>['1','3','0'][Math.floor(mod(x+y,12)/4)],duo],
  ['人字纹','band',63,7,'loom',(x,y)=>['1','0','3'][Math.floor(mod(x+Math.abs(y-3),9)/3)],duo],
  ['彩窗','band',65,7,'loom',(x,y)=>x%8<2||y===0||y===6?'0':Math.floor(x/8)%2?'1':'3',duo],
  ['向阳花','band',72,13,'loom',flower,['#fff1bf','#607743','#362a2d','#69291e','#f4cb69','#899c57']],
  ['落日流苏','ear',11,26,'loom',(x,y)=>{
    const u=Math.abs(x-5);
    if(y<u||y>25-u*1.5)return '.';
    if(y<9)return y-u<2?'4':y<6?'1':'2';
    return ['0','3','3','2','4','0','1','1','2','3','3','0'][mod(y+u,12)];
  },['#ffedc5','#219b9c','#15262e','#d85632','#e3a640'],10],
  ['蓝羽','ear',11,30,'brick',(x,y)=>{
    const u=Math.abs(x-5);
    return y<u||y>29-u*2?'.':y<8?(y-u<3?'4':'2'):y>25-u*2?'4':['2','1','0','4','1','0'][u];
  },['#f7e7cd','#8cc1c9','#254d68','#b84d34','#c1934d'],9],
  ['绣花珠领','collar',97,14,'cross',(x,y)=>{
    const u=mod(x+6,12)-6;
    if(y>8)return x%4===0?(y===13?'3':y===12?'1':'2'):'.';
    const r=Math.abs(u)+Math.abs(y-4);
    return r===2?'0':r===0?'4':r===4?'1':r===6?'3':'2';
  },dark,9],
  ['雏菊','collar',121,11,'cross',(x,y)=>{
    const d=Math.abs(mod(x,12)-6)+Math.abs(y-5);
    return d<=1?'4':d===3?'0':d===5||d===7?'1':'2';
  },dark],
  ['靛蓝菱花','collar',133,11,'cross',(x,y)=>{
    const r=diamonds(x,y);
    return y===0||y===10?(x%4?'0':'1'):r===1?'3':r===3?'1':r===7?'5':'0';
  },['#ffe6a3','#224da0','#172f53','#b3452c','#d99846','#36855b']],
  ['松石垂网','collar',49,13,'net',(x,y)=>y<=4||Math.abs(x-24)<=12-y?'2':'.',['#efe0bf','#5bc3c5','#4a2a22','#a23126','#bc8d40']],
  ['麦穗','pin',17,21,'loom',(x,y)=>{
    const u=Math.abs(x-8);
    if(y<6&&u<=Math.min(3,y,6-y))return '3';
    if(u===0||y===19&&u<6)return '4';
    if(y>=6&&u>1&&u<7&&mod(y+u,6)<2)return u>=5?'3':'4';
    return '0';
  },['#fbebc2','#688150','#403632','#61324a','#b88032']],
  ['连菱','pin',9,25,'loom',(x,y)=>[1,2,4].includes(Math.abs(x-4)+Math.abs(y%8-4))?'0':'6'],
  ['素珠带','band',56,9,'loom',solid],
  ['红黑折枝','collar',113,23,'lace',sylianka,['#fff6df','#ad1026','#181827','#bc9652'],19],
  ['墨金尖叶','collar',133,17,'lace',petals,['#fff8eb','#a25f4a','#171721','#ba9048']],
  ['石榴菱环','collar',133,17,'lace',garnet,['#ede0c7','#b10f27','#211a22','#c89e54'],15],
  ['Силянка · 1970','collar',155,22,'net4',museumBand,
    ['#101673','#e61113','#fff9ec','#ffe100','#231773','#861515','#159cdb','#16a664',
      '#fa9794','#04303a','#ff7306','#845034','#294779','#00695e'],22],
  ['格尔丹','gerdan',31,60,'loom',gerdan,dark,50],
  ['贴颈菱带','choker',85,7,'brick',(x,y)=>Math.abs(x%8-4)+Math.abs(y-3)===3?'3':'2',duo]
];
export const syliankaIndex=styles.findIndex(s=>s[5]===sylianka);
export const museumIndex=styles.findIndex(s=>s[5]===museumBand);
export const patterns=styles.map(([name,kind])=>({name,kind}));
export function makeWeave(index=0){
  const [,kind,cols,rows,grid,ink,colors=[],fringe=rows]=styles[index];
  const cells=Array.from({length:cols*rows},(_,i)=>ink(i%cols,Math.floor(i/cols))).join('');
  return {schema:'ww-bead-weave',version:1,kind,grid,cols,rows,fringe,cells,palette:[...colors,...palette.slice(colors.length)],
    ...(index===syliankaIndex?{closure:'cord'}:{}),
    ...(index===museumIndex?{
      closure:'cord',aspect:78,arc:303,drops:'loops',loopSpan:4,loopStep:2,loopCount:14,loopSize:82,pitch:90,
      loopColors:loopBands,
      diameters:[85,94,90,106,98,98,102,104,86,87,94,80,78,75],
      metallic:[9,12,13]
    }:{}),
    size:index===museumIndex?2.5:kind==='ear'?1.6:kind==='pin'?1.9:kind==='band'?2.5:2.2,form:grid==='net4'||grid==='loom'?'seed':'round',finish:'glass',metal:index===museumIndex?'#393932':'#af8955',link:1};
}
export function parseWeave(d){
  function check(value){if(!value)throw Error('珠织图纸的尺寸、珠位或颜色无效。')}
  const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
  const color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
  check(d?.schema==='ww-bead-weave'&&d.version===1);
  const {schema,version,kind,grid,cols,rows,fringe,cells,palette,size,form,finish,metal,link}=d;
  for(const [table,key] of [[pieces,kind],[grids,grid],[forms,form],[finishes,finish]])check(typeof key==='string'&&Object.hasOwn(table,key));
  check(int(cols,3,160)&&int(rows,2,60)&&int(fringe,1,rows)&&Number.isFinite(size)&&size>=1&&size<=6);
  check(Array.isArray(palette)&&int(palette.length,2,16)&&palette.every(color)&&color(metal)&&int(link,0,palette.length-1));
  check(typeof cells==='string'&&cells.length===cols*rows&&[...cells].every(c=>c==='.'||slots.slice(0,palette.length).includes(c)));
  const collar={};
  if(d.loopShape!==undefined){check(['round','free'].includes(d.loopShape));collar.loopShape=d.loopShape}
  if(d.rowShifts!==undefined){
    check(Array.isArray(d.rowShifts)&&d.rowShifts.length<=rows&&d.rowShifts.every(v=>int(v,-1,1)));
    collar.rowShifts=[...d.rowShifts];
  }
  if(d.offsetAxis!==undefined){check(['row','column'].includes(d.offsetAxis));collar.offsetAxis=d.offsetAxis}
  if(d.parity!==undefined){check(int(d.parity,0,1));collar.parity=d.parity}
  if(d.wearScale!==undefined){check(int(d.wearScale,50,180));collar.wearScale=d.wearScale}
  if(d.diamond!==undefined){check(['plain','four'].includes(d.diamond));collar.diamond=d.diamond}
  if(d.edge!==undefined){check(['plain','triangle'].includes(d.edge));collar.edge=d.edge}
  if(d.closure!==undefined){check(['cord','chain'].includes(d.closure));collar.closure=d.closure}
  if(d.arc!==undefined){check(int(d.arc,170,315));collar.arc=d.arc}
  if(d.drops!==undefined){check(['on','off','loops'].includes(d.drops));collar.drops=d.drops}
  for(const [key,min,max] of [['cordLength',5,40],['aspect',50,100],['pitch',70,130],['loopSwing',0,80],['loopStep',1,10],['loopSpan',2,10],['loopCount',5,25],['loopSize',45,125]]){
    if(d[key]!==undefined){check(int(d[key],min,max));collar[key]=d[key]}
  }
  if(d.loopColors!==undefined){
    check(typeof d.loopColors==='string'&&d.loopColors.length<=160&&[...d.loopColors].every(c=>c==='.'||slots.slice(0,palette.length).includes(c)));
    collar.loopColors=d.loopColors;
  }
  if(d.metallic!==undefined){
    check(Array.isArray(d.metallic)&&d.metallic.length<=16&&d.metallic.every(v=>int(v,0,15)));
    collar.metallic=[...d.metallic];
  }
  if(d.diameters!==undefined){
    check(Array.isArray(d.diameters)&&d.diameters.length<=16&&d.diameters.every(v=>int(v,50,145)));
    collar.diameters=[...d.diameters];
  }
  return {schema,version,kind,grid,cols,rows,fringe,cells,palette:[...palette],size,form,finish,metal,link,...collar};
}
export function resizeWeave(d,cols,rows){
  const old=d.cells;
  const cells=Array.from({length:cols*rows},(_,i)=>{
    const x=i%cols,y=Math.floor(i/cols);
    return y<d.rows&&x<d.cols?old[y*d.cols+x]:'.';
  }).join('');
  return parseWeave({...d,cols,rows,rowShifts:d.rowShifts?.slice(0,rows),fringe:d.fringe===d.rows?rows:Math.min(rows,d.fringe),cells});
}
// A four-bead side includes both shared corners. Its two intermediate
// beads occupy thirds of the edge. Keep separate, editable sites for
// the centre and two beads on each arm of the diagonal cross.
export function fourBeadDiamond(d,x,y){
  if(d.diamond!=='four'||d.grid!=='cross'||d.fringe<12)return;
  const center=7+14*Math.floor(x/14),a=x-center,b=y-7;
  if(center+4>=d.cols||Math.abs(a)+Math.abs(b)>4)return;
  if(Math.abs(a)===Math.abs(b)){
    return {part:'cross',col:center+a*.72,row:7+b*.72,scale:.78};
  }
  if(Math.abs(a)+Math.abs(b)===4){
    const third=v=>Math.sign(v)*Math.round(Math.abs(v)*3/4)*4/3;
    return {part:'frame',col:center+third(a),row:7+third(b),scale:1.07};
  }
  return {part:'field',col:center+a*1.13,row:7+b*1.13,scale:.94};
}

export function triangleEdge(d){
  return d.grid!=='net4'&&d.kind==='collar'&&d.edge==='triangle'&&d.fringe>=4;
}
function netSite(cols,x,y){
  return x>=0&&(y%3?x<cols-1:x<cols&&(!y||(x+y)%2===1));
}
export function site(d,x,y){
  if(d.grid==='net4'&&y<d.fringe)return y>=0&&netSite(d.cols,x,y);
  if(triangleEdge(d)&&y>=0&&y<3){
    const last=4*Math.floor((d.cols-3)/4)+2;
    return x>=0&&x<=last&&x%2===(y===0?1:0);
  }
  return x>=0&&y>=0&&x<d.cols&&y<d.rows&&(y>=d.fringe||!['net','cross','lace'].includes(d.grid)||!((x+y)%2));
}
export function neighbors(d,x,y){
  if(d.grid==='net4'&&y<d.fringe){
    const adjacent=[],col=netColumn(x,y);
    for(let u=x-1;u<=x+1;u++)for(const v of [y-1,y+1]){
      if(v>=d.fringe||!site(d,u,v))continue;
      if(Math.abs(netColumn(u,v)-col)<.34)adjacent.push(v*d.cols+u);
    }
    if(!y)for(const u of [x-1,x+1])if(site(d,u,0))adjacent.push(u);
    return adjacent;
  }
  if(triangleEdge(d)&&y<3){
    const side=x%4===0?1:-1;
    const steps=y===0?[[2,0],[-2,0],...(x%4===1?[[1,1],[-1,1]]:[])]:
      y===1?[[side,-1],[0,1]]:[[0,-1],[-1,1],[1,1]];
    return steps.map(([a,b])=>[x+a,y+b]).filter(([u,v])=>site(d,u,v)).map(([u,v])=>v*d.cols+u);
  }
  const free=y>=d.fringe,diagonal=['net','cross','lace'].includes(d.grid);
  const steps=free?[[0,-1],[0,1]]:diagonal?[[1,1],[1,-1],[-1,1],[-1,-1]]:[[1,0],[-1,0],[0,1],[0,-1]];
  if(fourBeadDiamond(d,x,y)?.part==='frame'){
    const a=mod(x,14)-7,b=y-7;
    // Skip the X tip and join the two intermediate beads directly.
    if(Math.abs(a*b)===3)steps.push([Math.abs(a)===1?2*a:-2*Math.sign(a),Math.abs(b)===1?2*b:-2*Math.sign(b)]);
  }
  if(!free&&diagonal&&y===d.fringe-1)steps.push([0,1]);
  if(!free&&diagonal&&y===0)steps.push([-2,0],[2,0]);
  return steps.map(([a,b])=>[x+a,y+b]).filter(([u,v])=>site(d,u,v)).map(([u,v])=>v*d.cols+u);
}
export function paintSites(d,start,tool,{ink,mirrorX=false,mirrorY=false,repeat=0}){
  const old=d.cells[start],todo=[start],seen=new Set(),out=new Set();
  if(tool==='replace')for(let i=0;i<d.cells.length;i++)if(d.cells[i]===old)todo.push(i);
  while(todo.length){
    const i=todo.pop(),x=i%d.cols,y=Math.floor(i/d.cols);
    if(seen.has(i)||!site(d,x,y))continue;
    seen.add(i);
    if(tool==='fill')for(const j of neighbors(d,x,y))if(d.cells[j]===old)todo.push(j);
    for(const u of mirrorX?[x,d.cols-1-x-(d.grid==='net4'&&y<d.fringe&&y%3?1:0)]:[x])for(const v of mirrorY?[y,d.rows-1-y]:[y]){
      for(let j=repeat?u%repeat:u;j<d.cols;j+=repeat||d.cols){
        // Diagonal rows alternate by half a step. Snap reflected copies onto that row.
        const col=site(d,j,v)?j:j===0?1:j-1;
        if(site(d,col,v))out.add(v*d.cols+col);
      }
    }
  }
  const a=[...d.cells];
  for(const i of out)a[i]=tool==='erase'?'.':ink;
  return a.join('');
}

// Trim from the bottom, or extend through empty positions without repainting
// the existing pattern. A drag can shape several tails in one stroke.
export function trimFringe(d,x,y,ink,mirror=false){
  const a=[...d.cells];
  for(const col of mirror?[x,d.cols-1-x]:[x]){
    for(let row=d.fringe;row<d.rows;row++){
      const i=row*d.cols+col;
      if(row>y)a[i]='.';
      else if(a[i]==='.')a[i]=ink;
    }
  }
  return a.join('');
}

// A material slot can be shared by many beads, including the tube links.
export function applyPalette(d,colors){
  const palette=colors.slice(0,slots.length);
  if(palette.length===1)palette.push(palette[0]);
  const remap=i=>i%palette.length;
  const mapSlots=s=>[...s].map(c=>c==='.'?c:slots[remap(slots.indexOf(c))]).join('');
  return parseWeave({...d,palette,link:remap(d.link),
    ...(d.loopColors?{loopColors:mapSlots(d.loopColors)}:{}),
    cells:mapSlots(d.cells)});
}

// Walk occupied edge anchors, returning to the next anchor at the end of
// each loop. Both the flat chart and the worn piece use these same runs.
export const netRise=.57;
export function edgeLoops(d){
  if(d.drops!=='loops')return [];
  const row=d.fringe-1,count=d.loopCount??11,span=d.loopSpan??4;
  const loops=[];
  const anchors=[];
  for(let x=0;x<d.cols;x++)if(site(d,x,row)&&d.cells[row*d.cols+x]!=='.')anchors.push(x);
  let next=0;
  for(const start of anchors){
    if(start<next)continue;
    const x=anchors.find(col=>col>=start+span);
    if(x===undefined||x-start>span+1)continue;
    next=start+(d.loopStep??span);
    const index=loops.length;
    const slot=slots.indexOf(d.loopColors?.[index]??d.cells[row*d.cols+start]);
    const scale=(d.loopSize??76)/100*(d.diameters?.[slot]??100)/100;
    if(d.grid==='net4'||d.loopShape==='round'){
      const radius=(x-start)/2;
      const beads=Array.from({length:count},(_,k)=>{
        const theta=Math.PI*(k+1)/(count+1);
        return {theta,col:start+radius*(1-Math.cos(theta)),row:row+radius*Math.sin(theta)/netRise,
          scale,slot,loop:index,lift:.35*Math.sin(2*theta)};
      });
      loops.push({start,end:x,row,beads,slot});
      continue;
    }
    const depth=Math.max(1.2,((count+1)*scale*100/(d.pitch??100)-(x-start)*.98)/1.91);
    const lean=(d.loopSwing??0)/100*Math.sin(index*1.24)*depth;
    // Sample an open U in equal lengths, so the turn doesn't bunch up.
    const points=[];
    let length=0;
    for(let i=0;i<=64;i++){
      const a=i*Math.PI/64;
      const col=start+(x-start)*(.5-Math.cos(a)*(.5+(span>(d.loopStep??span)?.03:.35)*Math.sin(a)))+lean*Math.sin(a);
      const y=depth*Math.sin(a);
      if(i)length+=Math.hypot((col-points[i-1].col)*.95,y-points[i-1].y);
      points.push({col,y,length});
    }
    const beads=[];
    let j=1;
    for(let k=1;k<=count;k++){
      const at=length*k/(count+1);
      while(points[j].length<at)j++;
      const a=points[j-1],b=points[j],t=(at-a.length)/(b.length-a.length);
      beads.push({col:a.col+(b.col-a.col)*t,row:row+a.y+(b.y-a.y)*t,scale,slot,loop:index,lift:span>(d.loopStep??span)?.43*Math.sin(2*Math.PI*k/(count+1)):0});
    }
    loops.push({start,end:x,row,beads,slot});
  }
  return loops;
}

export function canShiftRow(d,row){
  return Number.isInteger(row)&&row>=0&&row<d.fringe&&d.grid!=='net4'&&
    !(d.grid==='brick'&&d.offsetAxis==='column')&&
    !(triangleEdge(d)&&row<3)&&!(d.grid==='cross'&&d.diamond==='four'&&row<12);
}

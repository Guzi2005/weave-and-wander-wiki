// Atayal Beishi women's long garment, laid out as a proportional study.
// The sleeve width includes front and back. Neck opening, shoulder drop and
// binding widths below are estimates from the museum image, not measurements.
export const atayalInfo={
  key:'atayal',
  label:'泰雅族 · 北势群女子长衣',
  name:'北势群女子长衣',
  group:'泰雅族北势群',
  collection:'20051700036',
  maker:'2005年野桐工坊重制婚礼服',
  fabric:'红底白菱形织物',
  trim:'黑色领口包边 · 袖口挑花带',
  note:'按馆藏图相对比例估算，非实测尺寸',
  ratios:{length:100,chest:60,hem:72,sleeveLength:46,sleeveWidth:54}
};
export const atayalColors={cloth:'#a33a32',binding:'#181818'};
const L=100,HALF_TOP=30,HALF_HEM=36;
const NECK=10,DROP=3,ARC=.9;
const SLEEVE_LENGTH=46,SLEEVE_WIDTH=54;
const CUFF_WIDTH=5,BINDING_WIDTH=2.5;

export function atayalRecipe(){
  const pieces=[],seams=[];
  const gap=8,rowLimit=172;
  let cursorX=0,cursorY=0,rowHeight=0;
  const add=(name,points,place,px,py,color,pattern)=>{
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const minX=Math.min(...xs),minY=Math.min(...ys);
    const w=Math.max(...xs)-minX,h=Math.max(...ys)-minY;
    if(cursorX&&cursorX+w>rowLimit){cursorX=0;cursorY+=rowHeight+gap;rowHeight=0}
    const shifted=points.map(([x,y])=>[x-minX+cursorX,y-minY+cursorY]);
    cursorX+=w+gap;rowHeight=Math.max(rowHeight,h);
    const entry={name,points:shifted,place,x:px,y:py,color};
    if(pattern)entry.pattern=pattern;
    return pieces.push(entry)-1;
  };
  const join=(a,ae,b,be,flip=false)=>seams.push({a:[a,ae],b:[b,be],flip});
  const bodyOutline=side=>{
    const pts=[
      [0,0],                 // centre top
      [NECK,0],              // neck side
      [20,ARC],              // slightly arched shoulder
      [HALF_TOP,DROP],       // outer shoulder
      [HALF_TOP,DROP+SLEEVE_WIDTH/2], // underarm
      [HALF_HEM,L],          // flared hem side
      [0,L]                  // hem centre
    ];
    // Mirror around the widest half-panel so the outer edge faces outward.
    return side<0?pts.map(([x,y])=>[HALF_HEM-x,y]):pts;
  };
  const fLeft=add('左前幅',bodyOutline(-1),'front',-HALF_HEM/2,0,atayalColors.cloth,'diamond');
  const fRight=add('右前幅',bodyOutline(1),'front',HALF_HEM/2,0,atayalColors.cloth,'diamond');
  const bLeft=add('左后幅',bodyOutline(-1),'back',-HALF_HEM/2,0,atayalColors.cloth,'diamond');
  const bRight=add('右后幅',bodyOutline(1),'back',HALF_HEM/2,0,atayalColors.cloth,'diamond');

  const sleevePoints=[[0,0],[SLEEVE_WIDTH/2,0],[SLEEVE_WIDTH,0],[SLEEVE_WIDTH,SLEEVE_LENGTH],[0,SLEEVE_LENGTH]];
  const sleeveL=add('左袖',sleevePoints,'L',0,0,atayalColors.cloth,'diamond');
  const sleeveR=add('右袖',sleevePoints,'R',0,0,atayalColors.cloth,'diamond');

  const bindingPoints=[[0,0],[NECK,0],[NECK,BINDING_WIDTH],[0,BINDING_WIDTH]];
  const cFL=add('左前领黑包边',bindingPoints,'front',-NECK/2,0,atayalColors.binding);
  const cFR=add('右前领黑包边',bindingPoints,'front',NECK/2,0,atayalColors.binding);
  const cBL=add('左后领黑包边',bindingPoints,'back',-NECK/2,0,atayalColors.binding);
  const cBR=add('右后领黑包边',bindingPoints,'back',NECK/2,0,atayalColors.binding);

  const bandPoints=[[0,0],[SLEEVE_WIDTH,0],[SLEEVE_WIDTH,CUFF_WIDTH],[0,CUFF_WIDTH]];
  const bandL=add('左袖挑花带',bandPoints,'L',0,SLEEVE_LENGTH,atayalColors.cloth,'cross');
  const bandR=add('右袖挑花带',bandPoints,'R',0,SLEEVE_LENGTH,atayalColors.cloth,'cross');

  // Back centre seam joins the two back panels; the front centre stays open.
  join(bLeft,6,bRight,6,false);
  for(const [front,back] of [[fLeft,bLeft],[fRight,bRight]]){
    join(front,1,back,1,false);
    join(front,2,back,2,false);
    join(front,4,back,4,false);
  }
  // Each sleeve head is half the 54-wide sleeve and stitches to front/back armholes.
  for(const [front,back,sleeve,band] of [[fLeft,bLeft,sleeveL,bandL],[fRight,bRight,sleeveR,bandR]]){
    join(front,3,sleeve,0,true);
    join(back,3,sleeve,1,false);
    join(sleeve,2,sleeve,4,true);
    join(sleeve,3,band,0,true);
    join(band,1,band,3,true);
  }
  join(fLeft,0,cFL,0,true);
  join(fRight,0,cFR,0,false);
  join(bLeft,0,cBL,0,true);
  join(bRight,0,cBR,0,false);
  // Cut a pale inner facing from the same body blocks. Join to hem and centre fronts.
  for(const i of [0,1,2,3]){
    const p=pieces[i];
    add(p.name+'里布',p.points,p.place,p.x,p.y,'#ede0cf');
    join(i,5,12+i,5);
    if(i<2)join(i,6,12+i,6);
  }
  for(const i of [0,1])for(const e of [1,2,4])join(12+i,e,14+i,e);
  join(14,6,15,6);
  return {
    name:atayalInfo.name,
    source:{
      collection:atayalInfo.collection,
      maker:atayalInfo.maker,
      group:atayalInfo.group,
      fabric:atayalInfo.fabric,
      trim:atayalInfo.trim,
      note:atayalInfo.note
    },
    pieces,
    seams
  };
}

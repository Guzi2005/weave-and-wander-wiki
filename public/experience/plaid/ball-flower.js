import {nantong} from './nantong.js';
export const gradeLabels={A:'据实测复原',B:'据样卡复原',C:'据资料试织',D:'据图试配'};
import {validateProject} from './weave.js';

// 邓璐瑶等，《产业用纺织品》2024(5)，图 4、5 及表 2。由上至下读取图版。
// The straight lift plans are a reconstruction, not a recorded loom setup.

const blue='#324989',white='#f7f5ee',red='#b72f42';
const runs=s=>s.match(/B+|W+/g).map(run=>({width:run.length,color:run[0]==='B'?blue:white}));
const repeats=(counts,a,b)=>counts.flatMap((n,i)=>Array(n).fill(i%2?b:a).flat());
const band=(color,width)=>({color,width});
const common={version:1,linked:false,mirror:false,weave:'twill',texture:.24,scale:1,palette:0};
// Photo-based trial counts, not measurements. Repeat enough units to compare the field.
const yarns={B:'#334271',W:'#eeeae1',R:'#a54056',C:'#779bbb',N:'#283055',
  G:'#329684',K:'#322c43',P:'#e8dfc8',L:'#83bed4',D:'#1d203d',V:'#50557b',S:'#b6c4d4',A:'#ac1e31',M:'#416bb1',
  H:'#4686b5',U:'#1545a4',F:'#77353e'};
const bands=seq=>seq.split(' ').map(s=>band(yarns[s[0]],Number(s.slice(1))));
// frame: original width/height, origin, x/y shear, projected repeat field width/height (px).
const plainDraft=()=>({shafts:2,threading:[0,1],tieup:[1,2],treadling:[1,2],ends:20,picks:20,unit:'cm'});
const jiaxing=[
  ['ant','蚂蚁布','2a','W1 D9','D10',9,[868,806,244,250,0,0,184,184]],
  ['interstripe','蓝白红相间条纹布','2c','R1 N2 W2 M2 N1 L4 R2 M5 W3 R1 M1 L4 W2','M30',2,[868,810,96,175,-0.012,0,182,182]],
  ['fineblue','蓝白窄条纹土布','3a','W1 V1 W1 V3 W1 V1 W1 D7','V16',6,[942,852,144,277,0.025,0,231,231]],
  ['broadgreen','蓝绿宽条纹土布','3d','W1 G3 W1 B43','C48',2,[804,845,99,64,-0.008,0,434,434]],
  ['contrast','对比色窄竖条纹土布','3e','W1 M4 A2 M4 W1 K8 G1 K1 G1 K1 G1 K1 G1 K7','K34',2,[796,790,397,42,0.006,0,246,246]],
  ['dice','骰儿格','4a','W1 N3 W1 B5 L1 B5','W1 N2 W1 B5 L2 B5',4,[615,536,343,304,-0.021,0.04,186,178]],
  ['smallblue','小格纹','4c','S2 B8','S2 B6',9,[615,541,310,332,-0.024,0.05,188,167],10],
  ['whiteblue','白蓝小格纹土布','5b','B3 S4 B1 S1 B1 S1 B1 S4','B2 S4',4,[868,786,269,487,0.06,-0.063,211,201],11],
  ['nested','蓝白红大格纹土布','8a','W4 A4 K2 A4 K2 A4 K2 A4 K2 A4 K2 D36 K2 A4 K2 A4 K2 A4 K2 A4 K2 A4','W4 A4 K2 A4 K2 A4 K2 A4 K2 A4 K2 V4 K28 V4 K2 A4 K2 A4 K2 A4 K2 A4 K2 A4',1,[813,866,50,350,-0.024,-0.15,354,416]],
  ['op','蓝白大格纹土布','8b','A2 W6 M10 N2 M2 N2 M2 N2 M2 K14','W6 A2 K14 M2 N2 M2 N2 M2 N2 M10',1,[813,866,510,231,0.003,-0.17,179,174]],
  ['reed','芦扉花纹','9c','N4 P6 N1 P1 N1 P1 N1 P1 G2 P1 N1 P1 N1 P1 N1 P6','N4 P6 N1 P1 N1 P1 N1 P1 G2 P1 N1 P1 N1 P1 N1 P6',2,[813,866,536,159,0.025,-0.19,244,237]],
  ['willow','柳条纹布','2b','B30 W2','C32',10],
  ['bamboo','竹条纹布','2d','B14 R2 B14 C2 B2 W2 B2 C2','B40',5],
  ['silver','银线格','4b','B10 W2','B10 W2',30],
  ['rice','米通纹','4d','N10 C2 W2 C2','N10 C2 W2 C2',13],
  ['tricolor','蓝白红大格','7b','B12 C4 B6 R2 W2 C4 B2 C6','B12 C4 B6 R2 W2 C4 B2 C6',5],
  ['redcheck','红白大格','7c','R40 W64','R56 W48',1]
].map(([key,title,figure,x,y,tiles,frame,rows=tiles])=>({
  key,title:'嘉兴土布 · '+title,figure,tiles,frame,rows,warp:bands(x),weft:bands(y),
  region:'330400',draft:plainDraft()
}));
// 木棉花开工作坊二页综样本。D-79 据卡面暂读，其余按屏幕图色带比例试排。
// 图中小格按方格试织，原图的拍摄缩短量仅用于悬停对照。
const chongming=[
  ['D-79','小格子','D6 W6',6,3,[900,600,18,490,.36,-.32,62,18.6]],
  ['A1','格子布','D3 H1 N1 S1 D1 U4 K1 F2 K1 F2 K1 F2 K1 U4 D1 S1 N1 H1 D1',3,3,[900,600,48,106,.035,.003,150,155]],
  ['A2','一二三口子布','N2 M3 L3 W3 M1 L8 M1 W3 L3 M3 N2',3,3,[900,600,261,110,.014,.005,150,154]],
  ['A3','格子布','U1 S1 U2 A1 N2 A1 U1 S1 U6 K1 A1 N1 A1 U1 S1 U2',4,4,[900,600,484,113,-.006,.005,157,159]],
  ['A4','小桂花格子布','N1 C1 W2 U1 W2 C1',9,9,[900,600,710,119,-.03,.004,144,143]],
  // A-84 样卡逐行抄录。白、士林、芷青的显示色按照片近似。
  ['A-84','桂花芦扉花','W4 M2 W1 N1 W1 N1 W1 N1 W1 N1 W1 '+
    'N1 W1 M4 W1 M4 W1 M4 W1 N1 W1 N1 '+
    'W1 N1 W1 N1 W1 N1 W1 M2',2,1,[1080,720,402,213,-.018,.022,200,96]]
].map(([figure,name,seq,tiles,rows,frame])=>({
  key:figure.toLowerCase(),title:'崇明土布 · '+figure+' '+name,figure,tiles,rows,frame,region:'310151',
  // Start the comparison half a repeat down to avoid the plastic sleeve's reflection.
  previewPick:figure==='A-84'?22:0,
  photo:figure==='A-84'?'chongming-a84.jpg':figure==='D-79'?'chongming.jpg':'chongming-screen.jpg',
  warp:bands(seq),weft:bands(seq),draft:plainDraft()
}));
// 来图左幅。半格从格界起排，先疏密相间的蓝线，再到花心。
// 彩线在小花和格边露出，其余藏在背面。只推演正面，不作实物穿综记录。
function bluePlum(){
  const ivory='#f8ebc9',navy='#172848';
  const half=[3,4,1,3,1,3,3,2,3,1,1,1,12].map((width,i)=>band(i%2?navy:ivory,width));
  const stripes=['#a2162c','#0b5956'].flatMap(accent=>[...half,band(accent,4),...half.slice().reverse()]);
  const threading=Array.from({length:80},(_,i)=>{
    const edge=Math.min(i,79-i);
    // 相邻两综交替织底，按格边、花瓣与彩线分组控制显色。
    const kind=edge<2?4:edge>=38?6:edge>=30&&edge<37?2:0;
    return kind+i%2;
  });
  const tieup=Array.from({length:8},(_,i)=>1<<i);
  const shows=shaft=>shaft>=2&&shaft<6;
  const treadling=threading.map(y=>tieup.reduce((mask,bit,x)=>{
    const warp=x>=6&&y<6?shows(y):y>=6&&x<6?!shows(x):x%2===y%2;
    return warp?mask|bit:mask;
  },0));
  return {key:'blue-plum',title:'崇明土布 · 蓝格底梅花老土布',region:'310151',grade:'D',
    figure:'蓝格底梅花老土布',credit:'小红书号 264505400',photo:'blue-plum-ref.png',
    frame:[1080,1440,141,228,-.012,.04,309,284],tiles:1,rows:1,
    warp:stripes,weft:stripes,draft:{...plainDraft(),shafts:8,threading,tieup,treadling}};
}
export const ballFlowers=[
  {key:'pointed',title:'皮球花 · 纬山形斜纹',figure:4,
    warp:runs('BWWBBBBWWBBWWBBBBWWBBWWWWBBWWBBBBWWBBWWBBWWB'+
      'BWWBBBBWWBBWWBBWWBBWWBBWWBBWWBBWWBBWWBBBBWWB'+
      'BWWBBWWBBWWBBWWWWBBWWBBBBWWBBWWWWBBWWBBBBWWB'),
    weft:[band(red,140)],
    draft:{shafts:4,threading:[0,1,2,3],tieup:[1,2,4,8],
      treadling:repeats([3,3,3,3,10,3,3,3,4],[9,12,9,3],[6,12,6,3]),ends:22.5,picks:23.5,unit:'cm'}},
  {key:'broken',title:'皮球花 · 破斜纹',figure:5,
    warp:[band(blue,164),band(blue,164)],weft:[band(white,180),band(white,180)],
    draft:{shafts:8,threading:repeats([5,5,5,8,10,16,10,8,5,5,5],[0,1,2,3],[4,5,6,7]),
      tieup:[1,2,4,8,16,32,64,128],
      treadling:repeats([4,5,6,8,12,20,12,8,6,5,4],
        [0x4d,0x2b,0x17,0x8e],[0x74,0xb2,0xd1,0xe8]),ends:45.5,picks:43,unit:'cm'}},
  ...jiaxing,...chongming,bluePlum(),...nantong
].map(r=>({...r,grade:r.grade||(r.figure==='A-84'?'B':r.figure==='D-79'||!r.tiles?'C':'D'),id:'WW-PAT-CN-JIANGNAN-'+(r.region==='320600'?'NANTONG-':r.region==='310151'?'CHONGMING-':r.tiles?'JIAXING-':'BALL-')+r.key.toUpperCase(),preset:'ball-'+r.key,cover:'/assets/patterns/jiangnan/'+r.key+'.webp'}));

export function fromBallFlower(key){
  const row=ballFlowers.find(r=>r.preset===key);
  if(!row)throw Error('未知皮球花织样');
  return validateProject({...common,weave:row.tiles?'plain':'twill',name:row.title,warp:row.warp,weft:row.weft,draft:row.draft,origin:'folio:'+key});
}

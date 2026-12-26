// Plaids, scanned folio pp. 2–13. Codes here identify yarn colours across
// samples; Hickman's original initials vary from sample to sample.
import {validateProject} from './weave.js';

export const plaidsBook='WW-BIB-HICKMAN-PLAIDS';
export const plaidsAlbum='WW-PAT-HICKMAN-PLAIDS';
export const plaidsPDF='https://www2.cs.arizona.edu/patterns/weaving/monographs/hew_plad.pdf';
export const yarns={
 K:['黑','#191a1c'], W:['白','#f5f2e9'], B:['蓝','#285383'], G:['绿','#305637'], P:['紫','#633963'],
 Y:['金','#cd942f'], T:['浅棕','#b99568'], U:['铁锈红','#9a442e'], H:['棕','#623e2a'], O:['橙','#e68730'],
 F:['玫红','#b33162'], R:['红','#ba3039'], J:['玉绿','#207573'], A:['古金','#ab8032'], M:['栗红','#672637'],
 V:['酒红','#81273f'], L:['柠檬黄','#f2dc62'], S:['玫瑰红','#ce6274'], Z:['金菊黄','#e4ae30'], E:['祖母绿','#16805b'],
 I:['火焰红','#e7442c'], Q:['黄绿','#b5ca51'], D:['藏蓝','#222543'], C:['天蓝','#87bbdd'], N:['本白','#e6d8b6'],
 X:['南瓜橙','#cc6726'], CO:['珊瑚','#dc765d'], YE:['黄','#e7c741'], LG:['浅绿','#97be91'], DG:['深绿','#18442f'],
 OL:['浅橄榄','#a9a057'], CR:['奶油白','#f5e9c5'], GR:['灰','#909393'], AN:['古金黄','#bd995b'], BR:['青铜','#967044'],
 OV:['橄榄绿','#666a36'], LO:['浅牛津灰','#8b8c8a'], DO:['深牛津灰','#38393b'], MW:['白圈圈马海毛','#f0eadc'],
 DR:['深玫瑰','#993e59'], DP:['灰粉','#ce9ca6'], DB:['深粉蓝','#546e89'], AQ:['浅水绿','#9ed6ce'], DI:['Diadem','#aa8dbf'], VI:['紫罗兰','#77538b']
};
// Approximate shades for the particular yarns, shared by the plate and loom.
const shades={
  2:{T:['浅棕','#be9d76'],Y:['金','#ae832f'],G:['绿','#536239'],K:['黑','#29221d']},
  4:{G:['绿','#123423'],R:['布坎南红','#ad2722'],J:['玉绿','#18838a'],Y:['金','#dbb348']},
  6:{B:['布坎南蓝','#285383']},
  7:{B:['Skipper 蓝','#285383']},
  12:{N:['本白','#ded1af'],DG:['深绿','#405133'],LG:['浅绿','#acc187'],X:['南瓜橙','#e18a31']},
  13:{DG:['深瓶绿','#18442f']},
  15:{T:['驼灰棕','#b99568']},
  17:{H:['辣椒棕','#623e2a']},
  19:{H:['烟草棕','#764d31'],GR:['烟灰','#a79c89'],BR:['青铜','#715425']},
  21:{LO:['浅牛津灰','#646156'],DO:['深牛津灰','#59554c'],YE:['黄','#dfc560']},
  24:{H:['辣椒棕','#623e2a']}
};
export const plaidYarn=(row,key)=>shades[row.number]?.[key]??yarns[key];
const rep=(sequence,n)=>Array(n).fill(sequence).join(' ');
const alt=rep('K1 W1',6);
const shared='K12 I2 W12 '+alt+' K12 Q2 W12 '+alt;
const navy='C7 '+rep('D6 A1',4)+' D6 A7 '+rep('D6 C1',4)+' D6';
const pearl='Lily Mills 20 号珍珠棉',worsted='Hodgson 双股精纺毛线',rayon='Butterworth 双股竹节人造丝';
const rows=[
 [1,'Bluecroft',24,'twill','Edgewater Croftwool 双股毛线',
 'K2 G6 B4 P1 B1 P1 B1 P2 Y2 T1 Y1 T1 Y1 T2','K2 G10 B6 P1 B1 P1 B1 P3 Y3 T1 Y1 T1 Y1 T3'],
 [2,'Tancroft',24,'plain','Edgewater Croftwool 双股毛线',
 'T8 Y6 G4 U4 K4','T8 Y4 G1 Y1 G1 Y1 U2 K1 U1 K1 U1 K2','经向按文字所列各色用量顺排，穿综图被遮，组内次序未能核实。'],
 [3,'Sweet Afton',45,'plain','Lily Mills Fine Weave 50/3 棉线',
 'H24 W18 K2 W2 K2 U30 H12 O24 K2 W2 W18','O4 W24 K8 W24 F20 K2','原页合计印作 138 根，逐项相加为 136 根。保留末尾两组白线，不补数。'],
 [4,'Saxon Green',24,'plain',worsted,
 'K3 G6 R2 G6 K3 J6 Y2 J6 K3 G6 R2 G6 K3 W4 K3 W8 K1 W2 K1 W8 K3 W4',null,'按文字处方加宽白色区域，与贴样有别。'],
 [5,'Annie Laurie',36,'plain',pearl,'K12 A2 K3 J2 K3 A2 K12 W12 M2 W4 M2 W12'],
 [6,'Highland Moor',24,'twill',worsted,'V18 J4 B4 J4 S6 L4 S6 J4 B4 J4','V26 J6 B6 J6 S8 L4 S8 J6 B6 J6','首组酒红可用 26 或 28 梭，取 26。'],
 [7,'Bonnie Scot',36,'twill','Robin & Russ 20/2 丝光埃及棉、Lily 20 号珍珠棉',
 'R28 K2 Z4 R6 E4 K12 Z2 B8 Z2 K4 E8','R32 K2 Z4 R6 E4 K16 Z2 B10 Z2 K4 E10'],
 [8,'Heath Cliff',30,'plain','Oregon Worsted Willamette 20/2',shared,'K18 I2 K18 Q2','与第 9 款共用经线，黑白交替处每色各 6 根。'],
 [9,'Mardi Gras',30,'plain','Oregon Worsted Willamette 20/2',shared,'W10 I2 K12 W10 Q2 K12','与第 8 款同经异纬。'],
 [10,'Bonnie Doon',36,'plain',pearl,'K9 G1 K2 G1 K2 G1 K1 G2 A1 R1 W1 G1 A1 R1 W1 A1 W1 R1 W1 R1 W1 R1 W1 R1 W3 R1 W5',navy,
 '原书允许用 4 或 5 组藏蓝，两段均依贴样取 5 组。末组省去单梭强调色，循环交界的天蓝只计一次。'],
 [11,'Sunburst',16,'plain','Lily 3343 人造丝与黄麻混纺','X1 CO1 H1 Y2 YE2 N6 YE2 Y2 H1 CO1 X1','H1 CO1 X2 CO1 H1 Y2 YE2 N6 YE2 Y2','采用另列的纬序，也可照经序投纬。'],
 [12,'Harlequin',16,'plain','Lily 3343 人造丝与黄麻混纺','N16 R4 H2 X8 YE2 H10 YE2 H2 YE2 H4','LG10 CO8 YE2 DG14 X6','纬线珊瑚色可换红，深绿可换棕。'],
 [13,'Clyde Heath',36,'plain',pearl,
 'K4 O2 Q6 OL1 Q2 OL2 Q1 OL3 Q1 OL4 Q1 OL5 Q1 OL2 DG1 OL1 Q1 OL2 DG1 OL1 Q1 DG1 OL3 DG1 OL3 DG2 OL1 DG3 OL1 DG10 LG2 W6 Q2 W3 Q2 W2 Q2 W1 Q2 W1 Q4 W1 Q6 W2','W24 O6 W24 LG6'],
 [14,'Robin Adair',36,'twill','Robison 20/2 丝光埃及棉','B28 Z2 V2 J2 B6 J2 K4 J2 R6 J2 Z4 J2 V6 J2 R2 Z2 K4 J10','B32 J8 K4 R2 Z4 K6 R10 Z2 V12 Z2 J6','酒红可改用栗红。'],
 [15,'Auld Lang Syne',24,'plain',worsted,'H16 Y2 '+rep('T1 CR1',7)+' U2 '+rep('Y1 H1',6)+' CR2 '+rep('H1 U1',5)+' H2 '+rep('CR1 T1',6)],
 [16,'Canadian Sunset',36,'plain','Weavecraft 2/32 精纺毛线',
 'YE10 R1 YE3 R1 YE2 R1 YE1 R2 YE1 R3 YE1 R6 YE2 DG4 R8 M1 R3 M1 R2 M1 R1 M2 R1 M3 R1 M2 DG1 M1 DG1 M1 DG1 M1 DG2 M1 DG3 M1 DG4 M1 DG14',
 'YE12 M1 YE3 M1 YE1 M3 YE1 M4 YE1 M50'],
 [17,'Glen Moor',36,'plain','20/2 丝光棉线','W16 GR4 H2 Z4 H2 Z6 H2 Z8 O6 H4 K2','W4 GR16 H2 Z4 O8 H6','错位配纬，参见 PDF 第 14 页。'],
 [18,'Aberdeen',36,'plain','Weavecraft 2/32 精纺毛线',rep('K1 U1',15)+' K14 U2 K14 W14 U2 W14','U28 W13 U2 W13 K13 U2 K13','可省略开头 28 梭铁锈红。'],
 [19,'Ancient Gold',20,'plain',rayon,'O4 H6 AN1 H4 AN1 H2 AN2 H1 AN3 H1 AN4 O4 AN4 H1 AN3 H1 AN2 H2 AN1 H4 AN1 H6','O4 GR4 BR1 GR3 BR1 GR2 BR2 GR1 BR4 GR1 BR6'],
 [20,'Loch Lomond',20,'plain',rayon,'B6 GR2 B6 K1 R3 K1 OV4 K1 R3 K1 GR2 P1 GR1 P1 GR2 K1 R3 K1 OV4 K1 R3 K1',null,'顺穿四综，按平纹投纬。色序为奇数，两个循环后交织相位复位。'],
 [21,'High Fashion',30,'oxford','Hodgson 2/17 精纺毛线、黄色圈圈纱',
 rep('LO1 DO1',12)+' YE2 '+rep('DO2 LO2',6)+' YE2','YE2 '+rep('LO1 DO1',8)+' YE2 '+rep('DO2 LO2',4)+' YE2 '+rep('DO1 LO1',8),
 '首段写交替 6 次又标 24 根，按标注总数排 12 对。假定顺穿四综，黄色提综 34、12，其余按原页三段踏序。'],
 [22,'Bunny Mohair',36,'plain','Jeanette MacMillan 设计，圈圈马海毛、20/2 白毛线',
 rep('B1 W2',8)+' '+rep('P1 W2',2)+' '+rep('B1 W2',2)+' '+rep('MW1 W2',8)+' '+rep('LG1 W2',2)+' '+rep('MW1 W2',2),null,
 '原页只列踏板 1 至 6 循环，穿综与绑综图被贴样遮住。仅复原色序，工坊以平纹示意，不可据此还原六踏板织法。'],
 [23,'Dundee',16,'dundee','Hodgson 四股运动毛线','M3 DR2 DP2 DR2 M3 K3 DB4 AQ6 DB4 K3',null,
 '15 齿筘，每齿一综眼。首尾两对栗红各共穿一眼，32 根穿 30 眼。纬向对应两对同梭口连投。'],
 [24,'Thistle',36,'plain','Robison 20/2 棉线、Lily 20 号珍珠棉','DI8 H14 S18 J8 H2 VI16 H2','DI16 H8 S14 J18 H2 VI8 H2','按第 14 页表中 b 栏投纬，棕色强调线保持原位。']
];
export const plaids=rows.map(([number,name,epi,weave,material,warp,weft,note])=>{
  const key=String(number).padStart(2,'0'),page=1+Math.ceil(number/2);
  return {number,key,id:plaidsAlbum+'-'+key,preset:'hickman-'+key,name,epi,weave,material,warp,weft:weft||warp,note,
    page,url:plaidsPDF+'#page='+page,cover:'/assets/patterns/hickman/'+key+'.webp'};
});
export function fromPlaid(id){
  const row=plaids.find(p=>p.preset===id);
  if(!row)throw Error('织样编号无效');
  const bands=s=>s.split(' ').map(code=>{
    const [,key,width]=/^([A-Z]+)(\d+)$/.exec(code);
    return {color:plaidYarn(row,key)[1],width:Number(width)};
  });
  return validateProject({version:1,name:row.name+(row.number===22?'（平纹示意）':''),origin:'folio:'+id,warp:bands(row.warp),weft:bands(row.weft),
    linked:row.warp===row.weft,mirror:false,weave:row.weave,texture:.3,scale:1,palette:0});
}

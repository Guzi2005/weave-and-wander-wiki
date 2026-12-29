// Four corners of each printed card in scan coordinates, clockwise from top left.
// The rows are slightly skewed independently. Keep a small inset inside the dark surround.
const cards=[
  [12,16,284,14,286,429,14,431],
  [310,17,582,16,582,431,311,432],
  [611,13,883,12,884,427,613,428],
  [910,12,1181,10,1184,425,913,427],
  [12,454,284,455,283,870,11,870],
  [314,454,586,455,585,871,313,870],
  [615,456,887,455,887,871,616,872],
  [908,456,1181,453,1186,869,914,872],
  [18,11,291,14,284,430,13,427],
  [317,12,589,10,591,427,319,428],
  [619,11,891,12,890,428,618,428],
  [918,9,1190,8,1191,425,919,426],
  [17,450,290,451,288,869,15,867],
  [318,450,590,453,586,871,314,868],
  [618,452,890,454,888,873,615,871],
  [918,454,1190,455,1189,873,917,873]
];

// Return the same local path for the SVG view and the editor's transparent canvas.
function card(corners){
  const [a,b,c,d,e,f,g,h]=corners;
  const x=Math.min(a,g),y=Math.min(b,d);
  const rect=[x,y,Math.max(c,e)-x,Math.max(f,h)-y];
  const point=(u,v)=>(u-x)+' '+(v-y);
  const path=[
    'M',point(a+21,b),'L',point(c-21,d),
    'C',point(c-11,d),point(c,d+12),point(c,d+23),
    'L',point(e,f-23),'C',point(e,f-12),point(e-12,f),point(e-22,f),
    'L',point(g+22,h),'C',point(g+11,h),point(g,h-12),point(g,h-23),
    'L',point(a,b+23),'C',point(a,b+12),point(a+11,b),point(a+21,b),'Z'
  ].join(' ');
  return {rect,path};
}

// Front board, folded top tabs and chipped bottom corners of the original tuck box.
const box={
  width:852,height:1216,rect:[59,54,728,1097],
  path:'M5 48 L10 41 66 36 68 31 10 26 3 22 76 25 81 29 81 36 643 36 642 21 645 8 707 1 716 18 653 25 660 31 714 39 721 45 725 62 727 236 725 417 726 1073 723 1084 714 1092 705 1096 13 1096 3 1086 1 1076 4 49 Z'
};

export function estonianOutline(id){
  if(id==='box')return box;
  const [sheet,slot]=id.split('-').map(Number);
  return card(cards[(sheet-1)*8+slot-1]);
}

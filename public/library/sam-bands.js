// ŠAM E–O 23/1-5. Centre of the red row in source pixels, traced across
// the front. Short occlusions under the two hanging ends are interpolated.
export const traces=[
  [[116,956],[139,967],[167,974],[195,983],[237,986],[265,986],[300,990],[349,995],[391,991],[445,992],[475,993],[489,993],[531,987],[573,980],[601,974],[629,963],[657,953],[680,939]],
  [[95,1156],[131,1167],[159,1176],[187,1189],[215,1197],[257,1203],[296,1208],[355,1209],[389,1206],[467,1207],[495,1207],[523,1204],[551,1199],[593,1191],[607,1189],[663,1169],[677,1161],[691,1147],[708,1138]],
  [[78,1342],[95,1349],[109,1364],[137,1372],[179,1378],[207,1389],[249,1403],[277,1408],[328,1415],[388,1413],[473,1413],[487,1412],[543,1404],[571,1402],[613,1395],[641,1387],[683,1362],[711,1351],[730,1344]],
  [[50,1515],[101,1541],[129,1564],[157,1574],[213,1580],[241,1586],[269,1596],[307,1604],[353,1612],[381,1613],[465,1608],[535,1603],[605,1597],[633,1591],[647,1586],[675,1567],[717,1551],[744,1539]],
  [[34,1712],[60,1719],[88,1727],[118,1733],[132,1740],[152,1756],[179,1770],[200,1777],[256,1781],[283,1789],[320,1794],[365,1800],[392,1796],[485,1796],[515,1794],[546,1796],[580,1796],[605,1796],[627,1791],[650,1778],[680,1761],[714,1749],[746,1731]]
];
// Top outer, top inner, centre, bottom inner, bottom outer.
// Keep the fitted layer pitch distinct from the period of the entire motif.
export const strips=[
  {x:478,count:4,pitch:[34.1,32.3,32.4,31.8,31.4],offset:[-39,-21,0,22,39]},
  {x:478,count:4,pitch:[31.9,32.1,32.1,32.2,33.3],offset:[-39,-21,0,21,39]},
  {x:478,count:4,pitch:[33.6,33.8,33.9,33.8,33.8],offset:[-37,-20,0,21,37]},
  {x:478,count:4,pitch:[34.2,34.2,34.1,34.1,33.9],offset:[-36,-19,0,19,36]},
  {x:178,count:3,pitch:[32,32,32,32,32],offset:[-36,-19,0,19,36]}
];
export const axis=(row,x)=>{
  const a=traces[row];
  let i=1;
  while(i<a.length-1&&a[i][0]<x)i++;
  const [x0,y0]=a[i-1],[x1,y1]=a[i];
  return y0+(y1-y0)*Math.min(1,Math.max(0,(x-x0)/(x1-x0)));
};
export function layerAt(i,y){
  const m=strips[i].offset;
  return y<m[0]+8?0:y<-12?1:y<=12?2:y<m[4]-8?3:4;
}

// Face, fold, return and underlay. Positive local X points right on the front.
// Fractions of the pleat pitch, depth in model units, occlusion multiplier.
export const knife=[
  [0,-10,.035],[.12,-5,.045],[.24,-1,.63],[.45,1,1],[.81,2,.99],
  [.94,2,.94],[1,1.4,.65],[1,0,.33],[.91,-4,.15],
  [.32,-12,.15],[.21,-15,.12],[.23,-18,.1],[.37,-19,.09],[.94,-15,.08],[1,-10,.035]
];
export const lap=(k,width,v)=>(k===6||k===7||k===8?1:k===5?.67:k===4?.36:0)*Math.min(3.1,width*.16)*(1-.48*v);

// Relative colour positions in one complete row, read left to right.
// The inverse row exchanges the long and dotted runs. This is an image
// chart, not a claim about the number of physical warps or loom shafts.
export const face='11101110001010101000';
export const inverse=Array.from(face,k=>k==='1'?'0':'1').join('');
export const picks=[[face,inverse],[inverse],[face,inverse,inverse,face],[inverse],[inverse,face]];
export const halfWidths=[4.35,2.85,9.2,2.85,4.35];
export function pickAt(i,l,d){
  const hw=halfWidths[l],dy=d-strips[i].offset[l];
  if(Math.abs(dy)>=hw)return -1;
  return Math.floor((dy+hw)*picks[l].length/(2*hw));
}

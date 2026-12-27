export const frames=[
  ['square','正方形',1],['wide','横长方形',1.6],['tall','竖长方形',.625],
  ['circle','圆形',1],['oval','椭圆形',1.5],['diamond','菱形',1],
  ['triangle','三角形',2/Math.sqrt(3)],['trapezoid','梯形',1.4],
  ['slant','平行四边形',1.5],['pentagon','五边形',1.05146],
  ['hexagon','六边形',2/Math.sqrt(3)],['octagon','八边形',1]
];
const polygons={
  diamond:[[.5,0],[1,.5],[.5,1],[0,.5]],
  triangle:[[.5,0],[1,1],[0,1]],
  trapezoid:[[.23,0],[.77,0],[1,1],[0,1]],
  slant:[[.25,0],[1,0],[.75,1],[0,1]],
  pentagon:[[.5,0],[1,.381966],[.809017,1],[.190983,1],[0,.381966]],
  hexagon:[[.25,0],[.75,0],[1,.5],[.75,1],[.25,1],[0,.5]],
  octagon:[[.292893,0],[.707107,0],[1,.292893],[1,.707107],[.707107,1],[.292893,1],[0,.707107],[0,.292893]]
};
export const validFrame=k=>typeof k==='string'&&(k==='oval'||Object.hasOwn(polygons,k));
export function framePath(k,w,h,x=0,y=0){
  const p=(a,b)=>+(x+a*w).toFixed(4)+' '+(+(y+b*h).toFixed(4));
  if(k==='oval'){
    const l=.223857625,r=1-l;
    return 'M'+p(.5,0)+'C'+[p(r,0),p(1,l),p(1,.5),p(1,r),p(r,1),p(.5,1),
      p(l,1),p(0,r),p(0,.5),p(0,l),p(l,0),p(.5,0)].join(' ')+'Z';
  }
  return 'M'+(polygons[k]??[[0,0],[1,0],[1,1],[0,1]]).map(v=>p(...v)).join('L')+'Z';
}
export function frameName({frame,w,h}){
  if(frame==='oval')return w===h?'circle':'oval';
  return frame??(w===h?'square':w>h?'wide':'tall');
}
export function frameButtons(){
  return frames.map(([key,label,ratio])=>{
    const w=Math.min(22,20*ratio),h=w/ratio;
    return '<button type="button" data-frame="'+key+'" aria-label="'+label+'" title="'+label+'"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="'+framePath(key==='circle'?'oval':key,w,h,13-w/2,13-h/2)+'"/></svg></button>';
  }).join('');
}

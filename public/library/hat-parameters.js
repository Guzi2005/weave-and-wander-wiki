import {softHatProfile,softCrownFactor} from './soft-hat-shape.js';
import * as T from '../vendor/three/build/three.module.js';
export const hatDimensions={shape:'beret',lowerWidth:1,lowerRise:1,shoulderWidth:1,shoulderRise:1,topWidth:1,topRise:1,sides:0,pleatCount:16,pleatDepth:.012,brimWidth:.056,radius:.302,oval:1.06,height:.225,flare:1.19,bandHeight:.05,tilt:-8,cornerExponent:12,boardSize:.85,boardThickness:.018,cordLength:.65,tasselLength:.13,strandCount:24,strandRadius:.0025,tasselSpread:.022,cordRadius:.005,anchorAngle:25,gravity:9.81,damping:3};
export const hatParameterSpecs=[
 ['lowerWidth','下腹宽度',.6,1.5,.01],['lowerRise','下腹高度',.7,1.2,.01],['shoulderWidth','肩部宽度',.6,1.5,.01],['shoulderRise','肩部高度',.7,1.2,.01],['topWidth','顶面宽度',.6,1.5,.01],['topRise','顶面高度',.7,1.2,.01],
 ['sides','帽冠角数',0,8,1],['pleatCount','褶皱数量',6,32,1],['pleatDepth','褶皱深度',0,.035,.001],['brimWidth','圆檐宽度',0,.12,.002],['radius','帽口半径',.24,.38,.002],['oval','帽口长宽比',.9,1.25,.01],['height','帽身高度',.1,.38,.005],['flare','帽身外扩',1,1.45,.01],['bandHeight','下缘圈高度',.02,.1,.001],['tilt','佩戴倾角',-20,20,1],['hardness','棱的硬度',0,1,.01],['cornerExponent','四角锐度',3,24,1],['boardSize','方板边长',.6,1.05,.01],['boardThickness','方板厚度',.008,.04,.002],
 ['anchorAngle','挂件方位',0,360,1],['cordLength','系绳长度',.08,1.2,.01],['cordRadius','系绳粗细',.002,.012,.001],['tasselLength','流苏穗长',.07,.3,.005],['strandCount','穗线股数',8,48,1],['strandRadius','穗线粗细',.001,.005,.0005],['tasselSpread','穗尾散开',.005,.045,.001],['gravity','重力',1,15,.01],['damping','阻尼',.5,8,.1]
];
export const hatPresets={
 french:{label:'法式贝雷帽',parameters:{...hatDimensions,body:'#25272b',band:'#25272b',lining:'#38363b',decorationColor:'#25272b',decoration:'stem',hardness:.15,tilt:-12}},
 softRound:{label:'圆顶软学位帽',parameters:{...hatDimensions,shape:'soft-academic',body:'#25272b',band:'#25272b',lining:'#38363b',decorationColor:'#af302e',decoration:'tassel',hardness:.1,height:.17,flare:1.22,tilt:0,cordLength:.23}},
 softPolygon:{label:'多角软学位帽',parameters:{...hatDimensions,shape:'soft-academic',sides:6,pleatDepth:.003,brimWidth:0,body:'#af302e',band:'#25272b',lining:'#38363b',decorationColor:'#bb9a53',decoration:'tassel',hardness:.8,height:.23,flare:1.28,tilt:0,cordLength:.2}}
};
export const doctoratePreset={label:'博士帽',parameters:{...hatDimensions,shape:'mortarboard',body:'#25272b',band:'#25272b',lining:'#38363b',decorationColor:'#bb9a53',decoration:'tassel',hardness:.8,height:.15,bandHeight:.04,tilt:0,cordLength:.83,tasselLength:.17}};
function baseHatProfile(p){
 const y=.44,b=y+p.bandHeight,h=p.height,r=p.radius,z=r*p.oval;
 if(p.shape==='mortarboard')return [[y,r,z],[b,r,z],[b+h*.25,r*.98,z*.98],[b+h*.65,r*.95,z*.95],[b+h,r*.8,z*.8],[b+h,0,0]];
 if(p.shape==='soft-academic')return softHatProfile(p);
 if(p.shape==='four-corner')return [[y,r,z],[b,r,z],[b+h*.25,r*p.flare,z*p.flare],[b+h*.8,r*p.flare,z*p.flare],[b+h,r*p.flare,z*p.flare],[b+h-.025,0,0]];
 return [[y,r,z],[b,r*1.013,z*1.016],[b+h*.222,r*p.flare,z*p.flare*.97],[b+h*.578,r*1.093,z*1.094],[b+h*.889,r*.596,z*.688],[b+h,0,0]];
}
export function hatProfile(p){
 const profile=baseHatProfile(p);
 if(p.shape==='mortarboard')return profile;
 const base=profile[1][0],height=p.height;
 const levels=[['lowerWidth','lowerRise',.08,.48],['shoulderWidth','shoulderRise',.5,.85],['topWidth','topRise',.87,.98]];
 levels.forEach(([width,rise,min,max],i)=>{
  const point=profile[i+2];point[1]*=p[width]??1;point[2]*=p[width]??1;
  point[0]=base+height*Math.max(min,Math.min(max,(point[0]-base)/height*(p[rise]??1)));
 });
 return profile;
}
export function squareFactor(a,n){return 1/Math.pow(Math.pow(Math.abs(Math.cos(a)),n)+Math.pow(Math.abs(Math.sin(a)),n),1/n);}

export function crownFactor(p,a,row){
 const blend=Math.min(1,Math.max(0,(row-16)/16));
 if(p.shape==='four-corner')return squareFactor(a,2+(p.cornerExponent-2)*blend);
 if(p.shape!=='soft-academic')return 1;
 return softCrownFactor(p,a,row);
}

export function sampleHatProfile(p){
 const profile=hatProfile(p);
 const curve=new T.CatmullRomCurve3(profile.map(v=>new T.Vector3(...v)),false,'centripetal');
 const samples=[];
 for(let i=0;i<=80;i++){
  const t=i/80,index=Math.min(4,Math.floor(t*5)),f=t*5-index;
  const linear=new T.Vector3(...profile[index]).lerp(new T.Vector3(...profile[index+1]),f);
  const smooth=curve.getPoint(t);samples.push(smooth.lerp(linear,p.shape==='soft-academic'?p.hardness*.22:p.hardness));
 }
 return samples;
}

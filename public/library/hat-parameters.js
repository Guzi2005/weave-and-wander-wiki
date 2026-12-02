export const hatDimensions={shape:'beret',sides:0,pleatCount:16,pleatDepth:.012,brimWidth:.056,radius:.302,oval:1.06,height:.225,flare:1.19,bandHeight:.05,tilt:-8,cornerExponent:12,boardSize:.85,boardThickness:.018,cordLength:.65,tasselLength:.13,strandCount:24,strandRadius:.0025,tasselSpread:.022,cordRadius:.005,anchorAngle:25,gravity:9.81,damping:3};
export const hatParameterSpecs=[
 ['sides','帽冠角数',0,8,1],['pleatCount','褶皱数量',6,32,1],['pleatDepth','褶皱深度',0,.035,.001],['brimWidth','圆檐宽度',0,.12,.002],['radius','帽口半径',.24,.38,.002],['oval','帽口长宽比',.9,1.25,.01],['height','帽身高度',.1,.38,.005],['flare','帽身外扩',1,1.45,.01],['bandHeight','下缘圈高度',.02,.1,.001],['tilt','佩戴倾角',-20,20,1],['hardness','棱的硬度',0,1,.01],['cornerExponent','四角锐度',3,24,1],['boardSize','方板边长',.6,1.05,.01],['boardThickness','方板厚度',.008,.04,.002],
 ['anchorAngle','挂件方位',0,360,1],['cordLength','系绳长度',.08,1.2,.01],['cordRadius','系绳粗细',.002,.012,.001],['tasselLength','流苏穗长',.07,.3,.005],['strandCount','穗线股数',8,48,1],['strandRadius','穗线粗细',.001,.005,.0005],['tasselSpread','穗尾散开',.005,.045,.001],['gravity','重力',1,15,.01],['damping','阻尼',.5,8,.1]
];
export const hatPresets={
 french:{label:'法式贝雷帽',parameters:{...hatDimensions,body:'#25272b',band:'#25272b',lining:'#38363b',decorationColor:'#25272b',decoration:'stem',hardness:.15,tilt:-12}},
 krakow:{label:'克拉科夫男子四角帽',parameters:{...hatDimensions,shape:'four-corner',body:'#af302e',band:'#25272b',lining:'#38363b',decorationColor:'#bb9a53',decoration:'none',height:.25,bandHeight:.075,flare:1.06,hardness:.85,tilt:0,cornerExponent:18}},
 softRound:{label:'圆顶软学位帽',parameters:{...hatDimensions,shape:'soft-academic',body:'#25272b',band:'#25272b',lining:'#38363b',decorationColor:'#af302e',decoration:'tassel',hardness:.1,height:.17,flare:1.22,tilt:0,cordLength:.23}},
 softPolygon:{label:'多角软学位帽',parameters:{...hatDimensions,shape:'soft-academic',sides:6,pleatDepth:.003,brimWidth:0,body:'#af302e',band:'#25272b',lining:'#38363b',decorationColor:'#bb9a53',decoration:'tassel',hardness:.8,height:.23,flare:1.28,tilt:0,cordLength:.2}}
};
export const doctoratePreset={label:'博士帽',parameters:{...hatDimensions,shape:'mortarboard',body:'#25272b',band:'#25272b',lining:'#38363b',decorationColor:'#bb9a53',decoration:'tassel',hardness:.8,height:.15,bandHeight:.04,tilt:0,cordLength:.83,tasselLength:.17}};
export function hatProfile(p){
 const y=.44,b=y+p.bandHeight,h=p.height,r=p.radius,z=r*p.oval;
 if(p.shape==='mortarboard')return [[y,r,z],[b,r,z],[b+h*.25,r*.98,z*.98],[b+h*.65,r*.95,z*.95],[b+h,r*.8,z*.8],[b+h,0,0]];
 if(p.shape==='soft-academic')return [[y,r,z],[b,r,z],[b+h*.25,r*p.flare,z*p.flare],[b+h*.78,r*p.flare,z*p.flare],[b+h,r*.7,z*.7],[b+h,0,0]];
 if(p.shape==='four-corner')return [[y,r,z],[b,r,z],[b+h*.25,r*p.flare,z*p.flare],[b+h*.8,r*p.flare,z*p.flare],[b+h,r*p.flare,z*p.flare],[b+h-.025,0,0]];
 return [[y,r,z],[b,r*1.013,z*1.016],[b+h*.222,r*p.flare,z*p.flare*.97],[b+h*.578,r*1.093,z*1.094],[b+h*.889,r*.596,z*.688],[b+h,0,0]];
}
export function squareFactor(a,n){return 1/Math.pow(Math.pow(Math.abs(Math.cos(a)),n)+Math.pow(Math.abs(Math.sin(a)),n),1/n);}

export function crownFactor(p,a,row){
 const blend=Math.min(1,Math.max(0,(row-16)/16));
 if(p.shape==='four-corner')return squareFactor(a,2+(p.cornerExponent-2)*blend);
 if(p.shape!=='soft-academic')return 1;
 const sides=Math.round(p.sides),sector=sides>=3?2*Math.PI/sides:0;
 const polygon=sector?Math.cos(Math.PI/sides)/Math.cos(((a%sector)+sector)%sector-Math.PI/sides):1;
 const folds=p.pleatDepth/p.radius*Math.cos(a*Math.round(p.pleatCount))*Math.sin(Math.PI*Math.max(0,row-16)/64);
 return 1+(polygon-1)*blend+folds;
}

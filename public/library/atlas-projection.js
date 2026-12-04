// Intersections of the source worldtopo_h graticule, in its native map coordinates.
// Rows run from 0 to 75 N by 15 degrees, columns from Greenwich to 240 E by 30.
// Local cubic interpolation aligns geographic subdivision vertices with the printed map.
const grid=[
  [[-1.3979202,-2e-07],[-1.1366678,-2e-07],[-0.8662518,-2e-07],[-0.586669,-2e-07],[-0.2979195,-2e-07],[-3.4e-06,-2e-07],[0.2979128,-2e-07],[0.5866623,-2e-07],[0.8662421,-2e-07]],
  [[-1.3679501,0.2232248],[-1.1127355,0.2039052],[-0.8482853,0.1880976],[-0.574639,0.1762378],[-0.2918554,0.1687794],[-3.4e-06,0.1661876],[0.2918486,0.1687794],[0.5746337,0.1762378],[0.8482785,0.1880976]],
  [[-1.2910487,0.4372465],[-1.0513013,0.4021031],[-0.8021495,0.3733203],[-0.5437414,0.3517098],[-0.2762752,0.3381123],[-3.4e-06,0.3333852],[0.2762685,0.3381109],[0.5437376,0.3517098],[0.8021427,0.3733189]],
  [[-1.1869863,0.6306497],[-0.9676813,0.5873743],[-0.7390451,0.5518933],[-0.5013201,0.5252327],[-0.2548349,0.5084476],[-3.4e-06,0.5026109],[0.2548296,0.5084476],[0.5013119,0.5252327],[0.7390413,0.5518933]],
  [[-1.0498528,0.8047905],[-0.8565876,0.7609148],[-0.6546385,0.7249158],[-0.4442873,0.6978487],[-0.2259142,0.6808009],[-3.4e-06,0.6748718],[0.2259059,0.6808009],[0.4442805,0.6978487],[0.6546302,0.7249143]],
  [[-0.881807,0.9572019],[-0.7193395,0.9213907],[-0.5496617,0.8920121],[-0.3729981,0.8699275],[-0.189651,0.8560189],[-1.9e-06,0.8511802],[0.1896442,0.8560175],[0.3729958,0.8699275],[0.549655,0.8920121]]
];
function weights(t){
  return [-(t-1)*(t-2)*(t-3)/6,t*(t-2)*(t-3)/2,-t*(t-1)*(t-3)/2,t*(t-1)*(t-2)/6];
}
export function atlasSubdivisionPoint([lon,lat]){
  const x=(lon<0?lon+360:lon)/30,y=lat/15;
  const col=Math.max(0,Math.min(grid[0].length-4,Math.floor(x)-1));
  const row=Math.max(0,Math.min(grid.length-4,Math.floor(y)-1));
  const wx=weights(x-col),wy=weights(y-row);
  let east=0,north=0;
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const point=grid[row+j][col+i],weight=wx[i]*wy[j];
    east+=point[0]*weight;north+=point[1]*weight;
  }
  return [east,north];
}


// Equal Earth coordinates in the local 1000 × 560 world-detail topology.
export function equalEarthPoint([longitude,latitude]){
  const radians=Math.PI/180;
  const lon=((longitude-15+540)%360-180)*radians;
  const m=Math.sqrt(3)/2;
  const theta=Math.asin(m*Math.sin(latitude*radians));
  const t2=theta*theta,t6=t2*t2*t2;
  const a1=1.340264,a2=-.081106,a3=.000893,a4=.003796;
  return [500+180*lon*Math.cos(theta)/(m*(a1+3*a2*t2+t6*(7*a3+9*a4*t2))),
    280+180*theta*(a1+a2*t2+t6*(a3+a4*t2))];
}


// A north-up cylindrical map. Miller's latitude spacing keeps both poles finite.
const radians=Math.PI/180;
const millerY=lat=>Math.asinh(Math.tan(.8*lat*radians))/.8;
const atlasScale=280/millerY(90);
export function flatAtlasPoint([longitude,latitude]){
  const offset=(longitude-15+540)%360-180;
  return [500+atlasScale*offset*radians,280-atlasScale*millerY(latitude)];
}

// The stored basemap is already projected. Each Equal Earth parallel has a
// constant horizontal scale, so latitude alone determines the conversion.
const parallels=Array.from({length:1801},(_,i)=>{
  const latitude=90*Math.sin((i/1800-.5)*Math.PI);
  const [east,north]=equalEarthPoint([105,latitude]);
  return {north,y:flatAtlasPoint([15,latitude])[1],scale:atlasScale*Math.PI/2/(east-500)};
});
export function flattenWorldPoint([x,north]){
  let lo=0,hi=parallels.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(parallels[mid].north<north)lo=mid;else hi=mid;
  }
  const a=parallels[lo],b=parallels[hi];
  const t=Math.max(0,Math.min(1,(north-a.north)/(b.north-a.north)));
  return [500+(x-500)*(a.scale+t*(b.scale-a.scale)),a.y+t*(b.y-a.y)];
}

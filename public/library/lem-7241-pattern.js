// Museum image coordinates express ratios, not a loom draft. The longitudinal
// axis is along each band. Cross-band offsets are signed from the centreline.
export const elements={
  float:{name:'长线束',color:'#edc673'},
  step:{name:'短线束',color:'#edc673'},
  link:{name:'中轴接点',color:'#dbaa5b'},
  dots:{name:'细点底纹',color:'#d3aa6e'}
};
const source='https://www.limis.lt/valuables/e/805307/';
// Each stop is the outer edge of a strip, measured from the band axis.
// Two colours denote interlacing visible light and dark threads.
const brown={ground:'#34181c',thread:'#e4b267',width:74,span:48,lanes:[0,8.5,19],strands:3,
  edges:[[37,'#36191d','#24131a'],[51,'#27456a','#112d4a'],[55,'#d8c9ae','#192f4d'],
    [68,'#345375','#122d50'],[84,'#c76158','#773a39'],[95,'#b6bc7d','#3c583b'],
    [101,'#476341','#202f2a'],[112,'#bbc782','#486140'],[128,'#c86557','#8d3c3c']]};
const blue={ground:'#1d3b5c',thread:'#e7c577',width:56,span:33,lanes:[0,6,13],strands:2,
  edges:[[28,'#365c85','#122c4b'],[33,'#dbd0c7','#3d3d4b'],[46,'#431e1b','#231117'],
    [56,'#bdc992','#465638'],[64,'#c75f4d','#793938'],[76,'#c2ce99','#465839'],
    [86,'#e0b367','#745129'],[99,'#421c17','#2e1617'],[103,'#dfb869','#6d4424'],[116,'#481d19','#2d1419']]};
// The two skirt bands share a sequence of operations. Differences in the
// coloured ground, lane spacing, binding and bundle widths are independent.
const skirt={
  axis:'vertical',period:131,source:source+'1266188172?digitalObjectId=1313849094',
  // [type, centre along band, lane, length]. Nonzero lanes occur in pairs.
  cells:[
    ['float',0,1,11],['link',6,0,6],['float',12,2,12],
    ['step',21,1,6],['link',24,0,5],['step',27,2,6],
    ['step',33,1,6],['link',36,0,5],['float',42,2,12],
    ['float',54,1,11],['link',61,0,9],['link',67,0,7],
    ['step',72,1,6],['dots',76,2,4],['dots',79,1,4],
    ['step',83,2,6],['link',87,0,5],['step',90,1,6],
    ['dots',94,1,3],['step',96,2,5],['link',99,0,5],['step',102,1,6],
    ['dots',106,2,4],['dots',109,1,4],['step',113,2,6],
    ['link',118,0,10],['dots',121,2,4],['step',124,1,5]
  ]
};
export const bands={
  vest:{axis:'horizontal',name:'马甲横带',source:source+'1266187360?digitalObjectId=1313848371',
    ground:'#172342',thread:'#f1cb76',width:30,period:136,lanes:[0,3,9],strands:2,
    // Five groups per half-wave. Rotate the return half through 180°.
    cells:[['link',0,1,8],['float',12,2,14],['step',26,1,13],['step',42,-1,13],['float',56,-2,14]]},
  umber:{...skirt,...brown,name:'裙身褐底带'},
  indigo:{...skirt,...blue,name:'裙身蓝底带'}
};

export function expandBand(band){
  const parts=[];
  const add=(type,at,cross,length,width,count)=>{
    parts.push({type,at:(at+band.period)%band.period,cross,length,width,count});
  };
  if(band.axis==='vertical'){
    for(const [type,at,k,length] of band.cells){
      const count=k===0?2:band.strands;
      const width=k===0?(band.strands===3?6.6:5):band.span-2*band.lanes[2];
      for(const sign of k?[1,-1]:[1])add(type,at,sign*band.lanes[k],length,width,count);
    }
  }else{
    for(const sign of [1,-1]){
      const offset=sign===1?0:band.period/2;
      for(const [type,at,k,len] of band.cells){
        const c=-sign*Math.sign(k)*band.lanes[Math.abs(k)];
        add(type,at+offset,c,len,type==='link'?5:6,2);
      }
      // Short exposed points on the inside of each turn. Interrupt the
      // stipple on either side of the central bind, and at the crossing.
      for(let i=-5;i<=5;i++){
        const x=i*5.65;
        add('dots',offset+x,sign*9,2.2,5,2);
        if(i!==0&&Math.abs(i)<4)add('dots',offset+x,sign*3,2.1,4.6,2);
        if(Math.abs(i)<=1)add('dots',offset+x,-sign*9,1.9,4,2);
      }
    }
  }
  return parts;
}

// Index a periodic cell into longitudinal bins for texture synthesis. Each
// constituent yarn is a rounded parallel float with a dark binding gap.
export function sampler(band){
  const {period}=band,parts=expandBand(band);
  const bins=Array.from({length:period},(_,i)=>parts.filter(p=>{
    const d=Math.abs(i-p.at);
    return Math.min(d,period-d)<p.length*.5+1;
  }).sort((a,b)=>(a.type==='dots')-(b.type==='dots')));
  return (along,cross)=>{
    const y=(along%period+period)%period;
    for(const part of bins[Math.floor(y)]){
      const d=Math.abs(y-part.at),r=(cross-part.cross)/part.width+.5;
      if(r<=0||r>=1)continue;
      const strand=(r*part.count)%1;
      const edge=2*Math.min(d,period-d)/part.length;
      if(edge>.99-.18*(2*strand-1)**2-.09*(2*r-1)**4)continue;
      const shine=.58+.48*Math.sin(Math.PI*strand)**.58;
      return {type:part.type,shine:shine*(part.type==='dots'?.78:1)};
    }
  };
}

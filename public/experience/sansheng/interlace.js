// Lengths use the editor's 200-unit motif coordinates. A rectangular period
// contains two horizontal rows. Work in physical space before normalizing y.
const h=Math.sqrt(3),pitch=100*h;
const normals=[[0,1],[h/2,.5],[-h/2,.5]];
const dot=([x,y],[u,v])=>x*u+y*v;
const shift=([x,y],[u,v],d)=>[x+u*d,y+v*d];
export const bandDefaults={lines:5,bandWidth:36,coverage:30,offset:0,reverse:false};
export const petalDefaults={twist:33,curve:47,outline:14};
export const crossingNames=['横与 ↗ · 上','横与 ↗ · 下','横与 ↘ · 上','横与 ↘ · 下','↗ 与 ↘ · 上','↗ 与 ↘ · 下'];

// Identify the six crossings modulo lattice translations, including the
// repeated halves of one crossing at opposite sides of the period.
function crossing(i,j,k,l){
  if(!i||!j)return (i+j-1)*2+((i?l:k)&1);
  return 4+((k+l)&1);
}
export function interlace(node){
  const n={...bandDefaults,...node},width=n.bandWidth;
  // Rotate the normalized tile together with its repeat, so neither seam
  // cuts across the band on the next tile.
  const pt=([x,y])=>(n.vertical?[100-y/h,x-100]:[x-100,y/h-100]).map(v=>+v.toFixed(4)).join(',');
  const stripes=Array.from({length:n.lines},(_,i)=>n.stripes?.[i]||{});
  const sum=stripes.reduce((a,b)=>a+(b.weight??100),0);
  const gap=n.lines===1?0:width*(1-n.coverage/100)/(n.lines-1);
  const lanes=stripes.map((s,i)=>({slot:s.ink??1,path:'',weight:(width-gap*(n.lines-1))*(s.weight??100)/sum}));
  const phase=[.5,.5+n.offset/100,-.5-n.offset/100];
  const visible=i=>!n.hiddenAxes?.includes(i);
  for(let i=0;i<3;i++){
    if(!visible(i))continue;
    const normal=normals[i],dir=[normal[1],-normal[0]];
    for(let k=-2;k<=3;k++){
      const center=shift([0,0],normal,(phase[i]+k)*pitch);
      const cuts=[];
      for(let j=0;j<3;j++){
        if(i===j||!visible(j))continue;
        const other=normals[j],slope=dot(dir,other);
        for(let l=-4;l<=4;l++){
          const index=crossing(i,j,k,l),flip=!!n.flips?.includes(index);
          if((((i+1)%3===j)!==n.reverse)===flip)continue;
          // Both edges terminate on the boundary of the band above. Thus
          // a transparent gap in a bundle never shows a thread below it.
          const t=((phase[j]+l)*pitch-dot(center,other))/slope;
          const half=width/(2*Math.abs(slope));
          cuts.push({from:t-half,to:t+half,skew:-dot(normal,other)/slope});
        }
      }
      cuts.sort((a,b)=>a.from-b.from);
      let start=-width/2;
      for(const lane of lanes){
        const end=start+lane.weight;
        const at=(t,skew,d)=>shift(shift(center,normal,d),dir,t+skew*d);
        let left=-490,sl=0;
        for(const cut of [...cuts,{from:490,skew:0}]){
          const right=cut.from,sr=cut.skew;
          if(right>left){
            const a=at(left,sl,start),b=at(right,sr,start);
            const c=at(right,sr,end),d=at(left,sl,end);
            const corners=[a,b,c,d];
            if(![0,1].some(axis=>corners.every(p=>p[axis]<-1)||corners.every(p=>p[axis]>201*(axis?h:1)))){
              lane.path+='M'+corners.map(pt).join('L')+'Z';
            }
          }
          left=cut.to;sl=sr;
        }
        start=end+gap;
      }
    }
  }
  return lanes.map(({slot,path})=>({slot,path:path||'M0 0Z',clip:'M-100 -100h200v200h-200Z'}));
}

// The two seams share one Bézier curve rotated by one fifth of a turn.
// Its signed bend, crown bulge and inset remain separately adjustable.
export function curlLayers(node){
  const {twist,curve,outline}=Object.assign({},petalDefaults,node);
  function edge(sign){
    const a=sign*Math.PI/5,c=Math.cos(a),s=Math.sin(a);
    return [[twist*.61,-10],[twist*.8,-40],[0,-64]].map(([x,y])=>[c*x-s*y,s*x+c*y]);
  }
  const [l1,l2,l]=edge(-1),[r1,r2,r]=edge(1);
  // A circular crown through both tips and the specified sagitta. Choose
  // the major arc only when the sagitta exceeds the half chord.
  function path(inset){
    const s=1-inset/100;
    const point=([x,y])=>+(x*s).toFixed(3)+','+(y*s-54*(1-s)).toFixed(3);
    const radius=+(s*(r[0]**2+curve**2)/(2*curve)).toFixed(4);
    const cap=' A'+radius+','+radius+' 0 '+(curve>r[0]?1:0)+' 1 '+point(r);
    return 'M'+point([0,0])+' C'+[l1,l2,l].map(point).join(' ')+cap+' C'+[r2,r1,[0,0]].map(point).join(' ')+'Z';
  }
  return [...(outline?[{slot:2,path:path(0)}]:[]),{slot:1,path:path(outline)}];
}
export function centerLayers(n){
  const r=n.core??0;
  return [{slot:1,path:r?'M-'+r+',0a'+r+','+r+' 0 1,1 '+2*r+',0a'+r+','+r+' 0 1,1 -'+2*r+',0Z':'M0,0Z'}];
}

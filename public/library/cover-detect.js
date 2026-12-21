// Lines are stored as distance from the near image border at mid-span,
// plus slope along that border. This also represents vertical edges.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const at=(line,t)=>line.b+line.m*t;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// Contrast includes chromatic edges with equal luminance. Composite alpha
// on a neutral matte and also retain the alpha discontinuity itself.
function plane({width:w,height:h,data}){
  const pixels=new Uint8Array(w*h*4);
  for(let i=0;i<data.length;i+=4){
    const a=data[i+3]/255;
    for(let k=0;k<3;k++)pixels[i+k]=data[i+k]*a+127*(1-a);
    pixels[i+3]=data[i+3];
  }
  return (x,y,u,v)=>{
    const i=4*(y*w+x), j=4*(v*w+u);
    return Math.max(Math.abs(pixels[i]-pixels[j]),Math.abs(pixels[i+1]-pixels[j+1]),
      Math.abs(pixels[i+2]-pixels[j+2]),Math.abs(pixels[i+3]-pixels[j+3]));
  };
}

function sides(w,h,diff,vertical,far){
  const width=vertical?w:h, span=vertical?h:w, mid=span/2;
  const step=Math.max(1,Math.round(span/300));
  const stride=Math.max(1,Math.round(width/340));
  const sign=far?-1:1;
  const contrast=(a,b,t)=>{
    const x=far?width-1-a:a, y=far?width-1-b:b;
    return vertical?diff(x,t,y,t):diff(t,x,t,y);
  };
  const samples=[];
  // Thin edge peaks, then let each scanline vote for possible slopes.
  // Suppress texture behind stronger outer edges, not just low luminance.
  const size=Math.ceil(width*.49/stride)+2, slopes=129;
  const votes=new Float32Array(size*slopes);
  const unit=1.25/(slopes-1);
  for(let t=0;t<span;t+=step){
    let prev=0, clutter=0;
    const edges=[];
    for(let x=stride;x<width*.49;x+=stride){
      const next=contrast(x-stride,x,t);
      if(next>=13 && next>=prev && next>contrast(x,x+stride,t)){
        const weight=Math.min(1,next/50)/(1+clutter*.37);
        if(weight>.08){
          edges.push({x,weight});
          const delta=(t+.5-mid)/stride;
          let bin=x/stride+delta*.625;
          for(let s=0;s<slopes;s++,bin-=delta*unit){
            const b=Math.round(bin);
            if(b>0&&b<size)votes[s*size+b]+=weight;
          }
        }
        clutter+=Math.min(1,next/45);
      }
      prev=next;
    }
    samples.push(edges);
  }
  const peaks=[];
  for(let s=0;s<slopes;s++){
    for(let b=1;b<size-1;b++){
      const i=s*size+b;
      const score=(votes[i]+.65*(votes[i-1]+votes[i+1]))/samples.length;
      if(score>.075)peaks.push({m:s*unit-.625,b:b*stride,score});
    }
  }
  const lines=[];
  for(const p of peaks.sort((a,b)=>b.score-a.score)){
    if(lines.some(l=>Math.abs(l.b-p.b)+Math.abs(l.m-p.m)*mid<8*stride))continue;
    let line=p;
    // Robust fit first to the coarse votes, then to full resolution pixels.
    for(const radius of [4*stride,2*stride,Math.max(2,stride)]){
      let n=0,x=0,y=0,xx=0,xy=0,hits=0,total=0,inside=0,sharp=0;
      for(let row=0;row<samples.length;row++){
        const t=row*step, u=t+.5-mid, center=at(line,u);
        if(center<0||center>=width*.49)continue;
        let best=0,pos=0;
        for(const e of samples[row]){
          const delta=Math.abs(e.x-center);
          if(delta>radius)continue;
          const weight=e.weight/(1+(delta/radius)**2);
          if(weight>best){best=weight;pos=e.x;}
        }
        if(!best)continue;
        let strength=0,edge=pos;
        for(let i=Math.max(1,pos-stride);i<=Math.min(width-1,pos+stride);i++){
          const value=contrast(i-1,i,t)/(1+.25*Math.abs(i-center)/radius);
          if(value>strength){edge=i;strength=value;}
        }
        const gap=Math.min(edge,width-edge,Math.max(3,3*stride));
        if(contrast(edge-gap,edge+gap-1,t)>12)inside++;
        if(Math.abs(edge-center)<1.6&&strength>12)sharp++;
        x+=best*u;y+=best*edge;xx+=best*u*u;xy+=best*u*edge;n+=best;
        hits++;total+=best;
      }
      const det=n*xx-x*x;
      if(det<1)break;
      const m=(n*xy-x*y)/det;
      line={m,b:(y-m*x)/n,support:hits/samples.length,
        score:(.55*total+.15*sharp+.05*hits+.25*inside)/samples.length};
    }
    if(!line.support||line.support<.28||line.b<=0||line.b>width*.46)continue;
    if(lines.some(l=>Math.abs(l.b-line.b)+Math.abs(l.m-line.m)*mid<3*stride))continue;
    lines.push(line);
    if(lines.length===6)break;
  }
  const choices=lines.map(l=>({...l,m:l.m*sign,b:far?width-l.b:l.b}));
  choices.push({m:0,b:far?width:0,score:.28,support:0,border:true});
  return choices;
}

// An independent colour pass handles strong desk texture and soft shadows.
// Fit each side to the first sustained departure from the perimeter colour.
function backgroundQuad({width:w,height:h,data}){
  const border=[];
  for(let i=0;i<120;i++){
    const x=Math.floor(i*w/120),y=Math.floor(i*h/120);
    border.push(x,(h-1)*w+x,y*w,y*w+w-1);
  }
  const bg=[0,1,2,3].map(k=>border.map(p=>data[4*p+k]).sort((a,b)=>a-b)[240]);
  const delta=p=>Math.max(Math.abs(data[p*4]-bg[0]),Math.abs(data[p*4+1]-bg[1]),
    Math.abs(data[p*4+2]-bg[2]),Math.abs(data[p*4+3]-bg[3]));
  if(border.filter(p=>delta(p)<38).length<245)return;
  const fit=(vertical,far)=>{
    const span=vertical?h:w, depth=vertical?w:h, pts=[];
    const run=Math.max(3,Math.round(depth*.009)),tol=Math.max(2,depth*.006);
    for(let j=0;j<100;j++){
      const t=Math.floor((j+.5)*span/100);
      let count=0;
      for(let i=0;i<depth*.46;i++){
        const x=far?depth-1-i:i;
        count=delta(vertical?t*w+x:x*w+t)>50?count+1:0;
        if(count<run)continue;
        const d=i+1-run;
        pts.push([t+.5-span/2,far?depth-d:d]);break;
      }
    }
    let best=0,line;
    for(let i=0;i<pts.length;i+=4)for(let j=i+20;j<pts.length;j+=5){
      const m=(pts[j][1]-pts[i][1])/(pts[j][0]-pts[i][0]);
      if(Math.abs(m)>.62)continue;
      const b=pts[i][1]-m*pts[i][0];
      let n=0,x=0,y=0,xy=0,xx=0;
      for(const [t,v] of pts){
        if(Math.abs(v-b-m*t)>tol)continue;
        n++;x+=t;y+=v;xy+=t*v;xx+=t*t;
      }
      if(n<=best||n<35||n*xx===x*x)continue;
      best=n;
      const slope=(n*xy-x*y)/(n*xx-x*x);
      line={b:(y-slope*x)/n,m:slope,score:n/100,support:n/100};
    }
    return line;
  };
  const sides=[fit(true,false),fit(true,true),fit(false,false),fit(false,true)];
  if(sides.every(Boolean))return sides;
}

export function detectCover(source){
  const {width:w,height:h}=source,choices=[];
  if(Math.min(w,h)<24)return {choices,safe:false};
  const diff=plane(source);
  const [left,right,top,bottom]=[0,1,2,3].map(i=>sides(w,h,diff,i<2,i%2));
  function cross(v,u){
    const x=(v.b+v.m*(u.b-h/2-u.m*w/2))/(1-v.m*u.m);
    return [x,at(u,x-w/2)];
  }
  const busy=[left,right,top,bottom].filter(ls=>ls.filter(l=>l.score>.35).length>=4).length>=3;
  const ranked=[];
  const background=backgroundQuad(source);
  if(background&&background.every((l,i)=>Math.abs(l.b-(i%2?(i<2?w:h):0))>0.5)){
    for(const [i,ls] of [left,right,top,bottom].entries()){
      const line=background[i],span=i<2?h:w;
      const match=ls.find(l=>Math.abs(l.b-line.b)+Math.abs(l.m-line.m)*span/2<Math.max(4,span*.014));
      if(match&&!match.border)match.score+=line.score*.25;
      else if(!match){
        let votes=0;
        const gap=Math.max(2,Math.round(span*.009));
        for(let j=0;j<100;j++){
          const t=Math.floor((j+.5)*span/100),x=Math.round(at(line,t+.5-span/2));
          if(x<gap||x+gap>=(i<2?w:h))continue;
          if((i<2?diff(x-gap,t,x+gap,t):diff(t,x-gap,t,x+gap))>44)votes++;
        }
        ls.push({...line,score:line.score*.4+votes*.008,support:votes/100});
      }
    }
  }
  for(const l of left)for(const r of right)for(const t of top)for(const b of bottom){
    const lines=[l,r,t,b], real=lines.filter(s=>!s.border);
    if(real.length<2)continue;
    const q=[cross(l,t),cross(r,t),cross(r,b),cross(l,b)];
    if(q.some(([x,y])=>x<-.05*w||x>1.05*w||y<-.05*h||y>1.05*h))continue;
    const quad=q.map(([x,y])=>[clamp(x,0,w),clamp(y,0,h)]);
    const [[x,y],[u,v],[a,c],[d,e]]=quad;
    if(Math.min(u-x,a-d)<.24*w||Math.min(e-y,c-v)<.24*h)continue;
    const area=((a-x)*(e-v)-(c-y)*(d-u))/(2*w*h);
    if(area<.25||area>.998)continue;
    const score=lines.reduce((sum,s)=>sum+s.score,0)+.84*area
      -.24*(Math.abs(l.m-r.m)+Math.abs(t.m-b.m));
    const solid=real.filter(s=>s.score>.4&&s.support>.52).length;
    ranked.push({quad,score,safe:solid>=3&&area>.39&&real.every(s=>s.score>.35)&&(!busy||real.some(l=>Math.abs(l.m)>.035))});
  }
  ranked.sort((a,b)=>b.score-a.score);
  for(const {quad} of ranked){
    if(choices.some(other=>quad.every((p,i)=>distance(p,other[i])<Math.max(3,.015*Math.min(w,h)))))continue;
    choices.push(quad);
    if(choices.length===4)break;
  }
  return {choices,safe:ranked[0]?.safe??false};
}

export function snapCorner(point,index,choices,radius){
  let snapped=point;
  for(const quad of choices){
    const d=distance(quad[index],point);
    if(d<radius){radius=d;snapped=quad[index].slice();}
  }
  return snapped;
}

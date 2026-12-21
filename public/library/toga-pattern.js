// Carrière, Skouras & Hahmann (2019), §§4.2–4.4, figs. 5–6.
// Pattern coordinates in cm, origin at the long tip. Scale is calibrated
// against the shoulder-to-sole distance of the standing Wiki mannequin.
export const unit=.009;
export const landmarks={left:[.162,1.867,0],right:[-.162,1.867,0],sole:.127};
export function measurements(p){
  const {left,right,sole}=landmarks;
  const body=(left[1]-sole)/unit,shoulder=(left[0]-right[0])/unit;
  const C=p.length-body,Ps=C-shoulder,Ph=Ps-p.hip;
  const lambda=p.lambda;
  const returnAt=Math.min(p.throwLength,Ph-3*lambda-12);
  // Ps and Ph are selected in material space, not by mesh indices.
  const centers=[C/4,C/2,3*C/4,C,(C+p.length)/2];
  return {...p,body,shoulder,C,Ps,Ph,returnAt,centers,m:2*p.folds+1};
}
export function cutDepth(p,x){
  const u=x/p.length;
  return p.depth*Math.sqrt(Math.max(0,4*u*(1-u)));
}

// The two tips are single vertices. At the wide gaps the diagonals fan
// alternately toward the even rows. Keep IDs of the original grip nodes.
export function patternMesh(p,refine=true){
  const points=[],faces=[],triples=[];
  const add=(x,z)=>points.push([x,z])-1;
  let last=[add(0,0)];
  for(const c of p.centers){
    const triple=[];
    for(const x of [c-p.lambda,c,c+p.lambda]){
      const col=Array.from({length:p.m},(_,i)=>add(x,cutDepth(p,x)*i/(p.m-1)));
      triple.push(col);
      for(let j=1;j<p.m;j++){
        const a=last[j-1],b=last[j],d=col[j-1],e=col[j];
        if(last.length===1)faces.push(0,d,e);
        else if((j%2===1)!==(x===c))faces.push(a,d,b,b,d,e);
        else faces.push(a,d,e,a,e,b);
      }
      last=col;
    }
    triples.push(triple);
  }
  const tip=add(p.length,0);
  for(let j=1;j<p.m;j++)faces.push(last[j-1],tip,last[j]);
  // Insert the three measured grips into their containing selvedge edges.
  function grip(x){
    for(let i=0;i<faces.length;i+=3){
      const a=faces[i],b=faces[i+1],c=faces[i+2];
      if(points[a][1]||points[b][1]||x<points[a][0]||x>points[b][0])continue;
      if(Math.abs(points[a][0]-x)<1e-8)return a;
      if(Math.abs(points[b][0]-x)<1e-8)return b;
      const id=add(x,0);
      faces[i+1]=id;faces.push(id,b,c);
      return id;
    }
    throw Error('Grip outside selvedge');
  }
  const grips=[p.returnAt,p.Ph,p.Ps].map(grip);
  if(refine){
    // Conforming longest-edge bisection: split every incident triangle on
    // the same indexed midpoint. Project only the cut perimeter onto the arc.
    const rim=new Set([0,tip,...triples.flat().map(c=>c.at(-1))]);
    for(let pass=0;pass<10;pass++){
      const mid=new Map(),next=[];
      const key=(i,j)=>Math.min(i,j)*65536+Math.max(i,j);
      function split(i,j){
        const k=key(i,j);
        if(mid.has(k))return mid.get(k);
        const [x,z]=points[i],[u,v]=points[j];
        if((x-u)**2+(z-v)**2<=13**2)return -1;
        const edge=rim.has(i)&&rim.has(j)&&Math.abs(i-j)!==0;
        const s=(x+u)/2,t=(z+v)/2;
        // Elliptic angular midpoints prevent needle triangles at the tips.
        let id;
        if(edge){
          const a=(Math.acos(1-2*x/p.length)+Math.acos(1-2*u/p.length))/2;
          id=add(p.length*(1-Math.cos(a))/2,p.depth*Math.sin(a));rim.add(id);
        }else id=add(s,t);
        mid.set(k,id);return id;
      }
      for(let i=0;i<faces.length;i+=3){
        const a=faces[i],b=faces[i+1],c=faces[i+2];
        const ab=split(a,b),bc=split(b,c),ca=split(c,a);
        if(ab>=0&&bc>=0&&ca>=0)next.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
        else if(ab<0&&bc<0&&ca<0)next.push(a,b,c);
        else {
          function divide(x,y,z,xy,yz){
            next.push(x,xy,z);
            if(yz>=0)next.push(xy,y,yz,xy,yz,z);
            else next.push(xy,y,z);
          }
          if(ab>=0&&ca<0)divide(a,b,c,ab,bc);
          else if(bc>=0&&ab<0)divide(b,c,a,bc,ca);
          else divide(c,a,b,ca,ab);
        }
      }
      if(!mid.size)break;
      faces.length=0;
      for(const index of next)faces.push(index);
    }
  }
  return {points,faces,triples,tip,grips};
}

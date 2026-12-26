// Carrière, Skouras & Hahmann (2019), §§4.2–4.4, figs. 5–6.
// Pattern coordinates in cm, origin at the long tip. Scale is calibrated
// against the shoulder-to-sole distance of the standing Wiki mannequin.
export const unit=.009;
export const landmarks={left:[.162,1.867,0],right:[-.162,1.867,0],sole:.127};
export function measurements(p,fit=landmarks){
  const {left,right,sole}=fit;
  const body=(left[1]-sole)/unit,shoulder=(left[0]-right[0])/unit;
  const C=p.length-body,Ps=C-shoulder,Ph=Ps-p.hip;
  const lambda=p.lambda;
  // Reserve enough selvedge to travel round the torso, including the ascent.
  const front=Math.hypot(shoulder,p.hip)+2*(fit.depth??.139)/unit+14;
  const returnAt=Math.max(22,Math.min(p.throwLength,Ph-front));
  // Ps and Ph are selected in material space, not by mesh indices.
  const centers=[C/4,C/2,3*C/4,C,(C+p.length)/2];
  return {...p,body,shoulder,C,Ps,Ph,returnAt,centers,m:2*p.folds+1};
}
export function cutDepth(p,x){
  const u=x/p.length;
  return p.depth*Math.sqrt(Math.max(0,4*u*(1-u)));
}

// Preserve the paper's five triples in material coordinates. In the simulation
// subdivide between columns as well as across folds, so the selvedge, the
// shoulder pleats and the bias hang all share the same connected mesh.
export function patternMesh(p,refine=true){
  const points=[[0,0]],faces=[],columns=new Map(),control=[];
  for(const c of p.centers)control.push(c-p.lambda,c,c+p.lambda);
  const handles=[p.returnAt,p.Ph,p.Ps];
  const marks=[...new Set([0,...control,...handles,p.length])].sort((a,b)=>a-b);
  const steps=refine?Math.max(3,Math.ceil(24/p.folds)):1;
  const rows=(p.m-1)*steps;
  let last;
  for(let i=1;i<marks.length;i++){
    const a=marks[i-1],b=marks[i];
    const count=refine?Math.ceil(Math.hypot(b-a,cutDepth(p,b)-cutDepth(p,a))/6):1;
    for(let n=1;n<=count;n++){
      if(n===count&&b===p.length)break;
      const t=n/count;
      const x=n===count?b:a===0?b*t*t:b===p.length?b-(b-a)*(1-t)**2:a+t*(b-a);
      const depth=cutDepth(p,x),current=[];
      for(let r=0;r<=rows;r++){
        const d=points.push([x,depth*r/rows])-1;
        current.push(d);
        if(!r)continue;
        if(!last)faces.push(0,d-1,d);
        else if((i+n+r)%2)faces.push(last[r-1],d-1,last[r],last[r],d-1,d);
        else faces.push(last[r-1],d-1,d,last[r-1],d,last[r]);
      }
      columns.set(x,current);
      last=current;
    }
  }
  const tip=points.push([p.length,0])-1;
  for(let j=0;j<rows;j++)faces.push(last[j],tip,last[j+1]);
  const triples=p.centers.map(c=>[c-p.lambda,c,c+p.lambda].map(x=>columns.get(x).filter((_,i)=>i%steps===0)));
  return {points,faces,triples,tip,grips:handles.map(x=>columns.get(x)[0]),rows};
}

// Ruler coordinates address the drawing. A reading pass may contain
// several drawing rows (one complete diagonal between shared junctions).
export function readingPasses(d,g,axis){
  const row=axis==='row',groups=new Map();
  for(const p of g.beads){
    const loop=p.loop!==undefined;
    let index=row?p.row:p.col;
    if(d.grid==='net4'&&p.row<d.fringe)index=row?Math.ceil(index/3):Math.floor(index/2);
    if(loop)index=(row?d.rows:d.cols)+p.loop;
    if(!groups.has(index))groups.set(index,[]);
    groups.get(index).push(p);
  }
  return [...groups.entries()].sort(([a],[b])=>a-b).map(([,ps],i)=>{
    if(ps[0].loop!==undefined)return ps;
    ps.sort((a,b)=>row?a.x-b.x||a.y-b.y:a.y-b.y||a.x-b.x);
    return i%2?ps.reverse():ps;
  });
}
export function rulers(d,g,x,y,k,w,h){
  const parts=[];
  function axis(n,step,start,top){
    const stride=[1,2,5,10,20,50,100].find(v=>step*v>=(top?25:16))||100;
    for(let i=1;i<=n;i++){
      const pos=start+(i-1)*step;
      if(pos<(top?28:20)||pos>(top?w-9:h-6)||i!==1&&i%stride)continue;
      parts.push(`<text x="${top?pos:13}" y="${top?11:pos}" font-weight="${i%10?400:750}">${i}</text>`);
    }
  }
  axis(d.cols,k*g.dx,x-k*g.dx*(d.cols-1)/2,true);
  axis(d.rows,k*g.dy,y,false);
  return parts.join('');
}

import {connector} from './weave-tube.js';

// Use recipe coordinates for order. The collar projection curls both ends
// back, so sorting by screen X would shuffle the sequence on every layout change.
export function readingPasses(d,g,axis,reverse=false){
  const horizontal=axis==='row',groups=new Map();
  function add(p){
    const site=p.parent??p;
    const index=p.loop===undefined?(horizontal?site.row:site.col):(horizontal?d.rows:d.cols)+p.loop;
    if(!groups.has(index))groups.set(index,[]);
    groups.get(index).push(p);
  }
  for(const p of g.beads)add(p);
  for(const p of g.insets)add(p);
  for(const {a,b,tube} of g.links)if(tube)add({
    ...connector(a,b),tube:true,slot:d.link,row:(a.row+b.row)/2,col:(a.col+b.col)/2
  });
  return [...groups.entries()].sort(([a],[b])=>a-b).map(([,ps])=>{
    if(ps[0].loop===undefined)ps.sort((a,b)=>horizontal?a.col-b.col||a.row-b.row:a.row-b.row||a.col-b.col);
    return reverse?ps.reverse():ps;
  });
}

export function colorRuns(beads){
  const runs=[];
  for(const [i,p] of beads.entries()){
    const last=runs.at(-1);
    if(last&&last.slot===p.slot&&!!last.tube===!!p.tube)last.count++;
    else runs.push({slot:p.slot,tube:!!p.tube,start:i,count:1});
  }
  return runs;
}

export function passTitle(p,axis){
  if(!p)return '暂无珠子';
  if(p.loop!==undefined)return '回环 '+(p.loop+1);
  const n=(p.parent??p)[axis]+1;
  return Number.isInteger(n)?'第 '+n+(axis==='row'?' 行':' 列'):
    Math.floor(n)+'–'+Math.ceil(n)+(axis==='row'?' 行间':' 列间');
}

export function readMarkers(beads,step,run){
  if(!run)return '';
  const marks=beads.map((p,i)=>{
    const active=i>=run.start&&i<run.start+run.count;
    const style=' vector-effect="non-scaling-stroke" stroke="'+(active?'#ef5823':'currentColor')+'" stroke-width="'+(active?2:1)+'"';
    const width=p.length??p.scale??1,height=p.diameter??width;
    if(p.tube)return `<rect transform="translate(${p.x} ${p.y}) rotate(${p.angle*180/Math.PI})" x="${-width/2}" y="${-height/2}" width="${width}" height="${height}"${style}/>`;
    return `<circle cx="${p.x}" cy="${p.y}" r="${.54*width}"${style}/>`;
  });
  const {x,y}=beads[step];
  return `<g fill="none">${marks.join('')}</g><g transform="translate(${x} ${y})" data-focus>
    <circle r="11" fill="none" stroke="white" stroke-width="5"/><circle r="11" fill="none" stroke="#d73e15" stroke-width="2.5"/>
    <path d="M-6 -23H6L0 -14Z" fill="#d73e15" stroke="white"/></g>`;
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

import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
import {plaids,fromPlaid,yarns} from '../public/experience/plaid/hickman.js';
import {warpFaceUp} from '../public/experience/plaid/weave.js';
import {swatches} from '../public/experience/plaid/hickman-alignment.js';

const base=new URL('../public/assets/patterns/hickman/',import.meta.url);
const mod=(v,n)=>(v%n+n)%n;
const clamp=v=>Math.min(255,Math.max(0,Math.round(v)));
const channels=[0,1,2];
const triples=f=>channels.map(f);

// Interpolate between the photographed boundaries. Extend the two outer
// intervals to the edge of the crop rather than repeating a clipped band.
function axis(anchors,bands){
  const colors=bands.flatMap(b=>Array(b.width).fill(b.color));
  const thread=u=>{
    let j=2;
    while(j+2<anchors.length&&u>anchors[j])j+=2;
    const [a,i,b,k]=anchors.slice(j-2,j+2);
    return i+(u-a)*(k-i)/(b-a);
  };
  const key=i=>colors[mod(Math.floor(i),colors.length)];
  return {thread,key};
}

// The printed yarn names describe the recipe. Estimate the preview colours
// from the scan's marginal profiles, excluding the outer threads of each band.
function estimate(samples,axes){
  const mean=triples(k=>samples.reduce((s,p)=>s+p.rgb[k],0)/samples.length);
  return axes.map(({key,thread},d)=>{
    const stats=new Map();
    for(const {uv,rgb} of samples){
      const i=thread(uv[d]),hex=key(i);
      const item=stats.get(hex)??{sum:[0,0,0],weight:0};
      const w=key(i-.32)===key(i+.32)?1:.35;
      for(const k of channels)item.sum[k]+=w*rgb[k];
      item.weight+=w;
      stats.set(hex,item);
    }
    const fitted=new Map();
    for(const [hex,{sum,weight}] of stats){
      const dye=Buffer.from(hex.slice(1),'hex');
      fitted.set(hex,triples(k=>clamp(.84*(2*sum[k]/weight-mean[k])+.16*dye[k])));
    }
    return i=>fitted.get(key(i))??Buffer.from(key(i).slice(1),'hex');
  });
}

// Estimate small local displacements from overlapping windows on a coarse
// grid. Penalize large shifts so a stray fibre cannot move a neighbouring band.
function offsets(samples,axis,d,color,side){
  const steps=6,cell=side/steps;
  const {thread}=axis;
  const table=Array.from({length:700},(_,i)=>color(thread(i/2)));
  const field=Array.from({length:steps+1},(_,y)=>Array.from({length:steps+1},(_,x)=>{
    const patch=samples.filter(p=>Math.abs(p.x-x*cell)<cell&&Math.abs(p.y-y*cell)<cell);
    const mean=triples(k=>patch.reduce((s,p)=>s+p.rgb[k],0)/patch.length);
    let best=0,high=-Infinity;
    for(let shift=-7;shift<=7;shift++){
      let dot=0;
      for(const {uv,rgb} of patch){
        const dye=table[Math.round(uv[d]*2)+shift];
        for(const k of channels)dot+=(rgb[k]-mean[k])*dye[k];
      }
      const score=dot/patch.length-4*shift*shift;
      if(score>high){best=shift/2;high=score}
    }
    return best;
  }));
  return (x,y)=>{
    const u=x/cell,v=y/cell,i=Math.floor(u),j=Math.floor(v);
    const line=row=>row[i]+(row[i+1]-row[i])*(u-i);
    return line(field[j])*(1-v+j)+line(field[j+1])*(v-j);
  };
}

// Only sample the interior where the inverse stays on the fabric. Keep
// the two densities independent (some samples have much finer weft).
function straightAxis({thread},knots,origin,side,shear){
  const inset=Math.abs(shear)*side/2+4;
  const first=thread(origin+inset),last=thread(origin+side-inset);
  const direction=Math.sign(last-first);
  const start=direction*Math.ceil(direction*first);
  const end=direction*Math.floor(direction*last);
  const at=f=>start+(end-start)*f;
  function position(f){
    const t=at(f);
    let j=3;
    while(j+2<knots.length&&direction*(t-knots[j])>0)j+=2;
    const [a,i,b,k]=knots.slice(j-3,j+1);
    return a+(t-i)*(b-a)/(k-i)-origin;
  }
  return {at,position};
}

// Invert the measured shear and displacement field for each destination
// pixel. Interpolate once, directly from the original full-resolution scan.
async function rectify(file,output,grid,shifts,[left,top,side,sx,sy]){
  const {data,info:{width,height}}=await sharp(file).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
  const size=600,rgb=Buffer.alloc(size*size*3);
  const [cols,rows]=grid.map(axis=>Array.from({length:size},(_,i)=>axis.position((i+.5)/size)));
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
    const u=cols[col],v=rows[row];
    let x=u,y=v;
    for(let step=0;step<12;step++){
      const nextX=u-sx*(y-side/2)-shifts[0](x,y);
      const nextY=v-sy*(x-side/2)-shifts[1](x,y);
      const error=Math.max(Math.abs(x-nextX),Math.abs(y-nextY));
      x=nextX;y=nextY;
      if(error<.005)break;
      if(step===11)throw Error('贴样逆变换未收敛 '+file);
    }
    const px=(left+x)*width/315-.5,py=(top+y)*height/315-.5;
    const ix=Math.floor(px),iy=Math.floor(py),dx=px-ix,dy=py-iy;
    if(!(ix>=0&&iy>=0&&ix+1<width&&iy+1<height))throw Error('贴样采样越界 '+file);
    for(const k of channels){
      const a=(iy*width+ix)*3+k,b=a+width*3;
      rgb[(row*size+col)*3+k]=clamp((1-dy)*((1-dx)*data[a]+dx*data[a+3])+dy*((1-dx)*data[b]+dx*data[b+3]));
    }
  }
  await sharp(rgb,{raw:{width:size,height:size,channels:3}}).webp({quality:94}).toFile(output);
}

for(const row of plaids){
  if(process.argv.length>2&&!process.argv.slice(2).includes(row.key))continue;
  const {warp,weft,weave}=fromPlaid(row.preset);
  const [left,top,side,sx,sy,xKnots,yKnots]=swatches[row.key];
  // Bonnie Doon's attached sample has five navy groups on either side.
  // The workshop retains the four-group version of the written draft.
  const picks=row.number===10?['C7',...Array(4).fill('D6 A1'),'D6 A7',...Array(4).fill('D6 C1'),'D6']
    .join(' ').split(' ').map(s=>({color:yarns[s[0]][1],width:Number(s.slice(1))})):weft;
  const axes=[axis(xKnots,warp),axis(yKnots,picks)];
  const project=(x,y)=>[left+x+sx*(y-side/2),top+y+sy*(x-side/2)];
  const file=fileURLToPath(new URL('scan-'+row.key+'.jpg',base));
  const scan=await sharp(file).resize(630,630,{fit:'fill'}).removeAlpha().raw().toBuffer();
  const samples=[];
  for(let y=.25;y<side;y+=1)for(let x=.25;x<side;x+=1){
    const p=((top+y)*2-.5)*630+(left+x)*2-.5;
    samples.push({x,y,uv:project(x,y),rgb:triples(k=>scan[p*3+k])});
  }
  const dyes=estimate(samples,axes);
  const shifts=axes.map((a,d)=>offsets(samples,a,d,dyes[d],side));
  function locate(x,y){
    const [u,v]=project(x,y);
    return [axes[0].thread(u+shifts[0](x,y)),axes[1].thread(v+shifts[1](x,y))];
  }
  // Select the visible face and phase of the twill from the scan.
  let phase=0,sign=1,high=-Infinity;
  if(weave==='twill'||weave==='plain'){
    const points=samples.map(p=>[...locate(p.x,p.y).map(Math.floor),p.rgb]);
    for(const dir of [1,-1])for(let offset=0;offset<(weave==='plain'?2:4);offset++){
      let score=0;
      for(const [i,j,rgb] of points){
        const dye=warpFaceUp(weave,i+offset,dir*j)?dyes[0](i):dyes[1](j);
        for(const k of channels)score-=(rgb[k]-dye[k])**2;
      }
      if(score>high){phase=offset;sign=dir;high=score}
    }
  }
  const grid=[straightAxis(axes[0],xKnots,left,side,sx),straightAxis(axes[1],yKnots,top,side,sy)];
  await rectify(file,fileURLToPath(new URL('aligned-'+row.key+'.webp',base)),grid,shifts,swatches[row.key]);
  const size=1200,rgb=Buffer.alloc(size*size*3);
  const [cols,rows]=grid.map(axis=>Array.from({length:size},(_,i)=>axis.at((i+.5)/size)));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=cols[x],j=rows[y];
    const up=warpFaceUp(weave,mod(Math.floor(i)+phase,32),mod(sign*Math.floor(j),weave==='oxford'?54:32));
    const t=up?i:j,dye=dyes[up?0:1](t);
    const light=1.07-.22*(2*mod(t,1)-1)**2;
    for(const k of channels)rgb[(y*size+x)*3+k]=clamp(light*dye[k]);
  }
  await sharp(rgb,{raw:{width:size,height:size,channels:3}}).resize(600,600).webp({quality:94})
    .toFile(fileURLToPath(new URL(row.key+'.webp',base)));
}

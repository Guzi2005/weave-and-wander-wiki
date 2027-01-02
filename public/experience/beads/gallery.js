import {strandLayers,projectKnot,cordPoint,makePreset,PRESETS,strandLayout} from './model.js';
import {beadWidth} from './mesh.js';

export function galleryStrand(key){
  return key==='empty'?{length:19,beads:[],cord:{material:'elastic',diameter:1.8,opacity:1}}:makePreset(key);
}

// Measurements in millimetres. Leave the inside of each loop available to
// other pieces. Both the render and the hit path use this overhead projection.
function footprint(key){
  const design=galleryStrand(key);
  const discs=[];
  const paths=strandLayers(design).map(strand=>{
    const {radius,pixelsPerMm,positions}=strandLayout({...strand,mode:design.mode},{pitch:0});
    const path=Array.from({length:128},(_,i)=>{
      const p=cordPoint(i*Math.PI/64,0,design.mode);
      return {x:p.x*radius/pixelsPerMm,y:p.y*radius/pixelsPerMm,r:7};
    });
    discs.push(...path,...positions.map(({x,y},i)=>{
      const b=strand.beads[i];
      return {x:x/pixelsPerMm,y:y/pixelsPerMm,r:b.size*Math.max(1,beadWidth(b))/2+6};
    }));
    for(const [i,b] of strand.beads.entries())if(b.knot){
      const p=positions[i];
      for(const v of projectKnot(b,p,0,1))if(v.bead)
        discs.push({x:p.x/pixelsPerMm+v.x,y:p.y/pixelsPerMm+v.y,r:v.bead.size/2+6});
    }
    return path;
  });
  const w=Math.ceil(Math.max(...discs.map(p=>Math.abs(p.x)+p.r))/3)*2;
  const h=Math.ceil(Math.max(...discs.map(p=>Math.abs(p.y)+p.r))/3)*2;
  // A 3 mm occupancy grid keeps the search small even for a long necklace.
  const mask=new Uint8Array(w*h);
  for(const {x,y,r} of discs){
    for(let i=0;i<h;i++){
      const d=(i+.5-h/2)*3-y;
      if(Math.abs(d)>r)continue;
      const half=Math.sqrt(r*r-d*d);
      const left=Math.max(0,Math.floor((x-half)/3+w/2)),right=Math.ceil((x+half)/3+w/2);
      mask.fill(1,i*w+left,i*w+Math.min(w,right));
    }
  }
  return {key,path:paths[0],paths,mask,w,h};
}

let gallery;
export function presetWall(){
  if(gallery)return gallery;
  const pieces=PRESETS.map((_,i)=>footprint(String(i)));
  pieces.push(footprint('empty'));
  pieces.sort((a,b)=>b.h-a.h||b.w-a.w);
  const width=Math.max(128,...pieces.map(p=>p.w));
  const occupied=new Uint8Array(width*pieces.reduce((n,p)=>n+p.h,0));
  let height=0;
  for(const piece of pieces){
    const {w,h,mask}=piece,offsets=[];
    for(let i=0;i<mask.length;i++)if(mask[i])offsets.push(Math.floor(i/w)*width+i%w);
    search:for(let y=0;y<=height;y++){
      for(let x=height?0:Math.floor((width-w)/2);x<=width-w;x++){
        const base=y*width+x;
        let j=0;
        while(j<offsets.length&&!occupied[base+offsets[j]])j++;
        if(j!==offsets.length)continue;
        for(const offset of offsets)occupied[base+offset]=1;
        piece.x=(x+w/2)*3;piece.y=(y+h/2)*3;
        height=Math.max(height,y+h);
        break search;
      }
    }
  }
  gallery={width:width*3,height:height*3,pieces};
  return gallery;
}

export function galleryMarkup(){
  return '<div class="bead-presets">'+[...PRESETS.map(p=>p.name),'空白串线'].map((name,i)=>
    `<button data-bead-preset="${i===PRESETS.length?'empty':i}" aria-label="${name}">
      <canvas aria-hidden="true"></canvas><svg aria-hidden="true"><path fill="none" stroke="transparent"/></svg>
      <span>${name}</span></button>`).join('')+'</div>';
}

export function arrangeGallery(wall){
  if(wall.style.aspectRatio)return;
  const {width,height,pieces}=presetWall();
  wall.style.aspectRatio=width+'/'+height;
  // A long necklace can span more than a screen. Keep its name by the
  // hovered part, even if the first bead has scrolled out of view.
  wall.addEventListener('pointermove',event=>{
    const button=event.target.closest('[data-bead-preset]');
    if(!button||event.pointerType==='touch')return;
    const rect=button.getBoundingClientRect(),area=wall.getBoundingClientRect();
    const panel=wall.closest('.bead-panel-scroll').getBoundingClientRect();
    const label=button.lastElementChild,half=label.offsetWidth/2+1;
    const x=Math.max(area.left+half,Math.min(area.right-half,event.clientX));
    const y=Math.max(panel.top+18,area.top+12,event.clientY-12);
    label.style.left=x-rect.left+'px';
    label.style.bottom=rect.bottom-y+'px';
  });
  // The keyboard target sits on the first bead. The rest of the strand is
  // clickable along its centreline, leaving the openings transparent to input.
  for(const {key,path,paths,w,h,x,y} of pieces){
    const button=wall.querySelector('[data-bead-preset="'+key+'"]');
    const [canvas,svg]=button.children;
    const W=w*3,H=h*3,top=path[0].y,hit=22;
    canvas.width=W*3;canvas.height=H*3;
    Object.assign(button.style,{left:100*(x-hit/2)/width+'%',top:100*(y+top-hit/2)/height+'%',
      width:100*hit/width+'%',height:100*hit/height+'%'});
    for(const node of [canvas,svg])Object.assign(node.style,{left:50-W*50/hit+'%',top:50-(H/2+top)*100/hit+'%',
      width:W*100/hit+'%',height:H*100/hit+'%'});
    svg.setAttribute('viewBox',[-W/2,-H/2,W,H].join(' '));
    svg.firstElementChild.setAttribute('stroke-width',hit);
    svg.firstElementChild.setAttribute('d',paths.map(loop=>'M'+loop.filter((_,i)=>i%2===0).map(p=>p.x.toFixed(2)+' '+p.y.toFixed(2)).join('L')+'Z').join(' '));
    wall.append(button);
  }
}

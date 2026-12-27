import {strandLayout,cordPath} from './model.js';
import {cordStrokes,defaultCord} from './cord.js';

// Use the already shaded images as sprites while the pointer is captured.
// Trays, knots and pin marks still need their SVG clips and depth ordering.
export function orbitPreview(stage){
  const canvas=document.createElement('canvas');
  canvas.className='bead-orbit';
  canvas.setAttribute('aria-hidden','true');
  stage.append(canvas);
  const ctx=canvas.getContext('2d');
  const shade=document.createElement('canvas');
  shade.width=shade.height=64;
  const brush=shade.getContext('2d'),fade=brush.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'#291e185e');fade.addColorStop(1,'#291e1800');
  brush.fillStyle=fade;brush.fillRect(0,0,64,64);
  let cache;
  function clear(){
    stage.removeAttribute('data-orbit');
    cache=null;
  }
  function paint(layers,view){
    if(!ctx||view.track||view.pinApex||view.environment==='flat')return false;
    if(!cache){
      cache=layers.map(({svg,strand})=>{
        const sprites=[];
        for(const node of svg.querySelectorAll('[data-pose]')){
          const image=node.querySelector('.bead-art > image:only-child');
          if(!image)return null;
          sprites[+node.dataset.pose]={image,span:image.width.baseVal.value,angle:+node.dataset.tangent*Math.PI/180};
        }
        return sprites.length===strand.beads.length?sprites:null;
      });
      const w=stage.clientWidth,h=stage.clientHeight;
      if(!w||!h||cache.some(group=>!group)){clear();return false;}
      const density=Math.min(devicePixelRatio||1,2,Math.sqrt(2300000/(w*h)));
      canvas.width=Math.round(w*density);canvas.height=Math.round(h*density);
      ctx.imageSmoothingQuality='medium';
    }
    ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
    const cos=Math.cos(view.pitch);
    for(const [i,{strand,svg}] of layers.entries()){
      const box=svg.viewBox.baseVal,unit=canvas.width/box.width;
      const {positions,radius,pixelsPerMm}=strandLayout(strand,view);
      const path=new Path2D(cordPath(radius,view.pitch,view.mode,null,positions));
      ctx.setTransform(unit,0,0,unit,-box.x*unit,-box.y*unit);
      for(const {x,y,scale} of positions)ctx.drawImage(shade,x-10*scale,y-9*scale,27*scale,27*scale);
      const cord=strand.cord||defaultCord;
      ctx.globalAlpha=cord.opacity;
      for(const {width,color,dash} of cordStrokes(cord,pixelsPerMm)){
        ctx.lineWidth=width;ctx.strokeStyle=color;ctx.setLineDash(dash||[]);ctx.stroke(path);
      }
      ctx.globalAlpha=1;
      const order=positions.map((_,j)=>j).sort((a,b)=>positions[a].depth-positions[b].depth);
      for(const j of order){
        const {x,y,scale,angle}=positions[j],sprite=cache[i][j];
        if(!sprite){clear();return false;}
        const a=Math.atan2(Math.sin(angle)*cos,Math.cos(angle))-sprite.angle;
        const c=unit*scale*Math.cos(a),s=unit*scale*Math.sin(a);
        ctx.setTransform(c,s,-s,c,(x-box.x)*unit,(y-box.y)*unit);
        const {image,span}=sprite;
        ctx.drawImage(image,-span/2,-span/2,span,span);
      }
    }
    stage.setAttribute('data-orbit','');
    return true;
  }
  return {paint,clear};
}

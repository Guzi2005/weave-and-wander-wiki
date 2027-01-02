// Orthographic fashion flats. Local pattern coordinates stay in paper units.
// Each half of a folded sleeve and each side of a through panel uses the
// same UV print. No cloth simulation, reference photographs or cached poses.
import {groupOf} from './model.js';
import {bounds} from '../flat-cut/graph.js';

const has=(p,word)=>p.name.includes(word);
export function elevation(paper,back=false,lining=false){
  const pieces=paper.pieces;
  const outer=pieces.map((p,i)=>({p,i,b:bounds(p.points)})).filter(({p})=>!has(p,'里布'));
  const layer=outer.map(t=>{
    if(!lining)return t;
    const i=pieces.findIndex(p=>p.name===t.p.name+'里布');
    return i<0?t:{...t,i};
  });
  const flip=back?-1:1, view=back?'back':'front', forms=[];
  const sideOf=p=>p.place==='L'||p.name.startsWith('左')?-1:p.place==='R'||p.name.startsWith('右')?1:Math.sign(p.x);
  const body=layer.filter(({p})=>groupOf(p)==='面布'&&!/[腋侧]/.test(p.name)&&(p.place===view||has(p,'通幅')));
  for(const {p,i,b} of layer){
    const s=sideOf(p);
    const sleeve=p.place==='L'||p.place==='R';
    const folded=has(p,'通幅'),trim=groupOf(p)==='缘饰';
    if(!sleeve&&!folded&&(has(p,'腋')?has(p,back?'前':'后'):p.place!==view))continue;
    let points=p.points.map(([x,y])=>[x-b.x,y-b.y]);
    const limit=(axis,limit,increasing)=>{
      const result=[];
      for(let j=0;j<points.length;j++){
        const a=points[j],z=points[(j+1)%points.length],x=a[axis]-limit,y=z[axis]-limit;
        if(increasing?x>=0:x<=0)result.push(a);
        if(x*y<0)result.push(a.map((n,k)=>n+(z[k]-n)*x/(x-y)));
      }
      points=result;
    };
    let matrix,depthAt,order=trim?4:2;
    if(sleeve){
      // The sleeve starts at the outside shoulder of the matching body panel.
      const trunk=body.find(t=>sideOf(t.p)===s);
      let drop=0,shoulder=Math.abs(trunk?.p.x||0)+(trunk?.b.w||0)/2;
      if(trunk){
        const {p:q,b:d}=trunk;
        const start=q.points.filter(([x,y])=>y-d.y<=Math.min(5,d.h*.1)).map(([x])=>x-d.x);
        if(start.length&&!has(q,'通幅'))shoulder=d.w-(s<0?Math.min(...start):d.w-Math.max(...start));
        if(has(q,'前身')&&paper.atles)shoulder=32;
        if(!has(q,'通幅')){
          // Join each sleeve at the outside end of the shoulder seam.
          const seam=q.points.filter(([x])=>Math.abs(x-d.x-(s<0?d.w-shoulder:shoulder))<.01);
          if(seam.length)drop=Math.min(...seam.map(([,y])=>y-d.y));
        }
      }
      const half=b.w/2;
      limit(0,half,back);
      matrix=[0,back?1:-1,s*flip,0,s*flip*(shoulder+p.y),drop+(back?-half:half)];
      if(!trim)order=1;
      // Only the rectangular shirt blocks have a gathered sleeve edge.
      // Show the finished seam lengths in the flat, never trim the paper.
      if(!trim&&trunk&&/[前后]片$/.test(trunk.p.name)&&p.points.length===7&&trunk.p.points[3]){
        const join=trunk.p.points[3][1]-trunk.b.y-drop;
        const band=layer.find(o=>o.p.place===p.place&&has(o.p,'袖口'));
        const end=band?band.b.w/2:half;
        const underarm=Math.max(0,Math.min(b.h*.8,p.points[3][1]-b.y));
        if(join>0&&b.h>0){
          depthAt=v=>{
            const t=Math.min(1,Math.max(0,(v-underarm)/(b.h-underarm)));
            const ease=t*t*(3-2*t);
            return join+(end-join)*ease+Math.max(0,half-Math.max(join,end))*.4*Math.sin(Math.PI*t);
          };
          const edge=Array.from({length:49},(_,j)=>{
            const v=b.h*j/48;
            return [half+(back?1:-1)*depthAt(v),v];
          });
          points=[[half,0],...edge,[half,b.h]];
        }
      }
    }else if(folded){
      limit(1,b.h/2,!back);
      matrix=[flip,0,0,flip,flip*(p.x-b.w/2),-flip*b.h/2];
    }else if(has(p,'襟缘')&&paper.atles){
      const gap=paper.atles.cut.opening/100;
      matrix=[flip,0,-flip*s*3.4*gap/b.h,1,flip*(s*7.6*gap-(s<0?b.w:0)),0];
    }else{
      let x=p.x-b.w/2;
      if(has(p,'前身')&&paper.atles)x=s<0?-32:32-b.w;
      if(has(p,'腋')){
        // The gusset sits at the armhole. Its assembly-space origin on the
        // mannequin is unrelated to the seam position in the flat drawing.
        const trunk=body.find(t=>sideOf(t.p)===s);
        if(trunk&&trunk.p.points[3]){
          const [u,v]=trunk.p.points[3];
          const edge=trunk.p.x-trunk.b.w/2+u-trunk.b.x;
          if(has(p,'后腋'))matrix=[s<0?flip:-flip,0,0,-1,flip*(edge+s*b.w),v-trunk.b.y+b.h];
          else matrix=[s<0?-flip:flip,0,0,1,flip*edge,v-trunk.b.y];
          order=3;
        }
      }
      matrix??=[flip,0,0,1,x*flip,p.y];
    }
    if(points.length<3)continue;
    const [a,bx,c,d,e,f]=matrix;
    const outline=points.map(([x,y])=>[a*x+c*y+e,bx*x+d*y+f]);
    forms.push({i,matrix,outline,order,depthAt});
  }
  const extent=forms.length?bounds(forms.flatMap(f=>f.outline)):{x:0,y:0,w:0,h:0};
  return {forms:forms.sort((a,b)=>a.order-b.order),extent,back};
}

export function drawDesign(ctx,w,h,doc,desk,view,layer,selection=[],focus=-1){
  const both=view==='both',g=doc.paper,inside=layer==='里布';
  const sides=both?[false,true]:[view==='back'];
  const panels=sides.map(back=>elevation(g,back,inside)),hit=[];
  const vertical=both&&w<h*1.18;
  const pw=both&&!vertical?w/2:w,ph=vertical?h/2:h;
  const k=Math.min(...panels.filter(p=>p.forms.length).flatMap(({extent:b})=>[(pw-38)/b.w,(ph-66)/b.h]));
  const ink='#332f30';
  for(const [j,{forms,extent:b,back}] of panels.entries()){
    const cx=(vertical?0:j*pw)+pw/2,cy=(vertical?j*ph:0)+ph/2-8;
    if(!forms.length){
      ctx.fillStyle=ink;ctx.textAlign='center';ctx.fillText('此面未设裁片',cx,cy);continue;
    }
    const x=cx-(b.x+b.w/2)*k,y=cy-(b.y+b.h/2)*k;
    const screen=new DOMMatrix([k,0,0,k,x,y]);
    const draw=(i,path,matrix,selected,depthAt)=>{
      ctx.save();ctx.clip(path);
      const box=desk.boxes[i],m=screen.multiply(new DOMMatrix(matrix));
      ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
      const img=desk.prints[i];
      if(depthAt){
        // Map each weft row to the seam-to-seam width, centred on the fold.
        // A small overlap avoids hairline gaps at non-integral screen scales.
        const step=box.h/img.height;
        for(let row=0;row<img.height;row++){
          const depth=depthAt((row+.5)*step);
          ctx.drawImage(img,0,row,img.width,1,box.w/2-depth,row*step,depth*2,step+.4/k);
        }
      }else ctx.drawImage(img,0,0,box.w,box.h);
      ctx.restore();
      ctx.save();ctx.strokeStyle=ink+'91';ctx.lineWidth=.85;ctx.stroke(path);
      if(selected){
        ctx.strokeStyle='#fcf6da';ctx.lineWidth=3;ctx.stroke(path);
        ctx.strokeStyle='#344771';ctx.lineWidth=i===focus?1.75:1.2;
        if(i!==focus)ctx.setLineDash([4,3]);ctx.stroke(path);
      }
      ctx.restore();
      const inverse=m.inverse();
      const toPaper=(x,y)=>{
        const u=inverse.a*x+inverse.c*y+inverse.e,v=inverse.b*x+inverse.d*y+inverse.f;
        return [depthAt?box.w/2+(u-box.w/2)*box.w/(depthAt(v)*2):u,v];
      };
      hit.unshift({path,i,scale:k,toPaper});
    };
    if(!back&&g.atles){
      const opening=g.atles.cut.opening/100;
      for(const s of [-1,1]){
        const i=g.pieces.findIndex(p=>p.name===(s<0?'左':'右')+'后身里布');
        if(i<0)continue;
        const path=new Path2D(),box=desk.boxes[i];
        path.moveTo(x,y);path.lineTo(x+k*s*7.6*opening,y);
        path.lineTo(x+k*s*4.2*opening,y+box.h*k);path.lineTo(x,y+box.h*k);path.closePath();
        draw(i,path,[1,0,0,1,s<0?-box.w:0,0],false);
      }
    }
    for(const {i,matrix,outline,depthAt} of forms){
      const path=new Path2D();
      for(const [u,v] of outline)path.lineTo(x+k*u,y+k*v);
      path.closePath();
      draw(i,path,matrix,selection.includes(i),depthAt);
    }
    if(both){
      ctx.save();ctx.font='13px '+(getComputedStyle(document.documentElement).getPropertyValue('--sans')||'sans-serif');ctx.fillStyle='#6b6862';ctx.textAlign='center';
      ctx.fillText(back?'背面':'正面',cx,cy+k*b.h/2+24);ctx.restore();
    }
  }
  return hit;
}

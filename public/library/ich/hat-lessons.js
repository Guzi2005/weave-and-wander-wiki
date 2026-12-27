import {lesson} from '../../experience/knots/lesson.js';
import {recipe} from '../../experience/knots/routes.js';
import {weave,paint} from '../../experience/knots/weave.js';

// Display a progressively longer interval on either side of the fold.
// Keep the same crossing IDs throughout instead of renumbering intersections.
export function buttonLesson(el,id){
  const s=recipe(id),g=weave(s),l=g.lines[0],points=l.points;
  const cloth=id==='sampin';
  const pivot=cloth?l.len/2:points.reduce((a,b)=>a[1]<b[1]?a:b)[2];
  const stages=cloth?lesson(g,s):[
    [.13,.12,'对折，留出顶环。'],
    [.18,.61,'蓝股绕圈，压在红股上。'],
    [.21,.76,'翻转蓝圈，再搭过红股。'],
    [.49,.76,'红股从蓝股下绕入，压二、挑一、压一。'],
    [.49,.85,'提起蓝端，绕向结心。'],
    [.49,1,'蓝端从下方回穿中央孔。'],
    [1,1,'红股从蓝股下绕向顶部，从同一孔穿出。'],
    [1,1,'沿两股逐段收余量，理齐两脚。']
  ];
  return el('div',{class:'ap-card-grid'},stages.map(([a,b,caption],i)=>{
    const canvas=el('canvas',{width:360,height:360,'aria-label':caption});
    canvas.style.cssText='display:block;width:100%;height:auto';
    const ctx=canvas.getContext('2d'),lo=cloth?a*l.len:pivot*(1-a),hi=cloth?b*l.len:pivot+(l.len-pivot)*b;
    const visible=d=>d>=lo&&d<=hi;
    const part=points.filter(p=>visible(p[2]));
    if(cloth){
      const at=d=>{
        let n=1;
        while(n<points.length-1&&points[n][2]<d)n++;
        const a=points[n-1],b=points[n],t=(d-a[2])/(b[2]-a[2]||1);
        return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),d];
      };
      part.unshift(at(lo));part.push(at(pivot),at(hi));part.sort((a,b)=>a[2]-b[2]);
    }
    const cuts=g.cuts.filter(c=>c.pair.every(h=>visible(h.d)));
    ctx.setTransform(1.04,0,0,1.04,180,166);
    const lines=[{...l,points:part.filter(p=>p[2]<=pivot),color:'#bb3533'},
      {...l,points:part.filter(p=>p[2]>=pivot),color:'#24608b'}];
    if(!cloth&&i===1){
      // Show the untwisted loop before the standing part is flipped across it.
      const top=lines[1].points[0].slice(0,2);
      const loop=weave({...s,paths:[{points:[top,[46,-72],[36,5],[-82,1],[-109,-61],[-45,-88],[72,44]],radius:35}]});
      lines[1].points=loop.lines[0].points;
      cuts.length=0;
      for(const c of loop.cuts)cuts.push({...c,pair:c.pair.map(h=>({...h,line:1}))});
    }
    const mapped=!cloth&&i===1?cuts:cuts.map(c=>({...c,pair:c.pair.map(h=>({...h,line:h.d>pivot?1:0}))}));
    paint(ctx,{lines,cuts:mapped},{...s,diameter:8},'#fbfaf4');
    for(const [x,y] of [part[0],lines[1].points.at(-1)]){
      ctx.fillStyle='#1d6764';ctx.beginPath();ctx.arc(x,y,6,0,7);ctx.fill();
    }
    const image=i===stages.length-1?el('img',{src:'/experience/knots/'+id+'-finished.webp',alt:caption,width:360,height:360,style:'width:100%;height:auto'}):canvas;
    return el('a',{class:'ap-card',href:'#/experience/knots?preset='+id},[image,el('span',{text:(i+1)+'　'+caption})]);
  }));
}

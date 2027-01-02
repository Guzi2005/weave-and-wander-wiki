import {canvas,repeatSize,tile} from './fabric.js';

// Registration points in the 1000 × 693 source photographs. Independent cloth
// origins at joins keep the columns vertical through the sleeve panels.
import {baseCut,baseAlign} from './settings.js';
export {baseCut,baseAlign,cuts,align} from './settings.js';
export function frameDims(p){
  return {hem:10+650*p.length/100,edge:160+105*p.flare/100,reach:495*p.sleeve/100,
    depth:121*p.cuff/100,gap:t=>(38-17*t)*p.opening/100,trim:14*p.binding/100};
}
export function flat(p,back=false,cut=baseCut,shift=baseAlign,res=1,cloth=tile(p),registration){
  const result=canvas(1000*res,693*res),c=result.getContext('2d');
  c.scale(res,res);c.translate(500,0);
  const {hem,edge,reach,depth,gap,trim}=frameDims(cut),[w,h]=repeatSize(p);
  const pattern=c.createPattern(cloth,'repeat');
  const cuff=p.key==='chapan'?c.createPattern(registration?.cuff??tile(p,cloth.width,'cuff'),'repeat'):pattern;
  const sleeve=p.key==='chapan'?c.createPattern(registration?.sleeve??tile(p,cloth.width,'sleeve'),'repeat'):pattern;
  function fill(points,x,y,angle=0,scale=1,paint=pattern,dir,kind){
    c.save();c.beginPath();for(const [a,b] of points)c.lineTo(a,b);c.closePath();c.clip();
    if(kind)registration?.adjust(c,back,dir,kind);
    c.translate(x,y);c.rotate(angle);c.translate(-scale*w/2,0);c.scale(scale*w/cloth.width,h/cloth.height);
    c.fillStyle=paint;
    if(registration)c.fill();
    else c.fillRect(-12*cloth.width,-6*cloth.height,24*cloth.width,12*cloth.height);
    c.restore();
  }
  function bind(x,y,X,Y){
    const d=Math.hypot(X-x,Y-y);
    c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x));c.fillStyle='#432c26';c.fillRect(-1,-trim/2,d+2,trim);
    c.strokeStyle='#bc9576';c.lineWidth=trim*.058;
    for(const side of [-1,1]){
      c.beginPath();c.moveTo(0,side*trim*.4);c.lineTo(d,side*trim*.4);c.stroke();
      c.beginPath();for(let i=0;i<=d;i++)c.lineTo(i,side*(.14+.17*Math.sin(i*6/trim))*trim);c.stroke();
    }
    c.restore();
  }
  if(!back){
    c.fillStyle='#54252a';c.fillRect(-gap(0)-5,10,2*gap(0)+10,hem-10);
    fill([[-60,10],[60,10],[60,99],[-60,99]],1,-78);
  }
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    const start=back?0:gap(0),end=back?0:gap(1);
    fill([[start,10],[161,10],[161,hem],[end,hem]],back?(-24*s+shift.back*s-1):(96+shift.front+(s<0?-1:3)),back?(s<0?34:19):(s<0?19:10),0,1,pattern,s,'身');
    fill([[160,171],[edge,hem-15],[160,hem]],169+shift.side,3,-Math.atan2(edge-160,hem-171)*1.45,.96,pattern,s,'侧摆');
    fill([[159,10],[reach,10],[reach,10+depth],[160,174]],(back?204:s<0?198:207)+shift.arm,back?-8:(s<0?40:30),p.key==='chapan'?.035:0,1.02,sleeve,s,'袖');
    const band=p.key==='chapan'?89:120;
    fill([[reach-band,10],[reach,10],[reach,10+depth],[reach-band,10+depth+12]],reach-38+shift.arm,p.key==='chapan'?0:-412,.10,1.21,cuff,s,'袖');
    bind(reach-trim/2,10,reach-trim/2,10+depth);
    bind(end,hem,160,hem);bind(160,hem,edge,hem-15);
    if(!back)bind(start+trim/2,10,end+trim/2,hem);
    else bind(0,12,40,10);
    c.restore();
  }
  return result;
}

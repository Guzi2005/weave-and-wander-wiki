import { componentDrawing } from './structure.js';
import { BEAD_RAMPS as ramps, CUT_YARN_SAMPLES, cutYarnProfile, YARN_SAMPLES, svgBead, braidSvg } from './model.js';

const inks = ['#d96755','#e5b45b','#609c90','#6387ba'];
const dot = (x,y,r=3,c=inks[0]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const path = (d,c=inks[2],w=1.6) => `<path d="${d}" stroke="${c}" fill="none" stroke-width="${w}" stroke-linecap="round"/>`;
function diagram(d) {
  if (d.agPomArrange) return (d.agPomArrange==='paired'?dot(5,-3,9,inks[1]):'')+dot(-2,1,9);
  if (d.agBranchCount || d.agCorners) {
    const n = +(d.agBranchCount ?? 2);
    return '<path fill="#609c90" d="M0 -14L8 -7 0 0 -8 -7Z"/>' + Array.from({length:n},(_,i)=>{
      const x = (i-(n-1)/2)*10;
      return path(`M${d.agCorners==='sides'?Math.sign(x)*8+' -7':'0 0'}L${x} 6v6`,inks[1])+dot(x,11);
    }).join('');
  }
  if (d.agArms || d.agPomPlace || d.agPomMode || d.agSided) {
    const n = +d.agArms || 4;
    const points = Array.from({length:n},(_,i)=>[12*Math.sin(i*2*Math.PI/n),-12*Math.cos(i*2*Math.PI/n)]);
    const bands = [1,.66,.32].map((s,i)=>`<polygon points="${points.map(p=>p.map(x=>x*s).join(',')).join(' ')}" fill="${inks[[2,1,3][i]]}"/>`).join('');
    if (d.agSided==='single') return bands+path('M0 -14V14M-14 0H14','#b78150',2.5);
    return bands+points.map(([x,y],i)=>{
      if (d.agArms) return path(`M${x} ${y}l${x*.18} ${y*.18}`,inks[1]);
      if (!d.agPomMode && !['all',i%2?'sides':'vertical'].includes(d.agPomPlace)) return '';
      return dot(x,y,3.5,inks[d.agPomMode==='custom'?i:d.agPomMode==='axis'?i%2:0]);
    }).join('');
  }
  const field = d.agNodeField || d.agCordField;
  if (field==='shape'||field==='beadShape') {
    if (d.val==='facet') return '<polygon points="-6,-11 6,-11 12,0 6,11 -6,11 -12,0" fill="#609c90"/>';
    return svgBead(0,0,19,d.val,inks[2],'glass');
  }
  const style = d.agCordStyle || (field==='style' && ['single','braided'].includes(d.val) ? d.val : '');
  if (style==='braided') return braidSvg([[-7,13],[-10,-4],[-8,-10],[-4,-13],[0,-14],[4,-13],[8,-10],[10,-4],[7,13]],5,inks[2],inks[1],2.35);
  if (style) return path('M-4 13Q-14 -12 0 -12Q14 -12 4 13',inks[2],3) +
    (style==='single'?'':Array.from({length:6},(_,i)=>[-1,1].map(sign=>dot(sign*(4+3*Math.sin(i*.63)),i*4-8,style==='beaded'?2.6:1.5,inks[1])).join('')).join(''));
  return '';
}

// Small orthographic material studies. The sphere uses a diffuse normal field,
// individual fibres and a material-specific grazing colour.
export function sample(kind) {
  const canvas = document.createElement('canvas');
  canvas.width=canvas.height=96;
  const c=canvas.getContext('2d');
  let seed=39;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const cut = CUT_YARN_SAMPLES[kind];
  if (cut) {
    const { width, count, trim } = cutYarnProfile(1.5, cut.yarnThickness, cut.density, cut.fluff);
    c.translate(48, 48);
    c.lineWidth = width * 24;
    c.lineCap = 'round';
    for (let i = 0; i < count / 2; i++) {
      const z = i * 2 / count;
      const reach = 36 * Math.sqrt(1 - z*z) * (1 + trim * Math.sin(i * 41.77));
      const x = reach * Math.cos(i * 2.4), y = reach * Math.sin(i * 2.4);
      c.strokeStyle = `hsl(348 65% ${40 + 15*z - .36*(x+y) + 8*rand()}%)`;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(x, y);
      c.stroke();
    }
    return canvas;
  }
  const yarn=YARN_SAMPLES[kind];
  if (yarn) {
    c.translate(48,48);c.rotate(-.55);
    for (let i=-1;i<=1;i++) {
      const y=i*23;
      const g=c.createLinearGradient(0,y-12,0,y+12);
      ['#8b3347','#f9978a','#ce5760','#752635'].forEach((v,j)=>g.addColorStop(j/3,v));
      c.fillStyle=g;c.beginPath();c.roundRect(-37,y-12,74,24,11);c.fill();
      c.lineWidth=1.3;
      for(let j=0;j<200;j++) {
        const a=rand()*60-30,b=y+rand()*20-10;
        c.strokeStyle=rand()>.5?'#ffd7b957':'#64103440';
        c.beginPath();c.moveTo(a,b);c.lineTo(a+7,b+yarn.twist*8+(rand()-.5)*yarn.fuzzLength*26);c.stroke();
      }
    }
    return canvas;
  }
  const ramp=ramps[kind] || ['#601634','#bf3157','#fa6774','#ffabb0'];
  const g=c.createRadialGradient(34,29,1,48,48,38);
  [...ramp].reverse().forEach((v,i)=>g.addColorStop([0,.32,.74,1][i],v));
  c.fillStyle=g;c.beginPath();c.arc(48,48,38,0,Math.PI*2);c.fill();
  if (ramps[kind]) {
    c.clip();
    if (kind==='wood') for(let i=0;i<12;i++){
      c.strokeStyle='#63291466';c.beginPath();c.ellipse(14,14,i*5+8,i*8+9,-.6,0,Math.PI*2);c.stroke();
    }
    if (['gold','silver','glass','pearl'].includes(kind)) {
      const sheen=c.createLinearGradient(0,10,24,86);
      ['#ffffff00','#ffffff88','#22151422','#ffffff00','#ffffff60'].forEach((v,i)=>sheen.addColorStop(i/4,v));
      c.fillStyle=sheen;c.fillRect(0,0,96,96);
    }
  } else {
    const length=({yarn:13,flocked:4,velvet:1,'短密绒':4,'细平绒':2,'蓬松长绒':10})[kind] || 3;
    c.lineCap='round';c.lineWidth=kind==='yarn'?4:1.4;
    for (let i=0;i<1700;i++) {
      const t=rand()*Math.PI*2,r=Math.sqrt(rand())*37,x=Math.cos(t)*r,y=Math.sin(t)*r;
      c.strokeStyle=rand()>.5+(x+y)/130?'#ffc7ae60':'#570a304a';
      c.beginPath();c.moveTo(48+x,48+y);c.lineTo(48+x+length*(x/65+rand()-.5),48+y+length*(y/65+rand()-.5));c.stroke();
    }
  }
  return canvas;
}

export function illustrateChoices(body, makeNode, eye) {
  const toggles = {
    'cord.ring':path('M-6 14L0 -3 6 14')+'<circle cy="-7" r="6" stroke="#e5b45b" stroke-width="3" fill="none"/>',
    'eye.doubleLayer':'<path fill="#609c90" d="M-10 -10H10V10H-10Z"/><path fill="#e5b45b" d="M0 -14L14 0 0 14 -14 0Z"/>',
    accentCenter:dot(-12,0,3)+dot(0,0,7,inks[1])+dot(12,0,3),
    paired:diagram({agPomArrange:'paired'}),
  };
  for (const input of body.querySelectorAll('.ag-toggle input')) {
    const icon=toggles[input.dataset.ag || input.dataset.agNodeCheck];
    if (icon) input.parentElement.insertAdjacentHTML('afterbegin',`<svg viewBox="-17 -17 34 34" width="28" height="28" aria-hidden="true">${icon}</svg>`);
  }
  for(const button of body.querySelectorAll('button')) {
    const d=button.dataset;
    const drawing=diagram(d);
    const material=d.agYarn || d.agPomStyle || (d.agPile || ['material','beadMaterial','style'].includes(d.agNodeField || d.agCordField) ? d.val : '');
    if(d.agAddNode) button.insertAdjacentHTML('afterbegin',componentDrawing(makeNode(d.agAddNode),eye));
    else if(drawing) button.insertAdjacentHTML('afterbegin',`<svg viewBox="-17 -17 34 34" aria-hidden="true">${drawing}</svg>`);
    else if(material) button.prepend(sample(material));
    else continue;
    button.classList.add('ag-choice');
    button.parentElement.classList.add('ag-choices');
  }
}

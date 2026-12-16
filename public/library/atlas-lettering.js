import names from './atlas-names.json' with {type:'json'};
import countries from './country-names.json' with {type:'json'};

export function labelName(data,language){
  const {region:id,iso,division}=data;
  const zh=data.mapLabel||data.name.split(' · ')[0];
  if(language==='zh')return zh;
  const country=countries[iso];
  const english=country?.en||names.en[id]||data.english;
  const local=data.nativeName||names.native[id]||Object.values(country?.local||{})[0];
  if(language==='native'&&division==='china')return zh;
  return language==='native'?local||english||zh:english||local||zh;
}

// Search a low-resolution silhouette for a continuous strip of land.
// The three parallel samples reserve clearance above and below the baseline.
const angles=[0,-16,16,-32,32,-48,48].map(degrees=>{
  const a=degrees*Math.PI/180;
  return {degrees,c:Math.cos(a),s:Math.sin(a)};
});
export function findLabelBand(width,height,inside,minWidth,clearance=8){
  let best=null;
  const radius=Math.hypot(width,height)/2;
  const step=Math.max(2,radius/165);
  for(const {degrees,c,s} of angles){
    const range=(height*c+width*Math.abs(s))/2;
    for(let y=-range+clearance+1;y<range-clearance;y+=step*1.5){
      const cx=width/2-y*s,cy=height/2+y*c;
      let run=0;
      for(let x=-radius;x<=radius;x+=step){
        const px=cx+x*c,py=cy+x*s;
        if(!inside(px,py)||!inside(px-clearance*s,py+clearance*c)||!inside(px+clearance*s,py-clearance*c)){
          run=0;
          continue;
        }
        run+=step;
        if(run<minWidth)continue;
        const mid=x-(run-step)/2;
        const score=run*(1-Math.abs(degrees)*.004)-Math.hypot(mid,y)*.50;
        if(!best||score>best.score)best={x:cx+mid*c,y:cy+mid*s,degrees,run,score};
      }
    }
  }
  return best;
}

let serial=0;
export function atlasLettering(svg,node){
  const labels=node('g',{class:'av-lettering','aria-hidden':'true','pointer-events':'none'});
  svg.append(labels);
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const shapes=new WeakMap();
  const prefix='av-name-'+(++serial)+'-';
  let lastScale=0;
  function layout(paths,[x,y,w,h],scale,margin,obstacles,language){
    lastScale=scale;
    const result=document.createDocumentFragment();
    // Each layout pass receives either the world background or a division layer.
    const countriesOnly=/^world-\d{3}$/.test(paths[0]?.dataset.region);
    labels.classList.toggle('av-country-names',countriesOnly);
    const font='16px '+getComputedStyle(labels).fontFamily;
    const taken=[...obstacles];
    // Give larger countries priority when several names compete for space.
    const candidates=Array.from(paths,path=>({path,b:path.getBBox()}));
    if(countriesOnly)candidates.sort((a,b)=>b.b.width*b.b.height-a.b.width*a.b.height);
    for(const {path,b} of candidates){
      const name=labelName(path.dataset,language);
      if(!name)continue;
      const count=Array.from(name).length;
      const cjk=/[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}]/u.test(name);
      ctx.font=font;
      const em=ctx.measureText(name).width/16;
      // Keep the middle of the label on land. Permit up to ten pixels
      // of overhang at each end, capped at 20% for short names.
      const minimum=countriesOnly?Math.max(16,em*9,em*15-20):Math.max(36,em*(cjk?12:13)+7);
      const left=Math.max(margin,(b.x-x)*scale),top=Math.max(5,(b.y-y)*scale);
      const width=Math.min(w*scale-5,(b.x+b.width-x)*scale)-left;
      const height=Math.min(h*scale-5,(b.y+b.height-y)*scale)-top;
      if(width<minimum*.65||height<(countriesOnly?11:20)||width*height<minimum*(countriesOnly?14:35))continue;
      const step=Math.max(2,width/240,height/150);
      canvas.width=Math.ceil(width/step);
      canvas.height=Math.ceil(height/step);
      ctx.setTransform(scale/step,0,0,scale/step,(-x*scale-left)/step,(-y*scale-top)/step);
      if(!shapes.has(path))shapes.set(path,new Path2D(path.getAttribute('d')));
      ctx.fill(shapes.get(path),'evenodd');
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      const stride=canvas.width;
      const inside=(u,v)=>u>=0&&v>=0&&u<width&&v<height&&
        pixels[4*(Math.floor(v/step)*stride+Math.floor(u/step))+3]>190;
      const band=findLabelBand(width,height,inside,minimum,countriesOnly?4:8);
      if(!band)continue;
      const cx=left+band.x,cy=top+band.y,angle=band.degrees*Math.PI/180;
      const size=countriesOnly?15:Math.min(20,Math.max(cjk?12:13,band.run/(em*(cjk?2.1:1.55))));
      const gap=Math.max(0,Math.min(size*(cjk ? .52 : .12),(band.run*.78-em*size)/Math.max(1,count-1)));
      const span=em*size+(count-1)*gap;
      const dx=(span*Math.cos(angle)+size*Math.abs(Math.sin(angle)))/2+3;
      const dy=(span*Math.abs(Math.sin(angle))+size*Math.cos(angle))/2+4;
      if(countriesOnly&&(cx-dx<margin||cx+dx>w*scale||cy-dy<0||cy+dy>h*scale))continue;
      if(taken.some(r=>cx+dx>r.left&&cx-dx<r.right&&cy+dy>r.top&&cy-dy<r.bottom))continue;
      taken.push({left:cx-dx,right:cx+dx,top:cy-dy,bottom:cy+dy});
      const group=node('g',{transform:`translate(${x+cx/scale} ${y+cy/scale}) scale(${1/scale}) rotate(${band.degrees})`});
      const id=prefix+taken.length,half=span/2+gap+6,rise=Math.min(span*.034,6);
      const curve=node('path',{id,fill:'none',stroke:'none',d:`M${-half} ${rise/2} Q0 ${-rise*1.5} ${half} ${rise/2}`});
      const text=node('text',{'text-anchor':'middle','font-size':size,'letter-spacing':gap,dy:size*.36});
      const line=node('textPath',{href:'#'+id,startOffset:half+gap/2});
      line.textContent=name;
      text.append(line);
      group.append(curve,text);result.append(group);
    }
    labels.replaceChildren(result);
  }
  function clear(){
    labels.replaceChildren();
    lastScale=0;
  }
  function limitScale(scale){
    if(lastScale&&(scale>lastScale*1.35||scale<lastScale*.72))clear();
  }
  return {layout,clear,limitScale};
}

import {paintPixel,pixelSvg} from '../pattern/pixels.js';
import {unitLayers} from '../pattern/unit.js';
import {paletteInk} from './palettes.js';
import {discLayers,overlapDiscs} from './circle-overlap.js';
import {arrowLayers} from './arrow.js';
import {patterns,japaneseLayers} from './japanese.js';
import {active,warpCanvas,warpSvg} from './warp.js';
import {interlace,curlLayers,centerLayers} from './interlace.js';
import {divisions} from './corners.js';
import {curveSites,customLayer} from './curve.js';
import {motifStamps as stamps} from './stamps.js';
import {domain,vertex,edgeKnots,compose,point} from './symmetry.js';
import {cats,specimen,printLayers} from './collection.js';
import {chain,parsePattern,ruleSettings,scopeAt} from './recipe.js';

const paths={
  bud:[
    'M-5 83Q-13 45 -4 17C-30 4 -61 22 -66 -25L-42 -20L-59 -61L-22 -47L0 -88L18 -51L47 -69L42 -33L67 -38Q66 -1 3 18L3 80Z',
    'M-3 69Q-69 67 -85 16Q-28 8 -3 69M0 54Q18 11 81 5Q71 49 0 54',
    'M-44 -33Q-10 -33 0 2Q10 -35 41 -43Q33 -7 0 8Q-33 5 -44 -33M-11 -43A11 11 0 1 0 11 -43A11 11 0 1 0 -11 -43',
    'M5 52Q28 27 67 15Q26 34 5 52M-8 65Q-32 44 -70 26Z'
  ],
  leaf:[
    'M-65 75Q-12 46 -29 18C-87 -62 14 -100 83 -67Q43 -49 47 -9C52 46 7 30 -7 42L-60 85Z',
    'M-6 42Q-32 -37 55 -60Q-21 -21 -6 42M-28 55Q39 5 82 45Q40 84 -28 55',
    'M-40 60Q-102 34 -66 -24Q-60 9 -36 14Z M0 5Q33 -34 31 -6Q24 6 0 5'
  ],
  diamond:[
    'M0 -98L94 0L0 98L-94 0Z','M0 -73L71 0L0 73L-71 0Z',
    'M0 -54L15 -15L50 0L15 15L0 54L-15 15L-50 0L-15 -15Z','M0 -18L18 0L0 18L-18 0Z'
  ],
  petal:['M0 -94C28 -36 70 -19 66 23C62 103 -62 103 -66 23C-70 -19 -25 -33 0 -94Z',
    'M-7 -45Q-7 6 38 29Q-42 101 -7 -45','M0 22a13 13 0 1 0 0 26a13 13 0 1 0 0 -26'],
  cross:['M-26 -88H26V-26H88V26H26V88H-26V26H-88V-26H-26Z','M-13 -72H13V-13H72V13H13V72H-13V13H-72V-13H-13Z','M0 -30L30 0L0 30L-30 0Z'],
  flag:['M-55 80V-81H-39V80ZM-36 -81L83 -42L-36 5Z','M-29 18H37L-29 60Z']
};
function star(count,r,inner){
  return Array.from({length:count*2},(_,i)=>{
    const a=i*Math.PI/count,s=i%2?inner:r;
    return (i?'L':'M')+round(s*Math.sin(a))+' '+round(-s*Math.cos(a));
  }).join('')+'Z';
}
function round(n){return Math.round(n*100000)/100000}
paths.star=[star(8,98,61),star(8,78,37),star(4,43,17),star(4,13,9)];
export function artwork(n){
  if(Object.hasOwn(patterns,n.kind))return shapes(n).map(layer=>layer.path);
  if(['unit','custom','arrow','interlace','curl','disc','core'].includes(n.kind)||stamps[n.kind])return shapes(n).map(layer=>layer.path);
  return paths[n.kind];
}
export function shapes(n,paletteSize=0){
  if(n.kind==='unit'){
    const ratio=n.unit.h/n.unit.w/n.unitAspect;
    const w=200/Math.max(1,ratio),h=200*Math.min(1,ratio);
    return unitLayers(n.unit,w,h,-w/2,-h/2);
  }
  let layers;
  // Keep the stamp's parts separate. Even-odd winding only applies inside each part.
  if(Object.hasOwn(patterns,n.kind))layers=japaneseLayers(n);
  else if(n.kind==='arrow')layers=arrowLayers(n);
  else if(n.kind==='interlace')layers=interlace(n);
  else if(n.kind==='curl')layers=curlLayers(n);
  else if(n.kind==='disc')layers=discLayers(n);
  else if(n.kind==='core')layers=centerLayers(n);
  else if(stamps[n.kind]){
    const {paths,chart}=stamps[n.kind];
    // Older five-colour recipes store any remaining inks on the chart itself.
    layers=paths.map((path,i)=>({path,slot:!chart?1:(i<4||i+1<paletteSize)?i+1:chart.palette[i+1],even:!chart&&!stamps[n.kind].nonzero}));
  }
  else if(n.kind==='custom'){
    const layer=customLayer(n);
    layers=layer.extra?[layer,{path:layer.extra,slot:1}]:[layer];
  }else if(specimen(n.kind))layers=printLayers(n);
  else{
    layers=paths[n.kind].map((path,i)=>({path,slot:i+1}));
    if(n.part!==undefined)layers=[layers[n.part]];
  }
  if(n.scope?.instanceInk)layers=layers.map(layer=>layer.slot===1?{...layer,slot:n.scope.instanceInk}:layer);
  return n.local?layers.map(layer=>({...layer,slot:n.local[layer.slot]??layer.slot})):layers;
}
// Keep all four silhouettes inside the launcher's hexagonal crop.
export function catIcon(){
  const art=printLayers({kind:cats.kind}).map(({slot,path})=>`<path fill="${cats.palette[slot]}" d="${path}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-150 -150 300 300"><defs><clipPath id="oct"><path d="M-62-150H62L150-62V62L62 150H-62L-150 62V-62Z"/></clipPath></defs><g clip-path="url(#oct)"><rect x="-150" y="-150" width="300" height="300" fill="${cats.palette[0]}"/><g transform="scale(1.12 .87)">${art}</g></g></svg>`;
}
export function motifIcon(kind,points){
  const layers=shapes({kind,points});
  const art=layers.map(({slot,path,even})=>`<path ${even?'fill-rule="evenodd"':''} fill="${slot?'currentColor':'var(--paper)'}" opacity="${[1,1,.62,.83,.5][slot]??1}" d="${path}"/>`).join('');
  return `<svg viewBox="-105 -105 210 210" aria-hidden="true">${art}</svg>`;
}
function transform(n,angle=n.angle,x=n.x,y=n.y){
  const a=Math.PI*angle/180,c=Math.cos(a)*n.size/100,s=Math.sin(a)*n.size/100,k=n.flip?-1:1;
  return [c*k,s*k,-s,c,x,y];
}
export function instances(recipe,stopAt,root,motion,tile){
  const {byId,tiles}=chain(recipe),list=[];
  let single=false;
  function walk(id,m,opacity=1,inherited){
    const scoped=byId.get(id).scope;
    const style=scoped?{...inherited,...scoped}:inherited;
    if(scoped?.local&&inherited?.local)style.local=scoped.local.map(i=>inherited.local[i]??i);
    const n=byId.get(id);
    const t=motion?.(id)??1;
    if(n.id===stopAt||n.op==='motif'){
      const source=n.op==='motif'&&style?{...n,local:style.local,scope:style}:n;
      if(n.kind==='curl'&&style?.petal){
        source.twist=style.petal.twist??source.twist;
        source.curve=style.petal.curve??source.curve;
      }
      if(t>0)list.push(motion?{n:source,m,opacity:opacity*t}:{n:source,m});
      return;
    }
    if(n.op==='merge'){
      walk(n.inputs[0],m,opacity,style);
      if(single&&n.infill)return;
      const shifted=t===1||byId.get(n.inputs[1]).catIndex!==undefined?m:compose(m,[1,0,0,1,18*(1-t),0]);
      walk(n.inputs[1],shifted,opacity*(.65+.35*t),style);return;
    }
    if(n.op==='pose'){
      // The first branch moves the seed. Further copies enter on their own cue.
      if(n.catIndex>0&&t===0)return;
      if(n.catIndex>0)opacity*=Math.min(1,t*5);
      const a=t===1?transform(n):transform({...n,size:100+(n.size-100)*t,flip:false},n.angle*t,n.x*t,n.y*t);
      if(t!==1&&n.flip){a[0]*=1-2*t;a[1]*=1-2*t}
      walk(n.inputs[0],compose(m,a),opacity,style);return;
    }
    // Local-space transforms are composed after the repeat transform. Keep
    // inheritance for all untouched properties and all nested siblings.
    function copy(i,a,alpha){
      const v=n.overrides?.[i];
      let branch=style;
      if(v){
        const delta=transform({size:v.scale??100},v.turn??0,v.x??0,v.y??0);
        delta[0]*=(v.stretch??100)/100;delta[1]*=(v.stretch??100)/100;
        a=compose(a,delta);
        if(v.color)branch={...style,instanceInk:v.color};
        if(byId.get(n.inputs[0]).kind==='curl'&&(v.twist!==undefined||v.curve!==undefined))branch={...branch,petal:v};
      }
      walk(n.inputs[0],compose(m,a),alpha,branch);
    }
    if(n.op==='path'){
      curveSites(n).forEach((site,i)=>{
        const k=Math.min(1,Math.max(0,t*n.copies-i));
        if(!k&&i)return;
        const a=transform(site,site.angle,site.x,site.y);
        if(site.flipY){a[2]*=-1;a[3]*=-1}
        copy(i,a,opacity*(i?k:1));
      });
      return;
    }
    if(n.op==='scatter'){
      const input=byId.get(n.inputs[0]);
      // Only the little square wraps at the repeat boundary. Keep a single
      // editable anchor even where the print straddles two or four cells.
      const extent=input.kind==='dots'&&input.part===5?13*n.size*input.detail/10000:0;
      const offsets=v=>Math.abs(v)+extent>100?[v,v-200*Math.sign(v)]:[v];
      n.points.forEach(([u,v],i)=>{
        const k=t===1?1:Math.min(1,Math.max(0,t*2-i/n.points.length));
        if(!k&&i)return;
        for(const x of offsets(u*100))for(const y of offsets(v*100)){
          const a=transform(n,0,x*k,y*k);
          copy(i,a,opacity*(i?k:1));
        }
      });
      return;
    }
    const start=list.length;
    for(let i=0;i<n.copies;i++){
      const k=t===1?1:Math.min(1,Math.max(0,t*n.copies-i));
      if(!k&&i)continue;
      const a=n.angle*Math.min(1,t*n.copies)+360*(i?i-1+k:0)/n.copies;
      const distance=n.distance*Math.min(1,t*n.copies);
      copy(i,transform(n,n.fixed?0:a,Math.sin(a*Math.PI/180)*distance,-Math.cos(a*Math.PI/180)*distance),opacity*(i?k:1));
    }
    if(byId.get(n.inputs[0]).kind==='disc')overlapDiscs(list,start,n);
  }
  function start(id,owner){
    single=owner?.single&&owner.rule==='p1';
    const v=owner&&ruleSettings(owner);
    walk(id,v?transform({...v,size:v.scale}):[1,0,0,1,0,0]);
  }
  if(root)start(root,tile);
  else for(const owner of tiles)start(owner.inputs[0],owner);
  return list;
}
export function outline(d,tile){
  const path=['M'+d.edges[0].p.map(round).join(' ')];
  for(const [i,e] of d.edges.entries()){
    const knots=edgeKnots(d,tile.edges,i);
    const v=k=>vertex(e,k.t,k.bend,d.radius);
    // Midpoint quadratic splines preserve reversed paired edges exactly.
    if(knots[0]?.smooth)path.push('L'+v(knots[0]).map((x,i)=>round((x+e.p[i])/2)).join(' '));
    knots.forEach((k,j)=>{
      const p=v(k),q=j+1<knots.length?v(knots[j+1]):e.q;
      if(!k.smooth)path.push('L'+p.map(round).join(' '));
      else path.push('Q'+p.map(round).join(' ')+' '+p.map((x,i)=>round((x+q[i])/2)).join(' '));
      if(!k.smooth&&knots[j+1]?.smooth)path.push('L'+p.map((x,i)=>round((x+q[i])/2)).join(' '));
    });
    path.push('L'+e.q.map(round).join(' '));
  }
  return path.join('')+'Z';
}
export function layout(recipe,node,parent){
  const {plane,byId}=chain(recipe),tile=node||plane;
  const scope=parent?{...parent,...tile.scope}:scopeAt(recipe,tile.id);
  const {color,fabric}=scope;
  if(tile.op==='stitch'){
    const width=tile.period,height=width*tile.aspect/100,vertical=tile.axis==='y';
    const children=tile.inputs.map(id=>layout(recipe,byId.get(id),scope));
    const ratio=tile.ratio/100,edge=(1-ratio)/(tile.frame?2:1);
    const sections=[];
    function section(index,start,size,mirror=false){
      const repeat=index?tile.repeatB:tile.repeatA;
      const [x,y,w,h]=vertical?[0,start*height,width,size*height]:[start*width,0,size*width,height];
      sections.push({index,x,y,w,h,nx:vertical?repeat:1,ny:vertical?1:repeat,mirror});
    }
    if(tile.axis==='z'){
      for(const index of [0,1]){
        const repeat=index?tile.repeatB:tile.repeatA;
        sections.push({index,x:0,y:0,w:width,h:height,nx:repeat,ny:repeat,
          alpha:index?(tile.muted?0:(tile.opacity??100)/100):1});
      }
      return {width,height,tile,color,fabric,children,sections,stride:1,d:domain('p1')};
    }
    if(tile.frame)section(1,0,edge,true);
    section(0,tile.frame?edge:0,ratio);
    section(1,1-edge,edge);
    return {width,height,tile,color,fabric,children,sections,stride:1,d:domain(vertical&&children.every(c=>c.d.band)?'f1':'p1')};
  }
  const settings=ruleSettings(tile),d=domain(tile.rule,settings.brick,settings.corners),pieces=instances(recipe,null,tile.inputs[0],null,tile);
  const gcd=(a,b)=>b?gcd(b,a%b):a;
  const period=tile.period*(d.width||1);
  // Alternate full rows or columns of plain tiles. Preserve a whole two-step
  // cycle in exports, including any independent palette cycle.
  const stagger=tile.rule==='p1'&&!settings.brick&&!settings.corners&&!tile.edges.length?(tile.stagger||0)/100:0;
  const rows=stagger&&!tile.columns?2:1;
  const stride=[color,...pieces.map(({n})=>n.scope?.color)].reduce((a,c)=>
    c?.step?a*c.cycle/gcd(a,c.cycle):a,stagger&&tile.columns?2:d.rise?divisions/gcd(divisions,Math.abs(d.rise)):1);
  const {gapX,gapY}=ruleSettings(tile);
  const pitchX=1+gapX/100,pitchY=d.band?1:1+gapY/100;
  const width=period*stride*pitchX,height=rows*period*d.h*tile.aspect/100*pitchY;
  const contour=outline(d,tile);
  const tileArt=pieces.map(({n,m})=>({paths:shapes(n,(n.scope?.color||color).palette.length),ink:n.ink,color:n.scope?.color||color,fabric:n.scope?.fabric||fabric,m:compose([d.radius/100,0,0,d.radius/100,...d.s],m)}));
  return {width,height,d,tile,period,rows,stagger,color,fabric,contour,tileArt,stride,pitchX,pitchY,mixed:tileArt.some(a=>a.fabric!==fabric)};
}
// Emit one exact horizontal colour period. Neighbours crossing the crop are
// repeated on the opposite side, including the half-row of a triangular grid.
export function cellPhase({tile,color,d},index,col,ink=color){
  const phase=((col*ink.step+index)%ink.cycle+ink.cycle)%ink.cycle;
  const v=tile.settings?.[tile.rule];
  if(!v)return phase;
  const [a,b,c,e]=d.group[index];
  if(a*e-b*c<0)return (phase+v.mirrorInk)%Math.max(1,ink.palette.length-1);
  const order=Number(tile.rule[1])||2;
  const turn=Math.round(Math.atan2(b,a)*order/(2*Math.PI));
  return (phase+(turn+order)%order*v.turnInk)%Math.max(1,ink.palette.length-1);
}
// Spread centres without scaling rotated or mirrored art.
export function spaced(spec,m){
  const {pitchX,pitchY,d}=spec;
  const [x,y]=point(m,d.s);
  return [m[0],m[1],m[2],m[3],m[4]+x*(pitchX-1),m[5]+y*(pitchY-1)];
}
function cells(spec,draw){
  const {stride,d,pitchX,pitchY,stagger,rows:span}=spec;
  if(spec.tile.single&&d.id==='p1'){
    draw(spaced(spec,d.group[0]),cellPhase(spec,0,0),0,0);
    return;
  }
  const reach=Math.max(...d.edges.map(e=>Math.hypot(e.p[0]-d.s[0],e.p[1]-d.s[1])))+d.radius*.5+.03;
  const cols=Math.ceil(reach/pitchX),rows=d.band?0:Math.ceil(reach/(pitchY*d.h));
  // A moving neighbour centre can cross either boundary. Keep its original
  // column index for the colour phase and include its translated copies.
  const xs=d.group.map(m=>Math.floor(point(m,d.s)[0]));
  const extra=span-1;
  const first=-cols-extra-Math.max(0,...xs),last=stride+cols+extra-Math.min(0,...xs);
  for(let col=first;col<last;col++)for(let row=-rows;row<rows+span;row++){
    d.group.forEach((m,index)=>{
      const [x,y]=point(m,d.s);
      const offset=col*(d.rise||0)/divisions+(spec.tile.columns&&col%2?stagger:0);
      const left=col+(span===2&&row%2?stagger:0);
      const shift=(row+offset-Math.floor(y/d.h+offset+1e-8))*d.h;
      if((left+x)*pitchX< -reach||(left+x-stride)*pitchX>reach||(shift+y)*pitchY< -reach||(shift+y-span*d.h)*pitchY>reach)return;
      const phase=cellPhase(spec,index,col);
      draw(spaced(spec,compose([1,0,0,1,left,shift],m)),phase,index,col);
    });
  }
}
export function ground(color,phase){
  return color.palette[color.alternate&&phase%2?color.palette.length-1:0];
}
export const layerInk=paletteInk;
const matrix=m=>'matrix('+m.map(round).join(' ')+')';
function weave(f){
  const dark='#16140e',light='#fffbed';
  if(f.kind==='linen')return [[dark,'M0 0V8M4 0V8'],[light,'M0 2H8M0 6H8']];
  if(f.kind==='twill')return [[dark,'M-1 1L1 -1M-1 5L5 -1M-1 9L9 -1M3 9L9 3M7 9L9 7'],[light,'M-1 3L3 -1M-1 7L7 -1M1 9L9 1M5 9L9 5']];
  if(f.kind==='silk')return [[light,'M0 1H8M0 2H8M0 4H8'],[dark,'M0 7H8']];
  return [];
}
export function patternDefs(spec,id='tile',transparent=false,standalone=false){
  if(!spec.children&&active(spec.fabric)){
    const flat={...spec,fabric:{...spec.fabric,kasuri:0,ribs:0}};
    return warpSvg(spec,id,patternDefs(flat,id+'base',transparent),standalone,transparent);
  }
  const {width,height,d,contour,tile,tileArt,color,fabric}=spec,p=color.palette;
  if(spec.sections){
    const defs=spec.children.map((child,i)=>patternDefs(child,id+'s'+i,transparent||tile.axis==='z'&&i===1)).join('');
    const panels=spec.sections.map(({index,x,y,w,h,nx,ny,mirror,alpha=1})=>{
      const child=spec.children[index],mx=mirror&&tile.axis==='x',my=mirror&&tile.axis==='y';
      const rotate=tile.axis==='x'&&child.d.band;
      const sx=rotate?h/(child.width*ny):w/(child.width*nx),sy=rotate?w/child.height:h/(child.height*ny);
      if(rotate)return `<rect transform="translate(${x+(mx?0:w)} ${y}) rotate(90) scale(${sx} ${mx?-sy:sy})" width="${child.width*ny}" height="${child.height}" fill="url(#${id}s${index})"/>`;
      return `<rect opacity="${alpha}" transform="translate(${x+(mx?w:0)} ${y+(my?h:0)}) scale(${mx?-sx:sx} ${my?-sy:sy})" width="${child.width*nx}" height="${child.height*ny}" fill="url(#${id}s${index})"/>`;
    }).join('');
    return defs+`<defs><pattern id="${id}" width="${width}" height="${height}" patternUnits="userSpaceOnUse">${transparent?'':`<rect width="${width}" height="${height}" fill="${p[0]}"/>`}${panels}</pattern></defs>`;
  }
  const textures=new Map(),units=new Map();
  function texture(f,scale=1){
    if(f.kind==='paper'||!f.amount)return '';
    const key=[f.kind,f.amount,f.grain,scale].join('/');
    if(!textures.has(key)){
      const name=id+'grain'+textures.size;
      const w=width/Math.max(1,Math.round(width/(f.grain*2)))/scale,h=height/Math.max(1,Math.round(height/(f.grain*2)))/scale;
      const lines=weave(f).map(([stroke,path])=>`<path stroke="${stroke}" d="${path}"/>`).join('');
      textures.set(key,{name,svg:`<pattern id="${name}" width="${w}" height="${h}" viewBox="0 0 8 8" preserveAspectRatio="none" patternUnits="userSpaceOnUse">${lines}</pattern>`});
    }
    return `fill="url(#${textures.get(key).name})" opacity="${f.amount/130}"`;
  }
  let backgrounds='',content='';
  cells(spec,(m,phase,index,col)=>{
    const phases=tileArt.map(a=>cellPhase(spec,index,col,a.color));
    const key=[phase,...phases].join(',');
    if(!units.has(key)){
      const name=id+'u'+units.size,fill=ground(color,phase);
      const bg=spec.mixed&&texture(fabric,spec.period);
      const layers=tileArt.map((a,i)=>{
        const k=phases[i],base=ground(a.color,k);
        const grain=(transparent||spec.mixed)&&texture(a.fabric,spec.period*Math.hypot(a.m[0],a.m[1]));
        const paths=a.paths.map(({path,slot,clip,even,pixel},j)=>{
          if(transparent&&slot===0&&a.color===color)return '';
          const ink=layerInk(a.color.palette,slot,a.ink,k,base);
          const art=pixel?pixelSvg(pixel):`<path d="${path}" fill="${ink}"/>`+(grain?`<path d="${path}" ${grain}/>`:'');
          const key=name+'c'+i+'_'+j;
          if(clip)return `<clipPath id="${key}"><path d="${clip}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${key})"${even?' fill-rule="evenodd"':''}>${art}</g>`;
          return even?`<g fill-rule="evenodd">${art}</g>`:art;
        }).join('');
        return `<g transform="${matrix(a.m)}">${paths}</g>`;
      }).join('');
      const print=d.reflect?`<clipPath id="${name}half"><path d="${d.half}"/></clipPath><g id="${name}seed" clip-path="url(#${name}half)">${layers}</g><use href="#${name}seed" transform="${matrix(d.reflect)}"/>`:layers;
      units.set(key,{name,svg:`<g id="${name}bg"><path d="${contour}" fill="${fill}" stroke="${fill}" stroke-width="0.003"/>
        ${bg?`<path d="${contour}" ${bg}/>`:''}</g><g id="${name}"><g clip-path="url(#${id}clip)">${print}</g>
        ${tile.line?`<path d="${contour}" stroke="${paletteInk(p,3)}" stroke-linejoin="round" stroke-width="${tile.line/250}" fill="none"/>`:''}</g>`});
    }
    if(!transparent)backgrounds+=`<use href="#${units.get(key).name}bg" transform="${matrix(m)}"/>`;
    content+=`<use href="#${units.get(key).name}" transform="${matrix(m)}"/>`;
  });
  const grain=!transparent&&!spec.mixed&&texture(fabric);
  const defs=`<defs><clipPath id="${id}clip"><path d="${contour}"/></clipPath>
    ${[...textures.values(),...units.values()].map(v=>v.svg).join('')}
  </defs>`;
  const art=`${transparent?'':`<rect width="${width}" height="${height}" fill="${p[0]}"/>`}<g transform="scale(${spec.period} ${spec.period*tile.aspect/100})">${backgrounds}${content}</g>${grain?`<rect width="${width}" height="${height}" ${grain}/>`:''}`;
  return standalone?defs+art:defs+`<defs><pattern id="${id}" width="${width}" height="${height}" patternUnits="userSpaceOnUse">${art}</pattern></defs>`;
}
export function patternSvg(input,count=1){
  const spec=layout(parsePattern(input)),w=spec.width*count,h=spec.height*(spec.d.band?1:count);
  if(spec.tile.single&&count===1)return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${patternDefs(spec,'tile',false,true)}</svg>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${patternDefs(spec)}<rect width="${w}" height="${h}" fill="url(#tile)"/></svg>`;
}
const brushes=new Map();
export function grainFill(ctx,f,path,scale=1,sy=scale,even=false){
  if(f.kind==='paper'||!f.amount)return;
  if(!brushes.has(f.kind)){
    const grain=document.createElement('canvas');grain.width=grain.height=24;
    const brush=grain.getContext('2d');brush.scale(3,3);
    for(const [stroke,line] of weave(f)){brush.strokeStyle=stroke;brush.stroke(new Path2D(line))}
    brushes.set(f.kind,grain);
  }
  const pat=ctx.createPattern(brushes.get(f.kind),'repeat');
  pat.setTransform(new DOMMatrix().scale(f.grain/12/scale,f.grain/12/sy));
  ctx.save();ctx.globalAlpha*=f.amount/130;ctx.fillStyle=pat;ctx.fill(path,even?'evenodd':'nonzero');ctx.restore();
}
// Reflect only the decorated half. The cloth and outer stroke belong to the whole tile.
export function printHalves(ctx,d,paint){
  if(!d.reflect)return paint(false);
  const clip=new Path2D(d.half);
  for(const reflected of [false,true]){
    ctx.save();
    if(reflected)ctx.transform(...d.reflect);
    ctx.clip(clip);paint(reflected);ctx.restore();
  }
}
// Playback composites the stationary cloth and transparent motif separately.
export function drawRepeat(ctx,spec,w,h,layer='all'){
  if(!spec.children&&active(spec.fabric)&&layer!=='ground'){
    const source=document.createElement('canvas');source.width=w;source.height=h;
    drawRepeat(source.getContext('2d'),{...spec,fabric:{...spec.fabric,kasuri:0,ribs:0}},w,h,layer);
    ctx.save();warpCanvas(ctx.canvas,source,spec.fabric);ctx.restore();return;
  }
  const paintGround=layer!=='art',paintArt=layer!=='ground';
  if(spec.sections){
    const {tile}=spec;
    const images=spec.children.map((c,index)=>{
      const a=spec.sections.find(s=>s.index===index);
      if(tile.axis==='z'&&index===1&&(!paintArt||!a.alpha))return null;
      return tileCanvas(c,Math.min(2,Math.max(a.w*w/spec.width/c.width/a.nx,a.h*h/spec.height/c.height/a.ny)),tile.axis==='z'&&index===1?'art':layer);
    });
    ctx.save();
    if(paintGround){ctx.fillStyle=spec.color.palette[0];ctx.fillRect(0,0,w,h)}
    ctx.scale(w/spec.width,h/spec.height);
    for(const {index,x,y,w:width,h:height,nx,ny,mirror,alpha=1} of spec.sections){
      if(!images[index])continue;
      const mx=mirror&&spec.tile.axis==='x',my=mirror&&spec.tile.axis==='y',img=images[index];
      if(spec.tile.axis==='x'&&spec.children[index].d.band){
        ctx.save();ctx.translate(x+(mx?0:width),y);ctx.rotate(Math.PI/2);
        ctx.scale(height/(ny*img.width),(mx?-1:1)*width/img.height);
        ctx.fillStyle=ctx.createPattern(img,'repeat');ctx.fillRect(0,0,ny*img.width,img.height);ctx.restore();
        continue;
      }
      ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x+(mx?width:0),y+(my?height:0));
      ctx.scale((mx?-1:1)*width/(nx*img.width),(my?-1:1)*height/(ny*img.height));
      ctx.fillStyle=ctx.createPattern(img,'repeat');ctx.fillRect(0,0,nx*img.width,ny*img.height);ctx.restore();
    }
    ctx.restore();return;
  }
  const {stride,d,color,tile,fabric,contour,tileArt}=spec,p=color.palette,path=new Path2D(contour);
  const art=paintArt&&tileArt.map(a=>({...a,paths:a.paths.map(({slot,path,clip,even,pixel})=>({slot,pixel,path:new Path2D(path),clip:clip&&new Path2D(clip),even}))}));
  ctx.save();
  if(paintGround){ctx.fillStyle=p[0];ctx.fillRect(0,0,w,h)}
  ctx.scale(w/(stride*spec.pitchX),h/(spec.rows*d.h*spec.pitchY));ctx.lineJoin='round';
  // Paint grounds first so a negative gap cannot erase the previous motif.
  if(paintGround)cells(spec,(m,phase)=>{
    ctx.save();ctx.transform(...m);
    ctx.fillStyle=ctx.strokeStyle=ground(color,phase);
    ctx.lineWidth=.003;ctx.fill(path);ctx.stroke(path);
    if(spec.mixed)grainFill(ctx,fabric,path,spec.period);
    ctx.restore();
  });
  if(paintArt)cells(spec,(m,phase,index,col)=>{
    ctx.save();ctx.transform(...m);ctx.clip(path);
    printHalves(ctx,d,()=>{
    for(const a of art){
      ctx.save();ctx.transform(...a.m);
      const k=cellPhase(spec,index,col,a.color),base=ground(a.color,k);
      for(const {slot,path,clip,even,pixel} of a.paths){
        if(!paintGround&&slot===0&&a.color===color){
          ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fill(path);ctx.restore();
          continue;
        }
        if(clip){ctx.save();ctx.clip(clip,'evenodd')}
        if(pixel){paintPixel(ctx,pixel);if(clip)ctx.restore();continue}
        ctx.fillStyle=layerInk(a.color.palette,slot,a.ink,k,base);ctx.fill(path,even?'evenodd':'nonzero');
        if(spec.mixed)grainFill(ctx,a.fabric,path,spec.period*Math.hypot(a.m[0],a.m[1]),undefined,even);
        if(clip)ctx.restore();
      }
      ctx.restore();
    }
    });
    ctx.restore();
  });
  if(paintGround&&tile.line)cells(spec,m=>{
    ctx.save();ctx.transform(...m);
    ctx.strokeStyle=paletteInk(p,3);ctx.lineWidth=tile.line/250;ctx.stroke(path);ctx.restore();
  });
  ctx.restore();
  if(spec.mixed||fabric.kind==='paper'||!fabric.amount)return;
  const cover=new Path2D();cover.rect(0,0,w,h);
  const scale=(size,pixels)=>fabric.grain*2*Math.max(1,Math.round(size/(fabric.grain*2)))/pixels;
  ctx.save();
  if(!paintGround)ctx.globalCompositeOperation='source-atop';
  grainFill(ctx,fabric,cover,scale(spec.width,w),scale(spec.height,h));
  ctx.restore();
}
// Evaluate a branch in isolation, before downstream transforms and finishing.
export function previewNodes(host,recipe){
  const {byId,plane}=chain(recipe);
  const images=new Map();
  for(const canvas of host.querySelectorAll('canvas[data-preview]')){
    const n=byId.get(canvas.dataset.preview),ctx=canvas.getContext('2d');
    const {color,fabric}=scopeAt(recipe,n.id),palette=color.palette;
    const w=canvas.width,h=canvas.height;
    ctx.fillStyle=palette[0];ctx.fillRect(0,0,w,h);
    if(['motif','pose','merge','radial','scatter','path'].includes(n.op)){
      // Magnify tiny source stamps only. Downstream nodes retain unit scale.
      const [span,centerY]=n.op==='motif'&&(
        n.kind==='dots'&&({2:[52,-27],3:[60,-33],4:[20,0],5:[40,0]})[n.part]||
        n.kind==='vine'&&[2,3].includes(n.part)&&[14,0]
      )||[220,0];
      ctx.save();ctx.translate(w/2,h/2);ctx.scale(h/span,h/span);ctx.translate(0,-centerY);
      if(canvas.closest('.ss-dye-picker')){
        ctx.scale(100/n.size,100/n.size);ctx.translate(-n.x,-n.y);
      }
      for(const {n:source,m} of instances(recipe,null,n.id)){
        ctx.save();ctx.transform(...m);
        for(const {path,slot,clip,even,pixel} of shapes(source)){
          const p=source.scope?.color?.palette||palette,shape=new Path2D(path);
          ctx.fillStyle=layerInk(p,slot,source.ink,0,p[0]);
          if(clip){ctx.save();ctx.clip(new Path2D(clip),'evenodd')}
          if(pixel){paintPixel(ctx,pixel);if(clip)ctx.restore();continue}
          ctx.fill(shape,even?'evenodd':'nonzero');grainFill(ctx,source.scope?.fabric||fabric,shape,1,1,even);
          if(clip)ctx.restore();
        }
        ctx.restore();
      }
      ctx.restore();
    }else{
      const target=n.op==='out'?plane:n,key=target.id;
      if(!images.has(key)){
        const spec=layout(recipe,target);
        images.set(key,tileCanvas(spec,Math.min(2,320/Math.max(spec.width,spec.height))));
      }
      const image=images.get(key),scale=h/image.height;
      if(target.single){
        const k=Math.min(w/image.width,scale);
        ctx.drawImage(image,(w-image.width*k)/2,(h-image.height*k)/2,image.width*k,image.height*k);
        continue;
      }
      ctx.save();ctx.scale(scale,scale);ctx.fillStyle=ctx.createPattern(image,'repeat');
      ctx.fillRect(0,0,w/scale,h/scale);ctx.restore();
    }
  }
}
export function tileCanvas(spec,scale=2,layer='all'){
  const c=document.createElement('canvas');
  // Long oblique repeats need more columns, not a lower sampling rate.
  const limit=spec.d.rise?8192:2304;
  scale=Math.min(scale,limit/Math.max(spec.width,spec.height),2304/Math.sqrt(spec.width*spec.height));
  c.width=Math.ceil(spec.width*scale);c.height=Math.ceil(spec.height*scale);
  drawRepeat(c.getContext('2d'),spec,c.width,c.height,layer);return c;
}

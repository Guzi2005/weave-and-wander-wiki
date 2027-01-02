import {boardRenderer,boardSpec,boards,sampleLayout} from './board.js';
import {boardPoint,onTrack,rimClip,trackClips,clippedGroup,hiddenCord} from './recess.js';
import {cordDrawing,parseCord} from './cord.js';
import {SHIBAZI,knotParts} from './shibazi.js';
import {SPRING_DESIGNS} from './spring.js';
import {FROST_PRESETS} from './frosted.js';
import {beadWidth} from './mesh.js';
import {beadSupport} from './render.js';
import {beadStamp, PITCH} from './facets.js';
import {glassParams} from './lighting.js';
import {AINU_NECKLACE,AINU_BRACELET} from './necklace-ainu.js';
import {SIMUNA_STRANDS} from './necklace-simuna.js';
import {SAM_NECKLACE} from './necklace-sam.js';
import {SEED_NECKLACE} from './necklace-seeds.js';
import {COWRIE_COLOR} from '../../library/cowrie.js';
import {hasOrganicSurface,organicShadow} from './organic.js';
import {SHAPES,MATERIALS,MAX_SIZE,MIN_SIZE,GEM_KEYS,parseBead} from './recipe.js';
export {SHAPES,MATERIALS,MAX_SIZE,MIN_SIZE,GEM_KEYS,parseBead};
export const MAX_BEADS = 256;
export const MAX_LAYERS = 8;
export const MAX_LENGTH = 500;
export const MIN_LENGTH = 3;

const samples = [
  ['青瓷','round','ceramic','#6eaaa1',9], ['朱砂','facet','stone','#c65d46',10],
  ['砂金','disc','metal','#d8ab60',8], ['月白','oval','glass','#e5e1cd',8],
  ['胡桃','tube','wood','#9f7054',8], ['孔雀石','round','stone','#42776d',10],
  ['蜜蜡','oval','amber','#d39b4c',9], ['夜蓝','tube','ceramic','#4d6480',8],
  ['金珀','nugget','amber','#d59437',11],['巴洛克珍珠','baroque','pearl','#f0e4cf',10],
  ['丁香花瓣','pip','glass','#b493b9',9],['湖蓝扁豆','lentil','glass','#589994',9],
  ['海贝','cowrie','ceramic',COWRIE_COLOR,11],
  ['捷克花珠','czechFlower','glass','#c58085',11],['捷克小鸟','czechBird','glass','#70a8ae',12],
  ['赤陶','round','earthenware','#b9775a',9],
  ['深褐种子','seed','wood','#3d2618',10,{seedShape:.55,hilum:.30,boundary:0,gloss:.46,second:'#191310',seed:18421,variation:.12}],
  ['红黑双色种子','seed','wood','#b1231c',7,{form:{id:'base-seed',length:.5,depth:1,taper:0},seedShape:.20,hilum:.50,boundary:.34,gloss:.78,second:'#191310',seed:18422,variation:.08}],
];
export const BEAD_SAMPLES = samples.map(([name,shape,material,color,size,extra])=>({name,bead:{shape,material,color,size,...(extra??{})}}));
// Samples are independent recipes; applying one never edits the catalogue.
const classicRecipes=[
  ['石榴石','facet','stone','#853b50',7,{clarity:.48,marrow:.22,sparkle:.24}],['青金石','round','stone','#345782',9,{clarity:.12,marrow:.44,sparkle:.42}],['冰种翡翠','round','stone','#68a88b',9,{clarity:.72,marrow:.52,sparkle:.12}],
  ['琥珀色切面玻璃','facet','glass','#c08c47',8,{clarity:.82,marrow:.08,sparkle:.24}],['水晶扁豆','lentil','glass','#b7d1dd',8,{clarity:.88,marrow:.14,sparkle:.34}],
  ['紫檀','round','wood','#653c37',9],['黄杨','oval','wood','#d7ae6e',8],
  ['黄铜隔片','disc','metal','#bd9553',6],['银管珠','tube','metal','#b8c1c5',8],
  ['氧化铁红陶','round','earthenware','#b4684a',10],['黑陶','tube','earthenware','#554f4d',9],
  ['青瓷','round','ceramic','#81aca0',9],['白瓷','oval','ceramic','#e8e4d8',8],
  ['圆珍珠','round','pearl','#f4e9df',9],['黑珍珠','round','pearl','#2e333a',10],['粉珍珠','round','pearl','#e7b6be',9],['淡水珍珠','oval','pearl','#eee6d9',8],['巴洛克珍珠','baroque','pearl','#e5ded8',12],
  ['金珀','round','amber','#d99428',9,{clarity:.76,marrow:.24,sparkle:.26}],['蜜蜡原石','nugget','amber','#e7b757',11,{clarity:.36,marrow:.64,sparkle:.14}],
  ['朱漆珠','round','lacquer','#ac3026',10],['黑漆瓜棱','melon','lacquer','#312e32',11],
  ['蜜桃树脂','round','resin','#f8bbac',9],['浅紫树脂','oval','resin','#bba4d8',8],
  ['透明亚克力','facet','plastic','#b5cbd9',10],['彩色树脂方珠','cube','plastic','#e59283',9],
];
export const GEM_MATERIALS = new Set(['stone', 'glass', 'amber']);
export const GEM_DEFAULTS = {
  stone: {clarity: .36, marrow: .38, sparkle: .14},
  glass: {clarity: .74, marrow: .10, sparkle: .18},
  amber: {clarity: .54, marrow: .34, sparkle: .16},
};
export const effectiveGemParams = bead => glassParams(bead, bead?.material);
export const MATERIAL_PRESETS=Object.fromEntries(Object.keys(MATERIALS).map(material=>[material,
  classicRecipes.filter(row=>row[2]===material).map(([name,shape,,color,size,extra])=>({name,bead:{shape,material,color,size,...(extra||{})}}))]));

// Pair each 12 mm frosted sphere with a 6 mm solid-coloured spacer.
const rainbow=[['tea','#ffb735'],['blue','#203998'],['berry','#d41623'],['lemon','#f1b600'],
  ['ink','#211e2b'],['pink','#ff7632'],['peach','#9f80cd'],['aqua','#c98231'],
  ['blue','#83b833'],['berry','#b90d21'],['pink','#e85664'],['lemon','#e0e666']];
const frostedBeads=rainbow.flatMap(([id,color])=>[
  FROST_PRESETS.find(p=>p.id==='frost-'+id).bead,{...FROST_PRESETS.find(p=>p.id==='frost-matte').bead,color},
]);
export const PRESETS = [
  {name:'青瓷与朱砂', length:19, pattern:[1,2,0,3,5,2,0,2,5,3,0,2], repeat:2},
  {name:'林间木语', length:22, pattern:[4,6,2,4,5,3,4,2], repeat:3},
  {name:'靛蓝长链', mode:'necklace', length:42, pattern:[7,3,2,0,3,7,2,3], repeat:5},
  {id:'ainu-necklace', name:'阿伊努项链', ...AINU_NECKLACE},
  {id:'ainu-bracelet', name:'海豹之歌', ...AINU_BRACELET},
  {id:'frosted',name:'彩芯磨砂',length:21.6,beads:frostedBeads},
  ...SPRING_DESIGNS,
  // Appended last so existing saved drawings and preset indices keep their meaning.
  ...SIMUNA_STRANDS,...SHIBAZI,
  {id:'nmp-seeds',name:'种子项链',...SEED_NECKLACE},
  SAM_NECKLACE,
];
export function presetIndex(key){
  const index=typeof key==='number'||/^\d+$/.test(key)?Number(key):PRESETS.findIndex(p=>p.id===key);
  return Number.isInteger(index)&&index>=0&&index<PRESETS.length?index:-1;
}
export function makePreset(key) {
  const index=presetIndex(key);
  if(index<0)throw Error('未知的串珠款式。');
  const {length,pattern,repeat,beads:preset,mode,pinApex,board,cord,layers}=PRESETS[index];
  const beads=preset?preset.map(b=>structuredClone(b)):Array.from({length:repeat},()=>pattern.map(i=>({...BEAD_SAMPLES[i].bead}))).flat();
  return {schema:'ww-bead-strand',version:1,length:Math.max(length,minimumLength(beads)),beads,...(layers?{layers:structuredClone(layers)}:{}),...(cord?{cord:{...cord}}:{}),...(board?{board}:{}),...(mode?{mode}:{}),...(pinApex?{pinApex}:{})};
}
export const minimumLength = beads => Math.max(MIN_LENGTH, Math.ceil(beads.reduce((sum,b)=>sum+b.size*beadWidth(b),0)-1e-8)/10);
function parseLayer(raw) {
  if (!raw || !Array.isArray(raw.beads) || raw.beads.length>MAX_BEADS)
    throw Error('图纸中的珠串无效。');
  const beads=raw.beads.map(parseBead);
  if (!Number.isFinite(raw.length) || raw.length<minimumLength(beads) || raw.length>MAX_LENGTH)
    throw Error('图纸的线长无效或不足以容纳珠子。');
  return {length:raw.length,beads,...(raw.cord===undefined?{}:{cord:parseCord(raw.cord)})};
}
export function parseStrand(raw) {
  if(raw?.schema!=='ww-bead-strand' || raw.version!==1)throw Error('串珠图纸格式或版本不受支持。');
  const design={schema:raw.schema,version:raw.version,...parseLayer(raw)};
  if(raw.layers!==undefined){
    if(!Array.isArray(raw.layers)||raw.layers.length>=MAX_LAYERS)throw Error('图纸中的叠戴串数无效。');
    design.layers=raw.layers.map(parseLayer);
  }
  if(raw.activeLayer!==undefined){
    if(!Number.isInteger(raw.activeLayer)||raw.activeLayer<0||raw.activeLayer>(design.layers?.length??0))
      throw Error('选中的珠串无效。');
    design.activeLayer=raw.activeLayer;
  }
  if(raw.mode!==undefined){
    if(!['necklace','bracelet'].includes(raw.mode))throw Error('佩戴方式无效。');
    design.mode=raw.mode;
  }
  if(raw.pinApex!==undefined){
    if(typeof raw.pinApex!=='boolean')throw Error('固定顶点设置无效。');
    design.pinApex=raw.pinApex;
  }
  if(raw.environment!==undefined){
    if(!['studio','strong','flat'].includes(raw.environment))throw Error('渲染环境无效。');
    design.environment=raw.environment;
  }
  if(raw.board!==undefined){
    if(typeof raw.board!=='string'||!Object.hasOwn(boards,raw.board))throw Error('排珠底座无效。');
    design.board=raw.board;
  }
  if(raw.boardBeads!==undefined){
    if(!Array.isArray(raw.boardBeads)||raw.boardBeads.length>MAX_BEADS)throw Error('底座样珠数量无效。');
    design.boardBeads=raw.boardBeads.map(item=>{
      if(item?.used!==undefined){
        if(![0,1,2,'all'].includes(item.used))throw Error('底座样珠取用记录无效。');
        return {bead:parseBead(item.bead),used:item.used};
      }
      if(!item||![0,1].includes(item.well)||![item.u,item.v].every(n=>Number.isFinite(n)&&Math.abs(n)<=1))
        throw Error('底座样珠位置无效。');
      if(item.copy!==undefined&&![0,1,2].includes(item.copy))throw Error('底座样珠编号无效。');
      return {well:item.well,u:item.u,v:item.v,bead:parseBead(item.bead),...(item.copy===undefined?{}:{copy:item.copy})};
    });
  }
  if(raw.matColor!==undefined){
    if(typeof raw.matColor!=='string'||!/^#[a-f0-9]{6}$/i.test(raw.matColor))throw Error('桌垫颜色无效。');
    design.matColor=raw.matColor.toLowerCase();
  }
  return design;
}
export function startingView(layer){
  const i=layer.beads.findIndex(b=>b.inscription);
  if(i<0)return {pitch:PITCH,yaw:0};
  const phase=strandLayout(layer,{pitch:0}).positions[i].phase;
  return {pitch:.19,yaw:(layer.beads[i].knot?.inward?Math.PI:0)-phase};
}

export function strandLayers(design) {
  return [{length:design.length,beads:design.beads,...(design.cord?{cord:design.cord}:{})},...(design.layers??[])];
}

const turn=Math.PI*2;
// 以弧长定位的项链轨迹，同时用于串线和珠盘凹槽。
function necklaceCurve(t){
  const c=Math.cos(t),s=Math.sin(t);
  // Broader shoulders give both ends a round turn. Keep the analytic
  // tangent in sync for beads, ruler ticks and the drag projection.
  const x=.74*s*(1+.34*c*c);
  const dx=.74*c*(1+.34*(c*c-2*s*s));
  const y=-1.34*c,dy=1.34*s;
  return {x,y,angle:Math.atan2(dy,dx)};
}
const necklaceDistances=[0],segments=192;
for(let i=1;i<=segments;i++){
  const a=necklaceCurve((i-1)*turn/segments),b=necklaceCurve(i*turn/segments);
  necklaceDistances.push(necklaceDistances[i-1]+Math.hypot(b.x-a.x,b.y-a.y));
}
const necklacePerimeter=necklaceDistances[segments];
function cordPlane(phase,mode){
  if(mode!=='necklace')return {x:Math.sin(phase),y:-Math.cos(phase),angle:phase};
  const distance=((phase%turn+turn)%turn)/turn*necklacePerimeter;
  let lo=0,hi=segments;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(necklaceDistances[mid]<=distance)lo=mid;else hi=mid;
  }
  const blend=(distance-necklaceDistances[lo])/(necklaceDistances[hi]-necklaceDistances[lo]);
  return necklaceCurve((lo+blend)*turn/segments);
}
export function cordPoint(phase,pitch,mode='bracelet'){
  const {x,y,angle}=cordPlane(phase,mode);
  const depth=y*Math.sin(pitch),reach=mode==='necklace'?1.34:1;
  const magnification=1/(1-.18*depth/reach);
  return {x:x*magnification,y:y*Math.cos(pitch)*magnification,angle,depth,magnification};
}

function knotMargin(layer,mode){
  if(!layer.beads?.some(b=>b.knot&&!b.knot.inward))return 0;
  const {radius,pixelsPerMm}=strandLayout(layer,{mode,pitch:0});
  const reach=Math.max(...layer.beads.filter(b=>b.knot&&!b.knot.inward)
    .flatMap(b=>knotParts(b).map(p=>p.to?Math.hypot(...p.to):Math.hypot(p.x,p.y)+p.bead.size/2)));
  return Math.max(0,radius*(mode==='necklace'?1.34:1)+reach*pixelsPerMm-(mode==='necklace'?198:170));
}

export function layerViewBox(layers,index,mode='bracelet',board='none'){
  const n=layers.length;
  const spread=mode==='necklace'?27:34;
  const extra=board==='none'?Math.max(0,...layers.map(layer=>knotMargin(layer,mode))):0;
  const height=extra*2+(board!=='none'?472:mode==='necklace'?416:360)+(n-1)*spread;
  // The shared board has no per-strand offset or length scaling.
  if(index===-1)return [-196*height/360,-height/2,392*height/360,height].join(' ');
  // Every layer is normalized by its own millimetres-to-SVG scale in
  // strandLayout. Undo that normalization when arranging the stack.
  const longest=Math.max(...layers.map(s=>s.length));
  const zoom=layers[index].length/longest;
  const width=392*height/360,dy=(index-(n-1)/2)*spread;
  return [-width/(2*zoom),(-height/2-dy)/zoom,width/zoom,height/zoom].join(' ');
}

export function strandLayout(strand,{yaw=0,pitch=PITCH,mode=strand.mode??'bracelet',pinApex=Boolean(strand.pinApex),track}={}) {
  const {beads,length} = strand;
  const effectiveYaw = mode==='necklace'&&pinApex ? 0 : yaw;
  const circumference = length*10;
  const widthsMm = beads.map(b=>b.size*beadWidth(b));
  const gap = (circumference-widthsMm.reduce((a,b)=>a+b,0))/(beads.length||1);
  const radiusMm = circumference/(mode==='necklace'?necklacePerimeter:turn);
  const reach = mode==='necklace'?1.34:1;
  const scale = Math.min(150/(radiusMm*reach),184/(radiusMm*reach+Math.max(0,...beads.map(b=>b.size))/2));
  let cursor = -(widthsMm[0]||0)/2;
  const radius = radiusMm*scale;
  const supports=beads.map(b=>b.size*scale*beadSupport(b)/2);
  const floor=Math.max(0,...supports);
  const positions = beads.map((bead,i)=>{
    const phase = effectiveYaw+(cursor+widthsMm[i]/2)/circumference*turn;
    cursor += widthsMm[i]+gap;
    if(track){
      const height=supports[i]*track.scale;
      const p=onTrack(cordPlane(phase,mode),radius,track,pitch,height);
      return {...p,phase,scale:bead.size*scale*p.magnification/18};
    }
    const {x,y,angle,depth,magnification}=cordPoint(phase,pitch,mode);
    const height=supports[i]-floor;
    return {x:radius*x,y:radius*y-height*Math.sin(pitch)*magnification,angle,phase,height,
      depth:depth+height*Math.cos(pitch)/radius,scale:bead.size*scale*magnification/18};
  });
  return {radius,positions,pixelsPerMm:scale};
}

// Project cap, cords and terminals in the same local frame as their
// parent. Decorations don't contribute to thread length or bead count.
export function projectKnot(bead,p,pitch,unit){
  const c=Math.cos(p.angle),s=Math.sin(p.angle),k=Math.cos(pitch),m=Math.sin(pitch);
  const point=([x,y])=>{
    const v=(s*x+c*y)*unit;
    return {x:(c*x-s*y)*unit,y:k*v,z:m*v};
  };
  return knotParts(bead).map(part=>part.from?
    {from:point(part.from),to:point(part.to)}:
    {...point([part.x,part.y]),bead:part.bead,angle:p.angle+part.angle});
}
export function knotDrawing(bead,p,pitch,environment,id){
  if(!bead.knot)return '';
  const unit=18/bead.size;
  const parts=projectKnot(bead,p,pitch,unit);
  const art=parts.map((v,i)=>v.from?
    `<path d="M${v.from.x} ${v.from.y}L${v.to.x} ${v.to.y}" stroke="#392521" stroke-linecap="round" stroke-width="${unit*1.05}"/>`:
    `<g transform="translate(${v.x} ${v.y}) scale(${v.bead.size/bead.size})">${beadStamp(v.bead,v.angle,id+'-k'+i,pitch,environment)}</g>`);
  return `<g data-knot="">${art.filter((_,i)=>parts[i].from).join('')}${art.filter((_,i)=>!parts[i].from).join('')}</g>`;
}

export function cordPath(radius,pitch,mode,track,positions=[]){
  if(track||positions.some(p=>p.height)){
    const stops=positions.length?positions:[{phase:0,height:2}];
    const path=[];
    let pen=false;
    for(const [i,a] of stops.entries()){
      const b=stops[(i+1)%stops.length],delta=b.phase-a.phase+(i===stops.length-1?turn:0);
      const n=Math.max(1,Math.ceil(128*delta/turn));
      for(let j=0;j<n+(i===stops.length-1?1:0);j++){
        const phase=a.phase+j/n*delta,height=a.height+(b.height-a.height)*j/n;
        if(!track){
          const p=cordPoint(phase,pitch,mode);
          path.push((path.length?'L':'M')+(p.x*radius).toFixed(3)+' '+(p.y*radius-height*Math.sin(pitch)*p.magnification).toFixed(3));
          continue;
        }
        const p=onTrack(cordPlane(phase,mode),radius,track,pitch,height);
        if(hiddenCord(track.surface,p,pitch)){pen=false;continue;}
        path.push((pen?'L':'M')+p.x.toFixed(3)+' '+p.y.toFixed(3));
        pen=true;
      }
    }
    return path.join('');
  }
  return Array.from({length:128},(_,i)=>{
    const p=cordPoint(turn*i/128,pitch,mode);
    return (i?'L':'M')+(p.x*radius).toFixed(3)+' '+(p.y*radius).toFixed(3);
  }).join('')+'Z';
}
// Shared, feathered occlusion and cast shadows avoid blurring a full-size SVG
// surface for each strand. Keep a hard-edged silhouette for the print view.
function shadowDefs(id,strong){
  return `<defs>
    <radialGradient id="${id}-contact">
      <stop stop-color="#150d08" stop-opacity=".84"/><stop offset=".63" stop-color="#1b0e09" stop-opacity=".54"/><stop offset="1" stop-color="#24140e" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${id}-cast">
      <stop stop-color="#261810" stop-opacity=".68"/><stop offset="${strong?.78:.48}" stop-color="#2a1a10" stop-opacity="${strong?.52:.34}"/><stop offset="1" stop-color="#2a1a10" stop-opacity="0"/>
    </radialGradient>
  </defs>`;
}

function beadShadow(id,rx,ry,strong){
  const offset=strong?.65:.46;
  return `<ellipse cx="${rx*offset*.83}" cy="${ry*offset}" rx="${rx*(strong?1.08:1.38)}" ry="${ry*(strong?1.13:1.4)}" fill="url(#${id}-cast)"/>
    <ellipse cy="${ry*.1}" rx="${rx*1.14}" ry="${ry*1.08}" fill="url(#${id}-contact)"/>`;
}

export const sampleProjection=({x,y,radius,scale,height=radius},pitch,surface)=>{
  const p=boardPoint(x,y,height-9,pitch),foot=boardPoint(x,y,-9,pitch);
  return {depth:p.depth,transform:`translate(${p.x} ${p.y}) scale(${scale*p.m})`,
    shadow:`translate(${foot.x} ${foot.y}) scale(${radius*p.m} ${radius*p.m*Math.cos(pitch)})`,
    clip:rimClip(surface,pitch,x,y,-9,height,radius*1.24,scale*p.m),
    shade:rimClip(surface,pitch,x,y,-9,height,radius*2,radius*p.m,true)};
};

export function strandPose(position,track,pitch,width,flat,rotation=0){
  const {x,y,scale,height}=position;
  const transform=`translate(${x} ${y})`;
  const shadow=track?`translate(${x} ${y+height*Math.sin(pitch)*position.magnification/track.scale}) scale(${scale} ${scale*Math.cos(pitch)})`:
    `${transform} scale(${scale})`;
  return {transform,depth:position.depth,shadow:shadow+(flat?` translate(1 1.5) rotate(${rotation})`:''),...trackClips(track,position,pitch,width)};
}

// Exports can render synchronously. The editor also consumes these generators
// one bead at a time so a new gesture can interrupt the final lighting pass.
function complete(steps){
  let result;
  do{result=steps.next();}while(!result.done);
  return result.value;
}
export const strandDrawing=(strand,options)=>complete(strandFrames(strand,options));
export function* strandFrames(strand,{prefix='strand',selected=-1,interactive=false,moving=false,focused=-1,zoom=1,yaw=0,pitch=PITCH,mode=strand.mode,environment=strand.environment,pinApex=strand.pinApex,track}={}) {
  const pinned = mode==='necklace' && Boolean(pinApex);
  const {radius,positions,pixelsPerMm}=strandLayout(strand,{yaw,pitch,mode,pinApex:pinned,track}),foreshortening=Math.cos(pitch);
  const beads=[],shadows=[];
  const flat=environment==='flat',strong=environment==='strong',live=interactive||prefix.startsWith('stack-');
  for(const [i,{x,y,angle,depth,scale}] of positions.entries()){
    const bead=strand.beads[i], width=9*beadWidth(bead);
    const tangent=Math.atan2(Math.sin(angle)*foreshortening,Math.cos(angle))*180/Math.PI;
    const pose=strandPose(positions[i],track,pitch,width/9,flat);
    const quality=focused===i?'focus-':zoom>=2&&interactive?'zoom-':moving?(scale<.75?'small-':'moving-'):'';
    const stampId=quality+prefix+'-face-'+i;
    const shadow=flat?(hasOrganicSurface(bead.shape)?organicShadow(bead.shape,angle,pitch,bead.material,bead.angle,bead)
      :`<ellipse transform="rotate(${tangent})" rx="${width}" ry="7"/>`):
      beadShadow(prefix,Math.hypot(width*Math.cos(angle),9*Math.sin(angle)),Math.hypot(width*Math.sin(angle),9*Math.cos(angle)),strong);
    const shade=clippedGroup(prefix+'-shade-'+i,pose.shade,`${live?`data-bead-shadow="${i}"`:''} transform="${pose.shadow}"`);
    shadows.push(shade+shadow+'</g>');
    const group=clippedGroup(prefix+'-lip-'+i,pose.clip,`transform="${pose.transform}" ${live?`data-pose="${i}" data-depth="${depth}" data-tangent="${tangent}"`:''} ${interactive?`data-ring-bead="${i}"${i===selected?' data-selected=""':''}`:''}`);
    beads.push({depth,svg:`${group}
      <g transform="scale(${scale})">${interactive?`<ellipse class="bead-hit" rx="${width+2}" ry="11" transform="rotate(${tangent})" fill="transparent"/>`:''}<g class="bead-art">${knotDrawing(bead,positions[i],pitch,environment,stampId)}${beadStamp(bead,angle,stampId,pitch,environment)}</g></g></g>`});
    yield;
  }
  beads.sort((a,b)=>a.depth-b.depth);
  const cord=cordDrawing(cordPath(radius,pitch,mode,track,positions),strand.cord,pixelsPerMm);
  let apexMarks='';
  if(pinned&&interactive){
    const topY=cordPoint(0,pitch,mode).y*radius,botY=cordPoint(Math.PI,pitch,mode).y*radius;
    apexMarks=`<g data-apex-pins opacity=".58" pointer-events="none" stroke="#9a8465" stroke-width="1.2" fill="#eeeee6"><circle cx="0" cy="${(topY-12).toFixed(2)}" r="2.6"/><line x1="0" y1="${(topY-9.4).toFixed(2)}" x2="0" y2="${topY.toFixed(2)}"/><circle cx="0" cy="${(botY+14).toFixed(2)}" r="2.6"/><line x1="0" y1="${(botY+11.4).toFixed(2)}" x2="0" y2="${botY.toFixed(2)}"/></g>`;
  }
  return `${flat?'':shadowDefs(prefix,strong)}
    <g fill="#33281c38" pointer-events="none">${shadows.join('')}</g>
    ${cord}
    ${apexMarks}
    ${track&&live&&!interactive?'<g opacity="0" data-stock-source="">':''}${beads.map(b=>b.svg).join('')}${track&&live&&!interactive?'</g>':''}`;
}
export const boardSamples=(...args)=>complete(sampleFrames(...args));
export function* sampleFrames(samples,pitch,environment,interactive=false,surface){
  if(!samples.length)return '';
  const flat=environment==='flat',strong=environment==='strong',shadows=[];
  const shape=flat?'<ellipse cx=".2" cy=".27" rx="1" ry="1" fill="#24170d50"/>':beadShadow('well',1,1,strong);
  const art=[];
  for(const [i,sample] of samples.entries()){
    const {radius,bead,scale,angle,custom}=sample;
    const pose=sampleProjection(sample,pitch,surface);
    shadows.push(clippedGroup('well-shade-'+i,pose.shade,`transform="${pose.shadow}"`)+shape+'</g>');
    const hit=interactive?`<circle r="${radius/scale}" fill="transparent" pointer-events="all"/>`:'';
    const group=clippedGroup('well-lip-'+i,pose.clip,`${interactive?`data-board-sample="${i}" data-depth="${pose.depth}"${custom?' data-loose=""':''}`:''} transform="${pose.transform}"`);
    art.push({depth:pose.depth,svg:`${group}${hit}<g class="bead-art">${beadStamp(bead,angle,'sample-'+i,pitch,environment)}</g></g>`});
    yield;
  }
  art.sort((a,b)=>a.depth-b.depth);
  return `${flat?'':shadowDefs('well',strong)}<g ${interactive?'data-sample-shadows=""':''} pointer-events="none">${shadows.join('')}</g>${interactive?'<g opacity="0" data-stock-source="">':''}${art.map(p=>p.svg).join('')}${interactive?'</g>':''}`;
}
export function exportStrandSvg(payload) {
  const design=parseStrand(payload),layers=strandLayers(design);
  let base='',tracks=[];
  if(design.board&&design.board!=='none'&&typeof document!=='undefined'){
    const canvas=document.createElement('canvas');
    const spec=boardSpec(layers,design.mode,design.board,strandLayout);
    const render=boardRenderer(canvas,cordPoint),{x,y,width,height}=render(spec,PITCH);
    tracks=spec.tracks.map(t=>({...t,surface:render.surface()}));
    base=`<svg width="480" height="400" viewBox="${layerViewBox(layers,-1,design.mode,design.board)}"><image x="${x}" y="${y}" width="${width}" height="${height}" href="${canvas.toDataURL()}"/>${boardSamples(sampleLayout(spec,design.boardBeads),PITCH,design.environment,false,render.surface())}</svg>`;
  }
  const drawing=layers.map((strand,i)=>`<svg width="480" height="400" viewBox="${layerViewBox(layers,i,design.mode,design.board)}">${strandDrawing(strand,{prefix:'export-'+i,mode:design.mode,environment:design.environment,track:tracks[i]})}</svg>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="400" viewBox="0 0 480 400"><rect width="480" height="400" fill="${design.matColor??'#eeeee6'}"/>${base}${drawing}</svg>`;
}

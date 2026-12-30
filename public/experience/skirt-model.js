import {parsePattern} from './sansheng/recipe.js';
import {validRegion,validLine} from './irisloom/region.js';
import {assetImagePath} from '../library/asset-color-source.js';
import {fillCloth,clothSvg,repeatCount} from './sansheng/fill.js';
// Independent workshop format: layer geometry and ordered strip palettes.
export const hexColor=value=>typeof value==='string'&&/^#[\da-f]{6}$/i.test(value);
export function parsePalette(input){
  const palette=parsePanel(input);
  if(input.mode==='skirt')palette.mode='skirt';
  if(input.mode==='bangdian'||input.mode==='sleeves'){
    const {panels,activePanel=0}=input;
    if(input.mode==='sleeves'&&(!Array.isArray(panels)||panels.length!==2||![0,1].includes(activePanel)))
      throw Error('色动袖需要左、右两袖，并指定当前袖。');
    if(!Array.isArray(panels)||!panels.length||panels.length>3||!Number.isInteger(activePanel)||activePanel<0||activePanel>=panels.length)
      throw Error('邦典需要一至三幅，并指定有效的当前幅。');
    // The top level remains a single usable palette for older workshop tools.
    const parts=Array.from(panels,p=>parsePanel({...p,sourceImage:input.sourceImage,sourceName:input.sourceName}));
    parts[activePanel]={...palette};
    return {...palette,mode:input.mode,panels:parts,activePanel};
  }
  return palette;
}
function parsePanel(input){
  const rows=Array.isArray(input)?input:input?.stripes??input?.stripes_data??input?.swatches;
  if(!Array.isArray(rows)||!rows.length)throw Error('色卡至少需包含一条颜色。');
  const stripes=rows.map(row=>{
    if(!row||typeof row!=='object'||Array.isArray(row))throw Error('色卡条带格式无效。');
    const color=row.color??row.hex??row.hex_code??([row.r,row.g,row.b].every(v=>Number.isInteger(v)&&v>=0&&v<=255)?'#'+[row.r,row.g,row.b].map(v=>v.toString(16).padStart(2,'0')).join(''):null);
    const weight=Number(row.weight??row.ratio??row.percent??row.weight_percent??1);
    if(!hexColor(color)||!Number.isFinite(weight)||weight<=0||weight>10000)throw Error('色卡颜色或条带宽度无效。');
    const base=row.baseWeight;
    if(base!==undefined&&(!Number.isFinite(base)||base<=0||base>10000||!Number.isFinite(weight/base)))
      throw Error('条带基准宽度无效。');
    return base!==undefined&&base!==weight?{color,weight,baseWeight:base}:{color,weight};
  });
  const result={schema:'ww-stripe-palette',version:1,stripes};
  if(input.level===true)result.level=true;
  if(input.manual===true)result.manual=true;
  if(input.direction==='vertical')result.direction='vertical';
  const source=assetImagePath(input.sourceImage);
  if(source&&validRegion(input.region)){
    result.sourceImage=source;
    result.region=input.region.map(point=>[...point]);
    if(validLine(input.sampleLine))result.sampleLine=input.sampleLine.map(point=>[...point]);
    if(Number.isInteger(input.merge)&&input.merge>=0&&input.merge<=100)result.merge=input.merge;
    result.sourceName=typeof input.sourceName==='string'?input.sourceName.slice(0,100):'';
  }
  return result;
}
export const defaultPalette=()=>parsePalette([{color:'#202135',weight:45},{color:'#765178',weight:27},{color:'#34b6cc',weight:8},{color:'#e6ddd5',weight:5},{color:'#d84b69',weight:15}]);
export function referenceSkirt(name='blue'){
  const solid=color=>parsePalette([{color,weight:1}]);
  const layer=(height,pleats,color,depth=1.1)=>({height,pleats,depth,direction:'horizontal',repeat:1,palette:solid(color),trim:defaultPalette()});
  const design={schema:'ww-layered-skirt',version:1,rise:0,length:92,waist:68,hem:300,...defaultCloth,layers:[]};
  if(name==='meigu'){
    // Plate 21. Heights are measured in the drawing. Sizing and pleat counts
    // are estimates for fitting, not measurements of a surviving garment.
    const blue='#59a7f1',rose='#f84a7a',black='#383534';
    const hem=layer(27.6,144,rose,.78);
    hem.palette=parsePalette([{color:rose,weight:212},{color:black,weight:10},
      {color:rose,weight:10},{color:black,weight:62}]);
    Object.assign(design,{length:94,waist:94,hem:176,profileOffsets:[-1.2,.3,1.1],sharpness:.48,sourcePreset:name,
      layers:[layer(14.6,0,blue),{...layer(20.8,112,blue,.66),release:36},
        {...layer(37,56,'#86e6a6',1.06),release:82}, {...hem,release:54}]});
  }else if(name==='green'){
    design.layers=[layer(35,12,'#20284b',.5),layer(25,128,'#8eab43'),layer(20,128,'#d7c4e7'),layer(20,64,'#202126')];
  }else{
    const plum=name==='plum',dark=plum?'#191d32':'#1b1e23';
    design.layers=[layer(24,0,dark,.5),layer(30,80,dark),layer(26,120,plum?'#79466f':'#128bc6'),layer(20,120,'#171a20')];
    design.layers[2].direction='both';
    design.layers[2].trim=parsePalette((plum?
      [['#22a8cb',7],['#171a20',2],['#ede5db',1],['#b72d5e',2],['#171a20',2]]:
      [['#e3dcd0',1],['#1b1e23',7],['#1688c1',3],['#e3dcd0',1],['#1b1e23',2]])
      .map(([color,weight])=>({color,weight})));
  }
  return design;
}
export const defaultSkirt=()=>referenceSkirt('blue');
function number(value,min,max,label){if(!Number.isFinite(value)||value<min||value>max)throw Error(label+'超出范围');return value;}
const fabricDrape={cotton:[.48,.44,.55],linen:[.55,.72,.35],silk:[.28,.16,.86],wool:[.78,.65,.38]};
const defaultCloth={fabric:'cotton',thickness_mm:.7,sharpness:.82,silhouette:'relaxed',hemShape:'legacy',hemRatio:.75,hemAngle:0};
const enums={fabric:Object.keys(fabricDrape),silhouette:['relaxed','a_line','bell','trumpet'],hemShape:['legacy','circle','ellipse']};
const bounds={thickness_mm:[.2,3],sharpness:[0,1],hemRatio:[.35,1],hemAngle:[0,180]};
function readCloth(input){
  const cloth={...defaultCloth};
  for(const [key,choices] of Object.entries(enums)){
    if(input[key]===undefined)continue;
    if(!choices.includes(input[key]))throw Error('未知裙装选项：'+key);
    cloth[key]=input[key];
  }
  for(const [key,[min,max]] of Object.entries(bounds)){
    if(input[key]!==undefined)cloth[key]=number(input[key],min,max,key);
  }
  if(input.profileOffsets!==undefined){
    if(!Array.isArray(input.profileOffsets)||input.profileOffsets.length!==3)throw Error('裙型节点无效');
    cloth.profileOffsets=input.profileOffsets.map(value=>number(value,-20,20,'裙型节点'));
  }
  if(input.drape!==undefined){
    if(input.drape?.mode!=='manual')throw Error('无效的手动垂坠设置');
    cloth.drape={mode:'manual'};
    for(const key of ['weight','bending','opening'])cloth.drape[key]=number(input.drape[key],0,1,key);
  }
  return cloth;
}
function autoDrape(design,fabric,thickness,sharpness){
  const [weight,bending,opening]=fabricDrape[fabric];
  const unit=value=>Math.round(100*Math.max(0,Math.min(1,value)))/100;
  return {weight:unit(weight*Math.sqrt(thickness/.7)*Math.sqrt(design.length/88)),
    bending:unit(bending+Math.log2(thickness/.7)*.12+sharpness*.08),
    opening:unit(opening+(design.hem/design.waist-3.4)*.055-sharpness*.12)};
}
export function effectiveDrape(design){
  return design.drape?.mode==='manual'?design.drape:autoDrape(design,design.fabric??'cotton',design.thickness_mm??.7,design.sharpness??.82);
}
// Express changes around the original layered-skirt silhouette, including imported v1 sizes.
export function drapeDelta(design){
  const old=autoDrape(design,'cotton',.7,.82),now=effectiveDrape(design);
  return {weight:now.weight-old.weight,bending:now.bending-old.bending,opening:now.opening-old.opening};
}
export function parseSkirt(input){
  if(input?.schema!=='ww-layered-skirt'||input.version!==1||!Array.isArray(input.layers)||!input.layers.length||input.layers.length>8)throw Error('无法读取分层百褶裙图纸。');
  return {schema:input.schema,version:1,...readCloth(input),...(input.sourcePreset==='meigu'?{sourcePreset:'meigu'}:{}),rise:number(input.rise??0,-12,15,'腰线升降'),length:number(input.length,40,120,'裙长'),waist:number(input.waist,50,110,'腰围'),hem:number(input.hem,100,360,'裙摆'),layers:input.layers.map(l=>{
    if(!l||!['vertical','horizontal','both'].includes(l.direction))throw Error('条带方向无效');
    if(!Number.isInteger(l.pleats)||!Number.isInteger(l.repeat))throw Error('褶数和重复次数需为整数');
    if(l.pleats!==0&&l.pleats<8)throw Error('褶数需为 0（平顺）或 8–160');
    return {height:number(l.height,1,100,'层高'),pleats:number(l.pleats,0,160,'褶数'),depth:number(l.depth,.2,4,'褶深'),direction:l.direction,repeat:number(l.repeat,1,32,'重复次数'),palette:parsePalette(l.palette),trim:parsePalette(l.trim),
      ...(l.release!==undefined?{release:number(l.release,0,100,'褶尾放松')}:{}),
      ...(l.pattern?{pattern:parsePattern(l.pattern),syncPleats:l.syncPleats===true}:{})};
  })};
}
export function applySkirtBands(skirt,encoded){
  if(encoded.length>512)throw Error('裙片参数过长');
  const rows=JSON.parse(encoded);
  if(!Array.isArray(rows)||rows.length!==skirt.layers.length)throw Error('裙片数量不符');
  return parseSkirt({...skirt,layers:skirt.layers.map((layer,i)=>{
    const [height,pleats,release]=rows[i];
    if(![height,pleats,release].every(Number.isFinite))throw Error('裙片参数无效');
    return {...layer,height,pleats,release};
  })});
}
export function layerRanges(design){let offset=0;const total=design.layers.reduce((s,l)=>s+l.height,0);return design.layers.map(l=>{const start=offset/total;offset+=l.height;return [start,offset/total];});}
const smooth=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
const lerp=(a,b,t)=>a+(b-a)*t;
function fold(layer,u,radius,sharpness){
  if(!layer.pleats)return 0;
  // Broad face + narrow return gives a pressed pleat, not inflated tubes.
  const phase=(u*layer.pleats)%1;
  const wave=phase<.72?1-2*phase/.72:-1+2*(phase-.72)/.28;
  const rounded=wave*(1.5-.5*wave*wave);
  const crease=sharpness<=.82?lerp(rounded,wave,sharpness/.82):lerp(wave,Math.sign(wave)*Math.sqrt(Math.abs(wave)),(sharpness-.82)/.18*.4);
  return crease*Math.min(layer.depth/100,2*Math.PI*radius/layer.pleats*.38);
}
function seamFold(a,b,u,radius,sharpness){
  // The coarser fold continues through the sewing line. Extra folds in the
  // denser panel open progressively below/above it, rather than closing every
  // panel onto a perfectly circular ring. A truly smooth yoke remains smooth.
  const coarse=a.pleats<=b.pleats?a:b;
  return fold({...coarse,depth:(a.depth+b.depth)/2*(1-(a.release||0)/100)},u,radius,sharpness);
}
export function pleatOffset(design,index,u,t,v,base,response=drapeDelta(design)){
  const l=design.layers[index];
  const sharpness=design.sharpness??.82;
  let pleat=fold(l,u,base,sharpness)*(1-(l.release||0)/100*smooth((t-.06)/.86));
  const transition=.22;
  if(index>0&&t<transition)pleat=lerp(seamFold(design.layers[index-1],l,u,base,sharpness),pleat,smooth(t/transition));
  if(index<design.layers.length-1&&t>1-transition)pleat=lerp(seamFold(l,design.layers[index+1],u,base,sharpness),pleat,smooth((1-t)/transition));
  return pleat*smooth(v/.035)*(1-.45*response.opening*v+.18*response.bending);
}
// On the short, wide avatar a close-cut skirt can otherwise become a tube
// when the entire waist correction disappears by the hem. Carry the ease
// down the cloth for narrow cuts, tapering to legacy fitting for full skirts.
export function waistInfluence(design,height){
  const ease=1-smooth((design.hem/design.waist-1.8)/1.35);
  return lerp(smooth(height),1,ease);
}
export function profileRadius(design,v,response=drapeDelta(design)){
  const waist=design.waist/(200*Math.PI),hem=design.hem/(200*Math.PI);
  const natural=.09*smooth(v/.3)+.91*v*v;
  let silhouette=natural;
  if(design.silhouette==='a_line')silhouette=v;
  else if(design.silhouette==='bell')silhouette=Math.sin(v*Math.PI/2);
  else if(design.silhouette==='trumpet')silhouette=.16*v+.84*smooth((v-.48)/.52);
  silhouette+=v*(1-v)*(.36*response.bending-.42*response.weight+.28*response.opening);
  const offsets=design.profileOffsets;
  let adjustment=0;
  if(offsets){
    const segment=Math.min(3,Math.floor(v*4)),t=v*4-segment;
    adjustment=lerp(offsets[segment-1]??0,offsets[segment]??0,smooth(t))*.01;
  }
  return Math.max(.03,lerp(waist,hem,silhouette)+adjustment);
}
function pointAt(design,ranges,index,u,t,response){
  const [start,end]=ranges[index],v=t===1?end:t===0?start:start+(end-start)*t;
  const theta=(u===1?0:u)*Math.PI*2;
  const base=profileRadius(design,v,response);
  const pleat=pleatOffset(design,index,u,t,v,base,response);
  // A little broad drape crosses every color band. It is a static silhouette,
  // not a cloth solver, and never resets at a layer edge.
  const drape=smooth(v/.55)*(.004+base*.025)*(Math.sin(theta*7+.4)+.28*Math.sin(theta*3-.6));
  const radius=base+pleat+drape*(1-.55*response.bending+.35*response.opening)+((design.thickness_mm??.7)-.7)*.0005*smooth(v/.1);
  const hemLift=.007*v*v*(Math.sin(theta*7+.4)+.3*Math.cos(theta*3));
  const x=Math.sin(theta)*radius,z=Math.cos(theta)*radius,y=design.length/100*(1-v)+hemLift*(1-.5*response.weight);
  if(!design.hemShape||design.hemShape==='legacy')return [x*1.035,y,z*.97];
  const blend=smooth(v),ratio=design.hemShape==='circle'?1:(design.hemRatio??defaultCloth.hemRatio);
  // Ramanujan perimeter keeps the selected hem circumference while axes change.
  const major=2/(3*(1+ratio)-Math.sqrt((3+ratio)*(1+3*ratio))),minor=major*ratio;
  const angle=(design.hemAngle??0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const along=(x*c+z*s)*major,across=(-x*s+z*c)*minor;
  return [lerp(x*1.035,along*c-across*s,blend),y,lerp(z*.97,along*s+across*c,blend)];
}
export function surfacePoint(design,index,u,t){return pointAt(design,layerRanges(design),index,u,t,drapeDelta(design));}
export const SKIRT_ROWS=28;
export function skirtSegments(design){return Math.max(128,...design.layers.map(layer=>layer.pleats*8));}
export function buildLayerMesh(design,index,rows=SKIRT_ROWS){
  // Common sampling makes the actual triangle edges (not only the analytic
  // curves) watertight even when adjacent pleat counts are coprime.
  const columns=skirtSegments(design),positions=[],uvs=[],indices=[],ranges=layerRanges(design),response=drapeDelta(design);
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){positions.push(...pointAt(design,ranges,index,i/columns,j/rows,response));uvs.push(i/columns,1-j/rows);}
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){const a=j*(columns+1)+i,b=a+1,c=a+columns+1;indices.push(a,c,b,b,c,c+1);}
  return {positions,uvs,indices,columns,rows};
}
export function paintStripes(ctx,palette,x,y,w,h,vertical=true,repeats=1){
  const total=palette.stripes.reduce((s,c)=>s+c.weight,0);
  for(let rep=0;rep<repeats;rep++){let cursor=0;for(const stripe of palette.stripes){const start=(rep+cursor/total)/repeats;cursor+=stripe.weight;const end=(rep+cursor/total)/repeats;ctx.fillStyle=stripe.color;ctx.fillRect(x+(vertical?w*start:0),y+(vertical?0:h*start),vertical?w*(end-start)+.5:w,vertical?h:h*(end-start)+.5);}}
}
export function paintLayer(ctx,layer,width,height){
  if(layer.pattern)return fillCloth(ctx,layer.pattern,repeatCount(layer),width,height);
  paintStripes(ctx,layer.palette,0,0,width,height,layer.direction!=='horizontal',layer.repeat);
  if(layer.direction==='both')paintStripes(ctx,layer.trim,0,height*.78,width,height*.22,false,1);
}

// A vector copy of the color plan, with each layer and fold guide editable.
export function exportSkirtSvg(input){
  const design=parseSkirt(input), parts=[];
  const fmt=n=>Number(n.toFixed(4));
  const bands=(palette,x,y,w,h,vertical,repeats)=>{
    const total=palette.stripes.reduce((sum,row)=>sum+row.weight,0);
    for(let rep=0;rep<repeats;rep++){
      let offset=0;
      for(const stripe of palette.stripes){
        const start=(rep+offset/total)/repeats;offset+=stripe.weight;
        const size=stripe.weight/total/repeats;
        parts.push(`<rect x="${fmt(x+(vertical?w*start:0))}" y="${fmt(y+(vertical?0:h*start))}" width="${fmt(vertical?w*size:w)}" height="${fmt(vertical?h:h*size)}" fill="${stripe.color}"/>`);
      }
    }
  };
  layerRanges(design).forEach(([start,end],i)=>{
    const layer=design.layers[i],y=24+start*672,h=(end-start)*672;
    parts.push(`<g id="layer-${i+1}" data-pleats="${layer.pleats}">`);
    if(layer.pattern)parts.push(clothSvg(layer,'print'+i,30,y,940,h));
    else bands(layer.palette,30,y,940,h,layer.direction!=='horizontal',layer.repeat);
    if(!layer.pattern&&layer.direction==='both')bands(layer.trim,30,y+h*.78,940,h*.22,false,1);
    const lines=Array.from({length:Math.max(0,layer.pleats-1)},(_,j)=>`M${fmt(30+940*(j+1)/layer.pleats)} ${fmt(y)}v${fmt(h)}`).join('');
    parts.push(`<path d="${lines}" fill="none" stroke="#ffffff" stroke-opacity=".4"/><rect x="30" y="${fmt(y)}" width="940" height="${fmt(h)}" fill="none" stroke="#243e38"/></g>`);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="720" viewBox="0 0 1000 720"><title>百褶裙分层配色展开图</title><desc>每层独立褶数；配色练习图，未计入褶内布量与缝份。</desc>${parts.join('')}</svg>`;
}

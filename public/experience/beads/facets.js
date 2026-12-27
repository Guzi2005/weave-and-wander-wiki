import {roundness} from './cuts.js';
import {hasOrganicSurface,organicStamp} from './organic.js';
import {clayTint,clayGrain} from './earthenware.js';
import {materialFinish,printPalette,tint,glassParams} from './lighting.js';
import {beadMesh, WIDTHS, PITCH} from './mesh.js';
import {renderPixels,renderStamp} from './render.js';
export {WIDTHS,PITCH};
function project([x,y,z],cos,sin,foreshortening,sinPitch){
  const across=x*sin+y*cos;
  return [x*cos-y*sin,across*foreshortening-z*sinPitch,across*sinPitch+z*foreshortening];
}
function faceNormal([a,b,c]){
  const u=b.map((v,i)=>v-a[i]), v=c.map((n,i)=>n-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const length=Math.hypot(...n);
  return n.map(v=>v/length);
}
const pigments = {
  pearl:  {ambient:.69,diffuse:.38,sky:.32},
  amber:  {ambient:.50,diffuse:.64,sky:.045},
  lacquer:{ambient:.36,diffuse:.72,sky:.085},
  resin:{ambient:.66,diffuse:.43,sky:.14},
  plastic:{ambient:.64,diffuse:.46,sky:.12},
  stone:  {ambient:.51,diffuse:.53,sky:.14},
  glass:  {ambient:.59,diffuse:.53,sky:.26},
  wood:   {ambient:.65,diffuse:.38,sky:.06},
  metal:  {ambient:.40,diffuse:.71,sky:.16},
  ceramic:{ambient:.58,diffuse:.46,sky:.14},
  earthenware:{ambient:.61,diffuse:.32,sky:.035},
};
function faceColor(base,[x,y,z],material,strong){
  const {ambient,diffuse,sky}=pigments[material];
  // A warm key from the upper left and a cool sky fill, as in the workshop model preview.
  const key=Math.round(9*Math.max(0,-.51*x-.64*y+.57*z))/9;
  const bounce=Math.max(0,.65*x-.34*y+.34*z);
  const shade=strong?ambient*.63+diffuse*1.68*key:ambient+diffuse*key;
  const skyWeight=sky*(.17+bounce);
  return '#'+base.map((v,i)=>{
    const lit=v*shade+[12,5,0][i]*key;
    let mixed=lit*(1-skyWeight)+[163,197,212][i]*skyWeight;
    if(material==='pearl')mixed+=(1-Math.abs(z))*[26,4,20][i];
    if(material==='amber')mixed+=Math.max(0,.6*x+.5*y+.4*z)*[44,23,2][i];
    if(material==='lacquer'||material==='plastic'){
      const gloss=Math.max(0,-.35*x-.41*y+.84*z)**(material==='lacquer'?22:9);
      mixed+=(255-mixed)*gloss*(material==='lacquer'?.88:.48);
    }
    return Math.max(0,Math.min(255,Math.round(mixed))).toString(16).padStart(2,'0');
  }).join('');
}
const point=([x,y])=>Number(x.toFixed(2))+','+Number(y.toFixed(2));
// Only the perimeter is antialiased. Rasterizing the shared interior edges
// individually leaves pale hairlines between otherwise watertight faces.
function perimeter(frontFaces,points){
  const edges=new Map();
  for(const face of frontFaces)for(let i=0;i<face.length;i++){
    const a=face[i], b=face[(i+1)%face.length];
    if(!edges.delete(b+','+a))edges.set(a+','+b,[a,b]);
  }
  // An irregular pearl can have two silhouette loops meeting at one vertex.
  // Keep every outgoing edge; their nonzero winding reconstructs the projected surface.
  const next=new Map();
  for(const [a,b] of edges.values()){
    if(!next.has(a))next.set(a,[]);
    next.get(a).push(b);
  }
  let path='';
  while(next.size){
    let i=next.keys().next().value;
    path+='M';
    while(next.has(i)){
      path+=point(points[i])+' ';
      const exits=next.get(i),j=exits.pop();
      if(!exits.length)next.delete(i);
      i=j;
    }
    path+='Z';
  }
  return path;
}
export function beadStamp(bead,angle,clipId,pitch=PITCH,environment='studio'){
  // A centred core has radial symmetry. Sample the same optical model
  // along a diameter and let SVG resolve the edge at any zoom or print DPI.
  if(!bead.randomForm&&environment==='flat'&&bead.shape==='round'&&roundness(bead)===1&&bead.frosted?.radius&&
      !bead.frosted.offset&&!bead.form&&!bead.czech&&bead.finish?.layers?.length===0){
    const row=renderPixels(bead,0,0,environment,80,18,{width:81,height:1});
    const id=clipId+'-core',stops=[];
    for(let j=0;j<=40;j+=2){
      const i=(40+j)*4;
      stops.push(`<stop offset="${j/40}" stop-color="rgb(${row[i]},${row[i+1]},${row[i+2]})"/>`);
    }
    return `<defs><radialGradient id="${id}">${stops.join('')}</radialGradient></defs><circle r="9" fill="url(#${id})"/>`;
  }
  const rendered=renderStamp(bead,angle,pitch,environment,clipId);
  if(rendered)return rendered;
  let {shape,material,color}=bead;
  const faceted=roundness(bead)<.5,roll=(bead.angle??0)*Math.PI/180;
  if(shape==='facet'&&!faceted)shape='round';
  if(material==='earthenware')color=clayTint(color);
  if(hasOrganicSurface(shape))return organicStamp({...bead,color},angle,clipId,pitch,environment);
  const base=color.slice(1).match(/../g).map(s=>parseInt(s,16));
  const cos=Math.cos(angle),sin=Math.sin(angle);
  const mesh=beadMesh(shape,material,faceted);
  const foreshortening=Math.cos(pitch),sinPitch=Math.sin(pitch);
  const cr=Math.cos(roll),sr=Math.sin(roll);
  const points=mesh.vertices.map(([x,y,z])=>project([x,y*cr-z*sr,y*sr+z*cr],cos,sin,foreshortening,sinPitch));
  const flat=environment==='flat',strong=environment==='strong',palette=flat?printPalette(color):null;
  const gem=glassParams(bead,material);
  const clarity=gem.clarity;
  const translucent=!flat&&(material==='glass'||(clarity>=.25&&(material==='stone'||material==='amber')));
  const {transmit,frost,gloss,speckle}=gem;
  const visible=[], front=[];
  for(const face of mesh.faces){
    const vertices=face.map(i=>points[i]);
    const normal=faceNormal(vertices);
    const back=normal[2]<0;
    if(normal[2]>0)front.push(face);
    if(Math.abs(normal[2])<.001 || (back&&!translucent))continue;
    const lightNormal=back?normal.map(n=>-n):normal;
    const lit=faceted?lightNormal.map(v=>Math.round(v*5)/5):lightNormal;
    const key=-.51*lit[0]-.64*lit[1]+.57*lit[2];
    const chalk=shape==='cornelian'&&face.every(i=>Math.hypot(mesh.vertices[i][1],mesh.vertices[i][2])<5.7);
    const litFill=chalk?faceColor([245,244,239],lit,material,strong):
      flat?palette[key<-.2?0:key<.19?1:key<.77?2:3]:faceColor(base,lit,material,strong);
    // Frosted glass diffuses the internal facets into an even milky body.
    const fill=frost>.005?tint(litFill,color,frost*.55):litFill;
    // Transmitted colour comes from the projected rear facets; oblique crown faces transmit less.
    const opacity=translucent&&!back?' fill-opacity="'+Math.max(.06,1-transmit*(1-frost*.55)*(.32+.45*normal[2])).toFixed(2)+'"':'';
    visible.push({depth:vertices.reduce((sum,v)=>sum+v[2],0)/vertices.length,
      path:'<path d="M'+vertices.map(point).join(' ')+'Z" fill="'+fill+'"'+opacity+'/>'});
  }
  visible.sort((a,b)=>a.depth-b.depth);
  const outline=perimeter(front,points);
  // Blend the polygon lighting across curved polished surfaces while leaving
  // cylindrical rims, holes and the silhouette of a cut stone crisp.
  const polish=!flat&&!faceted && (shape==='round'||shape==='oval');
  const sheen=polish?.78*(.45+gloss*1.1)*(1-frost*.45):0;
  const gradient=polish?`<radialGradient id="${clipId}-polish" cx="32%" cy="25%" r="76%"><stop stop-color="${faceColor(base,[-.48,-.6,.64],material,strong)}"/><stop offset=".43" stop-color="${color}"/><stop offset="1" stop-color="${faceColor(base,[.65,.72,.24],material,strong)}"/></radialGradient>`:'';
  const finish=polish?`<path d="${outline}" fill="url(#${clipId}-polish)" opacity="${sheen.toFixed(2)}"/>`:'';
  // Light concentrates where it passes through the thinnest glass at the rim.
  const glow=translucent&&transmit>.12&&frost<.98?`<radialGradient id="${clipId}-glow" cx="50%" cy="50%" r="50%"><stop offset=".56" stop-color="${color}" stop-opacity="0"/><stop offset=".9" stop-color="${tint(color,'#f4fbff',.5)}" stop-opacity="${(transmit*.36*(1-frost)).toFixed(2)}"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>`:'';
  const grain=material==='earthenware'&&!flat?clayGrain(angle,pitch):'';
  const surface=flat?'':materialFinish(material,color,clipId,angle,bead.angle??0,strong,gem);
  return `<defs>${gradient}${glow}<clipPath id="${clipId}"><path d="${outline}"/></clipPath></defs><g clip-path="url(#${clipId})"><path d="${outline}" fill="${color}"/><g shape-rendering="crispEdges">${visible.map(f=>f.path).join('')}</g>${finish}${glow?`<path d="${outline}" fill="url(#${clipId}-glow)"/>`:''}${surface}${grain}</g>`;
}

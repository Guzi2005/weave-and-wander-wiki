import {COWRIE_RADII} from '../../library/cowrie.js';
import {hasOrganicSurface,organicStamp} from './organic.js';
import {clayTint,clayGrain} from './earthenware.js';
import {materialFinish,printPalette,tint,glassParams} from './lighting.js';
// Orthographic, face-lit meshes. Keep the same projection for the editor and shelf artwork.
export const WIDTHS = {round:1, oval:1.36, facet:1, tube:1.18, disc:.42,
  cube:1, bicone:1.22, drop:1.35, melon:1, ring:1.1, flower:1, star:1.05,
  nugget:1.28, baroque:1.18, pip:.78, lentil:1.08,cowrie:COWRIE_RADII[0]/COWRIE_RADII[1],czechFlower:1.06,czechBird:1.44};
export const PITCH = Math.PI / 5.8;
const turn = 2*Math.PI;
const meshCache = new Map();

function spinRing(count, build) {
  return Array.from({length:count},(_,i)=>build(turn*i/count));
}

function joinRings(faces,lower,upper,split=false) {
  for(let i=0;i<lower.length;i++){
    const j=(i+1)%lower.length;
    if(split)faces.push([lower[i],lower[j],upper[i]], [lower[j],upper[j],upper[i]]);
    else faces.push([lower[i],lower[j],upper[j],upper[i]]);
  }
}

function spindle(faces,width,profile,count) {
  const rings=profile.map(([x,r])=>spinRing(count,a=>[width*x,9*r*Math.cos(a),9*r*Math.sin(a)]));
  faces.push([...rings[0]].reverse());
  for(let i=1;i<rings.length;i++)joinRings(faces,rings[i-1],rings[i]);
  faces.push(rings.at(-1));
}

// Extrude the silhouette through a bevel. Radial fans also cap concave petals and star points.
function mouldedBead(faces,outline,profile) {
  const rings=profile.map(([scale,z])=>outline.map(([x,y])=>[x*scale,y*scale,z]));
  for(let i=1;i<rings.length;i++)joinRings(faces,rings[i-1],rings[i]);
  const bottom=[0,0,profile[0][1]], top=[0,0,profile.at(-1)[1]];
  for(let i=0;i<outline.length;i++){
    const j=(i+1)%outline.length;
    faces.push([bottom,rings[0][j],rings[0][i]],[top,rings.at(-1)[i],rings.at(-1)[j]]);
  }
}

function beadMesh(shape,material,faceted) {
  const key=shape+'-'+material+'-'+faceted;
  if(meshCache.has(key))return meshCache.get(key);
  const width=9*WIDTHS[shape], faces=[];
  if(shape==='tube'||shape==='disc'){
    // A bevelled sleeve with an actual bore. Traverse its outside and return along the hole.
    const bevel=shape==='disc'?.27:.12;
    const profile=[[-1,.23],[-1,.80],[-1+bevel,1],[1-bevel,1],[1,.80],[1,.23]];
    const rings=profile.map(([x,r])=>spinRing(faceted?7:16,a=>[width*x,8.8*r*Math.cos(a+.17),8.8*r*Math.sin(a+.17)]));
    rings.forEach((ring,i)=>joinRings(faces,ring,rings[(i+1)%rings.length]));
  }else if(shape==='ring'){
    const profile=[[.52,-2.2],[.84,-3.2],[1,-1],[1,1],[.84,3.2],[.52,2.2],[.46,0]];
    const rings=profile.map(([r,z])=>spinRing(faceted?10:18,a=>[width*r*Math.cos(a),9*r*Math.sin(a),z]));
    rings.forEach((ring,i)=>joinRings(faces,ring,rings[(i+1)%rings.length]));
  }else if(shape==='bicone'||shape==='drop'){
    const profile=shape==='bicone'?[[-1,.14],[-.05,1],[.05,1],[1,.14]]
      :[[-1,.09],[-.5,.52],[.18,1],[.64,.9],[.91,.55],[1,.18]];
    spindle(faces,width,profile,faceted?7:14);
  }else if(shape==='nugget'){
    const outline=[[-1,-.22],[-.73,-.78],[-.17,-.93],[.62,-.62],[1,-.10],[.81,.46],[.16,.86],[-.70,.63]];
    mouldedBead(faces,outline.map(([x,y])=>[width*x,9*y]),[[.58,-4.2],[1,-1.2],[.89,2.1],[.56,5]]);
  }else if(shape==='pip'||shape==='lentil'){
    const petal=shape==='pip';
    const outline=spinRing(18,a=>[width*Math.cos(a)*(petal?.82+.24*Math.sin(a):1),
      petal?9*Math.sin(a)+3:9*Math.sin(a)]);
    mouldedBead(faces,outline,petal?[[.56,-2.3],[1,-.7],[.94,.9],[.48,2.8]]:
      [[.22,-3.9],[.76,-2.5],[1,0],[.76,2.5],[.22,3.9]]);
  }else if(shape==='cube'){
    const outline=[[-7,-9],[7,-9],[9,-7],[9,7],[7,9],[-7,9],[-9,7],[-9,-7]];
    mouldedBead(faces,outline,[[.80,-6.8],[1,-5.1],[1,5.1],[.80,6.8]]);
  }else if(shape==='star'||shape==='flower'){
    const star=shape==='star';
    const outline=spinRing(star?10:30,a=>{
      const r=star?(.72+.28*Math.cos(5*a)):(.79+.21*Math.cos(5*a));
      return [width*r*Math.cos(a),9*r*Math.sin(a)];
    });
    mouldedBead(faces,outline,[[.68,-2.7],[1,-.8],[1,.6],[star?.52:.33,3.4]]);
  }else{
    const cut=faceted&&shape!=='melon';
    const crystalline=material==='glass'||material==='stone';
    const melon=shape==='melon';
    const polishedSphere=!cut&&!melon&&(material==='pearl'||material==='amber');
    const count=melon?32:cut?8:polishedSphere?32:22;
    const profile=cut ? [[.24,-.91,0],[1,-.16,1],[1,.03,1],[.58,.71,2]]
      : polishedSphere?Array.from({length:13},(_,i)=>{
        const latitude=(i-6)*Math.PI/12;
        return [Math.max(.045,Math.cos(latitude)),Math.sin(latitude),0];
      }):[[.20,-.97,0],[.72,-.67,1],[1,-.09,2],[.91,.39,3],[.57,.82,4],[.14,.98,5]];
    const rings=profile.map(([r,z,offset])=>spinRing(count,a=>{
      const phase=.19+(crystalline&&!melon ? offset*Math.PI/count : 0);
      const radius=melon?r*(.86+.14*Math.cos(8*a)):r;
      return [width*radius*Math.cos(a+phase),9*radius*Math.sin(a+phase),9*z];
    }));
    faces.push([...rings[0]].reverse());
    for(let i=1;i<rings.length;i++)joinRings(faces,rings[i-1],rings[i],cut);
    faces.push(rings.at(-1));
  }
  const vertices=[...new Set(faces.flat())];
  const mesh={vertices,faces:faces.map(face=>face.map(vertex=>vertices.indexOf(vertex)))};
  meshCache.set(key,mesh);
  return mesh;
}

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
  let {shape,material,color}=bead;
  const faceted=bead.faceted??(shape==='facet'),roll=(bead.angle??0)*Math.PI/180;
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
    const litFill=flat?palette[key<-.2?0:key<.19?1:key<.77?2:3]:faceColor(base,lit,material,strong);
    // Frosted glass diffuses the internal facets into an even milky body.
    const fill=frost>.005?tint(litFill,color,frost*.55):litFill;
    // Transmitted colour comes from the projected rear facets; oblique crown faces transmit less.
    const opacity=translucent&&!back?' fill-opacity="'+Math.max(.34,1-transmit*(1-frost*.55)*(.32+.45*normal[2])).toFixed(2)+'"':'';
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

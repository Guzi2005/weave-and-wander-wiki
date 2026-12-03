import {COWRIE_RADII,COWRIE_GROOVE,cowriePoint,slitCentre,slitWidth} from '../../library/cowrie.js';
// Orthographic, face-lit meshes. Keep the same projection for the editor and shelf artwork.
export const WIDTHS = {round:1, oval:1.36, facet:1, tube:1.18, disc:.42,
  cube:1, bicone:1.22, drop:1.35, melon:1, ring:1.1, flower:1, star:1.05,
  nugget:1.28, baroque:1.18, pip:.78, lentil:1.08,cowrie:COWRIE_RADII[0]/COWRIE_RADII[1]};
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

function cowrieFaces(faces){
  const scale=9/COWRIE_RADII[1], rings=[];
  const vertex=(x,y,z)=>{
    const [sx,sy,sz,groove]=cowriePoint(x,y,z);
    return [sx*scale,sy*scale,sz*scale,groove];
  };
  // Sample the narrowing mouth explicitly, so its lips survive at bracelet scale.
  for(let i=1;i<40;i++){
    const x=-Math.cos(Math.PI*i/40), r=Math.sqrt(1-x*x);
    const centre=slitCentre(x), edge=slitWidth(x);
    const fit=Math.min(1,.84*r/(Math.abs(centre)+edge+.055));
    const lip=[edge+.055,edge-.025,0,-edge+.025,-edge-.055].map(y=>Math.asin((centre+y)*fit/r));
    const angles=[...Array.from({length:5},(_,j)=>Math.PI+(lip[0]-Math.PI)*j/5),...lip,
      ...Array.from({length:4},(_,j)=>lip[4]+(-Math.PI-lip[4])*(j+1)/5)];
    rings.push(angles.map(a=>vertex(x,r*Math.sin(a),r*Math.cos(a))));
  }
  const left=vertex(-1,0,0),right=vertex(1,0,0),last=rings.at(-1);
  for(let j=0;j<last.length;j++){
    const k=(j+1)%last.length;
    faces.push([left,rings[0][k],rings[0][j]],[right,last[j],last[k]]);
  }
  for(let i=1;i<rings.length;i++)joinRings(faces,rings[i-1],rings[i],true);
}

function beadMesh(shape,material) {
  const key=shape+'-'+material;
  if(meshCache.has(key))return meshCache.get(key);
  const width=9*WIDTHS[shape], faces=[];
  if(shape==='cowrie'){
    cowrieFaces(faces);
  }else if(shape==='tube'||shape==='disc'){
    // A bevelled sleeve with an actual bore. Traverse its outside and return along the hole.
    const bevel=shape==='disc'?.27:.12;
    const profile=[[-1,.23],[-1,.80],[-1+bevel,1],[1-bevel,1],[1,.80],[1,.23]];
    const rings=profile.map(([x,r])=>spinRing(10,a=>[width*x,8.8*r*Math.cos(a+.17),8.8*r*Math.sin(a+.17)]));
    rings.forEach((ring,i)=>joinRings(faces,ring,rings[(i+1)%rings.length]));
  }else if(shape==='ring'){
    const profile=[[.52,-2.2],[.84,-3.2],[1,-1],[1,1],[.84,3.2],[.52,2.2],[.46,0]];
    const rings=profile.map(([r,z])=>spinRing(18,a=>[width*r*Math.cos(a),9*r*Math.sin(a),z]));
    rings.forEach((ring,i)=>joinRings(faces,ring,rings[(i+1)%rings.length]));
  }else if(shape==='bicone'||shape==='drop'){
    const profile=shape==='bicone'?[[-1,.14],[-.05,1],[.05,1],[1,.14]]
      :[[-1,.09],[-.5,.52],[.18,1],[.64,.9],[.91,.55],[1,.18]];
    spindle(faces,width,profile,shape==='bicone'?8:12);
  }else if(shape==='nugget'){
    const outline=[[-1,-.22],[-.73,-.78],[-.17,-.93],[.62,-.62],[1,-.10],[.81,.46],[.16,.86],[-.70,.63]];
    mouldedBead(faces,outline.map(([x,y])=>[width*x,9*y]),[[.58,-4.2],[1,-1.2],[.89,2.1],[.56,5]]);
  }else if(shape==='baroque'){
    // Unequal lobes and an off-centre neck give the pearl a different profile on each side.
    const sections=[[-1,.14,1,0],[-.83,.52,.5,.4],[-.55,.48,-.1,.9],[-.27,.85,-.9,.4],
      [.13,1,-.5,0],[.51,.88,.6,-.3],[.83,.56,1,.1],[1,.17,.5,.4]];
    const rings=sections.map(([x,r,dy,dz])=>spinRing(14,a=>{
      const lobe=r*(1+.12*Math.cos(3*a+2*x)+.07*Math.sin(2*a-4*x));
      return [width*x,dy+8.3*lobe*Math.cos(a),dz+7.6*lobe*Math.sin(a)];
    }));
    faces.push([...rings[0]].reverse(),rings.at(-1));
    for(let i=1;i<rings.length;i++)joinRings(faces,rings[i-1],rings[i],true);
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
    const cut=shape==='facet';
    const crystalline=material==='glass'||material==='stone';
    const melon=shape==='melon';
    const count=melon?32:cut?8:crystalline?10:14;
    const profile=cut ? [[.24,-.91,0],[1,-.16,1],[1,.03,1],[.58,.71,2]]
      : [[.20,-.97,0],[.72,-.67,1],[1,-.09,2],[.91,.39,3],[.57,.82,4],[.14,.98,5]];
    const rings=profile.map(([r,z,offset])=>spinRing(count,a=>{
      const phase=.19+(crystalline&&!melon ? offset*Math.PI/count : 0);
      const radius=melon?r*(.86+.14*Math.cos(8*a)):r;
      return [width*radius*Math.cos(a+phase),9*radius*Math.sin(a+phase),9*z];
    }));
    faces.push([...rings[0]].reverse());
    for(let i=1;i<rings.length;i++)joinRings(faces,rings[i-1],rings[i],crystalline);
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
  stone:  {ambient:.51,diffuse:.53,sky:.14},
  glass:  {ambient:.59,diffuse:.53,sky:.26},
  wood:   {ambient:.65,diffuse:.38,sky:.06},
  metal:  {ambient:.40,diffuse:.71,sky:.16},
  ceramic:{ambient:.58,diffuse:.46,sky:.14},
};
const grooveColor=COWRIE_GROOVE.slice(1).match(/../g).map(c=>parseInt(c,16));
function faceColor(base,[x,y,z],material,groove){
  const {ambient,diffuse,sky}=pigments[material];
  // A warm key from the upper left and a cool sky fill, as in the workshop model preview.
  const key=Math.round(9*Math.max(0,-.51*x-.64*y+.57*z))/9;
  const bounce=Math.max(0,.65*x-.34*y+.34*z);
  const shade=ambient+diffuse*key;
  const skyWeight=sky*(.17+bounce);
  return '#'+base.map((v,i)=>{
    const lit=v*shade+[12,5,0][i]*key;
    const mixed=lit*(1-skyWeight)+[163,197,212][i]*skyWeight;
    return Math.max(0,Math.min(255,Math.round(mixed+(grooveColor[i]-mixed)*groove))).toString(16).padStart(2,'0');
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
export function beadStamp({shape,material,color},angle,clipId,pitch=PITCH){
  const base=color.slice(1).match(/../g).map(s=>parseInt(s,16));
  const cos=Math.cos(angle),sin=Math.sin(angle);
  const mesh=beadMesh(shape,material);
  const foreshortening=Math.cos(pitch),sinPitch=Math.sin(pitch);
  const points=mesh.vertices.map(v=>project(v,cos,sin,foreshortening,sinPitch));
  const glass=material==='glass', visible=[], front=[];
  for(const face of mesh.faces){
    const vertices=face.map(i=>points[i]);
    const normal=faceNormal(vertices);
    const back=normal[2]<0;
    if(normal[2]>0)front.push(face);
    if(Math.abs(normal[2])<.001 || (back&&!glass))continue;
    const lightNormal=back?normal.map(n=>-n):normal;
    const groove=shape==='cowrie'?face.reduce((sum,i)=>sum+mesh.vertices[i][3],0)/face.length:0;
    const fill=faceColor(base,lightNormal,material,groove);
    // Transmitted colour comes from the projected rear facets; oblique crown faces transmit less.
    const opacity=glass&&!back?' fill-opacity="'+(.77-.36*normal[2]).toFixed(2)+'"':'';
    visible.push({depth:vertices.reduce((sum,v)=>sum+v[2],0)/vertices.length,
      path:'<path d="M'+vertices.map(point).join(' ')+'Z" fill="'+fill+'"'+opacity+'/>'});
  }
  visible.sort((a,b)=>a.depth-b.depth);
  const outline=perimeter(front,points);
  return `<defs><clipPath id="${clipId}"><path d="${outline}"/></clipPath></defs><g clip-path="url(#${clipId})"><path d="${outline}" fill="${color}"/><g shape-rendering="crispEdges">${visible.map(f=>f.path).join('')}</g></g>`;
}

// Orthographic, face-lit meshes. Keep the same projection for the editor and shelf artwork.
export const WIDTHS = {round:1, oval:1.36, facet:1, tube:1.18, disc:.42};
export const PITCH = Math.PI / 5.8;
export const FORESHORTENING = Math.cos(PITCH);
const sinPitch = Math.sin(PITCH);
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

function beadMesh(shape,material) {
  const key=shape+'-'+material;
  if(meshCache.has(key))return meshCache.get(key);
  const width=9*WIDTHS[shape], faces=[];
  if(shape==='tube'||shape==='disc'){
    // A bevelled sleeve with an actual bore. Traverse its outside and return along the hole.
    const bevel=shape==='disc'?.27:.12;
    const profile=[[-1,.23],[-1,.80],[-1+bevel,1],[1-bevel,1],[1,.80],[1,.23]];
    const rings=profile.map(([x,r])=>spinRing(10,a=>[width*x,8.8*r*Math.cos(a+.17),8.8*r*Math.sin(a+.17)]));
    rings.forEach((ring,i)=>joinRings(faces,ring,rings[(i+1)%rings.length]));
  }else{
    const cut=shape==='facet';
    const crystalline=material==='glass'||material==='stone';
    const count=cut?8:crystalline?10:14;
    const profile=cut ? [[.24,-.91,0],[1,-.16,1],[1,.03,1],[.58,.71,2]]
      : [[.20,-.97,0],[.72,-.67,1],[1,-.09,2],[.91,.39,3],[.57,.82,4],[.14,.98,5]];
    const rings=profile.map(([r,z,offset])=>spinRing(count,a=>{
      const phase=.19+(crystalline ? offset*Math.PI/count : 0);
      return [width*r*Math.cos(a+phase),9*r*Math.sin(a+phase),9*z];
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

function project([x,y,z],cos,sin){
  const across=x*sin+y*cos;
  return [x*cos-y*sin,across*FORESHORTENING-z*sinPitch,across*sinPitch+z*FORESHORTENING];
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
function faceColor(base,[x,y,z],material){
  const {ambient,diffuse,sky}=pigments[material];
  // A warm key from the upper left and a cool sky fill, as in the workshop model preview.
  const key=Math.round(9*Math.max(0,-.51*x-.64*y+.57*z))/9;
  const bounce=Math.max(0,.65*x-.34*y+.34*z);
  const shade=ambient+diffuse*key;
  const skyWeight=sky*(.17+bounce);
  return '#'+base.map((v,i)=>{
    const lit=v*shade+[12,5,0][i]*key;
    const mixed=lit*(1-skyWeight)+[163,197,212][i]*skyWeight;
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
  const next=new Map(edges.values());
  let path='';
  while(next.size){
    let i=next.keys().next().value;
    path+='M';
    while(next.has(i)){
      path+=point(points[i])+' ';
      const j=next.get(i);next.delete(i);i=j;
    }
    path+='Z';
  }
  return path;
}
export function beadStamp({shape,material,color},angle,clipId){
  const base=color.slice(1).match(/../g).map(s=>parseInt(s,16));
  const cos=Math.cos(angle),sin=Math.sin(angle);
  const mesh=beadMesh(shape,material);
  const points=mesh.vertices.map(v=>project(v,cos,sin));
  const glass=material==='glass', visible=[], front=[];
  for(const face of mesh.faces){
    const vertices=face.map(i=>points[i]);
    const normal=faceNormal(vertices);
    const back=normal[2]<0;
    if(normal[2]>0)front.push(face);
    if(Math.abs(normal[2])<.001 || (back&&!glass))continue;
    const lightNormal=back?normal.map(n=>-n):normal;
    const fill=faceColor(base,lightNormal,material);
    // Transmitted colour comes from the projected rear facets; oblique crown faces transmit less.
    const opacity=glass&&!back?' fill-opacity="'+(.77-.36*normal[2]).toFixed(2)+'"':'';
    visible.push({depth:vertices.reduce((sum,v)=>sum+v[2],0)/vertices.length,
      path:'<path d="M'+vertices.map(point).join(' ')+'Z" fill="'+fill+'"'+opacity+'/>'});
  }
  visible.sort((a,b)=>a.depth-b.depth);
  const outline=perimeter(front,points);
  return `<defs><clipPath id="${clipId}"><path d="${outline}"/></clipPath></defs><g clip-path="url(#${clipId})"><path d="${outline}" fill="${color}"/><g shape-rendering="crispEdges">${visible.map(f=>f.path).join('')}</g></g>`;
}

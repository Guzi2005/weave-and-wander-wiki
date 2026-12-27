import {dieWidths} from './czech.js';
import {isRocaille,rocailleMesh,rocailleWidths} from './rocailles.js';
import {COWRIE_RADII} from '../../library/cowrie.js';
import {cutWidths,isCut,gemMesh} from './cuts.js';
import {SEED_WIDTH} from './seeds.js';
export const WIDTHS = {round:1, oval:1.36, facet:1, tube:1.18, disc:.42,
  cube:1, bicone:1.22, drop:1.35, melon:1, ring:1.1, flower:1, star:1.05,...rocailleWidths,
  nugget:1.28, baroque:1.18, clover:1,pip:.78, lentil:1.08,cowrie:COWRIE_RADII[0]/COWRIE_RADII[1],czechFlower:1.06,czechBird:1.44,...dieWidths,...cutWidths,seed:SEED_WIDTH};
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

export function beadMesh(shape,material,faceted) {
  const key=shape+'-'+material+'-'+faceted;
  if(meshCache.has(key))return meshCache.get(key);
  if(isRocaille(shape)){
    const mesh=rocailleMesh(shape);meshCache.set(key,mesh);return mesh;
  }
  if(isCut(shape)){
    const mesh=gemMesh(shape);meshCache.set(key,mesh);return mesh;
  }
  const width=9*WIDTHS[shape], faces=[];
  if(shape==='tube'||shape==='disc'){
    // A bevelled sleeve with an actual bore. Traverse its outside and return along the hole.
    const bevel=shape==='disc'?.27:.12;
    const profile=[[-1,.23],[-1,.80],[-1+bevel,1],[1-bevel,1],[1,.80],[1,.23]];
    const rings=profile.map(([x,r])=>spinRing(faceted?7:48,a=>[width*x,8.8*r*Math.cos(a+.17),8.8*r*Math.sin(a+.17)]));
    rings.forEach((ring,i)=>joinRings(faces,ring,rings[(i+1)%rings.length]));
  }else if(shape==='ring'){
    const profile=[[.52,-2.2],[.84,-3.2],[1,-1],[1,1],[.84,3.2],[.52,2.2],[.46,0]];
    const rings=profile.map(([r,z])=>spinRing(faceted?10:48,a=>[width*r*Math.cos(a),9*r*Math.sin(a),z]));
    rings.forEach((ring,i)=>joinRings(faces,ring,rings[(i+1)%rings.length]));
  }else if(shape==='bicone'||shape==='drop'){
    const profile=shape==='bicone'?[[-1,.14],[-.05,1],[.05,1],[1,.14]]
      :[[-1,.09],[-.5,.52],[.18,1],[.64,.9],[.91,.55],[1,.18]];
    spindle(faces,width,profile,faceted?7:48);
  }else if(shape==='nugget'){
    const outline=[[-1,-.22],[-.73,-.78],[-.17,-.93],[.62,-.62],[1,-.10],[.81,.46],[.16,.86],[-.70,.63]];
    mouldedBead(faces,outline.map(([x,y])=>[width*x,9*y]),[[.58,-4.2],[1,-1.2],[.89,2.1],[.56,5]]);
  }else if(shape==='pip'||shape==='lentil'){
    const petal=shape==='pip';
    const outline=spinRing(48,a=>[width*Math.cos(a)*(petal?.82+.24*Math.sin(a):1),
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
    const count=melon?64:cut?8:polishedSphere?32:22;
    const profile=cut ? [[.24,-.91,0],[1,-.16,1],[1,.03,1],[.58,.71,2]]
      : polishedSphere||melon?Array.from({length:13},(_,i)=>{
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


export const beadWidth=bead=>WIDTHS[bead.shape]*(bead.form?.length??1);

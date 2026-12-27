// Width relative to the nominal diameter. Local +Z faces the table.
const cuts={
  brilliant:['圆钻',1],asscher:['阿斯切',1],ovalCut:['椭圆切',.76],pearCut:['梨形',.68],
  princess:['公主方',1],emerald:['祖母绿切',.72],radiant:['雷迪恩',.78],marquise:['马眼',.52],
  trapezoid:['梯形',.7],kite:['风筝形',.76],triangle:['三角形',1.1],hexagon:['六边形',1.08],
};
export const cutNames=Object.fromEntries(Object.entries(cuts).map(([k,v])=>[k,v[0]]));
export const cutWidths=Object.fromEntries(Object.entries(cuts).map(([k,v])=>[k,v[1]]));
export const isCut=shape=>Object.hasOwn(cuts,shape);
export function roundness(bead){
  if(['cowrie','baroque','seed'].includes(bead.shape))return 1;
  if(bead.czech?.method==='fire'&&['round','oval'].includes(bead.shape)&&bead.faceted===undefined)return bead.roundness??.54;
  return bead.roundness??((bead.faceted??(bead.shape==='facet'||isCut(bead.shape)))?0:1);
}
const rectangle=(a,b)=>[[-a,-1],[a,-1],[1,-b],[1,b],[a,1],[-a,1],[-1,b],[-1,-b]];
function outline(shape){
  switch(shape){
    case 'asscher':return rectangle(.57,.57);
    case 'emerald':return rectangle(.7,.8);
    case 'radiant':return rectangle(.72,.78);
    case 'princess':return [[-1,-1],[1,-1],[1,1],[-1,1]];
    case 'trapezoid':return [[-.41,-1],[.41,-1],[1,1],[-1,1]];
    case 'kite':return [[0,-1],[1,-.27],[0,1],[-1,-.27]];
    case 'triangle':return [[0,-1],[1,.8],[-1,.8]];
    case 'hexagon':return [[-.52,-.89],[.52,-.89],[1,0],[.52,.89],[-.52,.89],[-1,0]];
    default:return Array.from({length:24},(_,i)=>{
      const a=i*Math.PI/12,x=Math.sin(a),y=-Math.cos(a);
      if(shape==='marquise')return [Math.sign(x)*(1-y*y),y];
      if(shape==='pearCut')return [x*Math.sqrt(1+y)*.87,y];
      return [x,y];
    });
  }
}

// Separate girdle, crown and pavilion. Stepped cuts keep planar trapezoids.
// Brilliant crowns alternate main facets and stars around a smaller table.
export function gemMesh(shape){
  const vertices=[],faces=[],points=outline(shape),n=points.length;
  const step=['asscher','emerald','kite','trapezoid'].includes(shape);
  const ring=(radius,z,coords=points)=>coords.map(([x,y])=>
    vertices.push([x*9*cutWidths[shape]*radius,y*9*radius,z])-1);
  function join(low,high){
    low.forEach((v,i)=>{
      const j=(i+1)%low.length;
      faces.push([v,low[j],high[j],high[i]]);
    });
  }
  const lower=ring(1,-.45),upper=ring(1,.35);
  join(lower,upper);
  if(step){
    const rings=[ring(.26,-6.5),ring(.54,-4.85),ring(.8,-2.72),lower,upper,
      ring(.93,1.52),ring(.81,2.68),ring(.67,3.5),ring(.57,3.82)];
    rings.forEach((r,i)=>{if(i&&i!==4)join(rings[i-1],r);});
    faces.push([...rings[0]].reverse(),rings.at(-1));
  }else{
    const stride=n===24?3:1;
    const corners=points.filter((_,i)=>i%stride===0);
    const between=corners.map(([x,y],i)=>{
      const [u,v]=corners[(i+1)%corners.length];return [(u+x)/2,(v+y)/2];
    });
    const table=ring(shape==='princess'?.7:.57,3.55,corners);
    const stars=ring(stride===3?.91:.84,2.11,between);
    const keel=ring(.61,-3.87,between);
    const tip=vertices.push([0,0,-7.25])-1;
    faces.push(table);
    table.forEach((t,i)=>{
      const j=(i+1)%table.length,prev=(i+table.length-1)%table.length;
      const k=i*stride;
      faces.push([t,stars[i],table[j]],[upper[k],stars[i],t],[upper[k],t,stars[prev]]);
      faces.push([lower[k],keel[prev],tip],[lower[k],tip,keel[i]]);
      for(let m=k;m<k+stride;m++){
        const next=(m+1)%n;
        faces.push([upper[m],upper[next],stars[i]],[lower[next],lower[m],keel[i]]);
      }
    });
  }
  return {vertices,faces};
}

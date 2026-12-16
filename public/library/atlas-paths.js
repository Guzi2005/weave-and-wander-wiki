import {loadWorldMapData,topologyGeometryPath,worldBorders} from './world-map.js';
import {flattenWorldPoint} from './atlas-projection.js';

// Remove subpixel steps only on the overview. Shared arcs are projected once,
// before any country reverses them. Keep endpoints and small island rings.
export async function atlasPaths(){
  const {topology,data}=await loadWorldMapData();
  const arcs=topology.arcs.map(arc=>{
    const out=[];
    for(let i=0;i<arc.length;i++){
      const point=flattenWorldPoint(arc[i]),last=out.at(-1);
      if(arc.length>5 && last && i!==arc.length-1 && Math.abs(last[0]-point[0])+Math.abs(last[1]-point[1])<.045)continue;
      out.push(point);
    }
    return out.length>=4?out:arc.map(flattenWorldPoint);
  });
  const flat={...topology,arcs},project=p=>p;
  const paths=flat.objects['分国设色无底色'].geometries;
  return {
    context:(flat.objects['地理背景']?.geometries||[]).map(g=>topologyGeometryPath(flat,g)).join(' '),
    countries:data.countries.map(({featureIndex,name,m49Code,isoAlpha2})=>({name,m49Code,isoAlpha2,d:topologyGeometryPath(flat,paths[featureIndex])})),
    borders:worldBorders(flat,project)
  };
}

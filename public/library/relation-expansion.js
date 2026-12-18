// Expansion is independent of the arrow drawn on the canvas. Declare a
// hierarchy parent first. Each adjacency stores its own traversal direction.
/**
 * @typedef {{mode:'both'|'one-hop'|'manual'|'bridge'} |
 *   {mode:'one-way',direction:'up'|'down',opposite?:'one-hop'|'manual'}} Expansion
 */
export const both={mode:'both'};
export const bridge={mode:'bridge'};
export const branches={mode:'one-way',direction:'down',opposite:'one-hop'};
export const distribution={mode:'one-way',direction:'down',opposite:'manual'};

/** @param {Expansion} expansion */
export function expansionPair(expansion){
  return ['down','up'].map(traversal=>({expansion,traversal}));
}

// Keep existing hand-built graphs and older data readable.
const geographic=n=>['region','division','worldMap','ethnoRegion'].includes(n?.kind);
const parents=new Set(['所属地区','所属国家','所属省份','上级区划','所属市州','所属地市']);
export function expansionOf(from,to,edge){
  if(edge.expansion)return edge;
  if(geographic(from)&&geographic(to)){
    if(parents.has(edge.label))return {expansion:bridge,traversal:'up'};
    if(/^(下辖|所辖|所属地域标签|收录于世界地图|收录国家与地区)/.test(edge.label))return {expansion:bridge};
  }
  if(geographic(from)&&to.kind==='ethnic')return {expansion:distribution,traversal:'up'};
  if(from.kind==='ethnic'&&to.kind==='ethnic'&&edge.label==='所属民族')
    return {expansion:branches,traversal:'up'};
  return {expansion:both};
}

export function expansionMode({expansion,traversal}){
  if(expansion.mode!=='one-way')return expansion.mode;
  return traversal===expansion.direction?'both':expansion.opposite||'blocked';
}

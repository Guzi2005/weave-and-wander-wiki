import catalog from './greg-groups.json' with {type:'json'};

export const hasGreg=code=>Object.hasOwn(catalog.countries,code);
export const gregRegion=id=>/^world-\d{3}$/.test(id)&&hasGreg(id.slice(6));
export const gregLabel='民族分布（GREG）';

// G1ID/G2ID/G3ID share one namespace. Neither country nor list position
// participates in colour assignment. Keep adjacent IDs far apart in hue.
const swatches=new Map([
  [18,'#f3d6d6'],[494,'#f1e6c4'], // Preserve the Japan legend.
  [944,'#a9cadf'],[1157,'#94c5b5'],[911,'#e6b5ba'],[226,'#c9c1e3'],
  [633,'#eaca9b'],[398,'#c6d8aa'],[275,'#e4b0a0']
]);
export function gregColor(id){
  if(swatches.has(id))return swatches.get(id);
  const hue=(id*137.508)%360;
  return 'hsl('+hue.toFixed(2)+' '+(30+id%5*4)+'% '+(68+id%7*2.5)+'%)';
}

const chunks=new Map();
async function loadChunk(key){
  if(!chunks.has(key))chunks.set(key,fetch(new URL('./greg/'+key+'.json',import.meta.url)).then(r=>{
    if(!r.ok)throw Error('GREG');
    return r.json();
  }).catch(error=>{chunks.delete(key);throw error;}));
  return chunks.get(key);
}
export async function gregRows(code){
  if(code&&!hasGreg(code))throw Error('未知地区');
  const keys=code?[catalog.countries[code]]:[...new Set(Object.values(catalog.countries))];
  const data=await Promise.all(keys.map(loadChunk));
  return code?[[code,data[0][code]]]:data.flatMap(chunk=>Object.entries(chunk));
}

export function gregLegend(parent,ids){
  for(const id of ids){
    const [native,zh]=catalog.groups[id];
    const item=document.createElement('span');
    item.style.setProperty('--lt-fill',gregColor(id));
    item.textContent=zh||native;
    item.title=native;
    parent.append(item);
  }
}

export function gregName(ids){
  const names=ids.map(id=>catalog.groups[id]);
  const native=names.map(([n])=>n).join(' / ');
  return names.some(([,zh])=>zh)?names.map(([n,zh])=>zh||n).join('、')+' · '+native:native;
}

// Equal bands indicate co-occurrence, never population shares.
export function gregPaint(group,svgNode){
  const defs=svgNode('defs');
  group.append(defs);
  const patterns=new Map();
  function paint(ids){
    if(ids.length===1)return gregColor(ids[0]);
    const key='greg-'+ids.join('-');
    if(!patterns.has(key)){
      const pattern=svgNode('pattern',{id:key,patternUnits:'userSpaceOnUse',width:ids.length,height:1});
      ids.forEach((id,x)=>pattern.append(svgNode('rect',{x,y:0,width:1,height:1,fill:gregColor(id),'shape-rendering':'crispEdges'})));
      defs.append(pattern);
      patterns.set(key,pattern);
    }
    return 'url(#'+key+')';
  }
  function resize(units){
    for(const pattern of patterns.values())pattern.setAttribute('patternTransform','rotate(35) scale('+units*4+')');
  }
  return {paint,resize};
}

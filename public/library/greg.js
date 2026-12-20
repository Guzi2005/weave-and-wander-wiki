import catalog from './greg-groups.json' with {type:'json'};

export const hasGreg=code=>Object.hasOwn(catalog.countries,code);
export const gregRegion=id=>/^world-\d{3}$/.test(id)&&hasGreg(id.slice(6));
export const gregLabel='历史分布（GREG，1960年代初）';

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
// Chinese domestic names for historical GREG categories. Keep the original
// ID and label for comparison, especially for cross-border groups.
const chinaNames={
  4:'阿昌族',269:'羌族',275:'汉族',288:'壮族',322:'达斡尔族',360:'鄂温克族',
  430:'哈尼族',453:'回族',507:'景颇族',525:'高山族',542:'哈萨克族',543:'仡佬族',
  566:'柯尔克孜族',577:'朝鲜族',609:'拉祜族',632:'傈僳族',635:'珞巴族',684:'满族',
  702:'毛南族',748:'苗族',762:'蒙古族',781:'仫佬族',797:'纳西族',800:'赫哲族',
  827:'怒族',847:'鄂伦春族',861:'德昂族',866:'塔吉克族',873:'保安族',921:'布朗族',
  925:'布依族',952:'撒拉族',967:'裕固族',991:'畲族',1003:'水族',1005:'锡伯族',
  1064:'塔塔尔族',1067:'傣族',1090:'藏族',1139:'土家族',1140:'土族',1142:'独龙族',
  1143:'侗族',1144:'东乡族',1156:'维吾尔族',1170:'乌孜别克族',1176:'京族',
  1177:'佤族',1229:'瑶族',1235:'彝族',1249:'黎族',1250:'白族'
};
// Only match an explicit domestic category. A branch never inherits the parent polygon.
export function ethnicGregId(name){
  const match=Object.entries(chinaNames).find(([,zh])=>zh===name);
  return match?Number(match[0]):undefined;
}
export function singleGroupRows(rows,groupId){
  if(groupId==null)return rows;
  return rows.filter(([ids])=>ids.includes(groupId)).map(([,d])=>[[groupId],d]);
}
const groupNames=(id,code)=>{
  const [native,zh]=catalog.groups[id];
  return [native,code==='156'?chinaNames[id]||zh:zh];
};

export function gregDistribution(code,domestic,world){
  const wanted=new Set(domestic.flatMap(([ids])=>ids));
  const result=[[code,domestic]];
  for(const [other,rows] of world){
    if(other===code)continue;
    const matches=[];
    for(const [ids,d] of rows){
      const shared=ids.filter(id=>wanted.has(id));
      if(shared.length)matches.push([shared,d]);
    }
    if(matches.length)result.push([other,matches]);
  }
  return result;
}

// A single group may be absent from the home country (e.g. GREG 221 in China).
export function gregGroupAreas(world,groupId){
  return world.map(([code,rows])=>[code,singleGroupRows(rows,groupId)]).filter(([,rows])=>rows.length);
}
export async function gregRows(code,abroad=false,groupId){
  if(groupId!=null)return gregGroupAreas(await gregRows(abroad?'':code),groupId);
  if(code&&!hasGreg(code))throw Error('未知地区');
  if(code&&abroad){
    const [local,world]=await Promise.all([loadChunk(catalog.countries[code]),gregRows('')]);
    return gregDistribution(code,local[code],world);
  }
  const keys=code?[catalog.countries[code]]:[...new Set(Object.values(catalog.countries))];
  const data=await Promise.all(keys.map(loadChunk));
  return code?[[code,data[0][code]]]:data.flatMap(chunk=>Object.entries(chunk));
}

export function gregLegend(parent,ids,code){
  for(const id of ids){
    const [native,zh]=groupNames(id,code);
    const item=document.createElement('span');
    item.style.setProperty('--lt-fill',gregColor(id));
    item.textContent=zh||native;
    item.title=native;
    parent.append(item);
  }
}

export function gregName(ids,code){
  const names=ids.map(id=>groupNames(id,code));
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

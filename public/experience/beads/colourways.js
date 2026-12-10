import {CZECH_PRESETS,defaults} from './czech.js';

// Keep the colourways inside the parent mould's preset. Only the glass,
// patina and inlay change. Size, relief, forming method and graph stay editable.
const recipes={
  dragonfly:[
    ['mauve','藕紫描金','#996d89','opaque','gold','gold',.76,.34],
    ['sand','砂白古金','#d8c6ac','opaque','travertine','gold',.86,.41],
    ['blue','蓝釉描银'],
    ['sky','蓝蜜描金','#387db7','blend','gold','gold',.88,.18,'#ffdda4'],
    ['onyx','墨黑描金','#171821','opaque','gold','gold',.83,.26],
  ],
  seahorse:[
    ['wine','酒红描金','#982636','opaque','lustre','gold',.56,.11],
    ['shell','贝紫丝金','#b69799','silk','bronze','gold',.5,.32,'#f8dcd1'],
    ['mint','薄荷描金'],
    ['coral','珊瑚描金','#e48578','opaque','lustre','gold',.55,.09],
    ['mocha','咖白双色金','#633623','blend','bronze','gold',.43,.18,'#fff9ed'],
    ['lagoon','湖蓝透金','#006e96','clear','lustre','gold',.47,.11],
    ['blush','樱粉古金','#f5bba9','milk','bronze','gold',.35,.34],
    ['ivory','瓷白描金','#fcf5dc','opaque','gold','gold',.37,.16],
    ['pine','松绿描银','#00413c','opaque','bronze','silver',.44,.29],
    ['smoke','烟紫透银','#443247','clear','lustre','silver',.44,.1],
    ['jade','浅翠描银','#99e4ac','milk','white','silver',.43,.05],
    ['lime','青柠透银','#b8d92e','clear','ab','silver',.47,.05],
    ['patina','碧海红铜','#159d9a','opaque','copper','copper',.46,.42],
  ],
};

export const colourways=Object.fromEntries(Object.entries(recipes).map(([shape,rows])=>{
  const base=CZECH_PRESETS.find(item=>item.bead.shape===shape).bead;
  return [shape,rows.map(([id,name,color,body,coat,accent,amount,wear,second=defaults.second])=>{
    if(!color)return {id,name,bead:base};
    const czech={...base.czech,body,coat,accent,amount,wear,second};
    const transmit=body==='clear'?.83:body==='blend'?.36:base.finish.surface.transmit;
    const finish={layers:[],surface:{...base.finish.surface,transmit}};
    return {id,name,bead:{...base,color,czech,finish}};
  })];
}));

export function currentColourway(bead){
  const f=bead.czech;
  if(!f)return;
  return colourways[bead.shape]?.find(({bead:p})=>p.color===bead.color&&
    ['body','coat','accent','amount','wear'].every(k=>p.czech[k]===f[k])&&
    (!['blend','silk'].includes(f.body)||f.second===p.czech.second));
}

export function applyColourway(bead,id){
  const sample=colourways[bead.shape]?.find(row=>row.id===id)?.bead;
  if(!sample)return bead;
  const next={...bead,color:sample.color,czech:{...sample.czech,method:bead.czech?.method??sample.czech.method}};
  const transmit=sample.finish.surface.transmit;
  if(!bead.finish)next.transmit=transmit;
  else if(bead.finish.nodes){
    const output=bead.finish.nodes.find(n=>n.type==='surface');
    if(!output.links.transmit&&output.values.transmit!==transmit){
      const nodes=bead.finish.nodes.map(n=>n===output?{...n,values:{...n.values,transmit}}:n);
      next.finish={...bead.finish,nodes};
    }
  }else next.finish={...bead.finish,surface:{...bead.finish.surface,transmit}};
  return next;
}

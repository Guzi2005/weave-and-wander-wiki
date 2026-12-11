import {CZECH_PRESETS} from './czech.js';

// Keep the colourways inside the parent mould's preset. Only the glass,
// patina and inlay change. Size, relief, forming method and graph stay editable.
const recipes={
  plumpFlower:[
    ['ruby','石榴红'],
    ['jadeRim','墨边翡翠','#14966e','milk','picasso','none',1,.32],
    ['silk','翠绿丝纹'],
    ['cornflower','矢车菊蜜金','#7196d1','silk','gold','gold',.89,.36,{second:'#d2def6'}],
  ],
  songbird:[
    ['turquoise','松石古金'],
    ['peacock','孔雀蓝金','#068ea7','opaque','bronze','gold',.68,.44],
  ],
  pressedLeaf:[
    ['ice','冰蓝描银'],
    ['lilac','雾紫霜白','#9daeda','clear','white','ink',.34,.05,{ink:'#e6eef9'}],
  ],
  butterfly:[
    ['milkMint','薄荷乳玉'],
    ['aqua','玉白碧翅','#d2f4ed','blend','white','none',.22,0,{second:'#42c4b1'}],
  ],
  rayHeart:[
    ['aquaGold','水碧描金','#8cd3c6','clear','lustre','gold',.57,.05],
    ['aquaCopper','水碧玫瑰铜','#8cd3c6','clear','lustre','copper',.57,.05],
    ['mist','乳绿粉晶','#bcebcf','blend','white','none',.24,0,{second:'#f3cfbe'}],
    ['honey','碧青蜜金','#86d5cc','blend','lustre','gold',.74,.09,{second:'#c99549'}],
    ['seafoam','海沫描白','#77c5b7','blend','lustre','ink',.48,.04,{second:'#f5cbbe',ink:'#fff8eb'}],
    ['glacier','冰青古金','#98d3db','opaque','gold','gold',.97,.38],
    ['dawn','晨光描铜'],
  ],
  birdCoin:[
    ['honeyBlue','蜜糖天蓝'],
    ['amberBlue','琥珀湖蓝','#a75608','clear','bronze','ink',.61,.27,{ink:'#36c5d7'}],
  ],
  dragonfly:[
    ['mauve','藕紫描金','#996d89','opaque','gold','gold',.76,.34],
    ['sand','砂白古金','#d8c6ac','opaque','travertine','gold',.86,.41],
    ['blue','蓝釉描银'],
    ['sky','蓝蜜描金','#387db7','blend','gold','gold',.88,.18,{second:'#ffdda4'}],
    ['onyx','墨黑描金','#171821','opaque','gold','gold',.83,.26],
  ],
  seahorse:[
    ['wine','酒红描金','#982636','opaque','lustre','gold',.56,.11],
    ['shell','贝紫丝金','#b69799','silk','bronze','gold',.5,.32,{second:'#f8dcd1'}],
    ['mint','薄荷描金'],
    ['coral','珊瑚描金','#e48578','opaque','lustre','gold',.55,.09],
    ['mocha','咖白双色金','#633623','blend','bronze','gold',.43,.18,{second:'#fff9ed'}],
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
  return [shape,rows.map(([id,name,color,body,coat,accent,amount,wear,tints={}])=>{
    if(!color){
      const bead=id==='silk'?CZECH_PRESETS.find(p=>p.id==='czech-silk').bead:base;
      return {id,name,bead};
    }
    const czech={...base.czech,body,coat,accent,amount,wear,...tints};
    const transmission={clear:.83,blend:shape==='rayHeart'?.56:.36,milk:.16,silk:.21,opaque:.16};
    const transmit=transmission[body];
    const finish={layers:[],surface:{...base.finish.surface,transmit}};
    return {id,name,bead:{...base,color,czech,finish}};
  })];
}));

export function currentColourway(bead){
  const f=bead.czech;
  if(!f)return;
  return colourways[bead.shape]?.find(({bead:p})=>p.color.toLowerCase()===bead.color.toLowerCase()&&
    ['body','coat','accent','amount','wear'].every(k=>p.czech[k]===f[k])&&
    (!['blend','silk'].includes(f.body)||f.second?.toLowerCase()===p.czech.second)&&
    ((f.accent!=='ink'&&f.coat!=='tint')||f.ink?.toLowerCase()===p.czech.ink));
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

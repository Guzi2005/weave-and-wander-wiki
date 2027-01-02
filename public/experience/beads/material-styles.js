import {layer,materialNodes,STUDIO_PRESETS} from './materials.js';
import {toGraph} from './graph.js';
import {SPRING_PRESETS} from './spring.js';
import {GEM_KEYS} from './recipe.js';

// Samples describe a finish only. The laboratory keeps the working bead's geometry.
function style(material,id,name,color,roughness,transmit,layers=[],extra={}){
  const bead={shape:'round',size:10,material,color};
  bead.finish={layers,surface:{...materialNodes(bead).surface,roughness,transmit,...extra}};
  return {id:material+'-'+id,name,bead};
}
const studio=id=>STUDIO_PRESETS.find(row=>row.id==='studio-'+id);
export const materialStyles={
  stone:['turquoise','jade','agate','lapis','malachite','tiger','moonstone','rose','amethyst','blue-agate','eye','coral'].map(studio),
  glass:['glass','crystal','bubble','goldstone','tourmaline','rutile','frost'].map(studio),
  amber:[
    style('amber','gold','金珀','#efa519',.115,.98,[layer('flow','#ffc232',2.6,.45),layer('bubbles','#fff4bb',6,.15)]),
    style('amber','blood','血珀','#861909',.11,.72,[layer('flow','#f16914',2.4,.53)]),
    style('amber','wax','蜜蜡','#db8316',.26,.09,[layer('flow','#fff1bf',3.5,.86),layer('cloud','#ffca60',2,.47)]),
    style('amber','swirl','金绞蜜','#b85006',.14,.54,[layer('flow','#fff1b4',3.5,.99),layer('cloud','#ffae2f',2,.38)]),
    style('amber','flower','花珀','#a73b08',.12,.74,[layer('flow','#f69317',2,.58),layer('spangle','#ffe386',4.6,.95)]),
    style('amber','white','白蜜','#e3bf87',.33,.06,[layer('flow','#fff6d9',2.9,.96),layer('cloud','#fffce9',4,.45)])
  ],
  wood:[
    style('wood','rose','紫檀','#602620',.37,0,[layer('grain','#240f11',6.3,.74),layer('pore','#cf9466',9,.16)]),
    style('wood','sandal','檀木','#ba793b',.48,0,[layer('grain','#5c2a10',3.7,.56)]),
    style('wood','ebony','乌木','#2e221f',.28,0,[layer('grain','#815b45',7,.36)]),
    studio('wood')
  ],
  metal:[
    style('metal','gold','黄金','#e3aa47',.16,0),style('metal','silver','亮银','#d5d6d8',.12,0),
    style('metal','copper','红铜','#b75d39',.3,0),
    style('metal','patina','铜绿','#86572c',.6,0,[layer('cloud','#409884',4,.88),layer('pore','#2c3733',8,.53)],{metal:.58}),
    studio('silver'),studio('brass')
  ],
  earthenware:[
    style('earthenware','red','红陶','#b35732',.79,0,[layer('pore','#592412',9,.49)]),
    style('earthenware','black','黑陶','#393536',.48,0,[layer('cloud','#181512',3,.45),layer('pore','#171312',12,.46)]),
    style('earthenware','sand','白陶','#d5bc9a',.86,0,[layer('pore','#754732',7,.57)]),studio('clay')
  ],
  ceramic:[
    style('ceramic','celadon','青瓷','#88b6aa',.15,.18,[layer('cloud','#d0e0c7',3,.27)]),
    style('ceramic','ivory','白瓷','#ede9dc',.17,.13),studio('porcelain'),
    style('ceramic','black','黑釉','#24252b',.12,.02,[layer('fleck','#97672d',9,.61)])
  ],
  pearl:[
    style('pearl','cream','暖白','#ede4d4',.29,.08,[],{nacre:.92}),
    style('pearl','grey','银灰','#9ba5b3',.22,.12,[],{nacre:.76}),
    style('pearl','rose','粉紫','#d4a4ac',.32,.1,[],{nacre:.92}),
    style('pearl','black','孔雀黑','#2e4145',.18,.04,[layer('cloud','#655472',2,.46)],{nacre:1})
  ],
  lacquer:[
    style('lacquer','red','朱漆','#ad2819',.14,0),style('lacquer','black','黑漆','#231b1c',.095,0),
    studio('gold'),style('lacquer','shell','螺钿','#142325',.18,0,[layer('fleck','#81c4ba',3,1)],{nacre:.58})
  ],
  plastic:[
    style('plastic','jade','薄荷绿','#72cfc0',.33,.08),style('plastic','cherry','樱桃红','#be2037',.22,.04),
    studio('resin'),studio('glow')
  ],
  resin:[
    style('resin','clear','透明树脂','#b4d3e0',.13,1.1,[layer('bubbles','#f2fbff',3,.53)]),
    style('resin','foil','金箔树脂','#306671',.21,.63,[layer('fleck','#ffd788',3.5,.98)]),
    ...SPRING_PRESETS.filter(p=>p.bead.material==='resin').map(p=>({...p,name:p.name.replace('树脂猫眼珠','猫眼')}))
  ]
};

export function applyMaterialStyle(bead,style){
  const next={...bead};
  if(bead.form)next.form={...bead.form};
  for(const key of [...GEM_KEYS,'czech','frosted','finish'])delete next[key];
  const sample=style.bead;
  for(const key of ['material','color',...GEM_KEYS,'czech','frosted']){
    if(sample[key]!==undefined)next[key]=structuredClone(sample[key]);
  }
  next.finish=structuredClone(toGraph(materialNodes(sample)));
  return next;
}

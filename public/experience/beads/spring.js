import {makeNode} from './graph.js';

const clover={shape:'clover',material:'plastic',size:15,color:'#84efd0',
  form:{id:'base-clover',length:1,depth:1,taper:0,fullness:.12},
  finish:{surface:{roughness:.39,transmit:.08,metal:0,glow:0,nacre:0},layers:[]}};
const silk=[['lilac','丁香紫','#a179b8','#eee6ff'],['pink','樱粉','#e9a7b3','#fff1e9'],['lime','青柠','#c4ca80','#ffffde']];
export const SPRING_PRESETS=[
  {id:'acrylic-clover',kind:'preset',name:'薄荷四叶草亚克力珠',bead:clover},
  ...silk.map(([id,name,color,tint])=>({id:'cat-eye-'+id,kind:'preset',name:name+'树脂猫眼珠',
    bead:{shape:'round',material:'resin',size:8,color,finish:{version:2,nodes:[
      makeNode('catEye','n0',0,0,{direction:.65,width:.34,gain:.98}),
      makeNode('mix','n1',217,0,{b:tint},{factor:'n0'}),
      makeNode('surface','n2',434,0,{roughness:.41,transmit:.43,nacre:.085},{color:'n1'}),
    ]}},
  })),
];
const bead=(color,size,shape='round')=>({color,size,shape,material:'plastic'});
const white=bead('#e8efe7',3.4),mint=bead('#a5e4c3',7.6),cream=bead('#ffe09b',8.4);
const tube=color=>({...bead(color,4.6,'tube'),form:{id:'spring-tube',length:1.6,depth:1,taper:0}});
const gold=tube('#ffe184'),aqua=tube('#57d6cd');
const left=[white,mint,white,aqua,white,cream,white,white,gold,white,mint,mint,white];
const right=[white,white,cream,white,gold,white,mint,white,white,aqua,white,cream,white];
const half=[...left,clover,...right,clover,...left];
const necklace=[...half,clover,...half.slice().reverse()];
const cats=Array.from({length:24},(_,i)=>({...SPRING_PRESETS[1+[0,1,2,1,0,2][i%6]].bead,angle:i*47%360}));
export const SPRING_DESIGNS=[
  {id:'clover',name:'薄荷四叶草',mode:'necklace',board:'flock',length:50.3,beads:necklace},
  {id:'cat-eye',name:'春日猫眼',mode:'bracelet',board:'walnut',length:19.2,beads:cats},
];

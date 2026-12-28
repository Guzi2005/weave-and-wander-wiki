export const divisions = [
  {id:'world-continent-142', name:'亚洲'},
  {id:'world-156', name:'中国', parent:'world-continent-142'},
  {id:'610000', name:'陕西省', parent:'world-156'},
  {id:'610600', name:'延安市', parent:'610000', local:true},
  {id:'610622', name:'延川县', parent:'610600', local:true}
];

import {knotTypes} from './knot-types.js';
export const techniques = [
  ...knotTypes,
  {id:'ribbons',title:'织带',regions:[],ethnicities:[],cover:'/experience/ribbon/ribbons.webp'},
  {id:'belarus-ribbons',title:'白俄罗斯织带',parent:'ribbons',regions:['world-112'],ethnicities:[],
   cover:'/experience/ribbon/belarus.webp',tools:[{href:'#/experience/ribbon',name:'织带生成器'}]},
  {id:'knotting',title:'结艺',regions:[],ethnicities:[],cover:'/assets/node-styles/knotting.webp'},
  {id:'hat-knots',title:'帽饰结艺',parent:'knotting',regions:['world-496','world-410','world-156'],ethnicities:['ethnic-02','ethnic-09','ethnic-10'],cover:'/experience/knots/sampin.webp'},
  {id:'chinese-knotting',title:'中国结',parent:'knotting',regions:['world-156'],ethnicities:[],cover:'/experience/knots/pan2.webp'},
  {id:'celtic-knotwork',title:'凯尔特绳结',native:'Celtic knotwork',aliases:['凯尔特结纹','Celtic knots'],parent:'knotting',regions:['world-372'],ethnicities:[],cover:'/experience/knots/panel.webp'},
  {id:'mizuhiki',title:'水引',native:'水引',aliases:['Mizuhiki','みずひき','日本水引'],parent:'knotting',regions:['world-392'],ethnicities:[],cover:'/experience/knots/awaji.webp'},
  {id:'yanchuan-buduihua', title:'陕北延川布堆画补丁艺术', regions:['610622'], ethnicities:[],
   cover:'/experience/icons/cut-print.webp', caption:'工坊插画据延川布堆画鼠形作品转绘。',
   studio:'非遗天才妈妈延川布堆画布梦想工坊', account:'3880829847',
   credit:'小红书 · 非遗天才妈妈延川布堆画布梦想工坊（3880829847）',
   tools:[{href:'#/experience/cut',name:'剪贴编辑器'}]}
].map(row=>({...row,href:'#/research/techniques/entries/'+encodeURIComponent(row.id)}));

export const divisionById = new Map(divisions.map(row=>[row.id,row]));
export function withinRegion(id, selected, places=divisionById){
  const target=selected==='china'?'world-156':selected;
  const seen=new Set();
  while(id && !seen.has(id)){
    if(id===target)return true;
    seen.add(id);
    id=places.get(id)?.parent;
  }
  return false;
}
export function matchTechniques({region, ethnic}, records=techniques, places=divisionById){
  return records.filter(row=>(!region || row.regions?.some(id=>withinRegion(id,region,places))) &&
    (!ethnic || row.ethnicities?.includes(ethnic)));
}

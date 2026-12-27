import {makeAigalaPreset} from '../experience/aigala/model.js';

export const fan=makeAigalaPreset(0).tails.branches[0].nodes.find(n=>n.type==='tassel');
export const tasselSpecs=[
  {id:'hero-tassel',title:'束头长穗',host:'yi-hero-band',label:'英雄带',length:[.14,.67,.01,.44],spread:[.3,2,.05,1],color:'#c5122e'},
  {id:'aigala-tassel',title:'艾格拉散穗',host:'deang-aigala',label:'艾格拉',length:[2,11,.1,fan.length],spread:[.15,.9,.01,fan.spread],color:fan.capColor}
];

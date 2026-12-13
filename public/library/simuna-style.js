import * as T from '../vendor/three/build/three.module.js';
import {simunaLook,buildSimunaApron,apronDefaults} from './simuna.js';
import {buildSimunaBeads} from './simuna-beads.js';
import {buildSimunaHead,simunaHeadDefaults} from './simuna-head.js';
import {estonianOutfit} from './estonian-model.js';

const url='https://rahvaroivad.ee/regioonid/pohja-eesti/simuna/simuna-naine';
const apron=[['apronWidth','围裙宽度',.7,1.2],['apronLength','围裙长度',.6,1.1],['folds','褶数',3,10,1],['tapeWidth','细织带宽度',.6,1.5]];
const beads=[['beadSize','珠径倍率',.75,1.4],['drop','珠串垂度',.85,1.15,.01]];
const hat=[['ribbonLength','宽飘带长度',.6,1.3]];
const braid=[['braidLength','辫长',.65,1.35]];
export const simunaRanges={apron,beads,hat,braid,simuna:[
 ['shirtWidth','身筒放量',.86,1.24,.02],['hemEase','下摆宽度',.88,1.24,.02],
 ['sleeveEase','袖肥',.78,1.25,.01],['buttonSize','圆扣大小',.7,1.4],...apron,...beads,...hat,...braid]};
const jewel={redColor:'#ae0b29',beadSize:1,drop:1,red:true,multicolor:true};
const {hatColor,ribbonColor,ribbonLength,hairColor,braidLength}=simunaHeadDefaults;
const all={...apronDefaults,...jewel,hatColor,ribbonColor,ribbonLength,hairColor,braidLength,
 hat:true,braid:true,apron:true,buttonSize:1,shirtWidth:1,hemEase:1,sleeveEase:1};
export function simunaOutfit(p,head){
 const group=estonianOutfit({...simunaLook,...p,simunaApron:p.apron===false?'off':'on'});
 const beads=buildSimunaBeads(p),cloth=group.userData.advance;
 group.add(beads);
 const cap=buildSimunaHead(p);
 group.userData.advance=(...args)=>{
   const clothMoved=cloth?.(...args);
   const ribbonMoved=cap.userData.advance?.(...args);
   return beads.userData.advance(...args)||clothMoved||ribbonMoved;
 };
 if(head)head.add(cap);
 else{
   cap.position.set(0,2.004,.035);
   group.add(cap);
 }
 return group;
}
export const simunaSpecs={
 simuna:['西穆纳女装 · Simuna','simuna',all,simunaOutfit,'服装版型','garment-patterns',1.54,2.02,'北爱沙尼亚西穆纳教区，19 世纪中叶女装复原搭配。白短衫的红蓝绣带下接花边，红色织带下方另有细带系住蓝围裙。珠序、铜色圆扣和单辫是按照片及搭配要求制作的近似。鞋履沿用站内深色系带鞋。',url],
 'simuna-apron':['细带围裙 · Põll','apron',apronDefaults,buildSimunaApron,'服装版型','garment-patterns',1.39,1,'蓝布上缘与细带下缘共用缝合点，裙身转动时，围裙下摆随裙面摆动。',url+'#poll'],
 'simuna-beads':['四串珠链 · Simuna','beads',jewel,buildSimunaBeads,'民族挂件','ethnic-pendants',.66,1.86,'两串彩珠贴近锁骨，浅色珠与深色珠组交错。两串红色双锥珠由翻领下垂至铜扣上下。珠序按正面近照推定，后颈沿用可见的重复单元。可在串珠编辑器中分别打开四份西穆纳预设修改珠序。',url+'#ehted'],
 'simuna-hat':['蓝缎帽 · Pottmüts','hat',{hatColor,ribbonColor,ribbonLength},p=>buildSimunaHead({...p,braid:false}),'帽子','hats',1.53,2.08,'蓝色织锦帽前高后低，包边从额头下探到耳侧，帽后用一条粉色宽缎带折出两耳，交叠垂下。结口走向按照片推定，转身可观察带尾回摆。',url+'#peakatted'],
 'simuna-braid':['单麻花辫 · Simuna','braid',{hairColor,braidLength},p=>buildSimunaHead({...p,hat:false}),'发辫','braids',1.45,1.98,'三股编织。原图后发被宽带遮盖，单辫为试配发型。',url+'#peakatted']
};
export function simunaControls(p){
 const names={apron:'蓝围裙',hat:'蓝缎帽',braid:'单辫',red:'双层红珠',multicolor:'锁骨彩珠'};
 return Object.entries(names).filter(([k])=>k in p).map(([k,label])=>'<label>'+label+'<select data-piece="'+k+'"><option value="on">佩戴</option><option value="off">取下</option></select></label>').join('');
}

import {stateNotes} from './registration-notes.js';
import {plates} from './vestiarium.js';

const wiki='https://en.wikipedia.org/wiki/';
export const wikiIndex=wiki+'List_of_tartans';
export const wikiGerman='https://de.wikipedia.org/wiki/Liste_schottischer_Tartans';
export const wikiJapanese='https://ja.wikipedia.org/wiki/スコットランドの衣類';
export const wikiAmerican=wiki+'List_of_U.S._state_tartans';
const editions=[
  ['Hieland_clannes_(Highland_Clans)','高地（ハイランド）氏族（Hieland_clannes）'],
  ['Low_country_parties_(Lowland_Clans)','低地（ローランド）氏族（Low_country_pairtes）'],
  ['Bordovr_clannes_(Border_Clans)','ボーダー氏族（Bordovr_clannes）']
];
const aliases={11:'macleod-lewis-2640',67:'scott-vestiarium'};

const proof='2026-12-26';
export function wikiSetts(display,existing){
  const colors={...display,CR:'#800020',GY:'#858586',DG:'#153a28',P:'#663b75'};
  const recipes=[];
  for(const [plate,jpPlate,clan,oldName,japanese,chart,text] of plates){
    const group=plate<37?0:plate<67?1:2;
    const [en,ja]=editions[group];
    const meta={plate,jpPlate,oldName,japanese,area:['highland','lowland','border'][group],
      enUrl:wiki+'Vestiarium_Scoticum#'+en,jaUrl:wikiJapanese+'#'+ja};
    if(aliases[plate]){
      const target=existing.find(t=>t.id===aliases[plate]);
      Object.assign(target,meta);
      continue;
    }
    // Compound colour notation is retained in the index, never silently split.
    if(chart.includes('/'))continue;
    for(const variant of text?['plate','text']:['plate']){
      const label=variant==='text'?'文字版':'图版';
      recipes.push({...meta,clan,variant,colors,verified:proof,
        id:'vs-'+clan.toLowerCase().replaceAll(' ','-')+(variant==='text'?'-text':''),
        name:clan+' · Vestiarium Scoticum '+label,publication:'Vestiarium Scoticum · '+label,
        countSource:'Wikipedia · Vestiarium Scoticum · '+plate+' · '+label,
        countUrl:meta.enUrl,sett:variant==='text'?text:chart,
        countNote:'据'+(variant==='text'?'文字描述':'图版')+'推导的现代线数。两端各计一次。',
        colorSource:'配色为示意。',note:[oldName,japanese].join(' / ')});
    }
  }
  return [...recipes,...stateSetts()];
}
// Separate counts printed in the state list from counts measured on its images.
// Image runs join half stripes at opposite edges. Oklahoma lists the full repeat.
const states=[
  ['CO','Colorado','科罗拉多','Y8 R6 MB34 K40 G4 W6 LV6 W6 G64','Y8 R6 MB34 K40 G4 W6 LV6 W6 G44','Colorado-tartan.png'],
  ['OK','Oklahoma','俄克拉何马','R3 W6 B42 Y4 K16 Y4 B42 W6 R3','R4 W8 B64 Y6 K32 Y6 B64 W8 R4','Oklahoma-tartan.png'],
  ['UT','Utah','犹他','W2 B6 R6 B4 R6 G18 R6 W4','','Utah_state_tartan.png'],
  ['WA','Washington','华盛顿','WW6 DR6 RB32 G64 A6 K6 MY4','WW6 DR6 RB36 G72 A6 K6 MY4','Washington-tartan.png'],
  ['WI','Wisconsin','威斯康星','B44 R6 B4 N6 K28 DG40 DY4 DG40 K28 B22 DT12','B46 R6 B4 N6 K28 DG40 DY4 DG40 K28 B22 DT12','Wisconsin_state_tartan.png']
];
function stateSetts(){
  return states.flatMap(([key,clan,zh,table,image,file])=>{
    const colors={Y:'#b3b300',R:'#800000',MB:'#666699',K:'#000000',G:'#004500',W:'#999999',LV:'#804099',B:'#004099',
      WW:'#999999',DR:'#800000',RB:'#191959',A:'#004099',MY:'#b3b300',N:'#888888',DG:'#003820',DY:'#daa520',DT:'#441800'};
    if(key==='UT')Object.assign(colors,{W:'#f8f8f8',R:'#ed1c24',G:'#006818',B:'#2c2c80'});
    if(key==='WI')Object.assign(colors,{B:'#2c2c80',R:'#ed1c24',K:'#101010'});
    return (image?['table','image']:['table']).map(variant=>{
      const scan=variant==='image',label=scan?'配图版':'表列版';
      return {id:'us-'+key.toLowerCase()+(scan?'-image':''),clan,zh,colors,variant,registration:stateNotes[key],region:'US-'+key,
        name:clan+' · '+zh+'州 '+label,publication:'美国州格纹 · '+label,verified:proof,
        countUrl:scan?'https://commons.wikimedia.org/wiki/File:'+file:wikiAmerican,
        countSource:(scan?'Wikimedia Commons · ':'Wikipedia · ')+clan+' state tartan',
        countNote:(scan?'按配图连续色带计数。':'据州格纹表的线数列。')+(image?'表列线数与配图有差异，分版收录。':''),
        colorSource:'配色参照该州配图。',sett:scan?image:table,mirror:key!=='OK'};
    });
  });
}

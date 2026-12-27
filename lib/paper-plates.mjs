import {ivesGallery,ivesImage,magazinePlates} from '../public/library/paper-issues.js';
import sizes from './paper-plate-sizes.json' with {type:'json'};

const accessed='2026-12-27';
const study='https://www.kasei-gakuin.ac.jp/tkgu_cms/wp-content/uploads/2022/04/21861951_63_71-77.pdf';
const source='https://karenswhimsy.com/paper-doll-cut-outs/';
// Verified Ives image number of the complete sheet behind each later layout.
const lane=[
  ['挪威儿童与地方服装','Norwegian Children and Woman',36,1,['男孩与女孩','衣装与帽子']],
  ['挪威女子与绣饰背心裙','Norwegian Children and Woman',36,3,['女子','裙装与帽子']],
  ['苏格兰男孩与格纹裙','Scottish Boy',5,5,['男孩','四套衣装与帽子']],
  ['爱尔兰女孩与斗篷','Irish Girl',5,7,['女孩','衣裙与斗篷']],
  ['荷兰女孩与围裙','Dutch Boy and Girl',4,9,['女孩','衣裙与头饰']],
  ['荷兰男孩与宽腿裤','Dutch Boy and Girl',4,11,['男孩','衣装与帽子']],
  ['法国女孩与玩偶','French Girl',3,13,['女孩与玩偶','裙装与帽子','地方服饰']]
];

function image(key,label,originalUrl){
  const [width,height]=sizes[key];
  return {role:'source',title:label,label,width,height,originalUrl,path:'/assets/research/paper-dolls/'+key+'.webp'};
}
function plate(key,ip,title,original,artist,source,media,citations,date_text){
  return {
    id:'WW-PD-'+key,title,record_type:'object',category:'图像',collection_id:'paper-sheets',
    tagIds:['representation-2'],revision:1,status:'已整理',date_text,
    museumObject:{topic:'dolls',dollKind:'paper',paperIp:ip,type:'纸偶图版',maker:artist,original,figure:source.figure},
    source:{...source,author:artist,title:original,accessed,language:'en'},
    names:[{text:original}],media,citations:citations.map(([title,url])=>({title,url,accessed}))
  };
}
export function periodPlates(issuePins){
  const issues=magazinePlates.map(({key,ip,magazine,title,original,artist,scan,page,date,item,leaf,id,ives,studyPage})=>{
    const figure='原刊第 '+page+' 页';
    const url='https://archive.org/download/'+item+'/page/n'+leaf+'.jpg';
    const refs=[['Internet Archive · 原刊图版',url]],media=[];
    if(sizes[key.toLowerCase()])media.push(image(key.toLowerCase(),figure,url));
    if(ives){
      const label='Susanna Ives 选辑 · PD'+ives;
      media.push(image('ives-'+String(ives).padStart(2,'0'),label,ivesImage(ives)));
      refs.push(['Susanna Ives · 2017-11-01 选辑',ivesGallery],[label,ivesImage(ives)]);
    }
    if(studyPage){
      const topic=studyPage===72?'系列沿革':'2023 年';
      refs.push(['太田茜 · '+topic+'，第 '+studyPage+' 页',study+'#page='+(studyPage-70)]);
    }
    const record=plate(key,ip,title,original,artist,{site:magazine,url:scan,record_id:id,figure,year:date.slice(0,4)},media,refs,date);
    // China and Japan already have stable Pin-based IDs. Keep the saved copies with the original issue.
    const pin=issuePins.get(id);
    if(pin){
      record.id=pin.id;
      record.names.push(...pin.names.filter(n=>n.text!==original));
      record.media.push(...pin.media);
      record.citations.push({title:'Pinterest · 收藏页',url:pin.source.url,accessed},...pin.citations);
    }
    return record;
  });
  // The reprints split a magazine sheet into figures and their clothing.
  const reprints=lane.map(([title,name,ives,first,labels])=>{
    const origin=magazinePlates.find(p=>p.ives===ives);
    const media=labels.map((label,i)=>image('lane-'+(first+i),label,
      'https://karenswhimsy.com/wp-content/pdfs/paper-doll-cut-outs-'+(first+i)+'.pdf'));
    const refs=media.map(m=>[m.label+' · 重排版 PDF',m.originalUrl]);
    refs.push([origin.date+' · 原刊第 '+origin.page+' 页整版',origin.scan],['太田茜 · 环球派对刊期，第 72 页',study+'#page=2']);
    return plate('LL-'+String(first).padStart(2,'0'),'lettie',title,'Lettie Lane’s Around-the-World Party · '+name,'Sheila Young',
      {site:"Karen’s Whimsy",url:source,figure:'网站重排版 '+first+'–'+(first+labels.length-1)},media,refs);
  });
  return [...issues,...reprints];
}

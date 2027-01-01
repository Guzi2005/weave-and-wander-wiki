import {polishDolls} from './polskie-stroje.mjs';
import {knkDolls} from './knk-dolls.mjs';
import {regionalDolls} from './regional-dolls.mjs';
import rows from './doll-catalog-data.json' with {type:'json'};
import {barbieWorld} from './barbie-world.mjs';
import {costumeMascots} from './costume-mascots.mjs';
import {prepareDoll} from './doll-geography.mjs';
import {dollTags} from '../public/library/doll-tags.js';
import {okinawaDolls} from './okinawa-dolls.mjs';

// One record per source entry, including pairs, sets and products sold in several sizes.
// A catalogue's country identifies its publisher, not the subject or the body factory.
const sites={
  fi:['arctic-doll','Arctic Doll','芬兰','en','Doll','https://arcticdoll.com/en/tuote-osasto/dolls/'],
  pl:['beskid','Beskid Art Deco','波兰','pl','Lalki wykonane ręcznie','https://www.beskidartdeco.pl/pl/c/Lalki-wykonane-recznie/97'],
  ru:['suvenirny-promysel','Сувенирный промысел','俄罗斯','ru','Куклы в национальных костюмах','https://www.dolls-souvenirs.com/brand/national-dolls'],
  ee:['irena','Irena Käsitöö','爱沙尼亚','et','Rahvariietes nukud / Folk costume dolls','https://irenakasitoo.blogspot.com/p/rahvariietes-nukud.html'],
  jp:['usaburo','卯三郎こけし','日本','ja']
};
const japanese={
  souvenir:['日本のおみやげ'],gunma:['ぐんま県内のこけし'],
  miffy:['ミッフィーこけし','米菲 Miffy']
};
// Only exhibit kokeshi with a documented costume. Keep the original inventory
// and image paths available for source checks and earlier editor revisions.
const kokeshi={
  '9-15':['和服'],'9-29':['忍装束'],'7-34':['武士装'],'8-8':['武士装'],
  '16-2':['舞妓','和服'],'4-19':['祭礼服饰','半被'],'4-20':['祭礼服饰','半被'],
  '21-6-1':['武士装','绉绸'],'21-6-2':['武士装','绉绸'],'21-6-3':['武士装','绉绸'],
  '2002-1':['小袖','和服']
};
function costumeTags({group,model,title}){
  if(group==='miffy'&&/^10-78-[1-8]$/.test(model))return ['和服'];
  if(group==='fi'){
    if(['1206','1207','1208'].includes(model))return;
    const hat=title.includes('Lapland hat')?'拉普兰帽':title.includes('fur hat')?'毛皮帽':'';
    return ['民族服饰',hat].filter(Boolean);
  }
  if(group==='pl')return model==='995'?['民族服饰','婚服']:['民族服饰'];
  if(group==='ru'||group==='ee')return ['民族服饰'];
  return kokeshi[model];
}
const subjects={
  'ee-puhalepa':'爱沙尼亚 · Hiiumaa / Pühalepa','ee-lihula':'爱沙尼亚 · Lihula',
  'ee-kuusalu':'爱沙尼亚 · Kuusalu','ee-paistu':'爱沙尼亚 · Paistu',
  Кабардинка:'卡巴尔达人',Чеченка:'车臣人',Башкирка:'巴什基尔人',Калмычка:'卡尔梅克人',
  Бурятка:'布里亚特人',Грузинка:'格鲁吉亚人',Казачка:'哥萨克',Азербайджанка:'阿塞拜疆人',
  Осетин:'奥塞梯人',Осетинка:'奥塞梯人'
};
function details(row,code,site){
  const {model,title,key,group}=row;
  switch(code){
    case 'fi':return {
      type:'纪念人偶',brand:site,maker:site,bodyMaker:site,place:'芬兰罗瓦涅米',
      culture:title.includes('Inari region style')?'伊纳里（Inari）':'拉普兰',
      cultureBasis:!title.includes('Inari region style')&&!title.includes('Lapland hat')?
        '按厂方服饰系列归类，单款未注明具体地区或族属。':undefined,
      material:'聚乙烯（本体）、聚苯乙烯（眼睛）',eyes:'活动眼',
      citations:[{title:'Arctic Doll · Product information',url:'https://arcticdoll.com/en/product-information/'}]
    };
    case 'pl':return {
      type:'地方服饰人偶',culture:['968','973'].includes(model)?'波兰 · Góral':'波兰 · 克拉科夫',
      quantity:['971','973'].includes(model)?'一对':undefined,
      bodyMaker:model==='938'?'克拉科夫人偶厂（店家未列厂名）':undefined,
      joints:['968','938','995'].includes(model)?'四肢可动':undefined,
      eyes:model==='938'?'固定眼':model==='995'?'可眨眼':undefined
    };
    case 'ru':return {
      type:'纪念人偶',maker:site,material:'瓷、纺织品、仿首饰',culture:subjects[title.split(' - ')[1].split(',')[0]]
    };
    case 'ee':return {type:'地方服饰人偶',dollKind:'costume',culture:subjects[key],maker:'Irena'};
    case 'jp':{
      const [,ipName]=japanese[group];
      return {
        type:'こけし',dollKind:group==='souvenir'?'souvenir':'creative',
        culture:model==='16-2'?'京都':'日本',
        place:group==='gunma'?'日本 · 群马县':undefined,
        maker:group==='gunma'?title.split('　').at(-1).replace(/作$/,''):site,
        ip:ipName?group:undefined,ipName
      };
    }
  }
}

export function catalogDolls(){
  return rows.flatMap(row=>{
    const tags=costumeTags(row);
    if(!tags)return [];
    const {key,title,group,model,url,image,width,height,size,material}=row;
    const code=key.split('-')[0];
    const [id,site,country,language,series,index]=sites[code];
    const {culture,place,year,citations,ip,ipName,...object}=details(row,code,site);
    let name=title;
    if(code==='fi'){
      const [base,...parts]=title.split(', ');
      name=base;
      object.variant=parts.filter(part=>!/^\d+cm$/.test(part)).join(', ');
    }
    if(code==='ru'&&title.endsWith(', '+model))name=title.slice(0,-model.length-2);
    const catalog={id,country,ip,ipName,series:series||japanese[group][0],tags,
      regions:code==='ru'?[]:[country],
      url:code==='jp'?'https://usaburokokeshi.com/collections/'+group:index};
    if(code==='fi')catalog.culturePath=culture==='拉普兰'?[culture]:['拉普兰',culture];
    const result={
      id:'WW-CAT-'+key.toUpperCase(),title:name,record_type:'object',category:'图像',collection_id:'doll-catalogs',
      revision:1,status:'已整理',tagIds:['representation-2'],observations:[],place,date_text:year,
      culture:culture?{text:culture}:undefined,
      museumObject:{topic:'dolls',dollKind:'souvenir',catalog,model,material,
        dimensions:size&&(code==='jp'?size+' mm':'高 '+size),placeRole:'制作地',...object},
      source:{site,title,url,language,year,country,accessed:'2026-12-27'},citations,
      media:[{role:'source',title:name,width,height,path:'/assets/research/travel-dolls/catalog-'+key+'.webp',originalUrl:image}]
    };
    if(code==='fi'){
      // 厂方说明全系列在罗瓦涅米制作。地图仅指芬兰拉普兰区，不据此标注族属。
      Object.assign(result.source,{regionHref:'#/region/world-246/adm1/fi-10',regionLabel:'芬兰 · 拉普兰区'});
      result.citations=[{title:'Arctic Doll · Product information',url:'https://arcticdoll.com/en/product-information/',language:'en'}];
    }
    if(ip)result.tagIds.push('ip-'+ip);
    result.tagIds.push(...dollTags(result).map(tag=>tag.id));
    return result;
  }).concat(okinawaDolls(),regionalDolls(),costumeMascots(),barbieWorld(),knkDolls(),polishDolls()).map(prepareDoll);
}

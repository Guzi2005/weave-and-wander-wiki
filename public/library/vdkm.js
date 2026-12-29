import {stampsHref} from './image-navigation.js';

const accessed='2026-12-30';
const url='https://www.vdkaromuziejus.lt/';
const history={title:'History',author:'Vytautas the Great War Museum',url:url+'en/about-us/history/',section:'建馆沿革，1921 年开馆段',accessed};
export const vdkmStamp={label:'VDKM S 32772/1 · 立陶宛少数民族与社群——白俄罗斯人',
  category:'邮票',href:stampsHref+'&stamp=wns-lt-021-2020',cover:'/library/stamps/wns-LT021.2020.webp'};
export const vdkm={
  id:'vdkm',kind:'institutions',institutionType:'博物馆',curated:true,
  title:'维陶塔斯大帝战争博物馆',names:[{lang:'lt',text:'Vytauto Didžiojo karo muziejus'},{lang:'en',text:'Vytautas the Great War Museum'}],
  country:'立陶宛',place:'考纳斯',regionId:'world-440',nodeRefs:['#/region/world-440'],
  address:'K. Donelaičio g. 64, LT-44248 Kaunas, Lietuva',coordinates:{lat:54.899894,lng:23.912,label:'考纳斯 · 维陶塔斯大帝战争博物馆'},
  url,relatedResources:['limis'],relatedLinks:[vdkmStamp],
  logo:'/assets/research/limis/vdkm.png',cover:'/assets/research/limis/vdkm.jpg',coverAspect:3/2,
  buildingName:'考纳斯馆舍 · Augustas Didžgalvis · CC BY-SA 4.0（轮廓裁切）',
  coverMask:[[1,44.5],[10.7,38],[17.3,38],[23.8,33],[23.5,30],[27,28],[35.5,28],[35.4,30.8],[40.3,30.8],
    [40.3,26.5],[43,25.3],[49.8,24.7],[49.8,8],[50.1,8],[51,17],[50.25,18],[50.25,24.7],[59,25.1],
    [62.1,26.5],[62.1,30.8],[67.4,30.8],[67,28],[75,28],[79,30],[78.7,33],[84,38],[90,38],
    [99,44.5],[98.2,45.4],[94.2,82.5],[67,82.5],[66.6,86.5],[33.5,86.5],[33.5,82.5],[6,82.5],[2,45.4]],
  summaryOrigin:'original-edited',summaryQuote:'Nevertheless, on February 16, 1921, the War Museum was inaugurated and consecrated by priest Jonas Mačiulis-Maironis in Kaunas.',
  summaryLanguage:'en',summaryReference:history,summarySourceUrl:history.url,
  summary:'1921 年 2 月 16 日，战争博物馆在考纳斯开馆，约纳斯·马丘利斯－迈罗尼斯神父为其祝圣。',
  sources:[history,{title:'Logotipas · 竖版黑色馆徽',url:url+'apie-mus/logotipas/',accessed},
    {title:'馆址与坐标',author:'Atostogos kaime',url:'https://countryside.lt/en/sightseeing-places/vytauto-didziojo-karo-muziejus/',accessed},
    {title:'Karo muziejus · 馆舍原照',author:'Augustas Didžgalvis',url:'https://commons.wikimedia.org/wiki/File:Karo_muziejus_by_Augustas_Didzgalvis.jpg',accessed},
    {title:'馆舍照片及轮廓裁切 · CC BY-SA 4.0',url:'https://creativecommons.org/licenses/by-sa/4.0/',accessed},
    {title:'馆藏邮票 VDKM S 32772/1',author:'LIMIS',url:'https://www.limis.lt/valuables/e/805446/625459470',accessed}]
};

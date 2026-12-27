import {paperDollsHref} from '../image-navigation.js';

// These are four individual museum objects. The order is for navigation only.
const entries=[
  ['inge-maria','Inge Maria',549322,'3',4743225,1200,984,'约 1910 年','boudoir'],
  ['elfchen','Elfchen',549323,'4',4743226,1200,1172,'20 世纪二三十年代','nursery'],
  ['hans-lutz','Hans-Lutz',549324,'5',4743227,1120,1200,'20 世纪二三十年代','playroom'],
  ['hildegard','Hildegard',549325,'6',4743229,1200,873,'1912—1920 年','carpet']
].map(([plate,title,id,suffix,image,width,height,date,background],i)=>({
  plate,title,recordId:'WW-MEK-'+id,accession:'N (35 D) 233/2001,'+suffix,date,number:i+1,
  src:'/assets/research/mek-berlin/dolls/'+image+'.jpg',width,height,background
}));
export const berlin={
  key:'berlin',ipId:'mek',ip:'柏林馆藏',title:'换装纸偶',museum:true,historical:true,entries,
  collectionHref:paperDollsHref+'&kind=paper',href:'#/research/books/stickers/berlin/dolls'
};
export const museumDoll=id=>entries.find(row=>row.recordId===id);
export const dressHref=row=>berlin.href+'?plate='+row.plate;
export const dressCover=row=>'/library/stickers/'+row.plate+'-room.jpg';

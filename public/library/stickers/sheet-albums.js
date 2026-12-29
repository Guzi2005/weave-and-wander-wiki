import {paperIpHref} from '../image-navigation.js';

// Archive sequence counts the blank reverse of each printed sheet.
const unt='https://texashistory.unt.edu/ark:/67531/metadc1858008/';
const entries=[
  ['arctic','北极圈','THE ARCTIC CIRCLE',2238,'C2F18ABBDE18'],
  ['orient','东方','THE ORIENT',2254],
  ['japan','日本','JAPAN',2239],
  ['holland','荷兰','HOLLAND',2252],
  ['balkans','巴尔干半岛','THE BALKANS',2234,'81DF215A264A','Sweden'],
  ['sweden','瑞典','SWEDEN',2243,null,'The Balkans']
].map(([key,title,region,height,pin,pencil],i)=>{
  const plate='mckim-'+key,number=i*2+1;
  return {plate,number,title,height,width:1500,pencil,
    original:'WORLD TRAVELER DOLLIES FROM '+region,
    sourceId:'WW-PD-'+(pin||plate.toUpperCase()),source:unt+'m1/'+number+'/',
    src:'/assets/research/paper-dolls/'+plate+'.webp'};
});
export const traveler={
  key:'mckim',ipId:'world-traveler',ip:'World Traveler Dollies',title:'环球旅行纸偶',
  artist:'McKim Studios',stamp:'1931',year:1931,source:unt,entries,historical:true,
  collectionHref:paperIpHref('world-traveler'),href:'#/research/books/stickers/world-traveler/mckim'
};

// The flags and printed name strips identify the individual sheets. The order is local.
export const little={
  key:'many-lands',ipId:'little-americans',ip:'Little Americans from Many Lands',title:'各国儿童与衣橱',
  stamp:'收藏图版',historical:true,collectionHref:paperIpHref('little-americans'),
  href:'#/research/books/stickers/little-americans/many-lands',
  source:'https://www.theriaults.com/events/event/128/paper-dolls-1790-1940-the-collection-of-shirley-fischer',
  entries:[
    ['selma','瑞典','Selma from Sweden','d093c2e87484',668,920,'737'],
    ['manuel','墨西哥','Manuel from Mexico','a20133561ad9',372,512,'683'],
    ['matsue','日本','Matsue from Japan','b41c5f2a50a7',343,479,'586'],
    ['eileen','爱尔兰','Eileen from Ireland','c98b6b2b2efe',700,920,'631'],
    ['angelo','意大利','Angelo from Italy','235b1cd2a3f8',372,512,'674'],
    ['sonia','俄罗斯','Sonia from Russia','0835cc908c3e',343,479,'670'],
    ['franz','瑞士','Franz from Switzerland','2dbb3da618f7',341,479,'661'],
    ['keith','苏格兰','Keith from Scotland','d8cee2f8ddf3',342,479,'660'],
    ['sigrid','挪威','Sigrid from Norway','3fbd35b5ce36',372,512,'657'],
    ['cecile','法国','Cecile from France','7a5adc26398a',316,450,'654'],
    ['mina','荷兰','Mina and Hendrick from Holland','5d4d90d4d2c7',290,400,'653'],
    ['carlotta','德国','Carlotta from Germany','60b3d8de1612',290,400,'651']
  ].map(([name,title,original,file,width,height,pin],i)=>({
    plate:'lands-'+name,title,original,number:i+1,width,height,sourceId:'WW-PD-'+file.toUpperCase(),
    source:'https://jp.pinterest.com/pin/896146025901462'+pin+'/',src:'/assets/research/paper-dolls/'+file+'.webp'
  }))
};
export const sheetAlbums=[traveler,little];

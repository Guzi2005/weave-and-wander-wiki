// Commons file titles identify the photographs. Keep the photographer's notes
// distinct from catalogue data supplied by the holding institution.
const japan={
  culture:'日本',date:'约 1950 年',type:'日本纪念人偶',author:'W.carter',
  archive:{photographedAt:'瑞典 Lysekil 市 Brastad，Tuntorp',technique:'绢面（silk-skinned 或 “mask-face”）',similarTo:'toso dolls'}
};
const items=[
  {
    ...japan,id:'WW-DOLL-JP-FURISODE',title:'日本纪念人偶（穿振袖的女孩）',
    archive:{...japan.archive,costume:'振袖和服'},
    photo:['jp-furisode',1045,1440,'6/65/Japanese_souvenir_doll_of_a_girl_wearing_a_furisode.jpg'],
    photographed:'2019-02-20',license:'CC0 1.0'
  },
  {
    ...japan,id:'WW-DOLL-JP-HAORI',title:'日本纪念人偶（背着孩子的女子）',
    archive:{...japan.archive,costume:'短羽织下穿着两层和服'},
    photo:['jp-haori',1440,1440,'b/bd/Japanese_souvenir_doll_of_woman_carrying_a_child_on_her_back_1.jpg'],
    photographed:'2020-07-17'
  },
  {
    id:'WW-DOLL-PH-SIQUIJOR',title:'锡基霍尔手工人偶纪念品',place:'菲律宾锡基霍尔（Siquijor）',type:'手工人偶',
    archive:{localName:'Voodoo'},
    photo:['ph-siquijor',1080,1440,'9/9a/Handcrafted_Doll_Souvenir_from_Siquijor.jpg'],
    author:'Janine Lipat',photographed:'2025-02-25'
  },
  {
    id:'WW-AM-2001-25-960',title:'Dolls, set of',place:'俄罗斯彼得格勒',culture:'俄罗斯',date:'约 1916 年',type:'套娃',
    archive:{repository:'奥克兰战争纪念博物馆',accession:'2001.25.960',department:'Brent Mackrell Collection',
      original:'Dolls, set of',placeRole:'制作地',collector:'Ethel M Strachan',quantity:'现存 4 件（8 部分），最小一件遗失',
      material:'手绘木材',dimensions:'最大一件高 14 cm，直径 6.5 cm'},
    citations:[{author:'Auckland Museum',title:'Dolls, set of · 2001.25.960',language:'en',
      url:'https://www.aucklandmuseum.com/collection/object/am_humanhistory-object-657797'}],
    photo:['am-nesting',1440,1071,'a/a3/Dolls,_set_of_(AM_2001.25.960-5).jpg'],author:'Auckland Museum'
  }
];

export function travelDolls(){
  return items.map(({id,title,type,place,date,culture,author,photographed,photo,license='CC BY 4.0',archive,citations=[]})=>{
    const [slug,width,height,file]=photo;
    const name=file.split('/').pop();
    const accessed='2026-12-27';
    const rights=license==='CC0 1.0'?'publicdomain/zero/1.0/':'licenses/by/4.0/';
    return {
      id,title,record_type:'object',category:'图像',collection_id:'travel-dolls',tagIds:['representation-2'],
      revision:1,status:'已整理',place,date_text:date,culture:culture?{text:culture}:undefined,observations:[],
      museumObject:{topic:'dolls',dollKind:'souvenir',type,photographer:author,photographed,...archive},
      source:{site_id:'wikimedia-commons',site:'Wikimedia Commons',author,language:'en',title:name.replaceAll('_',' '),
        url:'https://commons.wikimedia.org/wiki/File:'+name,accessed,license},
      citations:[...citations,{title:license+' · 本站缩小并转为 WebP',url:'https://creativecommons.org/'+rights,accessed}],
      media:[{role:'source',title,width,height,path:'/assets/research/travel-dolls/'+slug+'.webp',
        originalUrl:'https://upload.wikimedia.org/wikipedia/commons/'+file}]
    };
  });
}

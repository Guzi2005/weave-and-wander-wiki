const items=[
  {
    id:'WW-DOLL-JP-FURISODE',title:'振袖少女',place:'日本',date:'约 1950 年',type:'绢面人偶',
    description:'少女侧着头，一只手抬到肩前，红地和彩色花纹随着长袖翻向外侧。另一只袖子垂在身前，露出浅色花纹。摄影者把这件日本旅行纪念品记作面部覆丝绢的人偶。',
    photo:['jp-furisode',1045,1440,'6/65/Japanese_souvenir_doll_of_a_girl_wearing_a_furisode.jpg'],
    author:'W.carter',photographed:'2019-02-20',license:'CC0 1.0'
  },
  {
    id:'WW-DOLL-JP-HAORI',title:'背孩子的羽织女子',place:'日本',date:'约 1950 年',type:'绢面人偶',
    description:'女子略向前倾，背上的孩子从肩头探出头来。绿色短羽织下叠穿两层和服，袖口露出浅色里层。摄影者在瑞典拍摄了这件日本纪念品。',
    photo:['jp-haori',1440,1440,'b/bd/Japanese_souvenir_doll_of_woman_carrying_a_child_on_her_back_1.jpg'],
    author:'W.carter',photographed:'2020-07-17'
  },
  {
    id:'WW-DOLL-PH-SIQUIJOR',title:'锡基霍尔岛绕线挂偶',place:'菲律宾锡基霍尔岛',type:'钥匙圈挂偶',
    description:'几股不同颜色的线缠出身体和四肢，头顶留一小撮短线，再穿上金属钥匙圈。圆脸上有笑眼、墨镜和交叉形的眼睛。摄影者记录了当地纪念品所用的商品名「Voodoo」。',
    photo:['ph-siquijor',1080,1440,'9/9a/Handcrafted_Doll_Souvenir_from_Siquijor.jpg'],
    author:'Janine Lipat',photographed:'2025-02-25'
  },
  {
    id:'WW-AM-2001-25-960',title:'彼得格勒母子套娃',place:'俄罗斯彼得格勒',date:'约 1916 年',type:'木套娃',
    description:'第一次世界大战期间，护士埃塞尔·玛丽·斯特拉坎（Ethel Mary Strachan）在俄国工作，带回了这组纪念品。现存的四件画着母亲和三个孩子，排开后可以看见每件腰间的接缝。馆方记录还有一件最小的套娃已经遗失。',
    archive:{repository:'奥克兰战争纪念博物馆',accession:'2001.25.960',department:'Brent Mackrell Collection',
      material:'手绘木材',dimensions:'最大一件高 14 cm，直径 6.5 cm'},
    citations:[{author:'Auckland Museum',title:'Dolls, set of · 2001.25.960',language:'en',
      url:'https://www.aucklandmuseum.com/collection/object/am_humanhistory-object-657797'}],
    photo:['am-nesting',1440,1071,'a/a3/Dolls,_set_of_(AM_2001.25.960-5).jpg'],author:'Auckland Museum'
  }
];

export function travelDolls(){
  return items.map(({id,title,type,place,date,description,author,photographed,photo,license='CC BY 4.0',archive,citations=[]})=>{
    const [slug,width,height,file]=photo;
    const name=file.split('/').pop();
    const accessed='2026-12-27';
    const rights=license==='CC0 1.0'?'publicdomain/zero/1.0/':'licenses/by/4.0/';
    return {
      id,title,record_type:'object',category:'图像',collection_id:'travel-dolls',tagIds:['representation-2'],
      revision:1,status:'已整理',place,date_text:date,observations:[description],
      museumObject:{topic:'dolls',dollKind:'souvenir',type,heading:'形制与来历',photographer:author,photographed,...archive},
      source:{site_id:'wikimedia-commons',site:'Wikimedia Commons',author,language:'en',title:name.replaceAll('_',' '),
        url:'https://commons.wikimedia.org/wiki/File:'+name,accessed,license},
      citations:[...citations,{title:license+' · 本站缩小并转为 WebP',url:'https://creativecommons.org/'+rights,accessed}],
      media:[{role:'source',title,width,height,path:'/assets/research/travel-dolls/'+slug+'.webp',
        originalUrl:'https://upload.wikimedia.org/wikipedia/commons/'+file}]
    };
  });
}

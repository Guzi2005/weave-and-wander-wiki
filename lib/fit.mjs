const accessed='2026-12-15';
const title='土耳其毡制菲兹帽';
const fez={
  id:'WW-FIT-FEZ',title,names:[{lang:'tr',text:'Fes'},{lang:'en',text:'Fez'}],
  category:'图像',record_type:'object',collection_id:'fashion-history-timeline',
  status:'已整理',revision:1,place:'土耳其',date_text:'1850–1899 年',
  culture:{text:'奥斯曼帝国时期'},
  museumObject:{
    repository:'维多利亚与阿尔伯特博物馆（伦敦）',accession:'T.111-1971',
    type:'无檐帽',material:'毡、人造丝、金属',dimensions:'内围 570 mm，帽高 150 mm，底径 200 mm',
    credit:'E. Mackworth Praed 夫人捐赠',photographer:'© Victoria and Albert Museum, London',
    heading:'帽形与流苏'
  },
  observations:[
    '红毡帽从帽口向上收窄，顶部平缓，没有帽檐。黑色人造丝流苏从帽顶垂向一侧，末端接近帽口。',
    '馆藏记录注明，流苏用一枚安全别针固定，可能是后来配上的。Amanda Marrapodi 在《时尚史年表》中将这件帽子列为图 1。'
  ],
  source:{
    site_id:'fitnyc',website_id:'fashion-history-timeline',site:'Fashion History Timeline',
    author:'Amanda Marrapodi',title:'fez',url:'https://fashionhistory.fitnyc.edu/fez/',
    language:'en',date:'2025-04-04',modified:'2026-04-23',accessed,figure:'1',
    regionHref:'#/region/world-792',regionLabel:'土耳其',country:'土耳其',
    license:'© Victoria and Albert Museum, London'
  },
  citations:[
    {author:'Victoria and Albert Museum',title:'Fez · T.111-1971',url:'https://collections.vam.ac.uk/item/O364517/fez-unknown/',language:'en',accessed},
    {author:'Hülya Tezcan',title:'Fes · TDV İslâm Ansiklopedisi 12, 415–416',url:'https://islamansiklopedisi.org.tr/fes',language:'tr',date:'1995',accessed},
    {site:'Pera Müzesi',title:'İmparatorluktan Portreler · Sultan II. Mahmud',url:'https://www.peramuzesi.org.tr/images/pdf/dijital-kitaplar/Imparatorluktan-Portreler.pdf#page=38',language:'tr',accessed},
    {site:'Sakıp Sabancı Müzesi',title:'Celaleddin Arif Bey Portresi',url:'https://www.sakipsabancimuzesi.org/sergiler-ve-etkinlikler/sergi/57/804',language:'tr',accessed},
    {site:'Türkiye Kültür Portalı',title:'Tokat Yöresinde Giyilen Erkek Kıyafetleri ile Aksesuar ve Takıları',url:'https://www.kulturportali.gov.tr/turkiye/tokat/kulturatlasi/tokat-yoresnde-gylen-erkek-kiyafetler-le-aksesuar-ve-takilari',language:'tr',accessed},
    {site:'Wikipedia',title:'Fez (hat)',url:'https://en.wikipedia.org/wiki/Fez_(hat)',language:'en',accessed}
  ],
  media:[{role:'source',title,label:title,path:'/assets/research/fit/fez-2019LY6463.jpg',width:853,height:1280,
    originalUrl:'https://fashionhistory.fitnyc.edu/wp-content/uploads/2021/10/2019LY6463-scaled.jpg'}]
};
export function addFitRecords(db){
  if(!db.records.some(record=>record.id===fez.id))db.records.push(structuredClone(fez));
}

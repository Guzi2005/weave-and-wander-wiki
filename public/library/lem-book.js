// The national library notice is bibliographic evidence, not a scan of the book.
const catalog='https://lnb.lt/media/public/leidiniai/elektroniniai/numatomi-leidiniai/2019_35.pdf#page=3';
const library='https://www.kaisiadoriuvb.lt/kaisiadorieciai-kuria-dianos-tomkuvienes-knyga-11-sijonu/';
export const skirtBook={
  id:'WW-BIB-11SIJONU-2019',title:'十一条裙子',record_type:'object',collection_id:'costume_books',
  category:'其他',status:'已整理',revision:1,place:'立陶宛',
  bookTitles:{chinese:'十一条裙子',foreign:'11 sijonų',language:'lt'},
  source:{author:'Diana Tomkuvienė；Asta Vandytė',title:'11 sijonų',year:'2019',language:'lt',country:'立陶宛',
    place:'Kaunas',regionLabel:'立陶宛',regionHref:'#/region/world-440',documentType:'M',url:library},
  notes:['编者：Diana Tomkuvienė；Asta Vandytė','出版地：Kaunas','出版社：Tautinio kostiumo studija',
    '出版年：2019','ISBN：978-609-96110-0-6','页数：74','语言：立陶宛语','装帧：平装','开本：22.5 × 22.5 cm'].join('\n'),
  catalogUrl:catalog,coverSource:library,coverNote:'凯希亚多里斯公共图书馆书影',faceRatio:1,
  media:[{path:'/library/book-covers/11sijonu-2019.webp',role:'source',label:'封面'}],
  citations:[
    {title:'Numatomi leidiniai',section:'2019, Nr. 35, p. 3',author:'Lietuvos nacionalinė Martyno Mažvydo biblioteka',url:catalog},
    {title:'Diana Tomkuvienė',site:'Kaišiadorių Jono Aisčio viešoji biblioteka',url:'https://www.kaisiadoriuvb.lt/diana-tomkuviene/'},
    {title:'11 sijonų',site:'Knygos.lt',url:'https://www.knygos.lt/lt/knygos/11-sijonu/'}
  ].map(row=>({...row,language:'lt',accessed:'2026-12-29'}))
};

import {skirtBook} from './lem-book.js';
const folder='/assets/research/limis/';
export const lemExhibition={
  id:'limis-sijonai',kind:'exhibitions',title:'立陶宛民族志博物馆藏裙装',
  names:[{lang:'lt',text:'Sijonai iš Lietuvos etnografijos muziejaus rinkinių'}],
  online:true,posterCover:true,cover:folder+'sijonai.jpg',
  url:'https://www.limis.lt/v-exhibition/exhibitions/slides/805307/230000007685914',
  host:'立陶宛民族志博物馆',country:'立陶宛',regionId:'world-440',place:'立陶宛',
  nodeRefs:['#/region/world-440'],relatedResources:['lem-lithuania','limis'],
  curator:'Daiva Zubrienė',period:'19—20 世纪',subject:'民族志 · Etnografija',
  curated:true,summaryOrigin:'original-edited',summaryHeading:'展览导读',
  summary:'立陶宛民族志博物馆收藏了来自五个民族志区域的一百多条裙子。策展人 Daiva Zubrienė 选出其中十三件，展示面料、裁剪和穿着场合如何影响裙子的形状。\n\n比较第 2 件和第 8 件，可以看到两种放宽裙摆的做法。前一条用三幅布拼成，在腰间抽褶。后一条由七片向下展宽的布料缝成。第 5 件的黄色丝线、第 10 件衬裙的镂空绣和第 11 件的黑缎带，分别展示了三种裙摆装饰。\n\n展览所引文献为 Diana Tomkuvienė、Asta Vandytė 的《11 sijonų》（2019）。',
  sources:[{author:'Daiva Zubrienė',site:'Lietuvos etnografijos muziejus · LIMIS',title:'Sijonai iš Lietuvos etnografijos muziejaus rinkinių',
    url:'https://www.limis.lt/v-exhibition/exhibitions/slides/805307/230000007685914',language:'lt',accessed:'2026-12-29'},
    {bookId:skirtBook.id,author:'Diana Tomkuvienė、Asta Vandytė',title:skirtBook.source.title,year:'2019'}],
  // Original slide sequence. Slide 5 uses bv1, the second image in the object record.
  exhibits:[1395,1506,1062,1247,1138,1246,1045,1245,1392,6893,1065,6083,910].map(n=>({
    recordId:'WW-LIMIS-LEM-AD-'+n,cover:folder+'lem-ad-'+n+(n===1138?'-2.jpg':'-1.jpg')
  })),
  closingPlate:{title:'廓形的变化',original:'Silueto kaita',image:folder+'silueto-kaita.jpg',
    credit:'Lietuvos etnografijos muziejus · LIMIS',bannerAuthor:'Daiva Zubriene',
    rights:'NoC-NC 1.0',licenseUrl:'https://rightsstatements.org/page/NoC-NC/1.0/?language=lt'},
  catalogUrl:folder+'sijonai.json'
};

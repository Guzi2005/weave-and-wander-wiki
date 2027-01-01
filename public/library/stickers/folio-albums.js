import {paperIpHref} from '../image-navigation.js';

// Each scan keeps its own accession, even when a costume spans two sheets.
function folio(ipId,ip,title,artist,entries){
  return {ipId,key:ipId,ip,title,artist,stamp:'收藏图版',historical:true,
    collectionHref:paperIpHref(ipId),href:'#/research/books/stickers/'+ipId+'/'+ipId,
    entries:entries.map(([plate,title,original,...scans],i)=>{
      const sources=scans.map(([file,pin,label])=>({
        id:'WW-PD-'+file.toUpperCase(),src:'/assets/research/paper-dolls/'+file+'.webp',
        title:label||original,url:'https://jp.pinterest.com/pin/896146025901462'+pin+'/'
      }));
      return {plate,title,original,number:i+1,sources,sourceId:sources[0].id,source:sources[0].url};
    })};
}
export const folios=[
  folio('vanderpool','Around the World','环游世界','Sandra Vanderpool',[
    ['vanderpool','环游世界','Around the World',
      ['02c7942c62d3','812','USA · China · Switzerland'],['7aac9fdcb9ae','619','France · Japan · Spain · Turkey']]
  ]),
  folio('desdemona','Desdemona','苔丝狄蒙娜','Donald Hendricks',[
    ['desdemona','苔丝狄蒙娜','Othello · Desdemona',
      ['36b56760a6aa','634','Desdemona'],['e81293a4c5c9','716','Othello']]
  ]),
  folio('mariette','Mariette Produkter · Norske bunader','挪威地方服饰纸偶','',[
    ['marit','玛丽特','Papirdukken Marit med norske bunader',['96d820f8b059','804']],
    ['ingrid','英格丽','Papirdukken Ingrid med norske bunader',['141ec8469545','620']]
  ]),
  folio('kisekae','新版キセカエ','新版换装','',[
    ['kise-fan','折扇与条纹和服','新版キセカエ',['87836c251e40','800']],
    ['kise-flowers','花卉和服与短发女孩','新版キセカエ',['3ac18470163f','598']]
  ])
];

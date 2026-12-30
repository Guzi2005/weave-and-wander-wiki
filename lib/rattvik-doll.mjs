const museum='Göteborgs stadsmuseum';
const accessed='2026-12-30';
const source='https://samlingar.goteborgsstadsmuseum.se/object/31179';
const images=[
  [3,4043331,'_4',1206,1500],[0,4043545,'',1500,1066],
  [4,4043335,':1',1112,1500],[2,534823,'_3',600,342]
];
export function rattvikDoll(){
  return {
    id:'WW-GSM-39450',title:'Rättvik 服饰人偶',record_type:'object',category:'图像',
    tagIds:['representation-2'],collection_id:'gsm-dolls',status:'已整理',revision:1,observations:[],
    names:[{lang:'sv',text:'rättviksdocka'}],date_text:'20 世纪初',culture:{text:'Rättvik'},
    museumObject:{topic:'dolls',dollKind:'costume',type:'地方服饰人偶',nativeType:'docka',original:'rättviksdocka',
      accession:'GM:39450',objectId:'31179',regions:['瑞典'],culturePath:['达拉纳','Rättvik'],dressTags:['地方服饰'],
      costume:'Rättviksdräkt',accessories:'另附服装',material:'棉、头发、亚麻、皮革、瓷、木、羊毛',
      dimensions:'长 55 cm',acquisitionPlace:'瑞典 · 哥德堡',donor:'Elsa Jörgensen',giftDate:'1985-01-24',
      photographer:'Frida Johansson（GM:39450 主图）'},
    source:{site:museum,author:museum,site_id:'goteborgs-stadsmuseum',website_id:'goteborg-carlotta',
      title:'GM:39450 · rättviksdocka',url:source,language:'sv',accessed,license:'CC BY 2.5 SE · '+museum},
    citations:[{title:'GM:39450 · Beskrivning / Detaljer / Licens',author:museum,url:source,accessed},
      {title:'CC BY 2.5 SE',url:'https://creativecommons.org/licenses/by/2.5/se/',accessed}],
    media:images.map(([i,blob,suffix,width,height])=>({
      role:'source',title:'GM:39450'+suffix,width,height,path:'/assets/research/rattvik/'+i+'.jpg',
      originalUrl:'https://samlingar.goteborgsstadsmuseum.se/api/blob?href=/blob/'+blob+'/named/blob&name=GM:39450'+suffix+'&version='+(i===2?1271079698:1798631059),
      credit:(i===0?'Frida Johansson · ':'')+museum+' · CC BY 2.5 SE'
    }))
  };
}

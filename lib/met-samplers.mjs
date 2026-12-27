const museum='The Metropolitan Museum of Art';
const cotton='棉布、丝线',linen='亚麻布、丝线';
const objects=[
  [228077,'57.122.150','1797 年','29.8 × 30.5',cotton,[['DP363099',599,606,'正面'],['DP363100',599,618,'背面']]],
  [213258,'07.293','1743 年','41.9 × 39.4',linen,[['3020',600,572]]],
  [228073,'57.122.146','1747 年','48.3 × 50.8','亚麻布、丝线与棉线',[['165664',600,561]]],
  [228519,'57.122.595','1751 年','23.5 × 32.1','亚麻布、亚麻线',[['164859',600,460]]],
  [228078,'57.122.151','1751 年','42.9 × 47',linen,[['165667',600,569]]],
  [228076,'57.122.149','1778 年','45.4 × 44.5',cotton,[['165295',575,625]]],
  [228090,'57.122.163','1798 年','45.1 × 46.4',cotton,[['165673',600,480]]],
  [228091,'57.122.164','18 世纪','26.4 × 27.3','亚麻布、亚麻线与丝线',[['165183',600,536]]],
  [228086,'57.122.159','1817 年','41.3 × 42.9',cotton,[['165670',587,625]]],
  [228080,'57.122.153','1823 年','44.1 × 48.6',cotton,[['165296',600,564]]]
];

export function addMetSamplerRecords(db){
  const ids=new Set(db.records.map(r=>r.id));
  for(const [object,accession,date_text,size,material,photos] of objects){
    const id='WW-MET-'+object;
    if(ids.has(id))continue;
    const title=[213258,228077].includes(object)?'Darning sampler':'Embroidered darning sampler';
    db.records.push({
      id,title,record_type:'object',category:'布艺',collection_id:'met-samplers',
      revision:1,status:'已整理',date_text,culture:{text:'荷兰（Dutch）'},
      ...(object===228077?{place:'阿姆斯特丹'}:{}),
      museumObject:{topic:'textile-samples',type:'织补样布',comparison:'darning',original:title,accession,objectId:String(object),
        dimensions:size+' cm',material,heading:'馆藏著录',imageCredit:museum,
        ...(object===228077?{maker:'Treijntje van der Kamp'}:{}),
        credit:object===213258?'Rogers Fund, 1907':'From the Collection of Mrs. Lathrop Colgate Harper, Bequest of Mabel Herbert Harper, 1957'},
      observations:[object===228077?'制作者为 Treijntje van der Kamp，馆方记载她在阿姆斯特丹的 Diaconieweeshuis 制作了这件样布。':
        '馆方将这件样布的文化归属记为 Dutch，材质为'+material+'。'],
      source:{site_id:'met-museum',site:museum,author:museum,title,language:'en',accessed:'2026-12-27',
        url:'https://www.metmuseum.org/art/collection/search/'+object,license:'Public Domain'},
      citations:[{author:museum,title:'开放馆藏数据 · '+object,accessed:'2026-12-27',
        url:'https://collectionapi.metmuseum.org/public/collection/v1/objects/'+object}],
      media:photos.map(([file,width,height,label='全貌'])=>({
        role:'source',label,title:title+' · '+label,width,height,
        path:'/assets/research/samplers/met/'+file+'.jpg',
        originalUrl:'https://images.metmuseum.org/CRDImages/es/original/'+file+'.jpg'
      }))
    });
  }
}

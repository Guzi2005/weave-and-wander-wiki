const museum='The Metropolitan Museum of Art';
const cotton='棉布、丝线',linen='亚麻布、丝线';
const objects=[
  [228077,'57.122.150','1797 年','29.8 × 30.5',cotton,'彩格与冠饰',
    'Treijntje van der Kamp 在阿姆斯特丹的 Diaconieweeshuis 制作了这块样布。冠饰下绣有字母，彩线相交处织出菱格和方格。翻到背面，可以看到字母反向，色块边缘露出线头。',
    [['DP363099',599,606,'正面'],['DP363100',599,618,'背面']]],
  [213258,'07.293','1743 年','41.9 × 39.4',linen,'四行方格',
    '二十处补样排成四行，每行五处。第二行有一块竖条纹，最下排右端可见锯齿纹，下方另有两行题字。',[['3020',600,572]]],
  [228073,'57.122.146','1747 年','48.3 × 50.8','亚麻布、丝线与棉线','上缘题字',
    '题字分列布面上部左右两侧。下方几处交叉的补样中，有的每根线都看得清，有的几乎连成一片。',[['165664',600,561]]],
  [228519,'57.122.595','1751 年','23.5 × 32.1','亚麻布、亚麻线','折角与十字',
    '横长的样布中央有折转相连的方格，左边单列十字，右下角的补样织出层层菱形。',[['164859',600,460]]],
  [228078,'57.122.151','1751 年','42.9 × 47',linen,'三角围边',
    '三角纹沿布边连续排列，四角的补样落在边框转折处。中间可见并排的小图案。',[['165667',600,569]]],
  [228076,'57.122.149','1778 年','45.4 × 44.5',cotton,'菱框纪年',
    '中央菱框的四边分写着 AN、NO、17 和 78。十字、竖条和方块分布在菱框外围。',[['165295',575,625]]],
  [228090,'57.122.163','1798 年','45.1 × 46.4',cotton,'盆花与方框',
    '中央方框由一圈小花围成，框外四株盆花两两相对。四边的补样里有条纹、格纹和锯齿纹。',[['165673',600,480]]],
  [228091,'57.122.164','18 世纪','26.4 × 27.3','亚麻布、亚麻线与丝线','下缘花列',
    '三块面积较大的长方形补样并排靠近下缘。下方一列小花与字母相邻，左上有疏朗的格纹。',[['165183',600,536]]],
  [228086,'57.122.159','1817 年','41.3 × 42.9',cotton,'横带与锯齿',
    '补样排成长短不一的横带，可见折线、菱形和斜向条纹。上缘两格依次写有 ANNO 和 1817。',[['165670',587,625]]],
  [228080,'57.122.153','1823 年','44.1 × 48.6',cotton,'十字围框',
    '中央方框内有三排冠饰和字母，外圈的八个十字形补样各有不同的组织。年份分写在方框下方两角。',[['165296',600,564]]]
];

export function addMetSamplerRecords(db){
  const ids=new Set(db.records.map(r=>r.id));
  for(const [object,accession,date_text,size,material,name,text,photos] of objects){
    const id='WW-MET-'+object,title=name+'织补样布';
    if(ids.has(id))continue;
    const original=[213258,228077].includes(object)?'Darning sampler':'Embroidered darning sampler';
    db.records.push({
      id,title,record_type:'object',category:'布艺',collection_id:'met-samplers',
      revision:1,status:'已整理',date_text,culture:{text:'荷兰'},
      ...(object===228077?{place:'阿姆斯特丹'}:{}),
      museumObject:{topic:'samplers',type:'织补样布',original,accession,objectId:String(object),
        dimensions:size+' cm',material,heading:'针法与布面',imageCredit:museum,
        ...(object===228077?{maker:'Treijntje van der Kamp'}:{}),
        credit:object===213258?'Rogers Fund, 1907':'From the Collection of Mrs. Lathrop Colgate Harper, Bequest of Mabel Herbert Harper, 1957'},
      observations:[text],
      source:{site_id:'met-museum',site:museum,author:museum,title:original,language:'en',accessed:'2026-12-27',
        url:'https://www.metmuseum.org/art/collection/search/'+object,license:'Public Domain'},
      citations:[{author:museum,title:'开放馆藏数据 · '+object,accessed:'2026-12-27',
        url:'https://collectionapi.metmuseum.org/public/collection/v1/objects/'+object}],
      media:photos.map(([file,width,height,label='全貌（黑白照片）'])=>({
        role:'source',label,title:title+' · '+label,width,height,
        path:'/assets/research/samplers/met/'+file+'.jpg',
        originalUrl:'https://images.metmuseum.org/CRDImages/es/original/'+file+'.jpg'
      }))
    });
  }
}

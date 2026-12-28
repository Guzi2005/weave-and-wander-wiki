// KCISA source-object and digital pattern catalogue IDs are distinct; neither is a museum accession number.
const base='https://www.culture.go.kr/portal/cltKnw/usePtt/';
const license='공공누리 제1유형（KOGL Type 1，署名）';
const licenseUrl='https://www.kogl.or.kr/info/license.do';
const accessed='2026-12-29', institution='한국문화정보원（韩国文化信息院）';
const site='文化门户（문화포털）', imgBase='https://www.culture.go.kr/ptn/images/';
const patternId=id=>'WW-PAT-KR-KCISA-'+id, objectId=id=>'WW-KCISA-OBJ-'+id;
const entry=(id,original=false)=>base+(original?'viewOrigin':'view')+'.do?did='+id+'&gubun='+(['110557','110558'].includes(id)?'all':'')+'&menuNo=200058'+(original?'&reffer=shape':'');
const rows=[
  {
    id:'111816',object:'111817',name:'저고리',title:'黑绸上衣的菊花与玫瑰复合纹',objectTitle:'黑绸刺绣韩式上衣（저고리）',
    category:'服装',date:'1954',culture:'韩国（原库著录，现代实例）',
    image:'52/8f/528f0ftf4w3b4fjo2uqmjqy4420m5r15.png',originalImage:'ad/8d/ad8d1a3d9be74380888bfdbc1d56d210.png',
    classification:'植物纹／菊花纹；复合纹／其他',
    text:'来源｜文化门户原纹样条目将其归为菊花纹与复合纹。图中花枝与几何纹结合；源物页记载在黑色丝织物上绣花，以几何纹居中，周围配置菊花和玫瑰等。',
    origin:'传播背景｜原库文字指出菊花原产中国，菊花的相关文化观念在高丽时期传入朝鲜半岛。此件是1954年当地服饰实例，不能据此将共有的菊花、万字等母题断为当地独创。',
    objectText:'原物档案页所述为黑色丝织上衣的刺绣图案。物件年代按其关联纹样页记为1954年；未查得藏馆、藏号或摄影者，暂不补造。'
  },
  {
    id:'112000',object:'112001',name:'노리개',title:'佩饰上的蝙蝠纹',objectTitle:'蝙蝠纹佩饰（노리개）',
    category:'饰品',date:'朝鲜王朝后期',culture:'朝鲜王朝（原库著录，当地实例）',
    image:'1c/po/1cpoav8bg53ps848k4kd4f57a41n254w.png',originalImage:'a0/df/a0df0fc94e004efca0e981d50c747fd7.png',
    classification:'动物纹／蝙蝠纹',
    text:'来源｜原库形态分类为蝙蝠纹。图示四只简化的蝙蝠围绕中间圆形区域；源物页描述方形饰件上对称展翼的蝙蝠。',
    origin:'传播背景｜文化门户以蝠、福的汉字谐音说明祝福含义，并说明蝙蝠组合纹样在服装、佩饰和日常器用上使用。此为共有的东亚吉祥母题在朝鲜半岛的实例，并非独占起源证据。',
    objectText:'原物档案页述为悬在佩饰上的方形饰件，表面有对称展翼蝙蝠。物件时代从关联纹样页记录；未核得藏馆、藏号、材质或摄影者。'
  },
  {
    id:'110557',object:'110558',name:'흉배',title:'胸背的云鹤复合纹',objectTitle:'云鹤纹胸背（흉배）',
    category:'布艺',date:'朝鲜王朝',culture:'朝鲜王朝（原库著录，当地实例）',
    image:'35/n5/35n54ry22j450610217oaxfdh4vv11gq.png',originalImage:'0d/70/0d701a5754484b259c7ce1ceb34709a7.png',
    classification:'复合纹／云·鹤纹',
    text:'来源｜原库分类为云鹤复合纹，描述云、岩石、鹤等组成。源物页指出官服胸背的花纹用于区别文武官与品级。',
    origin:'传播背景｜大都会艺术博物馆的另一件19世纪后期双鹤胸背（藏号53.60.9）说明，朝鲜在1454年参考中国明代文武官员品级标识建立相应制度。此页线稿的单鹤纹与大都会双鹤藏品是不同实例，不以对比藏品的年代、尺寸或品级补写此物。',
    objectText:'原物档案页著录朝鲜王朝服饰上用于标示身份的刺绣胸背，题为 흉배。相关图示云鹤；具体制作日期、藏馆、藏号和摄影者未查明。',
    extra:[
      {title:'Rank Badge with a Pair of Cranes（藏号 53.60.9，另一件比较藏品）',author:'The Metropolitan Museum of Art',language:'en',url:'https://www.metmuseum.org/art/collection/search/49599',accessed},
      {title:'明代官员画像（制度比较，不是本件或同一图案）',author:'The Metropolitan Museum of Art',language:'en',url:'https://www.metmuseum.org/art/collection/search/48939',accessed}
    ]
  }
];
export function addKoreanPatternRecords(db){
  const ids=new Set(db.records.map(r=>r.id));
  function add(record){if(!ids.has(record.id)){db.records.push(record);ids.add(record.id)}}
  for(const row of rows){
    const {id,object,name,title,objectTitle,category,date,culture,image,originalImage,classification,text,origin,objectText}=row;
    const common={record_type:'object',collection_id:'kcisa-traditional-patterns',status:'考证中',revision:1,date_text:date,
      culture:{text:culture,attribution:'source'},place:'朝鲜半岛'};
    const source={author:institution,site,language:'ko',country:'韩国',regionLabel:'韩国',regionHref:'#/region/world-410',accessed};
    const refs=[{author:institution,title:name+'('+id+') · 个别纹样（2D）',language:'ko',url:entry(id),accessed},
      {author:institution,title:name+'('+object+') · 来源物档案',language:'ko',url:entry(object,true),accessed},
      {title:'原物参考图（原站链接，摄影者与再利用许可未独立确认）',url:imgBase+originalImage,accessed},...(row.extra||[])];
    add({...common,id:patternId(id),title,category:'纹样',names:[{lang:'ko',text:name+'（'+id+'）'}],
      source:{...source,title:name+'('+id+')',url:entry(id),figure:'个别纹样编号 '+id,license},
      observations:['原库分类｜'+classification,text,origin,'图像｜原库数字提取线稿，250 × 250 像素原始预览，非文物照片；保留原物目录号 '+object+'。'],
      citations:[...refs.slice(1),{title:license+' · 许可方式',url:licenseUrl,accessed}],related_ids:[objectId(object)],
      media:[{role:'source',path:'/assets/research/kcisa/'+id+'.png',label:'韩国文化信息院文化门户提取线稿（'+id+'）',
        credit:institution+' · 문화포털',license,licenseUrl,originalUrl:imgBase+image,width:250,height:250}]
    });
    add({...common,id:objectId(object),title:objectTitle,category,names:[{lang:'ko',text:name}],source:{...source,title:name+'('+object+')',url:entry(object,true),figure:'来源物编号 '+object},
      observations:[objectText,'原物图片权利与制作、摄影和收藏详情尚待核；本站只链接来源原图，不发布其复制件。'],
      citations:[refs[0],...refs.slice(2)],related_ids:[patternId(id)],media:[]});
  }
}

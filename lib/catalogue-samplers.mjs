import {accessed,entry,photo,region} from './sampler-record.mjs';

// Accession numbers and titles follow the museum records. Names in
// inscriptions are kept distinct from separately identified makers.
const cma=[
  ['1943.105','Sampler','840','美国','1848 年','亚麻布、棉线','32.7 × 24.2',688,900,
    '馆方将其文化归属记为 Pennsylvania Dutch。题记栏记载两组字母都省略了 J，并录有年份 1848。'],
  ['1942.501','Lace Sampler','826','英格兰','17 世纪','亚麻','93.3 × 17.1',900,208,
    '馆录列出 reticella、抽纱和剪布绣等技法。制作者用锁眼针迹绣下姓名首字母 M 和 P，后一个字母未绣完。','针绣花边样本'],
  ['1942.510','Long Sampler','826','英格兰','1659 年','亚麻平纹布、丝线','49.5 × 16.5',340,893,
    '馆方在题记中录有 Mary Ludgater、Elizabeth Guyon 两个名字和年份 1659。'],
  ['1943.121','Pin Cushion Sampler','826','英格兰','1809 年','丝','9 × 9',900,817,
    '馆方将这件针插归入针织样本，针插上的文字织出了 Mary Williamson 的姓名及年份 1809。','针织样本'],
  ['1943.106','Sampler','826','苏格兰','1810 年','羊毛底布、丝线','38.8 × 31.8',771,900,
    '馆方记录了苏格兰地图上的郡名，以及左上角的署名 M. Donaldson 和年份 1810。','地图绣样'],
  ['1942.500','Long Sampler','276','德国','1780 年','亚麻布、丝线','101.6 × 30.5',304,900,
    '据馆方题记录文，第一段绣有姓名首字母和年份，第五段列有字母及数字。'],
  ['1943.95','Sampler','578','挪威','1810 年','亚麻、丝、棉','24.1 × 22.3',822,900,
    '馆方在题记中录有 Ane Margrete Olsdatter 的名字，下方另有字母与数字练习。'],
  ['1942.534','Knitted Lace Sampler','380','意大利','19 世纪','亚麻','163.9 × 6.5',900,58,
    '馆录的地区栏写作 Sienna。这条花边样本采用亚麻线针织。','针织花边样本','意大利 · 锡耶纳'],
  ['1943.114','Sampler',null,'捷克斯洛伐克（馆录）','1886 年','粗亚麻布、羊毛线','28.6 × 25.4',811,900,
    '馆方将针法记为十字绣，字母练习下方的题记为 1886。'],
  ['1943.96','Sampler',null,'捷克斯洛伐克（馆录）','1891 年','粗亚麻布、羊毛线','33 × 29.6',800,900,
    '馆录记载这件样本用羊毛线绣十字针。字母下方另有 MARS 和年份 1891。'],
  ['1942.535','Sampler','724','西班牙','1819 年','亚麻布、丝线','68.6 × 71.1',900,880,
    '据馆方题记录文，Maria Dominguez 在女教师 Ynes Belas 家制作了这件绣样。'],
  ['1943.108','Sampler','724','西班牙','1846 年','亚麻布、丝线','57.2 × 57.2',900,881,
    '馆方对题记的释读指明制作者是学生 Saturnina Madueno，题记同时记下老师的姓名。'],
  ['1918.333','Sampler','040','奥地利','1858 年','亚麻布','31.8 × 65.4',900,456,
    '馆录将制作者登记为 Celia Kestenbaum Grossman，题记栏另录有 K.Z. 两个字母。'],
  ['1943.122','Sampler','250','法国','1717 年','亚麻平纹布、丝线','63.5 × 21.9',342,893,
    '据馆方题记录文，Irene De Grave 署名时九岁。练习内容包括字母、祷文与数字。'],
  ['1942.530','Sampler','528','荷兰','1778 年','亚麻平纹布、丝线','31.8 × 46.4',900,634,
    '馆方将地区细记至弗里斯兰。题记栏录有字母和数字练习，落款为 T S I W 和年份 1778。','刺绣样本','荷兰 · 弗里斯兰'],
  ['1942.523','Long Sampler','484','墨西哥','1845 年',null,'61 × 36.9',542,900,
    '馆录将这件长幅绣样断为 1845 年，题记录文中年份只写了后三位。'],
  ['1920.247','Sampler with Hebraic Inscription','840','美国','19 世纪至 20 世纪初','亚麻布或棉布','36.2 × 36.9',900,850,
    '馆方记录了字母、数字和希伯来文题记，未注明制作者的族属。']
];

function cleveland([accession,title,code,area,date_text,material,size,w,h,note,type='刺绣样本',place=area]){
  const site='The Cleveland Museum of Art',id=accession.replace('.','-');
  return entry('CMA-'+id,title,{
    accession,type,repository:'克利夫兰艺术博物馆',placeRole:'著录地区',imageCredit:site,
    ...(accession==='1943.105'?{people:'宾夕法尼亚德裔（Pennsylvania Dutch）'}:{}),
    ...(accession==='1918.333'?{maker:'Celia Kestenbaum Grossman'}:{}),
    ...(material?{material}:{}),dimensions:size+' cm'
  },{
    site,url:'https://www.clevelandart.org/art/'+accession,license:'CC0 1.0',
    ...(code?region('world-'+code,area):{regionLabel:area})
  },note,{
    place,date_text,media:[photo('cma-'+id,w,h,'https://openaccess-cdn.clevelandart.org/'+accession+'/'+accession+'_web.jpg')]
  });
}

// Smithsonian Open Access, Cooper Hewitt (CHNDM). Each image is the
// record's primary CC0 media, with the full-size delivery URL retained.
const cooper=[
  ['1981-28-21','792','土耳其','约 1882 年','亚麻布、丝光棉线','45.1 × 14.9',
    '馆录将这件白绣样本的练习内容分为抽纱、拨纱和实绣纹样。','1981-28-21MattFlynn',1200,1200],
  ['1981-28-106','792','土耳其','18 世纪','亚麻布、丝线、金属包缠丝线','20.3 × 27.3',
    '馆方记录了双向平针与半十字针，并说明绣样的两面都可使用。','797BF21398882-000001',4000,3004],
  ['1931-47-19','792','土耳其','19 世纪','亚麻布、丝线','48.8 × 27.7',
    '馆录将样本上的单独纹样分为几何形和花卉形两类。','E395D4449BE52-000001',709,1200],
  ['2008-31-4','356','印度','19 世纪','亚麻布、丝线','含框 48.3 × 29.2',
    '馆方在同一件绣样中记录了英语和印地语的字母练习。','239820_01-000001',745,1200],
  ['1971-50-561','504','摩洛哥','19 世纪','丝、棉','121.9 × 69.9',
    '馆录将这件平纹布绣样所收的纹样归为花卉与几何形等类别。','1971-50-561MattFlynn',1909,3000],
  ['1981-28-199','752','瑞典','19 世纪','丝','53.3 × 10.2',
    '馆方对制作地保留疑问，技法栏记为 sprang，并说明织物的一端保留了十三种花样。','1981-28-199MattFlynn',377,1200],
  ['1976-100-20','056','比利时','1723 年','亚麻布、丝线、亚麻线','32 × 33',
    '馆方将制作者登记为 Marie Terese Fourbisseur，并在针法栏列出纹样织补和四边针。','49FB45F7B8952-000001',2880,2763],
  ['1981-28-189','208','丹麦','1779 年','毛织底布、丝线','48.9 × 36.2',
    '馆录列有十字针、缎面绣、半十字针和回针等技法。','7E8E868E68A12-000001',901,1200],
  ['1941-69-235','620','葡萄牙','1782 年','丝织底布、丝线、金属包缠丝线','经向 41 × 纬向 51',
    '馆方录下了 O.T.M. 的署名和学校名称，针法包括缎面绣与茎绣。','7B8653220D432-000001',899,1200],
  ['1981-28-444','348','匈牙利','1817 年','棉布、羊毛线','93.3 × 28.6',
    '馆方将制作者登记为 Ludmilla Herzog，针法为平纹棉布上的十字绣。','1981-28-444MattFlynn',1148,3000]
];
const cooperName='Cooper Hewitt, Smithsonian Design Museum';
const archiveIds={
  '1981-28-21':'18616541','1981-28-106':'18616311','1931-47-19':'18319503','2008-31-4':'18727639',
  '1971-50-561':'18474989','1981-28-199':'18616515','1976-100-20':'18489513','1981-28-189':'18616493',
  '1941-69-235':'18564203','1981-28-444':'18617061'
};
const archiveUrl=id=>'https://github.com/cooperhewitt/collection/blob/master/objects/'+
  id.slice(0,3)+'/'+id.slice(3,6)+'/'+id.slice(6)+'/'+id+'.json';
function smithsonian([accession,code,area,date_text,material,size,note,image,width,height]){
  const sprang=accession==='1981-28-199';
  const url=accession==='1981-28-444'?'https://ids.si.edu/ids/download?id=CHSDM-'+image+'.jpg':
    'https://ids.si.edu/ids/deliveryService?id=CHSDM-'+image;
  return entry('CHNDM-'+accession,'Sampler',{
    accession,repository:cooperName,type:sprang?'绞编样本':'刺绣样本',material,dimensions:size+' cm',
    imageCredit:cooperName,objectId:archiveIds[accession]
  },{
    site:cooperName,...region('world-'+code,area),url:'https://www.si.edu/object/sampler%3Achndm_'+accession,
    license:'CC0 1.0'
  },note,{place:sprang?'瑞典（馆方存疑）':area,date_text,media:[photo('chndm-'+accession,width,height,url)],
    citations:[{author:cooperName,accessed,title:'开放馆藏数据 · '+accession,url:archiveUrl(archiveIds[accession])}]});
}

// The museum's published catalogue files give a fuller title than the
// object type alone. No republication licence is attached to these images.
function china([number,id,size,material,note]){
  const accession='1981-28-'+number;
  return entry('CHNDM-'+accession,'Sampler (China), ca. 1930',{
    accession,objectId:id,type:'刺绣样本',material,dimensions:size+' cm',repository:cooperName,sourceLabel:'查看馆录'
  },{
    site:cooperName,...region('world-156','中国'),url:archiveUrl(id)
  },note,{place:'中国',date_text:'约 1930 年'});
}

const victoria=[
  ['O475755','4481(IS)','Goldwork Sampler','356','印度','孟买管辖区（Bombay Presidency）','约 1871 年','金线刺绣样本',
    '馆方记录这件样本用镀金银丝包缠线、亮片、珠子和丝线示范金属线绣。'],
  ['O70576','T.54-1934','Sampler','694','塞拉利昂','塞拉利昂','1840-10-15','刺绣样本',
    '馆方将制作者登记为 Lucy Grant。她在羊毛底布上用丝线刺绣。','Lucy Grant'],
  ['O69669','T.326-1921','Sampler','818','埃及','埃及','14 至 16 世纪','刺绣样本',
    '馆方把这件亚麻布上的丝线绣样定在 14 至 16 世纪。'],
  ['O368358','T.251-1969','Sampler','826','苏格兰','苏格兰 · 设得兰群岛','约 1969 年','针织样本',
    '馆录记载，Ena Leslie 选用未经染色的设得兰羊毛织这件样片，换线时在背面留浮线。','Ena Leslie'],
  ['O72756','T.132-1962','Sampler','196','塞浦路斯','塞浦路斯','1900 至 1960 年','针绣花边样本',
    '馆方将技法记为 biblia，记录了十一种边饰的丝线花边样本。'],
  ['O293909','T.221-1927','Sampler','300','希腊','希腊 · 阿斯蒂帕莱阿岛（Astypalaia）','19 世纪','刺绣样本',
    '馆录将制作地细记至多德卡尼斯群岛的 Astypalaia，所用材料为亚麻布和丝线。']
];
function va([objectId,accession,title,code,area,place,date_text,type,note,maker]){
  const site='Victoria and Albert Museum';
  return entry('VAM-'+objectId,title,{
    objectId,accession,type,maker,repository:site,sourceLabel:'查看馆录'
  },{
    site,...region('world-'+code,area),url:'https://collections.vam.ac.uk/item/'+objectId+'/'
  },note,{place,date_text,citations:[{author:site,title:title+' · '+accession,accessed,
    url:'https://api.vam.ac.uk/v2/museumobject/'+objectId}]});
}

export function catalogueSamplers(){
  return [...cma.map(cleveland),...cooper.map(smithsonian),...victoria.map(va),
    china(['19','18616495','36.2 × 32.1','棉布、丝线','馆方记录背面右上角有墨书数字和汉字，年代栏另记为约 1930 年。']),
    china(['20','18616519','62.8 × 33','棉布、棉线','据馆方著录，这件绣样由多人合绣，使用棉线在棉布上刺绣。'])];
}

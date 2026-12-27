import {accessed,entry,photo,region} from './sampler-record.mjs';

// Titles, credits and culture follow the live catalogue. The museum's archived
// description field supplies the identifications, including its qualifications.
const museum='Minneapolis Institute of Art';
const archive='https://github.com/artsmia/collection/blob/08e33ca909c45651a84d86d75287549416b3bd10/objects/';
const records=[
  [128118,'2017.127.11','Sampler textile','88.9 × 64.77','羊毛、颜料',5846,4326,
    '128000/100/10/128118/mia_7008715_full.jpg',
    '馆方把这件美国西南部纳瓦霍人的织样归在毯类。三角形连成数道折线，把红色底面分成菱形，每格另织几何纹。'],
  [29233,'96.158.5','Sampler','46.99 × 32.1','棉',5312,3630,
    '029000/200/30/29233/mia_SlideScan_002040_full.jpg',
    '馆方记录了蓝、褐、蓝三段配色。织者用不连续的附加纬线织出菱形和其他几何纹，四边均已收口。'],
  [29234,'96.158.6','Sampler','52.07 × 22.5','棉',5616,3744,
    '029000/200/30/29234/mia_SlideScan_002038_full.jpg',
    '馆录指出，一条长边留有空白。蓝黑两色的附加纬线只在织纹所需的部位穿入。'],
  [92781,'2004.67.265','Embroidery Sample','92.71 × 90.17','棉',3525,3568,
    '092000/700/80/92781/mia_1007580_full.jpg',
    '馆录以两种宽度区分人物格和星纹带。人物绣在方格里，星纹带把相邻的格子分隔开。'],
  [94369,'2004.67.447','Embroidery Sample','61.91 × 58.42','棉、金属亮片（馆录另有断字）',4026,4552,
    '094000/300/60/94369/mia_1008601_full.jpg',
    '馆录共计八条横向绣带，底色为蓝或绿。背衬的黑棉布翻到正面，在边角斜接。'],
  [94371,'2004.67.449','Embroidery Sample','66.04 × 51.44','棉、丝、黄色金属、金属亮片、镀银玻璃珠、纽扣',3888,4910,
    '094000/300/70/94371/mia_1008596_full.jpg',
    '馆方在动物纹绣带之外还登记了七枚彩色纽扣，纽扣中心嵌有镀银玻璃珠。'],
  [94372,'2004.67.450','Embroidery Sample','67.95 × 59.69','丝、棉、彩色金属亮片、金线',4010,4626,
    '094000/300/70/94372/mia_1008598_full.jpg',
    '馆录把九条黑地彩绣带上的纹样记作动物与龙。蓝色衬布翻至正面形成斜接的宽边。'],
  [94608,'2004.67.491','Embroidery Sample','34.93 × 191.77','棉',5098,1722,
    '094000/600/00/94608/mia_1008579_full.jpg',
    '馆方记录了布面两端的守犬、三处大圆纹和其间的花鸟。对角上五个字符是否为汉字，馆方保留疑问。'],
  [94609,'2004.67.492','Embroidery Sample','37.15 × 199.39','棉',5362,1526,
    '094000/600/00/94609/mia_1008571_full.jpg',
    '馆方把横幅上的人物、船、鸟、鱼、蟹和花都列作十字绣纹样。三边镶黑布，上边未收口。'],
  [94611,'2004.67.494','Embroidery Sample','40.64 × 208.92','棉、丝',5384,1592,
    '094000/600/10/94611/mia_1008573_full.jpg',
    '馆方数出十一个带花瓣形边缘的八角框。相邻框之间各绣两个三角形，上边仍保留织边。'],
  [92346,'2004.67.231','Embroidery Sample','38.42 × 45.4','棉',4458,3631,
    '092000/300/40/92346/mia_1007696_full.jpg',
    '馆方将中心绣纹记作星形和方形，三边围以花卉纹。外沿另缝机制绣带。'],
  [92345,'2004.67.230','Embroidery Sample','46.04 × 45.72','棉（馆方存疑）',5436,4080,
    '092000/300/40/92345/mia_1007693_full.jpg',
    '馆录记载部分花纹外有黑线方框。沿边另绣三角纹，红布包边，内衬白布。'],
  [92288,'2004.67.173','Embroidery Sample','78.74 × 83.82 cm，流苏 6.99','棉、人造丝',4570,4060,
    '092000/200/80/92288/mia_1008809_full.jpg',
    '馆录列出五个主要的六边形纹样。黑底上用彩线做十字绣，边缘另缀花带和红色流苏。'],
  [94607,'2004.67.490','Embroidery Sample','38.42 × 207.01','棉、人造丝',5260,1456,
    '094000/600/00/94607/mia_1008575_full.jpg',
    '馆录逐层记载了绣带、几何花纹和十字绣。星形内套圆形的纹样在中间和两侧各出现一次。'],
  [94610,'2004.67.493','Embroidery Sample','36.2 × 38.1','棉、人造丝',5298,1696,
    '094000/600/10/94610/mia_1008578_full.jpg',
    '馆录把另缀的机绣带与连续绣纹分开描述。连续绣纹里列有想象中的动物、植物和塔。'],
  [94612,'2004.67.495','Embroidery Sample','38.1 × 261.62','棉、人造丝',5232,1448,
    '094000/600/10/94612/mia_1008577_full.jpg',
    '馆录分别列出黑色机制绣带和主体的十字绣。连续几何纹分布在菱形和三角状轮廓之内。'],
  [47444,'2001.133.5','Embroidery Sample','41.3 × 42.9','棉',800,561,
    '047000/400/40/47444/mia_1006897_002_full.jpg',
    '馆方说明特指蓝布上的白线刺绣，纹样是逐层相套的矩形。'],
  [92284,'2004.67.169','Embroidery Sample','254 × 20.32','棉',800,227,
    '092000/200/80/92284/mia_17008832_full.jpg',
    '馆方把米色棉布上的几何纹分作三段，绣线用红、绿、黑、黄、橙、粉与蓝七色。'],
  [92285,'2004.67.170','Embroidery Sample','54.61 × 48.9 cm，系带 83.82','棉、丝',800,701,
    '092000/200/80/92285/mia_1009125_full.jpg',
    '馆方记载上角留有系带。十字绣和其他绣纹沿中央黑色布片的三边排开。'],
  [94367,'2004.67.445','Embroidery Sample','60.64 × 40.64','丝、棉、亮片、黄色金属带',627,800,
    '094000/300/60/94367/mia_1008612_full.jpg',
    '馆方记录红色横带上的绣线以绿色为主，间用黄色金属带。两侧和下缘另有织绣边饰。'],
  [94368,'2004.67.446','Embroidery Sample','54.29 × 42.23','棉、丝、黄色金属带、亮片',635,800,
    '094000/300/60/94368/mia_1007956_full.jpg',
    '馆方记载蓝绿色绣线与黄色金属带横向排列，两侧镶纵向织绣边，背衬用捶打过的靛染布。'],
  [94370,'2004.67.448','Embroidery Sample','63.5 × 52.07','棉、金属',632,800,
    '094000/300/70/94370/mia_1008600_full.jpg',
    '八条绣带相接，纹样包括植物与动物。馆方同时记录了散缀的金属圆片和靛蓝棉布衬里。'],
  [94592,'2004.67.475','Embroidery Sample','48.26 × 35.56','棉、丝',570,800,
    '094000/500/90/94592/mia_1008611_full.jpg',
    '馆方记录长方形黑布两端各有宽绣边，红绸上分成五格，每格以丝带相隔。'],
  [97593,'2004.67.564','Embroidery Sample','74.3 × 29.85','棉',800,400,
    '097000/500/90/97593/mia_1009682_full.jpg',
    '馆方记录深蓝地上用浅蓝和红线，较大的纹样集中在中部绣带。'],
  [97594,'2004.67.565','Embroidery Sample','80.01 × 24.77','棉',800,344,
    '097000/500/90/97594/mia_1009683_full.jpg',
    '馆录将绣线颜色记为中蓝和红色。深蓝布片有三边做过折边，绣纹较小。']
];

export function minneapolisSamplers(){
  return records.map(([id,accession,title,size,material,w,h,image,note])=>{
    const navajo=id===128118,miao=title==='Embroidery Sample';
    const [country,area]=navajo?['840','美国']:miao?['156','中国']:['764','泰国'];
    const view=photo('mia-'+id,w,h,'https://img.artsmia.org/web_objects_cache/'+image,
      id===92345?'馆方局部图':'全貌');
    if(w>800)view.thumbnail='/assets/research/samplers/mia-'+id+'-thumb.jpg';
    return entry('MIA-'+id,title,{
      objectId:String(id),accession,type:navajo?'织样毯':miao?'刺绣样本':'织纹样本',
      ...(navajo?{people:'纳瓦霍人（Diné）',nativeType:'Blanket'}:miao?{people:'苗族'}:{}),
      material,dimensions:size+' cm',repository:'明尼阿波利斯艺术博物馆',
      imageCredit:museum,placeRole:'馆录地区'
    },{
      site:museum,license:'Public Domain',...region('world-'+country,area),
      url:'https://collections.artsmia.org/art/'+id
    },note,{
      place:navajo?'美国 · 西南部':area,media:[view],
      ...(miao?{ethnicities:['ethnic-06']}:navajo?{}:{date_text:'20 世纪'}),
      citations:[{author:museum,title:'馆方开放数据 · '+accession+' · description（2021-12-31 存档）',
        url:archive+Math.floor(id/1000)+'/'+id+'.json',language:'en',accessed}]
    });
  });
}

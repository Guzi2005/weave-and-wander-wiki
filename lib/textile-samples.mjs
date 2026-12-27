import {accessed,entry,photo,region} from './sampler-record.mjs';
import {minneapolisSamplers} from './minneapolis-samplers.mjs';

const ukrainianMuseum='Харківський історичний музей імені М. Ф. Сумцова';
const ukrainian=[
  [5610,1948,772,'83 × 33',
    '馆方记载这块绣样制于哈尔科夫。彩色绣线和白棉线同用，技法栏列出 косий хрестик、штапівка 与 мережка。'],
  [5611,1968,732,'83.5 × 32',
    '馆方将植物纹与几何纹并列。与 Тк-5610 同样采用五色绣线和白棉线，两件长度、宽度均不同。'],
  [945,2000,676,'11.5 × 2.7',
    '馆方将图案记作一枝带叶的花枝。绣者用红、黑两色线在家织漂白麻布上绣十字针。'],
  [946,2000,581,'12.5 × 2.6',
    '据馆方记录，两朵花沿布条排成一行，每朵配三片叶和花苞。针法栏所列的 косий хрестик 指斜十字针。'],
  [947,1898,768,'13 × 4.6',
    '馆方辨认出一朵大玫瑰、三片叶和由枝条相连的花苞，另有第二朵玫瑰的残部。用线除红黑两色外还有蓝色。'],
  [1000,1989,1247,'7 × 12',
    '馆录将最大的花暂释为紫菀，保留问号。同一组纹样还有三朵半开的花苞和三朵六瓣花，枝叶用黑白两色线。']
];
function kharkiv([id,w,h,size,note]){
  const city=id===5610||id===5611;
  return entry('KH-TK-'+id,'Зразок вишивки',{
    accession:'Тк-'+id,repository:ukrainianMuseum,imageCredit:ukrainianMuseum,type:'刺绣样本',
    material:city?'棉布、绣线、白棉线':id===1000?'亚麻布、绣线':'漂白大麻布、绣线',
    dimensions:size+' cm',technique:city?'косий хрестик、штапівка、мережка':'косий хрестик'
  },{
    site:ukrainianMuseum,language:'uk',url:'https://museum.kh.ua/kolektsiia/tk-'+id+'/',
    license:'CC BY 4.0',...region('world-804','乌克兰')
  },note,{
    date_text:city?'20 世纪 30 至 50 年代':id===1000?'20 世纪':'19 世纪末至 20 世纪初',
    place:city?'乌克兰 · 哈尔科夫':'乌克兰',culture:{text:'乌克兰刺绣（Українська вишивка）'},
    media:[photo('kh-tk-'+id,w,h,'https://museum.kh.ua/api/media/file/tk-'+id+'_01.jpg')]
  });
}

// These are published captions. The collection numbers are photo credits in
// the article. The author identifies Kosmach herself, unlike the other places.
const hutsul=[
  [67,'Вербовець','калинкове','006_GIM_98080-67_Verbovets_kalinkove',515],
  [92,'Яворів','коверцове','013_GIM_98080-92_Yavoriv_kovertsove',666],
  [105,'Космач','черешенькове','015_GIM_98080-105_Kosmach_chereshenkove_puk',625]
];
function illustration([no,town,name,file,height]){
  const image='https://localhistory.org.ua/media/images/'+file+'.max-1200x750.jpg';
  const author='Оксана Косміна',title=town+', "'+name+'"',figure='ГИМ 98080-'+no;
  return entry('HUTSUL-98080-'+no,title,{
    figure,type:'文献图例',people:'胡楚尔人（Гуцули）',placeRole:'文献所记地区',imageCredit:figure+' · Локальна історія'
  },{
    site:'Локальна історія',author,title:'Гуцульська вишивка початку ХХ століття · '+figure,language:'uk',
    url:'https://localhistory.org.ua/rubrics/strii/gutsulska-vishivka-pochatku-khkh-stolittia/',...region('world-804','乌克兰')
  },no===105?'作者根据照片辨认为 Космач 的绣样。图题采用当地纹名“черешенькове”，地点属于作者判断。':
    '文中以“'+name+'”记录当地绣者对衬衫纹样的称呼。图注把这件绣样与 '+town+' 联系起来。',{
    date_text:'20 世纪初',place:'乌克兰 · '+town+(no===105?'（作者辨认）':''),
    media:[photo('hutsul-98080-'+no,1200,height,image,figure)],
    citations:[{author,accessed,title:figure+' · '+title,language:'uk',url:image}]
  });
}

export function textileSamples(){
  const exhibition='https://www.newhavenarts.org/hs-fs/hubfs/Arts%20Paper/April%202025/Embr/Embroidery_exh22.jpg?width=2799&height=1866&name=Embroidery_exh22.jpg';
  return [
    ...minneapolisSamplers(),...ukrainian.map(kharkiv),...hutsul.map(illustration),
    entry('NMAFA-EJ10702','Wrapper',{
      accession:'EJ10702',people:'埃维人（Ewe）',maker:'E. Simpi',type:'织纹样本',
      repository:'美国国家非洲艺术博物馆',material:'棉、人造丝',dimensions:'202.3 × 126.4 cm',sourceLabel:'查看馆录'
    },{
      site:'National Museum of African Art, Smithsonian Institution',...region('world-288','加纳'),
      url:'https://collections.si.edu/search/detail/edanmdm%3Anmafa_EJ10702'
    },'据馆方展签，Venice 和 Alastair Lamb 委托织者把旧纹样织成样本。十二条窄幅织带以蓝白线作经，共收四十八幅嵌织图案。馆方原题为 Wrapper。',{
      date_text:'1972 年',place:'加纳 · Anfoega',
      citations:[{author:'National Museum of African Art',title:'Wrapper · EJ10702',accessed,url:'https://africa.si.edu/collection/object/nmafa_EJ10702'}]
    }),
    entry('PHT-0411','Embroidery sampler　نموذج من التطريز التقليدي',{
      figure:'The Palestinian History Tapestry · 0411',people:'巴勒斯坦人',type:'文献图例',
      maker:'Nawal Ibrahim Al-Ahmad',dimensions:'59 × 27 cm',placeRole:'项目所记绣制地点',photographer:'Lucy Gellman · The Arts Paper'
    },{
      site:'The Palestinian History Tapestry',...region('world-422','黎巴嫩'),
      url:'https://www.palestinianhistorytapestry.org/tapestry/0411-traditional-embroidery-sampler/'
    },'项目把这幅绣样的设计来源记为传统纹样，分别谈及几何形与日常所见的物象。绣者姓名后另注 Tabariyeh，绣制地点一栏为黎巴嫩的 Ain al-Hilweh。',{
      place:'黎巴嫩 · Ain al-Hilweh',
      media:[photo('pht-0411.png',173,523,exhibition,'展览照片局部'),photo('pht-0411-exhibition',933,622,exhibition,'展览现场')],
      citations:[{author:'Lucy Gellman',title:'In "Embroidery Art," Refugee Artists Weave A Story Of Resilience',language:'en',accessed,
        url:'https://www.newhavenarts.org/arts-paper/articles/in-embroidery-art-refugee-artists-weave-a-story-of-resilience',figure:'Embroidery_exh22'}]
    })
  ];
}

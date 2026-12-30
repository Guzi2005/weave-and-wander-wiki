import {paperDollStudies} from './paper-doll-books.js';
// 站内中文译题与原刊题名分列。出处、全文、附属资源各自保留独立的链接。
import {japanesePatternStudies} from './japanese-pattern-studies.js';
export const ballPaper={
  key:'DENG-JIANGNAN-2024',title:'江南色织土布组织结构变化规律研究——以皮球花纹为例',
  language:'zh',creator:['邓璐瑶','钱彬','崔翔宇','薛文良','刘蕴莹'],
  issued:'2024-05-25',publisher:'东华大学期刊中心',venue:'产业用纺织品',pages:'42(05), 38–44',
  subject:['江南色织土布','皮球花纹','纹样','组织结构','组织变化','色纱排布'],
  description:'“江南色织土布是一种以多种染色棉纱按一定配色规律织造的棉布，广泛应用于传统服饰和家居产品中。”（原文摘自摘要）',
  fullText:'https://jf2.hep.com.cn/4795f53209fe47aa81c0a8b7e4d2d7ff.pdf',
  links:[['期刊原页','https://cjournal.hep.com.cn/1004-7093/CN/1159973691040915877']]
};
import {nantongPaper,clothCitations} from './homespun-books.js';
export const clothPapers=[
  nantongPaper,...clothCitations,
  {key:'ZHANG-YUYAO-2024',title:'越文化视阈下余姚土布制作技艺研究',
    creator:['张励清','鲁佳亮','苏淼','潘爱芬','王迪佳'],issued:'2024-09',publisher:'杭州《丝绸》杂志社有限公司',venue:'丝绸',pages:'61(9), 110–119',
    subject:['余姚土布','越文化','手工棉纺织'],doi:'10.3969/j.issn.1001-7003.2024.09.013',
    description:'“余姚土布以其精巧的制作技艺与独特的艺术风格在江浙纺织史中占有重要地位，是具有浓郁地域文化意蕴的财富。”（原文摘自摘要）',
    abstract:'https://www.qikan.com.cn/article/sich20240913.html',
    links:[['国家科技期刊平台','https://opaj.napstic.cn/periodicalArticle/0120240901974788'],['图 1　制作工序与工具','https://img.resource.qikan.cn/qkimages/sich/sich202409/sich20240913-1-l.jpg']],area:'YUYAO'},
  {key:'LIN-YUYAO-2025',title:'基于余姚土布的服饰及文创产品设计',
    creator:['林馨豪','林剑','金莹','李昕'],issued:'2025',venue:'染整技术',pages:'47(5), 78–82',
    subject:['余姚土布','服饰设计','文创产品'],catalog:'https://www.cqvip.com/journal/96741A/96741A/2025',
    links:[['引文出处 [1]','https://gxfz.cbpt.cnki.net/portal/journal/portal/client/paper/1ebcddf77be4a0badbb2e1e0f9dd7607']],area:'YUYAO'},
  {key:'XU-CHONGMING-2024',title:'崇明土布在叙事性布书中的设计实践',
    creator:['徐静怡'],issued:'2024',publisher:'清华大学',venue:'美术学院硕士学位论文',pages:'87 页',student:true,
    subject:['崇明土布','活态传承','叙事性布书'],
    description:'“崇明土布，在崇明当地被称作‘老布’，曾深度地融入崇明人的生产生活，但在现代社会却成了压箱底的老物件。”（原文摘自摘要）',
    abstract:'https://newetds.lib.tsinghua.edu.cn/qh/paper/summary?dbCode=ETDQH&sysId=292495',area:'CHONGMING'}
];
const articles=[
  {key:'KUMPIKAITE-KOT-2014',zh:'立陶宛民间裙装中的花纹织物',title:'Patterned Woven Fabrics in Lithuanian Folk Skirts',
    creator:['Eglė Kumpikaitė','Liucina Kot'],issued:'2014-06-13',publisher:'Kaunas University of Technology',
    venue:'Materials Science (Medžiagotyra)',pages:'20(2), 205–209',subject:['立陶宛','裙装','织物组织','纹样循环'],
    doi:'10.5755/j01.ms.20.2.1950',fullText:'https://matsc.ktu.lt/index.php/MatSc/article/download/1950/3731',
    links:[['期刊原页','https://matsc.ktu.lt/index.php/MatSc/article/view/1950'],['纹样单元与组织图，第 206–207 页','https://matsc.ktu.lt/index.php/MatSc/article/download/1950/3731#page=2']]},
  ...clothPapers.map(row=>({...row,zh:row.title,language:'zh'})),
  {...ballPaper,zh:ballPaper.title},
  ...japanesePatternStudies,
  ...paperDollStudies,
  {
    key:'TERADA-UME-2013',zh:'日本人的衣着与梅',title:'日本人の装いと梅',creator:['寺田朋代'],language:'ja',
    issued:'2013',citationYear:'2013年度',student:true,publisher:'京都学園大学人間文化学会',venue:'歴史民俗・日本語日本文化学科 卒業研究',pages:'335–328',
    subject:['日本','和服','梅纹','捻梅'],version:'原文 PDF · 8 页',fullText:'https://lab.kuas.ac.jp/~jinbungakkai/pdf/2013/h2013_09.pdf',
    description:'寺田朋代从衣着中的梅纹谈到穿用季节与构图。第 331 页列举梅花文、枝梅和梅樹文，并写到「ねじ梅（捻ジ梅）」。页码按原刊阅读方向递减，年度据学校毕业研究目录。',
    excerpt:{location:'第 3 章 3-1「文様の形」· 第 331 页',heading:'ねじ梅（捻ジ梅）',quote:'芯を中心にねじったように重ね合わせた文様。',translation:'花瓣以花心为轴，像拧转过一样彼此叠合。',pdfPage:5},
    links:[['梅纹五图 · 第 331 页','https://lab.kuas.ac.jp/~jinbungakkai/pdf/2013/h2013_09.pdf#page=5'],['注释与参考文献 · 第 328 页','https://lab.kuas.ac.jp/~jinbungakkai/pdf/2013/h2013_09.pdf#page=8'],['2013 年度毕业研究目录','https://lab.kuas.ac.jp/~jinbungakkai/human_association_2013.html']]
  },
  {
    key:'KOBAYASHI-UME-2007',zh:'春日纹样 · 梅',title:'春の意匠―梅―',creator:['小林彩子'],language:'ja',
    issued:'2007-02',citationYear:'2007-02',publisher:'文化庁',venue:'文化庁月報',pages:'35',
    subject:['日本','梅纹','家纹','捻梅'],fullText:'https://www.bunka.go.jp/tokei_hakusho_shuppan/hakusho_nenjihokokusho/archive/pdf/93927201_02.pdf#page=11',version:'全文 · 第 35 页',
    description:'小林彩子介绍春日梅纹及其在家纹中的运用。文中列出「捻じ梅」这一名称。页上图示为梅格子，捻梅的轮廓需另查图例。'
  },
  {
    key:'BAICOL-2026',zh:'大理白族女性传统服饰的色彩特征与聚类图谱',title:'Color Feature Extraction and Clustering Map Construction of Bai Women’s Traditional Costumes in Dali Using Deep Neural Networks',
    creator:['Yan Gao','Qingxia Fang','Jiahao Zhang','Shanxiong Chen'],issued:'2026-11-05',publisher:'MDPI',venue:'Heritage',pages:'9(11), 463',
    doi:'10.3390/heritage9110463',subject:['民族色','白族','大理','传统女装','色彩聚类'],fullText:'https://www.mdpi.com/2571-9408/9/11/463',
    description:'研究者从 210 份白族女装样本中提取色彩，比较洱海沿岸、坝区和山区的配色差异，并用网络图呈现不同年龄组常把哪些颜色搭配在一起。'
  },
  {
    key:'ECC-2021',zh:'基于 K 均值聚类的民族服饰色彩综合评价方法',title:'Comprehensive Evaluation Method of Ethnic Costume Color Based on K-Means Clustering Method',
    creator:['Linqi Zhao','Zhenya Wang','Yaxue Zuo','Danyang Hu'],issued:'2021-09-30',publisher:'MDPI',venue:'Symmetry',pages:'13(10), 1822',
    doi:'10.3390/sym13101822',subject:['民族色','彝族','服饰配色','色彩评价'],fullText:'https://www.mdpi.com/2073-8994/13/10/1822',
    description:'作者以彝族服饰为例，从图像中提取主要颜色和搭配规律，再结合受访者对色彩的文化印象，比较不同配色方案与原有服饰的相似程度。'
  },
  {
    key:'YICOL-2020',zh:'地方色彩文化的设计创新：以彝族传统女装为例',title:'Design Mode Innovation of Local Color Cultures: A Case Study of the Traditional Female Costume of Yi Nationality',
    creator:['Zhe Ji','Wei-Hsin Huang','Mengyi Lin'],issued:'2020-12-17',publisher:'MDPI',venue:'Designs',pages:'4(4), 56',
    doi:'10.3390/designs4040056',subject:['民族色','彝族','凉山','传统女装','配色'],fullText:'https://www.mdpi.com/2411-9660/4/4/56',
    description:'在凉山彝族女装上，黑、红、黄等颜色各占多大面积？研究者记录样本色值和面积比，通过小组访谈核对色彩给人的印象，据此整理配色方案。'
  },
  {
    key:'ET-2021',zh:'马普切人的腰带：Trarüwe',title:'El Trarüwe',
    creator:['Alberto Trivero Rivera'],issued:'2021',publisher:'Ñuke Mapuförlaget',venue:'Working Paper Series 49',
    pages:'60 页（PDF）',working:true,language:'es',isbn:'91-89629-53-1',
    subject:['马普切人','腰带','织造','纹样'],fullText:'https://mapuche.info/wps_pdf/trivero210500.pdf',
    description:'Trarüwe 是马普切人系在腰间的织带。作者从殖民时期的文字记录讲起，考察织带的用途、织工的技艺，以及图形如何传达意义。第 5 章集中讨论纹样与象征。'
  },
  {
    key:'TOGA-2019',zh:'古代服装的三维设计',title:'3D Design Of Ancient Garments',
    creator:['Melanie Carrière','Melina Skouras','Stefanie Hahmann'],issued:'2019',conference:true,
    publisher:'The Eurographics Association',venue:'Eurographics Workshop on Graphics and Cultural Heritage',pages:'73–77',
    doi:'10.2312/gch.20191351',subject:['古罗马','托加','披挂','Toga'],
    description:'研究者把一整幅托加铺成三角网格，再按人体标志点折叠、披挂和调整褶量。第 75 页图 2 分七幅展示披挂过程，图 5 对照半圆裁片网格与人体测量位置。第 76 页图 6 展示左肩收褶，图 7 展示披挂后的正背面。',
    fullText:'https://diglib.eg.org/server/api/core/bitstreams/5e5f51f3-bc66-40db-935c-997679a51fb7/content',
    links:[['图 5 · 纸样与披挂','https://diglib.eg.org/server/api/core/bitstreams/5e5f51f3-bc66-40db-935c-997679a51fb7/content#page=3'],['馆藏文件清单','https://diglib.eg.org/items/3f68102a-2ad5-4dee-9d91-8cc10b9843d3']],
    related:[['UCLA · 共和国时期托加实作尺寸','https://performingcicero.classics.ucla.edu/costume/'],['美国考古学会 · 人偶教学纸样（第 2 页）','https://www.archaeological.org/wp-content/uploads/2024/08/Roman-Clothing-Patterns.pdf#page=2']]
  },
  {
    key:'BRIES-2021',zh:'三维虚拟技术在考古与历史纺织品、服装研究、保护和传播中的应用',
    title:'The use of 3D virtual technologies for the research, conservation, and dissemination of archeological and historical textiles and costumes',
    creator:['Nathalie Bries'],issued:'2021',conference:true,publisher:'ICOM Costume Committee',venue:'ICOM Costume Proceedings 2021 · The Making of Luxury',pages:'33–42',
    subject:['纺织品保护','帕拉卡斯','披风'],fullText:'https://costume.mini.icom.museum/wp-content/uploads/sites/10/2024/09/The-use-of-3D-virtual-technologies-for-the-research-conservation-and-dissemination-of-archeological-and-historical-textiles-and-costumes-by-Nathalie-Bries.pdf',
    description:'以帕拉卡斯刺绣披风残片等为例，讨论怎样记录纺织品的结构，以及怎样在不反复搬动原件的情况下比较铺平和披挂的效果。图 5、6 可对照阅读。',
    links:[['论文集','https://costume.mini.icom.museum/wp-content/uploads/sites/10/2024/09/PROCEEDINGS_2021_PDF-complet_compressed.pdf']]
  },
  {
    key:'VIRTUAL-MUSEUM-2021',zh:'历史服装三维模型的虚拟博物馆',title:'Creation of a Virtual Museum for the Dissemination of 3D Models of Historical Clothing',
    creator:['Cecile Meier','Isabel Sanchez Berriel','Fernando Pérez Nava'],issued:'2021-11-15',publisher:'MDPI',venue:'Sustainability',pages:'13(22), 12581',
    subject:['西班牙','虚拟博物馆','MakeHuman'],doi:'10.3390/su132212581',fullText:'https://www.mdpi.com/2071-1050/13/22/12581',
    description:'作者用 MakeHuman 建立人体，用 Marvelous Designer 复原十六世纪西班牙服饰，再把穿衣模型带入 Unity 展厅。文章记录了从服装资料到展览场景的各个环节。'
  },
  {
    key:'MURTEN-2026',zh:'重现穆尔滕战役全景画中的勃艮第服饰',
    title:'Spectacularity on the Frontline: An Interactive Materialization of the Costume of the Burgundian Prostitute in Louis Braun’s Panorama of the Battle of Murten',
    creator:['Kathi Martin','Momo Jawwad'],issued:'2026-01-27',publisher:'MDPI',venue:'Heritage',pages:'9(2), 46',
    subject:['绘画','勃艮第','MetaHuman','CLO'],doi:'10.3390/heritage9020046',fullText:'https://www.mdpi.com/2571-9408/9/2/46',
    description:'研究从路易斯·布劳恩笔下一位女性的衣着出发，结合画面比例与历史人口资料估计体型。第 2.2.1 节说明了如何确定虚拟人体的尺寸。'
  },
  {
    key:'SILHOUETTE-2025',zh:'历史服饰轮廓与塑形衣物的数字化',title:'Digitisation of Body Modification Garments to Ensure Silhouette Accuracy in Historical Costume',
    creator:['Megan Watkins','Penelope Norman','Jon Burgess','Sophie Fretwell'],issued:'2026-01-22',citationYear:'2025',publisher:'Hometrica Consulting',venue:'3DBODY.TECH Journal',pages:'2 (2025-12), #22',
    subject:['塑形衣','三维扫描','历史服饰'],doi:'10.15221/25.22',fullText:'https://proc.3dbody.tech/papers/2025/2522.pdf',version:'会议版全文',
    description:'历史服装的轮廓会随内层衣物变化。作者比较四种数字化流程，讨论扫描穿着塑形衣物的人体如何影响外衣的复原。'
  },
  {
    key:'GARMENTCODE-2023',zh:'用程序编写参数化服装纸样',title:'GarmentCode: Programming Parametric Sewing Patterns',
    creator:['Maria Korosteleva','Olga Sorkine-Hornung'],issued:'2023-12',publisher:'ACM',venue:'ACM Transactions on Graphics',pages:'42(6), 197',
    subject:['参数化纸样','裁剪','缝合'],doi:'10.1145/3618351',fullText:'https://igl.ethz.ch/projects/garmentcode/GarmentCode-Programming-Parametric-Sewing-Patterns-SIGGRAPH-Asia-2023-Korosteleva-and-Sorkine-Hornung.pdf',
    description:'GarmentCode 将衣片、缝合关系和服装部件写成可以组合的程序，让同一款式按不同人体尺寸重新生成纸样。',
    links:[['GarmentCode 源码','https://github.com/maria-korosteleva/GarmentCode']]
  },
  {
    key:'GARMENTCODEDATA-2024',zh:'量体服装的三维模型与缝纫纸样数据集',title:'GarmentCodeData: A Dataset of 3D Made-to-Measure Garments with Sewing Patterns',
    creator:['Maria Korosteleva','Timur Levent Kesdogan','Fabian Kemper','Stephan Wenninger','Jasmin Koller','Yuhan Zhang','Mario Botsch','Olga Sorkine-Hornung'],
    issued:'2024-11-26',publisher:'Springer',conference:true,venue:'Computer Vision – ECCV 2024',pages:'Part LX, 110–127',
    doi:'10.1007/978-3-031-73027-6_7',subject:['纸样','三维网格','量体裁衣'],fullText:'https://igl.ethz.ch/projects/GarmentCodeData/GarmentCodeData-A-Dataset-of-3D-Made-to-Measure-Garments-with-Sewing-patterns-ECCV-2024-Korosteleva-et-al.pdf',
    description:'研究者把参数化纸样与不同体型配对，并模拟服装缝合后的垂坠。数据集提供纸样结构、人体尺寸、人体网格和着装模拟结果，可用于核对改版前后的合体程度。',
    links:[['数据集 v2 · CC BY 4.0','https://www.research-collection.ethz.ch/items/9d16a4da-0d30-4963-8842-af20fcf82899'],['文件说明','https://www.research-collection.ethz.ch/server/api/core/bitstreams/fc0a9e2c-f0e0-4ab4-97ec-65f7b864d853/content'],['分卷下载','https://libdrive.ethz.ch/index.php/s/4UtC8smtLOGwKoZ']]
  },
  {
    key:'ANNY-2026',zh:'Anny 参数化人体网格建模',title:'Human Mesh Modeling for Anny Body',
    creator:['Romain Brégier','Guénolé Fiche','Laura Bravo-Sánchez','Thomas Lucas','Matthieu Armando','Philippe Weinzaepfel','Grégory Rogez','Fabien Baradel'],
    issued:'2026-09-16',conference:true,publisher:'Springer',venue:'Computer Vision – ECCV 2026',pages:'Part XLVII, 170–188',
    doi:'10.1007/978-3-032-37314-4_10',subject:['人体网格','体型','年龄'],fullText:'https://arxiv.org/abs/2511.03589',version:'预印本',
    description:'Anny 用一套网格表示不同年龄、体型与姿态的人体。文中介绍人体参数怎样影响形状，以及怎样将模型与观测数据配准。',
    links:[['Anny 项目与代码','https://github.com/naver/anny']]
  },
  {
    key:'CHILD-SHAPE-2015',zh:'3 至 11 岁儿童站姿体型的参数化模型',title:'Parametric body shape model of standing children aged 3–11 years',
    creator:['Byoung-Keon Park','Matthew P. Reed'],issued:'2015-10-03',publisher:'Taylor & Francis',venue:'Ergonomics',pages:'58(10), 1714–1725',
    doi:'10.1080/00140139.2015.1033480',subject:['儿童','人体测量','体型'],abstract:'https://pubmed.ncbi.nlm.nih.gov/25933223/',
    links:[['作者研究说明','https://mreed.umtri.umich.edu/mreed/updates/2015-05-first-parametric-body-shape-model-of-children-available-online.html']],
    description:'作者根据儿童站姿扫描数据建立统计体型模型，分析儿童身材与身体表面形态之间的关系。'
  },
  {
    key:'YOUTHSHAPE-2026',zh:'美国儿童与青少年的统计三维体型模型',title:'A statistical 3D body shape model of U.S. children and adolescents from YouthShape.US',
    creator:['Byoung-Keon D Park','Monica L H Jones','Sheila M Ebert','Jangwoon Park','Leah E Robinson','Matthew P Reed'],issued:'2026-12-09',
    publisher:'Elsevier',venue:'Applied Ergonomics',pages:'104929',subject:['儿童','青少年','人体测量'],doi:'10.1016/j.apergo.2026.104929',abstract:'https://pubmed.ncbi.nlm.nih.gov/43166252/',
    description:'YouthShape.US 研究以 2,229 名 3 至 17 岁参与者的体型数据建立统计模型，涵盖从儿童期到青少年期的比例变化。'
  }
];

export const researchPapers=articles.map(({key,zh,title,creator,issued,publisher,venue,pages,subject,description,doi,conference,working,student,isbn,language='en',fullText,abstract,catalog,ref,version,excerpt,links=[],related=[],citationYear=issued.slice(0,4)})=>{
  const identifier=ref?'https://ww-wiki.fluorescentmice.fun/#/asset/WW-BIB-'+key:doi?'https://doi.org/'+doi:fullText||catalog||abstract;
  const issue={'SHAO-NANTONG-2019':'2019-04','ZHANG-YUYAO-2024':'2024-09'}[key];
  const issueCover=issue&&{path:'/library/book-covers/sich-'+issue+'.jpg',label:'《丝绸》'+issue+' 期封面',role:'source',
    originalUrl:'https://img.resource.qikan.cn/qkimages/sich/sich'+issue.replace('-','')+'-l.jpg'};
  const firstPage=fullText?'/library/book-covers/paper-'+key.toLowerCase()+'.webp':null;
  const resources=[[fullText?(version||'全文'):ref?'转引自邓璐瑶等，第 44 页参考文献 ['+ref+']':catalog?'题录':'摘要',fullText||abstract||catalog],...links];
  const dc={
    title,alternative:zh,creator,subject,description,publisher,issued,language,identifier,isPartOf:venue,
    type:['http://purl.org/dc/dcmitype/Text','http://purl.org/coar/resource_type/'+(student?'c_46ec':working?'c_8042':conference?'c_5794':'c_6501')],
    bibliographicCitation:student?`${creator.join(', ')}. ${title}[D/OL]. ${publisher}, ${venue}, ${citationYear}, ${pages}.`:`${creator.join(', ')}. ${title}. ${venue}, ${citationYear}, ${pages}.${doi?' DOI: '+doi:''}`,
    relation:[...resources,...related].map(([,url])=>url).filter(url=>url!==identifier)
  };
  return {
    id:'WW-BIB-'+key,title:zh,category:'其他',collection_id:'costume_books',record_type:'object',status:'已整理',revision:1,
    media:working&&firstPage?[{path:firstPage,label:'封面',role:'source'}]:[],
    tagIds:subject.includes('民族色')?['book-format-paper','book-subject-color','book-subject-ethnic-color']:['book-format-paper',...(subject.includes('纸偶')?['book-subject-dolls']:[])],bookTitles:{chinese:zh,foreign:language==='zh'?'':title,language},
    source:{author:creator.join('；'),title,language,year:issued.slice(0,4),url:identifier,documentType:student?'D/OL':working?'R/OL':conference?'C/OL':'J/OL'},
    notes:`${publisher?'出版社：'+publisher+'\n':''}${student?'学年':'出版日期'}：${issued}\n语言：${language==='zh'?'中文':language==='ja'?'日语':language==='es'?'西班牙语':'英语'}\n${isbn?'ISBN：'+isbn+'\n':''}${description?'简介：'+description:''}`,
    dc,paper:{isbn,issueCover,firstPage,pages,resources,related,excerpt,readable:Boolean(fullText)}
  };
});

export function dcJsonLd(dc){
  return JSON.stringify({
    '@context':{'@vocab':'http://purl.org/dc/terms/',type:{'@id':'http://purl.org/dc/terms/type','@type':'@id'},relation:{'@id':'http://purl.org/dc/terms/relation','@type':'@id'}},
    '@id':dc.identifier,...dc
  },null,2);
}

import {accessed,entry,photo,region} from './sampler-record.mjs';

// Each entry cites the passage establishing storage or reuse. A photo printed
// in a study stays a figure, even if the caption includes an exhibition loan ID.
const puThai='普泰人（ผู้ไท）';
const thailand=region('world-764','泰国');
const thaiPaper='https://so04.tci-thaijo.org/index.php/KKUIJ/article/';
const thesis='https://gsmis.snru.ac.th/e-thesis/';
const chapter=thesis+'file_att1/2019040658425117110_ch4.pdf';

function figure(id,title,people,place,locator,source,description,citations,details={},fields={}){
  return entry(id,title,{
    patternModel:true,type:'文献图例',people,figure:locator,placeRole:'文献所记地区',...details
  },{...source,figure:locator},description,{place,citations,...fields});
}

function kalasin(){
  const survey='https://qsds.go.th/newocss/wp-content/uploads/sites/74/2022/09/kk-praesaew.pdf#page=1';
  const figure2=thaiPaper+'download/86106/78670#page=8';
  const author='สุชานาถ บุญเที่ยง';
  const title='ผ้าแส่ว : ต้นแบบแห่งลวดลายบนผืนผ้าแพรวา';
  return [
    figure('KKU-86106-2','ผ้าแส่ว: ต้นแบบแห่งลวดลายบนผืนผ้า',puThai,
      '泰国 · 加拉信府（Kalasin）','第 63 页，图 2',{
        site:'KKU International Journal of Humanities and Social Sciences',author,title,language:'th',
        documentType:'J/OL',date:'2016',section:'6(3), 56–70',...thailand,url:figure2
      },'作者访谈了加拉信府的三十位普泰妇女。她们把想传给后代的帕哇织锦花样分格留在白棉布上，一格存一式。第 62 页说明存样方法，第 63 页图 2 是这块存样布。后面图 3 至图 6 是作者从布上整理出的纹样图。',[
        {author,title,language:'th',accessed,url:thaiPaper+'view/86106',section:'บทคัดย่อ',
          quote:'เก็บรักษาแม่ลายผ้าแพรวาโบราณสำหรับใช้เป็นมรดกตกทอดแก่ลูกหลาน'}
      ],{material:'白棉布、彩线'},{media:[photo('kku-86106-2.png',539,362,figure2,'第 63 页，图 2')]}),
    figure('QSDS-KK-PRAESAEW','ผ้าแพรแส่ว',puThai,
      '泰国 · 加拉信府 · Sahatsakhan 县 · Non Sila','第 1 页，上、下两图',{
        site:'กรมหม่อนไหม',author:'ปรมตต์ เหล่าวอ',title:'ผ้าแพรแส่ว',language:'th',...thailand,
        url:survey
      },'泰国蚕桑厅的调查记录了普泰织者怎样取样。她们先把选定的传统花样织在小幅布上，织帕哇时再对照这块布选花，自己决定花样的位置和配色。同页两幅照片共用一份调查记录。',[
        {author:'กรมหม่อนไหม',title:'ผ้าแซ่ว/ผ้าแส่ว',language:'th',accessed,
          url:'https://qsds.go.th/encyclopedia/viewWord.php?id_words=188',quote:'เป็นผ้าต้นแบบลวดลายของผ้าแพรวา'}
      ],{},{
        media:[photo('qsds-kk-top.png',770,433,survey,'第 1 页，上图'),photo('qsds-kk-bottom.png',873,491,survey,'第 1 页，下图')]
      })
  ];
}

function savannakhet(){
  const author='ลัดดาวรรณ เนานาดี';
  const title='ระบบสารสนเทศแม่ลายผ้าแส่วผู้ไท แขวงสะหวันนะเขต สาธารณรัฐประชาธิปไตยประชาชนลาว';
  const paper={site:'มหาวิทยาลัยราชภัฏสกลนคร',author,title,language:'th',date:'2018',documentType:'D/OL',
    ...region('world-418','老挝')};
  const place='老挝 · 沙湾拿吉省（Savannakhet）';
  return [
    figure('SNRU-58425117110-19','ผ้าแส่วที่ทอจากเส้นใยธรรมชาติและสร้างลวดลายโดยเส้นใยธรรมชาติ',
      puThai,place,'第 4 章，第 63 页，图 19',{...paper,url:chapter+'#page=4'},
      '图 19 的底布和花纹均用天然纤维织成。图下的访谈记载，普泰母亲在女儿出嫁时把存样布交给她。女儿日后可以照着布上的花样织礼仪用的披肩或筒裙。',[
        {author,authorLanguage:'th',language:'en',accessed,url:thesis+'thesis_detail?r=58425117110',section:'Abstract',
          title:'Information System of Major Patterns of Pu Thai’s Fabric (Pa Saew), Savannakhet Province, Lao People’s Democratic Republic',
          quote:'On these Pa Saew fabrics, the major patterns were kept and conserved.'}
      ],{material:'天然纤维'},{media:[photo('snru-19',1214,809,chapter+'#page=4','第 63 页，图 19')]}),
    figure('SNRU-58425117110-21','ผ้าแส่วที่ทอจากเส้นใยสังเคราะห์และสร้างลวดลายโดยเส้นใยสังเคราะห์',
      puThai,place,'第 4 章，第 65 页，图 21',{...paper,url:chapter+'#page=6'},
      '作者在第 63 页说明，普泰人用存样布（ผ้าแส่ว）保存世代传下的挑织纹样，也收存后人依照母纹组合出的新样。图 21 记录合成纤维织成的存样布。图上方的第 2.4 节说明，织者按花样挑起经线，再加织纹纬。',[
        {author,title,language:'th',accessed,url:chapter+'#page=4',figure:'第 63 页，图 19 下方访谈',
          quote:'เครื่องมือหนึ่งในการจัดเก็บรวบรวมลายขิดโบราณ'},
        {author,title,language:'th',accessed,url:thesis+'thesis_detail?r=58425117110',section:'บทคัดย่อ'}
      ],{material:'合成纤维',technique:'เก็บขิด（Weft Brocade）'},{
        media:[photo('snru-21',826,502,chapter+'#page=6','第 65 页，图 21')]
      })
  ];
}

function bayalemo(){
  const image='https://www.sfomuseum.org/sites/default/files/01_empowering_threads_sfom.jpg';
  const site='SFO Museum',title='Empowering Threads: Textiles of Jolom Mayaetik';
  const pdf='https://www.sfomuseum.org/sites/default/files/2025-11/Empowering-Threads-Ed-Prog.pdf';
  return figure('SFO-L2017-0302-010','Muestrario Extragrande','玛雅人（Tzotzil Maya）',
    '墨西哥 · 恰帕斯州 · San Andrés Larráinzar · Bayalemó','展览图 1，L2017.0302.010',{
      site,title,...region('world-484','墨西哥'),
      url:'https://www.sfomuseum.org/exhibitions/empowering-threads-textiles-jolom-mayaetik/gallery'
    },'SFO 博物馆记载，Magdalena López López 将这件长幅织绣做成一部更新的纹样图录，收有超过 134 道纹带，兼收传统符号和新设计。馆方还记载她平时会留存小幅织样，供查找符号和花样。展图由 K’inal Antsetik A.C. 提供。',[
      {author:site,title,language:'en',accessed,section:'Muestrario Weaving',figure:'第 3 页',url:pdf+'#page=4',
        quote:'woven and embroidered as an updated, visual catalog by Magdalena López López from 2014–16'},
      {author:site,title,language:'en',accessed,section:'San Andrés Larráinzar',figure:'第 5 页',url:pdf+'#page=6'},
      {author:site,title:'Muestrario Extragrande',language:'es',accessed,figure:'展览原图',
        url:image}
    ],{maker:'Magdalena López López',material:'棉',technique:'织造、织花、刺绣',imageCredit:'Courtesy of K’inal Antsetik A.C. · SFO Museum'},
    {date_text:'2014 至 2016 年',media:[photo('sfo-l2017-0302-010',1100,810,image,'展览图 1')]});
}

function lancaster(){
  const site='The Metropolitan Museum of Art',url='https://www.metmuseum.org/art/collection/search/14055';
  const title='Amish sampler with lettering and motifs';
  const view=(file,w,h,label)=>photo('met/'+file,w,h,'https://images.metmuseum.org/CRDImages/ad/original/'+file+'.jpg',label);
  return entry('MET-14055',title,{
    patternModel:true,accession:'34.100.216',objectId:'14055',people:'宾夕法尼亚德裔（阿米什社群）',
    maker:'Barbara Beiler',type:'刺绣纹样本',dimensions:'50.8 × 38.1 cm',material:'亚麻布、丝线和亚麻线',
    imageCredit:site,credit:'Gift of Mrs. Robert W. de Forest, 1933'
  },{site_id:'met-museum',site,url,license:'Public Domain',...region('world-840','美国')},
  '大都会艺术博物馆将这件绣本归入宾夕法尼亚德裔的刺绣传统。阿米什绣者 Barbara Beiler 在上面绣了 73 个纹样。馆方记载，绣者把图案和字母记录在布上，日后给家用织物绣姓名首字母或装饰纹样时就能照着取用。',{
    date_text:'19 世纪初',place:'美国 · 宾夕法尼亚州 · 兰开斯特县',culture:{text:'美国（American）'},
    citations:[
      {author:site,title,url,language:'en',accessed,section:'34.100.216',
        quote:'record and practice designs and alphabets that were later referred to when initialing and decorating household textiles.'},
      {author:site,title:'开放馆藏数据 · 34.100.216',accessed,url:'https://collectionapi.metmuseum.org/public/collection/v1/objects/14055'}
    ],
    media:[
      {...view('DP255522',2671,3668,'图 1'),thumbnail:'/assets/research/samplers/met/DP255522-thumb.jpg'},
      view('DP363093',1580,2200,'图 2'),view('DP363094',1591,2200,'图 3')
    ]
  });
}

export function patternModels(){
  return [lancaster(),...kalasin(),...savannakhet(),bayalemo()];
}

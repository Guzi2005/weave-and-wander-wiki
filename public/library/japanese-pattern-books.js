// Date and volume are transcribed from each colophon, not inferred from volume order.
// Locators use scan numbers (コマ) or PDF positions, independently of the printed folios.
const waves=[
  ['上','hamonshuyv1mori',28,7,'同一卷波可以铺满画面，也可以收进圆形轮廓。第 7 至 8 幅扫描里，顺着波线的曲率和收尾比较圆纹，可以看出环绕、对转与留白的变化。'],
  ['中','hamonshuy00mori',27,27,'卷中有沿横带延展的流水，也有截取局部围成的团纹。第 27 幅扫描中，成排弧线、密集涡纹和带浪尖的曲线分别装入相叠的方框，适合比较同一水纹题材的三种组织方式。'],
  ['下','hamonshuyv3mori',28,22,'下卷并列细密的连续线、零散浪花和大幅回旋的水势。第 22 幅扫描把成束水线弯成一圈，保留波心的空白。末尾有题跋。']
];
const colourVolumes=[
  [1191854,'1933-12-11',30,4,'二色配合第 1–60 号。第 4 幅扫描里，每组两块颜色左右并列，旁列日文色名、读音与英文名称。一幅扫描可含多个色组，引用时需记下编号。'],
  [1191860,'1934-01-20',26,2,'二色配合续编，从第 61 号排至第 120 号。相邻扫描有时保存了隔纸翻动前后的同一组颜色，透过隔纸看到的淡色不能另计为一种配色。'],
  [1191862,'1933-11-01',30,2,'三色配合从第 1 号重新编号，至第 60 号。三块色样并排，名称与色块逐一对应。本帖的发行日早于第一帖。'],
  [1191866,'1934-03-20',31,8,'三色配合第 61–120 号。第 8、9 幅扫描还可见以大面积深蓝或黄色衬托小块异色的构成。两幅记录了隔纸翻动的不同状态。'],
  [1191868,'1934-02-20',29,2,'四色配合第 1–56 号。色样改排为上、下、左、右四块，标名分置四周。记录配色时可保留色块之间的接触关系。'],
  [1191874,'1934-04-20',15,15,'四色配合续至第 108 号，从第 57 号起。末幅配色与版权页同框，可同时核对色组号、卷次和刊行日期。'],
  [1911912,'1934-02-25',22,21,'书中从光与色觉谈到色材、织物底料和色块面积。第 28–29 页以半襟、和服、羽织与带为例，建议用纸片改变色样露出的面积，比较同组颜色在衣装上的效果。书中关于民族与色感的论断反映当时的观念。']
];
const make=(id,title,original,author,place,publisher,date,series,volume,kind,description,cover,catalogUrl,source,notes,links)=>({
  id:'WW-BIB-'+id,title,bookTitles:{chinese:title,foreign:original,language:'ja'},collection_id:'costume_books',
  category:'其他',record_type:'object',status:'已整理',revision:1,aiSections:['intro','catalog'],
  tagIds:kind,source:{title:original,author,year:date.slice(0,4),place,language:'ja',documentType:'M/OL',...source},
  media:[{path:'/library/book-covers/'+cover+'.webp',label:'封面',role:'source'}],catalogUrl,readingLinks:links,
  notes:[...notes,'出版社：'+publisher,'出版日期：'+date,'丛书：'+series,'册次：'+volume,'语言：日语','简介：'+description].join('\n')
});
export const japanesePatternBooks=[
  ...waves.map(([volume,slug,imprint,example,description],i)=>{
    const pdf='https://archive.org/download/'+slug+'/'+slug+'.pdf';
    return make('HAMONSHU-'+(i+1),'波纹集 · '+volume+'卷','波紋集 '+volume,'森雄山','京都','山田芸艸堂','1903-06-08',
      '波纹集',volume+'卷',['book-format-illustrated'],description,'hamonshu-'+(i+1),
      'https://library.si.edu/digital-library/book/'+slug,{url:pdf},['著者：森雄山','版次：再版'],
      [['图例 · PDF 第 '+example+' 页',pdf+'#page='+example],['版权页',pdf+'#page='+imprint]]);
  }),
  ...colourVolumes.map(([pid,date,imprint,example,description],i)=>{
    const usage=i===6,volume=usage?'附册':'第 '+(i+1)+' 帖';
    const series='配色总鉴',readerPath='https://dl.ndl.go.jp/pid/'+pid;
    const original=usage?'配色總鑑概説と其活用':'配色總鑑 第'+(i+1);
    const title=usage?'配色总鉴概说及其应用':series+' · '+volume;
    const notes=['编者：和田三造'];
    if(usage)notes.push('页数：29');
    else notes.push('装帧：和装');
    const book=make('WADA-SOKAN-'+(usage?'GUIDE':i+1),title,original,'和田三造','东京','博美社',date,series,volume,
      usage?['book-subject-color']:['book-format-illustrated','book-subject-color'],description,'wada-sokan-'+(i+1),
      'https://ndlsearch.ndl.go.jp/books/R100000039-I'+pid,{url:readerPath,readerPath},notes,
      [[usage?'色彩的面积 · 第 28–29 页':'第 '+example+' 幅扫描',readerPath+'/1/'+example],['版权页',readerPath+'/1/'+imprint],['全套书目','https://ci.nii.ac.jp/ncid/BN13405598']]);
    book.names=[{lang:'ja',text:original.replace('總','総')}];
    return book;
  })
];
const pdf='https://site.kizhi.karelia.ru/media/info/files/attached/1807/m.guseva-traditsionnyij_kostyum_zaonezhya.pdf';
const title='Традиционный костюм Заонежья';
const subtitle='Конструктивные и технологические особенности изготовления традиционной крестьянской одежды и головных уборов, крой и технологическая сборка изделий';
export const kizhiBook={
  id:'WW-BIB-TKZ-2018',title,category:'其他',collection_id:'costume_books',record_type:'object',status:'已整理',revision:1,
  place:'俄罗斯 · 卡累利阿',tagIds:['book-format-illustrated'],
  bookTitles:{foreign:title,subtitle,chinese:'扎奥涅日耶传统服饰：农民衣装与头饰的裁剪和缝制',language:'ru'},
  source:{title:title+'. '+subtitle,author:'Марина Михайловна Гусева',year:'2018',language:'ru',url:pdf,documentType:'M/OL',
    site_id:'kizhi-museum',website_id:'kizhi-library',regionHref:'#/region/world-643',regionLabel:'俄罗斯',accessed:'2026-12-27'},
  notes:[
    '出版年：2018','责任机构：基日国家历史建筑与民族志博物馆保护区、卡累利阿地区社会组织「俄罗斯传统的传承」',
    '页数：印刷页码至 41，PDF 共 42 页','语言：俄语',
    '简介：玛丽娜·古谢娃以奥涅加湖彼岸地区的农民节庆服饰为例，依次讲解量体、排料与缝制。女装部分并列斜楔式和直幅抽褶式萨拉凡，另绘女衫、围裙与头饰。书中照片来自基日博物馆，图样由作者绘制。'
  ].join('\n'),
  catalogUrl:'https://site.kizhi.karelia.ru/library/traditsionnyij-kostyum-zaonezhya-konstruktivnyie-i-tehnologicheskie-osobennosti-izgot/',
  readingLinks:[['全书 PDF',pdf],['斜楔式萨拉凡 · 图 28–33',pdf+'#page=19'],['直幅式萨拉凡 · 图 36–38',pdf+'#page=23'],['鲁巴哈女衫 · 图 39–42',pdf+'#page=26'],['量体与缝型 · 附录',pdf+'#page=34']],
  aiSections:['intro','catalog','contents'],media:[{path:'/library/book-covers/kizhi-2018.webp',role:'source',label:'封面'}],coverSource:pdf+'#page=1'
};

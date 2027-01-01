import {knkBooks} from './knk.js';
import {magazinePlates} from './paper-issues.js';
import {canonicalBookId} from './book-identifiers.js';

// 2026-12-27 核对。按书号和卷期关联，不用书名猜版本。跳页号均从 PDF 第 1 页起算。
// 这里只收可直接读的扫描本。出版社试读、书目、单幅图版仍用原有的 readingLinks。
const readings=new Map();
readings.set('WW-BIB-EIV-035',[['克拉科夫教育大学数字图书馆 · 1930 年本（PDF）','https://pbc.uken.krakow.pl/Content/7183/ludowe_stroje_krakowskie_i_ich_k_muzeum_etnograficzne_w_k_001908.pdf']]);
readings.set('WW-BIB-EIV-7952',[['库亚维与波美拉尼亚数字图书馆 · 1932 年本（PDF）','https://kpbc.umk.pl/Content/286252/Magazyn_547_06.pdf']]);
readings.set('WW-BIB-EIV-5086',[['库亚维与波美拉尼亚数字图书馆 · 1936 年本（PDF）','https://kpbc.umk.pl/Content/286251/Magazyn_547_05.pdf']]);
readings.set('WW-BIB-RNK-PARMON-1994',[['DjVu 在线阅读 · 缺尾，止于第 255 页','https://djvu.online/file/AQUwMoqR0CQKd']]);
readings.set('WW-BIB-RNK-GIM',[['DjVu 在线阅读 · 博物馆图册','https://djvu.online/file/SItTE6tm0MLrr']]);
readings.set('WW-BIB-RK-MUD-2020',[['DjVu 在线阅读 · 2020 年版','https://djvu.online/file/oEWQo3yioJsZ4']]);
readings.set('WW-BIB-TRNK-1997',[['1997 年第 3 期 · DjVu 在线阅读','https://djvu.online/file/1YcuqcU5HYiyP']]);
readings.set('WW-BIB-RIKS-2014',[['另版 · 1945 年版翻页阅读（乌克兰国家图书馆）','https://elib.nlu.org.ua/view.html?&id=259']]);
for(const {id,key,item,url,ip,home,page,pages,pdfPage,file} of magazinePlates){
  const label=ip==='dolly'?'原刊扫描（缺原刊第 17–18 页）':home?'原刊黑白扫描':'原刊彩色扫描';
  if(pages)archive(key,item,label+'（PDF）',[['纸偶图版 · 原刊第 '+page+' 页 · PDF 第 '+pdfPage+' 页',pdfPage]],file);
  else readings.set(id,[[label,url+'/page/n0/mode/1up']]);
}
function archive(id,item,label,targets,file=item+'.pdf'){
  const pdf='https://archive.org/download/'+item+'/'+encodeURIComponent(file).replaceAll("'","%27");
  readings.set('WW-BIB-'+id,[
    [label,pdf],
    ...targets.map(([caption,page])=>[caption,pdf+'#page='+page]),
    ['翻页阅读 · Internet Archive','https://archive.org/details/'+item+'/page/n0/mode/1up']
  ]);
}

archive('ZSDFL-ZG','chineseornament00jone','1867 年英文原版（PDF）· Examples of Chinese Ornament · London · S. & T. Gilbert',[
  ['第一幅彩版 · PDF 第 29 页',29]
]);
archive('ENGC','englishcostumepa00calt','1907 年英文合订本（PDF）',[
  ['序言 · PDF 第 13 页',13]
]);
// 文件单独打开会返回 404，使用馆方内嵌的 PDF 阅读器。
readings.set('WW-BIB-XSL',[
  ['1926 年本 · 臺灣華文電子書庫（PDF 阅读器）','https://taiwanebook.ncl.edu.tw/zh-tw/book/NTUL-9910003688/reader']
]);

archive('LHJ-19101215','ladies-home-journal-v-027-n-17-1910-12-15','原刊扫描（PDF）',[
  ['莱蒂的环球派对 · 原刊第 22 页',24]
],"Ladies' Home Journal v027 n17 [1910-12-15].pdf");
archive('LHJ-19110315','sim_ladies-home-journal_1911-03-15_28_6','原刊黑白扫描（PDF）',[
  ['会动的娃娃 · 原刊第 4 页',6]
]);
readings.get('WW-BIB-LHJ-19110315').push([
  '黛西彩色图版 · 彩页选录（PDF）',
  'https://archive.org/download/the-ladies-home-journal-1911-03-15-vol-28-iss-6-select-color-pages/CamScanner%2001-27-2026%2015.31.pdf#page=1'
]);
archive('PR-191303','pictorial-review-v-14-n-06-1913-03','原刊扫描（PDF）',[
  ['多莉换装画 · 原刊第 34 页',36],['配诗与插画 · 原刊第 35 页',37]
],'Pictorial Review v14 n06 [1913-03].pdf');
archive('PR-192807','pictorial-review-v-29-n-10-1928-07','原刊扫描（PDF，缺原刊第 45–46 页）',[
  ['《多莉飞往中国》目录记录 · 原刊第 94 页',96]
],'Pictorial Review v29 n10 [1928-07].pdf');

// Commons 原文件。保留国立国会图书馆的翻页入口及各册原有的图版、版权页定位。
for(const [id,path] of [
  ['EDO-DRESS-1','4/48/NDL1014339_江戸時代衣服文様集_1輯'],
  ['EDO-DRESS-2','e/e1/NDL1014341_江戸時代衣服文様集_2輯'],
  ['EDO-DRESS-3','a/aa/NDL1014345_江戸時代衣服文様集_3輯'],
  ['EDO-DRESS-4','9/97/NDL1014347_江戸時代衣服文様集_4輯'],
  ['WADA-SOKAN-1','4/4c/NDL1191854_配色総鑑_第1'],
  ['WADA-SOKAN-2','7/74/NDL1191860_配色総鑑_第2'],
  ['WADA-SOKAN-3','8/8c/NDL1191862_配色総鑑_第3'],
  ['WADA-SOKAN-4','b/b6/NDL1191866_配色総鑑_第4'],
  ['WADA-SOKAN-5','6/68/NDL1191868_配色総鑑_第5'],
  ['WADA-SOKAN-6','1/19/NDL1191874_配色総鑑_第6'],
  ['WADA-SOKAN-GUIDE','3/31/NDL1911912_配色總鑑概説と其活用']
]){
  readings.set('WW-BIB-'+id,[['本册扫描 · 维基共享资源（PDF）','https://upload.wikimedia.org/wikipedia/commons/'+path+'.pdf']]);
}

for(const {id,coverSource} of knkBooks){
  if(coverSource.endsWith('.pdf')) readings.set(id,[['图书馆扫描本 · PDF（未见开放许可）',coverSource]]);
}

export function bookReadings(id){
  return readings.get(canonicalBookId(id));
}

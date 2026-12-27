const kizhi='https://site.kizhi.karelia.ru/';
const vrm='https://rusmuseumvrm.ru/data/collections/folk_art/';
const sources={
  types:['基日博物馆 · Основные типы сарафанов',kizhi+'media/library/files/1604/kv-4-web.pdf#page=109','图 16、17'],
  names:['基日博物馆 · Коллекция сарафанов в фондах музея-заповедника «Кижи»',kizhi+'library/vestnik-16/1771.html'],
  cut:['М. Гусева · Традиционный костюм Заонежья',kizhi+'media/info/files/attached/1807/m.guseva-traditsionnyij_kostyum_zaonezhya.pdf#page=19','图 28–33、36–37'],
  sewing:['基日博物馆 · 斜楔式排料和缝制',kizhi+'library/traditsionnyij-kostyum-zaonezhya-konstruktivnyie-i-tehnologicheskie-osobennosti-izgot/1898.html'],
  rem:['俄罗斯民族志博物馆 · Сарафан','https://collection.ethnomuseum.ru/entity/OBJECT/415582','РЭМ 1734-2'],
  red:['俄罗斯博物馆 · Сарафан',vrm+'gr.b-1611/index.php?lang=ru','Гр.Б-1611'],
  closed:['俄罗斯博物馆 · Сарафан',vrm+'gr._b-3298/index.php','Гр.Б-3298'],
  clo:['Кристина Бабинцева · 卡尔戈波尔馆藏礼服的 CLO 3D 复原','https://skillbox.com/media/skillbox-blog/dorogi-russkogo-prosveshcheniya-kak-studenty-skillbox-vossozdali-odezhdu-xviii-veka/'],
  photo:['Прокудин-Горский · Крестьянские девушки','https://commons.wikimedia.org/wiki/File:Russian_peasant_girls_in_front_of_a_traditional_wooden_house_in_Kirillov.jpg','1909 · ppmsc.03954'],
  doll:['Кукла в уральском наряде','https://ar.culture.ru/ru/subject/kukla-v-uralskom-naryade'],
  doll2:['Кукла-крестьянка самодельная','https://ar.culture.ru/ru/subject/kukla-krestyanka-samodelnaya']
};
function cite(id){
  const [title,url,locator='']=sources[id];
  return `<sup data-section-cite="${JSON.stringify({id:'sarafan-'+id,title,url,locator}).replaceAll('"','&quot;')}" data-fragment=""></sup>`;
}
const section=(key,title,body)=>`<section data-ai-section="dress-sarafan:${key}"><h2>${title}</h2>${body}</section>`;
export function sarafanArticle(stamps){
  return section('form','裙身怎样展开',`<div class="sarafan-intro">
    <a href="#/asset/node-sarafan"><img src="/assets/node-styles/sarafan.webp" alt="红地金缘萨拉凡与鲁巴哈">试穿与裁片图 ↗</a>
    <div><p>萨拉凡（сарафан）是俄罗斯传统女装中罩在衬衫（рубаха）外的无袖长衣。看一件裙子的做法，可以先沿肩头找到后背，再沿侧缝往下找三角形的插片。</p>
    <p>搭配试穿　<a href="#/asset/node-rubakha">鲁巴哈</a>　<a href="#/asset/node-povoynik">波沃伊尼克</a></p>
    <p>基日博物馆的图谱列出四类。套头式（глухой）前身闭合，斜楔式（косоклинный）靠楔片扩摆，直幅式（прямой，也称 круглый、московский）把长方形布幅的上缘抽拢，接身式（с лифом）有单独的上身裁片。开合方式和扩摆方式可以并存。${cite('types')}</p>
    <p>前身有扣子也未必能打开。俄罗斯博物馆的一件闭合式萨拉凡就有一长排装饰扣，肩部也没有另接的细肩带。${cite('closed')}</p></div></div>`)+
    section('region','地名、布名和穿着场合',`<p>在卡累利阿，косоклинник、костыч 等名称提示裁法，ситцевик 和卡累利阿语 siitci 则指向印花棉布。到 20 世纪初，奥涅加湖彼岸地区（Заонежье）的日常裙多用印花棉布。节日穿着还可见锦缎。检索旧藏时，布名与版型名都值得查。${cite('names')}</p>
    <p>南部俄罗斯人聚落还有宽带黑呢裙。历史上的叶卡捷琳诺斯拉夫省捷尔诺夫卡村留下一件 19 世纪后半叶的实物，胸前丝绸贴饰上绣有金属线和亮片。馆方同时讨论了人口迁徙和当地筒裙 понёва 的替代过程。该件不含肩带长 118 厘米，含肩带长 134 厘米，著录的下摆宽 198 厘米未注明量法，不能直接用作围长。${cite('rem')}</p>
    <p><a href="#/region/world-643">俄罗斯</a>　<a href="#/research/item/rem-collections">俄罗斯民族志博物馆数字馆藏</a>　<a href="#/research/item/rem-spb">圣彼得堡馆舍</a></p>
    <p><a href="#/research/item/virtual-russian-museum">虚拟俄罗斯博物馆</a>　<a href="#/research/item/kizhi-library">基日博物馆电子图书馆</a></p>`)+
    section('pattern','实物与图纸',`<p>本站斜楔版从蓝裙示意图读出前片各宽 35.5 厘米、后片宽 36 厘米，三片都长 100 厘米。每侧前后各插一楔，直幅上口合计 107 厘米。图中没有完整楔片尺寸，模型将前后底弧暂设为 23 和 43 厘米，净下摆共 239 厘米。</p>
    <p><a href="#/asset/WW-BIB-TKZ-2018">《扎奥涅日耶传统服饰》</a>收录了普隆加村（Пулонга）的 сарафан-косты。古谢娃图 28、29 给出裁片和排料，图 30、31 画出贴边、衬里和肩带接法，图 33 详画缠绳与扣袢，图 36、37 可与直幅抽褶式对读。${cite('cut')}</p>
    <p>书中的排料示例用 70 厘米幅宽，后片对折排，肩带约 50 厘米，穿着时再定。缝合处另加 1.5 厘米，上下包边另作处理。仅两片供图前幅并排就有 71 厘米，因此不能照搬这份排料。${cite('sewing')}</p>
    <p>俄罗斯博物馆的红裙 Гр.Б-1611 则在背部接缝处每侧插六片楔，裙摆接近整圆，系带位置高至胸下。金色丝带沿袖窿、开襟和下摆分布。同页的鲁巴哈（рубаха，В-740）为白色布衫。<a href="#/asset/node-sarafan">红地金缘套装</a>依照正背面照片重建扣列、窄背和袖窿，略去织带花纹。${cite('red')}</p>`)+
    section('color','从影像读配色与纹样',`<figure class="sarafan-photo"><a href="#/asset/WW-LOC-03954"><img src="/assets/research/sarafan/kirillov.webp" loading="lazy" alt="木屋前的三位姑娘，左侧系白围裙，中间穿紫地花裙，右侧穿纵条裙"></a>
    <figcaption>基里洛夫附近，1909 年 · С. М. Прокудин-Горский ${cite('photo')}</figcaption></figure>
    <p>中间的紫裙可看出小花成簇重复，右侧的红衫配深底纵条裙，绿色横边收住条纹。复原时先分出地色和纹样，再量条纹宽度与间距。避开亮褶、阴影和腰带，分别取局部像素各通道的中位数。</p>
    <div class="sarafan-colors">${[['紫地','#793073'],['暖色条','#d99467'],['下缘','#718446'],['红衫','#e8364d']].map(([title,c])=>`<span><i style="background:${c}"></i>${title} ${c}</span>`).join('')}</div>
    <p>「基里洛夫」组合取中间的裙地和右侧的条纹、缘边及衬衫。纵条用等距宽窄条概括。照片经过数字合成，屏幕色值只能作配色参考。蓝地红襟另取自供图的蓝裙示意。</p>`)+
    section('digital','已有的数字复原',`<p>克里斯蒂娜·巴宾采娃用 CLO 3D 复原了卡尔戈波尔历史艺术博物馆一件 18 世纪末至 19 世纪初的节庆萨拉凡。她从照片辨认裁片，留意左右不完全对称的拼接和各片花纹方向。项目页可对照原衣照片与渲染，未见公开的工程文件。${cite('clo')}</p>
    <p><a href="#/asset/node-sarafan">本站可调斜楔版</a>　<a href="#/asset/WW-BIB-HORC">书架 · 俄罗斯服装史图录</a></p>`)+
    section('dolls','人偶与服装层次',`<p>波琳娜·科盖的《<a href="${sources.doll[1]}" target="_blank" rel="noreferrer">乌拉尔服装人偶</a>》用灰色亚麻衬衫衬深蓝裙，适合观察领口与肩带的层次。${cite('doll')}另一件《<a href="${sources.doll2[1]}" target="_blank" rel="noreferrer">手制农妇人偶</a>》配黑色缎裙和白围裙，能看清围裙怎样遮住前身。人偶的缩尺比例不作成人量体依据。${cite('doll2')}</p>`)+
    section('stamps','相关邮票',stamps);
}

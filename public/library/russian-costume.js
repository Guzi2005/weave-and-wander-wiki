const collection='https://rusmuseumvrm.ru/data/collections/folk_art/';
const ensemble=collection+'gr.b-1611/index.php?lang=ru';
export const masha='https://www.mashabear.com/en-my/characters/masha';
export const shirtBook='https://site.kizhi.karelia.ru/library/traditsionnyij-kostyum-zaonezhya-konstruktivnyie-i-tehnologicheskie-osobennosti-izgot/1904.html';
export const comparison='https://collection.ethnomuseum.ru/entity/OBJECT/267998';
const period='18 世纪末至 19 世纪初';
export const costume={
  sarafan:{label:'萨拉凡',ru:'Сарафан',group:'garment-patterns',period,number:'Гр.Б-1611',size:'110 × 270 cm',source:ensemble,
    tags:['俄罗斯','俄罗斯族','女装','斜楔式','丝带镶边'],materials:'织物、丝带',
    note:'萨拉凡穿在长衫外面。这件红裙的前襟用一列纽扣收合，后背从两肩向脊背收窄。抬起两侧裙边，才能看清插在直幅之间的楔片给下摆添了多少宽度。'},
  rubakha:{label:'鲁巴哈',ru:'Рубаха',group:'tops',period,number:'В-740',size:'87 × 110 cm',source:ensemble,
    tags:['俄罗斯','俄罗斯族','女装','长衫','双面绣','腋片'],materials:'平纹布、双面绣',
    note:'鲁巴哈是贴身穿的长衫。罩上萨拉凡以后，仍能看到领缘和两袖。俄罗斯博物馆将白衫与红裙列在同一页，分别登记尺寸和藏品号。'},
  povoynik:{label:'波沃伊尼克',ru:'Повойник',group:'hats',period:'18 世纪',number:'В-2990',size:'7 × 19 cm',source:collection+'v-2990/index.php',
    tags:['俄罗斯','俄罗斯族','女帽','金线刺绣','色玻璃','天鹅绒'],materials:'丝绒、丝、饰带、金线、色玻璃、亮片',
    note:'波沃伊尼克包住收拢的头发，在后颈系紧。帽顶称为 донце，贴近前额的部分称为 очелье。这件红绒帽的金线花枝沿帽顶展开，花心以色玻璃点缀。'}
};
export const category=id=>'#/assets?type=images&topic=stamps&dress='+id;
export const link=(url,title)=>`<a href="${url}" target="_blank" rel="noopener">${title} ↗</a>`;
export function documentation(id,kind='node'){
  const item=costume[id];
  const section=(key,title,body)=>`<section class="ap-detail-section" data-ai-section="${kind}-${id}:${key}"><h2>${title}</h2>${body}</section>`;
  const context=section('construction',id==='rubakha'?'内衫与外裙':id==='povoynik'?'帽顶与额带':'窄背与斜楔',
    `<p>${item.note}</p><p>${link(item.source,'俄罗斯博物馆 · '+item.number)}　${item.period}　${item.size}　${item.materials}</p>`);
  if(id==='rubakha')return context+section('regional','奥涅加湖彼岸的裁法',
    `<p>基日博物馆的${link(shirtBook,'女衫图录')}收有一件 19 世纪末的地方样本。前上身比后上身短，宽袖收进袖口，腋下另接小片。拼在上身下方的长幅称为 станушка。上身与下身可以分别用料，露在外面的袖子和裙边也各有装饰。</p><p>试穿借用<a href="#/asset/WW-BIB-TKZ-2018">图 40</a>的分片方法。裁片尺寸为推绘值，白衫的双面绣从略。</p>`);
  if(id==='povoynik')return context+section('needlework','从花枝到葡萄纹',
    `<p>${link(comparison,'俄罗斯民族志博物馆 · РЭМ 5500-86')}收藏的另一顶帽子来自欧洲俄罗斯，制于 19 世纪后半叶。额带上，狭叶围着一串串葡萄，绣工用衬垫托起金线，再钉上金属亮片。馆方将葡萄纹与生命和丰饶的寓意相联系。</p><p><a href="#/asset/WW-GRM-V-2990">В-2990 的馆藏图像</a>中，三朵大花在上方排成弧线，下方的大花通向一片网格状绣面。复原时依照片安排金线与玻璃花心，未见部分的系带长度和帽底结构为推定值。尚无资料证明这顶帽子与展示的萨拉凡原属一套。</p>`);
  return context+section('ensemble','博物馆里的搭配',
    `<p>三幅直布在肩胛处相接，左右各插六楔，金缘沿袖窿、门襟和裙摆延伸。背照中穿衣人用手提起裙边，试穿则表现双手自然放下时的垂褶。楔量、肩宽和扣数按照片推算，织带细纹从略。</p>
    <p>内搭<a href="#/asset/node-rubakha">鲁巴哈 В-740</a>。另选<a href="#/asset/node-povoynik">波沃伊尼克 В-2990</a>配戴，头饰有独立著录。</p>`)+
    section('cut','蓝地红襟与基里洛夫',
    `<p>蓝裙参考图标出两片前幅各 35.5 × 100 厘米，后幅 36 × 100 厘米。馆藏编号尚未核实。肩带与两对楔片为推定值。基里洛夫一款从<a href="#/asset/WW-LOC-03954">历史照片</a>提取条纹和配色。图纸均不含缝份。</p>`)+
    section('animation','动画中的萨拉凡',
    `<p>《玛莎和熊》里，${link(masha,'玛莎（Маша）')}穿着粉红色无袖长裙，配同色头巾和白色长袖衫。外裙与衬衫的层次清晰可见。动画造型仅供配色与穿搭对照。</p>`);
}

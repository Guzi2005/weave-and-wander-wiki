const assets='/assets/research/polskie-stroje/';
const toy='https://www.toybytoy.com/';
const cite=(author,title,url,section)=>({author,title,url,section,accessed:'2027-01-01'});
const toyHome=cite('ToyByToy','Новости игрушек',toy,'Игры и игрушки, куклы, партворки, детские книги · 首段');
const guide=cite('ToyByToy','Польские куклы в народных костюмах',toy+'doll/Polish_dolls_in_national_costumes','系列介绍、分期目录与订阅赠品图注');

export const toyByToy={
  id:'toybytoy',kind:'websites',title:'ToyByToy',url:toy,curated:true,studioCategory:'玩具与收藏',
  logo:assets+'toybytoy.svg',cover:assets+'1.webp',coverFit:'contain',
  siteImages:[{src:assets+'toybytoy.svg',alt:'ToyByToy'},{src:assets+'1.webp',alt:'波兰民族服饰第 1 期'},{src:assets+'21.webp',alt:'波兰民族服饰第 21 期'}],
  summaryOrigin:'original',summaryLanguage:'ru',summaryReference:toyHome,
  summaryQuote:'Новости мира игрушек, игр, кукол, детских книг и журналов, партворков, коллекционирования. Новостной обзорный проект об игрушках.',
  summary:'这里报道玩具、游戏、人偶、童书、杂志、分期出版物和收藏领域的新闻。本站是一个介绍和评述玩具的新闻项目。',
  sections:[{key:'polskie-stroje',title:'波兰民族服饰人偶',origin:'original-edited',sourceUrl:guide.url,reference:guide,
    text:'ToyByToy 的波兰系列指南按期汇集了人偶图版、服饰说明和部分刊物的俄译资料。正刊共 50 期，随刊瓷偶高约 19 厘米。另有一款高约 30 厘米的新娘人偶，专供订户。'}],
  sources:[toyHome,guide,cite('ToyByToy','首页标志',toy+'file/0029/1111.svg'),
    cite('ToyByToy','Куклы в народных костюмах',toy+'doll/dolls_in_national_costumes')]
};

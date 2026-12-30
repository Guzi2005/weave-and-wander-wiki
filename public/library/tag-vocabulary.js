import {bandTerms} from './shell-forehead-catalog.js';
import {ipTags} from './ip-tags.js';
export const OBJECT_TYPES={'服装':['上衣','裙装','鞋履'],'饰品':['头饰','珠饰','腰饰'],'布艺':['鞋垫','面料','流苏'],'工具':['制作工具','测量工具','生活工具'],'玩具':['玩偶','游戏用具'],'其他':[],'纹样':[]};
export const LIBRARY_TAGS=[
  ...bandTerms,
  {id:'object-type-fur-hat',dimension:'object-type',label:'毛皮帽',parentId:'object-type-2-1'},
  {id:'object-type-cusma',dimension:'object-type',label:'cușmă',parentId:'object-type-fur-hat'},
  {id:'object-type-postcard',dimension:'object-type',label:'明信片',parentId:'object-kind-6'},
  {id:'object-type-photo-postcard',dimension:'object-type',label:'摄影明信片',parentId:'object-type-postcard'},
  {id:'feature-royalty',dimension:'feature',label:'王室'},
  {id:'feature-royal-romania',dimension:'feature',label:'罗马尼亚王室',parentId:'feature-royalty'},
  {id:'culture-mosuo',dimension:'culture',label:'摩梭人'},
  ...Object.keys(OBJECT_TYPES).map((label,index)=>({id:`object-kind-${index+1}`,dimension:'object-kind',label})),
  ...Object.entries(OBJECT_TYPES).flatMap(([parent,labels],i)=>labels.map((label,j)=>({id:`object-type-${i+1}-${j+1}`,dimension:'object-type',label,parentId:`object-kind-${i+1}`}))),
  {id:'tree-book-format',dimension:'group',label:'图书形式'},
  ...ipTags,
  {id:'tree-book-subject',dimension:'group',label:'图书主题词'},
  {id:'book-subject-color',dimension:'book-subject',label:'色彩',parentId:'tree-book-subject'},
  {id:'book-subject-ethnic-color',dimension:'book-subject',label:'民族色',parentId:'book-subject-color'},
  {id:'book-subject-dolls',dimension:'book-subject',label:'人偶',parentId:'tree-book-subject'},
  ...[['book-format-illustrated','图鉴画册'],['book-format-craft','工艺教程'],['book-format-textbook','教科书'],['book-format-paper','论文']].map(([id,label])=>({id,dimension:'book-format',label,parentId:'tree-book-format'})),
  ...['珠串','花纹','褶裥'].map((label,i)=>({id:`feature-${i+1}`,dimension:'feature',label})),
  {id:'object-type-woven-band',dimension:'object-type',label:'织带',parentId:'object-kind-3'},
  ...[['braided-band','编带','object-type-woven-band'],['strip-rug','拼带毯'],['bedspread-cloth','床罩布'],['bedspread','床罩'],['skirt-cloth','裙料']]
    .map(([id,label,parentId])=>({id:'object-type-'+id,dimension:'object-type',label,parentId:parentId||'object-kind-3'})),
  {id:'object-type-pickup-band',dimension:'object-type',label:'挑织带',parentId:'object-type-woven-band'},
  {id:'object-type-apron',dimension:'object-type',label:'围裙',parentId:'object-type-1-2'},
  {id:'object-type-shirt',dimension:'object-type',label:'衬衫',parentId:'object-type-1-1'},
  {id:'object-type-towel',dimension:'object-type',label:'装饰巾',parentId:'object-kind-3'},
  {id:'object-type-papercut',dimension:'object-type',label:'剪纸',parentId:'object-kind-6'},
  {id:'object-type-paper-curtain',dimension:'object-type',label:'剪纸窗帘',parentId:'object-type-papercut'},
  {id:'object-type-vest',dimension:'object-type',label:'马甲',parentId:'object-type-1-1'},
  {id:'object-type-petticoat',dimension:'object-type',label:'衬裙',parentId:'object-type-1-2'},
  ...[
    ['hand-embroidery','手工刺绣'],['adinuke','kiauroji adinukė','openwork'],['linen-cloth','亚麻织物'],
    ['velvet','天鹅绒'],['womenswear','女装'],['menswear','男装'],['festive','节庆服饰'],['cotton-cloth','棉布'],
    ['spinning','纺纱'],['dyeing','染色'],['braiding','编结'],['fringe','流苏'],
    ['cotton-yarn','棉线'],['lace','蕾丝'],['crochet-lace','钩针蕾丝','lace'],['cross-stitch','十字绣'],
    ['monogram','组合字母','2'],['paper','纸'],['paper-cutting','剪纸工艺'],['star-motif','星纹','2'],
    ['linen-yarn','亚麻线'],['pickup-weaving','挑织'],['warp-fringe','经线穗'],
    ['diamond-grid','菱格纹','checks'],['rozele','小玫瑰纹','flower-motif'],
    ['wool-yarn','羊毛线'],['skaistgijos','skaistgijos','wool-yarn'],['flower-inlay','挑花织造'],['machine-sewn','机缝'],['flower-motif','花卉纹','2'],
    ['vertical-stripes','纵条纹','stripes'],['horizontal-stripes','横条纹','stripes'],
    ['stripes','条纹','2'],['flat-pleats','平褶','3'],['hand-sewn','手缝'],['hook-eye','钩眼扣'],
    ['checks','格纹','2'],['gathers','抽褶','3'],['pressed-pleats','压褶','3'],
    ['lining','内衬'],['stiffening','加硬衬','lining'],['home-weaving','家庭织造'],
    ['ties','系带'],['ribbons','饰带'],['velvet-trim','绒带','ribbons'],['satin-trim','缎带','ribbons'],
    ['silk-stitches','丝线装饰'],['inset-pocket','缝内袋'],['openwork','镂空绣'],
    ['twill','斜纹'],['flax-tow','亚麻短纤维'],['flax-fibre','亚麻纤维'],['stand-collar','立领'],['plain-weave','平纹'],['hem-facing','裙摆贴边'],['panel-skirt','拼片']
  ].map(([key,label,parent])=>({id:'feature-'+key,dimension:'feature',label,parentId:parent&&'feature-'+parent})),
  ...['三维模型','图像','图纸','配方与数据','视频'].map((label,i)=>({id:`representation-${i+1}`,dimension:'representation',label}))
];

export function inferFileKind(name){const ext=name.split('.').pop().toLowerCase();return ext==='glb'?'三维模型':['tres','json'].includes(ext)?'配方与数据':['mp4','webm','mov'].includes(ext)?'视频':ext==='pdf'?'图纸':'图片';}

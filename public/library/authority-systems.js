// Relation direction is always from the Wiki entry to the external concept.
export const relations={exact:'等同',close:'近似',broader:'外部为上位',narrower:'外部为下位',related:'相关',sample:'调查样本'};
const peoples=['民族','支系','族群'],crafts=['技艺','材料','织物','服装','部件','饰物','纹样','工具'];
export const subjectRoles=['技艺','成品','部件','纹样','材料','工具','文化实践','保护实践'];
const topics=[...crafts,'成品','文化实践','保护实践','节点样式','服饰','服饰图版','非遗项目'];
export const systems={
  Glottolog:{slug:'glottolog',label:'Glottolog',badge:'GLOT',pattern:/^[a-z0-9]{4}\d{4}$/,kinds:['语言'],
    source:'https://glottolog.org/',record:'https://glottolog.org/resource/languoid/id/',edition:'5.4',
    scope:'Glottocode 标识语系、语言或方言。本站分别著录语言和族群，同一语言可以关联多个群体。'},
  ISO:{slug:'iso639-3',label:'ISO 639-3',badge:'ISO6393',pattern:/^[a-z]{3}$/,kinds:['语言'],
    source:'https://iso639-3.sil.org/code_tables/639/data',record:'https://iso639-3.sil.org/code/',edition:'在线码表',
    scope:'三字母代码标识语言。书目所用的 ISO 639-2/T 另行著录，不能只按字母相同推定对应关系。'},
  DPLACE:{slug:'d-place',label:'D-PLACE',badge:'DPLACE',pattern:/^[A-Za-z0-9][A-Za-z0-9_-]{0,48}$/,kinds:peoples,
    source:'https://d-place.org/',record:'https://d-place.org/society/',edition:'在线社会样本目录',
    scope:'社会样本有特定的调查地点、年代与数据集。样本只说明调查对象，不能代表整个族群或今天的分布。'},
  OCM:{slug:'ocm',label:'eHRAF · OCM',badge:'OCM',pattern:/^\d{3}$/,kinds:crafts,
    source:'https://ehrafworldcultures.yale.edu/subjects',record:'https://ehrafworldcultures.yale.edu/subjects/',suffix:'/description',edition:'eHRAF 在线主题表',
    scope:'OCM 用主题代码索引民族志文献中的文化事项。这里只列本站使用的主题及其公开说明入口。'},
  AAT:{slug:'getty-aat',label:'Getty AAT',badge:'AAT',pattern:/^3\d{8}$/,kinds:topics,
    source:'https://www.getty.edu/research/tools/vocabularies/aat/',record:'https://www.getty.edu/research/vocabularies/aat/',edition:'Getty Vocabularies Online',
    scope:'艺术与建筑叙词表以概念号区分材料、器物、工艺和纹样等。地方名称可保留原有范围，另注明与外部概念的上下位关系。'},
  Wikidata:{slug:'wikidata',label:'Wikidata',badge:'WD',pattern:/^Q[1-9]\d{0,14}$/,kinds:[...peoples,...topics,'语言','机构','人物'],
    source:'https://www.wikidata.org/wiki/Wikidata:Main_Page',record:'https://www.wikidata.org/wiki/',edition:'在线数据项',
    scope:'Q 号用于查找同一对象的多语名称及其他标识。关联不推导族属、国籍或地域归属，原始名称与本站题名分别保存。'}
};
export const systemPath=key=>'/research/standards/'+systems[key].slug;
export const routeSystem=path=>Object.keys(systems).find(k=>systemPath(k)===path);
export const systemHref=(key,code)=>'#'+systemPath(key)+(code?'?code='+encodeURIComponent(code):'');
export const externalURL=(key,value)=>systems[key].record+value+(systems[key].suffix||'');
export const refPrefix='authority-refs:';
export function makeMapping(kind,input){
  const {system,value,relation,original,edition,date,status}=input;
  const role=input.role??'';
  if(role!==''&&(kind!=='非遗项目'||!subjectRoles.includes(role)))throw Error('无效的非遗主题分类');
  const scheme=Object.hasOwn(systems,system)&&systems[system];
  if(!scheme||!scheme.kinds.includes(kind))throw Error('规范与条目类别不符');
  if(typeof value!=='string'||!scheme.pattern.test(value))throw Error('编码格式错误 '+system);
  if(!Object.hasOwn(relations,relation)||(system==='DPLACE')!==(relation==='sample'))throw Error('关联关系无效');
  if(!['verified','pending'].includes(status))throw Error('请标注核验状态');
  const validText=s=>typeof s==='string'&&s.trim()&&s.length<=200;
  if(!validText(original)||!validText(edition))throw Error('请填写原名与版本');
  if(typeof date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||
     new Date(date).toISOString().slice(0,10)!==date)throw Error('请填写有效的记录日期');
  return {...(role?{role}:{}),system,value,relation,original,edition,date,status,label:scheme.label,url:systemHref(system,value),source:externalURL(system,value)};
}
export function parseMappings(kind,rows){
  if(!Array.isArray(rows)||rows.length>80)throw Error('标识数量无效');
  const seen=new Set();
  return rows.map(input=>{
    const ref=makeMapping(kind,input),key=ref.system+':'+ref.value;
    if(seen.has(key))throw Error('同一条目编码重复 '+key);
    seen.add(key);
    return ref;
  });
}

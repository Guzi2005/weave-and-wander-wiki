import {textiles,exhibition} from './japan-textiles.js';
const stencil=textiles.find(o=>o.owner==='mak');
// These keys describe subjects. Source records keep their own IDs, titles and
// provenance. A language label is independent of any geographic assertion.
export const terms=[
  {key:'plants',zh:'植物纹'},
  {key:'flower',zh:'花卉纹',parent:'plants',related:['concept10945']},
  {key:'plum',zh:'梅纹',aliases:['梅花纹','梅花紋','梅紋'],ja:'梅文',parent:'flower'},
  {key:'twisted',zh:'捻梅',ja:'ねじ梅',jaAliases:['捻梅','捻じ梅','捻ジ梅','捻り梅'],parent:'plum'},
  {key:'umebachi',zh:'梅钵纹',ja:'梅鉢',parent:'plum'},
  {key:'branch',zh:'带枝梅纹',parent:'plum'},
  {key:'sprig',zh:'折枝梅花纹',parent:'branch'},
  {key:'edaume',zh:'枝梅',ja:'枝梅',parent:'branch'},
  {key:'tree',zh:'梅树纹',ja:'梅樹文',parent:'plum'},
  {key:'geometric',zh:'几何纹'},
  {key:'waritsuke',zh:'割付纹样',ja:'割付文様',parent:'geometric'},
  {key:'nature',zh:'自然纹',ja:'自然現象の文様'},
  {key:'waves',zh:'水波纹',ja:'波文',parent:'nature'},
  {key:'diamond',zh:'菱纹',ja:'菱文',parent:'geometric'},
  {key:'kasuriPattern',zh:'絣纹样',ja:'絣文',parent:'geometric'},
  {key:'kagome',zh:'籠目',aliases:['笼目','籠目纹'],ja:'籠目',jaAliases:['カゴメ柄','かごめ'],parent:'waritsuke'},
  {key:'asanoha',zh:'麻之叶',ja:'麻の葉',aliases:['麻叶纹'],jaAliases:['麻葉','麻の葉文'],parent:'waritsuke',also:['plants']},
  {key:'ichimatsu',zh:'市松',ja:'市松',jaAliases:['石畳'],parent:'waritsuke'},
  {key:'sayagata',zh:'纱绫形',ja:'紗綾形',jaAliases:['卍崩し','サヤ形'],parent:'waritsuke'},
  {key:'seigaiha',zh:'青海波',ja:'青海波',parent:'waritsuke',also:['waves']},
  {key:'shippo',zh:'七宝',ja:'七宝',jaAliases:['七宝繋','七宝繋ぎ'],parent:'waritsuke'},
  {key:'fundo',zh:'分铜繋',ja:'分銅繋ぎ',jaAliases:['分銅つなぎ','分銅繋'],parent:'waritsuke'},
  {key:'hanabishi',zh:'花菱',ja:'花菱文',parent:'diamond'},
  {key:'tsubaki',zh:'椿花',ja:'椿文',aliases:['山茶花纹'],parent:'flower'},
  {key:'karakusa',zh:'唐草',ja:'唐草文',parent:'plants'},
  {key:'nanten',zh:'南天',ja:'南天',aliases:['南天竹纹'],parent:'plants'},
  {key:'yagasuri',zh:'矢絣',ja:'矢絣文',jaAliases:['矢絣'],parent:'kasuriPattern'}
];
export const areas={CN:{label:'中国',m49:'156',term:'concept5114'},JP:{label:'日本',m49:'392',term:'concept835'}};
export const thesaurus='http://vocabularies.unesco.org/thesaurus/';
export const termById=new Map(terms.map(t=>[t.key,t]));
export function ancestors(id){
  const list=[];
  const pending=new Set();
  function visit(k){
    if(pending.has(k)||!termById.has(k))throw Error('纹样主题关系无效');
    if(list.includes(k))return;
    pending.add(k);
    list.push(k);
    const term=termById.get(k);
    if(term.parent)visit(term.parent);
    term.also?.forEach(visit);
    pending.delete(k);
  }
  visit(id);
  return list;
}
export function names(id){
  const term=termById.get(id);
  return [...new Set([term.zh,term.ja,...(term.aliases||[]),...(term.jaAliases||[])].filter(Boolean))];
}
export const china='images-WW-PAT-038',japan='images-WW-KAMON-CREST-PLUM-BLOSSOM';
const crest=(no,title,topic,view='单花')=>({
  region:'JP',source:japan,number:no,title,topics:[topic],view,medium:'家纹',
  href:'#/asset/'+japan+'?no='+no+'&slot='+(Number(no)-374)
});
const chinaPlate=(plate,title,topic,view)=>({
  region:'CN',source:china,plate,title,topics:[topic],view,medium:'图鉴',href:'#/asset/'+china
});
export const evidence=[
  chinaPlate('01','梅花纹 · 图鉴概览','plum','单花'),crest('0375','梅','plum'),
  crest('0376','梅鉢','umebachi'),crest('0396','捻じ梅','twisted'),
  chinaPlate('02','红地折枝梅花纹','sprig','带枝'),crest('0458','枝梅','edaume','带枝'),
  chinaPlate('03','冰裂梅花纹','plum','组合'),chinaPlate('04','黄地斜方格梅花纹','plum','组合'),
  crest('0397','中陰捻じ梅','twisted'),crest('0402','変り捻じ梅','twisted'),
  {region:'JP',title:stencil.title,topics:['twisted'],source:stencil.accession,medium:'染型纸',view:'组合',href:stencil.href,photo:stencil.media[0].path}
];
export function matchEvidence({topic='plum',region='',view='',text=''}={}){
  const fold=s=>s.normalize('NFKC').toLowerCase().trim();
  return evidence.filter(row=>{
    const subjects=[...new Set(row.topics.flatMap(ancestors))];
    if(!subjects.includes(topic)||region&&region!==row.region||view&&row.view!==view)return false;
    const words=[...subjects.flatMap(names),row.title,row.source,row.number,row.view,row.medium,areas[row.region].label];
    return fold(text).split(/\s+/).every(k=>fold(words.join(' ')).includes(k));
  });
}
export const pages={
  'WW-PAT-JP':{title:'日本服装纹样索引',keywords:['和服 着物 割付 野村收藏 型纸 服饰',...terms.flatMap(t=>names(t.key))]},
  'WW-PAT-MASI':{title:'斐济树皮布 Masi',keywords:['tapa masi 斐济 梳纹 ceru iseru vua ni vono 念珠藤果实']},
  'WW-PAT-PLUM':{title:'梅纹',keywords:[...terms.filter(t=>ancestors(t.key).includes('plum')).flatMap(t=>names(t.key)),'中日 跨文化纹样索引']},
  'WW-PAT-PLUM-JP':{title:'梅纹 × 日本',keywords:['梅花文 枝梅 梅樹文 光琳梅 槍梅 梅寄せ 日本人の装いと梅 梅鉢 ねじ梅 寺田朋代']},
  'WW-PAT-NEJIUME':{title:'捻梅',keywords:[...names('twisted'),'260 0396 错列散花 変捻梅 OR 3925-7523']},
  'WW-PAT-KAGOME':{title:'籠目',keywords:[...names('kagome'),'三色籠目 五线带 三色带 单宽带 1000 1680 I-2027 I-3208 I-3119 1989.52.n9 染型纸']}
};
// These are attestations of spellings. Preferred labels are a local editorial choice.
const attestations=[
  ['nejiume','ねじ梅',stencil.url],
  ['kanji','捻梅',exhibition],
  ['hiragana','捻じ梅','https://www.bunka.go.jp/tokei_hakusho_shuppan/hakusho_nenjihokokusho/archive/pdf/93927201_02.pdf#page=11'],
  ['katakana','捻ジ梅','https://lab.kuas.ac.jp/~jinbungakkai/pdf/2013/h2013_09.pdf#page=5'],
  ['design','捻り梅','https://bg-patterns.com/?p=260']
];
export function skosDocument({extendLabels=false}={}){
  const prefix='https://ww-wiki.fluorescentmice.fun/vocabulary/motifs#';
  const tag=(lang,value)=>({'@language':lang,'@value':value});
  const doc={'@context':{skos:'http://www.w3.org/2004/02/skos/core#'},
    '@graph':[{'@id':prefix+'scheme','@type':'skos:ConceptScheme','skos:prefLabel':tag('zh','W&W 纹样题材')},
      ...terms.map(t=>{
        const node={'@id':prefix+t.key,'@type':'skos:Concept','skos:inScheme':{'@id':prefix+'scheme'},
          'skos:prefLabel':[tag('zh',t.zh),...(t.ja?[tag('ja',t.ja)]:[])]};
        const aliases=[...(t.aliases||[]).map(v=>tag('zh',v)),...(t.jaAliases||[]).map(v=>tag('ja',v))];
        if(aliases.length)node['skos:altLabel']=aliases;
        if(t.parent)node['skos:broader']={'@id':prefix+t.parent};
        if(t.also)node['skos:broader']=[t.parent,...t.also].map(k=>({'@id':prefix+k}));
        if(t.related)node['skos:relatedMatch']=t.related.map(id=>({'@id':thesaurus+id}));
        return node;
      })]};
  if(extendLabels){
    Object.assign(doc['@context'],{skosxl:'http://www.w3.org/2008/05/skos-xl#',dcterms:'http://purl.org/dc/terms/'});
    const concept=doc['@graph'].find(n=>n['@id']===prefix+'twisted');
    const term=termById.get('twisted');
    for(const [key,title,url] of attestations){
      const id=prefix+'twisted-ja-'+key;
      const field=term.ja===title?'skosxl:prefLabel':'skosxl:altLabel';
      (concept[field]??=[]).push({'@id':id});
      doc['@graph'].push({'@id':id,'@type':'skosxl:Label','skosxl:literalForm':tag('ja',title),
        'dcterms:source':{'@id':url},...(key==='kanji'?{'skos:note':tag('zh','第 28 号题名中的复合词「変捻梅」。')}: {})});
    }
  }
  return doc;
}

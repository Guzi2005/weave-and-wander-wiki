import {archiveDate} from './archive-date.js';
import {glosses} from './glossary.js';
import {verifiedName} from './word-gloss.js';
import {catalogText,languageRun} from './catalog-type.js';
import {externalLinkMark} from './external-link.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const languages = {
  'es-CO':['🇨🇴','西班牙语（哥伦比亚）'], 'es-EC':['🇪🇨','西班牙语（厄瓜多尔）'],
  'en-IE':['🇮🇪','爱尔兰英语'], 'en-SG':['🇸🇬','新加坡英语'],
  sl:['🇸🇮','斯洛文尼亚语'], cs:['🇨🇿','捷克语'], ga:['🇮🇪','爱尔兰语'],
  lb:['🇱🇺','卢森堡语'], vi:['🇻🇳','越南语'], hr:['🇭🇷','克罗地亚语'], bn:['🇧🇩','孟加拉语'],
  gvn:['🇦🇺','古古亚兰吉语'],
  ko:['🇰🇷','韩语'], nl:['🇳🇱','荷兰语'], es:['🇪🇸','西班牙语'], ro:['🇷🇴','罗马尼亚语'],
  'de-AT':['🇦🇹','奥地利德语'], 'de-CH':['🇨🇭','瑞士标准德语'], 'ro-MD':['🇲🇩','罗马尼亚语（摩尔多瓦）'],
  'es-BO':['🇧🇴','西班牙语（玻利维亚）'], 'es-GT':['🇬🇹','西班牙语（危地马拉）'],
  'es-PE':['🇵🇪','西班牙语（秘鲁）'], 'es-MX':['🇲🇽','西班牙语（墨西哥）'],
  tr:['🇹🇷','土耳其语'],
  fi:['🇫🇮','芬兰语'], hu:['🇭🇺','匈牙利语'],
  lv:['🇱🇻','拉脱维亚语'],
  no:['🇳🇴','挪威语'],
  et:['🇪🇪','爱沙尼亚语'],
  pl:['🇵🇱','波兰语'], be:['🇧🇾','白俄罗斯语'],
  sv:['🇸🇪','瑞典语'], lt:['🇱🇹','立陶宛语'], de:['🇩🇪','德语'], bg:['🇧🇬','保加利亚语'],
  el:['🇬🇷','希腊语'], pt:['🇵🇹','葡萄牙语'], 'pt-BR':['🇧🇷','巴西葡萄牙语'],
  fr:['🇫🇷','法语'], ru:['🇷🇺','俄语'], uk:['🇺🇦','乌克兰语'], ja:['🇯🇵','日语']
};
const englishVariants={'en-gb':['🇬🇧','英国英语'],'en-us':['🇺🇸','美国英语']};

export const nameFieldLabel='多语种名称（每行填写语种代码 | 名称）';
export const nameFieldExample='lt | vyžos\nen | bast shoes';
const validNames=names=>Array.isArray(names)?names.filter(name=>typeof name?.lang==='string' && name.lang && typeof name.text==='string' && name.text):[];
export const nameLines=names=>validNames(names).map(name=>name.lang+' | '+name.text).join('\n');

export function readNameLines(value) {
  return value.split(/\r?\n/).filter(line=>line.trim()).map((line,index)=>{
    const separator=line.indexOf('|');
    const lang=line.slice(0,separator).trim(),text=line.slice(separator+1).trim();
    if(separator<1 || !text)throw new Error(`请在第 ${index+1} 行填写“语种代码 | 名称”`);
    try{return {lang:Intl.getCanonicalLocales(lang)[0],text};}
    catch{throw new Error(`第 ${index+1} 行的语种代码无效`);}
  });
}

export function languageText(text,lang,pairedEnglish=false) {
  if(!lang)return esc(text);
  const info=languages[lang]||languages[lang.split('-')[0]]||(pairedEnglish && englishVariants[lang.toLowerCase()]);
  const flag=info?`<span class="entry-language-flag" role="img" aria-label="${info[1]}" title="${info[1]}">${info[0]}</span> `:'';
  const gloss=verifiedName(text,lang);
  if(gloss&&/\p{Script=Latin}/u.test(text))return flag+'<span class="catalog-latin">'+gloss+'</span>';
  return flag+(gloss??languageRun(text,lang));
}

// Move an editorial parenthesis to the language line only when every name in it is catalogued.
function displayTitle(title,names) {
  const suffix=title.match(/^(.+?)[（(]([^（）()]+)[）)]$/u);
  if(!suffix || !/\p{Script=Han}/u.test(suffix[1]))return title;
  const parts=suffix[2].split(/\s*[／/、]\s*/u);
  return parts.every(part=>names.some(name=>name.text===part))?suffix[1].trimEnd():title;
}

function visibleNames(title,names) {
  const terms=validNames(names);
  const heading=displayTitle(title,terms);
  const original=terms.find(name=>name.text===heading);
  const translated=new Set(terms.filter(n=>glosses.get(n.text)?.lang===n.lang.split('-')[0]).map(n=>glosses.get(n.text).english));
  const rows=terms.filter(name=>!heading.includes(name.text)&&!(name.lang==='en'&&translated.has(name.text)));
  const langs=new Set(rows.map(name=>name.lang.toLowerCase()));
  if(original)langs.add(original.lang.toLowerCase());
  return {heading,original,rows,pairedEnglish:langs.has('en-gb') && langs.has('en-us')};
}

export function namedTitle(title,names=[]) {
  const {heading,original,pairedEnglish}=visibleNames(title,names);
  return original?languageText(heading,original.lang,pairedEnglish):catalogText(heading,names);
}

export function additionalNames(title,names=[],{inline=false}={}) {
  const {rows,pairedEnglish}=visibleNames(title,names);
  const tag=inline ? 'span' : 'p';
  return rows.length?`<${tag} class="entry-other-names${inline ? ' entry-inline-names' : ''}">${rows.map(name=>`<span class="entry-name">${languageText(name.text,name.lang,pairedEnglish)}</span>`).join('')}</${tag}>`:'';
}

export function referenceUrl(source) {
  if(!/^https?:\/\//i.test(source?.url||''))return '';
  let url;
  try{url=new URL(source.url);}catch{return '';}
  if(source.anchor)url.hash=encodeURIComponent(source.anchor);
  if(source.passage){
    const excerpt=encodeURIComponent(source.passage).replace(/-/g,'%2D');
    url.hash=url.hash.split(':~:')[0]+':~:text='+excerpt;
  }
  return url.href;
}

// Each occurrence keeps its own anchor even when two excerpts share a source.
export function paragraphNote(id,ref,fragment){
  const source={id,title:[ref.author,ref.title].filter(Boolean).join(' · '),url:referenceUrl(ref),
    locator:[ref.section,ref.figure,ref.date,ref.modified&&'更新 '+ref.modified,ref.accessed&&'查阅 '+ref.accessed].filter(Boolean).join(' · ')};
  return '<sup data-section-cite="'+esc(JSON.stringify(source))+'" data-fragment="'+esc(fragment)+'"></sup>';
}

export function webReference(source,{compact=false}={}) {
  const url=referenceUrl(source);
  const title=languageText(source.title,source.language);
  const linked=url && !compact?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${title}${externalLinkMark(url)}</a>`:title;
  const locator=[source.section && languageText(source.section,source.language),esc(source.figure)].filter(Boolean).join('，');
  return [
    source.author?languageRun(source.author,source.authorLanguage||source.language)+'. ':'',linked,' ['+esc(source.documentType||'EB/OL')+']. ',
    source.site && source.site!==source.author?languageRun(source.site,source.siteLanguage||source.language)+'. ':'',
    source.date?esc(archiveDate(source.date))+'. ':'',source.modified?'更新于 '+esc(archiveDate(source.modified))+'. ':'',locator?locator+'. ':'',
    source.accessed?'[引用日期 '+esc(archiveDate(source.accessed))+']. ':'',
    url && !compact?`<span class="reference-address">${esc(source.url)}</span>`:''
  ].join('');
}

import {externalLinkMark} from './external-link.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const languages = {
  en:['🇬🇧','英语'], 'en-GB':['🇬🇧','英国英语'], 'en-US':['🇺🇸','美国英语'],
  lt:['🇱🇹','立陶宛语'], de:['🇩🇪','德语'], bg:['🇧🇬','保加利亚语'],
  el:['🇬🇷','希腊语'], pt:['🇵🇹','葡萄牙语'], 'pt-BR':['🇧🇷','巴西葡萄牙语'],
  fr:['🇫🇷','法语'], ru:['🇷🇺','俄语'], uk:['🇺🇦','乌克兰语'], ja:['🇯🇵','日语']
};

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

export function languageText(text,lang) {
  if(!lang)return esc(text);
  const info=languages[lang]||languages[lang.split('-')[0]];
  const flag=info?`<span class="entry-language-flag" role="img" aria-label="${info[1]}" title="${info[1]}">${info[0]}</span> `:'';
  return flag+`<span lang="${esc(lang)}">${esc(text)}</span>`;
}

// Annotate explicitly catalogued names in the heading. Keep local edits and punctuation.
export function namedTitle(title,names=[]) {
  let rest=title,html='';
  const terms=validNames(names).sort((a,b)=>b.text.length-a.text.length);
  while(rest){
    let first=null,offset=rest.length;
    for(const term of terms){
      const found=rest.indexOf(term.text);
      if(found>=0 && found<offset){first=term;offset=found;}
    }
    html+=esc(rest.slice(0,offset));
    if(!first)break;
    html+=languageText(first.text,first.lang);
    rest=rest.slice(offset+first.text.length);
  }
  return html;
}

export function additionalNames(title,names=[]) {
  const rows=validNames(names).filter(name=>!title.includes(name.text));
  return rows.length?`<p class="entry-other-names">${rows.map(name=>languageText(name.text,name.lang)).join(' · ')}</p>`:'';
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

export function webReference(source) {
  const url=referenceUrl(source);
  const title=languageText(source.title,source.language);
  const linked=url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${title}${externalLinkMark(url)}</a>`:title;
  const locator=[source.section && languageText(source.section,source.language),esc(source.figure)].filter(Boolean).join('，');
  return [
    source.author?esc(source.author)+'. ':'',linked,' ['+esc(source.documentType||'EB/OL')+']. ',
    source.site && source.site!==source.author?esc(source.site)+'. ':'',
    source.date?esc(source.date)+'. ':'',source.modified?'更新于 '+esc(source.modified)+'. ':'',locator?locator+'. ':'',
    source.accessed?'[引用日期 '+esc(source.accessed)+']. ':'',
    url?`<span class="reference-address">${esc(source.url)}</span>`:''
  ].join('');
}

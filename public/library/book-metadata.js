import {russianCostumeBooks} from './russian-costume-books.js';
import {bookLanguages} from './book-languages.js';
import sources from './book-isbn-sources.json' with {type:'json'};
import {canonicalBookId} from './book-identifiers.js';
// 书名、责任说明、出版发行和载体形态按固定次序展示，原始著录不改写。
const titleFields=['中文书名','外文书名','英文题名','副标题'];
const publicationFields=['版次','出版地','出版社','出版年','出版日期','出版项','ISBN','书号','统一书号','丛书','册次','页数','开本','装帧','语言'];
const printFields=['出版者地址','发行','印刷','印数','印张','定价','版印记录','开本印张'];
const roleAliases=new Map([
  ['作者','著者'],['著','著者'],['編著','编著'],['编','编者'],['編','编者'],
  ['绘','绘者'],['翻译','译者'],['译','译者'],['英文翻译','英译']
]);
const roles=['著者','监修','编著','本卷编著','编者','编纂','总主编','主编','副主编','编绘','撰文','摄影撰文','绘者','图版绘者','注者','摄影','译者','英译','编辑','责任编辑'];
const normalizeRole=role=>roleAliases.get(role)||role;
const publicationDate=/^(\d{4})(?:-|年)(\d{1,2})(?:[-月]\d{1,2}日?|月)?$/u;
const splitNames=value=>String(value||'').split(/\s*(?:[;；、，]|\s+\/\s+)\s*/u).map(s=>s.trim()).filter(Boolean);
const publicLabels=new Set([...titleFields,...roles,...roleAliases.keys(),...publicationFields,'责任者','著录页数','语种','目录','简介']);
// 仅放行已在公开书目模块逐条列出的附注，同名本地字段仍按原规则过滤。
const publishedNotes=new Set(russianCostumeBooks.flatMap(book=>book.notes.split('\n')));
export function isPublicBookNote(line){
  if(publishedNotes.has(line))return true;
  const match=/^([^：:]+)[：:]/u.exec(line);
  return Boolean(match&&publicLabels.has(match[1].trim()));
}

// 早期的资料库备注常是著录原文的旧副本，补录 ISBN 等字段后两份不再完全相等。
export function bookReadingNote(record){
  const lines=text=>String(text||'').split(/\r?\n/u).map(line=>line.trim()).filter(Boolean);
  const catalog=new Set(lines(record.notes));
  const label=line=>line.split(/[：:]/u,1)[0].trim();
  const fields=new Set([...catalog].filter(isPublicBookNote).map(label));
  return lines(record.note).filter(line=>!catalog.has(line)&&!/^民族(?:分类)?[：:]/u.test(line)
    &&!(isPublicBookNote(line)&&fields.has(label(line)))).join('\n');
}

export function bookMetadata(record,entry={}){
  const facts=new Map(),contributors=new Map(),notes=[];
  const titles=record.bookTitles||{},source=record.source||{};
  function addName(role,name){
    const label=normalizeRole(role?.trim()||'著者');
    for(const person of splitNames(name)){
      if(!contributors.has(label))contributors.set(label,new Set());
      contributors.get(label).add(person);
    }
  }
  function addFact(label,raw){
    let value=String(raw??'').trim();
    if(!value || ['民族','民族分类','目录','简介'].includes(label))return;
    if(label==='著录页数')label='页数';
    if(label==='语种')label='语言';
    if(label==='出版年'&&publicationDate.test(value))label='出版日期';
    if(label==='出版社'){
      const address=/^(.+出版社)（(.+号)）$/u.exec(value);
      if(address){value=address[1];addFact('出版者地址',address[2]);}
    }
    if(label==='统一书号'){
      const price=/^(.+?)（定价\s*(.+?)）$/u.exec(value);
      if(price){value=price[1];addFact('定价',price[2]);}
    }
    if(label==='责任者'){
      for(const part of splitNames(value)){
        const match=/^(.+?)（([^（）]+)）$/u.exec(part);
        if(match&&roles.includes(normalizeRole(match[2])))addName(match[2],match[1]);
        else addName('责任者',part);
      }
      return;
    }
    if(roles.includes(normalizeRole(label)))return addName(label,value);
    if(!facts.has(label))facts.set(label,new Map());
    const values=facts.get(label);
    if(label!=='ISBN'){values.set(value,value);return;}
    for(const isbn of value.split(/[\s/;；、]+/u).filter(Boolean)){
      const digits=isbn.replaceAll('-','');
      // 同版的 ISBN-10 / 978 ISBN-13 只显示一项。
      const key=digits.length===10?'978'+digits.slice(0,9):digits.length===13?digits.slice(0,12):digits;
      if(!values.has(key))values.set(key,isbn);
    }
  }
  for(const [label,value] of [['中文书名',titles.chinese],['外文书名',titles.foreign],['副标题',titles.subtitle]])addFact(label,value);
  for(const {role,name} of entry.contributors||[])addName(role,name);
  for(const line of String(record.notes||'').split(/\r?\n/u).map(s=>s.trim()).filter(Boolean)){
    const match=/^([^：:]{1,12})[：:]\s*(.+)$/u.exec(line);
    if(match)addFact(match[1].trim(),match[2]);
    else notes.push(line);
  }
  for(const [label,value,origin] of entry.facts||[]){
    // EPUB 署名常是同一人的别名或全名，优先保留书目中的正式署名。
    if(normalizeRole(label)==='著者'&&origin?.startsWith('EPUB')&&source.author)continue;
    addFact(label,origin==='PDF'?'PDF（'+value+'）':value);
  }
  // 旧资料有时把撰文、摄影、翻译合写在 author 中。已注明职责的人只在对应栏署名。
  if(!entry.contributors?.length){
    const credited=new Set([...contributors.values()].flatMap(group=>[...group].map(name=>name.replace(/等$/u,''))));
    for(const name of splitNames(source.author)){
      if(!credited.has(name)||contributors.get('本卷编著')?.has(name))addName('著者',name);
    }
  }
  for(const number of facts.get('统一书号')?.keys()||[])facts.get('书号')?.delete(number);

  // 不跨版本拼凑出版项。仅从明确的主版本或唯一版本补缺。
  const editions=entry.editions||[];
  const primary=editions.find(ed=>ed.primary)||(editions.length===1?editions[0]:null);
  if(!facts.has('出版地'))addFact('出版地',record.mapCatalog?.place||source.place||primary?.place);
  if(!facts.has('出版社'))addFact('出版社',primary?.publisher);
  if(!facts.has('出版年')&&!facts.has('出版日期'))addFact('出版年',source.year||primary?.year);
  if(!facts.has('ISBN'))for(const isbn of primary?.isbn||[])addFact('ISBN',isbn);
  if(!facts.has('ISBN'))addFact('ISBN',sources[canonicalBookId(record.id)]?.isbn||'');
  if(!facts.has('版次')&&!primary?.scan)addFact('版次',primary?.statement);
  // 年、月和日来自不同来源时，保留同一日期中最精确的记录。
  for(const date of facts.get('出版日期')?.keys()||[]){
    const parts=publicationDate.exec(date);
    if(!parts)continue;
    facts.get('出版年')?.delete(parts[1]);
    const month=parts[1]+'-'+parts[2];
    if(date.startsWith(month+'-'))facts.get('出版日期').delete(month);
  }

  function take(labels){
    const result=[];
    for(const label of labels){
      const values=facts.get(label);
      if(values?.size)result.push([label,[...values.values()].join(' / ')]);
      facts.delete(label);
    }
    return result;
  }
  const byRole=[...new Set([...roles,...contributors.keys()])].filter(role=>contributors.has(role));
  const names=byRole.map(role=>[role,[...contributors.get(role)]]);
  const languages=bookLanguages(record,entry);
  if(languages.length){
    facts.delete('语言');
    for(const lang of languages)addFact('语言',lang.name);
  }
  const main=[...take(titleFields),...names,...take(publicationFields)];
  const print=take(printFields);
  return {main,languages,print,extra:take([...facts.keys()]),notes,credits:new Set([...contributors.values()].flatMap(group=>[...group]))};
}

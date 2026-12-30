import {recordIps} from './ip-tags.js';
import {bookLanguages} from './book-languages.js';
import {bookMetadata} from './book-metadata.js';
import bibliography from './research/book-bibliography.json' with {type:'json'};
import {canonicalBookId} from './book-identifiers.js';
import {bookSubjects,bookKeywords,isPaper} from './book-subjects.js';
import {albums,isStickerBook} from './stickers/books.js';
import {bookIdentity} from './book-archive.js';
import {bookReadings} from './book-readings.js';
import {isbnKeys} from './isbn-normalize.js';
import {fold} from './book-match.js';
import {paperDollBooks} from './paper-doll-books.js';

const paperDollBookIds=new Set(paperDollBooks.map(book=>book.id));

export function isChineseEdition(item){
  const record=item.record||item;
  const notes=record.notes||'';
  const languages=bookLanguages(record,bibliography[canonicalBookId(item.id)]);
  if(languages.length)return languages.some(lang=>lang.code==='zho');
  const isbn=notes.match(/^ISBN[：:]\s*([0-9Xx -]+)/m)?.[1].replace(/[- ]/g,'');
  if(isbn?.length===13 && isbn.startsWith('9787') || isbn?.length===10 && isbn.startsWith('7'))return true;
  return /\p{Script=Han}/u.test(item.title)&&!/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(item.title);
}

// 原刊编号的后缀保留半月刊的日序，同名图书和重印本不按刊期处理。
export function magazineIssue(item){
  const record=item.record||item;
  if(record.periodical){
    const {key,name}=record.periodical;
    return {key,name,date:record.source.year||'',href:'#/research/books?magazine='+key};
  }
  if(record.journal?.key==='KNK'){
    return {key:'KNK',name:record.bookTitles.foreign,date:record.source.year,href:'#/research/books?magazine=KNK'};
  }
  const match=/^WW-BIB-(PR|LHJ)-(\d{4})(\d{2})(\d{2})?$/.exec(item.id);
  if(!match)return null;
  const [,key,year,month,day]=match;
  const titles=item.record?.bookTitles||{};
  return {key,date:[year,month,day].filter(Boolean).join('-'),name:titles.foreign||item.title.split(' · ')[0],
    chinese:titles.chinese,href:'#/research/books?magazine='+key};
}

export function groupIssues(items){
  const groups=new Map(),slots=[];
  for(const item of items){
    const issue=magazineIssue(item);
    if(!issue){slots.push({item});continue;}
    if(!groups.has(issue.key)){
      const group={...issue,issues:[]};
      groups.set(issue.key,group);
      slots.push(group);
    }
    groups.get(issue.key).issues.push({item,date:issue.date});
  }
  for(const group of groups.values())group.issues.sort((a,b)=>{
    const left=(a.item.record||a.item).journal,right=(b.item.record||b.item).journal;
    return left&&right?Number(left.special)-Number(right.special)||left.number-right.number:a.date.localeCompare(b.date);
  });
  return slots;
}

export function magazineMetadata({issues}){
  const fields=new Map(['中文书名','外文书名','出版地','出版社','语言'].map(label=>[label,new Set()]));
  for(const {item} of issues){
    for(const [label,value] of bookMetadata(item.record).main)fields.get(label)?.add(value);
  }
  const labels={'中文书名':'中文刊名','外文书名':'原刊名'};
  const rows=[];
  for(const [label,values] of fields){
    if(values.size)rows.push([labels[label]||label,[...values].join('；')]);
  }
  const dates=issues.map(entry=>entry.date).sort();
  const first=dates[0],last=dates.at(-1);
  const journal=issues[0].item.record?.journal;
  if(journal){
    const count=issues.filter(({item})=>item.record.journal.special).length;
    rows.push(['ISSN',journal.issn],['刊期','正刊 '+(issues.length-count)+' 期，特刊 '+count+' 期']);
  }
  if(first)rows.push(['收录范围',first===last?first:first+' 至 '+last]);
  rows.push(['收录期数',issues.length+' 期']);
  return rows;
}

export const defaultBookShelves=[
  {id:'chinese',title:'中文图书',filter:{chinese:true,paper:false,sticker:false}},
  {id:'foreign',title:'外文图书',filter:{chinese:false,paper:false,sticker:false}},
  {id:'stickers',title:'贴纸书',filter:{sticker:true,paper:false}},
  {id:'papers',title:'文献',filter:{paper:true}}
];

export function createBookIndex(books){
  return new Map(books.map(book=>[book.id,bookIndexEntry(book)]));
}

// 各排独立查询同一书目索引。自定义排可叠加主题、年代、出版社等抽屉条件。
export function bookShelfRows(books,shelves=defaultBookShelves,index=createBookIndex(books)){
  return shelves.map(({id,title,filter})=>({
    id,title,items:books.filter(book=>bookIndexMatches(index.get(book.id),filter))
  })).filter(row=>row.items.length);
}

// 一册书的检索索引：题名与责任者、主题词、各版次的出版社／ISBN／年代，以及能否在线阅读。
// 图书录入写入的版次可缺出版年、出版社或 ISBN，缺项按空串处理。
export function bookIndexEntry(book, sources=bibliography) {
  const record=book.record||book;
  const source=record.source || {};
  const fields = new Map();
  for (const line of String(record.notes || '').split(/\r?\n/)) {
    const match = /^(简介|目录|副标题|出版社|出版年|出版日期|丛书|册次|ISBN)[：:]\s*(.+)$/u.exec(line.trim());
    if (match) fields.set(match[1], [fields.get(match[1]), match[2]].filter(Boolean).join(' '));
  }
  const contents = (record.contents || []).map(row => typeof row === 'string' ? row : row.title);
  const year = String(source.year || fields.get('出版年') || fields.get('出版日期') || '').match(/\d{4}/)?.[0];
  const entry=sources[canonicalBookId(book.id)];
  const keywords=bookKeywords(record);
  const ips=recordIps(record).map(t=>t.label.toLocaleLowerCase());
  const sticker=isStickerBook(book.id);
  const albumTitles=sticker?albums.filter(a=>a.bookId===book.id).map(a=>a.title):[];
  if(sticker||paperDollBookIds.has(book.id)||record.dc?.subject?.includes('纸偶'))keywords.push('纸偶');
  const codes=values=>[...values.filter(Boolean).map(v=>v.replace(/[\s-]/g,'').toUpperCase()),...isbnKeys(values)].join(' ');
  const versions=entry?.editions?.map(ed=>({
    publisher:String(ed.publisher || '').toLocaleLowerCase(),isbn:codes(ed.isbn||[]),decade:ed.year?String(ed.year).slice(0,3)+'0':''
  })) || [{
    publisher:(fields.get('出版社') || '').toLocaleLowerCase(),
    isbn:codes([fields.get('ISBN'),bookIdentity(canonicalBookId(book.id)).isbn,...(entry?.facts||[]).filter(([k])=>k==='ISBN').map(r=>r[1])]),decade:year?year.slice(0,3)+'0':''
  }];
  return {
    chinese:isChineseEdition(book),paper:isPaper(record),sticker,
    versions,
    ips,
    text: [...ips,book.title,record.journal?.issn,record.journal?.dollName,record.journal?.label,record.bookTitles?.chinese,record.bookTitles?.foreign,fields.get('丛书'),fields.get('册次'),...bookLanguages(record,entry).flatMap(l=>[l.name,l.code]),...(entry?.facts||[]).filter(([k])=>k==='英文题名').map(r=>r[1]),source.title,record.dc?.identifier,record.dc?.isPartOf,...(record.names||[]).map(n=>n.text),fields.get('副标题'),source.author,...(entry?.contributors||[]).map(c=>c.name),...(entry?.editions||[]).map(ed=>ed.title)].filter(Boolean).join(' ').toLocaleLowerCase(),
    subject: [...ips,...albumTitles,book.title,...(record.dc?.subject||[]), entry?.introduction?.text||fields.get('简介'), fields.get('目录'), ...bookSubjects(record).map(s=>s.name), ...contents].filter(Boolean).join(' ').toLocaleLowerCase(),
    keywords,
    readable: Boolean(bookReadings(book.id)?.length||source.readerPath||record.paper?.readable||/^https:\/\/[^?#]+\.pdf(?:[?#]|$)/i.test(source.url||''))
  };
}

// 卡片各条件须同时满足；留空的条件恒成立，所以全部留空时检得册数就是书目总数。
export function bookIndexMatches(entry, {chinese, paper, sticker, term='', subject='', publisher='', isbn='', decade='', readable=false}={}) {
  if(sticker!==undefined&&entry.sticker!==sticker)return false;
  const ip=subject.trim().match(/^ip(?:\s*[>＞]\s*(.+))?$/i);
  if(ip){
    if(!entry.ips?.length||ip[1]&&!entry.ips.includes(ip[1].toLocaleLowerCase()))return false;
    subject='';
  }
  const number=isbnKeys(isbn)[0]||isbn.normalize('NFKC').replace(/[\s-]/g,'').toUpperCase();
  const termMatch=entry.text.includes(term.trim().toLocaleLowerCase())||Boolean(fold(term)&&fold(entry.text).includes(fold(term)));
  return (paper===undefined || entry.paper===paper) && (chinese===undefined || entry.chinese===chinese) && termMatch && subject.trim().toLocaleLowerCase().split(/\s+/u).every(word =>
    ['色彩','民族色','教科书','人偶','论文','纸偶'].includes(word) ? entry.keywords?.includes(word) : entry.subject.includes(word))
    && entry.versions.some(v=>v.publisher.includes(publisher.trim().toLocaleLowerCase()) && v.isbn.includes(number) && (!decade || decade === v.decade))
    && (!readable || entry.readable);
}

export function mountBookIndex(page, books, index=createBookIndex(books), initialSubject='') {
  const drawer = document.createElement('details');
  drawer.className = 'book-index';
  drawer.innerHTML = `<summary aria-label="书目检索"><span class="book-index-grip" aria-hidden="true"></span></summary>
    <form class="book-index-card" role="search" aria-label="书目检索">
      <header><h2>文献目录卡</h2><output aria-live="polite"></output></header>
      <label class="wide"><span>题名／责任者</span><input type="search" name="term" placeholder="题名、丛书、作者、刊名或 DOI"></label>
      <label class="wide"><span>内容关键词</span><input type="search" name="subject" list="book-keywords" placeholder="主题词、文献类型、目录或民族与族群"></label>
      <datalist id="book-keywords"><option value="论文"></option><option value="教科书"></option><option value="色彩"></option><option value="民族色" label="色彩 › 民族色"></option><option value="人偶"></option><option value="纸偶"></option><option value="贴纸书"></option></datalist>
      <label><span>出版社</span><input type="search" name="publisher" placeholder="出版机构名称"></label>
      <label><span>出版年代</span><select name="decade"><option value="">不限年代</option></select></label>
      <label class="wide"><span>ISBN</span><input type="search" name="isbn" placeholder="可省略连接号"></label>
      <footer><label class="book-index-readable"><input type="checkbox" name="readable">仅看可在线阅读的文献</label><button type="reset">清除条件</button></footer>
    </form>`;
  const base = document.createElement('div');
  base.className = 'book-drawer-base';
  base.append(drawer);
  page.append(base);
  const handle = drawer.querySelector('summary');
  drawer.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drawer.open) {
      drawer.open = false;
      handle.focus();
    }
  });
  let startY;
  let dragged = false;
  handle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    startY = event.clientY;
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointerup', event => {
    if (!event.isPrimary || startY === undefined) return;
    const distance = event.clientY - startY;
    startY = undefined;
    if (Math.abs(distance) < 12) return;
    drawer.open = distance < 0;
    dragged = true;
  });
  handle.addEventListener('pointercancel', () => { startY = undefined; });
  handle.addEventListener('click', event => {
    if (dragged && event.detail) event.preventDefault();
    dragged = false;
  });
  const form = drawer.querySelector('form');
  const {term, subject, publisher, isbn, decade, readable} = form.elements;
  const suggestions=drawer.querySelector('#book-keywords');
  const names=new Set(books.flatMap(book=>recordIps(book.record||book).map(t=>t.label)));
  if(names.size)suggestions.append(new Option('IP','IP'));
  for(const name of [...names].sort())suggestions.append(new Option('IP › '+name,'IP > '+name));
  subject.value = initialSubject;
  const stacks = [...page.querySelectorAll('.issue-stack')];
  const links = [...page.querySelectorAll('.ap-book:not(.issue-stack),.issue-layer')];
  const entries = links.map(link => {
    const id=link.dataset.bookKey||decodeURIComponent(link.hash.slice('#/asset/'.length));
    return {link,id,...index.get(id)};
  });
  const groups=[...page.querySelectorAll('.ap-shelf-group')];
  const decades = [...new Set(entries.flatMap(entry => entry.versions.map(v=>v.decade)).filter(Boolean))].sort().reverse();
  for (const value of decades) decade.add(new Option(value + ' 年代', value));
  function filter() {
    const matched = new Set();
    for (const entry of entries) {
      const match = bookIndexMatches(entry, {term:term.value, subject:subject.value, publisher:publisher.value, isbn:isbn.value, decade:decade.value, readable:readable.checked});
      entry.link.hidden = !match;
      const spines=entry.link.nextElementSibling;
      if(spines?.classList.contains('ap-decorative-spines'))spines.hidden=!match;
      if (match) matched.add(entry.id);
    }

    for(const stack of stacks){
      const visible=stack.querySelectorAll('.issue-layer:not([hidden])');
      stack.hidden=!visible.length;
      visible.forEach((layer,i)=>layer.style.setProperty('--depth',Math.min(visible.length-1-i,4)));
      stack.querySelector('small').textContent=visible.length+' 期';
      stack.setAttribute('aria-label',stack.title+'，匹配 '+visible.length+' 期，查看全部期次');
    }
    for(const group of groups)group.hidden=!group.querySelector('.ap-book:not([hidden])');
    const count=matched.size;
    form.querySelector('output').textContent = count ? '检得 ' + count + ' 条' : '未找到符合条件的文献';
    form.querySelector('button').disabled = !(term.value || subject.value || publisher.value || isbn.value || decade.value || readable.checked);
  }
  form.addEventListener('input', filter);
  form.addEventListener('reset', () => setTimeout(filter, 0));
  form.addEventListener('submit', event => event.preventDefault());
  filter();
}

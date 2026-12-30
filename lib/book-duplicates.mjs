import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {isBookRecord} from '../public/library/book-subjects.js';
import {bookCoverPath,coverKey,savedCover} from '../public/library/book-cover-edits.js';
import {bookIdentity} from '../public/library/book-archive.js';
import {bookMetadata} from '../public/library/book-metadata.js';
import {isbnKeys} from '../public/library/isbn-normalize.js';
import {bookSeries,coverSignature,side,matchBooks} from '../public/library/book-match.js';

export async function fingerprint(input){
  const rgb=await sharp(input,{limitInputPixels:32_000_000}).rotate().flatten({background:'#fff'})
    .resize(side,side,{fit:'fill'}).toColourspace('srgb').removeAlpha().raw().toBuffer();
  return coverSignature(rgb);
}

const cache=new Map();
async function fileSignature(publicDir,url){
  const volume=/^\/library\/book-covers\/(?:shikisai-[1-6]|tudian-3|fushi-[24]|slips\/knk-(?:\d{3}|s[1-6]))\.svg$/.test(url);
  if(!volume&&(!/^\/(?:library|assets|media)\/[a-z0-9_./-]+\.(?:webp|png|jpe?g)$/i.test(url)||url.includes('..')))return null;
  const file=path.join(publicDir,url);
  try{
    const {mtimeMs,size}=await stat(file);
    const hit=cache.get(file);
    if(hit?.mtimeMs===mtimeMs&&hit.size===size)return hit.signature;
    // Decode bytes so libvips cannot hold an edited file open on Windows.
    const signature=await fingerprint(await readFile(file));
    cache.set(file,{mtimeMs,size,signature});
    return signature;
  }catch{return null;}
}

function updatedFields(row){
  if(!row)return [];
  try{
    const stored=JSON.parse(row.changes);
    const changes=stored.changes||stored;
    return changes.flatMap(([,key,value])=>{
      if(key==='book-fields-v1')return JSON.parse(value).rows;
      return isbnKeys(value).length?[['ISBN',value]]:[];
    });
  }catch{return [];}
}

const unique=values=>[...new Set(values.filter(Boolean))];
export async function duplicateIndex({db,publicDir,sectionEdits=[],bibliographyPath}){
  const bibliography=JSON.parse(await readFile(bibliographyPath,'utf8'));
  const edits=new Map(sectionEdits.map(row=>[row.id,row]));
  const books=[];
  for(const record of db.records){
    const {id}=record, edit=db.library?.records?.[id];
    if(!isBookRecord({...record,_tagIds:edit?.tagIds}))continue;
    const entry=bibliography[id]||{}, editions=entry.editions||[];
    const catalog=edits.get(id+':catalog')||edits.get('book-text:'+id+':catalog');
    const fields=[...updatedFields(catalog),...bookMetadata(record,entry).main];
    const values=key=>fields.filter(([label])=>label===key).map(([,value])=>value);
    const saved=savedCover(edits.get(coverKey(id)));
    const placeholder=record.coverNote==='本站题签'||entry.coverNote==='本站题签';
    const alternatives=(record.media||[]).filter(m=>m.coverId).flatMap(m=>{
      const edit=savedCover(edits.get(coverKey(m.coverId)));
      return [m.path,edit?.path,edit?.original];
    });
    const paths=unique([saved?.path,...(saved&&placeholder?[]:[bookCoverPath(record),record.media?.[0]?.path]),saved?.original,...alternatives]);
    const titles=unique([edit?.title,record.title,record.bookTitles?.chinese,record.bookTitles?.foreign,
      ...values('中文书名'),...values('外文书名'),...values('英文题名'),...(record.names||[]).map(n=>n.text),...editions.map(e=>e.title)]);
    const authors=unique([edit?.source?.author,record.source?.author,...(entry.contributors||[]).map(c=>c.name),
      ...values('著者').flat(),...values('编著').flat()].flatMap(name=>name?.split(/\s*(?:[、；;]|\s\/\s)\s*/)||[]));
    const isbn=isbnKeys([bookIdentity(id).isbn,...fields.filter(([k])=>/^ISBN/i.test(k)).map(([,v])=>v),
      ...editions.flatMap(e=>e.isbn||[]),...String(record.notes||'').split('\n').filter(line=>/^ISBN/i.test(line))]);
    books.push({id,titles,authors,isbn,placeholder:saved?Boolean(saved.design):placeholder,year:values('出版日期')[0]||values('出版年')[0]||'',publisher:values('出版社')[0]||'',
      ...bookSeries(titles[0],values('丛书')[0],values('册次')[0]),cover:paths[0],paths});
  }
  // Limit concurrent decoders. Recheck paths and mtimes on every save, including
  // edited and newly corrected covers. A missing image leaves its metadata usable.
  let next=0;
  async function scan(){
    while(next<books.length){
      const book=books[next++];
      book.covers=[];
      for(const url of book.paths){
        const signature=await fileSignature(publicDir,url);
        if(signature)book.covers.push(signature);
      }
      delete book.paths;
    }
  }
  await Promise.all(Array.from({length:4},scan));
  return books;
}

export async function checkEntry(books,{record,cover,bibliography}){
  const titles=[record.title,record.bookTitles.chinese,record.bookTitles.foreign];
  const value=key=>record.notes.split('\n').find(line=>line.startsWith(key+'：'))?.slice(key.length+1);
  return matchBooks(books,{titles,authors:bibliography.contributors?.map(c=>c.name),
    isbn:value('ISBN'),...bookSeries(record.title,value('丛书'),value('册次')),
    covers:cover?await Promise.all([fingerprint(cover.cut),fingerprint(cover.original)]):[]});
}

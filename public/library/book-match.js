import {isbnKeys} from './isbn-normalize.js';

// Compare block means, retaining layout and local contrast separately. Both the
// browser preview and sharp supply a 16 × 16 sRGB raster on a white background.
export const side=16;
const cells=side*side;
export function coverSignature(rgb,channels=3){
  const gray=[],color=Array(48).fill(0);
  for(let i=0;i<cells;i++){
    const j=i*channels;
    gray.push(Math.round(.2126*rgb[j]+.7152*rgb[j+1]+.0722*rgb[j+2]));
    const tile=3*(Math.floor(i/64)*4+Math.floor(i%side/4));
    for(let k=0;k<3;k++)color[tile+k]+=rgb[j+k]/16;
  }
  return {gray,color:color.map(Math.round)};
}

// Zero-mean correlation tolerates exposure changes. Edge correlation rejects
// covers with the same bands of colour but different type and illustration.
export function coverSimilarity(a,b){
  if(!a||!b)return 0;
  let x=0,y=0,xx=0,yy=0,xy=0,dx=0,dy=0,dxy=0;
  const edge=(u,v)=>{dx+=u*u;dy+=v*v;dxy+=u*v;};
  for(let i=0;i<cells;i++){
    const u=a.gray[i],v=b.gray[i];
    x+=u;y+=v;xx+=u*u;yy+=v*v;xy+=u*v;
    if(i%side)edge(u-a.gray[i-1],v-b.gray[i-1]);
    if(i>=side)edge(u-a.gray[i-side],v-b.gray[i-side]);
  }
  const vx=xx-x*x/cells,vy=yy-y*y/cells;
  if(Math.min(vx,vy)<cells*16||!dx||!dy)return 0;
  const structure=(xy-x*y/cells)/Math.sqrt(vx*vy);
  const detail=dxy/Math.sqrt(dx*dy);
  if(structure<.91||detail<.80)return 0;
  // Penalise colour casts, allowing a common brightness offset.
  const offset=(x-y)/cells;
  let error=0;
  for(let i=0;i<a.color.length;i++)error+=Math.abs(a.color[i]-b.color[i]-offset);
  const delta=error/a.color.length;
  if(delta>28||Math.abs(offset)>65)return 0;
  const score=.59*structure+.31*detail+.10*(1-delta/64);
  return Math.min(score,1);
}

export const fold=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export function volumeKey(text){
  const number=fold(text).replace(/[第卷册集部]/gu,'').replace(/[貳參陸]/gu,c=>({貳:'贰',參:'叁',陸:'陆'})[c])
    .replace(/[壹贰叁肆伍陆柒捌玖拾]/gu,c=>'一二三四五六七八九十'['壹贰叁肆伍陆柒捌玖拾'.indexOf(c)])
    .replace(/[零一二三四五六七八九]/gu,c=>'零一二三四五六七八九'.indexOf(c));
  const tens=/^([1-9]?)十([1-9]?)$/.exec(number);
  if(tens)return String(Number(tens[1]||1)*10+Number(tens[2]));
  return number.replace(/^0+(?=[0-9])/,'');
}
export function bookSeries(title,series,volume){
  const text=String(title||'').normalize('NFKC');
  const part=text.match(/^(.+?)(?:[\s·.。、(:-]+第?|第)([壹贰貳叁參肆伍陆陸柒捌玖拾一二三四五六七八九十上下中\d]{1,3})[卷册集部]?\)?$/u)
    ||text.match(/^(.+?[^\d])(\d{1,2})$/u);
  return {series:series||part?.[1]||'',volume:volumeKey(volume||part?.[2])};
}

function titleScore(a,b){
  if(!a||!b)return 0;
  if(a===b)return 1;
  if(Math.min(a.length,b.length)<6||Math.abs(a.length-b.length)>2)return 0;
  // Bounded edit distance. Only use fuzzy hits with a corroborating author.
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const next=[i];
    for(let j=1;j<=b.length;j++)next.push(Math.min(next[j-1]+1,prev[j]+1,prev[j-1]+Number(a[i-1]!==b[j-1])));
    if(Math.min(...next)>2)return 0;
    prev=next;
  }
  return 1-prev[b.length]/Math.max(a.length,b.length);
}

export function matchBooks(books,query){
  const matches=[],related=[];
  const titles=query.titles.map(fold).filter(Boolean),authors=(query.authors||[]).map(fold).filter(Boolean);
  const isbns=isbnKeys(query.isbn);
  const series=fold(query.series),volume=query.volume;
  for(const book of books){
    if(book.id===query.id)continue;
    const sameSeries=series&&series===fold(book.series);
    const otherVolume=Boolean(sameSeries&&volume&&book.volume&&volume!==book.volume);
    const isbn=book.isbn.some(key=>isbns.includes(key));
    const author=book.authors.some(name=>authors.includes(fold(name)));
    let title=0,similarity=0;
    for(const a of titles)for(const b of book.titles){
      const key=fold(b);
      title=Math.max(title,a===key?1:author?titleScore(a,key):0);
    }
    for(const a of query.covers||[])for(const b of book.covers)similarity=Math.max(similarity,coverSimilarity(a,b));
    const reasons=[];
    // Shared title slips and multi-volume designs often differ by just one digit.
    if(similarity<(book.placeholder||query.placeholder||otherVolume ? .99 : .94))similarity=0;
    if(similarity)reasons.push('封面高度相似');
    if(isbn)reasons.push(otherVolume?'同一书号，册次不同':'ISBN 相同');
    if(!otherVolume&&title===1)reasons.push('书名相同');
    else if(!otherVolume&&title>=.86&&author&&(!isbns.length||!book.isbn.length||isbn))reasons.push('题名相近，责任者相同');
    if(sameSeries&&volume&&volume===book.volume)reasons.push('丛书与册次相同');
    const {id,cover,year,publisher}=book;
    const hit={id,cover,year,publisher,title:book.titles[0],author:book.authors.join('、'),volume:book.volume,
      isbn:book.isbn.join(' / '),reasons,similarity};
    if(similarity||reasons.length&&!otherVolume)matches.push(hit);
    else if(sameSeries||book.series&&titles.includes(fold(book.series)))related.push(hit);
  }
  matches.sort((a,b)=>b.similarity-a.similarity||b.reasons.length-a.reasons.length);
  related.sort((a,b)=>a.volume.localeCompare(b.volume,'zh',{numeric:true}));
  return {matches,related};
}

import {world,early,lane,daisy,issueAlbums,dollyEditions,lettieBooks,bettyBooks,perkinsBooks} from './stickers/books.js';
import {sheetAlbums} from './stickers/sheet-albums.js';
import {dixon} from './stickers/dixon-album.js';
import {folios} from './stickers/folio-albums.js';
import {berlin} from './stickers/berlin.js';
import {paperGroupId,dollsHref,paperDollsHref,paperIpHref} from './image-navigation.js';

// The paper directory has one entry per IP, regardless of how many editions it has.
const museumGroups=new Map();
for(const sheet of berlin.entries){
  const id=paperGroupId(sheet.plate);
  if(!museumGroups.has(id))museumGroups.set(id,{id,paper:true,books:[],sheets:[]});
  const group=museumGroups.get(id);
  group.sheets.push(sheet);
  group.name=group.sheets.map(s=>s.title).join(' 与 ');
}
export const dollGroups=[
  {id:'dolly',paper:true,name:world.ip,books:dollyEditions.map(book=>book.id),albums:[world,early,...issueAlbums.filter(a=>a.ipId==='dolly')]},
  {id:'lettie',paper:true,name:lane.ip,books:lettieBooks.map(book=>book.id),albums:[...issueAlbums.filter(a=>a.ipId==='lettie'),lane,daisy].sort((a,b)=>a.stamp.localeCompare(b.stamp))},
  {id:'betty',paper:true,name:'Betty Bonnet',alias:'贝蒂·邦内特',books:bettyBooks.map(b=>b.id),albums:issueAlbums.filter(a=>a.ipId==='betty')},
  {id:'perkins',paper:true,name:'Polly and Peter Perkins',alias:'波莉与彼得·珀金斯',books:perkinsBooks.map(b=>b.id),albums:issueAlbums.filter(a=>a.ipId==='perkins')},
  ...sheetAlbums.map(a=>({id:a.ipId,paper:true,name:a.ip,books:[],albums:[a]})),
  {id:dixon.ipId,paper:true,name:dixon.ip,alias:dixon.title,books:[dixon.bookId],albums:[dixon]},
  ...folios.map(a=>({id:a.ipId,paper:true,name:a.ip,alias:a.title,books:[],albums:[a]})),
  ...museumGroups.values(),
  {id:'jenny',name:'Jenny',books:['WW-BIB-JENNY-03-1997','WW-BIB-JENNY-13-2002'],alias:'ジェニー'}
];
const ipNode=(id,label)=>({id:'ip-'+id,label,dimension:'ip',parentId:'tree-ip'});
export const ipTags=[
  {id:'tree-ip',dimension:'group',label:'IP'},
  ...dollGroups.map(group=>ipNode(group.id,group.name))
];
const byRecord=new Map();
for(const group of dollGroups){
  for(const id of group.books)byRecord.set(id,'ip-'+group.id);
  for(const sheet of group.sheets||[])byRecord.set(sheet.recordId,'ip-'+group.id);
}

// An introduction or a title can mention another character. Only use assigned identities.
function assignedIp(record){
  const object=record.museumObject;
  const key=object?.paperIp||object?.catalog?.ip;
  return byRecord.get(record.id)||(key&&'ip-'+key);
}

// Both the public bookshelf and the article reader use the same labels after editor changes.
export function resolveIpTags(records,nodes){
  const ips=new Map(nodes.filter(n=>n.parentId==='tree-ip').map(({id,label})=>[id,{id,label}]));
  for(const record of records){
    const id=assignedIp(record);
    if(id&&ips.has(id)&&!record._tagIds.includes(id))record._tagIds.push(id);
    const labels=record._tagIds.map(key=>ips.get(key)).filter(Boolean);
    if(!labels.length)continue;
    if(!record._tagIds.includes('tree-ip'))record._tagIds.push('tree-ip');
    record._ipTags=labels;
  }
}

export function seedIpTags(tags,records){
  const nodes=new Map(tags.filter(t=>t.id==='tree-ip'||t.dimension==='ip')
    .map(t=>[t.id,{...t,parentId:t.parentId||null,recordIds:[]}]));
  if(!nodes.has('tree-ip'))return [];
  for(const record of records){
    const catalog=record.museumObject?.catalog;
    if(catalog?.ip&&catalog.ipName&&!nodes.has('ip-'+catalog.ip)){
      const tag=ipNode(catalog.ip,catalog.ipName);
      nodes.set(tag.id,{...tag,recordIds:[]});
    }
  }
  for(const record of records){
    const ids=new Set([assignedIp(record),...(record.tagIds||[])]);
    for(const id of ids)nodes.get(id)?.recordIds.push(record.id);
  }
  return [...nodes.values()];
}

// Raw catalogue records also feed the book index outside the interactive library.
export function recordIps(record){
  if(record._ipTags)return record._ipTags;
  const id=assignedIp(record);
  const selected=record._tagIds||record.tagIds||[];
  return ipTags.filter(t=>t.dimension==='ip'&&(t.id===id||selected.includes(t.id)));
}

export function ipBookmarkHref(node,record,isBook){
  const root=node.id==='tree-ip';
  if(isBook)return '#/research/books?subject='+encodeURIComponent(root?'IP':'IP > '+node.label);
  const ip=root?assignedIp(record)||recordIps(record)[0]?.id:node.id;
  if(!ip)return '';
  const group=dollGroups.find(g=>'ip-'+g.id===ip);
  if(group?.paper)return root?paperDollsHref:paperIpHref(group.id);
  if(group||record.museumObject?.catalog?.ip)return root?dollsHref:dollsHref+'&ip='+encodeURIComponent(ip.slice(3));
  return '';
}

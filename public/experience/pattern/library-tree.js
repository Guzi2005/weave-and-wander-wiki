import {patternTree,readFolders,treeKey} from '../../library/pattern-tree.js';
import {kamonImageHref,kamonCategories} from '../../library/black-silk.js';
import {chartStamps} from '../sansheng/stamps.js';
import {entry} from './catalog.js';

export {kamonCategories};
export function pickerTree(records,folders=[]){
  const items=records.filter(r=>r.category==='纹样'&&r.media?.length).map(record=>({
    id:'images-'+record.id,title:record.title,record,cover:record.media.find(m=>m.role==='source')?.path??record.media[0].path
  }));
  const {roots}=patternTree(items,folders);
  function convert(n){
    const {id,title,cover,record}=n;
    const base={id,title,cover,section:n.section};
    if(n.folder){
      const children=n.children.flatMap(convert).filter(Boolean);
      return {...base,children,count:children.reduce((a,c)=>a+(c.count??1),0)};
    }
    if(record?.blackSilk){
      const {sheet,variants,cols,rows,tags}=record.blackSilk;
      const children=variants.map(([number,name],index)=>({
        id:id+'.'+index,title:name,detail:number,cover:kamonImageHref(sheet),cell:{index,cols,rows},tags
      }));
      return {...base,tags,children,count:children.length};
    }
    if(record)return {...base,detail:'图像 · '+record.id.replace('WW-LSYI-',''),image:true,
      media:record.media.filter(m=>m.path?.startsWith('/')).map(m=>({path:m.path,label:m.label}))};
    const key=n.stamp??(n.chart?chartStamps.get(n.chart.id):n.ball?.preset??n.plaid?.preset??n.tartan?.id);
    const info=entry(key);
    if(!info)throw Error('纹样条目没有对应配方：'+id);
    const row={...base,key,detail:n.chart?info.name.split(' · ')[0]:n.native??(n.tartan?.ref?'SRT '+n.tartan.ref:''),
      aliases:[info.name,n.alias,n.tartan?.clan,n.tartan?.zh,n.ball?.figure].filter(Boolean).join(' ')};
    if(n.tartan?.sampleId)return [row,{...row,key:n.tartan.sampleId,id:id+'-sample',title:title+' · 三段织样',cover:null}];
    // The flower and full textile share the same plate in the library.
    if(key==='by1953_14-flower')return [row,{...row,key:'by1953_14',id:id+'-full',title:title+' · 全幅',cover:null}];
    return row;
  }
  return {title:'纹样库',children:roots.flatMap(convert)};
}
let records;
export async function loadTree(){
  const read=async url=>{
    const response=await fetch(url);
    if(!response.ok)throw Error('暂时无法读取纹样库');
    return response.json();
  };
  const [data,edits]=await Promise.all([
    records??read('/api/library/bootstrap').then(b=>b.data.records.filter(r=>r.category==='纹样')),
    read('/api/section-edits?id='+encodeURIComponent(treeKey)).catch(()=>[])
  ]);
  records=data;
  let folders=[];
  try{folders=readFolders(edits.find(r=>r.id===treeKey))}catch{}
  try{return pickerTree(records,folders)}catch(error){
    if(!folders.length)throw error;
    return pickerTree(records);
  }
}

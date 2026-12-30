import plates from './lt-regional-plates.json' with {type:'json'};
import {pieces} from './lt-regional-dress-text.mjs';
import {lithuaniaProfiles} from '../public/library/lithuania-profiles.js';
import {recordHref} from '../public/library/geography.js';

const book='https://www.lnkc.lt/eknygos/lt_kostiumas/';
const council='https://ekgt.lt/';
const accessed='2026-12-30';
const link=path=>new URL(path,book).href;
const bookId='WW-BIB-JURKUVIENE-2006';
const license='原站外链 · 未核实转载许可';
const collection_id='lt-regional-dress';
const pageId=path=>path.split('/').at(-1).split('_kostium')[0].replace('.htm','');
function photo(path,label,url){
  const photographer=/^(Audiniai|Delmonai)\//.test(path)?'Sigitas Jonkus':'Rymantas Penkauskas';
  return {path:link(path),role:'source',label:label+' · '+photographer,originalUrl:link(path),sourcePage:url};
}
const records=[];
for(const [code,{chapter,slug,gallery,sets}] of Object.entries(plates)){
  const {name,native}=lithuaniaProfiles[code];
  const area='WW-4DC-LT-'+code;
  const regionHref=recordHref(area);
  const ek=council+'etnografiniai-regionai/'+slug+'/tautinis-kostiumas.html';
  const region=code==='MINOR'?'Klaipėdos kraštas':native;
  const intro=link('HTML/'+chapter+'/'+chapter[0].toLowerCase()+'_ivadas.htm');
  const index=link('HTML/'+chapter+'/'+chapter[0]+'bendra.htm');
  const photos=new Set();
  function add(key,title,term,category,text,ref,media,examples=[]){
    const id='WW-LTD-'+code+'-'+key;
    const portfolio=key==='EKGT';
    const publication=ref.url===ek?
      {author:'Etninės kultūros globos taryba',title:native+' · Tautinis kostiumas'}:
      {author:'Teresė Jurkuvienė',title:'Lietuvių tautinis kostiumas · '+region,year:'2006'};
    const images=[...new Map(media.map(m=>[m.path,m])).values()];
    const first=images.find(m=>!photos.has(m.path));
    if(first){
      photos.add(first.path);
      images.unshift(...images.splice(images.indexOf(first),1));
    }
    records.push({id,collection_id,record_type:'object',category,status:'已整理',revision:1,
      title:name+' · '+title,place:name,names:[{lang:'lt',text:term}],observations:[text],
      tagIds:['world-440','lt-'+code.toLowerCase()],
      source:{...publication,...ref,chapter:name,country:'立陶宛',language:'lt',accessed,license,
        regionHref,regionLabel:name,places:[{label:name,href:regionHref,regionId:area}],
        ...(!portfolio?{record_id:bookId}:{})},
      museumObject:{examples,regionalDress:true,group:name,kind:title},
      media:images,related_ids:[]});
  }
  for(const [terms,title,para,text,category='服装'] of pieces[code]){
    const labels=terms.split('|'),term=labels[0];
    const key=term.normalize('NFD').replace(/\p{M}/gu,'').toUpperCase().replace(/[^A-Z]+/g,'-').replace(/-$/,'');
    const examples=[],details=[],cloth=[],outfits=[];
    for(const {page,title:heading,photo:image,pieces:rows} of sets){
      const no=pageId(page);
      for(const [label,sub,pics] of rows){
        if(!labels.includes(label))continue;
        const example={no,heading,page:link(page),part:link(sub),label};
        examples.push(example);
        outfits.push(photo(image,(term==='pirštinės'?'图版':'整套穿着')+' · '+no+' · '+heading,example.page));
        for(const [relative,path,caption] of pics){
          const material=caption.startsWith('Medžiagos');
          const url=new URL(relative,example.part).href;
          (material?cloth:details).push(photo(path,(material?'面料':'单件')+' · '+no+' · '+caption,url));
        }
      }
    }
    const ref=para==='套装'?{url:examples[0].page,section:examples[0].no+' · '+examples[0].label}:
      String(para).startsWith('EK')?{url:ek,section:'第 '+para.slice(2)+' 段'}:
      {url:intro,section:'地区导言第 '+(para>({ZEMAITIJA:15,SUVALKIJA:13,DZUKIJA:15,MINOR:14})[code]?para-1:para)+' 段'};
    const media=[...details,...cloth];
    if(!details.length){
      const outfit=outfits.find(m=>!photos.has(m.path))||outfits[0];
      if(outfit)media.push(outfit);
    }
    add(key,title,term,category,text,ref,media,examples);
  }
  const scope=code==='MINOR'?'克莱佩达地区':name;
  add('SETS','整套服饰图录',region,'图像','《立陶宛民族服装》电子版的'+scope+'卷分列女装与男装。图注沿用原书所列的地点和年代。'+
    (code==='MINOR'?'本组按原书的地区划分编排，所列历史地名不代表今天的行政归属。':''),
    {url:index,section:'Moterų kostiumai · Vyrų kostiumai'},sets.map(s=>photo(s.photo,pageId(s.page)+' · '+s.title,link(s.page))),
    sets.map(s=>({no:pageId(s.page),page:link(s.page),heading:s.title})));
  const credit=code==='ZEMAITIJA'?' · Aušra Misiūrienė、Virginijus Jocys':'';
  add('EKGT','地区服饰影集',native+' · Tautinis kostiumas','图像','立陶宛民族文化保护委员会《'+name+'传统服饰》专题照片。'+
    (credit?'原页合署摄影为 Aušra Misiūrienė 和 Virginijus Jocys。':'原页没有逐张标明摄影者。'),
    {url:ek,section:'Tautinis kostiumas · 图集'},gallery.map((file,i)=>{
      const path=new URL('media/image/etnografiniai-regionai/Tautinis-kostiumas/'+file,council).href;
      return {path,originalUrl:path,role:'source',label:name+' · '+(i+1)+' / '+gallery.length+credit,sourcePage:ek};
    }));
}

// Only the exact source URLs in this edition can be published as external images.
const paths=new Map(records.map(row=>[row.id,new Set(row.media.map(m=>m.path))]));
export const isLithuanianPhoto=(id,path)=>paths.get(id)?.has(path)===true;
export function addRegionalDress(db){
  const byId=new Map(db.records.map(row=>[row.id,row]));
  for(const record of records){
    if(!byId.has(record.id))db.records.push(structuredClone(record));
    const area=byId.get(record.source.places[0].regionId);
    if(!area)continue;
    const local=area.local_entry_ids??=[];
    if(!local.includes(record.id))local.push(record.id);
  }
}

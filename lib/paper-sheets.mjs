import {traveler,little,costumes} from '../public/library/stickers/sheet-albums.js';
import {periodPlates} from './paper-plates.mjs';
import {folios} from '../public/library/stickers/folio-albums.js';
import groups from './paper-sheets.json' with {type:'json'};

// Stable scan keys. Do not infer present-day borders for historical or cross-border sets.
const places={
  '915e06b3941f':['world-250','world-100'], // 法国与保加利亚
  'd66f878b9add':['world-208','world-752','world-578'], // 丹麦、瑞典与挪威
  '6f2542f25afd':['world-348','world-642','world-300','world-040'], // 匈牙利、罗马尼亚、希腊与奥地利
  '1323a32636be':['world-276','world-528'], // 德国与荷兰
  'ef75b6fa6a20':['world-724','world-620','world-380'], // 西班牙、葡萄牙与意大利
  '47c92f3fcde8':['world-643'], // 俄罗斯 · 萨拉凡与头巾
  'faa7b6065321':['world-233'], // 爱沙尼亚 · 条纹裙与围裙
  '9603c0702fe6':['world-031'], // 阿塞拜疆 · 长衫与披巾
  'a34692bbccab':['world-762'], // 塔吉克斯坦 · 绣花长衣与宽裤
  '17380da18c69':['world-380'], // 意大利的玛丽
  'd093c2e87484':['world-752'], // 瑞典的塞尔玛
  'a20133561ad9':['world-484'], // 墨西哥的曼努埃尔
  'b41c5f2a50a7':['world-392'], // 日本的松江
  'c98b6b2b2efe':['world-372'], // 爱尔兰的艾琳
  '235b1cd2a3f8':['world-380'], // 意大利的安杰洛
  '0835cc908c3e':['world-643'], // 俄罗斯的索尼娅
  '2dbb3da618f7':['world-756'], // 瑞士的弗朗茨
  'd8cee2f8ddf3':['world-826'], // 苏格兰的基思
  '3fbd35b5ce36':['world-578'], // 挪威的西格丽德
  '7a5adc26398a':['world-250'], // 法国的塞西尔
  '5d4d90d4d2c7':['world-528'], // 荷兰的米娜和亨德里克
  '60b3d8de1612':['world-276'], // 德国的卡洛塔
  'ab97fe07bc99':['world-578'], // 六套女装与手袋
  '96d820f8b059':['world-578'], // 冬日的西莉耶与西门、身穿地方服装的玛丽特
  '141ec8469545':['world-578'], // 英格丽的地方服装
  '48d68eb55871':['world-578'], // 红条纹裙女孩与篮子
  '646d95d0661f':['world-578'], // 格纹裙女孩与木桶
  '1bc9320b676b':['world-578'], // 红条纹裙女孩与白围裙
  'bba2693e5f24':['world-578'], // 彩绣背心裙与头巾
  '816a469da673':['world-578'], // 哈灵谷与泰勒马克等地的裙装
  'fe80eb9a2af7':['world-440'], // 克莱佩达 · 绿背心与格纹裙
  'f3fea5220457':['world-246'], // 芬兰 · 男女童服装与帽饰
  '84981f04f4c5':['world-250'], // 阿尔萨斯 · 男女服饰图样
  'ae525173989d':['world-250'], // 阿尔萨斯女孩与蝴蝶结头饰
  '260370adbb83':['world-233'], // 爱沙尼亚 · 条纹裙与绣花上衣
  'b19511ba7b7e':['world-643'], // 斯摩棱斯克、沃罗涅日与图拉
  '130e0f2a710d':['world-528','world-208','world-250'], // 荷兰、丹麦与法国 · 买花和面包
  'f3a32c37e64e':['world-152','world-591','world-068','world-484'], // 智利、巴拿马、玻利维亚与墨西哥
  'fe63b42f9170':['world-156'], // 中国男孩与四套衣装
  '87836c251e40':['world-392'], // 新版换装 · 和服、西服与两对人偶
  '3ac18470163f':['world-392'], // 新版换装 · 花卉和服与短发女孩
  '02c7942c62d3':['world-840','world-156','world-756'], // 环游世界 · 美国、中国与瑞士
  '7aac9fdcb9ae':['world-250','world-392','world-724','world-792'], // 法国、日本、西班牙与土耳其
  '5055873b2293':['world-250'], // 法国 · 女孩与男孩的衣装
  'ef6ea464e4f3':['world-643'], // 凯洛格环球剪纸偶 · 俄罗斯
};
const accessed='2026-12-27';
const pinUrl=id=>'https://jp.pinterest.com/pin/'+id+'/';

// The postcard and the blog post have separate attributions. Link to the
// published image without copying it into the media set or playable plates.
function unniElin(){
  const accessed='2026-12-31',original='Papirdukkene UNNI og ELIN med norske bunader';
  const image='https://i.pinimg.com/originals/ae/32/db/ae32dbf0a483236418ff613360095cd1.jpg';
  return {
    id:'WW-PD-AE32DBF0A483',title:'挪威地方服饰纸偶 · 乌妮与埃琳',category:'图像',record_type:'object',
    collection_id:'paper-sheets',status:'已整理',revision:1,media:[],tagIds:['representation-2','world-578'],
    names:[{lang:'no',text:original},{lang:'en',text:'Paperdolls UNNI and ELIN with Norwegian bunads'}],
    museumObject:{topic:'dolls',dollKind:'paper',type:'纸偶图版',original,figure:'NR 12.',
      mark:'Mariette Produkter',country:'挪威'},
    related_ids:['WW-PD-141EC8469545','WW-PD-96D820F8B059'],
    source:{title:'查看图版 · NR 12. '+original,site:'Pinterest',url:image,accessed,
      figure:'右上角署标 Mariette Produkter · 服装标注 Vestfold、Romerike、Østfold'},
    citations:[
      {title:'Norway Paper Dolls 003',site:'Pinterest',url:pinUrl('670825307022106903'),accessed},
      {title:'Visiting Norway, Mystery Author Style',author:'Carmen Amato',language:'en',
        url:'https://carmenamato.net/visiting-norway-mystery-author-style/',date:'2015-03-17',
        section:'King, Queen, and costumes',figure:'第 1 张纸偶明信片 · Unni and Elin paper dolls',accessed},
      {title:'Policies',site:'Carmen Amato',section:'Website',figure:'第 3 段 · 转载许可',
        url:'https://carmenamato.net/policies/',accessed}
    ]
  };
}

// A Pin identifies a save. Different saves can use one file, and several
// scans can reproduce the same sheet. Preserve all three identities.
export function paperSheets(){
  const issuePins=new Map();
  const standalone=groups.flatMap(group=>group.sheets.flatMap(sheet=>{
    const {images,title,original,plate,reference}=sheet;
    const pins=images.flatMap(image=>image.pins);
    const artist=sheet.artist||group.artist;
    const scene=group.name==='纸模型与布景';
    const source={site:'Pinterest',title:original||title,url:pinUrl(pins[0]),accessed,
      author:artist,record_id:sheet.book||group.book,figure:plate?'图版 '+plate:undefined};
    const citations=pins.slice(1).map((pin,i)=>({
      title:'同页收藏 '+(i+2),site:'Pinterest',url:pinUrl(pin),accessed
    }));
    if(reference)citations.unshift({title:reference[0],url:reference[1],accessed});
    const media=images.map(({key,width,height,size='originals'},i)=>{
      const originalUrl='https://i.pinimg.com/'+size+'/'+key.slice(0,6).match(/../g).join('/')+'/'+key+'.jpg';
      citations.push({title:images.length>1?'原图 '+(i+1):'查看原图',site:'Pinterest',url:originalUrl,accessed});
      return {role:'source',title,label:source.figure||(images.length>1?'图像 '+(i+1):'图像'),width,height,originalUrl,
        path:'/assets/research/paper-dolls/'+key.slice(0,12)+'.webp'};
    });
    const pinSheet={
      id:'WW-PD-'+images[0].key.slice(0,12).toUpperCase(),title,
      record_type:'object',category:'图像',collection_id:'paper-sheets',tagIds:['representation-2',...(places[images[0].key.slice(0,12)]||[])],
      status:'已整理',revision:1,source,media,citations,
      museumObject:{topic:'dolls',dollKind:'paper',type:scene?'纸偶布景':'纸偶图版',
        paperIp:group.ip,figure:plate?'图版 '+plate:undefined,original:plate?original:undefined,
        maker:artist,mark:!plate?original:undefined},
      names:[{text:group.name},...(original?[{text:original}]:[])]
    };
    if(!sheet.book)return [pinSheet];
    issuePins.set(sheet.book,pinSheet);
    return [];
  }));
  const scanDate='2026-12-29';
  function primary(r,row,site,originalUrl,label){
    if(r.source)r.citations.unshift(r.source);
    r.source={title:row.original,url:row.source,site,accessed:scanDate};
    r.media.unshift({role:'source',title:row.original,label,width:row.width,height:row.height,path:row.src,originalUrl});
    r.citations.unshift({title:label,url:originalUrl,site,accessed:scanDate});
  }
  for(const album of costumes)for(const row of album.entries){
    const id=row.sourceId;
    let r=standalone.find(item=>item.id===id);
    if(!r){
      r={id,title:row.title,record_type:'object',category:'图像',collection_id:'paper-sheets',
        tagIds:['representation-2','world-392'],status:'已整理',revision:1,media:[],citations:[],
        names:[{text:row.title}],museumObject:{topic:'dolls',dollKind:'paper',type:'纸偶图版'}};
      standalone.push(r);
    }
    r.museumObject.paperIp=album.ipId;
    r.museumObject.original=album.ip;
    if(!r.names.some(n=>n.text===album.ip))r.names.push({text:album.ip});
    if(row.plate==='popon')primary(r,row,'Pinterest','https://i.pinimg.com/originals/50/b5/46/50b546e6bf8a714e361c3fa5f31b73f4.jpg','原图');
    if(row.plate==='bunad'){
      r.title=row.title;r.media[0].label='右半页 · 另版配色';
      primary(r,row,'Pinterest','https://i.pinimg.com/originals/d1/d7/98/d1d798210fc6e1bdfdf26dae2d65aff5.jpg','双人整版');
    }
  }
  for(const row of little.entries){
    const record=standalone.find(r=>r.id===row.sourceId);
    record.museumObject.paperIp=little.ipId;
    record.names.push({text:little.ip});
    if(row.plate==='lands-keith'){
      primary(record,row,'Theriault’s','https://vapor-theriaults-production.s3.amazonaws.com/87382/conversions/cat-1070.283-xl.jpg','Lot 283 · 最上层图版裁切');
    }
    if(row.plate==='lands-matsue'){
      record.media[0].label='完整图版 · 含底座';
      primary(record,row,'The Paper Collector','https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjOXqTxAwPW7Jk9WqzPp4uES0iHlSjxZohBzePsFCUzouELqLxGDWDJddp7qRxsghVf2hoVi0xUzPhDiyxk6hfKhs-wE4FtaP6SnJfFY-nqUAtl07pwjNOMSn6dEjd0y2vwz6fGiRwUdOdk/s0/Matsue.jpg','原页照片 · 底边未摄全');
    }
    if(row.plate==='lands-matsue')continue;
    record.citations.unshift({title:'Theriault’s · Lot 283 · '+little.ip,url:little.source,accessed:'2026-12-29'},
      {title:'The Paper Collector · Matsue from Japan · 同系列图版对照',
        url:'https://thepapercollector.blogspot.com/2013/10/matsue-from-japan-c1930s.html',accessed:'2026-12-29'});
  }
  // Keep both Pin accessions and their saved variants behind the institutional scan.
  for(const row of traveler.entries){
    const {sourceId:id,original,title,width,height,src:path,source:url,number,pencil}=row;
    const figure='馆藏扫描 '+number,accessed='2026-12-29';
    const site='UNT Libraries Special Collections',author=traveler.artist;
    const previous=standalone.find(r=>r.id===id);
    const r=previous||{id,record_type:'object',category:'图像',collection_id:'paper-sheets',
      tagIds:['representation-2'],status:'已整理',revision:1,media:[],names:[],citations:[]};
    if(previous)r.citations.unshift(previous.source);
    else standalone.push(r);
    r.title=traveler.title+' · '+title;
    r.date_text=traveler.stamp;
    r.source={site,title:original,author,accessed,url,year:traveler.stamp,language:'en',figure};
    r.names.unshift({text:original});
    r.museumObject={topic:'dolls',dollKind:'paper',type:'纸偶图版',paperIp:traveler.ipId,
      original,maker:author,figure,...pencil?{mark:'手写改题：'+pencil}:{}};
    r.media.unshift({role:'source',title:original,label:figure,width,height,path,originalUrl:url+'high_res/'});
    r.citations.unshift({title:'Patricia Fertel Paper Doll Collection · World Traveler Dollies',site,url:traveler.source,accessed});
  }
  const postcard=unniElin();
  postcard.museumObject.paperIp='mariette';
  for(const album of folios)for(const {sources} of album.entries){
    for(const {id} of sources){
      const r=standalone.find(item=>item.id===id);
      r.museumObject.paperIp=album.ipId;
      if(!r.names.some(n=>n.text===album.ip))r.names.push({text:album.ip});
      for(const other of sources)if(other.id!==id)(r.related_ids??=[]).push(other.id);
    }
  }
  for(const row of standalone){
    if(postcard.related_ids.includes(row.id))(row.related_ids??=[]).push(postcard.id);
  }
  return [postcard,...standalone,...periodPlates(issuePins)];
}

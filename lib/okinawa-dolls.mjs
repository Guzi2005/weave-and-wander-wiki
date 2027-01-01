import rows from './okinawa-dolls.json' with {type:'json'};
import {dollTags,dollSubjects} from '../public/library/doll-tags.js';


const ipNames={
  mochi:'忠犬もちしば',pikachu:'皮卡丘 Pikachu',bear:'ご当地ベア',monchhichi:'蒙奇奇 Monchhichi',
  kewpie:'丘比 Kewpie',sanrio:'三丽鸥 Sanrio',rilakkuma:'轻松熊 Rilakkuma'
};
const sources={
  'mochishiba.skj.jp':['sk-japan','忠犬もちしば','品牌商品页'],
  'www.suruga-ya.jp':['surugaya','駿河屋','商品档案'],
  'www.pokemon.co.jp':['pokemon','ポケモン','官方目录'],
  'okinawa-ichiba.net':['okinawa-ichiba','沖縄いちば','商品页'],
  'store.shopping.yahoo.co.jp':['ishigaki','沖縄石垣島のお土産屋','商品页'],
  'jp.mercari.com':['mercari','Mercari','实物与吊牌']
};
// Use limited distribution only where the product, tag or vendor states it.
const release={
  'extra-qp-ring':'',
  'qp-suction':'实拍来源仅注明地域限定','qp-cloth':'','kt-ryuso':'',
  'kt-7296172':'冲绳店铺限定','kt-mascot':'冲绳限定（据实拍页）'
};
const topic={
  'extra-kokusai':['花笠'],'extra-kokusai-ne':['琉装','花笠'],'extra-tassel':['琉装','花笠'],
  'mc-7863059':['琉装','红型'],'mc-hana':['琉装','花笠'],
  'qp-054119':['花笠'],'rk-050501':['琉装'],'kt-7296172':['琉装']
};
function record(row){
  const {key,ip,title,variant,original,url,jan,date,dimensions,photos}=row;
  const [id,site,kind]=url.includes('/beachstylemarineblue/')?
    ['marineblue','okinawa マリンブルー','商品页']:sources[new URL(url).hostname];
  const added=key.startsWith('extra-');
  const accessed=added?'2026-12-28':'2026-12-27';
  const year=date?.slice(0,4);
  const eisa=title.includes('エイサー');
  const dress=topic[key]||(eisa?['エイサー','Eisa 舞','舞衣']:ip==='pikachu'?['琉球舞踊','舞衣']:['琉装']);
  const scope=ip==='pikachu'&&year==='2022'?'冲绳宝可梦中心及官方线上商店':release[key]??(added&&id==='mercari'?'冲绳限定（据实拍页）':'冲绳限定');
  const tags=['民族服饰',...dress];
  if(scope.startsWith('冲绳限定')||scope==='冲绳店铺限定')tags.push('冲绳限定');
  const catalog={id,country:'日本',publisher:site,sourceLabel:site+' · '+kind,url,year,
    ip:ipNames[ip]?ip:undefined,ipName:ipNames[ip],regions:['日本','冲绳'],tags,numberLabel:'JAN 码'};
  const citations=[];
  const cite=(title,url)=>citations.push({title,url,accessed});
  if(ip==='mochi'){
    catalog.series='忠犬もちしば';
    cite('忠犬もちしば · 冲绳限定商品公告','https://mochishiba.skj.jp/news/2020.html');
  }
  if(ip==='bear'){
    catalog.series='ご当地ベア';
    cite('南都物产 · 琉装两款发售公告','https://prtimes.jp/main/html/rd/p/000000095.000019516.html');
    cite('石垣岛土产店 · 冲绳限定','https://item.rakuten.co.jp/u-ishigakijima/'+jan+'/');
  }
  if(ip==='pikachu'){
    catalog.series=year==='2017'?'ポケモンストア 沖縄R':'ポケモンセンターオキナワ';
    cite('Pokémon Catalog Project · 冲绳两期目录','https://sites.google.com/view/pokecatalog-project/pokemon-center/pokemon-centers/okinawa');
  }
  if(ip==='sanrio')catalog.line='Hello Kitty';
  if(ip==='rilakkuma')catalog.series='だららん夢紀行';
  const pages=new Map();
  photos.forEach((photo,i)=>{
    const page=photo[3];
    if(page===url)return;
    if(!pages.has(page))pages.set(page,[]);
    pages.get(page).push(i+1);
  });
  for(const [page,indices] of pages)cite('图 '+indices.join('、')+' · Mercari 实拍',page);
  const basis=id==='mercari'?
    (key==='mc-7863059'||ip==='rilakkuma'||key==='eisa'?'据实物包装或吊牌著录。':
      key==='kt-7296172'?'据店头「琉装キティ」标牌及包装著录。':'服饰归类据实拍商品页，未核实原厂款名。'):undefined;
  const result={
    id:'WW-CAT-OKI-'+key.toUpperCase(),title,record_type:'object',category:'图像',collection_id:'doll-catalogs',
    status:'已整理',revision:1,observations:[],culture:{text:'冲绳·琉球'},date_text:date,
    source:{site,title:original,url,language:'ja',accessed,...(ip==='mochi'?{passage:'('+title+')'}:{})},citations,
    museumObject:{topic:'dolls',dollKind:'costume',type:'地方服饰人偶',catalog,model:jan,
      mark:key==='mc-7863059'?'7863-059':undefined,variant,dimensions,distribution:scope,cultureBasis:basis},
    media:photos.map(([originalUrl,width,height],i)=>({role:'source',title,originalUrl,width,height,
      path:'/assets/research/travel-dolls/catalog-oki-'+key+(i?'-'+(i+1):'')+'.webp'}))
  };
  catalog.tags=dollSubjects(catalog.tags);
  result.tagIds=['representation-2',...(catalog.ip?['ip-'+ip]:[]),...dollTags(result).map(t=>t.id)];
  return result;
}

export function okinawaDolls(){
  const items=rows.map(record);
  for(const item of items){
    const ip=item.museumObject.catalog.ip;
    if(ip)item.related_ids=items.filter(r=>r!==item&&r.museumObject.catalog.ip===ip).map(r=>r.id);
  }
  return items;
}

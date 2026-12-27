import rows from './costume-mascots.json' with {type:'json'};
import asahi from './asahi-kewpie.json' with {type:'json'};
import {dollTags} from '../public/library/doll-tags.js';

const accessed='2026-12-27';
const family='https://www.family-town.jp/html/page3.html';
const collector='https://teenyweenyclub.com/minimini_peko/';
const variants={'qp-191':'藏青色圆点作业服','qp-426':'「静岡茶」围裙'};
const catalogs={
  as:{id:'asunarosya',publisher:'あすなろ舎',series:'ご当地キティ',url:'https://gotochikitty.com/gotochi_kitty/',
    ip:'sanrio',ipName:'三丽鸥 Sanrio',brand:'Sanrio',sourceLabel:'授权商图录'},
  qp:{id:'qpsuki',publisher:'ご当地キューピー一覧サイト',series:'ご当地キューピー',url:'https://qpsuki.com/',
    ip:'kewpie',ipName:'丘比 Kewpie',sourceLabel:'藏家图录'},
  fj:{id:'fujiya',publisher:'不二家',series:'ミニミニペコちゃん',url:family,
    ip:'peko',ipName:'不二家 Peko & Poko',brand:'不二家',sourceLabel:'藏家图录'}
};

// Archive page IDs are not manufacturer's product codes.
function record(row){
  const {key,title,photos,region,culture,tags,date}=row;
  const [group,part]=key.split('-');
  const year=date?.slice(0,4);
  const catalog={...catalogs[group],country:'日本',year,regions:[region],tags};
  const source={site:catalog.publisher,title,url:row.url,language:'ja',accessed};
  const citations=[];
  const cite=(title,url)=>citations.push({title,url,accessed});
  if(group==='as'){
    if(key==='as-467'){
      catalog.regions.push('冲绳');
      catalog.tags=['民族服饰',...tags];
    }
    catalog.line=title==='ピリカダニエル'?'Dear Daniel':'Hello Kitty';
    source.year=year;
  }else if(group==='qp'){
    cite('ご当地キューピー一覧サイト · 关于地方限定款','https://qpsuki.com/aboutqp/index');
    cite('S&S · コスチュームキューピー® 系列介绍','https://www.ss1962.co.jp/costume-qp/');
  }else if(part==='hina'){
    catalog.series='雛人形＆羽子板';
    catalog.sourceLabel='不二家 · 历年图录';
    source.url=family;
  }else if(part==='mini'){
    catalog.line='第1弾 世界のペコポコ人形';
    catalog.sourceLabel='flipper · 全套实拍';
    source.site='flipper';
    source.url='https://store.flipper-garage.com/items/21378949';
    cite('Teeny Weeny Club · ミニミニペコちゃん 第1弾',collector);
  }else{
    catalog.line='復刻版';
    source.site='Teeny Weeny Club';
    source.url=collector;
  }
  const result={
    id:'WW-CAT-'+key.toUpperCase(),title,record_type:'object',category:'图像',collection_id:'doll-catalogs',
    revision:1,status:'已整理',observations:[],culture:{text:culture},date_text:date,source,citations,
    museumObject:{topic:'dolls',dollKind:'costume',type:'地方服饰人偶',catalog,brand:catalog.brand,
      variant:variants[key],cultureBasis:part==='mini'||part==='reissue'?'据款名归类，原目录未单列文化区':undefined},
    media:photos.map(([originalUrl,width,height],i)=>({role:'source',title,originalUrl,width,height,
      path:'/assets/research/travel-dolls/catalog-'+key+(i?'-'+(i+1):'')+'.webp'}))
  };
  result.tagIds=['representation-2','ip-'+catalog.ip,...dollTags(result).map(t=>t.id)];
  return result;
}

// The packet identifies countries only. Keep comparative costume attributions separate.
function asahiRecord({no,title,region,culture,basis,tags,photos,reference}){
  const year='2010',url='https://ameblo.jp/junebear/entry-10463633326.html';
  const catalog={id:'asahi',country:'日本',publisher:'アサヒ飲料',ip:'kewpie',ipName:'丘比 Kewpie',
    series:'十六茶',line:'世界のおはよう',year,numberLabel:'包装编号',regions:[region],
    tags:['民族服饰',...tags],sourceLabel:'实物照片 · Mercari',url};
  const citations=[
    ['包装背面 · 全16款编号表','https://static.mercdn.net/item/detail/orig/photos/m44633773571_8.jpg?1788133607'],
    ['包装实拍 · Mercari','https://jp.mercari.com/item/m44633773571'],
    ['2010 年同期记录 · 世界のおはよう',url]
  ];
  if(photos[1][3]!==photos[0][3])citations.push(['第二张实拍 · Mercari',photos[1][3]]);
  if(reference)citations.push(['服饰比对 · '+reference[0],reference[1]]);
  const result={
    id:'WW-CAT-ASAHI-'+no,title,record_type:'object',category:'图像',collection_id:'doll-catalogs',
    revision:1,status:'已整理',observations:[],culture:{text:culture},date_text:year,
    source:{site:'Mercari',title,url:photos[0][3],language:'ja',accessed},
    citations:citations.map(([title,url])=>({title,url,accessed})),
    museumObject:{topic:'dolls',dollKind:'costume',type:'地方服饰人偶',catalog,model:'No.'+no,
      brand:'Rose O’Neill Kewpie',cultureBasis:'包装仅标国家。'+basis},
    media:photos.map(([originalUrl,width,height],i)=>({role:'source',title,originalUrl,width,height,
      path:'/assets/research/travel-dolls/catalog-asahi-'+no+(i?'-2':'')+'.webp'}))
  };
  result.tagIds=['representation-2','ip-kewpie',...dollTags(result).map(t=>t.id)];
  return result;
}

export function costumeMascots(){
  const records=rows.map(record).concat(asahi.map(asahiRecord));
  for(const r of records){
    const tags=r.museumObject.catalog.tags;
    r.related_ids=records.filter(other=>other!==r&&other.culture.text===r.culture.text&&
      other.museumObject.catalog.tags.some(tag=>tags.includes(tag))).map(other=>other.id);
  }
  return records;
}

import rows from './swedish-dolls.json' with {type:'json'};

const accessed='2026-12-30';
const license='https://creativecommons.org/licenses/by/3.0/';
const id=row=>'WW-SE-'+row.accession.replaceAll(' ','');
export function swedishDolls(){
  return rows.map(row=>{
    const {accession,original,spec,url,uri,title,photos,area,tags,order,maker,dimensions,purchase,photoScope,costume}=row;
    const dm=accession.startsWith('DM');
    const site=dm?'Dalarnas museum':'Vänersborgs museum';
    const site_id=dm?'dalarnas-museum':'vanersborgs-museum';
    const media=photos.map(([key,width,height,by],i)=>({
      title:accession,role:'source',width,height,path:'/assets/research/swedish-dolls/'+accession.replaceAll(' ','')+'-'+(i+1)+'.jpg',
      originalUrl:'https://ems.dimu.org/image/'+key+'?dimension=1200x1200',credit:[by,site,'CC BY 3.0'].filter(Boolean).join(' · ')
    }));
    const credits=[...new Set(photos.map(p=>p[3]).filter(Boolean))];
    const related=rows.filter(other=>row!==other&&other.area.at(-1)===area.at(-1)).map(id);
    if(area.at(-1)==='Rättvik')related.push('WW-GSM-39450');
    return {
      id:id(row),title,record_type:'object',category:'图像',collection_id:'swedish-dolls',revision:1,
      tagIds:['representation-2'],status:'已整理',observations:[],culture:{text:area.at(-1)},related_ids:related,
      museumObject:{topic:'dolls',type:'地方服饰人偶',dollKind:'costume',accession,original,nativeType:spec||undefined,
        regions:['瑞典'],culturePath:area,dressTags:['地方服饰',...tags],brand:row.brand,photographer:credits.join('、')||undefined,
        provenance:dm?undefined:'Vera Hanssons docksamling',maker,dimensions,purchase,photoScope,costume},
      media:order?order.map(i=>media[i]):media,
      source:{site,site_id,website_id:'digitaltmuseum',author:site,language:'sv',title:accession+' · '+original,
        url,accessed,license:'CC BY 3.0 · '+site},
      citations:[{title:accession+' · K-samsök · Beskrivning',author:site,url:uri,accessed},
        {title:'CC BY 3.0',url:license,accessed}]
    };
  });
}

const id='WW-EIV-15332',photo=id+'-PHOTO',site='ellis-island-vintage';
const source={
  url:'http://www.ellisislandvintage.com/product/15332/',
  title:'Multicolored Vest & Skirt Set | West Polissya, Ukraine',
  site_id:site,website_id:site,site:'Ellis Island Vintage',accessed:'2027-01-01',
  country:'乌克兰',regionLabel:'西波利西亚',regionHref:'#/region/world-804',
  license:'未核实转载许可，仅链接店方原图',language:'en'
};
const codes=['025a','011','015','012','013','014','017','009','018','025','023','020','021'];
const labels=['两件合照','马甲正面','马甲背面','前襟波带与纽扣','领口与袖窿包边','前腰横带','后腰横带','马甲内衬','裙子正面','裙子背面','腰扣与压褶','裙身彩带','平幅与彩带'];
const measurements=[
 ['肩宽',12.5],['腋下平宽',16],['衣长',15.25],['马甲腰围',27],['裙腰围',29],['裙长',25.75]
].map(([label,inches])=>({label,inches,cm:+(inches*2.54).toFixed(3)}));
const vest=['object-type-1-1','object-type-vest','feature-lining','feature-vertical-stripes'];
const skirt=['object-type-1-2','feature-3','feature-pressed-pleats'];
const members=[id,id+'-VEST',id+'-SKIRT'];
export function includePolissia(db){
  const found=new Set(db.records.map(r=>r.id));
  const common={collection_id:site,revision:1,place:'乌克兰，西波利西亚',date_text:'约 1930–1950 年',
    created_at:'2027-01-01T00:00:00Z',updated_at:'2027-01-01T00:00:00Z',
    media:[],observations:[],source,notes:'',category:'服装',status:'试作',photoId:photo,
    tagIds:['object-kind-1','feature-2','feature-stripes','feature-horizontal-stripes']};
  const rows=[
    {id:photo,title:'西波利西亚女装实物影像',names:[{lang:'en',text:source.title}],record_type:'object',category:'图像',photoId:null,
      status:'外链',related_ids:members,measurements,tags:[...vest,...skirt],
      externalPhotos:codes.map((code,i)=>({label:labels[i],url:'http://www.ellisislandvintage.com/wp-content/uploads/2018/06/0526-'+code+'.jpg'}))},
    {id,title:'西波利西亚彩带女装',record_type:'ensemble',related_ids:[photo,...members.slice(1)],measurements,tags:[...vest,...skirt]},
    {id:members[1],title:'蓝地波带短马甲',parent_id:id,record_type:'component',related_ids:[photo,id],measurements:measurements.slice(0,4),tags:vest},
    {id:members[2],title:'九道彩带蓝百褶裙',parent_id:id,record_type:'component',related_ids:[photo,id],measurements:measurements.slice(4),tags:skirt}
  ];
  for(const {tags,...row} of rows)if(!found.has(row.id)){
    db.records.push(structuredClone({...common,...row,tagIds:[...common.tagIds,...tags]}));
  }
}

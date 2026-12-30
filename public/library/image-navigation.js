export const imageLibraryHref='#/assets?type=images';
export const dollsHref=imageLibraryHref+'&topic=dolls';
export const paperDollsHref=imageLibraryHref+'&topic=paper-dolls';
// Site grouping only. Individual plate identifiers still address the two readers.
export const paperGroupId=id=>['elfchen','hans-lutz'].includes(id)?'elfchen-hans-lutz':id;
export const paperIpHref=id=>paperDollsHref+'&ip='+paperGroupId(id);
export const dollTopics=[
  {id:'paper-dolls',name:'纸偶',href:paperDollsHref},
  {id:'dolls',name:'人偶',href:dollsHref}
];
export const imageTopics=[
  {id:'tools',name:'工具',category:'spinning-wheels',label:'纺车'},
  {id:'paintings',name:'画作',category:'oil',label:'油画'}
].map(t=>({...t,href:imageLibraryHref+'&topic='+t.id}));
export const looseHref=imageLibraryHref+'&topic=loose';
export const illustrationsHref=imageLibraryHref+'&topic=illustrations';
export const illustrationSourceHref=origin=>illustrationsHref+'&origin='+encodeURIComponent(origin);
export const cardsHref=imageLibraryHref+'&topic=cards';
export const cardCategories=[
  {id:'playing',name:'卡牌',href:cardsHref+'&category=playing'},
  {id:'postcards',name:'明信片',href:cardsHref+'&category=postcards'}
];
export const fdcHref=imageLibraryHref+'&topic=first-day-covers';
export const stampsHref=imageLibraryHref+'&topic=stamps';
export const textileSamplesHref=imageLibraryHref+'&topic=textile-samples';
export const patternModelsHref=textileSamplesHref+'&purpose=model';
export const samplerTopics=[
  {id:'textile-samples',name:'绣织样本',href:textileSamplesHref}
];
// Earlier local edits may still use the former topic. Keep their original records intact.
export const isSampler=record=>['textile-samples','samplers'].includes(record?.museumObject?.topic);
export const isPatternModel=record=>record?.museumObject?.patternModel===true||record?.museumObject?.topic==='samplers';
export const samplerTopic=record=>isSampler(record)?samplerTopics[0]:undefined;
export const isDoll=record=>record?.museumObject?.topic==='dolls';

export function imageNavigation(active=imageLibraryHref,previews){
  const tabs=[[imageLibraryHref,'全部影像'],[illustrationsHref,'插图'],[stampsHref,'邮票'],[fdcHref,'首日封'],[cardsHref,'卡片'],[looseHref,'散张'],...[...imageTopics,...dollTopics,...samplerTopics].map(t=>[t.href,t.name])];
  if(previews)return '<nav class="image-tabs" aria-label="影像栏目"><span class="image-shelves">'+tabs.slice(1).map(([href,label])=>
    '<a href="'+href+'"><span aria-hidden="true">'+(previews.get(href)||'')+'</span>'+label+'</a>').join('')+
    '</span><a href="'+imageLibraryHref+'" aria-current="page">全部影像</a></nav>';
  return '<nav class="image-tabs" aria-label="影像栏目">'+tabs.map(([href,label])=>
    '<a href="'+href+'"'+(active===href?' aria-current="page"':'')+'>'+label+'</a>'
  ).join('')+'</nav>';
}

export function samplerPeople(record){
  return record.museumObject.people||'民族未注明';
}

export function samplerPlace(record){
  const object=record.museumObject;
  if(object.acquisitionPlace)return '采集地 '+object.acquisitionPlace;
  if(object.usePlace)return '使用地 '+object.usePlace;
  if(record.place)return (object.placeRole||'制作地')+' '+record.place;
  return record.culture?.text?'文化归属 '+record.culture.text:'';
}

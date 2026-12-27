export const imageLibraryHref='#/assets?type=images';
export const dollsHref=imageLibraryHref+'&topic=dolls';
export const paperDollsHref=imageLibraryHref+'&topic=paper-dolls';
export const paperIpHref=id=>paperDollsHref+'&ip='+id;
export const dollTopics=[
  {id:'paper-dolls',name:'纸偶',href:paperDollsHref},
  {id:'dolls',name:'人偶',href:dollsHref}
];
export const stampsHref=imageLibraryHref+'&topic=stamps';
export const samplersHref=imageLibraryHref+'&topic=samplers';
export const textileSamplesHref=imageLibraryHref+'&topic=textile-samples';
export const samplerTopics=[
  {id:'samplers',name:'母花',href:samplersHref},
  {id:'textile-samples',name:'绣织样本',href:textileSamplesHref}
];
export const samplerTopic=record=>samplerTopics.find(t=>t.id===record?.museumObject?.topic);
export const isSampler=record=>!!samplerTopic(record);
export const isDoll=record=>record?.museumObject?.topic==='dolls';

export function imageNavigation(active=imageLibraryHref){
  const tabs=[[imageLibraryHref,'全部影像'],[stampsHref,'邮票'],...[...dollTopics,...samplerTopics].map(t=>[t.href,t.name])];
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

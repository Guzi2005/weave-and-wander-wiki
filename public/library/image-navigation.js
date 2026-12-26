export const imageLibraryHref='#/assets?type=images';
export const dollsHref=imageLibraryHref+'&topic=dolls';
export const paperDollsHref=imageLibraryHref+'&topic=paper-dolls';
export const dollTopics=[
  {id:'paper-dolls',name:'纸偶',href:paperDollsHref},
  {id:'dolls',name:'人偶',href:dollsHref}
];
export const stampsHref=imageLibraryHref+'&topic=stamps';
export const samplersHref=imageLibraryHref+'&topic=samplers';
export const isSampler=record=>record?.museumObject?.topic==='samplers';
export const isDoll=record=>record?.museumObject?.topic==='dolls';

export function imageNavigation(active=imageLibraryHref){
  const tabs=[[imageLibraryHref,'全部影像'],[stampsHref,'邮票'],...dollTopics.map(t=>[t.href,t.name]),[samplersHref,'母花']];
  return '<nav class="image-tabs" aria-label="影像栏目">'+tabs.map(([href,label])=>
    '<a href="'+href+'"'+(active===href?' aria-current="page"':'')+'>'+label+'</a>'
  ).join('')+'</nav>';
}

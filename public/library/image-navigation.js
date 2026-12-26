export const imageLibraryHref='#/assets?type=images';
export const dollsHref=imageLibraryHref+'&topic=dolls';
export const stampsHref=imageLibraryHref+'&topic=stamps';

export function imageNavigation(active=imageLibraryHref){
  const tabs=[[imageLibraryHref,'全部影像'],[stampsHref,'民族服饰邮票'],[dollsHref,'人偶']];
  return '<nav class="image-tabs" aria-label="影像栏目">'+tabs.map(([href,label])=>
    '<a href="'+href+'"'+(active===href?' aria-current="page"':'')+'>'+label+'</a>'
  ).join('')+'</nav>';
}

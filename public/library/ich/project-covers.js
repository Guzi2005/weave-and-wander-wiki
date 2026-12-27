import china from './project-images.json' with {type:'json'};
import world from './world-covers.json' with {type:'json'};

// Keep the two ID namespaces distinct, including UNESCO's leading zeroes.
export function projectCover(href){
  const match=/^#\/research\/techniques\/(china|element)\/(\d+)(?:[?#]|$)/.exec(href);
  if(!match)return;
  const [,catalog,id]=match;
  if(catalog==='china')return china[id]?.src;
  return world[id] && '/assets/ich-photos/images/'+world[id].id+'.webp';
}

export function projectThumbnail(href){
  const src=projectCover(href);
  if(!src)return '';
  const credit=href.includes('/element/')?world[href.split('/').pop()]?.credit:china[href.split('/').pop()]?.credit;
  const title=credit?' title="'+credit.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')+'"':'';
  return '<img src="'+src+'" alt="" loading="lazy" decoding="async"'+title+'>';
}

export const scotlandHref='#/region/world-826/adm1/gb-sct';
export const places=[
  ['western-isles','外赫布里底群岛','', 'https://www.cne-siar.gov.uk/'],
  ['Lewis','刘易斯岛','western-isles','https://www.cne-siar.gov.uk/sites/default/files/2025-01/CnES_Gaelic_Language_Plan_2023-2028.pdf#page=5'],
  ['moray','马里','','https://www.nts.org.uk/visit/places/brodie-castle/'],
  ['Brodie','布罗迪','moray','https://www.nts.org.uk/visit/places/brodie-castle/'],
  ['angus','安格斯','','https://www.angus.gov.uk/all_about_angus'],
  ['Montrose','蒙特罗斯','angus','https://www.angus.gov.uk/all_about_angus'],
  ['argyll-bute','阿盖尔与比特','','https://www.argyll-bute.gov.uk/my-community/community-councillors'],
  ['Appin','阿平','argyll-bute','https://www.argyll-bute.gov.uk/my-community/community-councillors'],
  ['Atholl','阿索尔（历史地域）','','https://en.wikipedia.org/wiki/Atholl']
].map(([key,name,parent,url])=>({key,name,parent,url,href:scotlandHref+'?place='+key}));
export function placeTrail(key){
  const item=places.find(p=>p.key===key);
  return item?[...placeTrail(item.parent),item]:[{href:scotlandHref,name:'苏格兰'}];
}
export function scottishTags(key){
  return '<div class="mp-asset-links">'+placeTrail(key).map(p=>`<a class="ap-bookmark-tag" href="${p.href}">${p.name}</a>`).join('')+'</div>';
}

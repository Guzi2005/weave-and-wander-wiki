import {equalEarthPoint as atlasPoint} from './atlas-projection.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export function equalEarthPoint(latDeg, lonDeg) {
  return atlasPoint([lonDeg, latDeg]);
}

export function formatCoordinates(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
  const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
  const lngStr = `${Math.abs(lng).toFixed(2)}°${lng >= 0 ? 'E' : 'W'}`;
  return `${latStr}, ${lngStr}`;
}

// 北向街区图以 WGS84 坐标为中心。没有本地底图的新增地点仍可打开精确坐标。
const tallinn='59.438691,24.746261';
const frankivsk='48.923756,24.70905';
const gamma='51.10774,16.97038';
const petersburg='59.93806,30.33444';
const berlin='52.455604,13.292651';
const museumMaps=['35.71864,139.73126','54.687222,25.289167','44.4247142,26.0998104','44.4800285,26.0697898','56.205033,24.753207','54.899894,23.912','54.866417,24.201076','49.8253737,34.5231653','49.81417,20.11751','22.76069,121.09136','59.93872,30.33231','62.06775,35.22346'];
const swedishMaps=['58.746334,17.013779','60.605833,15.627222','58.37972,12.32917','60.87222,15.11556','57.706389,11.963333'];
const catalogMaps=['40.832721,-73.945716','27.87523,102.252964',"35.18222,-83.37961", "41.50889,-81.61167", "44.9425,-93.09861", "43.053123,141.496845", "51.49667,-0.17194", "40.7847,-73.9581", "-41.2906,174.7819", "30.225,120.1472", "35.724497,140.219081", "41.03181,28.97519", "38.8887,-77.0046", "37.865,112.5264", "35.755972,139.7206", "-36.86028,174.77778", "52.16920168,4.48281034"];
const streetMaps = new Set([...catalogMaps,'54.680716,25.289852','54.8967,23.8856',...swedishMaps,'57.31667,12.56667','57.725351,12.935049',...museumMaps,gamma,frankivsk,berlin,petersburg,
  '55.92757,23.31558',
  '55.31539,25.55506','54.90028,23.91194',
  '55.28667,23.97889','55.2525,22.28417','55.527002,25.09783',
  '60.1749,24.9294','58.395645,26.745595','47.5115,19.0814','57.94306,27.65083',
  '57.81,27.44278','57.88194,27.785','57.58333,26.53333',
  '56.95099,24.10124','56.99415,24.26871','56.289497,26.725742',
  '35.7189,139.7764','35.68028,139.708139','48.207669,16.381369','53.551111,10.009444',
  '40.77944,-73.96311', '-37.795558,144.966636',
  tallinn, '37.933,23.7', '40.633,22.067', '40.74721,-73.99498', '34.0458857,-118.5648608',
  '39.91743,116.39078', '35.0088,135.7544', '40.6712,-73.9636', '-33.8744,151.2133',
  '31.206218,121.410545', '26.651213,106.639051', '31.232619,121.466619', '-15.4758,145.2471',
]);

// This overview stays in the article rail even when the body has a street map.
export function institutionLocator(el,entry){
  const {regionId,coordinates}=entry;
  const country=/^\d{6}$/.test(regionId)?'world-156':regionId.split('/')[0];
  const name=entry.sidebarMap||entry.place||entry.country||entry.title;
  const link=el('a',{href:'#/region/'+regionId},[el('span',{text:name})]);
  const credit=el('figcaption',{},[el('a',{href:'https://www.naturalearthdata.com/downloads/10m-cultural-vectors/',text:'Natural Earth 5.1.1',target:'_blank',rel:'noopener'})]);
  const figure=el('figure',{class:'national-location institution-locator','aria-label':'机构所在地'},[link,credit]);
  const lat=coordinates?.lat,lng=coordinates?.lng;
  const point=Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180?[lng,lat]:null;
  import('./map-information.js').then(({installMapInfo})=>installMapInfo(figure));
  import('./doll-locator.js').then(({drawDollLocator})=>drawDollLocator(figure,country,{point}))
    .catch(()=>{ /* Retain the region link if the basemap is unavailable. */ });
  return figure;
}

export function entryLocationMapHTML({ kind, regionId, coordinates, place, address, showHostLocation } = {}) {
  if (kind === 'websites' && !showHostLocation) return '';
  const lat = Number(coordinates?.lat);
  const lng = Number(coordinates?.lng);
  if (!regionId || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>90 || Math.abs(lng)>180) return '';
  const code = /^\d{6}$/.test(regionId) ? '156' : String(regionId).replace(/^world-/, '');
  const label = coordinates.label || place || address || formatCoordinates(lat, lng);
  const key = lat + ',' + lng;
  const href = coordinates.approximate?`https://www.openstreetmap.org/#map=16/${lat}/${lng}`:`https://www.openstreetmap.org/?mlat=${lat}&amp;mlon=${lng}#map=16/${lat}/${lng}`;
  const map = streetMaps.has(key) ? `
      <a class="entry-location-canvas" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="在 OpenStreetMap 中查看${esc(label)}">
        <img loading="lazy" src="/assets/research/locations/${key}.webp" alt="${esc(label)}周边街区图">
        ${coordinates.approximate?'<small>'+esc(label)+'</small>':'<span class="entry-map-pin">'+esc(label)+'</span>'}
      </a>
      <small class="entry-map-credit">${[tallinn,frankivsk,gamma,berlin,petersburg,...museumMaps].includes(key)?'':'<a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a> · '}<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></small>` : '';
  return `<section class="entry-location-map" data-toc-title="地理位置" aria-label="地理位置地图">
    <h2>地理位置</h2>
    <figure class="entry-location-figure" data-entry-map-region="${esc(code)}">
      ${map}
      <figcaption>
        <a class="entry-location-place" href="#/region/${esc(regionId)}">${esc(address || place || label)}</a>
        <a class="entry-location-coords" href="${href}" target="_blank" rel="noopener noreferrer">${formatCoordinates(lat, lng)} ↗</a>
      </figcaption>
    </figure>
  </section>`;
}

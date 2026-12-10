import { loadWorldMapData, topologyGeometryPath } from './world-map.js';

const NS = 'http://www.w3.org/2000/svg';
const MERIDIAN = 15;
const A1 = 1.340264;
const A2 = -0.081106;
const A3 = 0.000893;
const A4 = 0.003796;
const M = Math.sqrt(3) / 2;

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export function equalEarthPoint(latDeg, lonDeg) {
  const seam = MERIDIAN - 180;
  const relLon = lonDeg >= seam ? lonDeg - MERIDIAN : lonDeg + 360 - MERIDIAN;
  const lon = (relLon * Math.PI) / 180;
  const lat = (latDeg * Math.PI) / 180;
  const theta = Math.asin(M * Math.sin(lat));
  const t2 = theta * theta;
  const t6 = t2 * t2 * t2;
  const x = (lon * Math.cos(theta)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)));
  const y = theta * (A1 + A2 * t2 + t6 * (A3 + A4 * t2));
  return [500 + 180 * x, 280 + 180 * y];
}

export function formatCoordinates(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
  const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
  const lngStr = `${Math.abs(lng).toFixed(2)}°${lng >= 0 ? 'E' : 'W'}`;
  return `${latStr}, ${lngStr}`;
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function polygonBoxes(topology, geometry) {
  const polys = geometry?.type === 'Polygon'
    ? [geometry.arcs]
    : geometry?.type === 'MultiPolygon'
      ? geometry.arcs
      : [];
  return polys.map((rings, index) => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const ring of rings) {
      for (const ref of ring) {
        const arc = topology.arcs[ref < 0 ? ~ref : ref];
        if (!arc) continue;
        for (const [x, y] of arc) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    const w = Math.max(0, maxX - minX);
    const h = Math.max(0, maxY - minY);
    return { index, minX, minY, maxX, maxY, area: w * h };
  });
}

function primaryFocusBounds(boxes, target) {
  const sorted = [...boxes].filter(b => Number.isFinite(b.minX)).sort((a, b) => b.area - a.area);
  if (!sorted.length) return null;
  const anchor = sorted[0];
  const reach = Math.max(anchor.maxX - anchor.minX, anchor.maxY - anchor.minY, 8) * 0.45;
  let minX = anchor.minX, minY = anchor.minY, maxX = anchor.maxX, maxY = anchor.maxY;
  for (const b of sorted.slice(1)) {
    const nearAnchor = b.maxX >= anchor.minX - reach && b.minX <= anchor.maxX + reach
      && b.maxY >= anchor.minY - reach && b.minY <= anchor.maxY + reach;
    const nearTarget = target && target[0] >= b.minX - 6 && target[0] <= b.maxX + 6
      && target[1] >= b.minY - 6 && target[1] <= b.maxY + 6;
    if (nearAnchor || nearTarget) {
      if (b.minX < minX) minX = b.minX;
      if (b.minY < minY) minY = b.minY;
      if (b.maxX > maxX) maxX = b.maxX;
      if (b.maxY > maxY) maxY = b.maxY;
    }
  }
  if (target) {
    if (target[0] < minX) minX = target[0];
    if (target[1] < minY) minY = target[1];
    if (target[0] > maxX) maxX = target[0];
    if (target[1] > maxY) maxY = target[1];
  }
  return { minX, minY, maxX, maxY };
}

export function entryLocationMapHTML({ regionId, coordinates, place, address } = {}) {
  const lat = Number(coordinates?.lat);
  const lng = Number(coordinates?.lng);
  if (!regionId || !Number.isFinite(lat) || !Number.isFinite(lng)) return '';
  // 国内省级条目沿用六位行政区划码，世界底图按联合国 M49 国家码索引。
  const domestic = /^\d{6}$/.test(regionId);
  const code = domestic ? '156' : String(regionId).replace(/^world-/, '');
  const label = coordinates.label || place || '';
  const coordText = formatCoordinates(lat, lng);
  return `<section class="entry-location-map" data-toc-title="地理位置" aria-label="地理位置地图">
    <h2>地理位置</h2>
    <figure class="entry-location-figure" data-entry-map-region="${esc(code)}" data-entry-map-lat="${esc(lat)}" data-entry-map-lng="${esc(lng)}" data-entry-map-label="${esc(label)}">
      <div class="entry-location-canvas" role="status">正在加载地理位置地图…</div>
      <figcaption>
        <span class="entry-location-place">${esc(address || place || label)}</span>
        <span class="entry-location-coords">${esc(coordText)}</span>
        <a href="#/region/${esc(domestic ? regionId : `world-${code}`)}">查看所属地区条目 →</a>
      </figcaption>
    </figure>
  </section>`;
}

export function mountEntryLocationMaps(root) {
  if (!root) return;
  const figures = [...root.querySelectorAll('.entry-location-figure[data-entry-map-region]')];
  if (!figures.length) return;
  loadWorldMapData('detail').then(({ topology, data }) => {
    const countries = topology.objects?.['分国设色无底色']?.geometries || [];
    const contexts = topology.objects?.['地理背景']?.geometries || [];
    for (const figure of figures) {
      if (!figure.isConnected) continue;
      const canvas = figure.querySelector('.entry-location-canvas');
      if (!canvas) continue;
      const code = figure.dataset.entryMapRegion;
      const lat = Number(figure.dataset.entryMapLat);
      const lng = Number(figure.dataset.entryMapLng);
      const label = figure.dataset.entryMapLabel || '';
      const row = data.countries.find(c => c.m49Codes.includes(code));
      if (!row || !Number.isFinite(lat) || !Number.isFinite(lng)) {
        canvas.textContent = '暂无匹配的地区边界数据';
        continue;
      }
      const targetFeature = countries[row.featureIndex];
      const pt = equalEarthPoint(lat, lng);
      const boxes = polygonBoxes(topology, targetFeature);
      const box = primaryFocusBounds(boxes, pt);
      if (!box) {
        canvas.textContent = '无法计算地图视图范围';
        continue;
      }

      const width = 560;
      const height = 340;
      const spanX = Math.max(8, box.maxX - box.minX);
      const spanY = Math.max(6, box.maxY - box.minY);
      const pad = Math.max(spanX, spanY) * 0.16;
      const minX = box.minX - pad;
      const maxX = box.maxX + pad;
      const minY = box.minY - pad;
      const maxY = box.maxY + pad;
      const scale = Math.min((width - 28) / (maxX - minX), (height - 28) / (maxY - minY));
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      const project = ([tx, ty]) => [width / 2 + (tx - midX) * scale, height / 2 + (midY - ty) * scale];

      const viewTopoBox = {
        minX: midX - (width / 2) / scale - 10,
        maxX: midX + (width / 2) / scale + 10,
        minY: midY - (height / 2) / scale - 10,
        maxY: midY + (height / 2) / scale + 10,
      };
      const overlaps = b => b.maxX >= viewTopoBox.minX && b.minX <= viewTopoBox.maxX
        && b.maxY >= viewTopoBox.minY && b.minY <= viewTopoBox.maxY;

      const svg = svgEl('svg', {
        class: 'entry-location-svg',
        viewBox: `0 0 ${width} ${height}`,
        role: 'img',
        'aria-label': `${row.name}${label ? ' · ' + label : ''}定位图`,
      });
      svg.append(svgEl('rect', { x: 0, y: 0, width, height, class: 'entry-map-sea' }));

      const neighborLayer = svgEl('g', { class: 'entry-map-neighbors', 'aria-hidden': 'true' });
      for (const g of contexts) {
        const d = topologyGeometryPath(topology, g, project);
        if (d) neighborLayer.append(svgEl('path', { d, 'fill-rule': 'evenodd' }));
      }
      for (let i = 0; i < countries.length; i++) {
        if (i === row.featureIndex) continue;
        const geom = countries[i];
        const bList = polygonBoxes(topology, geom);
        if (!bList.some(overlaps)) continue;
        const d = topologyGeometryPath(topology, geom, project);
        if (d) neighborLayer.append(svgEl('path', { d, 'fill-rule': 'evenodd' }));
      }
      svg.append(neighborLayer);

      const link = svgEl('a', {
        href: `#/region/world-${row.m49Code}`,
        class: 'entry-map-country',
        'aria-label': `${row.name}（点击打开地区条目）`,
      });
      const targetD = topologyGeometryPath(topology, targetFeature, project);
      if (targetD) link.append(svgEl('path', { d: targetD, 'fill-rule': 'evenodd' }));
      svg.append(link);

      const [px, py] = project(pt);
      const pin = svgEl('g', { class: 'entry-map-pin', transform: `translate(${px.toFixed(2)} ${py.toFixed(2)})` });
      pin.append(svgEl('circle', { r: 10.5, class: 'entry-map-pin-halo' }));
      pin.append(svgEl('circle', { r: 4.5, class: 'entry-map-pin-dot' }));
      if (label) {
        const alignRight = px > width * 0.64;
        const text = svgEl('text', {
          x: alignRight ? -10 : 10,
          y: py < 26 ? 16 : 4,
          'text-anchor': alignRight ? 'end' : 'start',
          class: 'entry-map-pin-label',
        });
        text.textContent = label;
        pin.append(text);
      }
      svg.append(pin);

      canvas.removeAttribute('role');
      canvas.replaceChildren(svg);
    }
  }).catch(() => {
    for (const figure of figures) {
      if (!figure.isConnected) continue;
      const canvas = figure.querySelector('.entry-location-canvas');
      if (canvas) canvas.textContent = '地理位置地图暂不可用';
    }
  });
}

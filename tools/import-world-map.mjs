import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = path.join(root, 'public', 'library');
const mnrUrl = 'http://bzdt.ch.mnr.gov.cn/data/topodata/worldtopo_h.json';
const m49Url = 'https://unstats.un.org/unsd/methodology/m49/overview/';
const requiredLayers = [
  '分国设色无底色', '已定国界', '未定国界', '地区界',
  '停火线、军事分界线', '克什米尔地区', '英国阿根廷争议地区',
];
const aliases = new Map([
  ['玻利维亚', ['068']], ['查戈斯群岛(英)', ['086']], ['法属南部领地', ['260']],
  ['梵蒂冈', ['336']], ['韩国', ['410']], ['老挝', ['418']],
  ['马尔维纳斯群岛(英称福克兰群岛)(阿根、英争议)', ['238']],
  ['南乔治亚岛和南桑威奇群岛', ['239']], ['坦桑尼亚', ['834']],
  ['委内瑞拉', ['862']], ['叙利亚', ['760']], ['伊朗', ['364']],
  ['以色列/巴勒斯坦', ['376', '275']], ['英国', ['826']], ['文莱', ['096']],
  ['美国', ['840']], ['朝鲜', ['408']], ['库拉索荷（荷）', ['531']],
  ['中华人民共和国', ['156']],
]);

const sourcePath = process.argv[2];
let sourceTopology;
if (sourcePath) sourceTopology = JSON.parse(await readFile(sourcePath, 'utf8'));
else {
  const response = await fetch(mnrUrl);
  if (!response.ok) throw new Error(`MNR map download failed: ${response.status}`);
  sourceTopology = await response.json();
}
if (sourceTopology.type !== 'Topology' || !Array.isArray(sourceTopology.arcs)) {
  throw new Error('MNR map data is not a TopoJSON topology');
}

const m49Response = await fetch(m49Url);
if (!m49Response.ok) throw new Error(`UN M49 download failed: ${m49Response.status}`);
const m49Html = await m49Response.text();
const chineseStart = m49Html.indexOf('id="CHN_Overview"');
const russianStart = m49Html.indexOf('id="RUS_Overview"', chineseStart + 1);
if (chineseStart < 0 || russianStart < 0) throw new Error('UN M49 Chinese table was not found');
const chineseTable = m49Html.slice(chineseStart, russianStart);
const cleanCell = value => value.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
const m49Rows = [...chineseTable.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
  .map(([, row]) => [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(([, cell]) => cleanCell(cell)))
  .filter(cells => cells.length >= 12 && /^\d{3}$/.test(cells[9]))
  .map(cells => ({
    globalCode: cells[0], globalName: cells[1],
    regionCode: cells[2], regionName: cells[3],
    subRegionCode: cells[4], subRegionName: cells[5],
    intermediateRegionCode: cells[6] || null,
    intermediateRegionName: cells[7] || null,
    name: cells[8], m49Code: cells[9], isoAlpha2: cells[10], isoAlpha3: cells[11],
  }));
if (m49Rows.length < 240) throw new Error(`Unexpectedly small UN M49 table (${m49Rows.length} rows)`);

const normalize = value => value.normalize('NFKC').replace(/[（(].*?[）)]/g, '').replace(/[·・\s]/g, '').replace(/共和国|王国|联邦|国家/g, '');
const byName = new Map(m49Rows.map(row => [normalize(row.name), row]));
const byCode = new Map(m49Rows.map(row => [row.m49Code, row]));
const countryObject = sourceTopology.objects['分国设色无底色'];
if (!countryObject || !Array.isArray(countryObject.geometries)) throw new Error('MNR country polygon layer is missing');
const unresolved = [];
const countryMatches = [];
for (let index = 0; index < countryObject.geometries.length; index++) {
  const name = countryObject.geometries[index].properties?.FCNAME;
  const aliasCodes = aliases.get(name);
  const m49Codes = aliasCodes || [byName.get(normalize(name))?.m49Code].filter(Boolean);
  const m49 = byCode.get(m49Codes[0]);
  if (!m49 || m49Codes.some(code => !byCode.has(code))) unresolved.push(name);
  else countryMatches.push({name, m49Code: m49.m49Code, m49Codes, isoAlpha2: m49.isoAlpha2, isoAlpha3: m49.isoAlpha3, regionCode: m49.regionCode, regionName: m49.regionName, subRegionCode: m49.subRegionCode, subRegionName: m49.subRegionName, intermediateRegionCode: m49.intermediateRegionCode, intermediateRegionName: m49.intermediateRegionName, featureIndex: index});
}
if (unresolved.length) throw new Error(`MNR labels missing from M49 crosswalk: ${[...new Set(unresolved)].join('、')}`);

const objects = {};
const usedArcs = new Set();
for (const name of requiredLayers) {
  const object = sourceTopology.objects[name];
  if (!object) throw new Error(`MNR map layer is missing: ${name}`);
  objects[name] = object;
  for (const geometry of object.geometries || []) {
    const visit = value => {
      if (Array.isArray(value)) for (const child of value) visit(child);
      else if (Number.isInteger(value)) usedArcs.add(value < 0 ? ~value : value);
    };
    visit(geometry.arcs);
  }
}
const oldArcIds = [...usedArcs].sort((a, b) => a - b);
const remapArc = reference => {
  if (Array.isArray(reference)) return reference.map(remapArc);
  if (!Number.isInteger(reference)) return reference;
  const oldIndex = reference < 0 ? ~reference : reference;
  const newIndex = oldArcIds.indexOf(oldIndex);
  if (newIndex < 0) throw new Error(`Missing referenced arc ${oldIndex}`);
  return reference < 0 ? ~newIndex : newIndex;
};
for (const object of Object.values(objects)) {
  for (const geometry of object.geometries || []) geometry.arcs = remapArc(geometry.arcs);
}
const topology = {type: 'Topology', bbox: sourceTopology.bbox, objects, arcs: oldArcIds.map(id => sourceTopology.arcs[id])};
const data = {
  schema: 'ww-world-m49-v1',
  source: {naturalEarth: 'https://www.naturalearthdata.com/downloads/10m-cultural-vectors/', mnr: mnrUrl, m49: m49Url, note: 'Natural Earth 5.1.1 country polygons (China POV) and boundaries at 1:10 million, with French overseas map units. Alternate geometry from MNR at 1:100 million; UN Statistical M49 country/area identifiers and region hierarchy.'},
  countries: countryMatches.sort((a, b) => a.regionCode.localeCompare(b.regionCode) || a.subRegionCode.localeCompare(b.subRegionCode) || a.name.localeCompare(b.name)),
  regions: [...new Map(m49Rows.map(row => [row.regionCode, {code: row.regionCode, name: row.regionName}])).values()],
  subRegions: [...new Map(m49Rows.map(row => [row.subRegionCode, {code: row.subRegionCode, name: row.subRegionName, regionCode: row.regionCode}])).values()],
  intermediateRegions: [...new Map(m49Rows.filter(row => row.intermediateRegionCode).map(row => [row.intermediateRegionCode, {code: row.intermediateRegionCode, name: row.intermediateRegionName, subRegionCode: row.subRegionCode}])).values()],
};
await mkdir(outputDir, {recursive: true});
await writeFile(path.join(outputDir, 'world-map.topo.json'), JSON.stringify(topology));
await writeFile(path.join(outputDir, 'world-m49.json'), JSON.stringify(data, null, 2) + '\n');
console.log(`Generated ${countryMatches.length} M49 countries; ${oldArcIds.length} arcs; ${m49Rows.length} M49 areas.`);

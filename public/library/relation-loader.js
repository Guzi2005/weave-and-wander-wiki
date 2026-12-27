import {connectCatalog} from './catalog-links.js';
import {illustrateEntries as illustrate} from './relation-art.js';
import {loadHeritageCatalog} from './ich/catalog-loader.js';
import {loadChinaCatalog} from './ich/china-catalog-loader.js';
import {loadEthnoRegions} from './ethno-regions.js';
import {buildRelations,relationRecords} from './relations.js';
import {connectAlbum} from './stickers/catalog.js';
import {loadKnowledgeBase} from './knowledge-base.js';

export async function loadRelationGraph(relations) {
  async function json(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error('关联资料加载失败');
    return response.json();
  }
  const [bootstrap,research,knowledge,heritage,china,ethnoRegions,edits] = await Promise.all([
    json('/api/library/bootstrap'),json('/api/research'),loadKnowledgeBase(),loadHeritageCatalog(),loadChinaCatalog(),
    loadEthnoRegions().catch(()=>null),json('/api/section-edits').catch(()=>[])
  ]);
  const graph=buildRelations(bootstrap,research.resources,knowledge,relations,heritage,china,ethnoRegions,illustrate,relationRecords(bootstrap,edits));
  connectAlbum(graph,edits);
  connectCatalog(graph,edits);
  return graph;
}

import {loadHeritageCatalog} from './ich/catalog-loader.js';
import {buildRelations} from './relations.js';
import {loadKnowledgeBase} from './knowledge-base.js';

export async function loadRelationGraph(relations) {
  async function json(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error('关联资料加载失败');
    return response.json();
  }
  const [bootstrap,research,knowledge,heritage] = await Promise.all([
    json('/api/library/bootstrap'),json('/api/research'),loadKnowledgeBase(),loadHeritageCatalog()
  ]);
  return buildRelations(bootstrap,research.resources,knowledge,relations,heritage);
}

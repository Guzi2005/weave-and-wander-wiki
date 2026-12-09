// 审计资料关系图的连通性：列出没有任何边的孤立节点，并按类型汇总。
// 用法：node tools/audit-relation-graph.mjs [--json]
// 依赖本地服务读真实记录，因此会临时起一个回环端口的只读预览服务。
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const port = 4400 + Math.floor(Math.random() * 400);
const base = `http://127.0.0.1:${port}`;

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input?.url ?? String(input);
  if (url.startsWith('file:')) {
    const body = await readFile(fileURLToPath(url), 'utf8');
    return new Response(body, { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (url.startsWith('/')) {
    const file = path.join(publicDir, decodeURIComponent(url.split('?')[0]));
    try {
      const body = await readFile(file, 'utf8');
      return new Response(body, { status: 200, headers: { 'content-type': 'application/json' } });
    } catch {
      return new Response('{}', { status: 404 });
    }
  }
  return realFetch(input, init);
};

function waitForServer(child) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('预览服务启动超时')), 20000);
    child.stdout.on('data', chunk => {
      if (String(chunk).includes('本地档案已启动')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.on('exit', code => {
      clearTimeout(timer);
      reject(new Error('预览服务退出：' + code));
    });
  });
}

const child = spawn(process.execPath, [path.join(root, 'server.mjs'), '--port', String(port)], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });

try {
  await waitForServer(child);
  const { buildRelations } = await import('../public/library/relations.js');
  const { loadKnowledgeBase } = await import('../public/library/knowledge-base.js');
  const { loadHeritageCatalog } = await import('../public/library/ich/catalog-loader.js');
  const { loadChinaCatalog } = await import('../public/library/ich/china-catalog-loader.js');
  const { loadEthnoRegions } = await import('../public/library/ethno-regions.js');

  const [bootstrap, research, curated, knowledge, heritage, china, ethnoRegions] = await Promise.all([
    realFetch(base + '/api/library/bootstrap').then(r => r.json()),
    realFetch(base + '/api/research').then(r => r.json()),
    realFetch(base + '/api/relations').then(r => r.json()),
    loadKnowledgeBase(),
    loadHeritageCatalog(),
    loadChinaCatalog(),
    loadEthnoRegions().catch(() => null),
  ]);

  const graph = buildRelations(bootstrap, research.resources, knowledge, curated.relations, heritage, china, ethnoRegions);
  const nodes = [...graph.values()];
  const orphans = nodes.filter(n => !n.edges.length);
  const dangling = nodes.filter(n => n.edges.some(e => !graph.has(e.href)));

  // 连通分量：孤立节点是 size 1 的分量；成对但脱离主图的小分量同样是「连不上」的条目。
  const componentOf = new Map();
  const components = [];
  for (const node of nodes) {
    if (componentOf.has(node.href)) continue;
    const members = [];
    const queue = [node.href];
    componentOf.set(node.href, components.length);
    while (queue.length) {
      const href = queue.pop();
      members.push(href);
      for (const edge of graph.get(href).edges) {
        if (!graph.has(edge.href) || componentOf.has(edge.href)) continue;
        componentOf.set(edge.href, components.length);
        queue.push(edge.href);
      }
    }
    components.push(members);
  }
  components.sort((a, b) => b.length - a.length);
  const detached = components.slice(1).flat();

  const byKind = new Map();
  for (const n of orphans) byKind.set(n.kind, (byKind.get(n.kind) || 0) + 1);

  const prefixCount = new Map();
  for (const n of nodes) {
    const prefix = n.href.startsWith('#/asset/') ? '#/asset/*' : n.href.split('?')[0].split('/').slice(0, 3).join('/');
    prefixCount.set(prefix, (prefixCount.get(prefix) || 0) + 1);
  }

  const componentSummary = components.slice(1).map((members, index) => {
    const kinds = new Map();
    const edgeLabels = new Map();
    for (const href of members) {
      const n = graph.get(href);
      kinds.set(n.kind, (kinds.get(n.kind) || 0) + 1);
      for (const edge of n.edges) edgeLabels.set(edge.label, (edgeLabels.get(edge.label) || 0) + 1);
    }
    return {
      index: index + 1,
      size: members.length,
      kinds: Object.fromEntries(kinds),
      edgeLabels: Object.fromEntries([...edgeLabels].sort((a, b) => b[1] - a[1]).slice(0, 8)),
      sample: members.slice(0, 6).map(href => ({ kind: graph.get(href).kind, label: graph.get(href).label, href })),
    };
  });

  const report = {
    nodes: nodes.length,
    edges: nodes.reduce((sum, n) => sum + n.edges.length, 0) / 2,
    components: components.length,
    largestComponent: components[0]?.length ?? 0,
    orphans: orphans.map(n => ({ kind: n.kind, label: n.label, href: n.href })),
    orphanByKind: Object.fromEntries(byKind),
    detached: detached.map(href => {
      const n = graph.get(href);
      return { kind: n.kind, label: n.label, href, size: components[componentOf.get(href)].length };
    }),
    dangling: dangling.map(n => ({ kind: n.kind, label: n.label, href: n.href, missing: n.edges.filter(e => !graph.has(e.href)).map(e => e.href) })),
    components: componentSummary,
    hrefPrefixes: Object.fromEntries([...prefixCount].sort((a, b) => b[1] - a[1])),
  };

  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`节点 ${report.nodes} 个，无向边 ${report.edges} 条，孤立节点 ${orphans.length} 个，悬空边 ${dangling.length} 个`);
    console.log(`连通分量 ${report.components} 个，最大分量 ${report.largestComponent} 个节点，脱离主图 ${detached.length} 个节点`);
    if (orphans.length) {
      console.log('\n孤立节点按类型：');
      for (const [kind, count] of byKind) console.log(`  ${kind}: ${count}`);
      console.log('\n孤立节点明细：');
      for (const n of report.orphans) console.log(`  [${n.kind}] ${n.label}  ${n.href}`);
    }
    if (detached.length) {
      console.log('\n脱离主图的分量：');
      for (const c of componentSummary) {
        console.log(`  分量 ${c.index}：${c.size} 个节点`);
        console.log(`    类型：${Object.entries(c.kinds).map(([k, n]) => k + '×' + n).join('  ')}`);
        console.log(`    关系：${Object.entries(c.edgeLabels).map(([k, n]) => k + '×' + n).join('  ')}`);
        for (const s of c.sample) console.log(`    例：[${s.kind}] ${s.label}  ${s.href}`);
      }
    }
    if (dangling.length) {
      console.log('\n指向不存在节点的边：');
      for (const n of report.dangling) console.log(`  [${n.kind}] ${n.label}  ${n.href} → ${n.missing.join(', ')}`);
    }
    console.log('\n节点地址前缀分布：');
    for (const [prefix, count] of Object.entries(report.hrefPrefixes)) console.log(`  ${count}  ${prefix}`);
  }
} finally {
  child.kill();
}

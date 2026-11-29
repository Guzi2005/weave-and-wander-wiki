export const relationHref = focus => focus ? '#/relations?' + new URLSearchParams({focus}) : '#/relations';

export function mountRelationEntry(host, focus) {
  const section = document.createElement('section');
  section.className = 'wiki-related';
  const heading = document.createElement('h2');
  heading.textContent = '页面关联';
  const browse = document.createElement('a');
  browse.href = relationHref(focus);
  browse.textContent = '展开关系图 →';
  section.append(heading, browse);
  host.append(section);
  showLinks(section, focus);
}

async function showLinks(section, focus) {
  try {
    const response = await fetch('/api/relations');
    if (!response.ok || !section.isConnected) return;
    const {relations} = await response.json();
    const {loadRelationGraph} = await import('./relation-loader.js');
    const graph = await loadRelationGraph(relations);
    if (!section.isConnected) return;
    const edges = graph.get(focus)?.edges || [];
    const ordered = [...edges.filter(edge => edge.relation), ...edges.filter(edge => !edge.relation)];
    const list = document.createElement('ul');
    for (const edge of ordered.slice(0, 6)) {
      const other = graph.get(edge.href);
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = other.href;
      link.textContent = other.label;
      row.append(edge.label + ' · ', link);
      list.append(row);
    }
    if (list.children.length) section.append(list);
    if (edges.length > 6) section.querySelector('a').textContent = '查看全部 ' + edges.length + ' 个关联 →';
  } catch { /* The full map remains accessible for retry. */ }
}

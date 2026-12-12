import {bookLinkTitle} from './book-link-title.js';
export const relationHref = focus => focus ? '#/relations?' + new URLSearchParams({focus}) : '#/relations';

export function mountRelationEntry(host, focus, {exclude = []} = {}) {
  host.querySelector(':scope > .wiki-related')?.remove();
  const section = document.createElement('section');
  section.className = 'wiki-related';
  section.hidden = true;
  const heading = document.createElement('h2');
  heading.textContent = '页面关联';
  section.append(heading);
  host.append(section);
  showLinks(section, focus, exclude);
}

async function showLinks(section, focus, exclude) {
  try {
    const response = await fetch('/api/relations');
    if (!response.ok || !section.isConnected) return;
    const {relations} = await response.json();
    const {loadRelationGraph} = await import('./relation-loader.js');
    const graph = await loadRelationGraph(relations);
    if (!section.isConnected) return;
    const shown = new Set(exclude);
    for (const link of section.parentElement.querySelectorAll('.ap-detail-heading .mp-asset-links a[href]')) {
      shown.add(link.hash);
    }
    const edges = (graph.get(focus)?.edges || []).filter(edge => edge.label!=='所属栏目' && !shown.has(edge.href));
    const ordered = [...edges.filter(edge => edge.relation), ...edges.filter(edge => !edge.relation)];
    const list = document.createElement('ul');
    for (const edge of ordered.slice(0, 6)) {
      const other = graph.get(edge.href);
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = other.href;
      link.textContent = other.kind==='book'?bookLinkTitle(other.label):other.label;
      row.append(edge.label + ' · ', link);
      list.append(row);
    }
    if (list.children.length) {
      section.append(list);
      section.hidden = false;
    } else section.remove();
  } catch { /* Keep an unavailable related-pages section hidden. */ }
}

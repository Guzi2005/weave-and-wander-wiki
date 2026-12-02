export function bookLinkTitle(value) {
  const title = String(value ?? '').trim();
  return title.startsWith('《') && title.endsWith('》') ? title : '《' + title + '》';
}

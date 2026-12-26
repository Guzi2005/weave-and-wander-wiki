export function bookLinkTitle(value) {
  const title = String(value ?? '').trim();
  if (/\p{Script=Latin}/u.test(title) && !/\p{Script=Han}/u.test(title)) return title.replace(/^《(.+)》$/u, '$1');
  return title.startsWith('《') && title.endsWith('》') ? title : '《' + title + '》';
}

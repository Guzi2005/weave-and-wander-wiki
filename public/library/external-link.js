export function externalLinkMark(href, pageUrl = globalThis.location?.href || 'https://ww-wiki.fluorescentmice.fun/') {
  try {
    const destination = new URL(href, pageUrl);
    return ['http:', 'https:'].includes(destination.protocol) && destination.origin !== new URL(pageUrl).origin ? ' ↗' : '';
  } catch {
    return '';
  }
}

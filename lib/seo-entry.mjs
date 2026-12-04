const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

export function renderEntryHtml({origin, title, description, image, canonicalPath, hashTarget}) {
  const fullTitle = `${title} · W&W Wiki`;
  const desc = (description || `${title} — W&W Wiki 世界民族服饰构成语法资料条目。`).replace(/\s+/g, ' ').trim().slice(0, 180);
  const ogImage = image ? new URL(image, origin).href : `${origin}/assets/ww-logo.jpg`;
  const canonical = `${origin}${canonicalPath}`;
  const href = `/${hashTarget}`;
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:site_name" content="W&amp;W Wiki">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="ww-entry-target" content="${esc(hashTarget)}">
<noscript><meta http-equiv="refresh" content="0;url=${esc(href)}"></noscript>
<script defer src="/library/entry-redirect.js"></script>
</head>
<body>
<main>
<h1>${esc(title)}</h1>
<p>${esc(desc)}</p>
<p><a href="${esc(href)}">在 W&amp;W Wiki 中查看完整词条 →</a></p>
</main>
</body>
</html>`;
}

export function buildRobotsTxt(origin) {
  return `User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /admin-ai.html\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`;
}

export function buildSitemapXml(origin, recordIds, researchIds = []) {
  const urls = [
    `${origin}/`,
    ...recordIds.map(id => `${origin}/entry/${encodeURIComponent(id)}`),
    ...researchIds.map(id => `${origin}/research-entry/${encodeURIComponent(id)}`),
  ];
  const body = urls.map(u => `  <url><loc>${esc(u)}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

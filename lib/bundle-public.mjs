import {build} from 'esbuild';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

export async function bundlePublicPages(output, versionedLibrary, extraEntries=[]) {
  const urlOf = file => '/' + path.relative(output, file).split(path.sep).join('/');
  const canonicalAssetUrl = file => urlOf(file).replace('/' + versionedLibrary + '/', '/library/');
  const entries = [
    '/app.js',
    ...extraEntries,
    '/library/site-navigation.js',
    '/research.js',
    '/atlas.js',
    '/' + versionedLibrary + '/app-controller.js',
    '/' + versionedLibrary + '/global-search.js',
    '/' + versionedLibrary + '/home-wander.js',
  ];
  // Native dynamic imports stay lazy. Keep URL-based data and worker references
  // pointing to canonical /library/ paths so static assets do not need duplication.
  const plugin = {name:'site-paths', setup(builder) {
    builder.onResolve({filter:/.*/}, args => {
      if (!args.importer) return;
      const url = new URL(args.path,'https://wiki.invalid'+urlOf(args.importer));
      if (url.origin !== 'https://wiki.invalid') return {path:url.href,external:true};
      // The controller already uses Three and GLTFLoader for node previews.
      // Inline its viewer import so both use the same engine and renderer code.
      const sharedViewer=url.pathname==='/viewer.js' && urlOf(args.importer).endsWith('/asset-preview.js');
      if (args.kind === 'dynamic-import' && !sharedViewer) {
        const target = entries.includes(url.pathname) ? url.pathname.replace(/\.js$/,'.bundle.js') : url.pathname;
        return {path:target+url.search,external:true};
      }
      const targetPath = path.join(output, decodeURIComponent(url.pathname));
      if (url.pathname.startsWith('/' + versionedLibrary + '/') && !url.pathname.endsWith('.js')) {
        return {path: path.join(output, decodeURIComponent(url.pathname.replace('/' + versionedLibrary + '/', '/library/')))};
      }
      return {path: targetPath};
    });
    builder.onLoad({filter:/\.js$/}, async args => {
      let contents = await readFile(args.path,'utf8');
      if(urlOf(args.path)!=='/viewer.js')contents = contents.replaceAll('import.meta.url', `new URL(${JSON.stringify(canonicalAssetUrl(args.path))}, location.origin).href`);
      return {contents,loader:'js',resolveDir:path.dirname(args.path)};
    });
  }};
  for (const entry of entries) {
    await build({entryPoints:[path.join(output,entry)],outfile:path.join(output,entry.replace(/\.js$/,'.bundle.js')),
      bundle:true, format:'esm', minify:true, target:'es2022', plugins:[plugin]});
  }

  const stylePathPlugin = {name:'style-paths',setup(builder){
    builder.onResolve({filter:/.*/}, args=>{
      // Inline SVG filters belong to the document, never to the stylesheet URL.
      if (args.kind === 'url-token' && args.path.startsWith('#')) return {path:args.path,external:true};
      const url = new URL(args.path,'https://wiki.invalid'+(args.importer === '<stdin>' ? '/' : urlOf(args.importer)));
      if (args.kind === 'url-token' || url.origin !== 'https://wiki.invalid') return {path:url.origin === 'https://wiki.invalid' ? url.pathname+url.search+url.hash : url.href,external:true};
      return {path:path.join(output,decodeURIComponent(url.pathname))};
    });
  }};

  // Bundle entry-reading typography & regional font declarations separately for on-demand loading.
  await build({
    stdin:{contents:'@import "/library/article-reading.css";\n',loader:'css',resolveDir:output},
    outfile:path.join(output,'article-reading.bundle.css'),
    bundle:true,minify:true,plugins:[stylePathPlugin]
  });

  const htmlPath = path.join(output,'index.html');
  const html = await readFile(htmlPath,'utf8');
  // 启动层样式必须独立加载：主样式包整体失败时它仍要可用，所以既不打包也不移除。
  const isBootLink = link => /\/library\/boot\.css(?:\?|$)/.test(link[1]);
  const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].filter(link => !isBootLink(link));
  await build({stdin:{contents:links.map(link=>'@import '+JSON.stringify(link[1])+';').join('\n'),loader:'css',resolveDir:output},
    outfile:path.join(output,'wiki.bundle.css'),bundle:true,minify:true,plugins:[stylePathPlugin]});
  await writeFile(htmlPath,html
    .replace('<meta name="ww-public" content="true">', `<meta name="ww-public" content="true">\n<meta name="ww-reading-css" content="/article-reading.bundle.css?v=${versionedLibrary}">`)
    .replace(links[0][0],'<link rel="stylesheet" href="/wiki.bundle.css?v='+versionedLibrary+'">')
    .replace(/<link rel="stylesheet" href="(?!\/wiki\.bundle\.css|\/library\/boot\.css)[^"]+">\s*/g,'')
    .replace('src="/library/site-navigation.js?v=guide-fullscreen-1"','async src="/library/site-navigation.bundle.js?v='+versionedLibrary+'"')
    .replace('src="/app.js?', 'src="/app.bundle.js?'));
}

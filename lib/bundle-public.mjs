import {build} from 'esbuild';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

export async function bundlePublicPages(output, versionedLibrary) {
  const urlOf = file => '/' + path.relative(output,file).split(path.sep).join('/');
  const entries = ['/app.js','/library/site-navigation.js','/research.js','/atlas.js','/'+versionedLibrary+'/app-controller.js'];
  // Native dynamic imports stay lazy. Keep URL-based data and worker references
  // relative to their authoring module even after moving code into a bundle.
  const plugin = {name:'site-paths', setup(builder) {
    builder.onResolve({filter:/.*/}, args => {
      if (!args.importer) return;
      const url = new URL(args.path,'https://wiki.invalid'+urlOf(args.importer));
      if (url.origin !== 'https://wiki.invalid') return {path:url.href,external:true};
      if (args.kind === 'dynamic-import') {
        const target = entries.includes(url.pathname) ? url.pathname.replace(/\.js$/,'.bundle.js') : url.pathname;
        return {path:target+url.search,external:true};
      }
      return {path:path.join(output,decodeURIComponent(url.pathname))};
    });
    builder.onLoad({filter:/\.js$/}, async args => {
      let contents = await readFile(args.path,'utf8');
      contents = contents.replaceAll('import.meta.url', `new URL(${JSON.stringify(urlOf(args.path))}, location.origin).href`);
      return {contents,loader:'js',resolveDir:path.dirname(args.path)};
    });
  }};
  for (const entry of entries) {
    await build({entryPoints:[path.join(output,entry)],outfile:path.join(output,entry.replace(/\.js$/,'.bundle.js')),
      bundle:true, format:'esm', minify:true, target:'es2022', plugins:[plugin]});
  }

  const htmlPath = path.join(output,'index.html');
  const html = await readFile(htmlPath,'utf8');
  const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)];
  await build({stdin:{contents:links.map(link=>'@import '+JSON.stringify(link[1])+';').join('\n'),loader:'css',resolveDir:output},
    outfile:path.join(output,'wiki.bundle.css'),bundle:true,minify:true,plugins:[{name:'style-paths',setup(builder){
      builder.onResolve({filter:/.*/}, args=>{
        const url = new URL(args.path,'https://wiki.invalid'+(args.importer === '<stdin>' ? '/' : urlOf(args.importer)));
        if (args.kind === 'url-token' || url.origin !== 'https://wiki.invalid') return {path:url.origin === 'https://wiki.invalid' ? url.pathname+url.search+url.hash : url.href,external:true};
        return {path:path.join(output,decodeURIComponent(url.pathname))};
      });
    }}]});
  await writeFile(htmlPath,html.replace(links[0][0],'<link rel="stylesheet" href="/wiki.bundle.css?v='+versionedLibrary+'">')
    .replace(/<link rel="stylesheet" href="(?!\/wiki\.bundle\.css)[^"]+">\s*/g,'').replace('src="/library/site-navigation.js?v=guide-fullscreen-1"','async src="/library/site-navigation.bundle.js?v='+versionedLibrary+'"').replace('src="/app.js?', 'src="/app.bundle.js?'));
}

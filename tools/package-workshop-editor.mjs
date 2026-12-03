// Build the existing editor as an independent, static application. No local
// project bridge, credentials, server plugin, or host editor state is bundled.
import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const source=process.argv[2]||'D:/CodexWorkspace/papercut-editor';
const root=fileURLToPath(new URL('../',import.meta.url));
const destination=path.resolve(root,'public/experience/papercut');
if(destination!==path.join(root,'public','experience','papercut'))throw Error('Unexpected output directory');
const moduleAt=relative=>import(pathToFileURL(path.join(source,relative)).href);
const {build}=await moduleAt('node_modules/vite/dist/node/index.js');
const {default:react}=await moduleAt('node_modules/@vitejs/plugin-react/dist/index.js');
const {default:tailwind}=await moduleAt('node_modules/@tailwindcss/vite/dist/index.mjs');
const shelfBridge=await readFile(new URL('./workshop-papercut-bridge.jsx',import.meta.url),'utf8');
await build({root:source,configFile:false,envDir:false,plugins:[{name:'workshop-shelf-bridge',enforce:'pre',load(id){if(id.replaceAll('\\','/').endsWith('/src/components/GameAssetBridge.tsx'))return shelfBridge;}},react(),tailwind()],base:'/experience/papercut/',resolve:{alias:{'@':source}},build:{outDir:destination,emptyOutDir:true,rollupOptions:{external:['/experience/shelf-store.js']}}});
// Reuse the editor's SVG exporter for shelf previews, without bundling its preset gallery.
const {build:bundlePreview}=await moduleAt('node_modules/esbuild/lib/main.js');
await bundlePreview({
  stdin:{contents:"export {generateSvgMarkup} from './src/utils/svgExporter';",resolveDir:source},
  outfile:path.join(destination,'thumbnail-renderer.js'),format:'esm',bundle:true,minify:true,
  plugins:[{name:'thumbnail-exports',setup(builder){
    builder.onResolve({filter:/^\./},async args=>{
      if(args.pluginData)return;
      const resolved=await builder.resolve(args.path,{resolveDir:args.resolveDir,kind:args.kind,pluginData:true});
      return {...resolved,sideEffects:false};
    });
  }}]
});
const editorHtml=path.join(destination,'index.html');
await writeFile(editorHtml,(await readFile(editorHtml,'utf8')).replace('</head>','<link rel="stylesheet" href="/scrollbars.css">\n</head>'));
for(const name of await readdir(path.join(destination,'assets'))){if(!name.endsWith('.js'))continue;const file=path.join(destination,'assets',name);const js=await readFile(file,'utf8');await writeFile(file,js.replaceAll('百褶裙 · 参数与展开 ↗','百褶裙 · 参数与展开').replaceAll('/pleated-avatar/','/experience/papercut/pleated-avatar/'));}
const manifestFile=path.join(destination,'manifest.webmanifest');
const manifest=JSON.parse(await readFile(manifestFile,'utf8'));
manifest.id=manifest.scope='/experience/papercut/';manifest.start_url='/experience/papercut/index.html';
for(const icon of manifest.icons)icon.src='/experience/papercut'+icon.src;
await writeFile(manifestFile,JSON.stringify(manifest,null,2));
// The app defaults to the drawing workspace; its legacy workspaces remain
// optional, while the workshop's layered skirt app has its own data contract.
await writeFile(path.join(destination,'UPSTREAM.json'),JSON.stringify({source:'papercut-editor',revision:execFileSync('git',['-C',source,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),build:'tools/package-workshop-editor.mjs',integration:'Static standalone build; local project connector replaced by shared browser shelf; avatar and manifest paths scoped to application.'},null,2));

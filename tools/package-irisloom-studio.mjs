import {mkdtemp, mkdir, readFile, writeFile, copyFile, cp, symlink, unlink, rm, realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Build the local IrisVista workbench without loading its app config, backend, or environment.
const upstream = await realpath(process.argv[2] || 'D:/workspace/_docaudit/irisvista');
const source = relative => path.join(upstream, relative);
const destination = fileURLToPath(new URL('../public/experience/irisloom/studio/', import.meta.url));
const temp = await mkdtemp(path.join(tmpdir(), 'irisloom-workbench-'));
const dependencies = path.join(temp, 'node_modules');
const read = file => readFile(source(file), 'utf8');

function replaceSection(text, start, end, replacement = '') {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from + start.length);
  if (from < 0 || to < 0) throw Error('Cannot locate upstream section: ' + start);
  return text.slice(0, from) + replacement + text.slice(to);
}

try {
  let page = (await read('src/pages/PaletteMakerNew/PaletteMakerPage.tsx')).replaceAll('\r\n', '\n');
  page = page.replace(/^import .*from '(?:react-router-dom|.*SubmissionModal|.*lib\/supabase|.*contexts\/AuthContext)';\n/gm, '')
    .replace(/^  const (?:navigate|\{ user \}|handleGoBack) = .*\n/gm, '')
    .replace("from '../PaletteMaker/paletteTypes'", "from './paletteTypes'")
    .replace("from '@/src/utils/colorUtils'", "from './colorUtils'")
    .replace("from '@/src/lib/useIsMobile'", "from './useIsMobile'")
    .replace("'/real_tibetan_portrait.jpg'", "'./real_tibetan_portrait.jpg'");

  page = replaceSection(page, '  const [mode, setMode]', '  const [exportModalOpen');
  page = replaceSection(page, '  // ---- Volunteer mode handlers ----', '  // ---- File upload ----');
  page = replaceSection(page, '              {/* Mode Switcher */}', '              {/* File input */}', `
              <button onClick={() => {setImageSrc(DEMO_SAMPLE.url); setPaletteTitle(DEMO_SAMPLE.name + '配色');}}
                className="text-xs text-iris-brand">使用练习样例 · {DEMO_SAMPLE.name}</button>
`);

  const apply = `<button type="button" disabled={!stripes.length} onClick={() => {
            const selectedBands = stripes.filter(s => s.percent > 0);
            if (!selectedBands.length || selectedBands.length > 64) {
              triggerToast('请将当前列调整为 1–64 条有宽度的色带。'); return;
            }
            window.parent.postMessage({type:'ww-irisloom-apply', stripes:selectedBands.map(s => ({color:s.hex,weight:s.percent}))}, location.origin);
          }} className="rounded border border-iris-secondary px-3 py-2 text-xs disabled:opacity-40">应用当前列到纹样</button>`;
  page = replaceSection(page, '        <button onClick={handleGoBack}', '      </nav>', `
        <h1 className="font-bold tracking-widest">IRISLOOM</h1>
        ${apply}
`);
  page = replaceSection(page, '                {/* 一键上传 */}', '                {/* 下载海报 */}');
  page = replaceSection(page, '      {/* Submission Modal */}', '      {/* Export Modal');
  if (/supabase|SubmissionModal|useAuth\(|setVolunteer|useNavigate\(|\bnavigate\(|\bfetch\(/i.test(page)) {
    throw Error('Unexpected backend or navigation reference in adapted page');
  }
  await copyFile(new URL('../public/library/asset-color-source.js', import.meta.url), path.join(temp, 'asset-color-source.js'));
  page = "import {assetImagePath} from './asset-color-source.js';\n" + page.replace(
    'useState<string | null>(DEMO_SAMPLE.url)',
    "useState<string | null>(() => assetImagePath(new URLSearchParams(location.search).get('source')) || DEMO_SAMPLE.url)"
  );
  await writeFile(path.join(temp, 'Page.tsx'), page);
  for (const relative of ['src/utils/colorUtils.ts', 'src/pages/PaletteMaker/paletteTypes.ts',
    'src/pages/PaletteMakerNew/ExportModal.tsx', 'src/lib/useIsMobile.ts']) {
    await copyFile(source(relative), path.join(temp, path.basename(relative)));
  }

  const css = (await read('src/index.css')).replace(/^@import url\([^\n]*\);\r?\n/gm, '')
    .replace('@import "tailwindcss";', '@import "tailwindcss" source(none);\n@source "./Page.tsx";\n@source "./ExportModal.tsx";');
  await writeFile(path.join(temp, 'style.css'), css);
  await writeFile(path.join(temp, 'index.html'), '<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>IrisLoom · 色彩复刻工作台</title></head><body><div id="root"></div><script type="module" src="./main.tsx"></script></body></html>');
  await writeFile(path.join(temp, 'main.tsx'), "import {createRoot} from 'react-dom/client';\nimport {PaletteMakerPage} from './Page';\nimport './style.css';\ncreateRoot(document.getElementById('root')!).render(<PaletteMakerPage/>);");
  await mkdir(path.join(temp, 'public'));
  await copyFile(source('public/real_tibetan_portrait.jpg'), path.join(temp, 'public/real_tibetan_portrait.jpg'));
  await symlink(source('node_modules'), dependencies, process.platform === 'win32' ? 'junction' : 'dir');
  const moduleAt = relative => import(pathToFileURL(path.join(dependencies, relative)).href);
  const {build} = await moduleAt('vite/dist/node/index.js');
  const {default:tailwind} = await moduleAt('@tailwindcss/vite/dist/index.mjs');
  await build({root:temp, base:'./', configFile:false, envDir:false, esbuild:{jsx:'automatic'},
    plugins:[tailwind()], build:{modulePreload:{polyfill:false},rollupOptions:{output:{
      entryFileNames:'assets/studio.js', assetFileNames:'assets/[name][extname]'
    }}}});
  await cp(path.join(temp, 'dist'), destination, {recursive:true});
} finally {
  await unlink(dependencies).catch(error => {if(error.code !== 'ENOENT') throw error;});
  await rm(temp, {recursive:true, force:true});
}

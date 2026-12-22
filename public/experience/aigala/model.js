export const AIGALA_SCHEMA = 'ww-ethnic-pendant';
export const AIGALA_VERSION = 1;

export const DEANG_YARN_PALETTE = [
  { color: '#df1720', name: '朱红' },
  { color: '#c91042', name: '绛红' },
  { color: '#f05a1a', name: '炽橙' },
  { color: '#ff6e14', name: '橘橙' },
  { color: '#f7d017', name: '明黄' },
  { color: '#b7d922', name: '青柠' },
  { color: '#0c8c42', name: '翠绿' },
  { color: '#0c8370', name: '孔雀青' },
  { color: '#1299c2', name: '湖蓝' },
  { color: '#1626a8', name: '靛蓝' },
  { color: '#9444b8', name: '丁香紫' },
  { color: '#e31c79', name: '玫红' },
  { color: '#f4977d', name: '桃粉' },
  { color: '#f2ecd8', name: '象牙白' },
  { color: '#1e2024', name: '墨黑' },
  { color: '#d4b886', name: '竹木' },
  { color: '#fa006f', name: '品红' },
  { color: '#ff9112', name: '金橙' },
  { color: '#0050ee', name: '宝蓝' },
  { color: '#520995', name: '深紫' },
  { color: '#00af6a', name: '碧绿' },
  { color: '#f8faff', name: '雪白' },
  { color: '#090810', name: '乌黑' },
];

export const BEAD_RAMPS = {
  glass:['#214258','#39899d','#a6edf2','#e6fcff'], jade:['#375c4b','#85ad86','#cde3b5','#edf6da'],
  wood:['#512c20','#ad6647','#dda071','#edc08f'], ceramic:['#6d312a','#c06040','#ea9b6b','#ffcca0'],
  pearl:['#85778a','#c4b4ae','#fff0da','#fffcf8'], gold:['#774317','#b47a2a','#fff0af','#ffdb78'],
  silver:['#434959','#9da4b1','#f4faff','#c1ccdf'],
};

export const BEAD_MATERIALS = {
  glass: { label: '琉璃珠', roughness: 0.16, metalness: 0.05, clearcoat: 0.7 },
  jade: { label: '润玉珠', roughness: 0.28, metalness: 0.02, clearcoat: 0.35 },
  wood: { label: '原木珠', roughness: 0.72, metalness: 0.0, clearcoat: 0.05 },
  gold: { label: '金色珠', roughness: .28, metalness: .62 },
  pearl: { label: '珍珠', roughness: .34, metalness: .08 },
  silver: { label: '银饰珠', roughness: 0.22, metalness: 0.88, clearcoat: 0.2 },
  ceramic: { label: '彩陶珠', roughness: 0.48, metalness: 0.04, clearcoat: 0.15 },
};

export const BEAD_SHAPES = {
  round: '圆珠',
  oval: '椭圆珠',
  rice: '米珠',
  barrel: '鼓珠',
  disc: '隔片',
  facet: '切面珠',
  bicone: '双锥珠',
};

export const POMPOM_STYLES = {
  flocked: '细密植绒',
  velvet: '经典柔绒',
  yarn: '毛线捆剪',
};

export const POMPOM_ARRANGEMENTS = {
  single: '单球居中',
  paired: '前后双球撞色',
};

export const TAIL_NODE_TYPES = {
  cord: '编绳段',
  beads: '串珠段',
  pompom: '绒球',
  miniEye: '子菱形',
  tassel: '流苏',
};

const HEX_RE = /^#[0-9a-f]{6}$/i;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const round2 = n => Math.round(n * 100) / 100;

function validHex(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return HEX_RE.test(trimmed) ? trimmed.toLowerCase() : fallback;
}

function validNum(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return round2(clamp(n, min, max));
}

export const AIGALA_PRESETS = [
  {
    id: 'santai-classic',
    name: '三台山',
    note: '取材自云南芒市三台山乡传统“爱情之眼”手作，以高饱和橙、绿、黄、玫红、靛蓝层层向外缠绕，下垂双股彩珠居中点缀透绿椭圆主珠。',
    design: {
      schema: AIGALA_SCHEMA,
      version: AIGALA_VERSION,
      presetId: 'santai-classic',
      cord: { style: 'braided', length: 9.5, thickness: 0.28, color: '#df1720', braidColor: '#9f1118' },
      eye: {
        arms: 4,
        size: 5.2,
        aspect: 1.0,
        stickRadius: .08,
        stickOverhang: 0.35,
        stickColor: '#d4b886',
        doubleLayer: false,
        rings: [
          { color: '#f05a1a', turns: 2 },
          { color: '#0c8c42', turns: 3 },
          { color: '#f7d017', turns: 3 },
          { color: '#e31c79', turns: 2 },
          { color: '#1626a8', turns: 2 },
        ],
      },
      pompoms: {
        placement: 'all',
        style: 'flocked',
        arrangement: 'single',
        radius: 1.55,
        yarnThickness: 0.12,
        fluff: 0.54,
        colorMode: 'uniform',
        colors: ['#df1720', '#df1720', '#df1720', '#df1720'],
        backColors: ['#f7d017', '#9444b8', '#f7d017', '#1299c2'],
      },
      tails: {
        forkSpread: 2.8,
        symmetric: true,
        branches: [
          {
            nodes: [
              {
                type: 'beads',
                count: 5,
                size: 0.52,
                shape: 'round',
                material: 'glass',
                colors: ['#52b9e8', '#f7d017', '#f05a1a', '#e31c79'],
                accentCenter: true,
                accentColor: '#25b55a',
                accentSize: 0.95,
              },
              { type: 'pompom', style: 'flocked', radius: 1.45, yarnThickness: 0.12, color: '#df1720', paired: false, backColor: '#f7d017', fluff: 0.54 },
              {
                type: 'tassel',
                length: 4.8,
                strandCount: 16,
                spread: 0.42,
                colors: ['#df1720', '#f7d017', '#0c8c42', '#1299c2', '#e31c79'],
                capColor: '#df1720',
              },
            ],
          },
          {
            nodes: [
              {
                type: 'beads',
                count: 5,
                size: 0.52,
                shape: 'round',
                material: 'glass',
                colors: ['#e31c79', '#f05a1a', '#f7d017', '#52b9e8'],
                accentCenter: true,
                accentColor: '#25b55a',
                accentSize: 0.95,
              },
              { type: 'pompom', style: 'flocked', radius: 1.45, yarnThickness: 0.12, color: '#df1720', paired: false, backColor: '#f7d017', fluff: 0.54 },
              {
                type: 'tassel',
                length: 4.8,
                strandCount: 16,
                spread: 0.42,
                colors: ['#df1720', '#1299c2', '#0c8c42', '#f7d017', '#e31c79'],
                capColor: '#df1720',
              },
            ],
          },
        ],
      },
      physics: { gravity: 1.0, damping: 0.1, cordStiffness: 1.0, chainCollision: true },
    },
  },
  {
    id: 'sun-orange',
    name: '暖橙茶阳',
    note: '参考三台山大号暖橙太阳配色实物：红芯衬乳白亮环，再向外过渡为明黄、橘橙与朱红边框，下垂青柠绿麻花编绳衔接暖橙双绒球。',
    design: {
      schema: AIGALA_SCHEMA,
      version: AIGALA_VERSION,
      presetId: 'sun-orange',
      cord: { style: 'braided', length: 10.5, thickness: 0.28, color: '#d43628', braidColor: '#f05a1a' },
      eye: {
        arms: 4,
        size: 5.8,
        aspect: 1.0,
        stickRadius: .09,
        stickOverhang: 0.3,
        stickColor: '#d4b886',
        doubleLayer: false,
        rings: [
          { color: '#c91042', turns: 2 },
          { color: '#f2ecd8', turns: 2 },
          { color: '#f7d017', turns: 2 },
          { color: '#ff6e14', turns: 4 },
          { color: '#f05a1a', turns: 3 },
        ],
      },
      pompoms: {
        placement: 'all',
        style: 'yarn',
        arrangement: 'single',
        radius: 1.8,
        yarnThickness: 0.12,
        fluff: 0.6,
        colorMode: 'uniform',
        colors: ['#ff6e14', '#ff6e14', '#ff6e14', '#ff6e14'],
        backColors: ['#f7d017', '#9444b8', '#f7d017', '#1299c2'],
      },
      tails: {
        forkSpread: 3.2,
        symmetric: true,
        branches: [
          {
            nodes: [
              { type: 'cord', length: 4.5, thickness: 0.34, style: 'braided', color: '#b7d922', braidColor: '#f7d017' },
              { type: 'pompom', style: 'yarn', radius: 1.65, yarnThickness: 0.12, color: '#ff6e14', paired: false, backColor: '#f7d017', fluff: 0.6 },
              {
                type: 'tassel',
                length: 5.5,
                strandCount: 18,
                spread: 0.48,
                colors: ['#ff6e14', '#b7d922', '#0c8c42', '#e31c79', '#f2ecd8'],
                capColor: '#ff6e14',
              },
            ],
          },
          {
            nodes: [
              { type: 'cord', length: 4.5, thickness: 0.34, style: 'braided', color: '#b7d922', braidColor: '#f7d017' },
              { type: 'pompom', style: 'yarn', radius: 1.65, yarnThickness: 0.12, color: '#ff6e14', paired: false, backColor: '#f7d017', fluff: 0.6 },
              {
                type: 'tassel',
                length: 5.5,
                strandCount: 18,
                spread: 0.48,
                colors: ['#ff6e14', '#0c8c42', '#b7d922', '#e31c79', '#f2ecd8'],
                capColor: '#ff6e14',
              },
            ],
          },
        ],
      },
      physics: { gravity: 1.0, damping: 0.09, cordStiffness: 1.05, chainCollision: true },
    },
  },
  {
    id: 'aigala-poster',
    name: '绛红青翠',
    note: '对应图鉴插画中的撞色礼仪样式：上下绛红、左右青翠的对称毛球点缀，象牙白主珠衔接桃粉流苏，适合轻量悬垂展示。',
    design: {
      schema: AIGALA_SCHEMA,
      version: AIGALA_VERSION,
      presetId: 'aigala-poster',
      cord: { style: 'single', length: 9.0, thickness: 0.24, color: '#f2ecd8', braidColor: '#f2ecd8' },
      eye: {
        arms: 4,
        size: 5.0,
        aspect: 1.0,
        stickRadius: .075,
        stickOverhang: 0.25,
        stickColor: '#d4b886',
        doubleLayer: false,
        rings: [
          { color: '#f05a1a', turns: 2 },
          { color: '#f2ecd8', turns: 2 },
          { color: '#0c8370', turns: 2 },
          { color: '#f4977d', turns: 3 },
          { color: '#f05a1a', turns: 1 },
          { color: '#a8c6cb', turns: 2 },
        ],
      },
      pompoms: {
        placement: 'all',
        style: 'yarn',
        arrangement: 'single',
        radius: 1.45,
        yarnThickness: 0.12,
        fluff: 0.45,
        colorMode: 'axis',
        colors: ['#c91042', '#0b9e84', '#c91042', '#0b9e84'],
        backColors: ['#f7d017', '#9444b8', '#f7d017', '#1299c2'],
      },
      tails: {
        forkSpread: 1.0,
        symmetric: true,
        branches: [
          {
            nodes: [
              {
                type: 'beads',
                count: 2,
                size: 0.56,
                shape: 'oval',
                material: 'jade',
                colors: ['#f2ecd8', '#f2ecd8'],
                accentCenter: false,
                accentColor: '#f2ecd8',
                accentSize: 0.8,
              },
              {
                type: 'tassel',
                length: 5.2,
                strandCount: 16,
                spread: 0.36,
                colors: ['#f4977d', '#f4977d', '#f2ecd8'],
                capColor: '#f2ecd8',
              },
            ],
          },
        ],
      },
      physics: { gravity: 1.0, damping: 0.11, cordStiffness: 0.9, chainCollision: true },
    },
  },
  {
    id: 'basket-rainbow',
    name: '七彩山花',
    note: '还原竹筐手作中灵巧可爱的串球变体：菱形四角保留竹骨尖端而不加角球，改将宝蓝、橘橙、翠绿、明黄、紫红等绒球成串垂挂于下方。',
    design: {
      schema: AIGALA_SCHEMA,
      version: AIGALA_VERSION,
      presetId: 'basket-rainbow',
      cord: { style: 'beaded', length: 8.5, thickness: 0.22, color: '#df1720', braidColor: '#f7d017' },
      eye: {
        arms: 4,
        size: 4.5,
        aspect: 1.0,
        stickRadius: .07,
        stickOverhang: 0.55,
        stickColor: '#d4b886',
        doubleLayer: false,
        rings: [
          { color: '#f7d017', turns: 2 },
          { color: '#1299c2', turns: 2 },
          { color: '#0c8c42', turns: 3 },
          { color: '#9444b8', turns: 2 },
          { color: '#df1720', turns: 2 },
        ],
      },
      pompoms: {
        placement: 'none',
        style: 'flocked',
        arrangement: 'single',
        radius: 1.3,
        yarnThickness: 0.12,
        fluff: 0.55,
        colorMode: 'uniform',
        colors: ['#ff6e14', '#ff6e14', '#ff6e14', '#ff6e14'],
        backColors: ['#f7d017', '#9444b8', '#f7d017', '#1299c2'],
      },
      tails: {
        forkSpread: 2.8,
        symmetric: false,
        branches: [
          {
            nodes: [
              { type: 'cord', length: 1.4, thickness: 0.22, style: 'single', color: '#1299c2', braidColor: '#1299c2' },
              { type: 'pompom', style: 'flocked', radius: 1.4, yarnThickness: 0.12, color: '#1258b8', paired: false, backColor: '#f7d017', fluff: 0.58 },
              { type: 'cord', length: 1.2, thickness: 0.22, style: 'single', color: '#0c8c42', braidColor: '#0c8c42' },
              { type: 'pompom', style: 'flocked', radius: 1.55, yarnThickness: 0.12, color: '#f7d017', paired: false, backColor: '#e31c79', fluff: 0.6 },
              { type: 'cord', length: 1.2, thickness: 0.22, style: 'single', color: '#ff6e14', braidColor: '#ff6e14' },
              { type: 'pompom', style: 'flocked', radius: 1.45, yarnThickness: 0.12, color: '#ff6e14', paired: false, backColor: '#1299c2', fluff: 0.58 },
            ],
          },
          {
            nodes: [
              { type: 'cord', length: 1.5, thickness: 0.22, style: 'single', color: '#ff6e14', braidColor: '#ff6e14' },
              { type: 'pompom', style: 'flocked', radius: 1.4, yarnThickness: 0.12, color: '#ff6e14', paired: false, backColor: '#f7d017', fluff: 0.58 },
              { type: 'cord', length: 1.3, thickness: 0.22, style: 'single', color: '#0c8c42', braidColor: '#0c8c42' },
              { type: 'pompom', style: 'flocked', radius: 1.35, yarnThickness: 0.12, color: '#0c8c42', paired: false, backColor: '#f7d017', fluff: 0.58 },
              { type: 'cord', length: 1.3, thickness: 0.22, style: 'single', color: '#9444b8', braidColor: '#9444b8' },
              { type: 'pompom', style: 'flocked', radius: 1.45, yarnThickness: 0.12, color: '#6b1d96', paired: false, backColor: '#f7d017', fluff: 0.58 },
            ],
          },
        ],
      },
      physics: { gravity: 1.05, damping: 0.08, cordStiffness: 0.95, chainCollision: true },
    },
  },
  {
    id: 'elder-loom',
    name: '红蓝织锦',
    note: '融合织锦传承人示教中的红、宝蓝、象牙白纵长菱形与八角错位叠加结构，并在挂链中嵌套一颗子菱形“小艾格拉”，演示多级联结角速度滞后。',
    design: {
      schema: AIGALA_SCHEMA,
      version: AIGALA_VERSION,
      presetId: 'elder-loom',
      cord: { style: 'braided', length: 9.0, thickness: 0.28, color: '#1626a8', braidColor: '#df1720' },
      eye: {
        arms: 4,
        size: 6.0,
        aspect: 1.16,
        stickRadius: .09,
        stickOverhang: 0.9,
        stickColor: '#c9a66b',
        doubleLayer: true,
        rings: [
          { color: '#9444b8', turns: 2 },
          { color: '#df1720', turns: 2 },
          { color: '#1626a8', turns: 3 },
          { color: '#f2ecd8', turns: 2 },
          { color: '#df1720', turns: 3 },
        ],
      },
      pompoms: {
        placement: 'vertical',
        style: 'yarn',
        arrangement: 'single',
        radius: 1.45,
        yarnThickness: 0.12,
        fluff: 0.52,
        colorMode: 'uniform',
        colors: ['#df1720', '#1626a8', '#df1720', '#1626a8'],
        backColors: ['#f7d017', '#9444b8', '#f7d017', '#1299c2'],
      },
      tails: {
        forkSpread: 1.2,
        symmetric: true,
        branches: [
          {
            nodes: [
              {
                type: 'beads',
                count: 4,
                size: 0.5,
                shape: 'barrel',
                material: 'ceramic',
                colors: ['#f2ecd8', '#1626a8', '#df1720', '#f7d017'],
                accentCenter: false,
                accentColor: '#1626a8',
                accentSize: 0.85,
              },
              {
                type: 'miniEye',
                size: 2.3,
                colors: ['#f7d017', '#1626a8', '#df1720'],
                stickColor: '#c9a66b',
              },
              { type: 'pompom', style: 'yarn', radius: 1.25, yarnThickness: 0.12, color: '#df1720', paired: false, backColor: '#f7d017', fluff: 0.5 },
              {
                type: 'tassel',
                length: 4.5,
                strandCount: 14,
                spread: 0.4,
                colors: ['#df1720', '#1626a8', '#f2ecd8'],
                capColor: '#1626a8',
              },
            ],
          },
        ],
      },
      physics: { gravity: 1.0, damping: 0.1, cordStiffness: 1.0, chainCollision: true },
    },
  },
  {
    id: 'dark-mountain',
    name: '黑茶红山',
    note: '德昂族传统男女衣装尤重墨黑与朱红的强烈对撞，并点缀茶绿与金黄。此样式用银珠与木珠混搭，呈现沉稳的古朴质感。',
    design: {
      schema: AIGALA_SCHEMA,
      version: AIGALA_VERSION,
      presetId: 'dark-mountain',
      cord: { style: 'braided', length: 9.8, thickness: 0.28, color: '#1e2024', braidColor: '#df1720' },
      eye: {
        arms: 4,
        size: 5.4,
        aspect: 1.0,
        stickRadius: .08,
        stickOverhang: 0.35,
        stickColor: '#8d653e',
        doubleLayer: false,
        rings: [
          { color: '#f2ecd8', turns: 2 },
          { color: '#1e2024', turns: 2 },
          { color: '#df1720', turns: 3 },
          { color: '#1e2024', turns: 2 },
          { color: '#0c8c42', turns: 2 },
          { color: '#f7d017', turns: 2 },
        ],
      },
      pompoms: {
        placement: 'all',
        style: 'yarn',
        arrangement: 'paired',
        radius: 1.5,
        yarnThickness: 0.12,
        fluff: 0.5,
        colorMode: 'axis',
        colors: ['#df1720', '#1e2024', '#df1720', '#1e2024'],
        backColors: ['#f7d017', '#df1720', '#f7d017', '#df1720'],
      },
      tails: {
        forkSpread: 2.7,
        symmetric: true,
        branches: [
          {
            nodes: [
              {
                type: 'beads',
                count: 5,
                size: 0.5,
                shape: 'rice',
                material: 'silver',
                colors: ['#d7dde4', '#1e2024', '#df1720', '#f7d017'],
                accentCenter: true,
                accentColor: '#8d653e',
                accentSize: 0.9,
              },
              { type: 'pompom', style: 'yarn', radius: 1.35, yarnThickness: 0.12, color: '#1e2024', paired: false, backColor: '#df1720', fluff: 0.5 },
              {
                type: 'tassel',
                length: 5.0,
                strandCount: 16,
                spread: 0.4,
                colors: ['#1e2024', '#df1720', '#f7d017', '#0c8c42'],
                capColor: '#df1720',
              },
            ],
          },
          {
            nodes: [
              {
                type: 'beads',
                count: 5,
                size: 0.5,
                shape: 'rice',
                material: 'silver',
                colors: ['#d7dde4', '#1e2024', '#df1720', '#f7d017'],
                accentCenter: true,
                accentColor: '#8d653e',
                accentSize: 0.9,
              },
              { type: 'pompom', style: 'yarn', radius: 1.35, yarnThickness: 0.12, color: '#1e2024', paired: false, backColor: '#df1720', fluff: 0.5 },
              {
                type: 'tassel',
                length: 5.0,
                strandCount: 16,
                spread: 0.4,
                colors: ['#1e2024', '#df1720', '#f7d017', '#0c8c42'],
                capColor: '#df1720',
              },
            ],
          },
        ],
      },
      physics: { gravity: 1.0, damping: 0.1, cordStiffness: 1.1, chainCollision: true },
    },
  },
];

export function makeAigalaPreset(indexOrId = 0) {
  const entry = typeof indexOrId === 'number'
    ? AIGALA_PRESETS[clamp(Math.floor(indexOrId), 0, AIGALA_PRESETS.length - 1)]
    : AIGALA_PRESETS.find(p => p.id === indexOrId) || AIGALA_PRESETS[0];
  return parseAigala(entry.design);
}

export function defaultAigala() {
  return makeAigalaPreset(0);
}

function parseColorList(input, fallback) {
  if (!Array.isArray(input) || !input.length) return [...fallback];
  const out = input.slice(0, 12).map((c, idx) => validHex(c, fallback[idx % fallback.length]));
  return out.length ? out : [...fallback];
}

export const beadHeight = shape => ({ oval: 1.32, rice: 1.24, barrel: .875, disc: .42, bicone: 1.16 }[shape] ?? 1);
// Diameters are stored in cm. The editor presents them in mm.
export const CUT_YARN_SAMPLES = {
  '细线齐剪': { yarnThickness: .06, density: .38, fluff: .08 },
  '经典捆剪': { yarnThickness: .24, density: .27, fluff: .34 },
  '粗线疏剪': { yarnThickness: .32, density: .21, fluff: .12 },
  '长短混剪': { yarnThickness: .11, density: .45, fluff: .71 },
};

export function setPompomStyle(pom, style, sample) {
  if (style === 'yarn' && (sample || pom.style !== style)) {
    Object.assign(pom, CUT_YARN_SAMPLES[sample || '细线齐剪']);
  }
  pom.style = style;
}

export function cutYarnProfile(radius, diameter, density = .38, fluff = .08) {
  // Bundle fine fibres at preview resolution. Compression at the tie
  // limits the effective width on small balls made from chunky yarn.
  const bundle = Math.hypot(diameter, radius * .052);
  const width = bundle / Math.hypot(1, bundle / (radius * .68));
  const count = Math.round(6 + 16 * (radius / width) ** 2 * density * (1 + .2 * density));
  return { width, count, trim: .15 * fluff };
}

function pileSettings(obj, defaultFluff) {
  const cut = obj.style === 'yarn';
  return {
    pileLength: validNum(obj.pileLength, .85, .15, 2.5),
    density: validNum(obj.density, cut ? .38 : .78, cut ? .01 : .1, 1),
    yarnThickness: validNum(obj.yarnThickness, cut ? .06 : .12, .01, .55),
    fluff: validNum(obj.fluff, defaultFluff, cut ? 0 : .15, cut ? 1 : .85),
    mottling: validNum(obj.mottling, .35, 0, 1),
  };
}

function parseTailNode(node, idx) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) {
    throw new Error(`挂链节点 #${idx + 1} 格式无效。`);
  }
  const type = node.type;
  if (!Object.hasOwn(TAIL_NODE_TYPES, type)) {
    throw new Error(`不支持的挂链节点类型：${String(type)}`);
  }
  if (type === 'cord') {
    return {
      type: 'cord',
      length: validNum(node.length, 3.0, 0.8, 12.0),
      thickness: validNum(node.thickness, 0.28, 0.12, 0.65),
      style: ['single', 'braided'].includes(node.style) ? node.style : 'braided',
      color: validHex(node.color, '#b7d922'),
      braidColor: validHex(node.braidColor, '#f7d017'),
    };
  }
  if (type === 'beads') {
    return {
      type: 'beads',
      count: Math.round(validNum(node.count, 5, 1, 24)),
      spacing: validNum(node.spacing, .08, 0, 1.5),
      threadColor: validHex(node.threadColor, '#dcd4c4'),
      threadSize: validNum(node.threadSize, .13, .04, .25),
      size: validNum(node.size, 0.52, 0.25, 1.25),
      shape: Object.hasOwn(BEAD_SHAPES, node.shape) ? node.shape : 'round',
      material: Object.hasOwn(BEAD_MATERIALS, node.material) ? node.material : 'glass',
      colors: parseColorList(node.colors, ['#52b9e8', '#f7d017', '#f05a1a', '#e31c79']),
      accentCenter: Boolean(node.accentCenter),
      accentColor: validHex(node.accentColor, '#25b55a'),
      accentSize: validNum(node.accentSize, 0.95, 0.4, 1.8),
    };
  }
  if (type === 'pompom') {
    return {
      type: 'pompom',
      style: Object.hasOwn(POMPOM_STYLES, node.style) ? node.style : 'flocked',
      radius: validNum(node.radius, 1.4, 0.6, 2.5),
      color: validHex(node.color, '#df1720'),
      paired: Boolean(node.paired),
      backColor: validHex(node.backColor, '#f7d017'),
      ...pileSettings(node, 0.52),
    };
  }
  if (type === 'miniEye') {
    return {
      type: 'miniEye',
      size: validNum(node.size, 2.2, 1.2, 4.0),
      colors: parseColorList(node.colors, ['#f7d017', '#1626a8', '#df1720']).slice(0, 6),
      stickColor: validHex(node.stickColor, '#d4b886'),
    };
  }
  return {
    type: 'tassel',
    length: validNum(node.length, 4.8, 2.0, 11.0),
    tuftStyle: node.tuftStyle==='classic'?'classic':'fine',
    softness: validNum(node.softness,.78,0,1),
    swing: validNum(node.swing,1,0,2),
    damping: validNum(node.damping,7,2,14),
    strandCount: Math.round(validNum(node.strandCount, 16, 6, 28)),
    spread: validNum(node.spread, 0.42, 0.15, 0.9),
    colors: parseColorList(node.colors, ['#df1720', '#f7d017', '#0c8c42', '#1299c2']),
    capColor: validHex(node.capColor, '#df1720'),
  };
}

const DEFAULT_YARN_MM = 1.3;
const DEFAULT_DENSITY = 115;

export const YARN_SAMPLES = {
  '精纺': { texture: .22, twist: .2, fuzzLength: .12, fuzzDensity: .17, softness: .38 },
  '软羊毛': { texture: .38, twist: .1, fuzzLength: .35, fuzzDensity: .55, softness: .78 },
  '长绒': { texture: .53, twist: 0, fuzzLength: .78, fuzzDensity: .88, softness: .94 },
  '强捻': { texture: .82, twist: .9, fuzzLength: .09, fuzzDensity: .13, softness: .25 },
};

function yarnSettings(eye) {
  const defaults = YARN_SAMPLES['软羊毛'];
  return Object.fromEntries(Object.entries(defaults).map(([key, fallback]) =>
    [key, validNum(eye[key], fallback, 0, key === 'fuzzLength' ? 1.5 : 1)]));
}

export function parseAigala(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('爱情之眼挂件图纸必须是 JSON 对象。');
  }
  if (input.schema !== AIGALA_SCHEMA) {
    throw new Error(`挂件图纸 schema 应为 ${AIGALA_SCHEMA}。`);
  }
  if (input.version !== AIGALA_VERSION) {
    throw new Error(`不支持的挂件图纸版本：${String(input.version)}。`);
  }
  const cordIn = input.cord || {};
  const eyeIn = input.eye || {};
  const pomIn = input.pompoms || {};
  const tailsIn = input.tails || {};
  const physIn = input.physics || {};

  if (!Array.isArray(eyeIn.rings) || eyeIn.rings.length < 2 || eyeIn.rings.length > 10) {
    throw new Error('同心绕线需要 2 至 10 圈色带节点。');
  }
  const rings = eyeIn.rings.map((ring, i) => {
    if (!ring || typeof ring !== 'object') throw new Error(`第 ${i + 1} 圈绕线参数无效。`);
    return {
      color: validHex(ring.color, DEANG_YARN_PALETTE[i % DEANG_YARN_PALETTE.length].color),
      turns: Math.round(validNum(ring.turns, 2, 1, 8)),
    };
  });

  if (tailsIn.branches !== undefined && (!Array.isArray(tailsIn.branches) || tailsIn.branches.length > 3)) {
    throw new Error('下垂挂链最多支持 3 条分支。');
  }
  const branches = (tailsIn.branches || []).map((branch, bIdx) => {
    if (!branch || !Array.isArray(branch.nodes) || branch.nodes.length === 0 || branch.nodes.length > 8) {
      throw new Error(`第 ${bIdx + 1} 条挂链分支需要 1 至 8 个节点。`);
    }
    return { nodes: branch.nodes.map(parseTailNode) };
  });

  const thickness = validNum(cordIn.thickness, .28, .14, .55);
  const beadShape = Object.hasOwn(BEAD_SHAPES, cordIn.beadShape) ? cordIn.beadShape : 'round';
  const arms = [4, 6, 8].includes(Number(eyeIn.arms)) ? Number(eyeIn.arms) : 4;
  const pomColors = parseColorList(pomIn.colors, ['#df1720', '#df1720', '#df1720', '#df1720']);
  while (pomColors.length < 4) pomColors.push(pomColors[pomColors.length - 1] || '#df1720');
  const pomBackColors = parseColorList(pomIn.backColors, ['#f7d017', '#9444b8', '#f7d017', '#1299c2']);
  while (pomBackColors.length < 4) pomBackColors.push(pomBackColors[pomBackColors.length - 1] || '#f7d017');

  return {
    schema: AIGALA_SCHEMA,
    version: AIGALA_VERSION,
    presetId: typeof input.presetId === 'string' && input.presetId.trim() ? input.presetId.trim().slice(0, 48) : 'custom',
    cord: {
      style: ['single', 'braided', 'beaded'].includes(cordIn.style) ? cordIn.style : 'braided',
      ring: cordIn.ring === true,
      beadCount: Math.round(validNum(cordIn.beadCount, 2, 1, 160)),
      beadSize: Math.max(minCordBead(thickness, beadShape), validNum(cordIn.beadSize, .56, .25, 1.2)),
      beadGap: validNum(cordIn.beadGap, .24, 0, 1.5),
      beadShape,
      beadMaterial: Object.hasOwn(BEAD_MATERIALS, cordIn.beadMaterial) ? cordIn.beadMaterial : 'glass',
      length: validNum(cordIn.length, 9.5, 4.0, 20.0),
      thickness,
      color: validHex(cordIn.color, '#df1720'),
      braidColor: validHex(cordIn.braidColor, '#9f1118'),
    },
    eye: {
      arms,
      size: validNum(eyeIn.size, 5.2, 3.0, 11.0),
      aspect: validNum(eyeIn.aspect, 1.0, 0.72, 1.38),
      stickRadius: Math.round(validNum(Number(eyeIn.stickRadius) * 20, 1.6, .8, 4) * 10) / 200,
      stickOverhang: validNum(eyeIn.stickOverhang, 0.35, 0.0, 1.8),
      stickColor: validHex(eyeIn.stickColor, '#d4b886'),
      doubleLayer: Boolean(eyeIn.doubleLayer),
      yarnDiameter: validNum(eyeIn.yarnDiameter, DEFAULT_YARN_MM, .7, 3.4),
      density: Math.round(validNum(eyeIn.density, DEFAULT_DENSITY, 50, 135)),
      doubleSided: eyeIn.doubleSided === true,
      ...yarnSettings(eyeIn),
      rings,
    },
    pompoms: {
      placement: ['all', 'vertical', 'sides', 'none'].includes(pomIn.placement) ? pomIn.placement : 'all',
      style: Object.hasOwn(POMPOM_STYLES, pomIn.style) ? pomIn.style : 'flocked',
      arrangement: Object.hasOwn(POMPOM_ARRANGEMENTS, pomIn.arrangement) ? pomIn.arrangement : 'single',
      radius: validNum(pomIn.radius, 1.55, 0.7, 2.6),
      ...pileSettings(pomIn, 0.54),
      colorMode: ['uniform', 'axis', 'custom'].includes(pomIn.colorMode) ? pomIn.colorMode : 'uniform',
      colors: pomColors.slice(0, 8),
      backColors: pomBackColors.slice(0, 8),
    },
    tails: {
      forkSpread: validNum(tailsIn.forkSpread, 2.8, 0.4, 4.8),
      symmetric: tailsIn.symmetric !== false,
      corners: tailsIn.corners === true,
      branches,
    },
    physics: {
      gravity: validNum(physIn.gravity, 1.0, 0.3, 2.2),
      damping: validNum(physIn.damping, 0.1, 0.02, 0.35),
      cordStiffness: validNum(physIn.cordStiffness, 1.0, 0.3, 2.5),
      chainCollision: physIn.chainCollision !== false,
    },
  };
}

export function cornerPompomIndexes(placement, arms = 4) {
  if (placement === 'none') return [];
  if (placement === 'vertical') return [0, Math.floor(arms / 2)];
  if (placement === 'sides') {
    const out = [];
    for (let i = 0; i < arms; i++) {
      if (i !== 0 && i !== Math.floor(arms / 2)) out.push(i);
    }
    return out;
  }
  return Array.from({ length: arms }, (_, i) => i);
}

export function pompomColorAt(pompoms, index, arms = 4) {
  const cols = pompoms.colors || ['#df1720'];
  if (pompoms.colorMode === 'uniform') return cols[0];
  if (pompoms.colorMode === 'axis') {
    const isVert = index === 0 || index === Math.floor(arms / 2);
    return isVert ? cols[0] : (cols[1] || cols[0]);
  }
  return cols[index % cols.length];
}

export function pompomBackColorAt(pompoms, index, arms = 4) {
  const cols = pompoms.backColors || ['#f7d017'];
  if (pompoms.colorMode === 'uniform') return cols[0];
  if (pompoms.colorMode === 'axis') {
    const isVert = index === 0 || index === Math.floor(arms / 2);
    return isVert ? cols[0] : (cols[1] || cols[0]);
  }
  return cols[index % cols.length];
}

export function eyeVertices(eye) {
  const arms = eye.arms || 4;
  const rx = eye.size;
  const ry = eye.size * (eye.aspect ?? 1.0);
  const verts = [];
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * Math.PI * 2;
    // i = 0 points straight up (+Y)
    verts.push([Math.sin(a) * rx, Math.cos(a) * ry, a]);
  }
  return verts;
}

// Centimetres, +Z towards the viewer. Opposite arms belong to a single
// bamboo skewer. Stack the skewers in the same order as the centre binding.
export function eyeWindingPlan(eye, scale = 1) {
  const { arms, rings, stickRadius: bamboo } = eye;
  const poles = eyeVertices(eye).map(([x, y], i) => {
    const length = Math.hypot(x, y);
    return { x: x / length, y: y / length, length: length * scale,
      z: (arms / 2 - 1 - 2 * (i % (arms / 2))) * bamboo };
  });
  const shortest = Math.min(...poles.map(p => p.length));
  // Distance between adjacent taut strands, measured normal to each span.
  const spacing = poles.map((p, i) => {
    const q = poles[(i + 1) % arms];
    return Math.abs(p.x * q.y - p.y * q.x) * p.length * q.length /
      Math.hypot(p.x * p.length - q.x * q.length, p.y * p.length - q.y * q.length);
  });
  // Diameter is entered in mm. At 100% density neighbouring strands touch.
  const radius = (eye.yarnDiameter ?? DEFAULT_YARN_MM) / 20;
  const hub = Math.min(shortest * .45, (bamboo + 1.95 * radius) / Math.sin(2 * Math.PI / arms));
  const width = Math.max(...spacing) * (1 - hub / shortest);
  const turns = Math.max(rings.length, Math.round(width * (eye.density ?? DEFAULT_DENSITY) / (200 * radius)));
  // Keep the original pattern's relative band widths when the yarn changes.
  // Round boundaries, not individual widths, reserving one turn per colour.
  const weight = rings.reduce((sum, ring) => sum + ring.turns, 0);
  let cumulative = 0, assigned = 0;
  const bandTurns = rings.map(({ turns: share }, i) => {
    cumulative += share;
    const end = clamp(Math.round(turns * cumulative / weight), assigned + 1, turns - rings.length + i + 1);
    const count = end - assigned;
    assigned = end;
    return count;
  });
  return { poles, radius, hub, shortest, turns, bandTurns };
}

export function eyeWinding(eye, scale = 1) {
  const { arms, stickRadius: bamboo, doubleSided = false } = eye;
  const { poles, radius, hub, shortest, turns, bandTurns } = eyeWindingPlan(eye, scale);
  const top = poles[0].z + bamboo;
  const runs = [];
  // All spans in a circuit meet at the same fraction of the arm. Step out
  // one pitch only behind the first skewer, with the join hidden underneath.
  function wrapAt(arm, level, start, end) {
    const p = poles[arm], wrap = [];
    const inner = p.length * (hub / shortest);
    const pitch = (p.length - inner) / turns;
    for (let j = start; j <= end; j++) {
      const u = j / 20, a = 2 * Math.PI * u;
      const step = clamp((u - .25) * 2, 0, 1);
      const advance = arm ? 0 : 1 - step * step * (3 - 2 * step);
      const axial = inner + (level + .5 - advance) * pitch;
      // The outgoing half of a crossing rides over the incoming strand.
      const rearExit = doubleSided && arm && end === 10 && u > .25;
      const lift = (rearExit || u > .75) ? .65 * radius * Math.cos(a) ** 2 : 0;
      const orbit = bamboo + radius + lift;
      const across = Math.sin(a) * orbit;
      wrap.push([p.x * axial + p.y * across, p.y * axial - p.x * across, p.z + Math.cos(a) * orbit]);
    }
    return wrap;
  }
  let level = 0;
  for (const [band, count] of bandTurns.entries()) {
    for (let turn = 0; turn < count; turn++, level++) {
      // A double-sided course takes two laps around the SAME frame. Each
      // half-wrap changes faces. At the first stick stay on the back for
      // the return lap, filling in the complementary edges before advancing.
      for (let lap = 0; lap < (doubleSided ? 2 : 1); lap++) {
        for (let arm = 0; arm < arms; arm++) {
          const back = doubleSided && (arm + lap) % 2 === 1;
          let wrap;
          if (!arm && lap) {
            const p = poles[0], axial = p.length * (hub / shortest + (1 - hub / shortest) * (level + .5) / turns);
            wrap = [[p.x * axial, p.y * axial, p.z - bamboo - radius]];
          } else {
            const half = doubleSided && arm !== 0;
            const start = !runs.length || (half && !back) ? 10 : 0;
            wrap = wrapAt(arm, level, start, back ? 10 : 20);
          }
          runs.push({ arm, band, wrap, span: [], back });
        }
      }
    }
  }
  // Start and finish on the back of the first skewer, half a wrap at
  // each end. This also closes the last quadrant without a radial jump.
  const finish = wrapAt(0, turns, 0, 10);
  for (let i = 0; i < runs.length; i++) {
    const run = runs[i], a = run.wrap.at(-1), b = runs[i + 1]?.wrap[0] ?? finish[0];
    for (let j = 0; j <= 8; j++) {
      const t = j / 8, smooth = t * t * (3 - 2 * t);
      run.span.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * smooth]);
    }
  }
  // Bind across two gaps in the star. The upper and lower passes clear
  // the whole stack, including the extra skewers in six/eight-arm eyes.
  const thread = Math.min(hub * .23, radius);
  const tieTurns = Math.max(3, Math.ceil(hub * .71 / thread));
  const ties = [0, Math.floor(arms / 4)].map((gap, i) => {
    const p = poles[gap], q = poles[gap + 1];
    const angle = Math.atan2(p.y + q.y, p.x + q.x) + (i ? -.06 : .04);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    return Array.from({ length: tieTurns * 20 + 1 }, (_, j) => {
      const a = Math.PI * j / 10 + Math.PI;
      const side = (j / 20 - tieTurns / 2) * thread * 1.76 + thread * .32 * Math.sin(a + i);
      // Bury both tails inside the crossed binding. A rounded, gently
      // compressed loop follows the bamboo instead of a square saddle.
      const tuck = clamp(Math.min(j, tieTurns * 20 - j) / 4, 0, 1);
      const w = Math.sin(a) * hub * (1.1 + .07 * Math.sin(j * .19 + i));
      const z = Math.cos(a) * (1 + .24 * Math.sin(a) ** 2) * (top + thread * (1.2 + 1.47 * i)) * tuck;
      return [w * dx - side * dy, w * dy + side * dx, z];
    });
  });
  return { poles, runs, finish, radius, thread, ties, tieTurns, bandTurns, depth: top + 4 * Math.max(radius, thread) };
}

export function miniEyeConfig(node, eye) {
  return {
    size: node.size, arms: 4, aspect: 1, stickRadius: .11, stickOverhang: .28,
    stickColor: node.stickColor, rings: node.colors.map(color => ({ color, turns: 1 })),
    yarnDiameter: eye.yarnDiameter, density: eye.density, doubleSided: eye.doubleSided,
    ...yarnSettings(eye),
  };
}

const CM_TO_M = 0.01;

// Dimensions in cm, shared by the moving cord and the flat drawing.
export function minCordBead(thickness, shape) {
  const width = shape === 'rice' ? .74 : shape === 'oval' ? .86 : 1;
  // Leave a visible wall on both sides of the bore; round up to the UI step.
  return Math.max(.25, Math.ceil((thickness + .08) / width * 100 - 1e-8) / 100);
}

export function hangingCord(cord) {
  const start = cord.ring ? 1.38 : .63;
  const rise = cord.ring ? .12 + cord.thickness / 2 : start;
  const height = cord.beadSize * beadHeight(cord.beadShape);
  const pitch = height + cord.beadGap;
  const length = cord.length - start;
  const capacity = Math.max(1, Math.floor((length * .8 + cord.beadGap) / pitch));
  const count = cord.style === 'beaded' ? Math.min(capacity, cord.beadCount) : 0;
  const beads = Array.from({ length: count }, (_, i) => .5 + (i - (count - 1) / 2) * pitch / length);
  return { start, rise, beads, capacity };
}

// Project a two-ply cord, alternating the strand in front at each crossing.
export function braidSvg(points, thickness, color, braidColor, pitch = 3.6) {
  const lengths = [0];
  for (let i=1;i<points.length;i++) {
    lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  }
  const length = lengths.at(-1);
  const steps = Math.max(2, Math.round(2*length / (pitch*thickness)));
  let result = '', k = 1;
  for (let i=0;i<steps;i++) {
    const paths = ['', ''];
    for (let j=0;j<=6;j++) {
      const s = (i+j/6)*length/steps;
      while (k<points.length-1 && lengths[k]<s) k++;
      const [x,y] = points[k-1], dx=points[k][0]-x, dy=points[k][1]-y;
      const len=Math.max(.00001,lengths[k]-lengths[k-1]), f=(s-lengths[k-1])/len;
      for (let b=0;b<2;b++) {
        const offset=(b ? 1 : -1)*thickness*.23*Math.cos(Math.PI*(i+j/6))/len;
        paths[b]+=(j?'L':'M')+(x+dx*f-dy*offset).toFixed(3)+' '+(y+dy*f+dx*offset).toFixed(3);
      }
    }
    for (const b of [i%2,1-i%2]) result+=`<path d="${paths[b]}" stroke="${b?braidColor:color}" stroke-width="${thickness*.55}" fill="none" stroke-linecap="round"/>`;
  }
  return result;
}

export function cordSpread(cord, f) {
  const wanted = cord.style === 'beaded' ? Math.max(.64, cord.beadSize * .64) : .64;
  const neck = cord.ring ? .12 + cord.thickness / 2 : .63;
  const width = neck + (wanted - neck) * Math.min(1, f * 10);
  return width * Math.min(1, (1 - f) * 10, 1 - .35 * f + (cord.style === 'beaded' ? .3 : 0));
}

export function computeAigalaLayout(rawDesign) {
  const design = parseAigala(rawDesign);
  const { cord, eye, pompoms, tails } = design;
  const activeCorners = new Set(cornerPompomIndexes(pompoms.placement, eye.arms));
  const hasTopPompom = activeCorners.has(0);
  const bottomIdx = Math.floor(eye.arms / 2);
  const hasBottomPompom = activeCorners.has(bottomIdx);

  const rxCm = eye.size;
  const ryCm = eye.size * eye.aspect;
  const topAnchorOffsetCm = hasTopPompom ? pompoms.radius * 0.65 : Math.max(0.2, eye.stickOverhang * 0.45);
  const bottomAnchorOffsetCm = hasBottomPompom ? pompoms.radius * 0.72 : Math.max(0.2, eye.stickOverhang * 0.4);

  const suspension = hangingCord(cord);
  const cordLenM = cord.length * CM_TO_M;
  const eyeTopAttachY = -cordLenM;
  const eyeCenterY = eyeTopAttachY - (ryCm + topAnchorOffsetCm) * CM_TO_M;
  const eyeTopLocalM = (ryCm + topAnchorOffsetCm) * CM_TO_M;
  const eyeBottomLocalM = -(ryCm + bottomAnchorOffsetCm) * CM_TO_M;

  const branchCount = tails.branches.length;
  const vertices = eyeVertices(eye);
  const branches = tails.branches.map((branch, bIndex) => {
    const spreadRatio = branchCount <= 1 ? 0 : (bIndex / (branchCount - 1) - 0.5) * 2;
    const side = tails.corners && spreadRatio !== 0;
    const right = Math.ceil(eye.arms / 4);
    const vertex = side ? (spreadRatio < 0 ? eye.arms - right : right) : bottomIdx;
    const [vx, vy] = vertices[vertex];
    const anchorXCm = side ? vx : branchCount <= 1
      ? 0
      : spreadRatio * (hasBottomPompom ? Math.min(0.45, pompoms.radius * 0.28) : 0.28);
    const anchorYCm = side ? vy - (activeCorners.has(vertex) ? pompoms.radius * .96 : 0) : hasBottomPompom
      ? -(ryCm + pompoms.radius * 0.78)
      : -(ryCm + eye.stickOverhang * 0.25);
    const targetXCm = side ? vx : branchCount <= 1
      ? 0
      : spreadRatio * tails.forkSpread * (branchCount === 2 ? 0.5 : 0.85);
    const forkRampM = 0.018;

    const particles = [];
    const attachments = [];
    let cursorY = 0; // relative to branch anchor in meters (downward negative)
    const addParticle = (yMeters, mass, radiusMeters, kind, nodeIndex) => {
      const idx = particles.length;
      const ramp = idx === 0 ? 0 : clamp(-yMeters / forkRampM, 0, 1);
      const dxM = (targetXCm - anchorXCm) * CM_TO_M * ramp;
      particles.push({
        index: idx,
        localPos: [dxM, yMeters, 0],
        worldInit: [anchorXCm * CM_TO_M + dxM, eyeCenterY + anchorYCm * CM_TO_M + yMeters, 0],
        mass,
        radius: radiusMeters,
        kind,
        nodeIndex,
      });
      return idx;
    };

    // Pin particle 0 at the branch anchor tucked into bottom pompom/apex
    addParticle(0, 0.01, 0.004, 'anchor', -1);

    branch.nodes.forEach((node, nIndex) => {
      // Beads following a solid node start at its lower rim, not its centre.
      if (node.type === 'beads' && ['pompom', 'miniEye'].includes(branch.nodes[nIndex - 1]?.type)) {
        addParticle(cursorY, .003, .001, 'exit', nIndex);
      }
      if (node.type === 'cord') {
        const segs = Math.max(2, Math.min(5, Math.round(node.length / 1.4)));
        const startIdx = particles.length - 1;
        const stepM = (node.length * CM_TO_M) / segs;
        for (let s = 1; s <= segs; s++) {
          cursorY -= stepM;
          addParticle(cursorY, 0.004, node.thickness * 0.5 * CM_TO_M, 'cord', nIndex);
        }
        attachments.push({
          kind: 'cord',
          nodeIndex: nIndex,
          node,
          startParticle: startIdx,
          endParticle: particles.length - 1,
        });
      } else if (node.type === 'beads') {
        const count = node.count;
        const centerI = Math.floor(count / 2);
        const beadPositions = [];
        const startIdx = particles.length - 1;
        let totalSpanCm = 0;
        const sizesCm = [];
        for (let i = 0; i < count; i++) {
          const isAccent = node.accentCenter && i === centerI;
          const bSize = isAccent ? node.accentSize : node.size;
          const hCm = bSize * beadHeight(isAccent ? 'oval' : node.shape) + node.spacing;
          sizesCm.push({ bSize, hCm, isAccent });
          totalSpanCm += hCm;
        }
        // Group beads along 1..3 physics particles for taut bead-strand rigidity
        const segs = Math.max(1, Math.min(4, Math.ceil(totalSpanCm / 1.6)));
        const segLenM = (totalSpanCm * CM_TO_M) / segs;
        const startY = cursorY;
        for (let s = 1; s <= segs; s++) {
          cursorY -= segLenM;
          addParticle(cursorY, 0.006, node.size * 0.55 * CM_TO_M, 'beads', nIndex);
        }
        let accCm = 0;
        for (let i = 0; i < count; i++) {
          const { bSize, hCm, isAccent } = sizesCm[i];
          const midCm = accCm + hCm * 0.5;
          accCm += hCm;
          beadPositions.push({
            t: clamp(midCm / Math.max(0.01, totalSpanCm), 0, 1),
            sizeCm: bSize,
            isAccent,
            color: isAccent ? node.accentColor : node.colors[i % node.colors.length],
            shape: isAccent ? 'oval' : node.shape,
          });
        }
        attachments.push({
          kind: 'beads',
          nodeIndex: nIndex,
          node,
          startParticle: startIdx,
          endParticle: particles.length - 1,
          startY,
          endY: cursorY,
          beadPositions,
        });
      } else if (node.type === 'pompom') {
        const gapM = 0.35 * CM_TO_M;
        const radM = node.radius * CM_TO_M;
        cursorY -= gapM + radM;
        const pIdx = addParticle(cursorY, 0.016 * Math.pow(node.radius, 1.5), radM * 0.95, 'pompom', nIndex);
        cursorY -= radM;
        attachments.push({
          kind: 'pompom',
          nodeIndex: nIndex,
          node,
          particle: pIdx,
          prevParticle: Math.max(0, pIdx - 1),
        });
      } else if (node.type === 'miniEye') {
        const radM = node.size * CM_TO_M;
        cursorY -= 0.45 * CM_TO_M + radM;
        const pIdx = addParticle(cursorY, 0.022, radM * 0.85, 'miniEye', nIndex);
        cursorY -= radM;
        attachments.push({
          kind: 'miniEye',
          nodeIndex: nIndex,
          node,
          particle: pIdx,
          prevParticle: Math.max(0, pIdx - 1),
        });
      } else if (node.type === 'tassel') {
        const capDrop = 0.55 * CM_TO_M;
        cursorY -= capDrop;
        const capIdx = addParticle(cursorY, 0.01, 0.006, 'tasselCap', nIndex);
        const tailM = node.length * CM_TO_M;
        cursorY -= tailM;
        const tipIdx = addParticle(cursorY, 0.014, 0.014, 'tasselTip', nIndex);
        attachments.push({
          kind: 'tassel',
          nodeIndex: nIndex,
          node,
          capParticle: capIdx,
          tipParticle: tipIdx,
          prevParticle: Math.max(0, capIdx - 1),
        });
      }
    });

    const lengthCm = Math.abs(cursorY / CM_TO_M);
    return {
      index: bIndex,
      spreadRatio,
      anchorLocal: [anchorXCm * CM_TO_M, anchorYCm * CM_TO_M, 0],
      anchorWorld: [anchorXCm * CM_TO_M, eyeCenterY + anchorYCm * CM_TO_M, 0],
      particles,
      attachments,
      lengthCm: round2(lengthCm),
    };
  });

  const maxTailCm = branches.reduce((m, b) => Math.max(m, b.lengthCm -
    (tails.corners ? Math.max(0, b.anchorLocal[1] / CM_TO_M + ryCm + bottomAnchorOffsetCm) : 0)), 0);
  const totalHeightCm = round2(cord.length + (ryCm * 2) + topAnchorOffsetCm + bottomAnchorOffsetCm + maxTailCm);
  const nodeCount = 1 + eye.rings.length + activeCorners.size + branches.reduce((s, b) => s + b.attachments.length, 0);

  return {
    design,
    cmToM: CM_TO_M,
    rxCm,
    ryCm,
    cordLenM,
    suspension,
    eyeTopAttachY,
    eyeCenterY,
    eyeTopLocalM,
    eyeBottomLocalM,
    activeCorners,
    branches,
    totalHeightCm,
    nodeCount,
  };
}

function escapeXml(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function darkenHex(hex, factor = 0.58) {
  const clean = validHex(hex, '#df1720').slice(1);
  const r = Math.round(parseInt(clean.slice(0, 2), 16) * factor);
  const g = Math.round(parseInt(clean.slice(2, 4), 16) * factor);
  const b = Math.round(parseInt(clean.slice(4, 6), 16) * factor);
  return `#${[r, g, b].map(v => clamp(v, 0, 255).toString(16).padStart(2, '0')).join('')}`;
}

export function pompomSvg(cx, cy, r, color, { fluff, style, pileLength, density, mottling, yarnThickness }, compact = false) {
  const safeCol = escapeXml(color);
  if (style === 'velvet') {
    return `<g fill="${safeCol}"><circle cx="${cx}" cy="${cy}" r="${r * (1 + .045 * fluff)}" opacity=".22"/><circle cx="${cx}" cy="${cy}" r="${r}"/></g>`;
  }
  if (style === 'yarn') {
    // Project the cut ends from rim to pole. Shorter foreshortened lengths
    // cover the centre with the same yarn, without a separate circular fill.
    const profile = cutYarnProfile(r, yarnThickness, density, fluff);
    const width = Math.max(profile.width, compact ? .105 * r : 0);
    const count = Math.max(8, Math.round(profile.count * .5 * profile.width / width));
    const paths = [];
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996323 + .23 * Math.sin(i * 3.89), z = (i + 1) / count;
      const trim = profile.trim * Math.sin(i * 41.77);
      const reach = Math.sqrt(1 - z*z) * (1 + trim) * Math.max(.68, 1 - width / (2 * r));
      const x = Math.cos(a) * r * reach + width * (.08 + .28 * fluff) * Math.sin(21.97*i);
      const y = Math.sin(a) * r * reach + width * (.08 + .28 * fluff) * Math.cos(9.34*i);
      const k = i < count * .42 ? 0 : .62 + .19 * Math.sin(i * 3.7);
      const shade = darkenHex(color, .87 + .1 * Math.sin(i * 17.53) + .03 * z);
      paths.push(`<path stroke="${shade}" d="M${(x*k).toFixed(3)} ${(y*k).toFixed(3)}L${x.toFixed(3)} ${y.toFixed(3)}"/>`);
    }
    return `<g transform="translate(${cx} ${cy})" stroke-linecap="round" stroke-width="${width.toFixed(3)}">${paths.join('')}</g>`;
  }
  const length = Math.min(r * .32, pileLength * .1);
  const count = Math.round(54 + density * 100);
  const contour = Array.from({ length: count }, (_, i) => {
    const a = 2 * Math.PI * i / count;
    const edge = r + length * (.27 + fluff * .64) * Math.sin(i * 2.4 + cx);
    return [(cx + Math.cos(a) * edge).toFixed(3), (cy + Math.sin(a) * edge).toFixed(3)].join(' ');
  });
  return `<path d="M${contour.join('L')}Z" fill="${safeCol}" stroke="${darkenHex(color, 1 - .42 * mottling)}" stroke-width="${length * .44}" stroke-linejoin="round"/>`;
}

function eyeSvgMarkup(cx, cy, eye) {
  const { rings, stickRadius, stickColor, stickOverhang } = eye;
  const out = [];
  const xy = ([x, y]) => x.toFixed(3) + ' ' + (-y).toFixed(3);
  const line = points => 'M' + points.map(xy).join('L');
  const stroke = (d, color, width) => out.push(`<path d="${d}" stroke="${escapeXml(color)}" stroke-width="${width.toFixed(3)}"/>`);
  function drawLayer(rotation, scale) {
    const { poles, runs, finish, radius, ties, thread } = eyeWinding(eye, scale);
    out.push(`<g transform="translate(${cx} ${cy}) rotate(${rotation})" fill="none" stroke-linecap="round" stroke-linejoin="round">`);
    for (const { back, span, band } of runs) {
      if (back) stroke(line([span[0], span.at(-1)]), rings[band].color, radius * 2);
    }
    for (let i = poles.length / 2 - 1; i >= 0; i--) {
      const { x, y, length } = poles[i], end = length + stickOverhang;
      stroke(line([[-x * end, -y * end], [x * end, y * end]]), stickColor, 2 * stickRadius);
    }
    for (const tie of ties) stroke(line(tie), rings[0].color, thread * 2);
    for (const { wrap, span, band, back } of runs) {
      if (back) {
        if (wrap.length > 1) stroke(line(wrap.slice(0, 6)), rings[band].color, radius * 2);
        continue;
      }
      // Orthographic projection: the straight span needs only its endpoints.
      const front = wrap.slice(-6);
      const d = (wrap.length > 11 ? line(wrap.slice(0, 6)) : '') + line([...front, span.at(-1)]);
      stroke(d, rings[band].color, radius * 2);
      stroke(d, '#ffffff21', radius * .52);
    }
    stroke(line(finish.slice(0, 6)), rings.at(-1).color, radius * 2);
    out.push('</g>');
  }
  if (eye.doubleLayer) drawLayer(-180 / eye.arms, .94);
  drawLayer(0, 1);
  return out.join('');
}

// Metal and nacre finishes tint the cycle colours in both preview formats.
export function beadColor(hex, material) {
  const weight = {gold:.85,silver:.88,pearl:.74,wood:.83,ceramic:.68,jade:.6}[material];
  if (!weight) return hex;
  const finish = BEAD_RAMPS[material][1].slice(1);
  return '#' + [0, 2, 4].map(i => {
    const a = parseInt(hex.slice(i + 1, i + 3), 16);
    const b = parseInt(finish.slice(i, i + 2), 16);
    const channel = (a ** 2.2 * (1 - weight) + b ** 2.2 * weight) ** (1 / 2.2);
    return Math.round(channel).toString(16).padStart(2, '0');
  }).join('');
}

export function svgBead(x, y, size, shape, hex, material) {
  const color = beadColor(hex, material);
  const rx = size * .5 * (shape === 'rice' ? .74 : shape === 'oval' ? .86 : 1);
  const ry = size * .5 * beadHeight(shape);
  if (shape === 'disc' || shape === 'barrel') return `<rect x="${x-rx}" y="${y-ry}" width="${2*rx}" height="${2*ry}" rx="${ry*.36}" fill="${color}"/>`;
  if (shape === 'bicone' || shape === 'facet') return `<path d="M${x} ${y-ry}l${rx} ${ry} -${rx} ${ry} -${rx} -${ry}Z" fill="${color}"/>`;
  return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"/>`;
}

export function exportAigalaSvg(rawDesign, interactive = false) {
  const layout = computeAigalaLayout(rawDesign);
  const { design, rxCm, ryCm, activeCorners, branches, totalHeightCm } = layout;
  const { cord, eye, pompoms } = design;

  const halfSpanX = Math.max(rxCm + (activeCorners.size ? pompoms.radius : eye.stickOverhang) + 1.8, 7.5);
  const cx = 0;
  const eyeY = -layout.eyeCenterY / CM_TO_M; // SVG +Y is down

  const items = [];
  // The editor uses the same geometry as the exported drawing, with selectable groups.
  const begin = (label, attrs) => {
    if (interactive) items.push(`<g role="button" tabindex="0" aria-label="${label}" ${attrs}><title>${label}</title>`);
  };
  const end = () => { if (interactive) items.push('</g>'); };
  begin('挂绳', 'data-ag-cord-select');
  const { start, rise, beads } = layout.suspension;
  if (cord.ring) items.push('<circle cy=".74" r=".64" fill="none" stroke="#bb894c" stroke-width=".21"/>');
  for (const sign of [-1, 1]) {
    const color = cord.color;
    const line = Array.from({ length: 25 }, (_, i) => {
      const f = i / 24;
      return [sign * cordSpread(cord, f), start + f * (cord.length - start)];
    });
    const bow = cord.ring ? '0 ' + (start - rise) : '0 0';
    if (cord.style === 'braided') {
      const turn = Array.from({length:12},(_,i)=>{
        const a = i*Math.PI/24;
        return [sign*rise*Math.sin(a),start-rise*Math.cos(a)];
      });
      items.push(braidSvg(turn.concat(line),cord.thickness,color,cord.braidColor));
    } else items.push(`<path d="M${bow} Q${sign * rise} ${start-rise} ${line.map(p => p.map(v => v.toFixed(3)).join(' ')).join(' L')}" fill="none" stroke="${color}" stroke-width="${cord.thickness}" stroke-linecap="round"/>`);
    for (const f of beads) items.push(svgBead(sign * cordSpread(cord, f), start + f * (cord.length - start), cord.beadSize, cord.beadShape, cord.braidColor, cord.beadMaterial));
  }

  end();
  begin('主菱形', 'data-ag-part="eye"');
  items.push(eyeSvgMarkup(cx, eyeY, eye));
  end();

  // Corner pompoms
  const verts = eyeVertices(eye);
  for (let i = 0; i < verts.length; i++) {
    if (!activeCorners.has(i)) continue;
    const [vx, vy] = verts[i];
    const px = cx + vx;
    const py = eyeY - vy;
    begin(`第 ${i+1} 个角绒球`, `data-ag-part="pompoms" data-corner="${i}"`);
    if (pompoms.arrangement === 'paired') {
      items.push(pompomSvg(px + pompoms.radius * 0.34, py - pompoms.radius * 0.22, pompoms.radius * 0.92, pompomBackColorAt(pompoms, i, eye.arms), pompoms));
    }
    items.push(pompomSvg(px, py, pompoms.radius, pompomColorAt(pompoms, i, eye.arms), pompoms));
    end();
  }

  // Hanging tail branches (all coordinates derived directly from worldInit so anchors never drift)
  const ptCm = (branch, idx) => {
    const w = branch.particles[idx].worldInit;
    return [w[0] / CM_TO_M, -w[1] / CM_TO_M];
  };
  for (const branch of branches) {
    const [ax, ay] = ptCm(branch, 0);
    items.push(`<circle cx="${ax.toFixed(2)}" cy="${ay.toFixed(2)}" r="0.22" fill="#9e875c" fill-opacity="0.75"/>`);
    for (const att of branch.attachments) {
      begin(`第 ${branch.index+1} 股第 ${att.nodeIndex+1} 个${TAIL_NODE_TYPES[att.kind]}`,
        `data-ag-sel-node="${att.nodeIndex}" data-col="${branch.index}"`);
      if (att.kind === 'cord') {
        const segs = [];
        for (let k = att.startParticle; k <= att.endParticle; k++) {
          const [px, py] = ptCm(branch, k);
          segs.push(`${k === att.startParticle ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`);
        }
        const d = segs.join(' ');
        if (att.node.style === 'braided') {
          items.push(braidSvg([ptCm(branch,att.startParticle),ptCm(branch,att.endParticle)],
            att.node.thickness,att.node.color,att.node.braidColor));
        } else items.push(`<path d="${d}" fill="none" stroke="${escapeXml(att.node.color)}" stroke-width="${att.node.thickness.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`);
      } else if (att.kind === 'beads') {
        const [x0, y0] = ptCm(branch, att.startParticle);
        const [x1, y1] = ptCm(branch, att.endParticle);
        items.push(`<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${att.node.threadColor}" stroke-width="${att.node.threadSize}"/>`);
        for (const bp of att.beadPositions) {
          items.push(svgBead(x0 + (x1-x0)*bp.t, y0 + (y1-y0)*bp.t, bp.sizeCm, bp.shape, bp.color, att.node.material));
        }
      } else if (att.kind === 'pompom') {
        const [lx, ly] = ptCm(branch, att.prevParticle);
        const [px, py] = ptCm(branch, att.particle);
        items.push(`<line x1="${lx.toFixed(2)}" y1="${ly.toFixed(2)}" x2="${px.toFixed(2)}" y2="${py.toFixed(2)}" stroke="#d8cfc0" stroke-width="0.16" stroke-linecap="round"/>`);
        if (att.node.paired) {
          items.push(pompomSvg(px + att.node.radius * 0.34, py - att.node.radius * 0.22, att.node.radius * 0.92, att.node.backColor, att.node));
        }
        items.push(pompomSvg(px, py, att.node.radius, att.node.color, att.node));
      } else if (att.kind === 'miniEye') {
        const [lx, ly] = ptCm(branch, att.prevParticle);
        const [px, py] = ptCm(branch, att.particle);
        items.push(`<line x1="${lx.toFixed(2)}" y1="${ly.toFixed(2)}" x2="${px.toFixed(2)}" y2="${py.toFixed(2)}" stroke="#d8cfc0" stroke-width="0.16" stroke-linecap="round"/>`);
        items.push(eyeSvgMarkup(px, py, miniEyeConfig(att.node, eye)));
      } else if (att.kind === 'tassel') {
        const [lx, ly] = ptCm(branch, att.prevParticle);
        const [capX, capY] = ptCm(branch, att.capParticle);
        const [tipX, tipY] = ptCm(branch, att.tipParticle);
        items.push(`<line x1="${lx.toFixed(2)}" y1="${ly.toFixed(2)}" x2="${capX.toFixed(2)}" y2="${capY.toFixed(2)}" stroke="${escapeXml(att.node.capColor)}" stroke-width="0.18" stroke-linecap="round"/>`);
        const halfSpread = att.node.length * att.node.spread * 0.68;
        const strands = Math.min(18, att.node.strandCount);
        for (let s = 0; s < strands; s++) {
          const u = strands === 1 ? 0 : (s / (strands - 1) - 0.5) * 2;
          const col = att.node.colors[s % att.node.colors.length];
          items.push(`<line x1="${(capX + u * 0.22).toFixed(2)}" y1="${capY.toFixed(2)}" x2="${(tipX + u * halfSpread).toFixed(2)}" y2="${tipY.toFixed(2)}" stroke="${escapeXml(col)}" stroke-width="0.22" stroke-linecap="round"/>`);
        }
        items.push(`<rect x="${(capX - 0.36).toFixed(2)}" y="${(capY - 0.32).toFixed(2)}" width="0.72" height="0.48" rx="0.16" fill="${escapeXml(att.node.capColor)}"/>`);
      }
      end();
    }
  }

  const minX = -halfSpanX;
  const width = halfSpanX * 2;
  const height = Math.max(18, totalHeightCm + 2.2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX.toFixed(2)} -0.6 ${width.toFixed(2)} ${height.toFixed(2)}" width="360" height="${Math.round(360 * height / width)}">${items.join('')}</svg>`;
}

export function randomDesign(design, action, random = Math.random) {
  const d = structuredClone(design);
  const pick = values => values[Math.floor(random() * values.length)];
  d.presetId = 'custom';
  if (action !== 'randomize') {
    d.eye.arms = pick([4,6,8].filter(n => n !== d.eye.arms));
    // Diameter in tenths of a millimetre, stored as radius in centimetres.
    d.eye.stickRadius = pick([10,12,14,15,16,17,18,20,24]) / 200;
    const bands = d.eye.rings;
    const bandCount = pick([4,5,6,7,8,9].filter(n => n !== bands.length));
    const yarn = [...new Set(bands.map(band => band.color))];
    // A combination can introduce new yarn even when the source is monochrome.
    if (action === 'random-both' && yarn.length < 4) {
      for (const {color} of DEANG_YARN_PALETTE) {
        if (!yarn.includes(color)) yarn.push(color);
        if (yarn.length === 4) break;
      }
    }
    // Draw without replacement within each cycle.
    let pool = [], last;
    d.eye.rings = Array.from({length:bandCount}, () => {
      if (!pool.length) pool = [...yarn];
      const color = pick(pool.length > 1 ? pool.filter(c => c !== last) : pool);
      pool.splice(pool.indexOf(color), 1);
      last = color;
      return {color, turns:pick([1,2,2,3,3,4,5,6])};
    });
    d.eye.doubleLayer = random() < .3;
    d.eye.aspect = pick([.88,1,1.18]);
    d.pompoms.placement = pick(['all','vertical','sides']);
    const source = d.tails.branches.length ? d.tails.branches : defaultAigala().tails.branches;
    const count = pick([1,2,3]);
    d.tails.corners = count > 1 && random() < .5;
    d.tails.branches = Array.from({length:count}, (_,i) => {
      const b = structuredClone(source[d.tails.symmetric ? 0 : i % source.length]);
      if (!i || !d.tails.symmetric) {
        const end = b.nodes.at(-1).type === 'tassel' ? b.nodes.pop() : null;
        // Resample a count, independent of how many times the dice were rolled.
        const balls = b.nodes.filter(n => n.type === 'pompom');
        const other = b.nodes.length - balls.length + Number(!!end);
        const target = clamp(pick([0,1,1,2,3]), other ? 0 : 1, 8 - other);
        let kept = 0;
        b.nodes = b.nodes.filter(n => n.type !== 'pompom' || ++kept <= target);
        for (let j = balls.length; j < target; j++) {
          const ball = balls.length ? structuredClone(pick(balls)) :
            parseTailNode({type:'pompom', color:pick(d.pompoms.colors)}, j);
          b.nodes.splice(Math.floor(random() * (b.nodes.length + 1)), 0, ball);
        }
        if (b.nodes.length > 1 && random() < .5) b.nodes.reverse();
        if (end) b.nodes.push(end);
      }
      return b;
    });
  }
  if (action !== 'random-structure') {
    const palette = DEANG_YARN_PALETTE.map(p => p.color);
    const colors = new Map();
    // Distinct band colours must not collapse into one stripe after recolouring.
    if (action === 'random-both') {
      const available = new Set(palette);
      for (const {color} of d.eye.rings) {
        if (colors.has(color)) continue;
        const replacement = pick([...available].filter(c => c !== color));
        colors.set(color, replacement);
        available.delete(replacement);
      }
    }
    function recolor(obj) {
      for (const [key,value] of Object.entries(obj)) {
        if (typeof value === 'object' && value) recolor(value);
        else if (key !== 'stickColor' && typeof value === 'string' && HEX_RE.test(value)) {
          if (!colors.has(value)) colors.set(value,pick(palette.filter(c => c !== value)));
          obj[key] = colors.get(value);
        }
      }
    }
    recolor(d);
  }
  if (d.tails.symmetric) for (const b of d.tails.branches.slice(1)) b.nodes = structuredClone(d.tails.branches[0].nodes);
  return d;
}

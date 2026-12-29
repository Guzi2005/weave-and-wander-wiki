import {wikiSetts} from './wiki-setts.js';
import {plaids,fromPlaid} from './hickman.js';
import { MAX_BANDS, validateProject, expandedBands, threadCount, makeTile, PRESETS, fromPreset } from './weave.js';

const cream = '#eee9dc', ink = '#30383d', blue = '#405d7b', red = '#9c4145', green = '#365747';
export const PATTERNS = [
  { id: 'gingham', name: '维希格', english: 'Gingham', family: '等宽色织', description: '双色等宽经纬以平纹交织，形成浅、深及混色的三种方格。改成斜纹后不再是这个平纹模板。', colors: [cream, blue], widths: [12, 12], weave: 'plain' },
  { id: 'buffalo', name: '大方格', english: 'Buffalo check', family: '等宽色织', description: '两种颜色以较宽的等宽条带交织，重点是大块尺度；这里使用平纹结构示范，不规定唯一织法。', colors: [red, ink], widths: [40, 40], weave: 'plain' },
  { id: 'shepherd', name: '牧羊人格', english: "Shepherd’s check", family: '等宽色织', description: '黑白等宽条带的 2/2 斜纹方格；细看边缘能看到斜纹锯齿。与千鸟格属于相近的双色斜纹结构。', colors: [cream, ink], widths: [12, 12], weave: 'twill' },
  { id: 'houndstooth', name: '千鸟格', english: 'Houndstooth', family: '等宽色织', description: '4 根浅色与 4 根深色经纬，配合 2/2 斜纹，产生齿状轮廓。不是给方格贴一张千鸟图片。', colors: [cream, ink], widths: [4, 4], weave: 'twill' },
  { id: 'pin', name: '针点格', english: 'Pin check', family: '等宽色织', description: '经线浅深逐根交替，纬线保持浅色，以平纹形成离散深色小点。不能把经纬都设为逐根同相交替，否则会出现条纹效应；实物尺度还取决于纱线密度。', colors: [cream, blue], widths: [1, 1], weftColors: [cream], weftWidths: [1], weave: 'plain' },
  { id: 'mini', name: '迷你格', english: 'Mini check', family: '等宽色织', description: '以 2 根为宽度的双色小格，是尺度模板，不是独立的传统登记纹样。与针点格区别在条带宽度。', colors: [cream, ink], widths: [2, 2], weave: 'plain' },
  { id: 'graph', name: '细线方格', english: 'Graph check', family: '线格与复合格', description: '大面积浅底与单根细线相交。经纬等距时形成方格，取消联动可编辑成长方形网格。', colors: [cream, blue], widths: [24, 1], weave: 'plain' },
  { id: 'windowpane', name: '窗格', english: 'Windowpane', family: '线格与复合格', description: '宽底色带配窄对比线，形成疏朗窗框；本模板用 48:2 的宽窄关系与斜纹。', colors: [ink, cream], widths: [48, 2], weave: 'twill' },
  { id: 'tattersall', name: '双色线格', english: 'Tattersall', family: '线格与复合格', description: '同一浅底上交替出现两种颜色的细线。一个循环必须保留两条不同颜色的框线，不能只换窗口底色。', colors: [cream, red, cream, blue], widths: [24, 2, 24, 2], weave: 'plain' },
  { id: 'glen', name: '格伦复合格', english: 'Glen check', family: '线格与复合格', description: '宽、窄双色斜纹小格组合成较大分区，再加入蓝色框线。是 Glen / Prince of Wales 结构练习，不指认任何历史原版。', colors: [cream, ink, cream, ink, cream, ink, cream, ink, cream, ink, cream, ink, cream, ink, blue, ink], widths: [4, 4, 4, 4, 4, 4, 4, 4, 2, 2, 2, 2, 2, 2, 2, 2], weave: 'twill' },
  { id: 'gun-club', name: '三色猎装格', english: 'Gun club check', family: '线格与复合格', description: '浅底、棕红、蓝绿三个颜色的等宽条带，以 2/2 斜纹构成复合小格。这是结构示范而非指定产地样本。', colors: [cream, '#87604c', cream, green], widths: [8, 8, 8, 8], weave: 'twill' },
  { id: 'madras', name: '多色不等宽格', english: 'Madras', family: '多色 sett', description: '多色、不等宽且经纬不完全相同的平纹交织。这里抽象它的配色与宽度变化，不把任意彩色格纹称为某块传统面料。', colors: [cream, red, '#dcab50', blue, green, cream], widths: [20, 8, 3, 14, 5, 2], weftWidths: [14, 3, 7, 20, 2, 8], weave: 'plain' },
  { id: 'tartan-study', name: '对称 tartan 练习', english: 'Tartan · unregistered study', family: '多色 sett', description: '多色纱线序列在两个端点之间折返，并以 2/2 斜纹交织。此配方为工坊练习，不属于任何 clan，也没有登记身份。', colors: [blue, green, ink, red, ink, cream], widths: [16, 24, 4, 12, 4, 2], weave: 'twill', mirror: true },
  { id: 'checkerboard', name: '棋盘格', english: 'Checkerboard', family: '几何图形', description: '两色实心方块交替，不含经纬相遇产生的混色块。因此单独用几何着色生成，不伪装成双色平纹。', colors: [cream, ink], geometry: { type: 'checkerboard', cell: 32, line: 2 } },
  { id: 'harlequin', name: '双色菱形格', english: 'Harlequin', family: '几何图形', description: '双色菱形铺满平面；不带 Argyle 的斜向覆盖细线。这里只生成等轴菱形的几何配色。', colors: [cream, red], geometry: { type: 'harlequin', cell: 48, line: 2 } },
  { id: 'argyle', name: '阿盖尔菱形格', english: 'Argyle', family: '几何图形', description: '底色与两种菱形色交错，再叠加穿过菱形的斜向细线。它不是旋转后的 tartan sett，本模板为平面几何示意，不模拟针织组织。', colors: [cream, blue, red, ink], geometry: { type: 'argyle', cell: 48, line: 2 } },
];

export function fromPattern(id) {
  const p = PATTERNS.find(pattern => pattern.id === id);
  const warp = p.colors.map((color, i) => ({ color, width: p.widths?.[i] ?? 8 }));
  const weft = p.weftColors ? p.weftColors.map((color, i) => ({ color, width: p.weftWidths[i] })) : warp.map((band, i) => ({ ...band, width: p.weftWidths?.[i] ?? band.width }));
  return validateProject({ version: 1, name: p.name, warp, weft, linked: !p.weftWidths, mirror: !!p.mirror, weave: p.weave ?? 'plain', texture: 0.3, scale: 1, palette: 0, origin: `template:${id}`, ...(p.geometry ? { geometry: { ...p.geometry } } : {}) });
}
export function structureKey(project) {
  return JSON.stringify({ draft:project.draft, warp: project.warp, weft: project.linked ? project.warp : project.weft, linked: project.linked, mirror: project.mirror, weave: project.geometry ? null : project.weave, geometry: project.geometry ?? null });
}
export function bandCode(bands) {
  return bands.map(b => `${b.color.toUpperCase()}:${b.width}`).join(' ');
}
export function compactCode(bands){
  const tokens=bandCode(bands).split(' '),out=[];
  for(let i=0;i<tokens.length;){
    let length=1,times=1;
    for(let n=1;i+2*n<=tokens.length;n++){
      let j=n;
      while(i+j<tokens.length&&tokens[i+j]===tokens[i+j%n])j++;
      if(Math.floor(j/n)*n-n>length*(times-1)){length=n;times=Math.floor(j/n)}
    }
    const part=tokens.slice(i,i+length).join(' ');
    out.push(times>1?`(${part})×${times}`:part);
    i+=length*times;
  }
  return out.join(' ');
}
export function parseBandCode(text) {
  const input=text.trim().replace(/([()~])/g,' $1 ').replace(/[×*]\s*(\d+)/g,' ×$1 ').trim().split(/\s+/);
  let pos=0;
  function group(depth){
    if(depth>8)throw Error('最多嵌套 8 层');
    const out=[];
    while(pos<input.length&&input[pos]!==')'){
      const reverse=input[pos]==='~';
      if(reverse)pos++;
      if(input[pos]==='('){
        pos++;
        const part=group(depth+1);
        if(!part.length||input[pos++]!==')')throw Error('请检查分组括号');
        if(reverse)part.reverse();
        const count=/^×[1-9]\d?$/.test(input[pos])?Number(input[pos++].slice(1)):1;
        if(out.length+part.length*count>MAX_BANDS)throw Error('展开后最多 64 条');
        for(let i=0;i<count;i++)out.push(...part);
      }else if(reverse)throw Error('倒序需用 ~( … )');
      else out.push(input[pos++]);
    }
    return out;
  }
  const tokens=group(0);
  if(pos!==input.length)throw Error('请检查分组括号');
  if (tokens.length < 1 || tokens.length > MAX_BANDS) throw new Error('请输入 1–64 条「#颜色:根数」，以空格分隔');
  return tokens.map(token => {
    const match = /^(#[0-9a-f]{6}):(\d{1,3})$/i.exec(token);
    if (!match || Number(match[2]) < 1 || Number(match[2]) > 256) throw new Error('格式示例：#EEE9DC:24 #405D7B:2；每条 1–256 根');
    return { color: match[1].toLowerCase(), width: Number(match[2]) };
  });
}
export function expandedCode(project, axis) {
  return bandCode(expandedBands(project.linked ? project.warp : project[axis], project.mirror));
}

const tartanDisplay = { B: '#285080', G: '#28583f', K: '#101010', R: '#ba3434', W: '#f0ede5', Y: '#dfb843', LB: '#82adbf', LG: '#8ca76e', T: '#795541', O: '#d88438' };
// Approximate yarn colours from same-colour crossings in the scanned plates.
const plateColors={
  'menzies':{R:'#f51e35',W:'#fbdcd1'},
  'buchanan':{C:'#802540',K:'#261a20',W:'#fcf6f0'},
  'menzies-2':{C:'#710b19',R:'#ea0b1a',W:'#faefe1'},
  'menzies-3':{G:'#223a2b',LB:'#535591',R:'#e1020d',W:'#e8e6ef'},
  'macleod-dress':{K:'#140700',R:'#890000',Y:'#e4c078'},
  'johnstone':{B:'#18328f',G:'#0a501f',K:'#090914',Y:'#f2f3b3'},
  'johnstone-reduced':{B:'#293c75',G:'#336a4c',K:'#090916',Y:'#d6e7b9'},
  'macpherson':{K:'#1a2630',R:'#c33f42',W:'#f4ede7',Y:'#b7aa60'},
  'mackintosh':{B:'#392963',G:'#3f7c60',R:'#e01532'},
  'dress-stewart':{G:'#77845f',K:'#261110',LB:'#858996',R:'#ba3539',W:'#f0ded6',Y:'#b9aa65'},
};
// Black gives finite loom widths as well as repeat blocks. Tile just one
// A+B cycle, retaining the sample order separately for reproduction.
const blackSetts = [
  ['shepherds-check','Shepherds Check (Twill)',11,8,'W4','B4','第 11 页列经序，第 12 页改织斜纹。',20],
  ['menzies','Menzies',16,176,'R2 W4 R12 W8 R6 W8 R72 W8 R6 W8 R12 W4 R2','W24','B A B，200 根。',18],
  ['buchanan','Buchanan',23,82,'W18 K2 W18','C8 W4 C8 W4 C8 W4 C8','B A B A B，208 根。',24],
  ['menzies-2','Menzies No. 2',26,256,'W48 R6 W4 R2 W8 R2 W4 R6 W48','C10 R6 C2 R2 C2 R40 W4 R40 C2 R2 C2 R6 C10','A B A，384 根。',24],
  ['menzies-3','Menzies No. 3',28,52,'G10 R10 G10','W2 LB4 R10 LB4 W2','B 起、B 止，6 组 B 和 5 组 A 交替，282 根。',20],
  ['macleod-dress','MacLeod Dress',32,102,'Y24 R2 Y24','K16 Y2 K16 Y2 K16','经向 A B A，纬向 A B A B A B。',24],
  ['johnstone','Johnstone',34,254,'G60 K2 G4 Y6 G4 K2 G60','B48 K4 B4 K4 B4 K4 B48','A B，254 根。',24],
  ['johnstone-reduced','Johnstone (Reduced)',36,144,'G30 K2 G4 Y4 G4 K2 G30','B24 K4 B4 K4 B4 K4 B24','绿 30 根、B、A、蓝 24 根。',24],
  ['macpherson','Macpherson (Wide Scarf)',39,260,'W60 R2 W6 R2 W60','K40 W6 K18 Y2 K18 W6 K40','第 38 页列 B，第 39 页宽头巾用 A B A B A。',24],
  ['mackintosh','Mackintosh',41,150,'R6 B12 R48 B12 R6','G24 R8 B2 R8 G24','A B A B A，384 根。',24],
  ['dress-stewart','Dress Stewart',43,226,'W6 LB6 W48 R4 W48 LB6 W6','K12 Y2 K2 W2 K2 G16 R8 K2 R4 W2 R4 K2 R8 G16 K2 W2 K2 Y2 K12','A B A，350 根。',20],
].map(([key,clan,page,ends,a,b,sample,epi])=>({
  id:key+'-black-1959',bookId:'WW-BIB-BLACK-TARTANS-1959',clan,name:clan+' · Black 1959',publication:'1959',verified:'2026-12-26',
  page,ends,sett:a+' '+b,mirror:false,colors:{...tartanDisplay,...plateColors[key]},
  ...(key==='shepherds-check'&&{
    sampleId:'shepherds-check-black-1959-sample',
    colors:{W:'#f2eee7',B:'#396ba2'}
  }),
  countUrl:'https://www2.cs.arizona.edu/patterns/weaving/monographs/bme_tart.pdf#page='+page,
  countSource:'Mary E. Black · The Sett and Weaving of Tartans · PDF 第 '+page+' 页',
  countNote:(page===11?sample:'A 组 '+a+'，B 组 '+b+'。原样整经：'+sample)+' 经密每英寸 '+epi+' 根。',
  colorSource:(plateColors[key]?'按原书织样扫描图估色，非实物测色。':'按原书色名近似显示。')+(b.includes('C')?'C 为绯红。':''),
  note:'按 Black 的织样重建一个经纬循环。'+sample
}));
export const CLANS = [
  { id: 'macdonald-2334', clan: 'MacDonald', name: 'MacDonald', ref: 2334, category: 'Clan/Family', date: '1819-01-01', url: 'https://www.tartanregister.gov.uk/tartanDetails?ref=2334', note: '登记记录将此条目与早期 clan sett 记载联系起来，并提醒其与后来版本有细节差异。官方示图为展示结构而调亮了绿色，不能用来取样精确颜色。' },
  { id: 'macdonald-sleat-2367', clan: 'MacDonald', name: 'MacDonald of Sleat', ref: 2367, category: 'Clan/Family', date: null, url: 'https://www.tartanregister.gov.uk/tartanDetails?ref=2367', note: '与 Armadale Castle 肖像所见纹样的重构有关。登记说明承认重构与原作有差异，不应视为毫无争议的历史原版。' },
  { id: 'macleod-green-2629', coverPhase:1, clan: 'MacLeod', name: 'MacLeod, Green', ref: 2629, category: 'Clan/Family', date: '1831-01-01', url: 'https://www.tartanregister.gov.uk/tartanDetails?ref=2629', verified: '2026-12-05', countUrl: 'https://en.wikipedia.org/wiki/Clan_MacLeod#Clan_tartan', countSource: 'Wikipedia · Clan MacLeod', colorSource: '同页公开十六进制色码；数字示意色', sett: 'R6 K4 G30 K20 BL40 K4 Y8', colors: { R: '#c80000', K: '#101010', G: '#006818', BL: '#1474b4', Y: '#e8c000' }, note: '也称 Hunting / Harris。配方资料中的 STA / STWR 1583 已与 SRT 2629 对应核对。登记关联 Logan《The Scottish Gael》（1831），并记载 1910 年 chief 认可与 clan society 采用；与 Lewis 黄色版本分开收录。' },
  { id: 'macleod-lewis-2640', coverPhase:1, place: 'Lewis', clan: 'MacLeod', name: 'MacLeod of Lewis', ref: 2640, category: 'Clan/Family', date: '1842-01-01', url: 'https://www.tartanregister.gov.uk/tartandetails?ref=2640', verified: '2026-12-05', countUrl: 'https://en.wikipedia.org/wiki/Clan_MacLeod#Clan_tartan', countSource: 'Wikipedia · Clan MacLeod', countNote:'按 Celtus 参考图的 Bk16 Y2 Bk16 Y24 R2 等比加倍，折返时两端不重复。', colorSource: '配色取自 Clan MacLeod。', sett: 'K32 Y4 K32 Y48 R4', colors: { K: '#101010', Y: '#d8b000', R: '#c80000' }, note: '亦称 MacLeod Dress。配方资料中的 STA / STWR 1272 已与 SRT 2640 对应核对。登记关联《Vestiarium Scoticum》（1842）的出版记录，不将出版日期当成中世纪起源证据。' },
  { id: 'black-watch-277', clan: 'Black Watch', name: 'Black Watch (Government)', ref: 277, category: 'Military', date: '1739-01-01', url: 'https://www.tartanregister.gov.uk/tartanDetails?ref=277', verified: '2026-12-05', countUrl: 'https://commons.wikimedia.org/wiki/File:Black_Watch_(Old_Campbell)_tartan,_tileable.png', countSource: 'Wikimedia Commons · SMcCandlish', colorSource: '工坊显示色：深蓝、黑、绿；来源未提供十六进制色码', countNote: '来源用 /B44 … B4/ 标明全根数 pivot。', sett: 'B44 K4 B4 K4 B4 K32 G32 K4 G32 K32 B32 K4 B4', colors: { B: '#203454', K: '#101010', G: '#204c38' }, note: 'Government 1 军用版本，SRT 277 / STA、STWR 207。数值取自 Commons 文件说明所列的 SRT threadcount；登记身份与历史说明另由 SRT 公开页核对。保留 Campbell 条目的独立身份，不按别名合并。' },
  { id: 'campbell-502', clan: 'Campbell', name: 'Campbell', ref: 502, category: 'Clan/Family', date: '1739-01-01', url: 'https://www.tartanregister.gov.uk/tartanDetails?ref=502', note: '记录说明其在十九世纪初被采用为 clan tartan，并与较暗配色的 Black Watch sett 作比较。色调差异与结构差异应分别理解。' },
  { id: 'stewart-royal-3958', clan: 'Stewart', name: 'Stewart, Royal', ref: 3958, category: 'Royal', date: '1800-01-01', url: 'https://www.tartanregister.gov.uk/tartandetails?ref=3958', note: '官方类别为 Royal，不是 Clan/Family。记录可追至约 1800 年 Wilsons 的名称记载；有关 1745 年的关联未获证实。' },
  { id: 'stewart-hunting-4005', clan: 'Stewart', name: 'Stewart, Hunting #1', ref: 4005, category: 'Clan/Family', date: null, url: 'https://www.tartanregister.gov.uk/tartanDetails?ref=4005', note: '登记关联 Wilsons 1819 年 Key Pattern Book；记录同时指出 Wilsons 当时并未把它归作 clan tartan。“Hunting”不是所有同名版本的统一配方。' },
  { id: 'macinnes-2471', clan: 'MacInnes', name: 'MacInnes', ref: 2471, category: 'Clan/Family', date: '1908-01-01', url: 'https://www.tartanregister.gov.uk/tartanDetails?ref=2471', countUrl: 'https://macinnes.org/tartans/tartan1.html', countSource: 'Clan MacInnes International', colorSource: '协会同页公开十六进制色码；数字示意色', countNote: '协会标注半 sett、全根数 pivot。', sett: 'R4 G12 B24 K6 A6 K6 G32 K4 G4 K4 G4 K24 Y4', colors: { A: '#5c8ca8', K: '#101010', B: '#2c2c80', G: '#285800', R: '#c80000', Y: '#e8c000' }, note: '登记名称为 MacInnes，协会页面讨论 Modern / Ancient Hunting 色调。此处只采用协会公开的这组色码，不合并不同色调，也未向登录后的 SRT 数据另行交叉核验。' },
  { id: 'macinnes-red-2472', clan: 'MacInnes', name: 'MacInnes Red (MacGregor-Hastie)', ref: 2472, category: 'Clan/Family', date: null,
    url: 'https://www.tartanregister.gov.uk/tartanDetails.aspx?ref=2472', countUrl: 'https://macinnes.org/tartans/tartan4.html',
    countSource: 'Clan MacInnes International · TS189', colorSource: '采用协会公布的七个色码。', countNote: '按图样以浅蓝和白色为折返点。', verified: '2026-12-21',
    sett: 'A4 G24 R4 G4 R4 G4 R24 Y4 R4 B8 R4 K4 G16 K4 R8 W4',
    colors: { A:'#3c82af', G:'#005020', R:'#dc0000', Y:'#e8c000', B:'#2c4084', K:'#101010', W:'#e0e0e0' },
    note: '采用协会列出的 TS189 色序。同页的 Innes TS1109 仅供对照。' },
  { id: 'macinnes-ancient-hunting-2473', clan: 'MacInnes', name: 'MacInnes Ancient Hunting', ref: 2473, category: 'Clan/Family', date: null,
    url: 'https://www.tartanregister.gov.uk/tartanDetails.aspx?ref=2473', countUrl: 'https://macinnes.org/tartans/tartan2.html',
    countSource: 'Clan MacInnes International · TS1614', colorSource: '采用协会公布的六个色码，LT 为棕色。',
    countNote: '协会原页和登记册都注明，此款也可能是 MacPherson 的 Dress Red。', verified: '2026-12-21',
    sett: 'R4 K4 W2 R6 K4 B6 K4 B6 K8 Y4 LT16 W20 B6 W16',
    colors: { R:'#dc0000', K:'#101010', W:'#e0e0e0', B:'#2c4084', Y:'#e8c000', LT:'#be7832' },
    note: '协会记录的来源为因弗内斯的 Pringles Mill。归属有异说。' },
  { id: 'macinnes-dalgliesh-2475', clan: 'MacInnes', name: 'MacInnes Dress (Dalgliesh)', ref: 2475, category: 'Clan/Family', date: '2005-01-01',
    url: 'https://www.tartanregister.gov.uk/tartanDetails.aspx?ref=2475', countUrl: 'https://macinnes.org/tartans/tartan6.html',
    restricted: true, note: 'TS6766，登记册列有织造限制，仅供查阅。' },
  { id: 'macinnes-dress-2474', clan: 'MacInnes', name: 'MacInnes Dress', ref: 2474, category: 'Clan/Family', date: null, url: 'https://www.tartanregister.gov.uk/tartanDetails?ref=2474', countUrl: 'https://macinnes.org/tartans/tartan3.html', countSource: 'Clan MacInnes International · Regular dress TS923', colorSource: '协会同页公开十六进制色码；数字示意色', countNote: '协会标注半 sett、全根数 pivot。', sett: 'G8 W48 G6 K6 G6 K6 G48 K8 W8 K8 B48 G16 R8', colors: { G: '#005020', W: '#e0e0e0', K: '#101010', B: '#2c4084', R: '#dc0000' }, note: '采用协会页面 Regular dress TS923 配方。该页另有 Dalgliesh 版本，此处不混用。登记日期栏未指定日期，不猜测其创作年代。' },
  { id: 'buchanan-1850-414', clan: 'Buchanan', name: 'Buchanan – 1850 (Official)', ref: 414, category: 'Clan/Family', date: '1850-01-01', url: 'https://www.tartanregister.gov.uk/tartanDetails?ref=414', verified: '2026-12-05', countUrl: 'https://www.theclanbuchanan.com/-tartan?format=amp', countSource: 'The Clan Buchanan · 1850 Smith', colorSource: '工坊显示色；协会提供色名，1850 版本的 B 为中蓝', countNote: '协会公布的非对称完整 sett，按原顺序循环，不折返。', mirror: false, sett: 'B18 G46 K6 B18 K6 Y40 K6 Y40 K6 B18 K6 R40 W6 R40 K6 B18 K6 G46', colors: tartanDisplay, note: '采用协会标作 Buchanan, 1850 Smith 的数值串。SRT 414 / STA、STWR 151 的现登记名为 Buchanan – 1850 (Official)；记录说明 Smith 1850 版以中蓝替换原浅蓝，并记载 2022 年 chief 认可。' },
  { id: 'douglas-1949', clan: 'Douglas', name: 'Douglas · 1949 织造指南', publication: '1949', verified: '2026-12-05', countUrl: 'https://www2.cs.arizona.edu/patterns/weaving/monographs/dhc_tar.pdf#page=7', countSource: 'Harriet C. Douglas · Scotch Tartan Setts · PDF 第 7 页', colorSource: '工坊显示色；原书仅列英文色名，LB 为浅蓝', countNote: '原书 A+B 共 172 根；对称关系已包含在完整序列中，不再折返。', mirror: false, sett: 'B36 W4 B36 G36 LB4 K16 LB4 G36', colors: tartanDisplay, note: '亚利桑那大学公开织造档案中的 1949 指南版本；原书据 Innes 插图编制。保留原书的完整循环与浅蓝细线，作为独立文献版本收录。' },
  { id: 'fraser-1949', clan: 'Fraser', name: 'Fraser · 1949 织造指南', publication: '1949', verified: '2026-12-05', countUrl: 'https://www2.cs.arizona.edu/patterns/weaving/monographs/dhc_tar.pdf#page=7', countSource: 'Harriet C. Douglas · Scotch Tartan Setts · PDF 第 7 页', colorSource: '工坊显示色；原书仅列英文色名', countNote: '原书 A+B 共 200 根；对称关系已包含在完整序列中，不再折返。', mirror: false, sett: 'G22 R4 B22 R4 B22 R4 G22 R48 W4 R48', colors: tartanDisplay, note: '1949 指南的 Fraser 数值版本，完整循环经纬同组。与 Vestiarium Scoticum 等其他文献版本分开标识。' },
  { id: 'gordon-1949', clan: 'Gordon', name: 'Gordon · 1949 织造指南', publication: '1949', verified: '2026-12-05', countUrl: 'https://www2.cs.arizona.edu/patterns/weaving/monographs/dhc_tar.pdf#page=7', countSource: 'Harriet C. Douglas · Scotch Tartan Setts · PDF 第 7 页', colorSource: '工坊显示色；原书仅列英文色名', countNote: '按原书 A–B–C–B（Repeat B）连接，共 250 根；不再折返。', mirror: false, sett: 'K16 B4 K4 B4 K4 B18 K4 B4 K4 B4 K16 G20 Y4 G20 K16 B18 K4 B4 K4 B18 K16 G20 Y4 G20', colors: tartanDisplay, note: '1949 指南版本，两个黑蓝分区之间穿插绿底黄线。保留原书 A–B–C–B 的完整循环，不将 A 段当成整个 sett。' },
  { id: 'scott-vestiarium', clan: 'Scott', name: 'Scott · Vestiarium Scoticum', publication: '1842 原书 / 2007 数字重建', verified: '2026-12-05', countUrl: 'https://commons.wikimedia.org/wiki/File:Scott_tartan_%28Vestiarium_Scoticum%29.png', countSource: 'Wikimedia Commons · Celtus · Modern thread count', colorSource: '工坊显示色；来源仅列色码', countNote: '来源首 G8、末 R8 加粗标明 pivot；Bk 统一记为 K。', sett: 'G8 R6 K2 R56 G28 R8 G8 W6 G8 R8', colors: tartanDisplay, note: 'Celtus 在 Commons 发布的 Vestiarium Scoticum 版本现代根数重建。以来源版本名收录，保留原书与数字重建的年代区别。' },
  ...[
    { id: 'armstrong-1949', clan: 'Armstrong', sett: 'K22 B6 K2 B2 K2 B10 R4 B10 K2 B2 K2 B6 K22 G20 K2 G4 K2 G20', ends: 140, page: 5 },
    { id: 'barclay-1949', clan: 'Barclay', name: 'Barclay (blue/green)', sett: 'B40 G10 B40 G40 R10 G40', ends: 180, page: 5 },
    { id: 'brodie-1949', clan: 'Brodie', name: 'Brodie of Brodie', place: 'Brodie', sett: 'K34 Y4 K34 R8 K34 Y4 K34 R62 K8 R62', ends: 284, page: 5 },
    { id: 'carnegie-1949', clan: 'Carnegie', sett: 'K26 R4 B22 R8 B6 R4 B10 R4 B6 R8 B22 R4 K26 G22 R8 G6 R4 G8 Y6 G8 R4 G6 R8 G22', ends: 252, page: 6 },
    { id: 'colquhoun-1949', clan: 'Colquhoun', sett: 'K24 B24 K4 B4 K4 B24 K24 W4 G24 R6 G24 W4', ends: 170, page: 6 },
    { id: 'cunningham-1949', clan: 'Cunningham', sett: 'K30 R2 K8 R2 K30 R30 K2 R2 W4 R2 K2 R30', ends: 144, page: 6 },
    { id: 'davidson-1949', clan: 'Davidson', sett: 'B6 G4 B14 R4 B14 G4 B6 G26 K6 G26 K6 G4 K14 R4 K14 G4 K6 G26 K6 G26', ends: 220, page: 6, order: 'A–B–C–B（Repeat B）' },
    { id: 'drummond-1949', clan: 'Drummond', sett: 'Y2 B6 LG2 G22 R8 B6 LG6 W2 LG6 B6 R8 G22 LG2 B6 Y2 R60', ends: 166, page: 7 },
    { id: 'duncan-1949', clan: 'Duncan', sett: 'B30 R8 B30 G30 W6 G30 K6 G30 W6 G30', ends: 206, page: 7 },
    { id: 'dundas-1949', clan: 'Dundas', sett: 'K22 B22 K4 B22 K22 G30 R4 G4 K4 G4 R4 G30', ends: 172, page: 7 },
    { id: 'elliot-1949', clan: 'Elliot', sett: 'T28 B16 O6 B16 T28 B108', ends: 202, page: 7 },
    { id: 'erskine-1949', clan: 'Erskine', sett: 'G42 R2 G8 R2 G42 R42 G2 R8 G2 R42', ends: 192, page: 7 },
    { id: 'farquharson-1949', clan: 'Farquharson', sett: 'K30 B4 K4 B4 K4 B14 R8 B14 K4 B4 K4 B4 K30 G30 Y8 G30 K30 B26 K4 R8 K4 B26 K30 G30 Y8 G30', ends: 392, page: 7, order: 'A–B–C–B（Repeat B）' },
    { id: 'ferguson-1949', clan: 'Ferguson', sett: 'K22 B32 K22 G14 R4 G14 K2 W4 K2 G14 R4 G14', ends: 148, page: 7 },
    { id: 'fletcher-1949', clan: 'Fletcher', sett: 'K24 R6 G24 R8 G24 R6 K24 B20 K4 B20 K4 B20', ends: 184, page: 7 },
    { id: 'graham-1949', clan: 'Graham', sett: 'K18 B20 K6 B20 K18 G4 LB6 G24 LB6 G4', ends: 126, page: 8 },
    { id: 'gow-or-macgowan-1949', clan: 'Gow', name: 'Gow or MacGowan', sett: 'K44 R8 G44 R44 G44 R8 K44 R44', ends: 280, page: 8, verified: '2026-12-21' },
    { id: 'graham-of-montrose-1949', clan: 'Graham', name: 'Graham of Montrose', place: 'Montrose', sett: 'K18 B20 K6 B20 K18 G18 W6 G18 K18 G18 W6 G18', ends: 184, page: 8, verified: '2026-12-21' },
    { id: 'grant-1949', clan: 'Grant', sett: 'LB4 R4 B12 R4 G4 R4 G44 R4 B4 R4 B4 R4 G44 R4 G4 R4 B12 R4 LB4 R44 B4 R4 B4 R12 B4 R4 B4 R44', ends: 296, page: 8, verified: '2026-12-21' },
    { id: 'gunn-1949', clan: 'Gunn', sett: 'K20 G4 K26 G4 K26 G4 K20 G32 R6 G32', ends: 174, page: 8, verified: '2026-12-21' },
    { id: 'hamilton-1949', clan: 'Hamilton', sett: 'B26 R10 B26 R10 B26 R44 W6 R44', ends: 192, page: 8, verified: '2026-12-21' },
    { id: 'henderson-1949', clan: 'Henderson', order: 'A–B–C–B', sett: 'K12 G18 K24 Y4 K24 G18 K12 G82 B12 G18 B24 W4 B24 G18 B12 G82', ends: 388, page: 8, verified: '2026-12-21' },
    { id: 'home-1949', clan: 'Home', sett: 'O2 K2 O2 K50 G4 K4 G4 K50 O2 K2 O2 B50 G4 B4 G4 B50', ends: 236, page: 8, verified: '2026-12-21' },
    { id: 'innes-macinnes-hunting-1949', clan: 'MacInnes', name: 'Innes, MacInnes (Hunting)', sett: 'K6 LB6 K6 B28 G10 R6 G10 B28 K6 LB6 K6 G28 K4 G4 K4 G4 K28 Y6 K28 G4 K4 G4 K4 G28', ends: 268, page: 8, verified: '2026-12-21' },
    { id: 'johnston-1949', clan: 'Johnston', sett: 'B24 K4 B4 K4 B4 K4 B24 G24 K4 G4 Y4 G4 K4 G24', ends: 136, page: 9, verified: '2026-12-21' },
    { id: 'keith-1949', clan: 'Keith', sett: 'B16 K16 B16 K16 B16 G36 K8 G36', ends: 160, page: 9, verified: '2026-12-21' },
    { id: 'kennedy-1949', clan: 'Kennedy', order: 'A–B–A–C', sett: 'B8 K8 B8 K8 B8 K8 B8 G22 R2 G2 R2 G6 Y2 G4 K4 G4 Y2 G6 R2 G2 R2 G22 B8 K8 B8 K8 B8 K8 B8 G36 R6 G36', ends: 274, page: 9, verified: '2026-12-21' },
    { id: 'kerr-1949', clan: 'Kerr', sett: 'K8 G6 K4 G6 K4 G22 K4 G6 K4 G6 K8 R18 K4 R4 K4 R4 K4 R18', ends: 134, page: 9, verified: '2026-12-21' },
    { id: 'lamont-1949', clan: 'Lamont', order: 'A–B–C–B', sett: 'K18 B4 K4 B4 K4 B30 K4 B4 K4 B4 K18 G26 W6 G26 K18 B24 K4 B4 K4 B24 K18 G26 W6 G26', ends: 310, page: 9, verified: '2026-12-21' },
    { id: 'leslie-1949', clan: 'Leslie', sett: 'W2 K16 B16 R4 B16 K16 W2 G22 K4 G22', ends: 120, page: 9, verified: '2026-12-21' },
    { id: 'logan-or-maclennan-1949', clan: 'Logan', name: 'Logan or MacLennan', sett: 'K24 B20 R8 B8 R8 B8 R8 B8 R8 B8 R8 B20 K24 G20 R4 K4 Y4 K4 R4 G20', ends: 220, page: 9, verified: '2026-12-21' },
    { id: 'ramsay-1949', clan: 'Ramsay', sett: 'K36 W2 K10 W2 K36 R36 K2 R10 K2 R36', ends: 172, page: 15, verified: '2026-12-21' },
    { id: 'robertson-1949', clan: 'Robertson', sett: 'R4 G28 R4 B4 R36 G2 R4 G2 R36 B4 R4 G28 R4 B28 R4 B4 R36 G2 R4 G2 R36 B4 R4 B28', ends: 312, page: 15, verified: '2026-12-21' },
    { id: 'rose-1949', clan: 'Rose', sett: 'K28 B28 R6 B28 K28 G28 W4 K14 W4 G28', ends: 196, page: 15, verified: '2026-12-21' },
    { id: 'ruthven-1949', clan: 'Ruthven', sett: 'B22 G16 W6 G16 B22 R42 G2 R2 G2 R42', ends: 172, page: 15, verified: '2026-12-21' },
    { id: 'seton-1949', clan: 'Seton', sett: 'R6 B8 R6 K8 R46 G6 R8 G6 R46 K8 R6 B8 R6 G14 W6 G10 W6 G14', ends: 218, page: 15, verified: '2026-12-21' },
    { id: 'sinclair-1949', clan: 'Sinclair', sett: 'B8 W2 K6 G14 R36 G14 K6 W2 B8 R36', ends: 132, page: 15, verified: '2026-12-21' },
    { id: 'skene-1949', clan: 'Skene', sett: 'R6 G2 R6 B12 R6 G2 R6 G24 R6 G2 R6 G24', ends: 102, page: 15, verified: '2026-12-21' },
    { id: 'stewart-royal-1949', clan: 'Stewart', name: 'Stewart (Royal)', sett: 'LB6 K10 Y2 K2 W2 K2 G12 R6 K2 R6 W2 R6 K2 R6 G12 K2 W2 K2 Y2 K10 LB6 R60', ends: 162, page: 15, verified: '2026-12-21' },
    { id: 'stewart-hunting-1949', clan: 'Stewart', name: 'Stewart (Hunting)', order: 'A–B–C–D', sett: 'K8 B2 K2 B2 K2 B10 G4 B10 K2 B2 K2 B2 K8 G18 Y4 G18 K6 G4 K10 G4 K10 G4 K6 G18 R4 G18', ends: 180, page: 16, verified: '2026-12-21' },
    { id: 'stewart-dress-1949', clan: 'Stewart', name: 'Stewart (Dress)', sett: 'LB6 K10 Y2 K2 W2 K2 G12 R6 K2 R6 W2 R6 K2 R6 G12 K2 W2 K2 Y2 K10 LB6 W60', ends: 162, page: 16, verified: '2026-12-21' },
    { id: 'stewart-of-appin-1949', clan: 'Stewart', name: 'Stewart (of Appin)', place: 'Appin', sett: 'G2 R2 B8 R2 G2 R4 G32 R2 LB2 B2 R4 B2 LB2 R2 G32 R4 G2 R2 B8 R2 G2 R36 B2 LB2 R2 G2 R2 LB2 B2 R36', ends: 206, page: 16, verified: '2026-12-21' },
    { id: 'stewart-of-atholl-1949', clan: 'Stewart', name: 'Stewart (of Atholl)', place: 'Atholl', sett: 'K10 G6 K2 G2 K2 G32 K2 G2 K2 G6 K10 R32 K2 R8 K2 R32', ends: 152, page: 16, verified: '2026-12-21' },
    { id: 'shaw-1949', clan: 'Shaw', sett: 'K6 B6 K6 B30 R6 B30 K6 B6 K6 G84', ends: 186, page: 16, verified: '2026-12-21' },
    { id: 'sutherland-1949', clan: 'Sutherland', sett: 'K18 B6 K4 B4 K4 B22 R2 B4 R6 B4 R2 B22 K4 B4 K4 B6 K18 G44 W4 G12 W4 G44', ends: 242, page: 16, verified: '2026-12-21' },
    { id: 'urquhart-1949', clan: 'Urquhart', sett: 'K10 B4 K2 B4 K2 B14 W2 B8 W2 B14 K2 B4 K2 B4 K10 G24 B4 G4 R4 G4 B4 G24', ends: 152, page: 16, verified: '2026-12-21' },
    { id: 'wallace-1949', clan: 'Wallace', sett: 'K36 Y4 K36 R36 K4 R36', ends: 152, page: 16, verified: '2026-12-21' },
    { id: 'wemyss-1949', clan: 'Wemyss', sett: 'K6 R6 K16 W2 K16 R6 K16 W2 K16 R6 K6 R36 G4 R6 G4 R36', ends: 184, page: 16, verified: '2026-12-21' },
  ].map(entry => ({
    ...entry, name: `${entry.name ?? entry.clan} · 1949 织造指南`, publication: '1949', verified: entry.verified ?? '2026-12-05',
    countUrl: `https://www2.cs.arizona.edu/patterns/weaving/monographs/dhc_tar.pdf#page=${entry.page}`,
    countSource: `Harriet C. Douglas · Scotch Tartan Setts · PDF 第 ${entry.page} 页`,
    colorSource: '工坊显示色；原书仅列英文色名，LB 浅蓝 / LG 浅绿 / T 棕 / O 橙',
    countNote: `按原书 ${entry.order ?? 'A+B'} 连接，共 ${entry.ends} 根；完整循环，不再折返。`,
    mirror: false, colors: tartanDisplay,
    note: '亚利桑那大学公开织造档案中的 1949 指南版本。按原书逐条色序录入，并核对完整循环的根数合计；作为独立文献版本收录。',
  })),
  ...blackSetts,
  { id: 'macinnes-homecoming-5772', countUrl: 'https://macinnes.org/tartans/tartan7.html', clan: 'MacInnes', name: 'MacInnes Homecoming', ref: 5772, category: 'Clan/Family', date: '2008-12-08', url: 'https://www.tartanregister.gov.uk/tartanDetails?ref=5772', restricted: true, note: 'Trudie Ainsworth 设计；登记记载协会授权。版权归 House of Edgar / Macnaughton Holdings，Restrictions 为 Yes，因此不内置其配方或可导出的织纹。' },
];
CLANS.push(...wikiSetts(tartanDisplay,CLANS));
export const SOURCE_LINKS = [
  { name: 'SRT · threadcount 与 pivot 说明', url: 'https://www.tartanregister.gov.uk/threadcount.aspx' },
  { name: 'SRT · 版权与历史档案说明', url: 'https://www.tartanregister.gov.uk/copyright.aspx' },
  { name: 'SRT · 使用限制说明', url: 'https://www.tartanregister.gov.uk/restrictions.aspx' },
];
function clanEntry(id){
  return CLANS.find(c=>c.id===id||(c.sampleId&&c.sampleId===id));
}

export function fromClan(id) {
  const entry = clanEntry(id);
  if (!entry?.sett || entry.restricted) throw new Error('此条目只提供登记资料，没有可载入的公开配方');
  const bands = entry.sett.split(' ').map(token => {
    const [, color, width] = /^([A-Z]+)(\d+)$/.exec(token);
    return { color: entry.colors[color], width: Number(width) };
  });
  if(entry.sampleId===id){
    // Black pp. 10–11 (PDF 11–12): 20 ends/in, 1½ + 3 + 1½ inches.
    // Model a square swatch at equal pick density, top to bottom.
    const [white,blue]=bands;
    const warp=Array.from({length:30},(_,i)=>bands[i%2]);
    const weft=[{...white,width:30},...warp.slice(0,15),{...blue,width:30}];
    return validateProject({version:1,name:entry.name+' · 三段织样',warp,weft,
      linked:false,mirror:false,weave:'twill',texture:.55,scale:1,palette:0,origin:'clan:'+id});
  }
  return validateProject({ version: 1, name: `${entry.name} · 公开配方示意`, warp: bands, weft: bands.map(b => ({ ...b })), linked: true, mirror: entry.mirror !== false, weave: 'twill', texture: 0.3, scale: 1, palette: 0, origin: `clan:${id}` });
}
import {fromBallFlower,ballFlowers,gradeLabels} from './ball-flower.js';
export function originInfo(project) {
  const [type, id] = (project.origin ?? '').split(':');
  if(type==='folio'&&id.startsWith('ball-')){
    const row=ballFlowers.find(r=>r.preset===id);
    if(!row)return null;
    const basis=row.grade+' '+gradeLabels[row.grade];
    const description=row.credit?row.title+'，'+basis+'。来图来源为'+row.credit+'。花瓣显色和格边点色按正面试排，密度、穿综和提综均为模拟设置。':row.region==='320600'?basis+'。《丝绸》2019 年第 4 期，'+row.location+'。'+row.note:row.region==='310151'?`崇明木棉花开工作坊 ${row.figure}，${basis}。平纹与经纬各 20 根/cm 为试织设置。`:row.tiles?'嘉兴土布图 '+row.figure+'，'+basis+'。上机密度暂按经纬各 20 根/cm。':basis+'。据《产业用纺织品》2024 年第 5 期图 '+row.figure+' 和表 2 复原，纱色近似，上机方案为推演。';
    return {type,entry:{...row,name:row.title,description,countSource:description},unchanged:structureKey(project)===structureKey(fromBallFlower(id))};
  }
  if(type==='folio'){
    const row=plaids.find(p=>p.preset===id);
    if(!row)return null;
    const description='Plaids № '+row.key+' · PDF 第 '+row.page+' 页。'+(row.note||'');
    return {type,entry:{...row,description,countSource:description},unchanged:structureKey(project)===structureKey(fromPlaid(id))};
  }
  const entry = type === 'template' ? PATTERNS.find(item => item.id === id) : clanEntry(id);
  if (!entry) return null;
  const original = type === 'template' ? fromPattern(id) : entry.sett ? fromClan(id) : null;
  return { type, entry, unchanged: original && structureKey(project) === structureKey(original) };
}
export const OPEN_REFERENCES = [
  { name: 'thetartan/tartan · MIT · sett 解析与反射', url: 'https://github.com/thetartan/tartan' },
  { name: 'LeaVerou/css3patterns · MIT · 几何图形分层', url: 'https://github.com/LeaVerou/css3patterns' },
];
export function createAtlas(onLoad) {
  const $ = id => document.getElementById(id);
  const node = (tag, className, text) => { const n = document.createElement(tag); n.className = className; if (text !== undefined) n.textContent = text; return n; };
  const link = (label, url) => { const a = node('a', 'atlas-source', label); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
  const workshop = PRESETS.map((p, i) => ({ id: String(i), name: p.name, english: p.subtitle, family: '工坊原创', description: '原创数字配色练习，没有真实面料扫描或 clan 登记身份。' }));
  const cloth=[...ballFlowers,...plaids].map(row=>({id:row.preset,name:row.title||row.name,
    family:row.figure?'江南土布':'色织织样',description:originInfo(row.figure?fromBallFlower(row.preset):fromPlaid(row.preset)).entry.description}));
  const tabs = { patterns: [...PATTERNS,...cloth], clans: CLANS, workshop };
  let tab = 'patterns', selected = PATTERNS[0].id;
  const projectFor = entry => entry.id.startsWith('ball-')?fromBallFlower(entry.id):entry.id.startsWith('hickman-')?fromPlaid(entry.id):tab === 'patterns' ? fromPattern(entry.id) : tab === 'workshop' ? fromPreset(Number(entry.id)) : entry.sett && !entry.restricted ? fromClan(entry.sampleId||entry.id) : null;
  function swatch(project, large = false) {
    const canvas = node('canvas', large ? 'atlas-large-swatch' : 'atlas-swatch'); canvas.width = large ? 420 : 180; canvas.height = large ? 190 : 124; canvas.setAttribute('aria-hidden', 'true');
    const source = makeTile(project), c = canvas.getContext('2d');
    const scale = project.geometry ? 0.7 : Math.min(1.8, Math.max(0.6, 130 / Math.max(source.width, source.height)));
    const pattern = c.createPattern(source, 'repeat'); pattern.setTransform(new DOMMatrix().scale(scale)); c.fillStyle = pattern; c.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
  }
  function field(label, value) { const row = node('div', 'atlas-field'); row.append(node('dt', '', label), node('dd', '', value)); return row; }
  function detail(entry) {
    const host = $('atlas-detail'); host.replaceChildren();
    if (!entry) { host.append(node('p', 'atlas-empty', '没有匹配条目。试试英文名称、clan 或登记编号。')); return; }
    const project = projectFor(entry), clan = tab === 'clans';
    host.append(node('span', 'eyebrow', clan ? entry.ref ? `SCOTTISH REGISTER / ${entry.ref}` : 'PUBLIC RECIPE / 文献版本' : entry.family), node('h3', '', entry.name));
    if (entry.english) host.append(node('p', 'atlas-english', entry.english));
    if (project) host.append(swatch(project, true), node('p', 'atlas-image-note', clan ? '按公开纱线配方生成 · 配色出处见下方' : project.geometry ? '几何着色 · 非织造模拟' : '实时纱线交织 · 非扫描面料'));
    else host.append(node('div', 'atlas-no-image', entry.restricted ? '使用受限 / 未内置织纹' : '登记资料 / 未内置织纹'));
    host.append(node('p', 'atlas-explanation', clan ? entry.note : entry.description));
    const fields = node('dl', 'atlas-fields');
    if (clan) {
      if (entry.ref) fields.append(field('登记名', entry.name), field('SRT 编号', String(entry.ref)), field('登记类别', entry.category), field('Tartan date', entry.date ?? 'Not Specified'));
      else fields.append(field('文献版本', entry.name), field('出版 / 重建', entry.publication), field('登记对应', '未确认同版本 SRT 对应'));
      fields.append(field('数据核对', entry.verified ?? '2026-10-27'));
      host.append(fields);
      if (entry.ref) host.append(node('p', 'atlas-caution', 'Tartan date 是登记记录中的日期字段，不是 SRT 注册日。Modern / Ancient 色调与 Dress / Hunting 版本分别标识。'));
      if (project) {
        fields.append(field('配方出处', entry.countSource), field('配色出处', entry.colorSource));
        host.append(node('h4', '', '公开纱线配方'), node('code', 'atlas-sett', entry.sett), node('p', 'atlas-explanation', `${entry.countNote ?? ''}${project.mirror ? '载入格式为半 sett、全根数 pivot：两端各保留一次，中间反向展开。' : '载入格式为完整 sett，按序重复。'}完整循环 ${threadCount(project.warp, project.mirror)} 根。`));
        host.append(node('code', 'atlas-sett', bandCode(project.warp)), node('p', 'atlas-caution', `${entry.ref ? '登记身份由 SRT 公开页核对；' : '按上述文献版本转录；'}生产与商业使用须核实原设计权利。`));
      } else host.append(node('p', 'atlas-caution', entry.restricted ? 'Restrictions: Yes。登记明确记载版权方，本工坊不提供复刻、配方载入或下载。' : '尚未收录可核实的公开数值配方；SRT 的 threadcount 须登录请求。保留登记资料供查阅。'));
      if (entry.ref) host.append(link('查看 SRT 原始登记 ↗', entry.url));
      if (entry.countUrl) host.append(link(entry.restricted?'查看氏族资料 ↗':'查看公开配方来源 ↗', entry.countUrl));
      for (const source of SOURCE_LINKS) host.append(link(source.name, source.url));
    } else {
      fields.append(field('生成方式', project.geometry ? '几何单元 + 配色 + 覆盖线' : `${project.draft?project.draft.shafts+' 综':({plain:'1/1 平纹',basket:'方平',oxford:'混合踏序',dundee:'双线平纹'}[project.weave]||'2/2 斜纹')} / ${project.linked ? '经纬同组' : '经纬独立'}`), field('循环结构', project.geometry ? `${project.geometry.cell * 2} × ${project.geometry.cell * 2} px` : `${threadCount(project.warp, project.mirror)} × ${threadCount(project.linked ? project.warp : project.weft, project.mirror)} 根 / ${project.mirror ? '端点间折返' : '直接重复'}`));
      host.append(fields);
      if (!project.geometry) host.append(node('code', 'atlas-sett', bandCode(project.warp)));
      if(!project.origin?.startsWith('folio:'))host.append(node('p', 'atlas-caution', '结构示范，颜色与根数可调整。'));
    }
    const load = node('button', 'button primary atlas-load', project ? clan ? '载入公开配方并编辑' : '载入结构并编辑' : '仅供查阅 · 暂无可载入配方');
    load.disabled = !project; load.onclick = () => { onLoad(projectFor(entry)); $('library-dialog').close(); }; host.append(load);
  }
  function render() {
    const query = $('atlas-search').value.trim().toLowerCase(), family = $('atlas-family').value;
    const entries = tabs[tab].filter(entry => (!family || (entry.clan ?? entry.family) === family) && `${entry.name} ${entry.english ?? ''} ${entry.family ?? ''} ${entry.clan ?? ''} ${entry.ref ?? ''} ${entry.note ?? ''} ${entry.countSource ?? ''}`.toLowerCase().includes(query));
    $('atlas-count').textContent = `${entries.length} / ${tabs[tab].length}`;
    if (!entries.some(entry => entry.id === selected)) selected = entries[0]?.id;
    $('atlas-list').replaceChildren(...entries.map(entry => {
      const card = node('button', `atlas-card${entry.id === selected ? ' selected' : ''}`); card.dataset.atlasId = entry.id; card.setAttribute('aria-pressed', String(entry.id === selected)); card.setAttribute('aria-label', `查看${entry.name}`);
      const project = projectFor(entry);
      if (project) card.append(swatch(project));
      else card.append(node('span', 'atlas-record-cover', `SRT ${entry.ref}`));
      card.append(node('strong', '', entry.name), node('small', '', tab === 'clans' ? `${entry.clan} · ${project ? '公开配方' : entry.restricted ? '使用受限' : '登记资料'}` : [entry.english,entry.family].filter(Boolean).join(' / ')));
      card.onclick = () => { selected = entry.id; for (const button of $('atlas-list').children) { const active = button.dataset.atlasId === selected; button.classList.toggle('selected', active); button.setAttribute('aria-pressed', String(active)); } detail(entry); };
      return card;
    }));
    detail(entries.find(entry => entry.id === selected));
  }
  function switchTab(value, id) {
    tab = value; selected = id ?? tabs[tab][0].id; $('atlas-search').value = '';
    $('atlas-family').replaceChildren(node('option', '', '全部'), ...[...new Set(tabs[tab].map(entry => entry.clan ?? entry.family))].map(name => { const option = node('option', '', name); option.value = name; return option; })); $('atlas-family').firstChild.value = '';
    for (const button of document.querySelectorAll('[data-atlas-tab]')) { const active = button.dataset.atlasTab === tab; button.classList.toggle('selected', active); button.setAttribute('aria-pressed', String(active)); }
    $('randomize').hidden = tab !== 'workshop';
    $('atlas-description').textContent = tab === 'clans' ? `${CLANS.filter(entry => entry.ref).length} 个登记版本 / ${CLANS.filter(entry => !entry.ref).length} 个文献版本 · ${CLANS.filter(entry => entry.sett && !entry.restricted).length} 条可编辑公开配方。` : tab === 'patterns' ? '先看结构，再载入编辑；通用类型不等于某个历史原版。' : `${workshop.length} 张工坊配色，载入后可继续织造编辑。`;
    render();
  }
  for (const button of document.querySelectorAll('[data-atlas-tab]')) {
    button.querySelector('small').textContent = String(tabs[button.dataset.atlasTab].length).padStart(2, '0');
    button.onclick = () => switchTab(button.dataset.atlasTab);
  }
  $('quick-library').querySelector('small').textContent = String(Object.values(tabs).reduce((sum, entries) => sum + entries.length, 0));
  $('atlas-search').oninput = render; $('atlas-family').onchange = render;
  switchTab('patterns');
  return origin => { if (origin) { const [type, id] = origin.split(':'); switchTab(type === 'clan' ? 'clans' : 'patterns', id); } $('library-dialog').showModal(); };
}

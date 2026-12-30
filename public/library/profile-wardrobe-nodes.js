import {rearPresets} from './rear-apron.js';
import {plainApron,apronSettings,apronId} from './plain-apron.js';
import {shapeFlower} from './flower-shape.js';
import {buildHeroBand,heroOptions} from './hero-band.js';
import {makePreset} from '../experience/beads/model.js';
import {SHIBAZI} from '../experience/beads/shibazi.js';
import {flowers,loadFlower,placeFlower} from './flower-model.js';
import {buildAduHat,aduOptions} from './adu-hat.js';
import {wornFurHat} from './fur-hat-model.js';
import {furParameters} from './fur-hat-settings.js';
import {wornCloche} from './cloche-model.js';
import {clocheParameters} from './cloche-settings.js';
import {wornBirzaiHat} from './birzai-felt-model.js';
import {wearable} from '../experience/beads/weave-wear.js';
import {lobe} from './avatar-jewelry.js';
import {ornamentPendant} from './knot-model.js';
import {ornaments} from './knot-patterns.js';
import {eyewear} from './eyewear.js';
import {hairContact,bunContact} from './hair-contact.js';
import {fitToga} from './toga-fit.js';
import {buildToga,togaPresets} from './toga-model.js';
import {buildPovoynik} from './sarafan-ensemble.js';
import {buildSarafan,sarafanPresets} from './sarafan-model.js';
import {whole} from './wear-order.js';
import {buildFez,fezLooks} from './fez-model.js';
import {buildLhasaHat} from './lhasa-hat.js';
import {wornWarmHat} from './warm-hat-model.js';
import {applyAvatarFlat,braidMaterial,matchBraidHair} from './avatar-flat.js';
import {createBraidMotion} from './braid-motion.js';
import {moveShoulder,restoreShoulder} from './shoulder-motion.js';
import {buildSimunaHead,simunaHeadDefaults} from './simuna-head.js';
import {buildSimunaBeads} from './simuna-beads.js';
import {skirtDefaults,estonianOutfit,fitPastlad,pastladSpecs} from './estonian-model.js';
import {buildYuden} from './yuden-model.js';
import {buildChaobu} from './chaobu-model.js';
import {buildTasselHat,defaultHat,winterHat} from './buryat-tassel-model.js';
import {applyHatFit,normalizeHatFit} from './hat-fit.js';
import {rainLook,rainSet,yudenPalette} from './buryat-presets.js';
import {neckCordMotion,pendantContacts,StrandContacts} from './pendant-cord-motion.js';
import {accessoryMotion,tailMotion} from './accessory-motion.js';
import {collarProfile,neckPath} from './avatar-jewelry.js';
import {wornStrand,heldWork,pendantScale,wristSection} from './workshop-look.js';
import * as T from '../vendor/three/build/three.module.js';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { buildBraidAssembly } from './braid-assembly.js';
import { braidFamilies, bunAccessory, mosuoCrown } from './braid-catalog.js';
import { placementMatrix } from './braid-placement.js';
import { beretDefaults, buildBeret, doctoratePreset, updateHatPhysics } from './beret-model.js';
import { buildShellBand } from './shell-band-model.js';
import { buildShellForeheadBand, shellForeheadBandDefaults } from './shell-forehead-band-model.js';
import { buildNorseBand,norseLooks } from './norse-band-model.js';
import {scarfContact} from './norse-cloth.js';
import { legWarmerDefaults, buildLegWarmers } from './leg-warmers.js';
import { buildUmbrella, updateUmbrella, umbrellaDefaults } from './umbrella-model.js';
import {
  UMBRELLA_WARDROBE_SCALE,
  UMBRELLA_HANDLE_GRIP_Y,
  RIGHT_HAND_GRIP_LOCAL,
  evaluateUmbrellaPose,
  applyUmbrellaHoldPose,
  solveTwoBoneArmIK,
  resetUmbrellaHoldBones,
  skinStaticArmMeshesToHost,
} from './umbrella-hold.js';
import {
  aoqunDefaults,
  aoqunPresets,
  addBareArms,addWaistCore,
  attachSmoothUnderbody,
  buildAoqun,
  buildQipao,
  qipaoDefaults,
  qipaoPresets,
  updateGarmentPhysics,
} from './garment-patterns-model.js';
import { AIGALA_PRESETS, makeAigalaPreset } from '../experience/aigala/model.js';
import { buildAigalaMesh } from '../experience/aigala/mesh.js';
import { AINU_BRACELET } from '../experience/beads/necklace-ainu.js';
import {
  SKIRT_ROWS, effectiveDrape, waistInfluence,
  buildLayerMesh,
  layerRanges,
  paintLayer,
  referenceSkirt,
} from '../experience/skirt-model.js';
import {groundProfile} from '../experience/skirt-ground.js';
import {legRadius,legTexture,applyLegContact} from '../experience/skirt-leg-contact.js';
import {fitLegwear} from './avatar-tailoring.js';
import { createSkirtRig } from '../experience/skirt-rig.js';

const UP = new T.Vector3(0, 1, 0);
const isHex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const WARM_HAT_IDS = new Set(['manchu-warm','mongol-warm','jobawi']);
const BIRZAI_NUMERIC = [
  ['birzaiHeight','height','冠高',12,21,.1,16,' cm'],
  ['birzaiTaper','taper','顶部宽度比例',.48,.82,.01,.64,''],
  ['birzaiBrim','brim','檐宽',1,5,.1,2.2,' cm'],
  ['birzaiSlope','slope','檐下倾角',0,50,1,28,'°'],
];
export const birzaiFields = BIRZAI_NUMERIC.map(([key,,label,min,max,step,fallback,unit])=>[key,label,min,max,step,fallback,unit]);
export function birzaiOptions(state={}){
  const result={color:isHex(state.birzaiColor)?state.birzaiColor:'#191715'};
  for(const [key,prop,,min,max,,fallback] of BIRZAI_NUMERIC){
    const raw=state[key],n=raw==null||raw===''?fallback:Number(raw);
    result[prop]=Number.isFinite(n)?Math.min(max,Math.max(min,n)):fallback;
  }
  return result;
}
// Fitting is independent of the mesh recipe. Keep the three angles with
// their own hat so switching ensembles does not move a different hat.
export function wardrobeHatFit(state, prefix) {
  return normalizeHatFit({
    wearPitch: state[prefix+'WearPitch'],
    wearRoll: state[prefix+'WearRoll'],
    wearYaw: state[prefix+'WearYaw'],
  });
}

function refitHat(group, previous, fit) {
  if (!fit || !group || (previous && Object.keys(fit).every(k=>fit[k]===previous[k]))) return;
  // Some hats need to re-seat the chin ties or drape independently of the hair.
  if (group.userData.applyHatFit) group.userData.applyHatFit(fit);
  else applyHatFit(group,fit);
}

// 站内所有节点样式到个人主页形象换装能力的完整映射清单
export const PROFILE_NODE_CATALOG = [
  { id: 'legacy-single', tab: 'hair', field: 'braidStyle', label: '单圈盘旋' },
  { id: 'double-yak', tab: 'hair', field: 'braidStyle', label: '双圈粗辫' },
  { id: 'double-loose', tab: 'hair', field: 'braidStyle', label: '双圈 · 疏编' },
  { id: 'double-dense', tab: 'hair', field: 'braidStyle', label: '双圈 · 密编' },
  { id: 'single-copper', tab: 'hair', field: 'braidStyle', label: '单圈 · 棕色变体' },
  { id: 'double-soft', tab: 'hair', field: 'braidStyle', label: '双圈 · 宽厚变体' },
  { id: 'yi-adu-hat', tab: 'hat', field: 'hat', label: '圆盘八方帽' },
  { id: 'fur-hat', tab: 'hat', field: 'hat', label: '筒形毛皮帽' },
  { id: 'cloche', tab: 'hat', field: 'hat', label: '钟形帽' },
  { id: 'birzai-felt', tab: 'hat', field: 'hat', label: '高冠毡帽' },
  { id: 'yi-liberation-cap-plain', tab: 'hat', field: 'hat', label: '彝族解放帽' },
  { id: 'yuden', tab: 'hat', field: 'hat', label: '尤登帽' },
  { id: 'buryat-tassel', tab: 'hat', field: 'hat', label: '红缨角帽 · 布里亚特冬帽' },
  { id:'simuna',tab:'ensemble',field:'ensemble',label:'Simuna 女装' },
  {id:apronId,tab:'bottom',field:'plainApron',label:'基础围裙'},
  ...Object.entries(rearPresets).map(([id,ref])=>({id,tab:'bottom',field:'plainApron',label:ref.title})),
  { id:'simuna-apron',tab:'ensemble',field:'simunaApron',label:'Simuna 围裙' },
  { id:'simuna-beads',tab:'ensemble',field:'simunaRed',label:'Simuna 四串项链' },
  { id:'simuna-hat',tab:'ensemble',field:'simunaHat',label:'Simuna 蓝帽' },
  { id:'simuna-braid',tab:'ensemble',field:'simunaBraid',label:'单麻花辫' },
  {id:'nmp-seeds',tab:'jewelry',field:'necklacePreset',label:'种子项饰'},
  {id:'ua-tucked-skirt',tab:'bottom',field:'bottom',label:'横折抽褶裙'},
  {id:'woven-belt',tab:'bottom',field:'kraika',label:'织纹腰带'},
  {id:'kraika',tab:'bottom',field:'kraika',label:'乌克兰腰带系法'},
  {id:'bark-skirt',tab:'bottom',field:'bottom',label:'树皮裙'},
  {id:'bark-belt',tab:'bottom',field:'barkBelt',label:'树皮腰带'},
  {id:'seediq-shirt',tab:'top',field:'top',label:'赛德克族女子短上衣'},
  {id:'atayal-coat',tab:'top',field:'top',label:'泰雅族女子长衣'},
  {id:'atayal-fringe',tab:'top',field:'top',label:'双孔纽扣珠穗',parent:'atayal-coat'},
  { id:'kaised',tab:'top',field:'top',label:'刺绣短上衣 · Käised' },
  { id:'alussark',tab:'top',field:'top',label:'无袖内衫 · Alussärk' },
  { id:'kirivoo',tab:'bottom',field:'estonianBelt',label:'织纹腰带 · Kirivöö' },
  { id:'kiutkuub',tab:'bottom',field:'bottom',label:'Kihelkonna · Kiutkuub' },
  { id: 'pastlad', tab: 'shoes', field: 'shoes', label: '爱沙尼亚系带皮鞋' },
  { id: 'estonian-skirt', tab: 'bottom', field: 'bottom', label: '爱沙尼亚织纹裙' },
  { id: 'chaobu', tab: 'ensemble', field: 'top', label: '布里亚特雨袍' },
  { id: 'lhasa-black-hat', tab: 'hat', field: 'hat', label: '黑色宽檐帽' },
  { id:'povoynik',tab:'hat',field:'hat',label:'波沃伊尼克' },
  { id: 'fez', tab: 'hat', field: 'hat', label: '菲兹帽' },
  { id: 'manchu-warm', tab: 'hat', field: 'hat', label: '红绒结顶暖帽' },
  { id: 'mongol-warm', tab: 'hat', field: 'hat', label: '蒙古四瓣暖帽' },
  { id: 'jobawi', tab: 'hat', field: 'hat', label: '조바위 暖帽' },
  { id: 'beret', tab: 'hat', field: 'hat', label: '贝雷帽' },
  { id: 'doctorate', tab: 'hat', field: 'hat', label: '博士帽' },
  { id: 'waist-band', tab: 'headband', field: 'waistKnot', label: '系结腰带' },
  { id: 'shell-band', tab: 'headband', field: 'headband', label: '海贝头圈' },
  { id: 'shell-forehead-band', tab: 'headband', field: 'headband', label: '贝片额带' },
  { id: 'norse-band', tab: 'headband', field: 'headband', label: '诺斯头环' },
  { id: 'yi-yellow-umbrella', tab: 'hand', field: 'umbrella', label: '彝族黄伞' },
  { id: 'leg-warmers', tab: 'socks', field: 'legWarmers', label: '腿套' },
  { id: 'staff-badge', tab: 'modern', field: 'staffBadge', label: '工牌' },
  ...eyewear.map(({id,label})=>({id,tab:'eyewear',field:'glasses',label})),
  { id: 'armband', tab: 'modern', field: 'armband', label: '袖章' },
  ...flowers.map(({id,label})=>({id,label,tab:'jewelry',field:'flower'})),
  ...ornaments.map(({id,label})=>({id:'knot-'+id,label,tab:'jewelry',field:'pendant'})),
  { id: 'deang-aigala', tab: 'jewelry', field: 'pendant', label: '德昂族爱情之眼（艾格拉）' },
  { id: 'ainu-necklace', tab: 'jewelry', field: 'necklacePreset', label: '项链（阿伊努玻璃珠）' },
  { id: 'sylianka', tab: 'jewelry', field: 'necklacePreset', label: '项链（西良卡）' },
  { id:'hero-tassel', tab:'jewelry', field:'heroFringe', label:'束头长穗', parent:'yi-hero-band' },
  { id:'aigala-tassel', tab:'jewelry', field:'agSpread', label:'艾格拉散穗', parent:'deang-aigala' },
  { id:'yi-hero-band', tab:'jewelry', field:'heroBand', label:'英雄带' },
  { id: 'shibazi', tab: 'jewelry', field: 'bracelet', label: '十八籽' },
  { id: 'toga', tab: 'ensemble', field: 'top', label: '托加' },
  { id:'rubakha',tab:'ensemble',field:'top',label:'鲁巴哈' },
  { id: 'sarafan', tab: 'ensemble', field: 'top', label: '萨拉凡' },
  { id: 'qipao', tab: 'ensemble', field: 'top', label: '旗袍' },
  { id: 'aoqun', tab: 'ensemble', field: 'top', label: '民国袄裙' },
  { id: 'pleated-skirt', tab: 'bottom', field: 'bottom', label: '彝族百褶裙' },
];

export const BRAID_STYLE_CHOICES = [
  ['default', '双低髻'],
  ['none','无'],
  ['double-yak', '双圈粗辫'],
  ['double-mosuo','摩梭套装 · 双盘辫原式'],
  ['legacy-single', '单圈盘旋'],
  ['double-loose', '双圈疏编'],
  ['double-dense', '双圈密编'],
  ['single-copper', '棕色单圈'],
  ['double-soft', '宽厚双圈'],
  ['single-classic', '身前单麻花'],
  ['single-back','背垂松编长辫'],
  ['single-simuna','Simuna · 西穆纳单辫'],
  ['single-ponytail', '单马尾'],
  ['single-fish', '鱼骨辫'],
  ['double-classic', '背垂双麻花'],
  ['double-front','身前双麻花'],
  ['double-ponytail', '双马尾'],
  ['double-ribbon', '丝带双辫'],
  ['scalp-feed', '贴头编辫'],
  ['wreath-classic', '环头冠辫'],
  ['array-loose', '阵列细辫'],
  ['bun-coil', '圆盘发髻'],
];

export const HAT_CHOICES = [
  ['none', '不戴帽'], ['yuden','尤登帽'], ['buryat-tassel','红缨角帽 · 布里亚特冬帽'],
  ['simuna-hat','西穆纳蓝帽'],
  ['yi-adu-hat', '圆盘八方帽'],
  ['fur-hat', '筒形毛皮帽'],
  ['cloche', '钟形帽'],
  ['birzai-felt', '高冠毡帽'],
  ['yi-liberation-cap-plain', '彝族解放帽'],
  ['lhasa-black-hat', '黑色宽檐帽'],
  ['fez', '菲兹帽'],
  ['manchu-warm', '红绒结顶暖帽'],
  ['mongol-warm', '蒙古四瓣暖帽'],
  ['jobawi', '조바위 暖帽'],
  ['povoynik','波沃伊尼克'],
  ['beret', '贝雷帽'],
  ['doctorate', '博士帽'],
];

export const HEADBAND_CHOICES = [
  ['none', '无头带'],
  ['shell-band', '海贝头圈'],
  ['shell-forehead-band', '贝片额带'],
  ['norse-band', '诺斯头环'],
];

export const PLEATED_SKIRT_PRESETS = [
  ['blue', '靛蓝条纹款'],
  ['green', '青绿拼色款'],
  ['plum', '绛紫百褶款'],
  ['meigu','彩裙（美姑）'],
];

export const GARMENT_PRESETS = {
  toga: togaPresets.map(p => [p.id,p.label]),
  sarafan: sarafanPresets.map(p => [p.id,p.label]),
  qipao: qipaoPresets.map(p => [p.id, p.label]),
  aoqun: aoqunPresets.map(p => [p.id, p.label]),
};

export const AIGALA_PENDANT_PRESETS = AIGALA_PRESETS.map(p => [p.id, p.name.split(' · ')[0]]);

const CROWN_IDS = new Set(['legacy-single', 'double-mosuo', 'double-yak', 'double-loose', 'double-dense', 'single-copper', 'double-soft']);
const CROWN_FALLBACK_PARAMS = {
  'double-mosuo':mosuoCrown,
  'legacy-single': { '圈数': 1, '编织股数': 3, '辫半宽 / m': 0.075, '交叉节距 / m': 0.16, '径向厚度 / m': 0.055, '发色': '#171319' },
  'double-yak': { '圈数': 2, '编织股数': 3, '辫半宽 / m': 0.128, '交叉节距 / m': 0.35, '径向厚度 / m': 0.062, '发色': '#29252b' },
  'double-loose': { '圈数': 2, '编织股数': 3, '辫半宽 / m': 0.12, '交叉节距 / m': 0.48, '径向厚度 / m': 0.065, '发色': '#29252b' },
  'double-dense': { '圈数': 2, '编织股数': 3, '辫半宽 / m': 0.128, '交叉节距 / m': 0.23, '径向厚度 / m': 0.052, '发色': '#29252b' },
  'single-copper': { '圈数': 1, '编织股数': 3, '辫半宽 / m': 0.1, '交叉节距 / m': 0.23, '径向厚度 / m': 0.055, '发色': '#82513c' },
  'double-soft': { '圈数': 2, '编织股数': 3, '辫半宽 / m': 0.15, '交叉节距 / m': 0.4, '径向厚度 / m': 0.078, '发色': '#383136' },
};

const FAMILY_VARIANTS = new Map();
for (const fam of braidFamilies([])) {
  for (const v of fam.variants) FAMILY_VARIANTS.set(v.id, v);
}
for (const v of bunAccessory.variants) FAMILY_VARIANTS.set(v.id, v);

function disposeSubtree(node) {
  if (!node) return;
  node.removeFromParent();
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();
  node.traverse(child => {
    if (!child.isMesh&&!child.isLine) return;
    if(child.isInstancedMesh)child.dispose();
    if (child.geometry) geos.add(child.geometry);
    for (const m of [].concat(child.material || [])) {
      if (!m) continue;
      for (const val of Object.values(m)) {
        if (val?.isTexture) texs.add(val);
      }
      mats.add(m);
    }
  });
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
  for (const t of texs) t.dispose();
}

function buildAinuBraceletMesh() {
  const beads = AINU_BRACELET.beads;
  const group = new T.Group();
  group.name = 'AinuBracelet';
  const ringR = 0.047;
  const n = beads.length;
  const unitSphere = new T.SphereGeometry(0.5, 12, 9);
  const mat = new T.MeshStandardMaterial({ roughness: 0.22, metalness: 0.06 });
  const inst = new T.InstancedMesh(unitSphere, mat, n);
  const dummy = new T.Object3D();
  const col = new T.Color();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const d = beads[i].size * 0.00145;
    dummy.position.set(Math.cos(a) * ringR, 0, Math.sin(a) * ringR);
    dummy.scale.setScalar(d);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    col.set(beads[i].color);
    inst.setColorAt(i, col);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  group.add(inst);

  const cordPts = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    cordPts.push(new T.Vector3(Math.cos(a) * (ringR - 0.001), 0, Math.sin(a) * (ringR - 0.001)));
  }
  const cord = new T.Mesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(cordPts, true), 32, 0.0022, 6, true),
    new T.MeshBasicMaterial({ color: '#3b332d' }),
  );
  group.add(cord);
  // 对齐右前臂 ForearmR 末段腕部（HandR 在 0.03, -0.31, 0.025）
  group.position.set(0.026, -0.278, 0.022);
  group.rotation.z = -0.10;
  return group;
}

function buildPleatedSkirtOutfit({ preset = 'blue', color = '', custom, drape } = {}) {
  const design = custom || referenceSkirt(preset || 'blue');
  if (isHex(color)) {
    const tint = new T.Color(color);
    for (const layer of design.layers) {
      for (const s of layer.palette.stripes) {
        const c = new T.Color(s.color).lerp(tint, 0.72);
        s.color = '#' + c.getHexString();
      }
      for (const s of layer.trim.stripes) {
        const c = new T.Color(s.color).lerp(tint, 0.55);
        s.color = '#' + c.getHexString();
      }
    }
  }

  const group = new T.Group();
  group.name = 'WardrobePleatedSkirt';
  // Fit the stylised lower body separately: a 92 cm skirt reaches the ankle.
  const invScale = (1.31 - .20) / .92;
  const avatarScale = 1 / invScale;
  const waistY = 1.31;
  const skirtHeight = design.length / 100;
  const bottomY = waistY - skirtHeight * invScale;
  const floor = (.012 - bottomY) * avatarScale;
  const cloth = effectiveDrape(design), contactMap = drape ? null : legTexture();
  const rig = createSkirtRig(design, floor);
  rig.root.position.y = bottomY;
  rig.root.scale.setScalar(invScale);
  group.add(rig.root);

  const ranges = layerRanges(design);
  // Conservative polar envelope of the fitted pleats. Sample while building
  // the cloth instead of intersecting its dense triangles every physics step.
  const sectors=32,bands=64,envelope=new Float32Array(sectors*bands);
  const cell=(angle,y)=>[T.MathUtils.euclideanModulo(angle/(2*Math.PI)*sectors,sectors),
    T.MathUtils.clamp(y/waistY*(bands-1),0,bands-1)];
  const meshes = [];
  design.layers.forEach((layer, i) => {
    const [top,bottom] = ranges[i];
    const rows = skirtHeight*(1-bottom) < floor+.055
      ? Math.max(SKIRT_ROWS,Math.ceil(skirtHeight*(bottom-top)/.009)) : SKIRT_ROWS;
    const data = buildLayerMesh(design, i, rows);
    const geo = new T.BufferGeometry();
    const pos = new T.Float32BufferAttribute(data.positions, 3);
    const fittedWaist = design.waist / (200 * Math.PI);
    for (let j = 0; j < pos.count; j++) {
      const x = -pos.getX(j);
      const z = -pos.getZ(j);
      const radius = Math.hypot(x, z);
      const h = T.MathUtils.clamp(pos.getY(j) / skirtHeight, 0, 1);
      const fit = waistInfluence(design,h) / Math.max(0.001, radius);
      const y = pos.getY(j);
      const contact = y < floor+.06 ? groundProfile(y,floor,Math.atan2(x,z),cloth) : null;
      const spread = (contact?.out ?? 0) / Math.max(.001,radius);
      const px = x * (1 + fit * (.298 * avatarScale - fittedWaist * 1.035) + spread);
      const pz = z * (1 + fit * (.222 * avatarScale - fittedWaist * .97) + spread);
      const py = contact?.y ?? y;
      const limit = avatarScale*legRadius(Math.atan2(px,pz),bottomY+py*invScale);
      const push = Math.max(1,limit/Math.max(.00001,Math.hypot(px,pz)));
      pos.setXYZ(j, px*push, py, pz*push);
    }
    for(let row=0;row<=data.rows;row++){
      const base=row*(data.columns+1);
      for(let col=0;col<data.columns;col+=Math.max(1,Math.floor(data.columns/(sectors*8)))){
        const j=base+col,x=pos.getX(j),z=pos.getZ(j);
        const [a,y]=cell(Math.atan2(x,z),bottomY+pos.getY(j)*invScale);
        const k=Math.floor(a),r=Math.hypot(x,z)*invScale;
        const neighbor=(row===data.rows?Math.max(0,row-1):row+1)*(data.columns+1)+col;
        const [,adj]=cell(0,bottomY+pos.getY(neighbor)*invScale);
        for(let h=Math.floor(Math.min(y,adj));h<=Math.ceil(Math.max(y,adj));h++){
          const idx=h*sectors+k;
          envelope[idx]=Math.max(envelope[idx],r);
        }
      }
    }
    geo.setAttribute('position', pos);
    geo.setAttribute('uv', new T.Float32BufferAttribute(data.uvs, 2));
    geo.setIndex(data.indices);
    geo.computeVertexNormals();
    rig.skin(geo, data.rows, data.columns, ranges[i]);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    paintLayer(canvas.getContext('2d'), layer, canvas.width, canvas.height);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = T.RepeatWrapping;
    const mat = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide });
    if(contactMap)applyLegContact(mat,contactMap,group,new T.Vector2());
    const skinned = new T.SkinnedMesh(geo, mat);
    skinned.name = `PleatedSkirtLayer${i}`;
    skinned.frustumCulled = false;
    skinned.bind(rig.skeleton, new T.Matrix4());
    group.add(skinned);
    meshes.push(skinned);
  });

  function surface(angle,y){
    if(y>waistY||y<Math.max(.012,bottomY))return 0;
    const [a,h]=cell(angle,y);
    const at=row=>T.MathUtils.lerp(envelope[row*sectors+Math.floor(a)],
      envelope[row*sectors+(Math.floor(a)+1)%sectors],a%1);
    return T.MathUtils.lerp(at(Math.floor(h)),at(Math.ceil(h)),h%1);
  }
  return { group, rig, contactMap, surface };
}

export function createProfileNodeAccessories(model, { hostBones, wardrobeGroup, drape=false, invalidate = () => {}, onError = () => {} } = {}) {
  const headBone = hostBones.get('Head') || model.getObjectByName('Head');
  const spineBone = hostBones.get('Spine') || wardrobeGroup;
  const upperArmRBone = hostBones.get('UpperArmR') || model.getObjectByName('UpperArmR');
  const forearmRBone = hostBones.get('ForearmR') || wardrobeGroup;
  const handRBone = hostBones.get('HandR') || model.getObjectByName('HandR') || forearmRBone;
  const upperArmLBone = hostBones.get('UpperArmL') || model.getObjectByName('UpperArmL');
  const forearmLBone = hostBones.get('ForearmL') || model.getObjectByName('ForearmL');
  const handLBone = hostBones.get('HandL') || model.getObjectByName('HandL') || forearmLBone;
  function syncShoulders(){
    if(hero&&!held&&!umbrellaState.active){
      if(upperArmRBone)upperArmRBone.rotation.z=Math.max(.32,upperArmRBone.rotation.z);
      if(upperArmLBone)upperArmLBone.rotation.z=Math.min(-.32,upperArmLBone.rotation.z);
    }
    moveShoulder(upperArmRBone,forearmRBone);
    moveShoulder(upperArmLBone,forearmLBone);
  }
  const hairMeshes = [];
  let baseHairColor = '#252026';

  model.traverse(node => {
    if (!node.isMesh) return;
    if (/^(LowBun\d*|_MeshInstance3D_8)$/.test(node.name)) {
      hairMeshes.push({ mesh: node, visible: node.visible });
    }
    if (node.name === 'HairCap') {
      const m = [].concat(node.material)[0];
      if (m?.color) baseHairColor = '#' + m.color.getHexString();
    }
  });

  // 为穿戴 StandardMaterial 的节点样式（贝片额带、诺斯头环、艾格拉、阿伊努手串等）提供柔和照明
  if (!model.getObjectByName('WardrobeNodeLight')) {
    const lightRig = new T.Group();
    lightRig.name = 'WardrobeNodeLight';
    lightRig.add(new T.HemisphereLight(0xfff7df, 0x847b76, 1.75));
    const key = new T.DirectionalLight(0xffedcf, 1.9);
    key.position.set(1.2, 4.0, 2.2);
    lightRig.add(key);
    model.add(lightRig);
  }

  const buns=headBone?hairMeshes.map(({mesh})=>bunContact(mesh,headBone,model)):[];
  let hairEnvironment,lastHeadYaw;
  let braidGroup = null, braidMotion, braidContact;
  let braidKey = '';

  let hatGroup = null;
  let hatKey = '', hatFit, silkKey;
  let flapTarget = 'up';
  let hatSerial = 0;
  const hatGlbCache = new Map();

  let headbandGroup = null, headbandContact;
  let headbandKey = '';

  let pendantGroup = null;
  let pendantKey = '';
  const pendantSwing=accessoryMotion({length:.32,arm:.18,limit:.23});
  const wristSwing=accessoryMotion({length:.095,arm:.09,damping:11,limit:.26});
  const handSwing=accessoryMotion({length:.45,arm:.39,damping:5,limit:.47});

  const wrist = wristSection(model.getObjectByName('Mitten2')?.geometry);
  let hero=null,heroKey='';
  function updateHero(d){
    const options=heroOptions(d);
    const key=d.heroBand==='yi-hero-band'?JSON.stringify(options):'';
    if(key===heroKey)return;
    disposeSubtree(hero);
    heroKey=key;
    hero=key?buildHeroBand(options):null;
    if(hero)wardrobeGroup.add(hero);
  }
  let braceletGroup = null;
  let braceletKey = '';

  let garmentGroup = null;
  let garmentKey = '';
  let smoothUnderbody = null;

  let pleatedState = null;
  let pleatedKey = '';

  let estonian,estKey,simunaHead,simunaNeck,ornamentsKey,simunaFit;
  function updateSimuna(d){
    const hat=d.simunaHat==='on',braid=d.simunaBraid==='on';
    const dimensions=hat?{
      crownHeight:d.simunaCrownHeight??1, crownSlope:d.simunaCrownSlope??21,
      ribbonWidth:d.simunaRibbonWidth??1, rimWidth:d.simunaRimWidth??1,
    }:null;
    const key=JSON.stringify([dimensions,d.simunaBraid,d.simunaRed,d.simunaMulti,d.hatColor,d.ribbonLength,d.ribbonColor,d.braidLength,d.hairColor,d.beadSize,d.drop]);
    const fit=hat?wardrobeHatFit(d,'simuna'):null;
    const previousFit=simunaFit;
    simunaFit=fit;
    if(key===ornamentsKey){
      refitHat(simunaHead,previousFit,fit);
      return;
    }
    ornamentsKey=key;
    disposeSubtree(simunaHead);disposeSubtree(simunaNeck);
    simunaHead=simunaNeck=null;
    if(hat||braid){
      simunaHead=buildSimunaHead({...d,...dimensions,...fit,hat,braid});
      headBone.add(simunaHead);
    }
    if(d.simunaRed==='on'||d.simunaMulti==='on'){
      simunaNeck=buildSimunaBeads({...d,red:d.simunaRed==='on',multicolor:d.simunaMulti==='on'});
      wardrobeGroup.add(simunaNeck);
    }
  }
  function updateEstonian(d){
    const active=['estonian','kiutkuub'].includes(d.bottom)||['estonian','alussark'].includes(d.top)||d.estonianBelt==='kirivoo'||d.shoes==='pastlad';
    const key=active?JSON.stringify([d.simunaShirt,d.simunaApron,d.apronWidth,d.apronLength,d.apronColor,d.tapeWidth,d.folds,d.shirtWidth,d.hemEase,d.sleeveEase,d.bottom,d.top,d.shoes,d.estonianFabric,d.skinColor,d.estonianBelt,d.estonianWeave,d.estonianFlower,d.estonianSleeve,d.estonianThread,d.topColor,d.bottomColor,d.shoesColor,d.pastladTie,...pastladSpecs.map(([k])=>d["pastlad_"+k]),d.sockLength,d.sockColor]):'';
    if(key===estKey)return;
    estKey=key;
    disposeSubtree(estonian);
    estonian=null;
    if(!active)return;
    estonian=estonianOutfit(d);
    estonian.getObjectByName('EstonianBelt')?.ready?.then(invalidate);
    if(d.top==='alussark'||d.top==='estonian'){
      const skin=new T.MeshBasicMaterial({color:d.skinColor||model.getObjectByName('Neck')?.material?.color||'#efc6af',side:T.DoubleSide});
      if(d.top==='estonian')addWaistCore(estonian,model,skin);
      if(d.top==='alussark'||d.estonianSleeve==='open')addBareArms(estonian,skin);
    }
    skinStaticArmMeshesToHost(estonian,model);
    fitPastlad(estonian,model);
    wardrobeGroup.add(estonian);
    estonian.userData.bindCloth?.(model);
  }
  let legWarmerGroup = null;
  let legWarmerKey = '';

  const umbrellaState = {
    active: false,
    cloth: '',
    current: 1,
    target: 1,
    builtCanopy: -1,
    swayA: 0,
    swayV: 0,
    anchor: null,
    mesh: null,
  };

  let lastDesired = {};
  let disposed = false;

  function syncHairVisibility(d) {
    const hasCustomBraid = Boolean(d.braidStyle && d.braidStyle !== 'default');
    const hasHatOrBand = Boolean((d.hat && d.hat !== 'none') || (d.headband && d.headband !== 'none'));
    for (const h of hairMeshes) {
      h.mesh.visible = h.visible && d.simunaHat!=='on' && d.simunaBraid!=='on' && !hasCustomBraid && !hasHatOrBand;
    }
  }

  function updateBraid(d) {
    const styleId = d.braidStyle && !['default','none'].includes(d.braidStyle) ? d.braidStyle : '';
    const hairHex = isHex(d.hairColor) ? d.hairColor : (CROWN_FALLBACK_PARAMS[styleId]?.['发色'] || (styleId==='single-simuna'?simunaHeadDefaults.hairColor:styleId===rainLook.braidStyle?rainLook.hairColor:baseHairColor));
    const nextKey = styleId ? JSON.stringify([styleId,hairHex,d.crownProfile]) : '';
    if (styleId) matchBraidHair(model,hairHex);
    else if(d.simunaBraid==='on') matchBraidHair(model,isHex(d.hairColor)?d.hairColor:simunaHeadDefaults.hairColor);
    if (nextKey === braidKey) return;
    braidKey = nextKey;
    disposeSubtree(braidGroup);
    braidGroup = null;
    braidMotion = null;
    braidContact = null;
    if (!styleId || !headBone) {
      invalidate();
      return;
    }

    const crown = CROWN_IDS.has(styleId);
    const variant = crown ? {parameters:{style:'crown',taper:.36,...CROWN_FALLBACK_PARAMS[styleId]}} : FAMILY_VARIANTS.get(styleId);
    if (variant) {
      const p = { ...variant.parameters, 发色: hairHex };
      if(crown&&p['圈数']===2&&d.crownProfile!=null)p.crown_profile=Number(d.crownProfile);
      const geo = buildBraidAssembly(p);
      const mat = braidMaterial();
      braidGroup = new T.Mesh(geo, mat);
      braidGroup.name = crown ? 'WardrobeCrownBraid' : 'WardrobeFamilyBraid';
      braidMotion=createBraidMotion(geo,p);
      headBone.add(braidGroup);
      if(geo.userData.hairMotionRanges?.length||geo.userData.ribbonMotion?.length){
        braidContact={matrix:new T.Matrix4(),twist:()=>0};
      }
      invalidate();
    }
  }

  function loadHatGlb(name) {
    if (!hatGlbCache.has(name)) {
      hatGlbCache.set(name, new GLTFLoader().loadAsync(`/assets/models/${name}.glb`).catch(err => {
        hatGlbCache.delete(name);
        throw err;
      }));
    }
    return hatGlbCache.get(name);
  }

  function updateHat(d) {
    const hatId = d.hat && d.hat !== 'none' ? d.hat : '';
    const color = isHex(d.hatColor) ? d.hatColor : '';
    // Neither a fitting gesture nor a save echo should rebuild the hat
    // while a fold or a tassel swing is in progress.
    const flaps = d.tasselFlaps === 'down' ? 'down' : 'up';
    const winter = hatId === 'buryat-tassel' ? {
      style: d.tasselStyle === 'white' ? 'white' : 'dark',
      earCut: d.tasselEarCut === 'lobe' ? 'lobe' : 'arc',
      earOffset: d.tasselEarOffset ?? 0, earDepth: d.tasselEarDepth ?? 1,
      furTurn: d.tasselFurTurn ?? 1,
      height: d.tasselHeight ?? 1, width: d.tasselWidth ?? 1, brim: d.tasselBrim ?? 1,
      tieLength: d.tasselTieLength ?? 1,
      ...(isHex(d.tasselTieColor) ? {tieColor:d.tasselTieColor} : {}),
      ...(d.tasselStyle==='white' ? {topSlope:d.tasselTopSlope??18,topWidth:d.tasselTopWidth??1} : {}),
    } : null;
    const preset = winter?.style==='white'?winterHat:defaultHat;
    const silk = winter ? {
      cord: isHex(d.tasselColor) ? d.tasselColor : preset.cord,
      cordLength: d.tasselLength ?? preset.cordLength,
      stiffness: d.tasselStiffness ?? 1, density:d.tasselDensity ?? preset.density,
    } : null;
    const warm = WARM_HAT_IDS.has(hatId);
    const knotColor = warm ? (isHex(d.hatKnotColor) ? d.hatKnotColor : '') : '';
    const accent = warm ? knotColor : hatId==='yi-adu-hat' ? aduOptions(d) :
      hatId==='fur-hat' ? furParameters(d) : hatId==='cloche' ? clocheParameters(d) : hatId==='birzai-felt' ? birzaiOptions(d) :
      hatId === 'fez' ? [d.fezStyle,d.fezTassel,d.fezSilk] : hatId === 'yuden' ? d.buryatPreset : winter;
    const fit = winter ? wardrobeHatFit(d,'tassel') : hatId==='yuden' ? wardrobeHatFit(d,'yuden') : null;
    const nextKey = hatId ? JSON.stringify([hatId,color,accent]) : '';
    const previousFit = hatFit, previousSilk = silkKey;
    silkKey = JSON.stringify(silk);
    hatFit = fit;
    if (nextKey === hatKey) {
      refitHat(hatGroup,previousFit,fit);
      if (silk && previousSilk!==silkKey) {
        hatGroup?.userData.setSilk(silk);
        invalidate();
      }
      hatGroup?.userData.setMode?.(d.yudenMode||'chin');
      if (winter && hatGroup && flaps !== flapTarget) {
        flapTarget = flaps;
        const immediate = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;
        hatGroup.userData.setFlaps(flaps, {immediate});
        invalidate();
      }
      return;
    }
    flapTarget = flaps;
    hatKey = nextKey;
    const ticket = ++hatSerial;
    disposeSubtree(hatGroup);
    hatGroup = null;
    if (!hatId || !headBone) {
      invalidate();
      return;
    }

    if (warm) {
      hatGroup = wornWarmHat(hatId,{color,knotColor});
      if (hatGroup) headBone.add(hatGroup);
      invalidate();
      return;
    }
    if(hatId==='povoynik'){
      hatGroup=buildPovoynik(color||undefined);
      hatGroup.position.sub(new T.Vector3(0,2.004,.035));
      headBone.add(hatGroup);
      invalidate();return;
    }
    if(hatId==='yi-adu-hat'){
      hatGroup=buildAduHat(accent);
      headBone.add(hatGroup);
      invalidate();
      return;
    }
    if(hatId==='fur-hat'||hatId==='birzai-felt'||hatId==='cloche'){
      hatGroup=hatId==='fur-hat'?wornFurHat(accent):hatId==='cloche'?wornCloche(accent):wornBirzaiHat(accent);
      if(hatGroup) headBone.add(hatGroup);
      invalidate();
      return;
    }
    if(hatId==='yuden'||hatId==='buryat-tassel'){
      const tint=color?{color}:{};
      hatGroup=hatId==='yuden'
        ? buildYuden({...yudenPalette(d.buryatPreset),...tint,...fit,mode:d.yudenMode||'chin'})
        : buildTasselHat({...winter,...silk,...tint,...fit,flaps});
      headBone.add(hatGroup);
      invalidate();
      return;
    }
    if (hatId === 'fez') {
      hatGroup=buildFez({...(d.fezStyle==='naoussa'?fezLooks.naoussa:fezLooks.red),tassel:d.fezTassel!=='off',...(color?{color}:{}),...(isHex(d.fezSilk)?{silk:d.fezSilk}:{})});
      headBone.add(hatGroup);
      invalidate();
      return;
    }
    if (hatId === 'lhasa-black-hat') {
      hatGroup=buildLhasaHat(color?{body:color}:{});
      headBone.add(hatGroup);
      invalidate();
      return;
    }
    if (hatId === 'beret' || hatId === 'doctorate') {
      const base = hatId === 'doctorate' ? { ...beretDefaults, ...doctoratePreset.parameters } : { ...beretDefaults };
      if (color) {
        base.body = color;
        base.band = '#' + new T.Color(color).multiplyScalar(0.68).getHexString();
      }
      const mesh = buildBeret(base);
      if (hatId === 'doctorate') {
        mesh.scale.setScalar(0.985);
        mesh.position.set(0, -0.033, -0.021);
      } else {
        mesh.scale.setScalar(0.975);
        mesh.position.set(-0.06, -0.034, -0.023);
      }
      hatGroup = mesh;
      headBone.add(hatGroup);
      invalidate();
      return;
    }

    const glbName = 'yi_liberation_cap_plain';
    loadHatGlb(glbName).then(gltf => {
      if (disposed || ticket !== hatSerial) return;
      const clone = gltf.scene.clone(true);
      clone.traverse(n => {
        if (!n.isMesh) return;
        n.geometry = n.geometry.clone();
        const cloneMat = m => {
          const cm = m.clone();
          if (color && !/trim|strap|badge|band/i.test(n.name)) cm.color?.set(color);
          return cm;
        };
        n.material = Array.isArray(n.material) ? n.material.map(cloneMat) : cloneMat(n.material);
      });
      clone.scale.setScalar(0.99);
      clone.position.set(0, 0.004, -0.023);
      hatGroup = clone;
      headBone.add(hatGroup);
      invalidate();
    }).catch(err => onError(err));
  }

  function updateHeadband(d) {
    const id = d.headband && d.headband !== 'none' ? d.headband : '';
    const color = isHex(d.headbandColor) ? d.headbandColor : '';
    const accent = isHex(d.headbandAccent) ? d.headbandAccent : '';
    const look=id==='norse-band'&&d.norseLook==='snow'?'snow':'fjord';
    const nextKey = id ? `${id}:${color}:${accent}:${look}` : '';
    if (nextKey === headbandKey) return;
    headbandKey = nextKey;
    disposeSubtree(headbandGroup);
    headbandGroup = null;
    headbandContact = null;
    if (!id || !headBone) {
      invalidate();
      return;
    }

    let obj = null;
    if (id === 'shell-band') {
      obj = buildShellBand({ size: 1, layers: 2, ...(color ? { color } : {}) });
    } else if (id === 'shell-forehead-band') {
      obj = buildShellForeheadBand({
        ...shellForeheadBandDefaults,
        ...(color ? { shellColor: color } : {}),
        ...(accent ? { redFiberColor: accent } : {}),
      });
    } else if (id === 'norse-band') {
      headbandContact=scarfContact(model,headBone);
      obj = buildNorseBand({...norseLooks[look],...(color?{color}:{})},headbandContact);
    }
    if (obj) {
      placementMatrix({ style: id === 'shell-forehead-band' ? 'forehead' : 'shell' }).decompose(obj.position, obj.quaternion, obj.scale);
      headbandGroup = obj;
      headBone.add(headbandGroup);
    }
    invalidate();
  }

  function tailContactProfile(){
    const torso=collarProfile(model,spineBone,true);
    const spineY=wardrobeGroup.worldToLocal(spineBone.getWorldPosition(new T.Vector3())).y;
    return (a,y)=>Math.max(torso(a,y),pleatedState?.surface(a,y+spineY)??0);
  }

  let flower,flowerId;
  function updateFlower(d){
    if(d.flower===flowerId){
      if(flower){shapeFlower(flower,d);placeFlower(flower,d,headBone,spineBone)}
      return;
    }
    disposeSubtree(flower);
    flower=null;
    const id=flowerId=d.flower;
    if(!headBone||!flowers.some(f=>f.id===id))return;
    loadFlower(id).then(node=>{
      if(disposed||flowerId!==id||flower)return disposeSubtree(node);
      flower=node;
      shapeFlower(node,lastDesired);
      placeFlower(node,lastDesired,headBone,spineBone);
      invalidate();
    }).catch(onError);
  }

  function updatePendant(d) {
    const custom = d.workshop?.pendant?.payload;
    const knot=ornaments.find(o=>'knot-'+o.id===d.pendant);
    const active = knot || custom || d.pendant === 'deang-aigala';
    const presetId = AIGALA_PRESETS.some(p => p.id === d.pendantPreset) ? d.pendantPreset : AIGALA_PRESETS[0].id;
    const nextKey = active ? JSON.stringify([knot?.id,d.knotDiameter,d.knotColor,custom || presetId,d.agLength,d.agSpread,d.agSwing,d.agTuftStyle,d.agSoftness,d.agDamping,d.agColor,d.top,d.bottom,d.garmentPreset,d.workshop?.skirt?.id,d.workshop?.necklace?.payload]) : '';
    if (nextKey === pendantKey) return;
    pendantKey = nextKey;
    disposeSubtree(pendantGroup);
    pendantGroup = null;
    necklace?.userData.clearContact?.();
    spineBone?.getObjectByName('AvatarNecklace')?.userData.clearContact?.();
    pendantSwing(0,0,true);
    if (!active || !spineBone) {
      invalidate();
      return;
    }

    const design = knot ? {cord:{length:0,color:d.knotColor||knot.color}} : custom || makeAigalaPreset(presetId);
    if(!knot&&!custom)for(const branch of design.tails.branches)for(const n of branch.nodes){
      if(n.type!=='tassel')continue;
      n.length=d.agLength??n.length;
      n.spread=d.agSpread??n.spread;
      n.tuftStyle=d.agTuftStyle??n.tuftStyle;
      n.softness=d.agSoftness??n.softness;
      n.damping=d.agDamping??n.damping;
      n.swing=d.agSwing??1;
      if(d.agColor)n.colors[0]=n.capColor=d.agColor;
    }
    const { root: aigalaMesh, rig } = knot ? ornamentPendant(knot,d) : buildAigalaMesh(design);
    // 隐藏短直顶绳与铜环，改用绕颈双股长绳垂落至胸前正中
    const topAnchor = aigalaMesh.getObjectByName('TopAnchor');
    const topCordL = aigalaMesh.getObjectByName('TopCordL');
    const topCordR = aigalaMesh.getObjectByName('TopCordR');
    const topBeads = aigalaMesh.getObjectByName('TopCordBeads');
    for (const part of [topAnchor, topCordL, topCordR, topBeads, aigalaMesh.getObjectByName('CordFold')]) {
      if (part) part.visible = false;
    }

    const wrapper = new T.Group();
    wrapper.name = 'WardrobeDeangAigala';

    const cordColor = design.cord?.color || '#df1720';
    const neckMat = new T.MeshStandardMaterial({ color: cordColor, roughness: 0.96, metalness: 0 });
    const profile = tailContactProfile();
    const front = .215;
    const leftNeckPts = Array.from({length:65},(_,i)=>{
      const {a,y:h}=neckPath(profile,Math.PI*(1-i/64),.453,.453-front,.009);
      const s=Math.sin(a),c=Math.cos(a);
      const seat=.023*T.MathUtils.smoothstep(c,.85,1);
      const r=profile(a,h)+.009+seat;
      return new T.Vector3(-s*r,h,c*r);
    });
    // A taut cord bridges local depressions. Keep the end attachments fixed.
    for(let pass=0;pass<12;pass++){
      const prev=leftNeckPts.map(p=>p.clone());
      for(let i=1;i<prev.length-1;i++){
        const mid=prev[i-1].clone().lerp(prev[i+1],.5);
        const p=leftNeckPts[i];
        p.lerp(mid,.65);
        const radius=Math.hypot(p.x,p.z);
        const min=profile(Math.atan2(p.x,p.z),p.y)+.006;
        if(radius<min){p.x*=min/radius;p.z*=min/radius;}
      }
    }
    const rightNeckPts = leftNeckPts.map(pt => new T.Vector3(-pt.x, pt.y, pt.z));
    const cordMeshes=[leftNeckPts,rightNeckPts].map(pts=>{
      const mesh=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),72,.0042,6,false),neckMat);
      wrapper.add(mesh);
      return mesh;
    });

    const pivot = new T.Group();
    pivot.name = 'AigalaChestPivot';
    pivot.position.copy(leftNeckPts.at(-1));
    // Keep the woven diamond rigid, fitting its inclination to the chest
    // below the suspension point. The fringe then falls clear of the waist.
    const lower=profile(0,front-.25)+.032;
    pivot.userData.restPitch=-Math.atan2(Math.max(0,lower-pivot.position.z),.25);
    pivot.rotation.x=pivot.userData.restPitch;
    aigalaMesh.scale.setScalar(pendantScale);
    aigalaMesh.position.set(0,design.cord.length*.01*pendantScale,0);
    pivot.add(aigalaMesh);
    wrapper.add(pivot);

    wrapper.userData.tails=knot?Object.assign(()=>false,{chains:[]}):tailMotion(rig,pendantScale,{
      root:aigalaMesh,frame:spineBone,profile,onChest:true,swing:d.agSwing??1,
    });
    const cord=neckCordMotion(cordMeshes,profile,pivot);
    wrapper.userData.cord=cord;
    wrapper.userData.collect=pendantContacts(cord,rig,pendantScale,aigalaMesh,wrapper.userData.tails);
    wrapper.userData.fit=knot=>wrapper.userData.collect.fit(knot,profile);
    cord.step(1/60,0,true,null,wrapper.userData.fit);
    wrapper.userData.contacts=new StrandContacts();
    pendantGroup = applyAvatarFlat(wrapper);
    spineBone.add(pendantGroup);
    invalidate();
  }

  function updateBracelet(d) {
    const custom = d.workshop?.bracelet?.payload ?? (SHIBAZI.some(p=>p.id===d.bracelet) ? makePreset(d.bracelet) : null);
    const active = custom || d.bracelet === 'ainu-bracelet';
    const nextKey = custom ? JSON.stringify(custom) : active ? 'ainu-bracelet' : '';
    if (nextKey === braceletKey) return;
    braceletKey = nextKey;
    disposeSubtree(braceletGroup);
    braceletGroup = null;
    if (active && forearmRBone) {
      braceletGroup = custom?.schema==='ww-bead-weave'?wearable(custom,{radius:Math.max(wrist.x,wrist.z)+.006}):custom ? wornStrand(custom,false,null,false,wrist) : buildAinuBraceletMesh();
      wristSwing(0,0,true);
      (custom?handRBone:forearmRBone).add(applyAvatarFlat(braceletGroup));
    }
    invalidate();
  }

  function updateExtractedGarment(d) {
    const solo=d.top==='rubakha'||d.bottom==='rubakha';
    const mode = (d.top==='toga'||d.bottom==='toga') ? 'toga'
      : (solo||d.top==='sarafan'||d.bottom==='sarafan') ? 'sarafan'
      : (d.top==='chaobu'||d.bottom==='chaobu') ? 'chaobu'
      : (d.top === 'qipao' || d.bottom === 'qipao') ? 'qipao'
      : (d.top === 'aoqun' || d.bottom === 'aoqun') ? 'aoqun' : '';
    const presetList = mode==='toga' ? togaPresets : mode==='sarafan' ? sarafanPresets : mode === 'qipao' ? qipaoPresets : aoqunPresets;
    const presetObj = mode==='chaobu'?rainSet(d.buryatPreset):presetList.find(p => p.id === d.garmentPreset) || presetList[0];
    const topTint = isHex(d.topColor) ? d.topColor : '';
    const bottomTint = isHex(d.bottomColor) ? d.bottomColor : '';
    const nextKey = mode ? `${solo}:${mode}:${presetObj.id}:${topTint}:${bottomTint}` : '';
    if (nextKey === garmentKey) return;
    garmentKey = nextKey;

    disposeSubtree(garmentGroup);
    garmentGroup = null;
    if (smoothUnderbody) {
      disposeSubtree(smoothUnderbody);
      smoothUnderbody = null;
    }

    if (!mode) {
      invalidate();
      return;
    }

    smoothUnderbody = attachSmoothUnderbody(model);
    if(mode==='toga'){
      garmentGroup=buildToga({...presetObj.params,...(topTint?{color:topTint}:{}),...(bottomTint?{border:bottomTint,trim:presetObj.params.trim||5}:{})},3,null,fitToga(model));
    }else if(mode==='sarafan'){
      garmentGroup=buildSarafan(solo?{shirtOnly:true,museum:true,cap:false,shirt:topTint||bottomTint||'#fff9ef'}:
        {...presetObj.params,cap:false,...(topTint?{color:topTint}:{}),...(bottomTint?{trimColor:bottomTint}:{})});
    }else if(mode==='chaobu'){
      garmentGroup=buildChaobu({...presetObj.params,...(topTint?{color:topTint}:{}),...(bottomTint?{trim:bottomTint}:{}),model});
    }else if (mode === 'qipao') {
      const p = {
        ...qipaoDefaults,
        ...(presetObj.params??presetObj),
        preset: presetObj.id,
        ...(topTint ? { baseColor: topTint, useOriginalFabric: false } : {}),
      };
      garmentGroup = buildQipao(p, { onTextureReady: invalidate, drape });
    } else {
      const p = {
        ...aoqunDefaults,
        ...presetObj.params,
        preset: presetObj.id,
        ...(topTint ? { topColor: topTint, useOriginalTop: false } : {}),
        ...(bottomTint ? { skirtColor: bottomTint, useOriginalSkirt: false } : {}),
      };
      garmentGroup = buildAoqun(p, { onTextureReady: invalidate, drape });
    }
    skinStaticArmMeshesToHost(smoothUnderbody, model);
    if(mode!=='chaobu')skinStaticArmMeshesToHost(garmentGroup, model);
    wardrobeGroup.add(garmentGroup);
    invalidate();
  }

  function updatePleatedSkirt(d) {
    const active = d.bottom === 'pleated' && !whole.includes(d.top);
    const preset = PLEATED_SKIRT_PRESETS.some(([id])=>id===d.pleatedPreset) ? d.pleatedPreset : 'blue';
    const tint = isHex(d.bottomColor) ? d.bottomColor : '';
    const custom = d.workshop?.skirt?.payload;
    const nextKey = custom ? JSON.stringify(custom) : active ? `${preset}:${tint}` : '';
    if (nextKey === pleatedKey) return;
    pleatedKey = nextKey;
    if (pleatedState) {
      pleatedState.contactMap?.dispose();
      pleatedState.rig.dispose();
      disposeSubtree(pleatedState.group);
      pleatedState = null;
    }
    if (active) {
      pleatedState = buildPleatedSkirtOutfit({preset, color: custom ? '' : tint, custom, drape});
      wardrobeGroup.add(pleatedState.group);
    }
    invalidate();
  }

  function updateLegWarmers(d) {
    const active = d.legWarmers === 'striped' && d.bottom !== 'basic';
    const tint = isHex(d.legWarmerColor) ? d.legWarmerColor : '';
    const nextKey = active ? `striped:${tint}` : '';
    if (nextKey === legWarmerKey) return;
    legWarmerKey = nextKey;
    disposeSubtree(legWarmerGroup);
    legWarmerGroup = null;
    if (active) {
      legWarmerGroup = buildLegWarmers({ ...legWarmerDefaults, ...(tint ? { color: tint } : {}) });
      const skeleton=model.getObjectByName('Calf')?.skeleton;
      for(const mesh of [...legWarmerGroup.children]){
        const bound=fitLegwear(mesh,skeleton,mesh.userData.side);
        if(mesh!==bound)legWarmerGroup.remove(mesh).add(bound);
      }
      wardrobeGroup.add(legWarmerGroup);
    }
    invalidate();
  }

  function syncUmbrellaPose() {
    if (!umbrellaState.active || !umbrellaState.anchor) return null;
    return applyUmbrellaHoldPose({
      spineBone,
      upperArmR: upperArmRBone,
      forearmR: forearmRBone,
      handR: handRBone,
      upperArmL: upperArmLBone,
      forearmL: forearmLBone,
      umbrellaAnchor: umbrellaState.anchor,
      progress: umbrellaState.current,
      swayAngle: umbrellaState.swayA,
    });
  }

  function updateUmbrellaAcc(d) {
    const active = d.umbrella === 'yi-yellow';
    const openRaw = Number(d.umbrellaOpen);
    const opening = Number.isFinite(openRaw) ? T.MathUtils.clamp(openRaw, 0, 1) : 1;
    const cloth = isHex(d.umbrellaColor) ? d.umbrellaColor : umbrellaDefaults.cloth;

    if (!active) {
      if (umbrellaState.active) {
        disposeSubtree(umbrellaState.anchor);
        umbrellaState.active = false;
        umbrellaState.anchor = null;
        umbrellaState.mesh = null;
        umbrellaState.cloth = '';
        umbrellaState.builtCanopy = -1;
        umbrellaState.swayA = 0;
        umbrellaState.swayV = 0;
        resetUmbrellaHoldBones({
          upperArmR: upperArmRBone,
          forearmR: forearmRBone,
          handR: handRBone,
          upperArmL: upperArmLBone,
          forearmL: forearmLBone,
        });
        invalidate();
      }
      return;
    }

    if (!umbrellaState.active) {
      const anchor = new T.Group();
      anchor.name = 'UmbrellaHandAnchor';
      anchor.position.copy(RIGHT_HAND_GRIP_LOCAL);
      const canopyOpening = evaluateUmbrellaPose(opening).canopyOpening;
      const mesh = buildUmbrella({ ...umbrellaDefaults, cloth }, canopyOpening);
      mesh.scale.setScalar(UMBRELLA_WARDROBE_SCALE);
      mesh.position.set(0, -UMBRELLA_HANDLE_GRIP_Y * UMBRELLA_WARDROBE_SCALE, 0);
      anchor.add(mesh);
      (handRBone || forearmRBone || spineBone).add(anchor);

      umbrellaState.active = true;
      umbrellaState.cloth = cloth;
      umbrellaState.current = opening;
      umbrellaState.target = opening;
      umbrellaState.builtCanopy = canopyOpening;
      umbrellaState.swayA = 0;
      umbrellaState.swayV = 0;
      umbrellaState.anchor = anchor;
      umbrellaState.mesh = mesh;
      syncUmbrellaPose();
      invalidate();
      return;
    }

    if (cloth !== umbrellaState.cloth && umbrellaState.mesh) {
      umbrellaState.cloth = cloth;
      updateUmbrella(umbrellaState.mesh, { ...umbrellaDefaults, cloth }, umbrellaState.builtCanopy);
      invalidate();
    }
    if (Math.abs(opening - umbrellaState.target) > 1e-4) {
      umbrellaState.target = opening;
      invalidate();
    }
  }

  let necklace, held, necklaceKey, heldKey;
  // In the front-facing export HandR is +X (the character's left).
  const arms=[
    {upper:upperArmRBone,elbow:forearmRBone,hand:handRBone,sign:1},
    {upper:upperArmLBone,elbow:forearmLBone,hand:handLBone,sign:-1}
  ];
  const facing=new T.Quaternion(),along=new T.Vector3();
  let sideIndex=0;
  function clearHeldPose(){
    for(const {upper,elbow,hand} of arms){
      restoreShoulder(upper);
      upper?.quaternion.identity();elbow?.quaternion.identity();hand?.quaternion.identity();
    }
  }
  function poseHeldWork(){
    if(!held)return;
    const {upper,elbow,hand,sign}=arms[sideIndex],free=arms[1-sideIndex];
    if(!upper||!elbow||!hand)return;
    const draped=held.name==='WorkshopArmDrape';
    const wristTarget=draped?new T.Vector3(.145*sign,.005,.405):new T.Vector3(.46*sign,.015,.34);
    const poleDir=new T.Vector3(sign*(draped?1.25:.55),draped?-.90:-.65,draped?.46:-.52);
    restoreShoulder(upper);
    for(let pass=0;pass<3;pass++){
      const pose=solveTwoBoneArmIK({shoulderPos:upper.position,v1Rest:elbow.position,v2Rest:hand.position,wristTarget,poleDir});
      upper.quaternion.copy(pose.qUpper);elbow.quaternion.copy(pose.qForeLocal);
      moveShoulder(upper,elbow);
    }
    hand.quaternion.identity();
    if(free.upper)free.upper.rotation.z=free.sign*(pleatedState||braceletGroup ? .23 : .10);
    if(free.elbow)free.elbow.rotation.x=-.12;
    const anchor=draped?elbow:hand;
    anchor.getWorldQuaternion(held.quaternion).invert().multiply(spineBone.getWorldQuaternion(facing));
    if(draped){
      held.position.copy(hand.position).multiplyScalar(.51);
      along.copy(hand.position).applyQuaternion(elbow.quaternion).applyQuaternion(upper.quaternion);
      // Keep the fold aligned to the arm, with the longer panel facing out.
      held.rotateY(Math.atan2(along.z*sign,-along.x*sign));
      held.rotateZ(Math.atan2(-sign*along.y,Math.hypot(along.x,along.z)));
    }else held.position.x=.002*sign;
  }
  let wovenEars,earKey,contactKey,contactProfile;
  function fitWorkshopNecklace(loadedTop,garments=new Set()){
    const strand=lastDesired.workshop?.necklace?.payload;
    const clothing=JSON.stringify([lastDesired.top,lastDesired.bottom,loadedTop,Array.from(garments,m=>m.uuid)]);
    const key=JSON.stringify([strand,clothing]);
    if (key !== necklaceKey) {
      disposeSubtree(necklace);
      necklaceKey = key;
      if(strand?.schema==='ww-bead-weave'){
        if(contactKey!==clothing){
          contactProfile=collarProfile(model,spineBone,false,garments);
          contactKey=clothing;
        }
        necklace=wearable(strand,{profile:contactProfile});
      }else necklace=strand?wornStrand(strand,true,collarProfile(model,spineBone)):null;
      if (necklace) spineBone.add(necklace);
    }
  }

  function updateWorkshop(look){
    const ear=look?.earrings?.payload;
    if(earKey!==JSON.stringify(ear)){
      disposeSubtree(wovenEars);wovenEars=null;earKey=JSON.stringify(ear);
      if(ear&&headBone){
        wovenEars=new T.Group();headBone.add(wovenEars);
        for(const sign of [-1,1]){
          const mesh=model.getObjectByName(sign===1?'_MeshInstance3D_3':'Ear')||model.getObjectByName('Ear2');
          const item=wearable(ear);
          if(mesh?.geometry)item.position.copy(lobe(mesh,headBone,sign));
          else item.position.set(sign*.27,.23,.01);
          item.scale.x=sign;
          wovenEars.add(item);
        }
      }
    }
    const handKey = look?.hand ? JSON.stringify([look.hand.side,look.hand.payload,lastDesired.top,lastDesired.bottom,lastDesired.garmentPreset]) : '';
    if (heldKey !== handKey) {
      disposeSubtree(held);
      heldKey = handKey;
      handSwing(0,0,true);
      held = handKey ? heldWork(look.hand.payload,invalidate,look.hand.payload.schema==='ww-ethnic-pendant'?{frame:spineBone,profile:tailContactProfile()}:undefined) : null;
      clearHeldPose();
      sideIndex=look?.hand?.side==='right'?1:0;
      if(held){
        const {hand,elbow}=arms[sideIndex];
        (held.name==='WorkshopArmDrape'?elbow:hand)?.add(held);
        poseHeldWork();
      }
    }
  }

  const museumWear=new Map();
  function updateNmp(d){
    for(const [slot,id] of [['top',d.top==='seediq-shirt'?'seediq-shirt':'atayal-coat'],['bottom',d.bottom===skirtId?skirtId:'bark-skirt'],['kraika',d.kraika==='woven-belt'?'woven-belt':beltId],['barkBelt','bark-belt'],['plainApron',Object.hasOwn(rearPresets,d.plainApron)?d.plainApron:apronId]]){
      const existing=museumWear.get(slot);
      const val=(k,min,max,base=1)=>Number.isFinite(+d[k])?Math.max(min,Math.min(max,+d[k])):base;
      const ua=id===skirtId||slot==='kraika';
      const params=Object.hasOwn(rearPresets,id)?apronSettings({apronStyle:id}):id===apronId?apronSettings({apronLength:d.plainLength,apronWidth:d.plainWidth,apronColor:d.plainColor,apronFabric:d.apronFabric}):ua?settingsUA(d):slot==='top'?{width:val('atayalWidth',.88,1.25),length:val('atayalLength',.75,1.25),sleeve:val('atayalSleeve',.8,1.3),drop:val('atayalDrop',.6,1.6),swing:val('atayalSwing',0,2)}
        :slot==='bottom'?{length:val('barkLength',.75,1.25),width:val('barkWidth',.88,1.25),folds:Math.round(val('barkFolds',10,28,18))}
        :{longBelt:d.barkSource==='153',length:val('barkTail',.75,1.25),width:val('barkWrap',.88,1.25),drop:val('barkDrop',.6,1.6)};
      const key=id+JSON.stringify(params)+(id==='seediq-shirt'?d.skinColor||'':'');
      if(d[slot]===id&&existing?.userData.nmpKey!==key){
        if(existing)disposeSubtree(existing);
        const piece=slot==='plainApron'?plainApron(params):ua?uaDress(id,params,id==='woven-belt'?'wrapped':4):buildNmp(id,slot==='top'?{...params,wear:true,refresh:invalidate}:params);
        piece.userData.nmpKey=key;
        if(slot==='kraika')piece.children[0].ready?.then(invalidate);
        if(id==='seediq-shirt')addWaistCore(piece,model,new T.MeshBasicMaterial({color:d.skinColor||model.getObjectByName('Neck')?.material?.color||'#efc6af',side:T.DoubleSide}),true);
        if(slot==='top')skinStaticArmMeshesToHost(piece,model);
        wardrobeGroup.add(piece);museumWear.set(slot,piece);
      }else if(d[slot]!==id&&existing){
        disposeSubtree(existing);museumWear.delete(slot);
      }
    }
    museumWear.get('kraika')?.userData.cloth?.setSkirt(true,museumWear.get('bottom')?.userData);
  }
  function update(desired = {}) {
    if (disposed) return;
    lastDesired = { ...desired };
    if(desired.top==='chaobu'||desired.bottom==='chaobu'){
      lastDesired.yudenMode ||= rainLook.yudenMode;
      lastDesired.hat ||= rainLook.hat;
      lastDesired.braidStyle ||= rainLook.braidStyle;
      if(lastDesired.braidStyle===rainLook.braidStyle)lastDesired.hairColor ||= rainLook.hairColor;
    }
    hairEnvironment=null;lastHeadYaw=undefined;
    syncHairVisibility(lastDesired);
    updateBraid(lastDesired);
    updateHat(lastDesired);
    updateHeadband(lastDesired);
    updateExtractedGarment(lastDesired);
    updatePleatedSkirt(lastDesired);
    updateBracelet(lastDesired);
    updateHero(lastDesired);
    updateWorkshop(lastDesired.workshop);
    updateFlower(lastDesired);
    updatePendant(lastDesired);
    updateLegWarmers(lastDesired);

    updateUmbrellaAcc(lastDesired);
    if (!umbrellaState.active && !held) {
      const spread = hero ? .32 : lastDesired.top==='atayal-coat' ? .192 : lastDesired.top==='seediq-shirt' ? .144 : lastDesired.bottom==='estonian' ? .21 : lastDesired.bottom==='kiutkuub' ? .30 : [skirtId,'ukrainian'].includes(lastDesired.bottom) ? .245 : pleatedState || braceletGroup ? .23 : lastDesired.top==='chaobu' ? .078 : 0;
      if (upperArmRBone) upperArmRBone.rotation.z = spread;
      if (upperArmLBone) upperArmLBone.rotation.z = -spread;
    }
    syncShoulders();
    updateNmp(lastDesired);
    updateEstonian(lastDesired);
    updateSimuna(lastDesired);
    headbandContact?.invalidate();
  }

  function tick(dt, turn = 0, reset = false) {
    if (disposed || !Number.isFinite(dt) || dt <= 0) return false;
    let hairTurn=turn;
    if(headBone&&(braidContact||simunaHead||hairMeshes.some(h=>h.mesh.visible))){
      hairEnvironment??=hairContact(model,headBone,spineBone,!!braidContact);
      hairEnvironment.update();
      const yaw=headBone.rotation.y;
      const delta=yaw-(lastHeadYaw??yaw);
      if(!reset)hairTurn+=Math.atan2(Math.sin(delta),Math.cos(delta));
      lastHeadYaw=yaw;
      for(const solve of buns)solve(hairEnvironment);
      if(braidContact){
        braidContact.headYaw=yaw;
        braidGroup.updateWorldMatrix(true,false);
        const matrix=model.matrixWorld.clone().invert().multiply(braidGroup.matrixWorld);
        if(braidContact.environment!==hairEnvironment||!braidContact.matrix.equals(matrix)){
          braidContact.environment=hairEnvironment;
          braidContact.matrix.copy(matrix);
          braidMotion.setContact(braidContact);
        }
      }
    }
    let moved = braidMotion?.advance(dt,hairTurn,{reset})||false;
    if (held) {
      poseHeldWork();
      const state=handSwing(dt,turn,reset);
      if(state){
        if(held.name==='WorkshopArmDrape')held.rotateZ(state.angle*.055);
        else held.rotateZ(state.angle).rotateX(-state.lift*.52);
        moved=true;
      }
      if(held.userData.tails?.(dt,turn,reset))moved=true;
    }
    // The animation mixer rewrites the shoulders on every idle frame.
    // Leave room for the full skirt without overriding held-object poses.
    if(!hero&&[skirtId,'ukrainian','estonian','kiutkuub'].includes(lastDesired.bottom)&&!held&&!umbrellaState.active){
      const clearance=[skirtId,'ukrainian'].includes(lastDesired.bottom)?.245:lastDesired.bottom==='estonian'?.21:.30;
      if(upperArmRBone)upperArmRBone.rotation.z=Math.max(clearance,upperArmRBone.rotation.z);
      if(upperArmLBone)upperArmLBone.rotation.z=Math.min(-clearance,upperArmLBone.rotation.z);
    }
    for(const ear of wovenEars?.children||[])if(ear.userData.advance(dt,turn*ear.scale.x,reset))moved=true;
    const strandMoved=necklace?.userData.advance(dt,turn,reset);
    if(strandMoved)moved=true;
    if(braceletGroup){
      const state=wristSwing(dt,turn,reset);
      if(state){
        braceletGroup.rotation.y=state.angle*.25;
        braceletGroup.rotation.x=state.lift*.14;
        moved=true;
      }
    }

    if (pleatedState?.rig && !drape) {
      const omega = T.MathUtils.clamp((turn || 0) / Math.max(dt, 1e-4), -8, 8);
      if (pleatedState.rig.step(dt, omega, 0.8)) moved = true;
    }
    if(garmentGroup?.userData.advance?.(dt,0,turn,{reset}))moved=true;
    if (headbandGroup?.userData.advance?.(dt,turn,reset)) moved = true;
    if (hatGroup && updateHatPhysics(hatGroup, dt, turn)) moved = true;
    if (garmentGroup && updateGarmentPhysics(garmentGroup, dt, turn)) moved = true;
    if (pendantGroup) {
      const pivot = pendantGroup.getObjectByName('AigalaChestPivot');
      if (pivot) {
        const worn=pendantGroup.userData;
        const native=spineBone.children.find(o=>o.name==='AvatarNecklace'&&o.visible);
        const outer=necklace?.userData.contact??native?.userData.contact;
        const nativeChanged=native?.userData.contact?.changed;
        if(nativeChanged)native.userData.contact.changed=false;
        if(outer)outer.moving=!!(strandMoved||nativeChanged);
        const state=pendantSwing(dt,turn,reset);
        if(state){
          pivot.rotation.z=state.angle;
          pivot.rotation.x=pivot.userData.restPitch-state.lift*.29-Math.abs(state.angle)*.10;
          moved=true;
        }
        worn.fit.moving=!!state;
        const cordMoved=worn.cord.step(dt,turn,reset,outer,worn.fit);
        if(cordMoved)moved=true;
        const tailsMoved=worn.tails(dt,turn,reset,outer);
        if(tailsMoved)moved=true;
        if(outer&&(strandMoved||nativeChanged||cordMoved||state||tailsMoved)){
          worn.contacts.clear();
          worn.collect(worn.contacts);
          necklace?.userData.avoid?.(worn.contacts);
          native?.userData.avoid(worn.contacts);
        }
      }
    }
    if (umbrellaState.active && umbrellaState.mesh) {
      const h = Math.min(dt, 0.04);
      const diff = umbrellaState.target - umbrellaState.current;
      let animating = false;
      if (Math.abs(diff) > 1e-4) {
        const step = Math.min(Math.abs(diff), dt * 0.95);
        umbrellaState.current += Math.sign(diff) * step;
        if (Math.abs(umbrellaState.target - umbrellaState.current) <= 1e-4) {
          umbrellaState.current = umbrellaState.target;
        }
        animating = true;
      }
      const drive = T.MathUtils.clamp(-(turn || 0) * 3.8, -0.25, 0.25);
      umbrellaState.swayV += (drive - 28 * umbrellaState.swayA - 5.5 * umbrellaState.swayV) * h;
      umbrellaState.swayA = T.MathUtils.clamp(umbrellaState.swayA + umbrellaState.swayV * h, -0.22, 0.22);

      const pose = syncUmbrellaPose();
      if (pose && (Math.abs(pose.canopyOpening - umbrellaState.builtCanopy) >= 0.012
        || (umbrellaState.current === umbrellaState.target && pose.canopyOpening !== umbrellaState.builtCanopy))) {
        updateUmbrella(umbrellaState.mesh, { ...umbrellaDefaults, cloth: umbrellaState.cloth }, pose.canopyOpening);
        umbrellaState.builtCanopy = pose.canopyOpening;
      }
      if (animating || Math.abs(umbrellaState.swayV) + Math.abs(umbrellaState.swayA) > 1e-4) moved = true;
    }
    syncShoulders();
    if(flower?.userData.advance?.(dt,turn,reset))moved=true;
    if(simunaHead?.userData.advance?.(dt,turn,reset,hairEnvironment))moved=true;
    if(simunaNeck?.userData.advance(dt,turn,reset))moved=true;
    if(museumWear.get("top")?.userData.advance?.(dt,turn,reset))moved=true;
    if(advanceFold(dt,turn,reset))moved=true;
    return moved;
  }

  function overridesNative() {
    const onePiece=[lastDesired.top,lastDesired.bottom].some(value=>whole.includes(value));
    return {
      hideTop: ['seediq-shirt','atayal-coat'].includes(lastDesired.top)||onePiece || ['estonian','alussark'].includes(lastDesired.top),
      hideBottom: [skirtId,'bark-skirt','pleated','estonian','kiutkuub'].includes(lastDesired.bottom) || onePiece,
    };
  }

  function dispose() {
    disposeSubtree(hero);
    disposeSubtree(simunaHead);disposeSubtree(simunaNeck);
    if (disposed) return;
    disposed = true;
    updateNmp({});
    disposeSubtree(flower);
    disposeSubtree(estonian);
    hatSerial++;
    disposeSubtree(braidGroup);
    disposeSubtree(hatGroup);
    disposeSubtree(headbandGroup);
    disposeSubtree(pendantGroup);
    disposeSubtree(braceletGroup);
    if(held)clearHeldPose();
    disposeSubtree(held);
    disposeSubtree(wovenEars);
    disposeSubtree(necklace);
    disposeSubtree(garmentGroup);
    disposeSubtree(smoothUnderbody);
    if (pleatedState) {
      pleatedState.contactMap?.dispose();
      pleatedState.rig.dispose();
      disposeSubtree(pleatedState.group);
    }
    disposeSubtree(legWarmerGroup);
    if (umbrellaState.active) {
      disposeSubtree(umbrellaState.anchor);
      umbrellaState.active = false;
      umbrellaState.anchor = null;
      umbrellaState.mesh = null;
      resetUmbrellaHoldBones({
        upperArmR: upperArmRBone,
        forearmR: forearmRBone,
        handR: handRBone,
        upperArmL: upperArmLBone,
        forearmL: forearmLBone,
      });
    }
    restoreShoulder(upperArmRBone);
    restoreShoulder(upperArmLBone);
    for(const solve of buns)solve(null);
    for (const h of hairMeshes) h.mesh.visible = h.visible;
  }

  function advanceFold(dt,turn=0,reset=false){
    const hatMoved=hatGroup?.userData.advance?.(dt,0,turn,{reset});
    const scarfMoved=headbandGroup?.userData.advanceCloth?.(dt,turn,reset);
    const outfitMoved=estonian?.userData.advance?.(dt,turn,reset);
    // Update the supporting garment before sampling its surface, including
    // the stationary detail viewer where only secondary motion runs.
    const fringeMoved=hero?.userData.advance?.(dt,turn,reset);
    const skirt= museumWear.get('bottom');
    const skirtMoved=skirt?.name===skirtId&&skirt.userData.advance(dt,turn,reset);
    const beltMoved=museumWear.get('kraika')?.userData.advance?.(dt,turn,reset);
    if(skirtMoved||outfitMoved)museumWear.get('plainApron')?.userData.wake();
    const apronMoved=museumWear.get('plainApron')?.userData.advance(dt,turn,reset);
    return Boolean(apronMoved||hatMoved||scarfMoved||outfitMoved||fringeMoved||skirtMoved||beltMoved);
  }
  function layerParts(){
    const parts={hat:simunaHead||hatGroup,headband:headbandGroup,pendant:pendantGroup,bracelet:braceletGroup,
      heroBand:hero,flower,legWarmers:legWarmerGroup,umbrella:umbrellaState.anchor,jewelry:necklace||model.getObjectByName('AvatarNecklace'),simunaBeads:simunaNeck,earrings:model.getObjectByName('AvatarAccessories'),
      top:garmentGroup,bottom:pleatedState?.group,...Object.fromEntries(museumWear)};
    for(const child of estonian?.children||[]){
      const slot=child.userData.wearSlot;
      if(slot)(parts[slot]??=[]).push(child);
    }
    if(estonian){
      parts.simunaApron=estonian.getObjectByName('SimunaApron');
      parts.estonianBelt=estonian.getObjectByName('KirivooWrap');
      parts.sockLength=estonian.children.filter(x=>x.name==='Stocking');
    }
    return parts;
  }
  return { layerParts, update, fitWorkshopNecklace, tick, advanceFold, syncPose: () => {if(held)poseHeldWork();else syncUmbrellaPose();syncShoulders()}, overridesNative, dispose };
}


// Additional procedural garments use the same patterns without installing a
// second head, posing the arms again, or overriding the base outfit.
export function extraPiece(model,slot,style,color,drape,settings){
  const skirt=style==='pleated'?buildPleatedSkirtOutfit({color,drape,preset:settings.pleatedPreset}):null;
  const group=skirt?.group||(style===skirtId?uaDress(style,settings):null)||(['seediq-shirt','atayal-coat','bark-skirt'].includes(style)?buildNmp(style):null)||estonianOutfit({...settings,[slot]:style,[slot+'Color']:color,estonianBelt:'off'},{shift:{underBlouse:settings.underBlouse,outerSkirt:settings.shiftSkirt?skirtDefaults:null}});
  if(!skirt){
    skinStaticArmMeshesToHost(group,model);
    group.userData.bindCloth?.(model);
  }
  return {group,advance(dt,turn,reset){
    if(skirt&&!drape)return skirt.rig.step(dt,T.MathUtils.clamp(turn/Math.max(dt,.0001),-8,8),.8);
    return group.userData.advance?.(dt,turn,reset);
  },dispose(){
    skirt?.contactMap?.dispose();skirt?.rig.dispose();disposeSubtree(group);
  }};
}

import {uaDress,skirtId,beltId,settings as settingsUA} from './ua-dress.js';
import {buildNmp} from './nmp-model.js';

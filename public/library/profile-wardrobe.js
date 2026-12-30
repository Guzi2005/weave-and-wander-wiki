import {separateAprons,placeWear,wearPlan,whole as wholeGarments} from './wear-order.js';
import {createLayerFit,layerMeshes} from './wear-fit.js';
import {extraPiece} from './profile-wardrobe-nodes.js';
import {wardrobe} from './wear-closet.js';
import {fittingRail} from './fitting-rail.js';
import {pouchId,pouchPresets,presetFields} from './tsubaki.js';
import {shapeControls,colorsFor} from './flower-shape.js';
import {heroChoices,heroFields,heroColors} from './hero-settings.js';
import {flowers,flowerControls} from './flower-model.js';
import {aduFields,aduOptions} from './adu-hat.js';
import {ornaments,cordDiameter} from './knot-patterns.js';
import {createBraidMotion} from './braid-motion.js';
import {fitKirivoo} from './kirivoo-fit.js';
import {drawings,escapeName,weaveOptions} from './woven-belt.js';
import {fields as uaFields,styles as uaStyles} from './ua-dress.js';
import {ukrainianCloth} from './ukrainian-cloth.js';
import {ties as pastladTies} from './pastlad.js';
import {fabrics,leathers,pastladSpecs,pastladDefaults} from './estonian-model.js';
import {simunaLook,simunaFabric} from './simuna.js';
const estonianChoices=[...fabrics,simunaFabric].map(f=>[f.id,f.label]);
import {fezLooks} from './fez-model.js';
import {winterHat,defaultHat} from './buryat-tassel-model.js';
import {mountWinterProfile,winterProfileHTML} from './winter-profile.js';
import {hatFitControls,mountHatFit} from './hat-fit.js';
import {rainLook,rainSets,yudenModes} from './buryat-presets.js';

const rainChoices = rainSets.map(set=>[set.id,set.label]);
import {eyewear,defaultsFor,eyeFields} from './eyewear.js';
import {eyewearIcon} from './eyewear-icons.js';
import {updateEyewear} from './eyewear-model.js';
import {readLook,dress} from './workshop-look.js';
import * as T from '../vendor/three/build/three.module.js';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { scalpChoices, expressionChoices, eyeChoices, eyeModes, eyeRanges, earChoices, blushChoices } from './doll-features.js';
import { createAvatarAppearance } from './avatar-appearance.js';
import { fitLegwear, makeSockPair } from './avatar-tailoring.js';
import { createWardrobeCloth } from './wardrobe-cloth.js';
import { skinStaticArmMeshesToHost } from './umbrella-hold.js';
import { waistTieGeometry } from './tied-strip.js';
import { idleMotion } from '../experience/character-idle.js';
import {
  modernAccessoryPalette,
  staffBadgeDefaults,
  buildGlasses, glassesDefaults,
  armbandDefaults,
  buildStaffBadge,
  updateBadgePhysics,
  buildArmband,
} from './modern-accessories-model.js';
import {furFields,furColors,furCrowns} from './fur-hat-settings.js';
import {clocheFields,clocheColors,clocheLooks} from './cloche-settings.js';
import {
  AIGALA_PENDANT_PRESETS,
  BRAID_STYLE_CHOICES,
  GARMENT_PRESETS,
  HAT_CHOICES,
  HEADBAND_CHOICES,
  PLEATED_SKIRT_PRESETS,
  createProfileNodeAccessories,
  birzaiFields,
  wardrobeHatFit,
} from './profile-wardrobe-nodes.js';

const SECTIONS = [
  ['skin', '肤色'],
  ['hair', '发型'],
  ['face', '五官'],
  ['hat', '帽子'],
  ['headband', '绑带'],
  ['earrings', '耳饰'],
  ['jewelry', '首饰'],
  ['top', '上装'],
  ['bottom', '下装'],
  ['ensemble', '套装'],
  ['socks', '袜腿'],
  ['shoes', '鞋子'],
  ['hand', '手持'],
];

const PALETTES = {
  skinColor: ['#e9bfa9', '#f6ddcd', '#d49a7a', '#ba805f', '#925d46', '#654334'],
  hairColor: ['#252026', '#4e3730', '#765042', '#bc9360', '#efbe46', '#d8c4a9', '#a6a4a5'],
  eyeColor: ['#292321', '#634434', '#926c48', '#607152', '#526d82', '#97859d'],
  jewelryColor: ['#bf9454', '#ccb46d', '#a5a8aa', '#b46d5d', '#657c70', '#815979'],
  textile: ['#f7f2e4', '#33303c', '#485d89', '#31756d', '#ac4948', '#c99c52'],
};
const WARM_HAT_IDS = new Set(['manchu-warm', 'mongol-warm', 'jobawi']);
const WARM_HAT_KNOTS = ['#b3322e', '#df1720', '#c99c52', '#f5ecdb', '#33303c'];

export const OUTFIT_CHOICES = {
  top: [
    ['default', '默认上衣'],
    ['mosuo', '摩梭上衣'],
    ['ukrainian', '乌克兰长衬衫'],
    ['seediq-shirt','赛德克族女子短上衣'],['atayal-coat','泰雅族女子长衣'],
    ['estonian', '刺绣短上衣 · Käised'],
    ['alussark','无袖内衫 · Alussärk'],
    ['basic', '基础衬衣'],
    ['lhasa', '藏式衬衣'],
    ['chaobu','朝布雨袍'],
    ['toga', '托加'],
    ['sarafan', '萨拉凡'],
    ['rubakha', '鲁巴哈'],
    ['qipao', '旗袍（节点）'],
    ['aoqun', '民国袄裙·短袄'],
  ],
  bottom: [
    ['default', '默认长裙'],
    ['mosuo', '摩梭百褶裙'],
    ['ukrainian', '乌克兰裙装'],
    ['ua-tucked-skirt','横折抽褶裙'],
    ['bark-skirt','树皮裙'],
    ['estonian', '织纹裙 · Pikitriibuline seelik'],
    ['kiutkuub','Kihelkonna · Kiutkuub'],
    ['basic', '长裤'],
    ['lhasa', '博拉裙'],
    ['pleated', '百褶裙（节点）'],
    ['chaobu','朝布滚边'],
    ['toga', '托加'],
    ['sarafan', '萨拉凡'],
    ['rubakha', '鲁巴哈'],
    ['qipao', '旗袍下摆'],
    ['aoqun', '民国袄裙·下裙'],
  ],
  shoes: [
    ['default', '默认平底鞋'],
    ['mosuo', '摩梭鞋履'],
    ['ukrainian', '搭带鞋'],
    ['pastlad', '系带皮鞋 · Pastlad'],
    ['basic', '基础鞋'],
  ],
};

const ENSEMBLES = [
  ['simuna','Simuna · 西穆纳女装',simunaLook],
  ['kiutkuub','Kihelkonna 裙搭配',{top:'estonian',bottom:'kiutkuub',shoes:'pastlad',sockLength:'knee',sockColor:'#f2eee8',waistKnot:'off',legWarmers:'none'}],
  ['estonian','爱沙尼亚民间舞',{top:'estonian',bottom:'estonian',shoes:'pastlad',sockLength:'knee',sockColor:'#f2eee8',waistKnot:'off',legWarmers:'none'}],
  ['buryat','布里亚特雨具',rainLook],
  ['default', '默认装扮', { top: 'default', bottom: 'default', shoes: 'default' }],
  ['mosuo', '摩梭套装', { top: 'mosuo', bottom: 'mosuo', shoes: 'mosuo', braidStyle:'double-mosuo' }],
  ['ukrainian', '乌克兰套装', { top: 'ukrainian', bottom: 'ukrainian', shoes: 'ukrainian' }],
  ['basic', '基础套装', { top: 'basic', bottom: 'basic', shoes: 'basic' }],
  ['lhasa', '拉萨博拉', { top: 'lhasa', bottom: 'lhasa', shoes: 'basic' }],
  ['toga', '托加', { top: 'toga', bottom: 'toga', shoes: 'default' }],
  ['rubakha', '鲁巴哈', { top:'rubakha', bottom:'rubakha', hat:'none', shoes:'default' }],
  ['sarafan', '萨拉凡', { top: 'sarafan', bottom: 'sarafan', hat:'povoynik', shoes: 'default' }],
  ['qipao', '民国旗袍', { top: 'qipao', bottom: 'qipao', shoes: 'default' }],
  ['aoqun', '民国袄裙', { top: 'aoqun', bottom: 'aoqun', shoes: 'default' }],
];

const NECKLACE_PRESETS = {
  pearl: { label: '珍珠', color: '#f4e8d0', necklaceLength: 0.76, necklaceLayers: 1, beadDiameter: 0.032, beadShape: 'round' },
  agate: { label: '红玛瑙', color: '#9f4631', necklaceLength: 0.84, necklaceLayers: 2, beadDiameter: 0.035, beadShape: 'oval' },
  gold: { label: '黄金细链', color: '#bf9454', necklaceLength: 0.8, necklaceLayers: 1, beadDiameter: 0.026, beadShape: 'faceted' },
  'nmp-seeds':{label:'种子项饰',color:'#462718',necklaceLength:1.08,necklaceLayers:1,beadDiameter:.015,beadShape:'oval'},
  ainu: { label: '阿伊努玻璃珠', color: '#6cb4db', necklaceLength: 1.02, necklaceLayers: 1, beadDiameter: 0.032, beadShape: 'round' },
  sylianka: { label: '西良卡', color: '#fff6df', necklaceLength: 0.86, necklaceLayers: 1, beadDiameter: 0.032, beadShape: 'round', necklaceWidth: 'wide', necklaceArc: 0.55, necklaceFringe: 'on' },
};

const HAIR_MESHES = /^(HairCap|HairPart|LowBun\d*|_MeshInstance3D_8|BackSkullVolume|BangsLeftSwoop|BangsRightSwoop|SidePartLine|SidePonyTie|VoluminousSidePonytail)$/;
const NATIVE_SOCKS = /^WhiteSock/;
const NATIVE_TOP_MESHES = /^(TailoredShell|StandingCollar|CuffBinding\d*|CuffThickness\d*|SleeveLining\d*|Petal\d+|FlowerCenter|Button\d+)$/;
const NATIVE_BOTTOM_MESHES = /^(LongSkirt|HemRibbon|FineHemRibbon|WaistRibbon)$/;
const SLOTS = ['top', 'bottom', 'shoes'];
const BASIC_FILES = { top: 'shirt', bottom: 'trousers', shoes: 'basic_shoes' };
const isHex = s => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);

function fileFor(slot, choice) {
  if (!choice || choice === 'default') return null;
  if (choice === 'mosuo') return 'mosuo_ensemble';
  if (choice === 'lhasa') return 'lhasa_bola';
  if (choice === 'ukrainian') return 'ukrainian_ensemble';
  return choice === 'basic' ? BASIC_FILES[slot] : null;
}

function underShoe(mesh) {
  return /^(FlatSole|ShoeUpper|InstepStrap)/.test(mesh.name);
}

function nativeSlot(node) {
  if (NATIVE_TOP_MESHES.test(node.name)) return 'top';
  if (NATIVE_BOTTOM_MESHES.test(node.name)) return 'bottom';
  for (let p = node; p; p = p.parent) {
    if (p.name === 'garment') return 'top';
    if (p.name === 'skirt') return 'bottom';
    if (/^shoe[LR]$/.test(p.name)) return 'shoes';
  }
  return null;
}

function donorSlot(node, file) {
  if (file === 'lhasa_bola') return node.name.startsWith('LhasaShirt') ? 'top' : 'bottom';
  if (Object.values(BASIC_FILES).includes(file)) return SLOTS.find(s => BASIC_FILES[s] === file) || null;
  for (let p = node; p; p = p.parent) {
    const name = p.name;
    if (/^shoe[LR]$/.test(name)) return 'shoes';
    if (file === 'mosuo_ensemble') {
      if (/^Mosuo(?:MagentaEdgedInsole|InsoleBinding)/.test(name)) return 'shoes';
      if (/^Mosuo(?:PleatedSkirt|RaisedRedHemStripe|BroadWaistSash|SashWovenLine)/.test(name)) return 'bottom';
      if (/^Mosuo(?:Blouse|Cuff|StandingCollar|Collar|OverlappingLapel)/.test(name)) return 'top';
    } else if (file === 'ukrainian_ensemble') {
      if (/^Ukr(?:Overskirt|Apron|Sash|Tassel)/.test(name)) return 'bottom';
      // The standalone preview has a second torso and arms. Only transfer
      // the garment to the profile skeleton, which already has both.
      if (/^Ukr(?:Shirt|Cuffs|NeckBow|Beads)/.test(name)) return 'top';
    }
  }
  return null;
}

function tintableMaterial(source) {
  const mat = new T.MeshBasicMaterial({
    color: source.color,
    map: source.map,
    alphaMap: source.alphaMap,
    opacity: source.opacity,
    transparent: source.transparent,
    alphaTest: source.alphaTest,
    side: source.side,
    vertexColors: source.vertexColors,
    depthWrite: source.depthWrite,
  });
  const weight = { value: 0 };
  const tint = { value: new T.Color() };
  mat.onBeforeCompile = function (shader) {
    shader.uniforms.outfitTint = tint;
    shader.uniforms.outfitTintWeight = weight;
    shader.fragmentShader = 'uniform vec3 outfitTint;\nuniform float outfitTintWeight;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float value = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b);
      diffuseColor.rgb = mix(diffuseColor.rgb, outfitTint * (.2 + .8 * sqrt(value)), outfitTintWeight);`
    );
  };
  mat.customProgramCacheKey = () => 'profile-wardrobe-cloth';
  // This shader only recolors the base texture, including in unlit previews.
  mat.userData.unlitDye = true;
  return {
    mat,
    apply(color) {
      weight.value = isHex(color) ? 1 : 0;
      mat.userData.wearColor=weight.value?color:'';
      if (weight.value) tint.value.set(color);
    },
  };
}

function collectHostBones(model) {
  const map = new Map();
  model.traverse(node => {
    if (node.isBone && !map.has(node.name)) map.set(node.name, node);
  });
  return map;
}

function rebindToHost(mesh, hostBones) {
  if (!mesh.isSkinnedMesh || !mesh.skeleton) return;
  const matched = mesh.skeleton.bones.map(b => hostBones.get(b.name));
  if (matched.every(Boolean)) {
    const inv = mesh.skeleton.boneInverses.map(m => m.clone());
    mesh.bind(new T.Skeleton(matched, inv), mesh.bindMatrix.clone());
  }
}

export function createProfileModelRig(model, { externalSkirt = false, clearNeckline = false, invalidate = () => {}, onError = () => {} } = {}) {
  const appearance = createAvatarAppearance(model, () => {});
  const hostBones = collectHostBones(model);
  const wardrobeGroup = new T.Group();
  wardrobeGroup.name = 'ProfileWardrobe';
  // Donors loaded before and after the viewer starts must use the same rig.
  wardrobeGroup.userData.ownsClothMotion=true;
  model.add(wardrobeGroup);

  const hairPigments = [];
  const native = { top: [], bottom: [], shoes: [] };
  const nativeSocks = [];
  const legShell = [];
  const loaded = new Map();
  const loading = new Map();
  const skeleton=model.getObjectByName('Calf')?.skeleton;
  const socks = makeSockPair(() => {},skeleton);
  const cloth = createWardrobeCloth(model,hostBones);
  wardrobeGroup.add(socks.group);
  socks.update('none');

  let belt = null;
  let beltKey = '',beltMotion;
  let badgeGroup = null;
  let badgeKey = '';
  let glassesGroup = null, glassesKey = '';
  let armbandParts = [];
  let armbandKey = '';
  let isAdminUser = false;
  let adminUser = null;
  let desired = {};
  let disposed = false;
  let idleSeconds = 1.6;
  let freezeLook = false;
  const nodeAccessories = createProfileNodeAccessories(model, {
    drape: Boolean(cloth),
    hostBones,
    wardrobeGroup,
    invalidate,
    onError,
  });

  function disposeNode(node) {
    if (!node) return;
    node.removeFromParent();
    const geos = new Set();
    const mats = new Set();
    node.traverse(child => {
      if (!child.isMesh) return;
      if (child.geometry) geos.add(child.geometry);
      for (const m of [].concat(child.material || [])) {
        if (!m) continue;
        if (m.map) m.map.dispose();
        mats.add(m);
      }
    });
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
  }

  const headBone = model.getObjectByName('Head');
  // Neck is also the name of the skinned torso mesh. Only rotate a real joint.
  const neckBone = hostBones.get('Neck');
  const openEyes = [];
  const closedEyes = [];
  model.traverse(node => {
    if (!node.isMesh) return;
    if (/^(BeanEye2?|_MeshInstance3D_5)$/.test(node.name)) openEyes.push(node);
    if (/^(ClosedEye2?|_MeshInstance3D_6)$/.test(node.name)) closedEyes.push(node);
  });

  function wrapMesh(mesh) {
    const dyed = [].concat(mesh.material).map(tintableMaterial);
    mesh.material = Array.isArray(mesh.material) ? dyed.map(d => d.mat) : dyed[0].mat;
    return { mesh, visible: mesh.visible, dyed };
  }

  model.traverse(mesh => {
    if (!mesh.isMesh) return;
    if (HAIR_MESHES.test(mesh.name)) {
      for (const mat of [].concat(mesh.material)) hairPigments.push({ mat, original: mat.color.clone() });
    }
    if (NATIVE_SOCKS.test(mesh.name)) {
      nativeSocks.push({ mesh, visible: mesh.visible });
    }
    if (/^(Calf|PreviewThigh|LegMannequin)\d*$/.test(mesh.name)) {
      legShell.push({ mesh, visible: mesh.visible });
    }
    const slot = nativeSlot(mesh);
    if (slot) {
      mesh.userData.ownsClothMotion=true;
      native[slot].push(wrapMesh(mesh));
    }
  });

  const extra=new Map(),layerFit=createLayerFit(model);
  const concealed=new Map();
  function reveal(){
    for(const [mesh,visible] of concealed)mesh.visible=visible;
    concealed.clear();
  }
  let plan=wearPlan({}),parts={};
  function paint() {
    if (disposed) return;
    reveal();layerFit.reset();
    appearance.update(desired);

    for (const { mat, original } of hairPigments) {
      if (isHex(desired.hairColor)) mat.color.set(desired.hairColor);
      else mat.color.copy(original);
    }

    const knot = desired.waistKnot || 'off';
    const bKey = `${knot}:${desired.bottom || 'default'}`;
    if (bKey !== beltKey) {
      beltMotion=null;
      if (belt) { belt.removeFromParent(); belt.geometry.dispose(); belt.material.dispose(); belt = null; }
      if (knot === 'bow' || knot === 'single-loop') {
        const mat = new T.MeshBasicMaterial({ side: T.DoubleSide });
        belt = new T.Mesh(waistTieGeometry(knot, desired.bottom || 'mosuo'), mat);
        mat.vertexColors=true;
        beltMotion=createBraidMotion(belt.geometry);
        wardrobeGroup.add(belt);
      }
      beltKey = bKey;
    }
    if (belt) belt.material.color.set(desired.waistColor || '#9c453d');

    const nextBadgeKey = isAdminUser && desired.staffBadge === 'on'
      ? JSON.stringify([
          desired.lanyardColor || '',
          desired.holderColor || '',
          desired.cardAccent || '',
          desired.claspColor || '',
          desired.badgeOrientation || 'vertical',
          desired.lanyardLength ?? staffBadgeDefaults.lanyardLength,
          desired.strapWidth ?? staffBadgeDefaults.strapWidth,
          desired.badgeScale ?? staffBadgeDefaults.badgeScale,
          desired.badgeTilt ?? staffBadgeDefaults.badgeTilt,
          desired.chestOffset ?? staffBadgeDefaults.chestOffset,
          adminUser?.username || '',
          adminUser?.avatar || '',
        ])
      : '';
    if (nextBadgeKey !== badgeKey) {
      disposeNode(badgeGroup);
      badgeGroup = null;
      if (nextBadgeKey) {
        badgeGroup = buildStaffBadge({
          lanyardColor: desired.lanyardColor || staffBadgeDefaults.lanyardColor,
          holderColor: desired.holderColor || staffBadgeDefaults.holderColor,
          cardAccent: desired.cardAccent || staffBadgeDefaults.cardAccent,
          claspColor: desired.claspColor || staffBadgeDefaults.claspColor,
          orientation: desired.badgeOrientation || 'vertical',
          lanyardLength: desired.lanyardLength ?? staffBadgeDefaults.lanyardLength,
          strapWidth: desired.strapWidth ?? staffBadgeDefaults.strapWidth,
          badgeScale: desired.badgeScale ?? staffBadgeDefaults.badgeScale,
          badgeTilt: desired.badgeTilt ?? staffBadgeDefaults.badgeTilt,
          chestOffset: desired.chestOffset ?? staffBadgeDefaults.chestOffset,
          badgeTitle: adminUser?.username || '管理员',
          badgeRole: '站务管理员',
          avatarUrl: adminUser?.avatar || '',
          onTextureUpdate: () => invalidate?.(),
          attachMode: 'bone',
        });
        (hostBones.get('Spine') || wardrobeGroup).add(badgeGroup);
      }
      badgeKey = nextBadgeKey;
    }

    const glassesParams = Object.fromEntries(Object.entries(defaultsFor(desired.frameShape||'round')).map(([key, v]) => [key, desired[key] ?? v]));
    const nextGlassesKey = desired.glasses === 'on' && headBone ? JSON.stringify(glassesParams) : '';
    if (nextGlassesKey !== glassesKey) {
      disposeNode(glassesGroup);
      glassesGroup = nextGlassesKey ? buildGlasses({ ...glassesParams, attachMode: 'bone' }) : null;
      if (glassesGroup) headBone.add(glassesGroup);
      glassesKey = nextGlassesKey;
    }

    const activeArmband = isAdminUser && ['left', 'right', 'both'].includes(desired.armband);
    const nextArmbandKey = activeArmband
      ? JSON.stringify([
          desired.armband,
          desired.armbandPin ?? armbandDefaults.pin,
          desired.armbandColor || '',
          desired.armbandTrimColor || '',
          desired.armbandStyle || armbandDefaults.style,
          desired.armbandWidth ?? armbandDefaults.width,
          desired.armbandHeight ?? armbandDefaults.height,
          desired.armbandEase ?? armbandDefaults.ease,
        ])
      : '';
    if (nextArmbandKey !== armbandKey) {
      for (const part of armbandParts) disposeNode(part);
      armbandParts = [];
      if (nextArmbandKey) {
        const built = buildArmband({
          side: desired.armband,
          pin: desired.armbandPin ?? armbandDefaults.pin,
          armbandColor: desired.armbandColor || armbandDefaults.armbandColor,
          trimColor: desired.armbandTrimColor || armbandDefaults.trimColor,
          style: desired.armbandStyle || armbandDefaults.style,
          width: desired.armbandWidth ?? armbandDefaults.width,
          height: desired.armbandHeight ?? armbandDefaults.height,
          ease: desired.armbandEase ?? armbandDefaults.ease,
          attachMode: 'bone',
        });
        for (const child of [...built.children]) {
          const boneName = child.userData.sideSign > 0 ? 'UpperArmR' : 'UpperArmL';
          (hostBones.get(boneName) || wardrobeGroup).add(child);
          armbandParts.push(child);
        }
      }
      armbandKey = nextArmbandKey;
    }

    nodeAccessories.update(desired);
    const over = nodeAccessories.overridesNative();
    parts={...nodeAccessories.layerParts(),glasses:glassesGroup,staffBadge:badgeGroup,armband:armbandParts,waistKnot:belt};
    const {shirtWidth,hemEase,sleeveEase,estonianSleeve,estonianFabric,pleatedPreset}=desired;
    const settings={underBlouse:desired.top==='estonian',shiftSkirt:desired.bottom==='estonian',shirtWidth,hemEase,sleeveEase,estonianSleeve,estonianFabric,pleatedPreset};
    const params=JSON.stringify(settings);
    for(const [id,piece] of extra){
      if(!plan.order.includes(id)||piece.color!==plan.colors[id]||piece.params!==params){piece.dispose();extra.delete(id);}
    }
    for(const id of plan.order){
      if(!id.includes(':'))continue;
      const [slot,value]=id.split(':');
      if(value==='default'||fileFor(slot,value))continue;
      if(!extra.has(id)){
        const color=plan.colors[id];
        const piece=extraPiece(model,slot,value,color,!!cloth,settings);
        wardrobeGroup.add(piece.group);
        extra.set(id,{...piece,color,params});
      }
      parts[id]=extra.get(id).group;
    }
    for (const slot of SLOTS) {
      const file = fileFor(slot, desired[slot]);
      const active = file && loaded.has(file) ? file : null;
      const forcedOff = (slot==='shoes' && desired.shoes==='pastlad') || (slot === 'top' && over.hideTop) || (slot === 'bottom' && over.hideBottom);
      const ids=plan.order.filter(id=>id.startsWith(slot+':'));
      const base=ids.find(id=>id===slot+':default')||(!active&&!forcedOff&&!(externalSkirt&&slot==='bottom')?slot:null);
      if(base)parts[base]=native[slot].map(p=>p.mesh);
      for (const part of native[slot]) {
        part.mesh.visible = !!base && part.visible && !(desired.flower && /^(Petal\d+|FlowerCenter)$/.test(part.mesh.name));
        for (const dye of part.dyed) dye.apply(base===slot?desired[slot+'Color']:plan.colors[base]);
      }
      for (const [name, asset] of loaded) {
        const owner=ids.find(id=>fileFor(slot,id.split(':')[1])===name)||(name===active&&!forcedOff?slot:null);
        if(owner)parts[owner]=asset.groups[slot].map(p=>p.mesh);
        for (const part of asset.groups[slot]) {
          const sock = name==='ukrainian_ensemble' && /^(WhiteSockInstep|UkrStockings)/.test(part.mesh.name);
          const neckTrim = clearNeckline && name==='ukrainian_ensemble' && /^Ukr(?:NeckBow|Beads)/.test(part.mesh.name);
          part.mesh.visible = !!owner && !(desired.plainApron==='plain-apron'&&part.mesh.name==='UkrApron') && !neckTrim && part.visible && !(sock && desired.sockLength && desired.sockLength!=='default');
          if (part.mesh.visible) for (const dye of part.dyed) dye.apply(/^Preview(?:Arm[LR]|TorsoCore)$/.test(part.mesh.name) ? desired.skinColor : sock ? desired.sockColor : owner===slot?desired[slot + 'Color']:plan.colors[owner]);
        }
      }
    }

    const trousers = (desired.bottom === 'basic'||plan.order.includes('bottom:basic')) && loaded.has('trousers');
    for (const p of legShell) {
      const underLongSkirt = !externalSkirt && (!desired.bottom || desired.bottom==='default') && !over.hideBottom && p.mesh.name.startsWith('PreviewThigh');
      p.mesh.visible = p.visible && !trousers && !underLongSkirt;
    }
    if(!parts.sockLength?.length)parts.sockLength=[socks.group,...nativeSocks.map(p=>p.mesh),...(parts.shoes||[]).filter(m=>m.name==='UkrStockings')];
    const customSock = desired.sockLength && desired.sockLength !== 'default';
    for (const s of nativeSocks) s.mesh.visible = desired.shoes!=='pastlad' && !customSock && !trousers && s.visible;
    socks.update(desired.shoes==='pastlad'?'none':customSock ? desired.sockLength : 'none', desired.sockColor, trousers && desired.shoes!=='pastlad', desired.skinColor);
    cloth?.fit(wardrobeGroup);
    cloth?.advance(0,0,true);
    if(typeof externalSkirt==='function')parts.bottom=externalSkirt();
    const hidden=new Set(plan.hidden);
    for(const id of hidden)for(const mesh of [].concat(parts[id]||[])){
      if(!concealed.has(mesh))concealed.set(mesh,mesh.visible);
      mesh.visible=false;
    }
    const visible=plan.order.filter(id=>!hidden.has(id));
    layerFit.fit(parts,visible,desired,!!externalSkirt);
    layerFit.resolve();
    fitKirivoo(model,parts,visible);
    if(parts.plainApron&&!hidden.has('plainApron')){
      const under=visible.slice(0,visible.indexOf('plainApron')).filter(id=>/^(top|bottom)(:|$)/.test(id));
      const outside=visible.slice(visible.indexOf('plainApron')+1);
      const skirt=visible.findLast(id=>id==='bottom'||id.startsWith('bottom:'));
      const apron=parts.plainApron;
      const low=skirt==='bottom:pleated'||skirt==='bottom'&&(desired.bottom==='pleated'||externalSkirt);
      // The profile and the pattern mannequin have distinct waist anchors.
      // Scan in the apron frame so the support and pin line move together.
      apron.position.y=low?-.21:0;
      const cover=outside.find(id=>id.split(':')[0]==='bottom');
      apron.userData.support(under.map(id=>parts[id]),apron,parts[cover]);
    }
    // Fit the necklace against the visible, layered shirts after asynchronous swaps.
    const woven=desired.workshop?.necklace?.payload?.schema==='ww-bead-weave';
    const tops=woven?Object.keys(parts).filter(k=>k==='top'||k.startsWith('top:')):[];
    nodeAccessories.fitWorkshopNecklace(loaded.has(fileFor('top',desired.top)),
      new Set(tops.flatMap(k=>[...layerMeshes(parts[k])])));

    if(desired.heroBand==='yi-hero-band'){
      const above=visible.slice(visible.indexOf('heroBand')+1).filter(id=>/^(top|bottom)(:|$)/.test(id));
      const outer=new Set(above.flatMap(id=>[...layerMeshes(parts[id])]));
      wardrobeGroup.getObjectByName('YiHeroBand')?.userData.fit(model,outer);
    }
    invalidate();
  }

  async function loadDonor(file) {
    try {
      const gltf = await new GLTFLoader().loadAsync(`/assets/models/${file}.glb`);
      if (disposed) return;
      const groups = { top: [], bottom: [], shoes: [] };
      const excluded = [];
      if(file==='shirt'||file==='lhasa_bola')skinStaticArmMeshesToHost(gltf.scene,model,file==='shirt');
      gltf.scene.traverse(mesh => {
        if (!mesh.isMesh) return;
        let slot = donorSlot(mesh, file);
        if (file === 'ukrainian_ensemble') {
          if (mesh.name==='UkrStockings') slot='shoes';
          if (slot === 'shoes' && (underShoe(mesh)||mesh.name.startsWith('WhiteSockInstep'))) mesh.geometry.translate(0, 0, -0.025);
        }
        if (file === 'mosuo_ensemble' && slot === 'shoes' && underShoe(mesh)) {
          mesh.geometry.translate(0, 0, -0.025);
        }
        if (slot) {
          rebindToHost(mesh, hostBones);
          groups[slot].push(wrapMesh(mesh));
        } else {
          excluded.push(mesh);
        }
      });
      for (const mesh of excluded) mesh.removeFromParent();
      for(const part of groups.bottom){
        const mesh=part.mesh;
        if(file==='trousers'){
          const bound=fitLegwear(mesh,skeleton);
          if(bound!==mesh){
            mesh.parent.add(bound);
            mesh.removeFromParent();
            part.mesh=bound;
          }
        }else if(cloth)part.mesh=cloth.bind(mesh);
      }
      wardrobeGroup.add(gltf.scene);
      loaded.set(file, { scene: gltf.scene, groups, cloth: ukrainianCloth(gltf.scene) });
      paint();
      appearance.refitJewelry?.();
    } catch (err) {
      if (!disposed) onError(err);
    } finally {
      loading.delete(file);
    }
  }

  function apply(next = {}, opts = {}) {
    if (disposed) return;
    if ('isAdmin' in opts) isAdminUser = Boolean(opts.isAdmin);
    if ('user' in opts) adminUser = opts.user || null;
    desired = dress(separateAprons(next), readLook(adminUser?.workshopLook));
    plan=wearPlan(desired);
    for (const id of [...SLOTS,...plan.order.filter(x=>x.includes(':'))]) {
      const [slot,value]=id.split(':');
      const file = fileFor(slot, value||desired[slot]);
      if (file && !loaded.has(file) && !loading.has(file)) {
        loading.set(file, loadDonor(file));
      }
    }
    paint();
  }

  function tickIdle(dt, paused = false, turn = 0, reset = false) {
    if (disposed) return false;
    layerFit.release();
    const draped=cloth?.advance(dt,turn,reset);
    let extraMoved=false;
    for(const piece of extra.values())if(piece.advance(dt,turn,reset))extraMoved=true;
    const beltMoved=beltMotion?.advance(dt,turn,{reset});
    const clothMoved = loaded.get('ukrainian_ensemble')?.cloth?.advance(dt, turn, reset,desired.bottom==='ua-tucked-skirt'?1.09*(desired.uaLength||1):0)||beltMoved||extraMoved||draped;
    layerFit.resolve();
    if(clothMoved)parts.plainApron?.userData.wake();
    if (paused || freezeLook) {
      nodeAccessories.syncPose?.();
      const moved=updateEyewear(glassesGroup,dt,turn,reset);
      return nodeAccessories.advanceFold(dt, turn, reset) || moved || !!clothMoved;
    }
    idleSeconds += Math.min(Math.max(dt || 0, 0), 0.08);
    const { look, nod, blink } = idleMotion(idleSeconds);
    // 温和叠加东张西望（头颈联动）与自然眨眼，保持待机呼吸循环
    if (headBone) {
      headBone.rotation.y += look * 1.15;
      headBone.rotation.x += nod * 1.1;
      headBone.rotation.z += look * 0.14;
    }
    if (neckBone && neckBone !== headBone) {
      neckBone.rotation.y += look * 0.28;
    }
    if (desired.eyeShape !== 'closed') {
      const blinking = blink > 0.55;
      for (const eye of openEyes) eye.visible = !blinking;
      for (const eye of closedEyes) eye.visible = blinking;
    }
    if (glassesGroup) updateEyewear(glassesGroup,dt,turn,reset);
    if (badgeGroup) updateBadgePhysics(badgeGroup, dt, turn);
    appearance.advance(dt,0,reset?0:turn);
    nodeAccessories.tick(dt, turn, reset);
    return true;
  }

  function setFreezeLook(flag) {
    freezeLook = Boolean(flag);
    if (freezeLook && desired.eyeShape !== 'closed') {
      for (const eye of openEyes) eye.visible = true;
      for (const eye of closedEyes) eye.visible = false;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    reveal();layerFit.reset();
    for(const piece of extra.values())piece.dispose();
    extra.clear();
    appearance.dispose();
    nodeAccessories.dispose();
    cloth?.dispose();
    socks.dispose();
    if (belt) { belt.removeFromParent(); belt.geometry.dispose(); belt.material.dispose(); }
    disposeNode(badgeGroup);
    badgeGroup = null;
    disposeNode(glassesGroup);
    for (const part of armbandParts) disposeNode(part);
    armbandParts = [];
    wardrobeGroup.removeFromParent();
    loaded.clear();
    loading.clear();
  }

  return { layerParts:()=>Object.defineProperty(parts, "pendingWear", {configurable:true,value:[...loading.values()]}), apply, tickIdle, setFreezeLook, dispose };
}

export function mountProfileWardrobe({ skirtPanel, skirtControls, button, dialog, stage, homeHost, getState, getViewer, getLayerParts, isAdmin = () => false, onChange, onCaptureAvatar }) {
  let activeTab = 'top';
  let state = separateAprons(getState?.());
  const stageSlot = dialog?.querySelector('#wardrobe-stage-slot');
  const panelHost = skirtPanel || dialog.querySelector('#wardrobe-panel-host');
  let fitEvents,updateProfile,selected='',adding=false;
  const rail=fittingRail({
    host:stageSlot||stage,fields:panelHost,choices:OUTFIT_CHOICES,parts:getLayerParts,
    ...(skirtPanel?{primary:'bottom',openPanel:skirtControls.person,external:skirtControls.presets,
      entries:wardrobe.filter(([,slot,key])=>slot!=='bottom'||key!=='pleated')}:{}),
    select(id,tab){
      selected=id;adding=false;
      if(skirtPanel&&id==='bottom')return;
      if(skirtPanel)skirtControls.person();
      activeTab=tab;render();
      const key=id==='simunaBeads'?'simunaRed':id;
      panelHost.querySelector('[data-pw="'+key+'"]')?.closest('fieldset')?.scrollIntoView({block:'nearest'});
    },
    change(id){if(id)selected=id;render();onChange({...state})}
  });
  function layerMenu(slot){
    const plan=wearPlan(state);
    const extra=selected.startsWith(slot+':');
    const value=extra?selected.split(':')[1]:state[slot]||'default';
    const options=OUTFIT_CHOICES[slot].filter(([v])=>!wholeGarments.includes(v)&&v!==(state[slot]||'default')&&!plan.order.includes(slot+':'+v));
    const add='<button type="button" class="pw-action-link" data-layer-add aria-pressed="'+adding+'">'+(adding?'取消叠穿':'＋ 叠穿')+'</button>';
    const layers=skirtPanel?'<div class="pw-choices">'+plan.order.filter(id=>id===slot||id.startsWith(slot+':')).map(id=>{
      const style=id===slot?state[slot]||'default':id.split(':')[1];
      const label=OUTFIT_CHOICES[slot].find(([key])=>key===style)?.[1];
      return `<button type="button" data-worn="${id}" aria-pressed="${id===(selected||slot)}">${label}</button>`;
    }).join('')+'</div>':'';
    const controls=add+(extra||plan.order.some(id=>id.startsWith(slot+':'))?layers:'');
    if(adding)return add+choicesHTML('addPiece','选择要叠穿的款式',options,'');
    if(extra)return controls+'<button type="button" class="pw-action-link" data-layer-remove>移除此层</button>'+
      choicesHTML('swapPiece','款式',OUTFIT_CHOICES[slot].filter(([v])=>v===value||options.some(([k])=>k===v)),'',value)+
      swatchesHTML('layerColor','配色',PALETTES.textile,plan.colors[selected])+
      (slot==='bottom'&&value==='pleated'?choicesHTML('pleatedPreset','百褶裙预设',PLEATED_SKIRT_PRESETS,'blue'):'')+
      (slot==='bottom'&&value==='estonian'?choicesHTML('estonianFabric','织纹配方',estonianChoices,'marine'):'')+
      (slot==='top'&&value==='estonian'?rangeHTML('shirtWidth','身筒放量',.86,1.24,.02,1)+rangeHTML('hemEase','下摆宽度',.88,1.24,.02,1)+rangeHTML('sleeveEase','袖肥',.78,1.25,.01,1)+choicesHTML('estonianSleeve','袖口',[['gathered','收口长袖'],['open','敞口半袖']],'gathered'):'');
    return controls+(plan.order.some(x=>x.startsWith(slot+':'))&&!wholeGarments.includes(value)?'<button type="button" class="pw-action-link" data-base-remove>移除此层</button>':'');
  }

  function swatchesHTML(key, label, colors, fallback, disabled = false) {
    const current = (state[key] || fallback || '').toLowerCase();
    return `<fieldset class="pw-group" ${disabled ? 'disabled' : ''}>
      <legend>${label}</legend>
      <div class="pw-swatches">
        <button type="button" class="pw-swatch is-reset" data-pw="${key}" data-val="" aria-pressed="${key==='layerColor'?!fallback:!state[key]}" title="恢复原色">原</button>
        ${colors.map(hex => `<button type="button" class="pw-swatch" data-pw="${key}" data-val="${hex}" data-pw-swatch="${hex}" aria-label="${label} ${hex}" aria-pressed="${current === hex.toLowerCase()}"></button>`).join('')}
        <label class="pw-color-pick" title="自选${label}"><span>＋</span><input type="color" data-pw-color="${key}" value="${isHex(current) ? current : (colors[0] || '#314A62')}"></label>
      </div>
    </fieldset>`;
  }

  function choicesHTML(key, label, options, fallback, current = state[key] ?? fallback) {
    return `<fieldset class="pw-group">
      <legend>${label}</legend>
      <div class="pw-choices">
        ${options.map(([val, text]) => `<button type="button" data-pw="${key}" data-val="${val}" aria-pressed="${current === val}">${text}</button>`).join('')}
      </div>
    </fieldset>`;
  }

  function rangeHTML(key, label, min, max, step, fallback, unit = '') {
    const val = Number.isFinite(state[key]) ? state[key] : fallback;
    return `<label class="pw-range"><span>${label}</span><output>${val}${unit}</output><input type="range" data-pw-range="${key}" min="${min}" max="${max}" step="${step}" value="${val}" data-unit="${unit}"></label>`;
  }

  function winterHatFields() {
    const white = state.tasselStyle === 'white';
    const preset = white ? winterHat : defaultHat;
    return choicesHTML('tasselStyle','帽款',[['dark','深色毛边'],['white','白色卷毛']],'dark')
      + hatFitControls()
      + '<div class="pw-choices">'
      + choicesHTML('tasselFlaps','护耳',[['up','翻起'],['down','放下系结']],'up')
      + choicesHTML('tasselEarCut','护耳裁形',[['arc','连弧式'],['lobe','耳罩式']],'arc')
      + '</div>'
      + '<div data-pw-ties '+(state.tasselFlaps==='down'?'':'hidden')+'>'
      + rangeHTML('tasselTieLength','颏下系绳长度',.6,1.6,.01,defaultHat.tieLength,'×')
      + swatchesHTML('tasselTieColor','系绳配色',PALETTES.textile,preset.tieColor)+'</div>'
      + (state.tasselEarCut==='lobe'?rangeHTML('tasselEarOffset','耳罩前后位置',-18,18,1,0,'°')
        +rangeHTML('tasselEarDepth','耳罩垂深',.5,1.4,.01,1,'×'):'')
      + rangeHTML('tasselFurTurn','毛边翻出距离',0,2,.01,1,'×')
      + rangeHTML('tasselBrim','毛皮宽度',.75,1.3,.01,1,'×')
      + '<details data-pw-shape="tassel"><summary>帽胎与截面</summary>'
      + winterProfileHTML()
      + rangeHTML('tasselHeight','帽顶高度',.85,1.25,.01,1,'×')
      + rangeHTML('tasselWidth','帽围',.98,1.12,.01,1,'×')
      + (white ? rangeHTML('tasselTopSlope','截面坡度',8,32,1,defaultHat.topSlope,'°')
        + rangeHTML('tasselTopWidth','截顶宽度',.7,1.5,.01,defaultHat.topWidth,'×') : '')
      + '</details>'
      + rangeHTML('tasselLength','红缨长度',.65,2.4,.01,preset.cordLength,'×')
      + rangeHTML('tasselDensity','红缨密度',.5,1.5,.01,preset.density,'×')
      + rangeHTML('tasselStiffness','红缨回弹',.5,1.8,.01,1,'×')
      + swatchesHTML('hatColor','帽身配色',PALETTES.textile,preset.color)
      + swatchesHTML('tasselColor','红缨配色',PALETTES.textile,preset.cord)
      + '<button type="button" class="pw-action-link" data-pw-reset-winter>恢复本款冬帽</button>';
  }

  function simunaHatFields() {
    return hatFitControls()
      + '<details data-pw-shape="simuna"><summary>帽身与飘带尺寸</summary>'
      + rangeHTML('simunaCrownHeight','帽顶高度',.85,1.2,.01,1,'×')
      + rangeHTML('simunaCrownSlope','帽顶倾角',8,30,1,21,'°')
      + rangeHTML('simunaRimWidth','银边宽度',.6,1.5,.01,1,'×')
      + rangeHTML('ribbonLength','飘带长度',.6,1.3,.05,1,'×')
      + rangeHTML('simunaRibbonWidth','飘带宽度',.7,1.3,.01,1,'×')+'</details>'
      + swatchesHTML('ribbonColor','飘带配色',PALETTES.textile,'#db8298');
  }

  function tabBody() {
    if (activeTab === 'skin') return swatchesHTML('skinColor', '肤色', PALETTES.skinColor, '#e9bfa9');
    if (activeTab === 'hair') {
      return swatchesHTML('hairColor', '发色', PALETTES.hairColor, '#252026')
        + choicesHTML('scalpStyle', '贴头发型', scalpChoices, 'original')
        + choicesHTML('braidStyle', '发辫与发髻', BRAID_STYLE_CHOICES, 'default')
        + (state.braidStyle?.startsWith('double-')&&['yak','mosuo','loose','dense','soft'].includes(state.braidStyle.slice(7))
          ? rangeHTML('crownProfile','双盘辫轮廓 · 贴头至摩梭原式',0,1,.01,state.braidStyle==='double-mosuo'?1:0) : '');
    }
    if (activeTab === 'hat') {
      const simuna = state.simunaHat==='on';
      const hats = choicesHTML('hat', '帽饰（节点样式）', HAT_CHOICES, 'none', simuna?'simuna-hat':state.hat);
      if (simuna) return hats + simunaHatFields() + swatchesHTML('hatColor','帽身配色',PALETTES.textile,'#183961');
      if (state.hat==='fez') {
        const look=state.fezStyle==='naoussa'?fezLooks.naoussa:fezLooks.red;
        return hats
        + choicesHTML('fezStyle','帽款',[['fes','土耳其'],['naoussa','希腊 · 纳乌萨']],'fes')
        + swatchesHTML('hatColor','毡色',[fezLooks.red.color,fezLooks.naoussa.color,'#85202a','#292835',...PALETTES.textile],look.color)
        + choicesHTML('fezTassel','流苏',[['on','佩戴'],['off','取下']],'on')
        + (state.fezTassel==='off'?'':swatchesHTML('fezSilk','穗色',['#27242c','#151515','#172b57','#bd9244','#862e34'],look.silk));
      }
      if(state.hat==='yi-adu-hat'){
        const p=aduOptions(state);
        return hats+choicesHTML('aduSurface','帽面',[['wrapped','包布'],['smooth','光面']],'wrapped')
          +aduFields.slice(0,-1).filter((_,i)=>i<4||i>=8||p.aduSurface!=='smooth').map(([k,label,min,max,step])=>rangeHTML(k,label,min,max,step,p[k])).join('')
          +swatchesHTML('hatColor','帽面配色',PALETTES.textile,p.hatColor)
          +choicesHTML('aduCord','红色系绳',[['off','无'],['on','系于颏下']],'off')
          +(p.aduCord==='on'?rangeHTML(...aduFields.at(-1)):'');
      }
      if(state.hat==='fur-hat'){
        return hats+choicesHTML('furCrown','帽顶',furCrowns,'round')
          +furFields.map(field=>rangeHTML(...field)).join('')
          +furColors.map(([key,name,color])=>swatchesHTML(key,name,[color,...PALETTES.textile],color)).join('');
      }
      if(state.hat==='cloche'){
        return hats+clocheFields.map(field=>rangeHTML(...field)).join('')
          +clocheColors.map(([key,name,color])=>swatchesHTML(key,name,[...new Set([
            ...clocheLooks.map(([,look])=>look[key]),...PALETTES.textile
          ])],color)).join('');
      }
      if(state.hat==='birzai-felt'){
        return hats
          +birzaiFields.map(([k,label,min,max,step,fallback,unit])=>rangeHTML(k,label,min,max,step,fallback,unit)).join('')
          +swatchesHTML('birzaiColor','帽身配色',['#191715',...PALETTES.textile],'#191715');
      }
      if (state.hat === 'buryat-tassel') return hats + winterHatFields();
      if (WARM_HAT_IDS.has(state.hat)) {
        return hats
          + swatchesHTML('hatColor', '帽胎配色', PALETTES.textile, '')
          + swatchesHTML('hatKnotColor', '结色', [...WARM_HAT_KNOTS, ...PALETTES.textile], '');
      }
      return hats
        + (state.hat==='yuden'?hatFitControls()+choicesHTML('yudenMode','戴法',yudenModes,state.top==='chaobu'?rainLook.yudenMode:'chin')+choicesHTML('buryatPreset','帽袍配色',rainChoices,'black'):'')
        + (state.hat && state.hat !== 'none' ? swatchesHTML('hatColor', '帽身配色', PALETTES.textile, '') : '');
    }
    function waistControls(){
      return (!['pleated',...wholeGarments].includes(state.bottom)
        ? choicesHTML('waistKnot', '系结腰带', [['off', '无'], ['single-loop', '单耳结'], ['bow', '蝴蝶结']], 'off')
          + (state.waistKnot && state.waistKnot !== 'off' ? swatchesHTML('waistColor', '腰带配色', PALETTES.textile, '#9c453d') : '')
        : '');
    }
    if (activeTab === 'headband') {
      return choicesHTML('headband', '绑带：头带，发带，腰带等（节点样式）', HEADBAND_CHOICES, 'none')
        + (state.headband==='norse-band'?choicesHTML('norseLook','搭配',[['fjord','雾蓝羊毛'],['snow','白麻藏青']],'fjord'):'')
        + (state.headband && state.headband !== 'none'
          ? swatchesHTML('headbandColor', state.headband === 'shell-band' || state.headband === 'shell-forehead-band' ? '贝壳染色' : '头巾配色', PALETTES.textile, state.headband === 'norse-band' ? (state.norseLook==='snow'?'#faf6ea':'#85b5c7') : '#f5efe3')
            + (state.headband === 'shell-forehead-band' ? swatchesHTML('headbandAccent', '红植物纤维缠绕色', ['#9e3c2c', '#b3322e', '#6b5340', '#2b5f70', '#c89a2c'], '#9e3c2c') : '')
          : '') + waistControls();
    }
    if (activeTab === 'face') {
      return choicesHTML('expression', '表情', expressionChoices, 'smile')
        + choicesHTML('eyeShape', '眼型', eyeChoices, 'original')
        + (state.eyeShape==='closed'?'':choicesHTML('eyeMode','眼睛表现',eyeModes,'flat'))
        + eyeRanges.map(spec=>rangeHTML(...spec)).join('')
        + swatchesHTML('eyeColor', '瞳色', PALETTES.eyeColor, '#292321', state.eyeShape === 'closed')
        + choicesHTML('blush','腮红',blushChoices,'off')
        + choicesHTML('ears','耳朵',earChoices,'on');
    }
    if (activeTab === 'earrings') {
      if(state.ears==='off')return choicesHTML('ears','耳朵',earChoices,'on');
      return choicesHTML('earrings', '耳饰', [['none', '无'], ['stud', '耳钉'], ['hoop', '耳圈'], ['drop', '坠饰']], 'none')
        + swatchesHTML('earColor', '耳饰配色', PALETTES.jewelryColor, '#bf9454', !state.earrings || state.earrings === 'none');
    }
    if (activeTab === 'jewelry') {
      const preset = NECKLACE_PRESETS[state.necklacePreset] || NECKLACE_PRESETS.pearl;
      const isAinu = ['ainu','nmp-seeds'].includes(state.necklacePreset);
      const isSylianka = state.necklacePreset === 'sylianka';
      return choicesHTML('jewelry', '颈间珠链', [['none', '无'], ['necklace', '项链']], 'none')
        + (state.jewelry === 'necklace'
          ? choicesHTML('necklacePreset', '项链款式', Object.entries(NECKLACE_PRESETS).map(([k, p]) => [k, p.label]), 'pearl')
            + (isSylianka
              ? choicesHTML('necklaceWidth', '宽窄', [['wide', '宽版'], ['narrow', '窄版']], 'wide')
                + rangeHTML('necklaceArc', '弧度', 0, 1, 0.01, preset.necklaceArc ?? 0.55)
                + ((state.necklaceWidth??preset.necklaceWidth)==='narrow'?rangeHTML('necklaceCordLength', '单侧系绳', 5, 40, 1, 15, ' cm'):'')
                + choicesHTML('necklaceFringe', '垂饰', [['on', '保留'], ['off', '取下']], 'on')
                + swatchesHTML('jewelryColor', '珠色', PALETTES.jewelryColor, preset.color)
              : (state.necklacePreset === 'gold' || isAinu ? '' : choicesHTML('beadShape', '珠形', [['round', '圆珠'], ['oval', '椭圆'], ['faceted', '切面']], preset.beadShape))
                + rangeHTML('necklaceLength', '链长', 0.68, 1.10, 0.01, preset.necklaceLength, ' m')
                + (isAinu ? '' : rangeHTML('necklaceLayers', '层数', 1, 3, 1, preset.necklaceLayers))
                + (isAinu ? '' : swatchesHTML('jewelryColor', '珠链配色', PALETTES.jewelryColor, preset.color)))
          : '')
        + choicesHTML('heroBand','斜挎带',[['none','无'],['yi-hero-band','英雄带']],'none')
        + (state.heroBand==='yi-hero-band'?
          heroChoices.map(([k,label,opts])=>choicesHTML(k,label,opts,opts[0][0])).join('')
          +heroFields.filter(([k])=>!['heroLength','heroSpread','heroSwing','heroSoftness','heroDamping'].includes(k)||state.heroFringe!=='off').map(args=>rangeHTML(...args)).join('')
          +Object.entries(heroColors).map(([k,v],i)=>(k==='heroTrim'&&state.heroEdge===0||k==='heroSilk'&&state.heroBeads==='off'&&state.heroFringe==='off')?'':swatchesHTML(k,['带色','包边色','圆片色','穗色'][i],[v,'#161522','#a6222e','#e34941','#f5ecdb','#dfeaec'],v)).join(''):'')
        + choicesHTML('bracelet', '民族手串', [['none', '无'], ['ainu-bracelet', '阿伊努玻璃珠手串'], ['shibazi-daci', '十八籽 · 大慈寺'], ['shibazi-jiming', '十八籽 · 鸡鸣寺']], 'none')
        + choicesHTML('flower','装饰花',[['none','无'],...flowers.map(f=>[f.id,f.label])],'none')
        + (state.flower&&state.flower!=='none'?choicesHTML('flowerUse','试戴位置',[['chest','胸针'],['hair','发夹']],'chest')
          + (state.flower===pouchId?choicesHTML('bagStyle','椿袋样式',pouchPresets.map(([id,label])=>[id,label]),'stripe'):'')
          + colorsFor(state.flower).map(([key,label,value])=>swatchesHTML(key,label,[value,'#bd293a','#faf2df','#679676'],value)).join('')
          + [...shapeControls(state.flower),...flowerControls].map(args=>rangeHTML(...args)).join(''):'')
        + choicesHTML('pendant', '民族挂件', [['none', '无'], ['deang-aigala', '德昂族爱情之眼（艾格拉）']], 'none')
        + '<fieldset class="pw-group"><legend>绳结挂饰</legend><select aria-label="装饰结" data-pw-ornament><option value="none">选择图样</option>'
        + ornaments.map(o=>'<option value="knot-'+o.id+'" '+(state.pendant==='knot-'+o.id?'selected':'')+'>'+o.label+' · '+o.id+'</option>').join('')+'</select></fieldset>'
        + (state.pendant?.startsWith('knot-') ? swatchesHTML('knotColor','绳色',['#962633','#b97323','#204e55','#35285c'],ornaments.find(o=>'knot-'+o.id===state.pendant)?.color)
          + rangeHTML('knotDiameter','绳径',cordDiameter.min,cordDiameter.max,.001,cordDiameter.initial) : '')
        + (state.pendant === 'deang-aigala'
          ? choicesHTML('pendantPreset', '三台山预设', AIGALA_PENDANT_PRESETS, AIGALA_PENDANT_PRESETS[0][0])
            +rangeHTML('agLength','穗长 / cm',2,11,.1,4.8)+rangeHTML('agSpread','穗幅',.15,.9,.01,.42)
            +rangeHTML('agSwing','摆动',0,2,.05,1)
            +choicesHTML('agTuftStyle','流苏',[['fine','细纱'],['classic','原版']],'fine')
            +(state.agTuftStyle==='classic'?'':rangeHTML('agSoftness','柔软度',0,1,.01,.78)+rangeHTML('agDamping','阻尼',2,14,.5,7))
            +swatchesHTML('agColor','束头与主线',['#df1720','#f7d017','#0c8c42','#1299c2','#e31c79'],'#df1720')
          : '');
    }
    if (activeTab === 'ensemble') {
      const matched = ENSEMBLES.find(([name, , map]) => (name==='simuna')===(state.simunaShirt==='on'||state.estonianFabric==='simuna')&&SLOTS.every(s => (state[s] || 'default') === map[s]))?.[0] || 'mixed';
      const extMode = Object.hasOwn(GARMENT_PRESETS,state.top) ? state.top : '';
      return choicesHTML('ensemble', '整套换装', ENSEMBLES.map(([id, label]) => [id, label]), matched)
        + (state.top==='estonian'||state.bottom==='estonian'?simunaFields():'')
        + (state.bottom==='estonian'?choicesHTML('estonianFabric','织纹配方',estonianChoices,'marine'):'')
        + (state.top==='chaobu'?choicesHTML('buryatPreset','帽袍配色',rainChoices,'black'):'')
        + (extMode ? choicesHTML('garmentPreset', '图鉴配色预设', GARMENT_PRESETS[extMode], GARMENT_PRESETS[extMode][0][0]) : '');
    }
    if (activeTab === 'socks') {
      return choicesHTML('sockLength', '袜长', [['default', '默认'], ['none', '不穿'], ['ankle', '短袜'], ['crew', '中筒'], ['knee', '及膝']], 'default')
        + swatchesHTML('sockColor', '袜色', PALETTES.textile, '#eee8dc', !state.sockLength || state.sockLength === 'default' || state.sockLength === 'none')
        + choicesHTML('legWarmers', '民族腿套（节点样式）', [['none', '无'], ['striped', '彝族条纹腿套']], 'none')
        + (state.legWarmers === 'striped' ? swatchesHTML('legWarmerColor', '腿套底布色', ['#24232b', ...PALETTES.textile], '#24232b') : '');
    }
    if (activeTab === 'hand') {
      const openVal = Number.isFinite(Number(state.umbrellaOpen)) ? Number(state.umbrellaOpen) : 1;
      const poseVal = openVal <= 0.1 ? '0' : openVal >= 0.9 ? '1' : '0.55';
      return choicesHTML('umbrella', '手持道具（节点样式）', [['none', '无'], ['yi-yellow', '彝族黄伞']], 'none')
        + (state.umbrella === 'yi-yellow'
          ? choicesHTML('umbrellaPose', '手持姿态', [['0', '收起 · 手杖式'], ['0.55', '半开过渡'], ['1', '撑开 · 举伞']], poseVal)
            + rangeHTML('umbrellaOpen', '开合过渡', 0, 1, 0.02, 1)
            + swatchesHTML('umbrellaColor', '伞面配色', ['#e5b847', '#df1720', '#2b5f70', '#31756d', '#f4ead8'], '#e5b847')
          : '');
    }
    if (activeTab === 'eyewear') {
      const d=defaultsFor(state.frameShape||'round');
      const buttons=eyewear.map(({shape,label})=>{
        const selected=shape===d.frameShape;
        const icon=eyewearIcon(shape);
        return `<button type="button" data-pw="frameShape" data-val="${shape}" aria-pressed="${selected}" title="${label}">${icon}<span>${label.split(' · ')[0]}</span></button>`;
      }).join('');
      return choicesHTML('glasses','眼镜',[['off','不佩戴'],['on','佩戴']],'off')+(state.glasses==='on'
        ? `<div class="eye-shapes">${buttons}</div>`
          + eyeFields({...d,...state},{
            choices:([k,label,options])=>choicesHTML(k,label,options,d[k]),
            colors:([k,label,palette])=>swatchesHTML(k,label,palette,d[k]),
            specs:([k,label,min,max,step,unit])=>rangeHTML(k,label,min,max,step,d[k],unit)
          })
        : '');
    }
    if (activeTab === 'modern' && isAdmin()) {
      return '<p class="pw-admin-note">工牌与袖章仅管理员可用</p>'
        + choicesHTML('staffBadge', '挂脖工牌', [['off', '不佩戴'], ['on', '佩戴工牌']], 'off')
        + (state.staffBadge === 'on'
          ? choicesHTML('badgeOrientation', '卡面方向', [['vertical', '竖版'], ['horizontal', '横版']], 'vertical')
            + swatchesHTML('lanyardColor', '挂绳颜色', modernAccessoryPalette.lanyardColor, staffBadgeDefaults.lanyardColor)
            + swatchesHTML('holderColor', '卡套颜色', modernAccessoryPalette.holderColor, staffBadgeDefaults.holderColor)
            + swatchesHTML('cardAccent', '卡面主题色', modernAccessoryPalette.cardAccent, staffBadgeDefaults.cardAccent)
            + swatchesHTML('claspColor', '扣件金属色', modernAccessoryPalette.claspColor, staffBadgeDefaults.claspColor)
            + rangeHTML('lanyardLength', '挂绳长度', 0.16, 0.42, 0.01, staffBadgeDefaults.lanyardLength, ' m')
            + rangeHTML('strapWidth', '挂带宽度', 0.012, 0.044, 0.001, staffBadgeDefaults.strapWidth, ' m')
            + rangeHTML('badgeScale', '工牌缩放', 0.75, 1.50, 0.05, staffBadgeDefaults.badgeScale, '×')
            + rangeHTML('badgeTilt', '牌面仰角', -15, 15, 1, staffBadgeDefaults.badgeTilt, '°')
            + rangeHTML('chestOffset', '胸前贴合余量', 0.005, 0.050, 0.001, staffBadgeDefaults.chestOffset, ' m')
          : '')
        + choicesHTML('armband', '袖章佩戴', [['off', '不佩戴'], ['right', '右臂'], ['left', '左臂'], ['both', '双臂']], 'off')
        + (state.armband && state.armband !== 'off'
          ? choicesHTML('armbandStyle', '袖章式样', [['plain', '纯色款'], ['stripe', '双条纹'], ['emblem', '徽章款']], armbandDefaults.style)
            + choicesHTML('armbandPin', '别针', [['on', '加别针'], ['off', '不加别针']], armbandDefaults.pin)
            + swatchesHTML('armbandColor', '袖章颜色', modernAccessoryPalette.armbandColor, armbandDefaults.armbandColor)
            + swatchesHTML('armbandTrimColor', '饰边配色', modernAccessoryPalette.trimColor, armbandDefaults.trimColor)
            + rangeHTML('armbandHeight', '佩戴高度', 1.42, 1.66, 0.01, armbandDefaults.height, ' m')
            + rangeHTML('armbandWidth', '袖章宽幅', 0.065, 0.180, 0.005, armbandDefaults.width, ' m')
            + rangeHTML('armbandEase', '贴合松量', 0.004, 0.065, 0.002, armbandDefaults.ease, ' m')
          : '');
    }
    const slot = activeTab;
    const extGarment = (slot === 'top' || slot === 'bottom') && Object.hasOwn(GARMENT_PRESETS,state[slot]) ? state[slot] : '';
    const actions=slot==='shoes'?'':layerMenu(slot);
    if(actions&&(adding||selected.includes(':')))return actions;
    return actions+choicesHTML(slot, '款式', OUTFIT_CHOICES[slot].filter(([id])=>!skirtPanel||!wholeGarments.includes(id)), 'default')
      + (state[slot]==='chaobu'?choicesHTML('buryatPreset','帽袍配色',rainChoices,'black'):'')
      + (extGarment ? choicesHTML('garmentPreset', '图鉴配色预设', GARMENT_PRESETS[extGarment], GARMENT_PRESETS[extGarment][0][0]) : '')
      + (slot === 'bottom' && state.bottom === 'pleated' ? choicesHTML('pleatedPreset', '百褶裙预设', PLEATED_SKIRT_PRESETS, 'blue') : '')
      + (slot==='bottom'&&state.bottom==='estonian'?choicesHTML('estonianFabric','织纹配方',estonianChoices,'marine'):'')
      + (slot==='top'&&state.top==='estonian'?rangeHTML('shirtWidth','身筒放量',.86,1.24,.02,1)+rangeHTML('hemEase','下摆宽度',.88,1.24,.02,1)+rangeHTML('sleeveEase','袖肥',.78,1.25,.01,1)+choicesHTML('estonianSleeve','袖口',[['gathered','收口长袖'],['open','敞口半袖 · 试配']],'gathered')+swatchesHTML('estonianFlower','下摆绣花',PALETTES.textile,'#c33136'):'')
      + (slot==='top'&&['seediq-shirt','atayal-coat'].includes(state.top)?rangeHTML('atayalLength','衣长比例',.75,1.25,.01,1)+rangeHTML('atayalWidth','衣宽比例',.88,1.25,.01,1)+rangeHTML('atayalSleeve','袖宽比例',.8,1.3,.01,1)+(state.top==='atayal-coat'?rangeHTML('atayalDrop','珠穗垂长',.6,1.6,.01,1)+rangeHTML('atayalSwing','珠穗摆动',0,2,.01,1):''):'')
      + (slot==='bottom'&&state.bottom==='ua-tucked-skirt'?choicesHTML('uaBlack','裙款',[['green','绿裙单带'],['black','黑裙双带']],'green')+Object.keys(uaFields).slice(0,8).map(k=>rangeHTML(k,...uaFields[k])).join(''):'')
      + (slot==='bottom'?choicesHTML('plainApron','围裙',[['off','无'],['plain-apron','基础围裙'],['rear-apron-blue','蓝地屁股帘'],['rear-apron-anhui','安徽屁股帘']],'off'):'')
      + (slot==='bottom'&&state.plainApron==='plain-apron'?
        rangeHTML('plainLength','围裙长度',.45,1.17,.01,1)+rangeHTML('plainWidth','围裙宽度',.55,1.45,.01,1)
        +choicesHTML('apronFabric','面料',[['cotton','棉布'],['linen','亚麻'],['silk','丝绸']],'cotton')
        +swatchesHTML('plainColor','围裙颜色',['#8e5067',...PALETTES.textile],'#8e5067'):'')
      + (slot==='bottom'?choicesHTML('kraika','织纹腰带',[['off','无'],['woven-belt','平绕'],['kraika','乌克兰系法']],'off'):'')
      + (slot==='bottom'&&['woven-belt','kraika'].includes(state.kraika)?choicesHTML('uaWeave','织纹',[['auto','随示例'],...weaveOptions()],'auto'):'')
      + (slot==='bottom'&&state.kraika==='woven-belt'?rangeHTML('uaWidth',...uaFields.uaWidth):'')
      + (slot==='bottom'&&state.kraika==='kraika'?choicesHTML('uaTie','系法',uaStyles.map((name,i)=>[String(i),name]),'0')+Object.keys(uaFields).slice(8).map(k=>rangeHTML(k,...uaFields[k])).join(''):'')
      + (slot==='bottom'&&state.bottom==='bark-skirt'?rangeHTML('barkLength','裙长比例',.75,1.25,.01,1)+rangeHTML('barkWidth','裙宽比例',.88,1.25,.01,1)+rangeHTML('barkFolds','折裥数',10,28,1,18):'')
      + (slot==='bottom'?choicesHTML('barkBelt','树皮腰带',[['off','无'],['bark-belt','佩戴']],'off'):'')
      + (slot==='bottom'&&state.barkBelt==='bark-belt'?choicesHTML('barkSource','馆藏配方',[['151','212.7 × 22.5 cm'],['153','276 × 23 cm']],'151')+rangeHTML('barkTail','带尾长',.75,1.25,.01,1)+rangeHTML('barkWrap','带宽比例',.88,1.25,.01,1)+rangeHTML('barkDrop','剪穗垂长',.6,1.6,.01,1):'')
      + (slot==='bottom'?choicesHTML('estonianBelt','织纹腰带 · Kirivöö',[['auto','随裙装'],['kirivoo','佩戴'],['off','不佩戴']],'auto'):'')
      + (slot==='bottom'&&state.estonianBelt!=='off'&&(state.estonianBelt==='kirivoo'||['kiutkuub','estonian'].includes(state.bottom))?
        choicesHTML('estonianWeave','腰带纹样',[['auto','菱纹'],...drawings().map(r=>[r.key,escapeName(r.name)])],'auto')
        + '<a href="/#/experience/ribbon?belt=kirivoo" target="_blank" rel="noopener">织带编辑器 ↗</a>'
        + (!state.estonianWeave||state.estonianWeave==='auto'?swatchesHTML('estonianThread','腰带纹线',PALETTES.textile,'#f6dfbb'):''):'')
      + (state[slot]==='pastlad'?choicesHTML('pastladTie','系法',pastladTies,'high')+choicesHTML('shoesColor','皮革',leathers,leathers[0][0])+pastladSpecs.map(([k,label,min,max,step=.05])=>rangeHTML("pastlad_"+k,label,min,max,step,pastladDefaults[k])).join(""):swatchesHTML(slot + 'Color', slot==='top'&&state.top==='sarafan'?'地色':slot==='bottom'&&state.bottom==='sarafan'?'饰带色':slot==='bottom'&&['estonian','kiutkuub'].includes(state.bottom)?'织带底色':'布料染色', PALETTES.textile, ''))
      + (slot === 'bottom' ? waistControls() : '');
  }

  function render() {
    const plan=wearPlan(state);
    if(!plan.order.includes(selected))selected='';
    rail?.render(state,selected||activeTab);
    const tabs = [...SECTIONS.filter(([id])=>!skirtPanel||!['bottom','ensemble'].includes(id)), ['eyewear','眼镜']];
    if(isAdmin())tabs.push(['modern','现代配饰']);
    else if(activeTab==='modern')activeTab='eyewear';
    const sameTab = panelHost.querySelector('[data-pw-tab][aria-selected="true"]')?.dataset.pwTab === activeTab;
    const scroll = sameTab && panelHost.querySelector('.pw-body').scrollTop;
    const openFit = sameTab && panelHost.querySelector('[data-hat-fit]')?.open;
    const openShape = sameTab && panelHost.querySelector('[data-pw-shape][open]')?.dataset.pwShape;
    fitEvents?.abort();
    updateProfile=null;
    panelHost.innerHTML = `
      ${skirtPanel?'<button type="button" class="pw-reset-all">重置形象</button>':`<header class="pw-head">
        <strong>形象换装</strong>
        <button type="button" class="pw-action-link" data-pw-capture>同步为头像</button>
        <button type="button" class="pw-reset-all" title="恢复默认形象">重置</button>
        <button type="button" class="pw-close" aria-label="关闭换装">×</button>
      </header>`}
      <nav class="pw-tabs" role="tablist" aria-label="装扮部位">
        ${tabs.map(([id, label]) => `<button type="button" role="tab" data-pw-tab="${id}" ${id === 'modern' && isAdmin() ? 'data-admin-accessories' : ''} aria-selected="${id === activeTab}">${label}</button>`).join('')}
      </nav>
      <div class="pw-body">${tabBody()}</div>
    `;
    for (const swatch of panelHost.querySelectorAll('[data-pw-swatch]')) {
      swatch.style.setProperty('--sw', swatch.dataset.pwSwatch);
    }
    const fit = panelHost.querySelector('[data-hat-fit]');
    if (fit) {
      const prefix = state.simunaHat==='on' ? 'simuna' : state.hat==='yuden' ? 'yuden' : 'tassel';
      fitEvents = new AbortController();
      if (openFit) fit.open = true;
      if (openShape===prefix) panelHost.querySelector('[data-pw-shape]').open = true;
      mountHatFit(fit,fitEvents.signal,angles=>{
        state[prefix+'WearPitch']=angles.wearPitch;
        state[prefix+'WearRoll']=angles.wearRoll;
        state[prefix+'WearYaw']=angles.wearYaw;
        onChange({...state});
      },wardrobeHatFit(state,prefix),getViewer);
      if (prefix==='tassel' && panelHost.querySelector('[data-winter-profile]')) {
        const keyFor = name => 'tassel'+name[0].toUpperCase()+name.slice(1);
        updateProfile = mountWinterProfile(panelHost,fitEvents.signal,()=>({
          style:state.tasselStyle, height:state.tasselHeight??1, width:state.tasselWidth??1,
          topSlope:state.tasselTopSlope??defaultHat.topSlope, topWidth:state.tasselTopWidth??1
        }),(name,value)=>{
          const field = panelHost.querySelector('[data-pw-range="'+keyFor(name)+'"]');
          field.value=value;
          field.dispatchEvent(new Event('input',{bubbles:true}));
        });
      }
    }
    if (scroll) panelHost.querySelector('.pw-body').scrollTop = scroll;
  }

  function simunaFields(){
    const toggle=(key,label)=>choicesHTML(key,label,[['on','佩戴'],['off','取下']],'off');
    return choicesHTML('simunaShirt','短衫纹样',[['off','花枝'],['on','Simuna · 红蓝绣带与铜扣']],'off')
      +toggle('simunaApron','蓝围裙与细织带')+toggle('simunaHat','蓝帽与粉飘带')
      +(state.simunaHat==='on'?simunaHatFields():'')+toggle('simunaBraid','单麻花辫')
      +toggle('simunaRed','双层红珠')+toggle('simunaMulti','锁骨彩珠')
      +(state.simunaApron==='on'?rangeHTML('apronWidth','围裙宽度',.72,1.22,.02,1)+rangeHTML('apronLength','围裙长度',.6,1.1,.02,1)+rangeHTML('folds','围裙褶数',3,10,1,6)+rangeHTML('tapeWidth','织带宽度',.6,1.5,.05,1)+swatchesHTML('apronColor','围裙配色',PALETTES.textile,'#548cb8'):'')
      +(state.simunaBraid==='on'?rangeHTML('braidLength','辫长',.6,1.3,.05,1):'')
      +(state.simunaRed==='on'||state.simunaMulti==='on'?rangeHTML('beadSize','珠径倍率',.75,1.4,.05,1)+rangeHTML('drop','珠串垂度',.86,1.15,.01,1):'');
  }

  panelHost.addEventListener('change',e=>{if(e.target.matches('[data-pw-ornament]'))setField('pendant',e.target.value);});
  function editPiece(key,val,continuous=false,before){
    const plan=wearPlan(state);
    if(key==='layerColor'){
      if(val)plan.colors[selected]=val;else delete plan.colors[selected];
    }else if(key==='removePiece'){
      plan.order=plan.order.filter(id=>id!==selected);
      selected=activeTab;
    }else{
      const id=activeTab+':'+val;
      if(key==='swapPiece'){
        plan.order=plan.order.map(x=>x===selected?id:x);
        plan.groups=plan.groups.map(g=>g.map(x=>x===selected?id:x));
        if(plan.colors[selected])plan.colors[id]=plan.colors[selected];
      }else if(id==='top:alussark'){
        plan.order.splice(plan.order.indexOf('top'),0,id);
      }else{
        const index=plan.order.findLastIndex(x=>x.split(':')[0]===activeTab);
        plan.order.splice(index<0?plan.order.indexOf('shoes'):index+1,0,id);
      }
      selected=id;adding=false;
    }
    state.wearLayers=JSON.stringify(placeWear(plan,selected,before));
    state.wearLayers=JSON.stringify(wearPlan(state));
    if(!continuous)render();else rail?.render(state,selected);
    onChange({...state},continuous);
  }
  function setField(key, val, before) {
    if(key==='plainApron'&&val==='plain-apron')state.plainLength??=1;
    if(key==='bagStyle')Object.assign(state,presetFields(val));
    if(['layerColor','addPiece','swapPiece'].includes(key))return editPiece(key,val);
    if(key==='pastladTie'){
      const preset=pastladTies.find(([id])=>id===val)[2];
      for(const [k,v] of Object.entries(preset))state[k==='color'?'shoesColor':'pastlad_'+k]=v;
    }
    if(key==='frameShape'){
      for(const field of Object.keys(glassesDefaults))delete state[field];
    }
    if (key === 'tasselFlaps') {
      if ((state.tasselFlaps ?? 'up') === val) return;
      state.tasselFlaps = val;
      panelHost.querySelector('[data-pw-ties]').hidden = val!=='down';
      for (const option of panelHost.querySelectorAll('[data-pw="tasselFlaps"]')) {
        option.setAttribute('aria-pressed', String(option.dataset.val === val));
      }
      onChange({ ...state });
      return;
    }
    // The hat panel and Simuna ensemble edit one slot. Keep the saved
    // simunaHat flag understood by older wardrobe snapshots and renderers.
    if (key==='hat' && val==='simuna-hat') {
      key = 'simunaHat';
      val = 'on';
    }
    if(key==='fezStyle'&&val!==(state.fezStyle??'fes')){delete state.hatColor;delete state.fezSilk;}
    if(key==='norseLook')delete state.headbandColor;
    if (key==='hat') {
      if (state.simunaHat==='on' || (val!==state.hat && [val,state.hat].some(id=>id==='fez'||id==='buryat-tassel'||id==='povoynik'||WARM_HAT_IDS.has(id)))) delete state.hatColor;
      if (val!==state.hat && (WARM_HAT_IDS.has(val)||WARM_HAT_IDS.has(state.hat))) delete state.hatKnotColor;
      delete state.simunaHat;
    }
    if (key==='simunaHat') {
      if ((state.simunaHat??'off')!==val) delete state.hatColor;
      if (val==='on') {
        if (WARM_HAT_IDS.has(state.hat)) delete state.hatKnotColor;
        state.hat = 'none';
      }
    }
    if (key === 'tasselStyle' && val !== (state.tasselStyle ?? 'dark')) {
      // Switch to the selected colourway and its cord length. The wearer's
      // ear fit and current fold are independent of that choice.
      delete state.hatColor;
      delete state.tasselColor;
      delete state.tasselTieColor;
      delete state.tasselLength;
      delete state.tasselDensity;
    }
    if(key==='braidStyle'||key==='ensemble')delete state.crownProfile;
    if(key==='braidStyle'&&val!=='default')delete state.simunaBraid;
    if(key==='simunaBraid'&&val==='on')delete state.braidStyle;
    if (key === 'ensemble') {
      const found = ENSEMBLES.find(([id]) => id === val);
      if (found) {
        if(state.top==='mosuo'&&state.braidStyle==='double-mosuo')delete state.braidStyle;
        if(val==='buryat')delete state.hatColor;
        else if(state.top==='chaobu'){
          if(state.hat==='yuden')delete state.hat;
          if(state.braidStyle===rainLook.braidStyle)delete state.braidStyle;
          if(state.hairColor===rainLook.hairColor)delete state.hairColor;
        }
        if(val==='simuna'||state.simunaHat==='on')delete state.hatColor;
        for(const key of ['simunaShirt','simunaApron','simunaHat','simunaBraid','simunaRed','simunaMulti'])delete state[key];
        if(state.estonianFabric==='simuna')delete state.estonianFabric;
        delete state.estonianBelt;
        delete state.wearLayers;rail?.reset();
        Object.assign(state, found[2]);
        delete state.topColor; delete state.bottomColor; delete state.shoesColor;
        if(val==='simuna')state.shoesColor=simunaLook.shoesColor;
        if(val==='sarafan'){state.garmentPreset='brocade';delete state.hatColor}
        else delete state.garmentPreset;
        if(state.top==='estonian')state.wearLayers=JSON.stringify(wearPlan({...state,wearLayers:JSON.stringify({order:['top:alussark','top'],groups:[],colors:{}})}));
      }
    } else if (key === 'top' || key === 'bottom') {
      if (val === 'chaobu' && state.top !== 'chaobu') {
        const {hat,yudenMode,braidStyle,hairColor}=rainLook;
        Object.assign(state,{hat,yudenMode,braidStyle,hairColor});
        delete state.simunaBraid;
        delete state.hatColor;
        delete state.simunaHat;
      }
      if (wholeGarments.includes(val)) {
        state.top = val;
        state.bottom = val;
        delete state.garmentPreset;
      } else {
        const wasWhole = wholeGarments.includes(state[key]);
        state[key] = val;
        if (wasWhole && (wholeGarments.includes(state.top)||wholeGarments.includes(state.bottom))) {
          if (key === 'top') state.bottom = 'default';
          else state.top = 'default';
        }
      }
    } else if (key === 'necklacePreset' || (key === 'jewelry' && val === 'necklace' && !state.necklacePreset)) {
      const presetKey = key === 'necklacePreset' ? val : 'pearl';
      const p = NECKLACE_PRESETS[presetKey];
      state.jewelry = 'necklace';
      state.necklacePreset = presetKey;
      state.jewelryColor = p.color;
      state.necklaceLength = p.necklaceLength;
      state.necklaceLayers = p.necklaceLayers;
      state.beadDiameter = p.beadDiameter;
      state.beadShape = p.beadShape;
      if (Number.isFinite(p.necklaceArc)) state.necklaceArc = p.necklaceArc;
      else delete state.necklaceArc;
      if (p.necklaceWidth) state.necklaceWidth = p.necklaceWidth;
      else delete state.necklaceWidth;
      if (p.necklaceFringe) state.necklaceFringe = p.necklaceFringe;
      else delete state.necklaceFringe;
    } else if(key==='garmentPreset' && (state.top==='toga'||state.top==='sarafan')){
      state.garmentPreset=val;
      delete state.topColor;delete state.bottomColor;
    } else if(key==='buryatPreset'){
      state.buryatPreset=val;
      if(state.hat==='yuden')delete state.hatColor;
      if(state.top==='chaobu'){delete state.topColor;delete state.bottomColor;}
    } else if (key === 'umbrellaPose') {
      state.umbrellaOpen = Number(val);
    } else if (val === '' || val === null || val === undefined) {
      delete state[key];
    } else {
      state[key] = val;
    }
    if(state.wearLayers||before!==undefined)state.wearLayers=JSON.stringify(placeWear(wearPlan(state),key,before));
    render();
    onChange({ ...state });
  }

  function restoreStage() {
    rail?.reset();adding=false;
    if (stage.parentElement !== homeHost) homeHost.prepend(stage);
    button.setAttribute('aria-expanded', 'false');
    button.classList.remove('is-open');
  }

  function openModal() {
    if (dialog.open) return;
    render();
    stageSlot.append(stage);
    dialog.showModal();
    button.setAttribute('aria-expanded', 'true');
    button.classList.add('is-open');
  }

  function closeModal() {
    if (dialog.open) dialog.close();
    else restoreStage();
  }

  if(button)button.onclick = () => { if (dialog.open) closeModal(); else openModal(); };
  dialog?.addEventListener('close', restoreStage);
  dialog?.addEventListener('click', e => { if (e.target === dialog) closeModal(); });

  panelHost.addEventListener('click', e => {
    const tab = e.target.closest('[data-pw-tab]');
    const worn=e.target.closest('[data-worn]');
    if(worn){selected=worn.dataset.worn;adding=false;render();return;}
    if(e.target.closest('[data-layer-add]')){adding=!adding;render();return;}
    if(e.target.closest('[data-base-remove]')){
      const plan=wearPlan(state),slot=activeTab;
      const next=plan.order.find(x=>x.startsWith(slot+':'));
      state[slot]=next.split(':')[1];
      if(plan.colors[next])state[slot+'Color']=plan.colors[next];else delete state[slot+'Color'];
      const promote=ids=>ids.filter(x=>x!==slot).map(x=>x===next?slot:x);
      plan.order=promote(plan.order);
      plan.groups=plan.groups.map(promote).filter(g=>g.length>1);
      delete plan.colors[next];state.wearLayers=JSON.stringify(plan);
      render();onChange({...state});return;
    }
    if(e.target.closest('[data-layer-remove]'))return editPiece('removePiece');
    if (tab) { selected='';adding=false;activeTab = tab.dataset.pwTab; render(); return; }
    if (e.target.closest('.pw-close')) { closeModal(); return; }
    if (e.target.closest('[data-pw-capture]')) { onCaptureAvatar?.(); return; }
    if (e.target.closest('[data-pw-reset-winter]')) {
      delete state.hatColor;
      for (const key of Object.keys(state)) if (key.startsWith('tassel') && key!=='tasselStyle') delete state[key];
      render();
      onChange({ ...state });
      return;
    }
    if (e.target.closest('.pw-reset-all')) { state = {}; rail?.reset();adding=false;render(); onChange({}); return; }
    const btn = e.target.closest('[data-pw]');
    if (btn && !btn.disabled) setField(btn.dataset.pw, btn.dataset.val);
  });
  panelHost.addEventListener('input', e => {
    const colorInput = e.target.closest('[data-pw-color]');
    if (colorInput) {
      if(colorInput.dataset.pwColor==='layerColor')return editPiece(colorInput.dataset.pwColor,colorInput.value,true);
      state[colorInput.dataset.pwColor] = colorInput.value;
      rail?.render(state,selected||activeTab);
      onChange({ ...state },true);
      return;
    }
    const rangeInput = e.target.closest('[data-pw-range]');
    if (rangeInput) {
      const num = Number(rangeInput.value);
      state[rangeInput.dataset.pwRange] = num;
      const out = rangeInput.parentElement.querySelector('output');
      if (out) out.textContent = num + (rangeInput.dataset.unit || '');
      if (rangeInput.closest('[data-pw-shape="tassel"]')) updateProfile?.();
      if (rangeInput.dataset.pwRange === 'umbrellaOpen') {
        const poseVal = num <= 0.1 ? '0' : num >= 0.9 ? '1' : '0.55';
        for (const pBtn of panelHost.querySelectorAll('[data-pw="umbrellaPose"]')) {
          pBtn.setAttribute('aria-pressed', String(pBtn.dataset.val === poseVal));
        }
      }
      onChange({ ...state },true);
    }
  });

  if(!skirtPanel)window.addEventListener('storage',event=>{
    if(dialog.open&&activeTab==='bottom'&&event.key===(window.wwShelfKey||'ww.workshop.shelf.v1'))render();
  });
  if(skirtPanel){render();return {dispose(){rail.dispose();fitEvents?.abort()}};}
  return {
    sync(next) {
      // A save echo during a pointer drag must not unmount its controls.
      if (dialog.open
          && Boolean(isAdmin())===Boolean(panelHost.querySelector('[data-admin-accessories]'))
          && Object.keys(state).length===Object.keys(next||{}).length
          && Object.entries(state).every(([key,value])=>next[key]===value)) return;
      state = separateAprons(next);
      if (dialog.open) render();
    },
    close: closeModal,
  };
}

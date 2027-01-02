import {museumPhoto} from './museum-photo.mjs';
import {galleryRequest,galleryLimit} from './gallery.mjs';
import {parseRevision} from '../public/library/authority.js';
import {refPrefix} from '../public/library/authority-systems.js';
import {shelfRequest,shelfBodyLimit} from './shelf.mjs';
import {parseWear} from '../public/library/wear-order.js';
import {furFields,furColors,furCrowns} from '../public/library/fur-hat-settings.js';
import {clocheFields,clocheColors} from '../public/library/cloche-settings.js';
import {heroFields,heroChoices,heroColors} from '../public/library/hero-settings.js';
import {mediaIdentity} from '../public/library/media-identity.js';
import {patterns} from './continuous-patterns.mjs';
import {validMarks} from '../public/library/section-marks.js';
import {parseLibraryItem} from '../public/experience/beads/recipe.js';
export const accessSchema=`CREATE TABLE IF NOT EXISTS admin_grants(uid TEXT PRIMARY KEY REFERENCES users(id), grants TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admin_applications(id TEXT PRIMARY KEY, uid TEXT UNIQUE NOT NULL REFERENCES users(id), reason TEXT NOT NULL, createdAt INTEGER NOT NULL);
`;
export const mediaAnnotationsSchema=`CREATE TABLE IF NOT EXISTS media_annotations(path TEXT PRIMARY KEY, imageKind TEXT NOT NULL DEFAULT '', photoTone TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '', festivalIds TEXT NOT NULL DEFAULT '[]', note TEXT NOT NULL DEFAULT '', updatedBy TEXT NOT NULL DEFAULT '', updatedAt INTEGER NOT NULL DEFAULT 0);`;
export const mediaAnnotationUpsertSQL=`INSERT INTO media_annotations(path,imageKind,photoTone,title,festivalIds,note,updatedBy,updatedAt) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(path) DO UPDATE SET imageKind=excluded.imageKind,photoTone=excluded.photoTone,title=excluded.title,festivalIds=excluded.festivalIds,note=excluded.note,updatedBy=excluded.updatedBy,updatedAt=excluded.updatedAt`;
const validImageKinds=new Set(['','photo','pattern','drawing']);
const validPhotoTones=new Set(['','color','monochrome']);
export function parseMediaAnnotationInput(raw){
  if(!raw||typeof raw!=='object'||typeof raw.path!=='string')return null;
  const path=mediaIdentity(raw.path.trim());
  if(!path||path.length>512)return null;
  const imageKind=typeof raw.imageKind==='string'?raw.imageKind.trim():'';
  if(!validImageKinds.has(imageKind))return null;
  const photoTone=imageKind==='photo'&&typeof raw.photoTone==='string'?raw.photoTone.trim():'';
  if(!validPhotoTones.has(photoTone))return null;
  const title=typeof raw.title==='string'?raw.title.trim().slice(0,160):'';
  const note=typeof raw.note==='string'?raw.note.trim().slice(0,400):'';
  const rawFestivals=Array.isArray(raw.festivalIds)?raw.festivalIds:[];
  if(rawFestivals.length>24)return null;
  const festivalIds=[];
  for(const id of rawFestivals){
    if(typeof id!=='string'||!/^[a-z0-9-]{2,80}$/.test(id.trim()))return null;
    const clean=id.trim();
    if(!festivalIds.includes(clean))festivalIds.push(clean);
  }
  return {path,imageKind,photoTone,title,festivalIds,note};
}
export function mediaAnnotationsMap(rows){
  const map={};
  for(const row of rows||[]){
    let festivalIds=[];
    try{const parsed=JSON.parse(row.festivalIds||'[]');if(Array.isArray(parsed))festivalIds=parsed;}catch{}
    const path=mediaIdentity(row.path);
    if(Object.hasOwn(map,path)&&(map[path].updatedAt>Number(row.updatedAt)||map[path].updatedAt===Number(row.updatedAt)&&row.path!==path))continue;
    map[path]={path,imageKind:row.imageKind||'',photoTone:row.photoTone||'',title:row.title||'',festivalIds,note:row.note||'',updatedAt:Number(row.updatedAt)||0};
  }
  return map;
}
export const allPermissions=['content','reviews','invites','users'];
const accessColumns=`(SELECT grants FROM admin_grants WHERE uid=users.id) AS grants,
 EXISTS(SELECT 1 FROM admin_applications WHERE uid=users.id) AS pendingAdminApplication`;
export const accessSelect='SELECT users.id,email,role,'+accessColumns+' FROM users';
export function publicAccess(row){
  if(!row)return null;
  const {grants,pendingAdminApplication,...user}=row;
  return {...user,permissions:user.role==='admin'?(grants==null?[...allPermissions]:JSON.parse(grants)):[],pendingAdminApplication:Boolean(pendingAdminApplication)};
}
export function allowed(user,key){
  return user?.role==='admin' && (user.permissions??allPermissions).includes(key);
}
export function routePermission(path){
  if(path.startsWith('/api/admin/reviews'))return 'reviews';
  if(path.startsWith('/api/admin/origins'))return 'reviews';
  if(['/api/admin/revoke','/api/admin/invites'].includes(path))return 'invites';
  if(['/api/admin/role','/api/admin/access'].includes(path))return 'users';
  return 'content';
}
// 内容性质标：键为接口取值，值为展示文案。空值表示取消标注。
export const ORIGINS=new Map([['original','原文'],['translation','AI翻译'],['original-edited','原文·改'],['repost','转载'],['original-work','原创']]);
export const ORIGIN_LABELS=Object.fromEntries(ORIGINS);
// 校验入参：命中白名单则原样返回键，否则返回 ''（表示取消标注）。
export const originValue=input=>typeof input==='string' && ORIGINS.has(input) ? input : '';
export const applicantsSQL=`SELECT a.id,a.uid AS userId,u.email,COALESCE(p.username,'') AS username,a.reason,a.createdAt FROM admin_applications a JOIN users u ON u.id=a.uid LEFT JOIN account_profiles p ON p.uid=a.uid ORDER BY a.createdAt DESC`;
export const rosterSQL='SELECT users.id,email,role,'+accessColumns+",COALESCE((SELECT username FROM account_profiles WHERE uid=users.id),'') AS username FROM users ORDER BY email";
export function grantError(input,actor){
  if(!input || typeof input.userId!=='string' || !input.userId || input.userId===actor.id)return '请选择其他用户';
  if(!Array.isArray(input.permissions) || input.permissions.length>4 || input.permissions.some(p=>!allPermissions.includes(p)) || new Set(input.permissions).size!==input.permissions.length)return '权限无效';
  if(input.applicationId!==undefined && (typeof input.applicationId!=='string'||!input.applicationId))return '申请编号无效';
  return '';
}
export function applicationReason(input){
  const reason=input?.reason ?? '';
  return typeof reason==='string' && reason.length<=500 ? reason.trim() : null;
}
export const profileBodyLimit = 180 * 1024;
export function profileWrite(select='VALUES(?,?,?,?)') {
  return 'INSERT INTO account_profiles(uid,username,city,avatar) '+select+
    ' ON CONFLICT(uid) DO UPDATE SET username=excluded.username,city=excluded.city,avatar=excluded.avatar';
}
export function patchProfileSQL(select="SELECT ?,COALESCE(?,''),COALESCE(?,''),COALESCE(?,'') WHERE TRUE") {
  return 'INSERT INTO account_profiles(uid,username,city,avatar) '+select+
    ' ON CONFLICT(uid) DO UPDATE SET username=COALESCE(?,username),city=COALESCE(?,city),'+
    "avatar=CASE WHEN ? AND avatar<>'' THEN avatar ELSE COALESCE(?,avatar) END";
}
export function patchProfileArgs(uid,input,guard=[]) {
  const username=input.username?.trim() ?? null, city=input.city?.trim() ?? null, avatar=input.avatar ?? null;
  return [uid,username,city,avatar,...guard,username,city,input.initialAvatar===true?1:0,avatar];
}
export const educationSchema = 'CREATE TABLE IF NOT EXISTS account_education (uid TEXT PRIMARY KEY REFERENCES users(id), degree TEXT, university TEXT)';
export const educationWrite = (select='VALUES(?,?,?)') =>
  'INSERT INTO account_education(uid,degree,university) '+select+
  ' ON CONFLICT(uid) DO UPDATE SET degree=COALESCE(excluded.degree,degree),university=COALESCE(excluded.university,university)';
export const preferencesSchema = "CREATE TABLE IF NOT EXISTS account_preferences (uid TEXT PRIMARY KEY REFERENCES users(id), interests TEXT NOT NULL DEFAULT '[]', countries TEXT NOT NULL DEFAULT '[]', wardrobe TEXT NOT NULL DEFAULT '{}', extras TEXT NOT NULL DEFAULT '{}')";
export const preferencesWrite = (select="VALUES(?,COALESCE(?,'[]'),COALESCE(?,'[]'),COALESCE(?,'{}'),COALESCE(?,'{}'))") =>
  'INSERT INTO account_preferences(uid,interests,countries,wardrobe,extras) '+select+
  ' ON CONFLICT(uid) DO UPDATE SET interests=COALESCE(?,interests),countries=COALESCE(?,countries),wardrobe=COALESCE(?,wardrobe),extras=COALESCE(?,extras)';
export const preferencesRead = 'SELECT interests,countries,wardrobe,extras FROM account_preferences WHERE uid=?';
export const IDENTITY_TAG_ALLOWLIST = ['学生','学者','手工艺从业者','游戏美术','独立工作室'];
export const profileRead = `SELECT username,city,avatar,COALESCE(degree,'') AS degree,COALESCE(university,'') AS university
  FROM account_profiles LEFT JOIN account_education USING(uid) WHERE uid=?`;
function validText(value, max) {
  return typeof value === 'string' && value.trim().length <= max && !/[\u0000-\u001f\u007f]/u.test(value);
}
export const adminWardrobeKeys = new Set([
  'staffBadge', 'lanyardColor', 'holderColor', 'cardAccent', 'claspColor',
  'badgeOrientation', 'lanyardLength', 'strapWidth', 'badgeScale', 'badgeTilt', 'chestOffset',
  'armband', 'armbandPin', 'armbandColor', 'armbandTrimColor', 'armbandStyle', 'armbandWidth', 'armbandHeight', 'armbandEase',
]);
const hatColorKeys=new Set([...clocheColors,...furColors].map(([key])=>key));
const hatRanges = new Map([
  ['bagOpen',[.4,1.2]],['bagWidth',[.8,1.25]],['bagBud',[.7,1.6]],['bagPuff',[.6,4]],['bagCore',[.8,1.15]],['bagMouth',[.25,1]],['bagTail',[.5,1.4]],
  ['petalPinch',[0,1]],['petalCount',[3,12]],['flowerCore',[.6,1.6]],['petalWidth',[.65,1.35]],['petalLength',[.65,1.35]],['petalDepth',[.5,3.6]],['petalCup',[0,45]],['petalTwist',[-40,40]],
  ['flowerZ',[-10,30]],['flowerX',[0,100]],['flowerY',[0,100]],['flowerScale',[.5,1.6]],['flowerTurn',[-180,180]],
  ['agLength',[2,11]],['agSpread',[.15,.9]],['agSwing',[0,2]],['agSoftness',[0,1]],['agDamping',[2,14]],
  ...heroFields.map(([k,,min,max])=>[k,[min,max]]),
  ...furFields.map(([k,,min,max])=>[k,[min,max]]),
  ...clocheFields.map(([k,,min,max])=>[k,[min,max]]),
  ['aduHeight',[.28,.61]],['aduBase',[.275,.34]],['aduFlare',[.435,.78]],['aduTilt',[0,28]],
  ['aduCurve',[-.09,.12]],['aduEase',[0,1]],['aduFolds',[3,14]],['aduScallop',[0,.46]],['aduVelvet',[0,1]],['aduCordLength',[.06,.25]],
  ['birzaiHeight',[12,21]],['birzaiTaper',[.48,.82]],['birzaiBrim',[1,5]],['birzaiSlope',[0,50]],
  ...['tassel','yuden','simuna'].flatMap(id => [
    [id+'WearPitch',[-12,12]], [id+'WearRoll',[-12,12]], [id+'WearYaw',[-30,30]],
  ]),
  ['tasselTopSlope',[8,32]], ['tasselTopWidth',[.7,1.5]], ['tasselTieLength',[.6,1.6]],
  ['tasselHeight',[.85,1.25]], ['tasselWidth',[.98,1.12]], ['tasselBrim',[.75,1.3]],
  ['tasselDensity',[.5,1.5]], ['tasselStiffness',[.5,1.8]],
  ['simunaCrownHeight',[.85,1.2]], ['simunaCrownSlope',[8,30]],
  ['simunaRibbonWidth',[.7,1.3]], ['simunaRimWidth',[.6,1.5]],
]);
function validHatField(key, value) {
  if(key==='wearLayers')return !!parseWear(value);
  if(key==='heroBand')return value==='none'||value==='yi-hero-band';
  if(key==='agTuftStyle')return value==='fine'||value==='classic';
  if(key==='furCrown')return furCrowns.some(([id])=>value===id);
  if(key==='agColor'||Object.hasOwn(heroColors,key)||hatColorKeys.has(key))return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
  const choice=heroChoices.find(([name])=>name===key);
  if(choice)return choice[2].some(([v])=>v===value);
  if(key==='petalCount'&&!Number.isInteger(value))return false;
  if(key==='bagStyle')return ['stripe','sprig','pink','red','rim'].includes(value);
  if(['petalColor','coreColor','bagColor','bagLining','bagGreen'].includes(key))return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
  if (key==='flower') return ['none','tsubaki-bag','mosuo-flower','five-petal-flower'].includes(value);
  if (key==='flowerUse') return ['chest','hair'].includes(value);
  if (key==='aduSurface') return value==='smooth'||value==='wrapped';
  if (key==='aduCord') return value==='on'||value==='off';
  if (key==='aduFolds'&&!Number.isInteger(value)) return false;
  if (key==='fezStyle') return value==='fes' || value==='naoussa';
  if (key==='fezTassel') return value==='on' || value==='off';
  if (key==='knotDiameter') return Number.isFinite(value)&&value>=.024&&value<=.12;
  if (key==='hatKnotColor'||key==='knotColor'||key==='tasselTieColor'||key==='fezSilk'||key==='birzaiColor') return typeof value==='string' && /^#[0-9a-f]{6}$/i.test(value);
  const range = hatRanges.get(key);
  return !range || (Number.isFinite(value) && value>=range[0] && value<=range[1]);
}
const wardrobeKeys = new Set([
  ...hatColorKeys,'furCrown',
  'wearLayers',
  'lensAspect','bridgeWidth','bridgeRise','frameTilt','faceDistance','faceCurve','lenses','pads','padHeight','padSpread','padOpacity','sleeveLength','sleeveOpacity','temples','templeRadius','earHook','earGrip','nosePad','browColor',
  'monocleSide','retainer','cordLength','cordColor','galleryDepth','slitHeight','snowCurve','snowDepth','engraving','snowStrap',
  'glasses', 'frameColor', 'frameShape', 'frameSize', 'frameThickness', 'lensColor', 'lensOpacity', 'glassesHeight',
  'agColor','agTuftStyle','heroBand',...heroChoices.map(([key])=>key),...Object.keys(heroColors),
  'bagStyle','bagColor','bagLining','bagGreen','flower','flowerUse','petalColor','coreColor', ...hatRanges.keys(), 'aduSurface','aduCord','birzaiColor','tasselTieColor',
  'simunaApron','simunaHat','simunaShirt','simunaBraid','simunaRed','simunaMulti',
  'apronWidth','apronLength','folds','tapeWidth','apronColor','ribbonLength','ribbonColor',
  'braidLength','beadSize','drop','shirtWidth','hemEase','sleeveEase',
  'skinColor', 'hairColor', 'eyeColor', 'expression', 'eyeShape', 'eyeMode', 'eyeSpacing', 'eyeHeight', 'eyeSize', 'scalpStyle', 'blush',
  'ears', 'earrings', 'earColor', 'jewelry', 'jewelryColor', 'necklacePreset', 'necklaceWidth', 'necklaceArc', 'necklaceCordLength', 'necklaceFringe', 'beadShape', 'necklaceLength', 'necklaceLayers', 'beadDiameter',
  'plainApron','plainLength','plainWidth','apronFabric','plainColor',
  'uaLength','uaFull','uaGather','uaLevel','uaAbove','uaBelow','uaDepth','uaGap','uaWidth','uaTail','uaBias','uaSpread','uaSwing','uaBend','uaElastic','uaThickness','uaFriction','uaBlack','uaTie','uaWeave','kraika',
  'barkLength','barkWidth','barkFolds','barkTail','barkDrop','barkWrap','atayalLength','atayalWidth','atayalSleeve','atayalDrop','atayalSwing',
  'barkBelt', 'barkSource', 'top', 'topColor', 'bottom', 'bottomColor', 'shoes', 'shoesColor',
  'pastladTie','pastlad_instep', 'pastlad_shoeLength', 'pastlad_toe', 'pastlad_toeHeight', 'pastlad_quarter', 'pastlad_thickness', 'pastlad_gathers', 'pastlad_pleatDepth', 'pastlad_strap', 'pastlad_height', 'pastlad_turns', 'waistKnot', 'waistColor', 'sockLength', 'sockColor',
  'braidStyle', 'crownProfile', 'hat', 'hatColor', 'hatKnotColor', 'fezTassel', 'fezSilk', 'fezStyle', 'yudenMode', 'buryatPreset', 'tasselColor', 'tasselStyle', 'tasselFlaps', 'tasselLength', 'tasselFurTurn', 'tasselEarCut', 'tasselEarOffset', 'tasselEarDepth', 'headband', 'headbandColor', 'headbandAccent', 'norseLook',
  'pendant', 'pendantPreset', 'knotColor', 'knotDiameter', 'bracelet', 'garmentPreset', 'pleatedPreset', 'estonianFabric', 'estonianBelt', 'estonianWeave', 'estonianThread', 'estonianFlower', 'estonianSleeve',
  'legWarmers', 'legWarmerColor', 'umbrella', 'umbrellaColor', 'umbrellaOpen',
  ...adminWardrobeKeys,
]);
const identityFields = ['residenceRegion','origin','originRegion','ethnicity','occupation'];
export function normalizePreferences(input, existingExtras = {}, user = null) {
  const isAdmin = user?.role === 'admin';
  const interests = input.interests === undefined ? null : JSON.stringify([...new Set(input.interests.map(s => s.trim()).filter(Boolean))]);
  const countries = input.countries === undefined ? null : JSON.stringify([...new Set(input.countries)]);
  let wardrobe = null;
  if (input.wardrobe !== undefined) {
    const clean = {};
    for (const [k, v] of Object.entries(input.wardrobe)) {
      if (!wardrobeKeys.has(k) || (adminWardrobeKeys.has(k) && !isAdmin) || v === null || v === '' || v === undefined) continue;
      if (!validHatField(k,v)) continue;
      clean[k] = typeof v === 'number' ? v : String(v).trim();
    }
    wardrobe = JSON.stringify(clean);
  }
  const hasExtras = identityFields.some(key=>input[key]!==undefined) || input.workshopLook !== undefined || input.visitedCountries !== undefined || input.identityTags !== undefined || input.favorites !== undefined || input.pinnedWorks !== undefined;
  let extras = null;
  if (hasExtras) {
    const merged = { ...(existingExtras && typeof existingExtras === 'object' ? existingExtras : {}) };
    for(const key of identityFields) if(input[key]!==undefined) merged[key]=input[key].trim();
    if (input.visitedCountries !== undefined) merged.visitedCountries = [...new Set(input.visitedCountries)];
    if (input.identityTags !== undefined) merged.identityTags = [...new Set(input.identityTags.filter(t => IDENTITY_TAG_ALLOWLIST.includes(t)))];
    if (input.favorites !== undefined) {
      const seen = new Set();
      merged.favorites = [];
      for (const item of input.favorites) {
        const href = item.href.trim();
        if (seen.has(href)) continue;
        seen.add(href);
        const clean = { href, title: item.title.trim() };
        if (item.cover && typeof item.cover === 'string' && item.cover.trim()) clean.cover = item.cover.trim();
        if (item.kind && typeof item.kind === 'string' && item.kind.trim()) clean.kind = item.kind.trim();
        if (item.reading) clean.reading = item.reading;
        if (item.recommended) clean.recommended = true;
        merged.favorites.push(clean);
      }
    }
    if (input.workshopLook !== undefined) merged.workshopLook = input.workshopLook;
    if (input.pinnedWorks !== undefined) merged.pinnedWorks = [...new Set(input.pinnedWorks.map(s => s.trim()).filter(Boolean))];
    extras = JSON.stringify(merged);
  }
  return [interests, countries, wardrobe, extras];
}
function preferencesError(input) {
  if(identityFields.some(key=>input[key]!==undefined && !validText(input[key],80))) return '个人资料每项最多 80 个字符';
  if (input.workshopLook !== undefined) {
    const look = input.workshopLook;
    if (!look || typeof look !== 'object' || Array.isArray(look)) return '试搭格式错误';
    if (new TextEncoder().encode(JSON.stringify(look)).length > 160 * 1024) return '搭配超过 160 KiB，请减少作品后再保存';
    const schemas = {earrings:'ww-bead-weave',skirt:'ww-layered-skirt', pendant:'ww-ethnic-pendant', bracelet:'ww-bead-strand', necklace:'ww-bead-strand', hand:'hand-print'};
    for (const [slot, item] of Object.entries(look)) {
      const woven=item?.payload?.schema==='ww-bead-weave';
      if(woven&&({band:'bracelet',ear:'earrings',collar:'necklace',gerdan:'necklace',choker:'necklace'})[item.payload.kind]!==slot)return '珠织佩戴位置无效';
      if (!Object.hasOwn(schemas,slot) || !item || typeof item.id !== 'string' || !validText(item.id,120) ||
          typeof item.name !== 'string' || !validText(item.name,120) || (!woven && item.payload?.schema !== schemas[slot] && !(slot==='hand' && ['ww-ethnic-pendant','ww-bead-strand','ww-layered-skirt'].includes(item.payload?.schema)))) return '试搭作品无效';
      if (item.side!==undefined && (slot!=='hand'||!['left','right'].includes(item.side))) return '手持侧别无效';
      if (slot === 'hand' && item.payload.schema==='hand-print' && !/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(item.payload.image)) return '手持图案无效';
    }
  }
  if (input.interests !== undefined) {
    if (!Array.isArray(input.interests) || input.interests.length > 30 || input.interests.some(s => !validText(s, 32) || !s.trim()))
      return '兴趣主题词最多 30 个，每个不超过 32 字';
  }
  if (input.countries !== undefined) {
    if (!Array.isArray(input.countries) || input.countries.length > 80 || input.countries.some(c => typeof c !== 'string' || !/^\d{3}$/.test(c)))
      return '国别代码无效';
  }
  if (input.visitedCountries !== undefined) {
    if (!Array.isArray(input.visitedCountries) || input.visitedCountries.length > 120 || input.visitedCountries.some(c => typeof c !== 'string' || !/^\d{3}$/.test(c)))
      return '去过的国别代码无效';
  }
  if (input.identityTags !== undefined) {
    if (!Array.isArray(input.identityTags) || input.identityTags.length > 6 || input.identityTags.some(t => typeof t !== 'string' || !IDENTITY_TAG_ALLOWLIST.includes(t)))
      return '身份标签无效';
  }
  if (input.favorites !== undefined) {
    if (!Array.isArray(input.favorites) || input.favorites.length > 36) return '个人收藏最多 36 条';
    for (const item of input.favorites) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return '收藏条目格式无效';
      if (!validText(item.href, 200) || !item.href.trim().startsWith('#/')) return '收藏地址无效';
      if (!validText(item.title, 120) || !item.title.trim()) return '收藏标题无效';
      if (item.cover !== undefined && item.cover !== '' && (!validText(item.cover, 240) || !item.cover.trim().startsWith('/'))) return '收藏封面地址无效';
      if (item.reading !== undefined && !['已读','在读','想读',''].includes(item.reading)) return '阅读状态无效';
      if (item.recommended !== undefined && typeof item.recommended !== 'boolean') return '推荐状态无效';
      if (item.kind !== undefined && !validText(item.kind, 24)) return '收藏分类无效';
    }
  }
  if (input.pinnedWorks !== undefined) {
    if (!Array.isArray(input.pinnedWorks) || input.pinnedWorks.length > 12 || input.pinnedWorks.some(s => !validText(s, 80) || !s.trim()))
      return '工坊陈列列表无效';
  }
  if (input.wardrobe !== undefined) {
    if (!input.wardrobe || typeof input.wardrobe !== 'object' || Array.isArray(input.wardrobe)) return '装扮配置格式错误';
    for (const [k, v] of Object.entries(input.wardrobe)) {
      if (!wardrobeKeys.has(k)) continue;
      if(k==='wearLayers'){if(!parseWear(v))return '穿搭层次格式错误';continue;}
      if (v != null && v !== '' && !validHatField(k,v)) return k.startsWith('hero')?'英雄带参数无效':k.startsWith('flower')?'装饰花款式或位置参数无效':'帽饰参数超出范围或颜色格式无效';
      if (v !== null && v !== undefined && typeof v !== 'string' && typeof v !== 'number') return '装扮选项无效';
      if (typeof v === 'string' && (!validText(v, 32))) return '装扮选项无效';
      if (typeof v === 'number' && !Number.isFinite(v)) return '装扮数值无效';
    }
    if (JSON.stringify(input.wardrobe).length > 4096) return '装扮配置过大';
  }
  return '';
}
function educationError(input) {
  if (input.degree !== undefined && !validText(input.degree,48)) return '学历最多 48 个字符';
  if (input.university !== undefined && !validText(input.university,120)) return '院校最多 120 个字符';
  return '';
}
export function registrationError(input) {
  if (!validText(input.username,48) || !input.username.trim()) return '请填写用户名，最多 48 个字符';
  return educationError(input);
}
function parseJSON(text, fallback) {
  try { return text ? JSON.parse(text) : fallback; } catch { return fallback; }
}
export function withProfile(user, profile, prefs) {
  const extras = parseJSON(prefs?.extras, {});
  const wardrobe = parseJSON(prefs?.wardrobe, {});
  if (user?.role !== 'admin' && wardrobe && typeof wardrobe === 'object') {
    for (const key of adminWardrobeKeys) delete wardrobe[key];
  }
  return {
    ...user,
    username:'',city:'',avatar:'',degree:'',university:'',
    ...profile,
    interests: parseJSON(prefs?.interests, []),
    countries: parseJSON(prefs?.countries, []),
    wardrobe,
    ...Object.fromEntries(identityFields.filter(key=>typeof extras[key]==='string').map(key=>[key, extras[key]])),
    visitedCountries: Array.isArray(extras.visitedCountries) ? extras.visitedCountries : [],
    identityTags: Array.isArray(extras.identityTags) ? extras.identityTags : [],
    favorites: Array.isArray(extras.favorites) ? extras.favorites : [],
    ...(extras.workshopLook ? {workshopLook:extras.workshopLook} : {}),
    pinnedWorks: Array.isArray(extras.pinnedWorks) ? extras.pinnedWorks : [],
  };
}
export function validateProfile(input) {
  if (!input || typeof input!=='object' || Array.isArray(input)) return '账户资料格式错误';
  if (input.username!==undefined && !validText(input.username,48)) return '用户名最多 48 个字符';
  if (input.city!==undefined && !validText(input.city,80)) return '常住地最多 80 个字符';
  if (input.initialAvatar!==undefined && typeof input.initialAvatar!=='boolean') return '头像参数错误';
  const invalidEducation=educationError(input);
  if (invalidEducation) return invalidEducation;
  const invalidPrefs=preferencesError(input);
  if (invalidPrefs) return invalidPrefs;
  if (input.avatar===undefined || input.avatar==='') return '';
  if (typeof input.avatar!=='string' || input.avatar.length>174787 ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(input.avatar)) return '请上传 128 KiB 以内的 JPEG 头像';
  try {
    const bytes=atob(input.avatar.slice(23));
    if (bytes.length<=131072 && bytes.startsWith('\xff\xd8\xff') && bytes.endsWith('\xff\xd9')) return '';
  } catch {}
  return '头像文件格式无效';
}

const utf8 = new TextEncoder();
const daySeconds = 86400;
export const sessionLifetime = 30 * daySeconds;
export function sessionRenewal(expires, now) {
  const next = now + sessionLifetime * 1000;
  return expires > now && next - expires >= daySeconds * 1000 ? next : null;
}
export const renewSessionSQL = 'UPDATE sessions SET expires=? WHERE token=? AND expires=? AND expires>?';
const bodyLimit = 4096;
const cookieFlags = '; Path=/; HttpOnly; Secure; SameSite=Strict';
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
const randomHex = size => hex(crypto.getRandomValues(new Uint8Array(size)));
const digest = async text => hex(await crypto.subtle.digest('SHA-256', utf8.encode(text)));
const activeSessionJoin=' JOIN sessions ON sessions.uid=users.id WHERE token=? AND expires>?';
export const sessionQuery=accessSelect+activeSessionJoin;
export const sessionStatusQuery='SELECT users.id,email,role,expires,'+accessColumns+' FROM users'+activeSessionJoin;
const activeInvite = 'hash=? AND revoked=0 AND usedBy IS NULL AND expires>?';

function reply(status, body, extra = {}) {
  return Response.json(body, {status, headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff', ...extra}});
}
const error = (status, message) => reply(status, {error:message});

function sessionToken(request) {
  const token = /(?:^|;\s*)ww_session=([0-9a-f]{64})(?:;|$)/.exec(request.headers.get('Cookie') || '')?.[1];
  return token || '';
}

async function sessionHash(request) {
  const token = sessionToken(request);
  return token ? digest(token) : '';
}

export async function currentAccount(request, db) {
  const hash = await sessionHash(request);
  return hash ? publicAccess(await db.prepare(sessionQuery).bind(hash,Date.now()).first()) : null;
}

async function readBody(request, limit = bodyLimit) {
  if (request.headers.get('Origin') !== new URL(request.url).origin)
    throw error(403, '请从本站提交');
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || ''))
    throw error(415, '需要 JSON 请求');
  if (Number(request.headers.get('Content-Length')) > limit) throw error(413,'请求过大');
  const reader = request.body?.getReader();
  if (!reader) throw error(400,'缺少请求内容');
  const decoder = new TextDecoder();
  let size = 0, text = '';
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) { await reader.cancel(); throw error(413,'请求过大'); }
    text += decoder.decode(value, {stream:true});
  }
  try {
    const data = JSON.parse(text + decoder.decode());
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {}
  throw error(400, 'JSON 格式无效');
}

async function derive(password, salt) {
  const key = await crypto.subtle.importKey('raw', utf8.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bytes = Uint8Array.from(salt.match(/../g), pair => parseInt(pair,16));
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes,iterations:100000}, key, 256));
}

async function limitAttempts(request, db, email) {
  const now = Date.now(), expires = now + 10 * 60 * 1000;
  const keys = await Promise.all(['ip:' + (request.headers.get('CF-Connecting-IP') || 'local'), 'email:' + email].map(digest));
  const query = 'INSERT INTO auth_attempts(key,expires,attempts) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 RETURNING attempts';
  const [,ip,account] = await db.batch([
    db.prepare('DELETE FROM auth_attempts WHERE expires<=?').bind(now),
    ...keys.map(key => db.prepare(query).bind(key,expires)),
  ]);
  return ip.results[0].attempts <= 60 && account.results[0].attempts <= 15;
}

async function authenticate(request, db, action, body) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body.password;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || !password.length || password.length > 1024)
    return error(422,'请填写有效邮箱和密码');
  if (!await limitAttempts(request, db, email)) return error(429,'尝试次数过多，请十分钟后再试');

  let user;
  if (action === 'register') {
    const invalidProfile=registrationError(body);
    if(invalidProfile)return error(422,invalidProfile);
    const code = typeof body.invite === 'string' ? body.invite.trim() : '';
    const invite = await digest(code);
    const invalid = () => error(403,'请填写有效且未使用的邀请码');
    if (!code || !await db.prepare('SELECT id FROM invites WHERE ' + activeInvite).bind(invite,Date.now()).first()) return invalid();
    const id = crypto.randomUUID(), salt = randomHex(16), hash = await derive(password,salt);
    const now = Date.now();
    const [inserted,,available] = await db.batch([
      db.prepare('INSERT INTO users(id,email,salt,hash) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM invites WHERE ' + activeInvite + ') ON CONFLICT(email) DO NOTHING')
        .bind(id,email,salt,hash,invite,now),
      db.prepare('UPDATE invites SET usedBy=? WHERE ' + activeInvite + ' AND EXISTS (SELECT 1 FROM users WHERE id=?)').bind(id,invite,now,id),
      db.prepare('SELECT id FROM invites WHERE ' + activeInvite).bind(invite,now),
      db.prepare("INSERT INTO account_profiles(uid,username,city,avatar) SELECT id,?,'','' FROM users WHERE id=?").bind(body.username.trim(),id),
      db.prepare('INSERT INTO account_education(uid,degree,university) SELECT id,?,? FROM users WHERE id=?').bind(body.degree?.trim() || null, body.university?.trim() || null,id),
    ]);
    if (!inserted.meta.changes) return available.results.length ? error(409,'邮箱已注册，请登录') : invalid();
    user = {id,email,role:'reader'};
  } else {
    const record = await db.prepare('SELECT id,email,role,salt,hash FROM users WHERE email=?').bind(email).first();
    const actual = await derive(password, record?.salt || '00'.repeat(16));
    const expected = record?.hash || '00'.repeat(32);
    let mismatch = actual.length ^ expected.length;
    for (let i=0; i<actual.length; i++) mismatch |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
    if (!record || mismatch) return error(401,'邮箱或密码错误');
    user = {id:record.id,email,role:record.role};
  }
  const token = randomHex(32);
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expires<=? OR token=?').bind(Date.now(),await sessionHash(request)),
    db.prepare('INSERT INTO sessions(token,uid,expires) VALUES(?,?,?)').bind(await digest(token), user.id, Date.now()+sessionLifetime*1000),
  ]);
  const prefs = await readPreferences(db, user.id);
  return reply(200,{user:withProfile(publicAccess(await db.prepare(accessSelect+' WHERE users.id=?').bind(user.id).first()),await db.prepare(profileRead).bind(user.id).first(),prefs)},{'Set-Cookie':'ww_session='+token+cookieFlags+'; Max-Age='+sessionLifetime});
}

export const sectionWriteSQL='INSERT INTO section_edits(id,revision,changes) SELECT ?,1,? WHERE ?=0 OR EXISTS(SELECT 1 FROM section_edits WHERE id=?) ON CONFLICT(id) DO UPDATE SET revision=section_edits.revision+1,changes=excluded.changes WHERE section_edits.revision=?';
export const sectionHistorySchema='CREATE TABLE IF NOT EXISTS section_edit_history (id TEXT NOT NULL, revision INTEGER NOT NULL, changes TEXT NOT NULL, editor TEXT NOT NULL, savedAt INTEGER NOT NULL, PRIMARY KEY (id, revision))';
export const sectionHistoryInsertSQL='INSERT OR REPLACE INTO section_edit_history(id,revision,changes,editor,savedAt) VALUES(?,?,?,?,?)';
export function validPasswordChange(input){
  if(!input || typeof input.currentPassword!=='string' || !input.currentPassword.length || input.currentPassword.length>1024)return '请填写当前密码';
  if(typeof input.newPassword!=='string' || input.newPassword.length<8 || input.newPassword.length>1024)return '新密码至少 8 个字符';
  if(input.newPassword===input.currentPassword)return '新密码不能与当前密码相同';
  return '';
}
export function sectionPayload({changes,scanPercent,marks}){
  return JSON.stringify(scanPercent===undefined&&!marks?.length?changes:{changes,scanPercent,marks});
}
export function validSection(input){
  if(typeof input?.id==='string'&&input.id.startsWith(refPrefix)){
    if(input.marks||input.scanPercent!==undefined)return false;
    try{parseRevision(input.id,input.changes);}catch{return false;}
  }
  return typeof input?.id==='string' && input.id.length>0 && input.id.length<=1024 &&
    (input.scanPercent===undefined || (Number.isFinite(input.scanPercent) && input.scanPercent>=8 && input.scanPercent<=75)) &&
    Number.isSafeInteger(input.revision) && input.revision>=0 && Array.isArray(input.changes) &&
    input.changes.every(row=>Array.isArray(row) && row.length===3 && Number.isSafeInteger(row[0]) && row[0]>=0 && typeof row[1]==='string' && typeof row[2]==='string') && validMarks(input.marks,input.changes);
}
function grantGuard(permission){
  return "EXISTS ("+sessionQuery+" AND role='admin' AND (NOT EXISTS(SELECT 1 FROM admin_grants WHERE uid=users.id) OR EXISTS(SELECT 1 FROM admin_grants,json_each(grants) WHERE uid=users.id AND value='"+permission+"')))";
}
async function changeAccess(db,actor,token,input){
  const invalid=grantError(input,actor);
  if(invalid)return error(422,invalid);
  const {userId,permissions,applicationId=null}=input;
  const guard=grantGuard('users')+' AND (? IS NULL OR EXISTS(SELECT 1 FROM admin_applications WHERE uid=? AND id=?))';
  const now=Date.now(), args=[token,now,applicationId,userId,applicationId];
  const [saved]=await db.batch([
    db.prepare('INSERT INTO admin_grants SELECT id,? FROM users WHERE id=? AND '+guard+' ON CONFLICT(uid) DO UPDATE SET grants=excluded.grants').bind(JSON.stringify(permissions),userId,...args),
    db.prepare('UPDATE users SET role=? WHERE id=? AND '+guard).bind(permissions.length?'admin':'reader',userId,...args),
    db.prepare('DELETE FROM sessions WHERE uid=? AND '+guard).bind(userId,...args),
    db.prepare('DELETE FROM admin_applications WHERE uid=? AND '+guard).bind(userId,...args),
  ]);
  return saved.meta.changes?reply(200,{ok:true}):error(409,'用户或申请已变更');
}

async function ensurePreferencesSchema(db) {
  try { await db.prepare(preferencesSchema).run(); } catch {}
  try { await db.prepare("ALTER TABLE account_preferences ADD COLUMN extras TEXT NOT NULL DEFAULT '{}'").run(); } catch {}
}

async function readPreferences(db, uid) {
  try {
    return await db.prepare(preferencesRead).bind(uid).first();
  } catch {
    await ensurePreferencesSchema(db);
    try { return await db.prepare(preferencesRead).bind(uid).first(); } catch { return null; }
  }
}


export const beadLibrarySchema='CREATE TABLE IF NOT EXISTS bead_libraries(owner TEXT PRIMARY KEY,revision INTEGER NOT NULL,items TEXT NOT NULL)';
// An administrator provisioned directly has no delegated grant, even when
// a delegated user has been given all four dashboard permissions.
export async function beadLibrary(query,token,method,input){
  const session=token&&await query(sessionQuery,[token,Date.now()]);
  const canPublish=session?.role==='admin'&&session.grants==null;
  const owner=session?'user:'+session.id:null;
  const fail=(code,error)=>[code,{error}];
  const site=input?.scope==='site';
  if(method!=='GET'){
    if(!owner)return fail(401,'请登录后保存个人预设。');
    if(!['PUT','DELETE'].includes(method)||!['site','mine'].includes(input?.scope))return fail(400,'无效的珠库操作。');
    if(site&&!canPublish)return fail(403,'仅顶级管理员可以更改全站珠库。');
  }
  const read=async key=>{
    const row=await query('SELECT revision,items FROM bead_libraries WHERE owner=?',[key]);
    return {revision:row?.revision??0,items:JSON.parse(row?.items??'[]')};
  };
  if(method==='GET'){
    const [published,mine]=await Promise.all([read('site'),owner?read(owner):null]);
    return [200,{site:published,mine,canPublish}];
  }
  const {id,revision}=input;
  if(typeof id!=='string'||!/^(?:[0-9a-f-]{36}|(?:base|classic|sample|studio)-[a-zA-Z0-9-]{1,48})$/.test(id))
    return fail(422,'珠库编号无效。');
  const key=site?'site':owner,library=await read(key);
  if(revision!==library.revision)return fail(409,'珠库已有更新，请刷新后重试。');
  const items=library.items.filter(row=>row.id!==id);
  if(method==='DELETE'){
    if(site&&/^(base|classic|sample|studio)-/.test(id))items.push({id,deleted:true});
    else if(items.length===library.items.length)return fail(404,'找不到这条预设。');
  }else{
    let item;
    try{item=parseLibraryItem(input.item);}catch(e){return fail(422,e.message);}
    if(item.kind==='shape'){
      if(!site)return fail(403,'个人库只可保存珠子预设。');
      item.form.id=id;
    }
    if((id.startsWith('base-')&&item.kind!=='shape')||(/^(classic|sample|studio)-/.test(id)&&item.kind!=='preset')||
       library.items.some(row=>row.id===id&&row.kind&&row.kind!==item.kind))return fail(422,'珠库条目类型不匹配。');
    items.push({id,...item});
  }
  if(items.length>384)return fail(422,'珠库已满，请先移除不用的样珠。');
  // Recheck session and privilege atomically with the revision.
  const guard=sessionQuery+' AND users.id=?'+(site?" AND role='admin' AND NOT EXISTS(SELECT 1 FROM admin_grants WHERE uid=users.id)":'');
  const sql='INSERT INTO bead_libraries(owner,revision,items) SELECT ?,?,? WHERE EXISTS ('+guard+') ON CONFLICT(owner) DO UPDATE SET revision=excluded.revision,items=excluded.items WHERE bead_libraries.revision=? RETURNING revision';
  const saved=await query(sql,[key,revision+1,JSON.stringify(items),token,Date.now(),session.id,revision]);
  return saved?[200,{revision:saved.revision,items}]:fail(409,'权限或珠库已更新，请刷新后重试。');
}

async function route(request, db, contributions) {
  const {pathname} = new URL(request.url);
  if(pathname==='/api/auth/gallery'){
    const user=await currentAccount(request,db);
    const input=user&&request.method==='POST'?await readBody(request,galleryLimit):null;
    return reply(...await galleryRequest(user,allowed(user,'reviews'),request.method,new URL(request.url).searchParams,input,
      async(sql,args)=>(await db.prepare(sql).bind(...args).all()).results,
      statements=>db.batch(statements.map(([sql,args])=>db.prepare(sql).bind(...args)))));
  }
  if(pathname==='/api/auth/shelf'){
    const user=await currentAccount(request,db);
    const input=user&&request.method==='POST'?await readBody(request,shelfBodyLimit):null;
    return reply(...await shelfRequest(user?.id,request.method,input,new URL(request.url).searchParams.get('revision'),
      async(sql,args)=>(await db.prepare(sql).bind(...args).all()).results,
      async statements=>{
        const result=await db.batch(statements.map(([sql,args])=>db.prepare(sql).bind(...args)));
        return result[0].meta.changes;
      }));
  }
  if(pathname==='/api/auth/patterns'){
    const input=request.method==='GET'?null:await readBody(request,32768);
    const query=async(sql,args,mode='get')=>{
      const stmt=db.prepare(sql);
      if(mode==='run')return stmt.run();
      const bound=stmt.bind(...args);
      return mode==='all'?(await bound.all()).results:bound.first();
    };
    const page=Number(new URL(request.url).searchParams.get('page'));
    return reply(...await patterns(query,await currentAccount(request,db),request.method,input,page));
  }
  if(pathname==='/api/bead-library'){
    const input=request.method==='GET'?null:await readBody(request,8192);
    await db.prepare(beadLibrarySchema).run();
    return reply(...await beadLibrary((sql,args)=>db.prepare(sql).bind(...args).first(),await sessionHash(request),request.method,input));
  }
  if (request.method === 'GET' && pathname === '/api/auth/session') {
    const token = sessionToken(request);
    if (!token) return reply(200, {user:null});
    const hash = await digest(token);
    const now = Date.now();
    const session = await db.prepare(sessionStatusQuery).bind(hash, now).first();
    if (!session) return reply(200, {user:null});
    const {expires, ...account} = session;
    const next = sessionRenewal(expires, now);
    const headers = {};
    if (next) {
      const result = await db.prepare(renewSessionSQL).bind(next, hash, expires, Date.now()).run();
      if (result.meta.changes) headers['Set-Cookie'] = 'ww_session=' + token + cookieFlags + '; Max-Age=' + sessionLifetime;
    }
    const prefs = await readPreferences(db, account.id);
    const profile = await db.prepare(profileRead).bind(account.id).first();
    return reply(200, {user:withProfile(publicAccess(account), profile, prefs)}, headers);
  }
  if(pathname==='/api/auth/contributions' && request.method==='GET'){
    const user=await currentAccount(request,db);
    return user ? reply(200,contributions[user.id] ?? {created:[],revised:[]}) : error(401,'请先登录');
  }
  if(pathname==='/api/section-edits' && request.method==='GET'){
    const id=new URL(request.url).searchParams.get('id');
    const query=id?db.prepare('SELECT * FROM section_edits WHERE id=?').bind(id):db.prepare("SELECT * FROM section_edits WHERE id NOT LIKE 'site-collage:%'");
    return reply(200,(await query.all()).results);
  }
  if(pathname==='/api/media-annotations' && request.method==='GET'){
    try{
      const rows=(await db.prepare('SELECT path,imageKind,photoTone,title,festivalIds,note,updatedAt FROM media_annotations').all()).results;
      return reply(200,{annotations:mediaAnnotationsMap(rows)});
    }catch{
      return reply(200,{annotations:{}});
    }
  }
  if(pathname==='/api/origins' && request.method==='GET'){
    try{
      const rows=(await db.prepare('SELECT digest, origin FROM content_origins').all()).results;
      return reply(200,{origins:Object.fromEntries(rows.map(row=>[row.digest,row.origin]))});
    }catch{
      return reply(200,{origins:{}});
    }
  }
  const admin = pathname === '/api/admin' || pathname.startsWith('/api/admin/');
  let actor, token;
  if (admin) {
    token = await sessionHash(request);
    actor = token && publicAccess(await db.prepare(sessionQuery).bind(token,Date.now()).first());
    if (!actor || actor.role !== 'admin') return error(actor ? 403 : 401,'请使用管理员账号登录');
    if(pathname!=='/api/admin' && !allowed(actor,routePermission(pathname)))return error(403,'缺少此项权限');
    if(pathname==='/api/admin/museum-photo'&&request.method==='GET')return museumPhoto(new URL(request.url).searchParams.get('id'));
    if(pathname==='/api/admin/section-edits' && request.method==='PUT'){
      const input=await readBody(request,262144);
      if(!validSection(input))return error(422,'小节内容无效');
      const {id,revision}=input;
      const payload=sectionPayload(input);
      const result=await db.prepare(sectionWriteSQL).bind(id,payload,revision,id,revision).run();
      if(!result.meta.changes)return error(409,'该小节已被修改，请刷新核对');
      try { await db.prepare(sectionHistoryInsertSQL).bind(id,revision+1,payload,actor.id,Date.now()).run(); } catch {}
      return reply(200,{revision:revision+1});
    }
    if(pathname==='/api/admin/media-annotations' && request.method==='PUT'){
      const input=await readBody(request,524288);
      const list=Array.isArray(input?.items)?input.items:(input?.path?[input]:null);
      if(!list||!list.length||list.length>500)return error(422,'图像标注数据无效');
      const parsed=[];
      for(const row of list){
        const clean=parseMediaAnnotationInput(row);
        if(!clean)return error(422,'存在无效的图像标注项');
        parsed.push(clean);
      }
      const now=Date.now();
      await db.batch(parsed.map(item=>db.prepare(mediaAnnotationUpsertSQL).bind(item.path,item.imageKind,item.photoTone,item.title,JSON.stringify(item.festivalIds),item.note,actor.id,now)));
      const rows=(await db.prepare('SELECT path,imageKind,photoTone,title,festivalIds,note,updatedAt FROM media_annotations').all()).results;
      return reply(200,{saved:parsed.length,annotations:mediaAnnotationsMap(rows)});
    }
    if(pathname==='/api/admin/section-edits/history' && request.method==='GET'){
      const id=new URL(request.url).searchParams.get('id');
      if(!id || id.length>1024)return error(422,'缺少小节编号');
      const rows=await db.prepare('SELECT revision,changes,editor,savedAt FROM section_edit_history WHERE id=? ORDER BY revision DESC LIMIT 20').bind(id).all();
      return reply(200,{id,history:rows.results});
    }
    if(pathname==='/api/admin/section-edits/rollback' && request.method==='POST'){
      const input=await readBody(request);
      const {id,revision,targetRevision}=input;
      if(typeof id!=='string'||!id||id.length>1024||!Number.isSafeInteger(revision)||revision<1||!Number.isSafeInteger(targetRevision)||targetRevision<1)
        return error(422,'回滚参数无效');
      const snapshot=await db.prepare('SELECT changes FROM section_edit_history WHERE id=? AND revision=?').bind(id,targetRevision).first();
      if(!snapshot)return error(404,'未找到目标修订版本');
      const result=await db.prepare(sectionWriteSQL).bind(id,snapshot.changes,revision,id,revision).run();
      if(!result.meta.changes)return error(409,'该小节已被修改，请刷新核对');
      try { await db.prepare(sectionHistoryInsertSQL).bind(id,revision+1,snapshot.changes,actor.id,Date.now()).run(); } catch {}
      return reply(200,{revision:revision+1,changes:snapshot.changes});
    }
    if(pathname==='/api/admin/access' && request.method==='GET'){
      const [users,applications]=await db.batch([db.prepare(rosterSQL),db.prepare(applicantsSQL)]);
      return reply(200,{users:users.results.map(publicAccess),applications:applications.results});
    }
    if(pathname==='/api/admin/access' && request.method==='PATCH'){
      return await changeAccess(db,actor,token,await readBody(request));
    }
    if(pathname==='/api/admin/reviews' && request.method==='GET'){
      const [rows]=await db.batch([db.prepare('SELECT digest FROM ai_reviews')]);
      return reply(200,{accepted:rows.results.map(row=>row.digest)});
    }
    const review=/^\/api\/admin\/reviews\/([a-f0-9]{64})$/.exec(pathname);
    if(review && ['GET','POST','DELETE'].includes(request.method)){
      if(request.method==='POST' || request.method==='DELETE'){
        if(request.headers.get('Origin')!==new URL(request.url).origin)return error(403,'请从本站提交');
        if(request.method==='POST'){
          await db.prepare('INSERT OR IGNORE INTO ai_reviews(digest,reviewer) SELECT ?,? WHERE '+grantGuard('reviews')).bind(review[1],actor.id,token,Date.now()).run();
        }else{
          await db.prepare('DELETE FROM ai_reviews WHERE digest=? AND '+grantGuard('reviews')).bind(review[1],token,Date.now()).run();
        }
      }
      return reply(200,{accepted:!!await db.prepare('SELECT 1 FROM ai_reviews WHERE digest=?').bind(review[1]).first()});
    }
    if(pathname==='/api/admin/origins' && request.method==='GET'){
      const [rows]=await db.batch([db.prepare('SELECT digest, origin FROM content_origins')]);
      return reply(200,{origins:Object.fromEntries(rows.results.map(row=>[row.digest,row.origin]))});
    }
    const originPath=/^\/api\/admin\/origins\/([a-f0-9]{64})$/.exec(pathname);
    if(originPath && ['GET','PUT','DELETE'].includes(request.method)){
      if(request.method!=='GET'){
        if(request.headers.get('Origin')!==new URL(request.url).origin)return error(403,'请从本站提交');
        const value=request.method==='PUT' ? originValue((await readBody(request))?.origin) : '';
        if(value){
          await db.prepare('INSERT INTO content_origins(digest,origin,reviewer,updatedAt) SELECT ?,?,?,? WHERE '+grantGuard('reviews')
            +' ON CONFLICT(digest) DO UPDATE SET origin=excluded.origin, reviewer=excluded.reviewer, updatedAt=excluded.updatedAt')
            .bind(originPath[1],value,actor.id,Date.now()).run();
        }else{
          await db.prepare('DELETE FROM content_origins WHERE digest=? AND '+grantGuard('reviews')).bind(originPath[1],token,Date.now()).run();
        }
      }
      return reply(200,{origin:(await db.prepare('SELECT origin FROM content_origins WHERE digest=?').bind(originPath[1]).first())?.origin||''});
    }
    if (request.method === 'GET' && pathname === '/api/admin') {
      const [users,invites] = await db.batch([
        db.prepare('SELECT id,email,role FROM users ORDER BY email'),
        db.prepare('SELECT id,expires,usedBy,revoked FROM invites ORDER BY rowid DESC'),
      ]);
      return reply(200,{self:actor.id,users:allowed(actor,'users')?users.results:[],invites:allowed(actor,'invites')?invites.results:[]});
    }
  }
  if (request.method !== 'POST') return error(405,'方法不允许');
  if(pathname==='/api/admin-applications'){
    const user=await currentAccount(request,db);
    if(!user)return error(401,'请先登录');
    const reason=applicationReason(await readBody(request));
    if(reason===null)return error(422,'申请理由最多 500 字');
    if(user.role==='admin')return error(409,'已是管理员');
    await db.prepare("INSERT INTO admin_applications SELECT ?,id,?,? FROM users WHERE id=? AND role='reader' ON CONFLICT(uid) DO NOTHING").bind(crypto.randomUUID(),reason,Date.now(),user.id).run();
    return reply(200,{ok:true});
  }
  if(pathname==='/api/auth/profile'){
    const token=await sessionHash(request);
    const user=await currentAccount(request,db);
    if(!user)return error(401,'请先登录');
    const input=await readBody(request,profileBodyLimit);
    const invalid=validateProfile(input);
    if(invalid)return error(422,invalid);
    const now=Date.now();
    const write=patchProfileSQL("SELECT ?,COALESCE(?,''),COALESCE(?,''),COALESCE(?,'') WHERE EXISTS ("+sessionQuery+')');
    const [result]=await db.batch([
      db.prepare(write).bind(...patchProfileArgs(user.id,input,[token,now])),
      db.prepare(educationWrite('SELECT ?,?,? WHERE EXISTS ('+sessionQuery+')'))
        .bind(user.id,input.degree?.trim() ?? null,input.university?.trim() ?? null,token,now),
    ]);
    if (!result.meta.changes) return error(401,'请重新登录');
    const existingPrefs = await readPreferences(db, user.id);
    const existingExtras = parseJSON(existingPrefs?.extras, {});
    const [interests, countries, wardrobe, extras] = normalizePreferences(input, existingExtras, user);
    if (interests !== null || countries !== null || wardrobe !== null || extras !== null) {
      const prefSql = preferencesWrite("SELECT ?,COALESCE(?,'[]'),COALESCE(?,'[]'),COALESCE(?,'{}'),COALESCE(?,'{}') WHERE EXISTS (" + sessionQuery + ')');
      const runPrefWrite = () => db.prepare(prefSql)
        .bind(user.id, interests, countries, wardrobe, extras, token, now, interests, countries, wardrobe, extras).run();
      try {
        await runPrefWrite();
      } catch {
        await ensurePreferencesSchema(db);
        try {
          await runPrefWrite();
        } catch {
          return error(500, '偏好设置保存失败，请稍后重试');
        }
      }
    }
    const prefs = await readPreferences(db, user.id);
    return reply(200, { user: withProfile(user, await db.prepare(profileRead).bind(user.id).first(), prefs) });
  }
  const input = await readBody(request);
  if (pathname === '/api/auth/password') {
    const user = await currentAccount(request, db);
    if (!user) return error(401, '请先登录');
    const invalid = validPasswordChange(input);
    if (invalid) return error(422, invalid);
    const record = await db.prepare('SELECT salt,hash FROM users WHERE id=?').bind(user.id).first();
    const actual = await derive(input.currentPassword, record?.salt || '00'.repeat(16));
    const expected = record?.hash || '00'.repeat(32);
    let mismatch = actual.length ^ expected.length;
    for (let i = 0; i < actual.length; i++) mismatch |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
    if (!record || mismatch) return error(401, '当前密码错误');
    const nextSalt = randomHex(16), nextHash = await derive(input.newPassword, nextSalt);
    const nextToken = randomHex(32), now = Date.now();
    await db.batch([
      db.prepare('UPDATE users SET salt=?,hash=? WHERE id=?').bind(nextSalt, nextHash, user.id),
      db.prepare('DELETE FROM sessions WHERE uid=?').bind(user.id),
      db.prepare('INSERT INTO sessions(token,uid,expires) VALUES(?,?,?)').bind(await digest(nextToken), user.id, now + sessionLifetime * 1000),
    ]);
    return reply(200, {ok: true}, {'Set-Cookie': 'ww_session=' + nextToken + cookieFlags + '; Max-Age=' + sessionLifetime});
  }
  if (pathname === '/api/auth/login' || pathname === '/api/auth/register')
    return authenticate(request,db,pathname.split('/').pop(),input);
  if (pathname === '/api/auth/logout') {
    await db.prepare('DELETE FROM sessions WHERE token=?').bind(await sessionHash(request)).run();
    return reply(200,{},{'Set-Cookie':'ww_session='+cookieFlags+'; Max-Age=0'});
  }
  const now = Date.now();
  const stillAdmin=grantGuard('invites');
  if (pathname === '/api/admin/invites') {
    const code = randomHex(18);
    const result = await db.prepare('INSERT INTO invites(id,hash,expires) SELECT ?,?,? WHERE '+stillAdmin)
      .bind(crypto.randomUUID(),await digest(code), now+7*86400000,token,now).run();
    return result.meta.changes ? reply(201,{code}) : error(403,'需要管理员权限');
  }
  if (pathname === '/api/admin/revoke' || pathname === '/api/admin/role') {
    if (typeof input.id !== 'string' || !input.id || input.id.length > 128) return error(422,'缺少编号');
    let result;
    if (pathname.endsWith('/revoke')) {
      result = await db.prepare('UPDATE invites SET revoked=1 WHERE id=? AND usedBy IS NULL AND revoked=0 AND expires>? AND '+stillAdmin)
        .bind(input.id,now,token,now).run();
    } else {
      if (input.id === actor.id || !['admin','reader'].includes(input.role)) return error(422,'请选择其他用户和有效角色');
      return changeAccess(db,actor,token,{userId:input.id,permissions:input.role==='admin'?allPermissions:[]});
    }
    return result.meta.changes ? reply(200,{ok:true}) : error(409,'操作未生效，请刷新列表');
  }
  return error(404,'未知账户操作');
}

export async function handleAccounts(request, db, contributions={}) {
  try { return await route(request,db,contributions); }
  catch (failure) {
    if (failure instanceof Response) return failure;
    return error(500,'账户服务暂时无法处理请求');
  }
}
export {readBody,reply};

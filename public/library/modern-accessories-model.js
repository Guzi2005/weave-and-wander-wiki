import * as T from '../vendor/three/build/three.module.js';

const tau = Math.PI * 2;
const clamp = T.MathUtils.clamp;
const num = (v, fallback, min, max) => clamp(Number.isFinite(Number(v)) ? Number(v) : fallback, min, max);
const isHex = s => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);

export const modernAccessoryPalette = {
  lanyardColor: ['#3936a5', '#247d72', '#bb4e59', '#343a45', '#39b8a6', '#292780'],
  holderColor: ['#247d72', '#3936a5', '#bb4e59', '#343a45', '#d6e3dc', '#292780'],
  cardAccent: ['#bb4e59', '#3936a5', '#247d72', '#39b8a6', '#292780', '#343a45'],
  claspColor: ['#e8c468', '#c8cdd4', '#343a45'],
  armbandColor: ['#b3322e', '#264b6e', '#2e5c4e', '#2b2d34', '#8b5e34', '#5c3c6b'],
  trimColor: ['#e8c468', '#f5f1e6', '#25272b', '#c94a42', '#70a8b8'],
};

export const staffBadgeDefaults = {
  lanyardColor: '#3936a5',
  holderColor: '#247d72',
  cardAccent: '#bb4e59',
  claspColor: '#e8c468',
  orientation: 'vertical',
  lanyardLength: 0.25,
  strapWidth: 0.028,
  badgeScale: 1.0,
  badgeTilt: 4,
  chestOffset: 0.014,
  badgeTitle: 'W&W 馆员',
  badgeRole: '站务管理',
  avatarUrl: '',
  attachMode: 'world',
};

export const staffBadgeSpecs = [
  ['lanyardLength', '挂绳长度', 0.16, 0.42, 0.01, ' m'],
  ['strapWidth', '挂带宽度', 0.012, 0.044, 0.001, ' m'],
  ['badgeScale', '工牌缩放', 0.75, 1.50, 0.05, '×'],
  ['badgeTilt', '牌面仰角', -15, 15, 1, '°'],
  ['chestOffset', '胸前贴合余量', 0.005, 0.050, 0.001, ' m'],
];

export const armbandDefaults = {
  armbandColor: '#b3322e',
  trimColor: '#e8c468',
  pin: 'on',
  style: 'plain',
  side: 'right',
  height: 1.52,
  width: 0.130,
  thickness: 0.005,
  ease: 0.008,
  attachMode: 'world',
};

export const armbandSpecs = [
  ['height', '佩戴高度', 1.42, 1.66, 0.01, ' m'],
  ['width', '袖章宽幅', 0.065, 0.180, 0.005, ' m'],
  ['thickness', '布料厚度', 0.003, 0.012, 0.001, ' m'],
  ['ease', '贴合松量', 0.004, 0.065, 0.002, ' m'],
];

const SITE_CONTRAST_POOL = ['#3936a5', '#247d72', '#bb4e59', '#39b8a6'];

function pickContrastColors(accentHex) {
  const norm = String(accentHex || '').toLowerCase();
  const candidates = SITE_CONTRAST_POOL.filter(c => c !== norm);
  return [candidates[0] || '#3936a5', candidates[1] || '#247d72'];
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawAvatarFallback(ctx, x, y, w, h, accentHex, contrastHex) {
  const cx = x + w / 2;
  // Soft mint backdrop
  ctx.fillStyle = '#e3f2eb';
  ctx.fillRect(x, y, w, h);
  // Geometric color-block corner accent behind bust
  ctx.fillStyle = contrastHex;
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  ctx.arc(x + w * 0.85, y + h * 0.2, w * 0.42, 0, tau);
  ctx.fill();
  ctx.globalAlpha = 1;
  // VolumeDoll bust silhouette
  ctx.fillStyle = '#4e3c36'; // Hair buns
  ctx.beginPath();
  ctx.arc(cx - w * 0.21, y + h * 0.47, w * 0.11, 0, tau);
  ctx.arc(cx + w * 0.21, y + h * 0.47, w * 0.11, 0, tau);
  ctx.fill();
  // Shoulders tunic
  ctx.fillStyle = contrastHex;
  ctx.beginPath();
  ctx.ellipse(cx, y + h * 0.94, w * 0.34, h * 0.28, 0, Math.PI, 0);
  ctx.fill();
  // Collar band
  ctx.fillStyle = accentHex;
  ctx.fillRect(cx - w * 0.11, y + h * 0.63, w * 0.22, h * 0.06);
  // Head & neck
  ctx.fillStyle = '#eec2ad';
  ctx.fillRect(cx - w * 0.075, y + h * 0.54, w * 0.15, h * 0.11);
  ctx.beginPath();
  ctx.arc(cx, y + h * 0.40, w * 0.20, 0, tau);
  ctx.fill();
  // Hair cap
  ctx.fillStyle = '#4e3c36';
  ctx.beginPath();
  ctx.arc(cx, y + h * 0.37, w * 0.21, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
}

function makeCanvasTexture(width, height, draw) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx, width, height);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function ribbonTubeGeometry(points, halfWidth, halfThick, closed = false) {
  const curve = new T.CatmullRomCurve3(points, closed, 'centripetal');
  const segs = Math.max(48, points.length * 4);
  const centers = curve.getSpacedPoints(segs);
  const positions = [];
  const uvs = [];
  const indices = [];
  const ring = [
    [-1, -1], [1, -1], [1, 1], [-1, 1],
  ];
  const up = new T.Vector3(0, 1, 0);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = centers[i];
    const tangent = centers[Math.min(segs, i + 1)].clone().sub(centers[Math.max(0, i - 1)]).normalize();
    // Outward normal roughly away from spine center (0, p.y, 0)
    const radial = new T.Vector3(p.x, 0, p.z);
    if (radial.lengthSq() < 1e-5) radial.set(0, 0, 1);
    radial.addScaledVector(tangent, -tangent.dot(radial)).normalize();
    let side = tangent.clone().cross(radial);
    if (side.lengthSq() < 1e-5) side = up.clone().cross(radial);
    side.normalize();
    const out = side.clone().cross(tangent).normalize();
    for (let j = 0; j < 4; j++) {
      const [sx, sy] = ring[j];
      const q = p.clone().addScaledVector(side, sx * halfWidth).addScaledVector(out, sy * halfThick);
      positions.push(q.x, q.y, q.z);
      uvs.push(j / 4, t);
    }
    if (i < segs) {
      const a = i * 4;
      for (let j = 0; j < 4; j++) {
        const jn = (j + 1) % 4;
        indices.push(a + j, a + jn, a + 4 + j, a + jn, a + 4 + jn, a + 4 + j);
      }
    }
  }
  if (!closed) {
    indices.push(0, 3, 2, 0, 2, 1);
    const e = segs * 4;
    indices.push(e, e + 1, e + 2, e, e + 2, e + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function roundedPlateGeometry(width, height, depth, radius) {
  const shape = new T.Shape();
  const hw = width / 2, hh = height / 2, r = Math.min(radius, hw * .4, hh * .4);
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const g = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: .0012,
    bevelSize: .0012,
    bevelSegments: 2,
    curveSegments: 8,
  });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}

export function buildStaffBadge(input = {}) {
  const p = { ...staffBadgeDefaults, ...input };
  const lanyardHex = isHex(p.lanyardColor) ? p.lanyardColor : staffBadgeDefaults.lanyardColor;
  const holderHex = isHex(p.holderColor) ? p.holderColor : staffBadgeDefaults.holderColor;
  const accentHex = isHex(p.cardAccent) ? p.cardAccent : staffBadgeDefaults.cardAccent;
  const claspHex = isHex(p.claspColor) ? p.claspColor : staffBadgeDefaults.claspColor;
  const drop = num(p.lanyardLength, staffBadgeDefaults.lanyardLength, 0.14, 0.45);
  const strapW = num(p.strapWidth, staffBadgeDefaults.strapWidth, 0.010, 0.048);
  const scale = num(p.badgeScale, staffBadgeDefaults.badgeScale, 0.65, 1.60);
  const tiltDeg = num(p.badgeTilt, staffBadgeDefaults.badgeTilt, -20, 20);
  const chestOff = num(p.chestOffset, staffBadgeDefaults.chestOffset, 0.004, 0.06);
  const horiz = p.orientation === 'horizontal';

  const root = new T.Group();
  root.name = 'StaffBadge';
  const yBias = p.attachMode === 'bone' ? -1.54 : 0; // Spine bone sits at world (0, 1.54, 0)

  // Clasp pivot lies cleanly outside VolumeDoll collar/chest flower front surface (both modes share VolumeDoll body)
  const claspY = 1.93 - drop;
  const chestFrontZ = (drop < 0.19 ? 0.198 : 0.228) + chestOff;
  const claspPos = new T.Vector3(0, claspY + yBias, chestFrontZ);

  const loop = [
    new T.Vector3(0, claspY + 0.012 + yBias, chestFrontZ - 0.004),
    new T.Vector3(0.052, claspY + 0.085 * (drop / 0.28) + yBias, chestFrontZ - 0.010),
    new T.Vector3(0.108, 1.842 + yBias, 0.156 + chestOff * 0.45),
    new T.Vector3(0.138, 1.918 + yBias, 0.048),
    new T.Vector3(0.128, 1.946 + yBias, -0.056),
    new T.Vector3(0.068, 1.962 + yBias, -0.114),
    new T.Vector3(0, 1.966 + yBias, -0.122),
    new T.Vector3(-0.068, 1.962 + yBias, -0.114),
    new T.Vector3(-0.128, 1.946 + yBias, -0.056),
    new T.Vector3(-0.138, 1.918 + yBias, 0.048),
    new T.Vector3(-0.108, 1.842 + yBias, 0.156 + chestOff * 0.45),
    new T.Vector3(-0.052, claspY + 0.085 * (drop / 0.28) + yBias, chestFrontZ - 0.010),
    new T.Vector3(0, claspY + 0.012 + yBias, chestFrontZ - 0.004),
  ];

  const strapMat = new T.MeshBasicMaterial({ color: lanyardHex, side: T.DoubleSide });
  const strapMesh = new T.Mesh(ribbonTubeGeometry(loop, strapW * 0.5, 0.0018, false), strapMat);
  strapMesh.name = 'LanyardStrap';
  root.add(strapMesh);

  // Swinging pendant pivot
  const pendant = new T.Group();
  pendant.name = 'BadgePendant';
  pendant.position.copy(claspPos);
  const restTilt = T.MathUtils.degToRad(tiltDeg);
  pendant.rotation.x = restTilt;
  root.add(pendant);

  // Metal clasp & slot ring
  const metalMat = new T.MeshBasicMaterial({ color: claspHex });
  const claspTopR = Math.max(0.010 * scale, strapW * 0.42);
  const claspBotR = Math.max(0.012 * scale, strapW * 0.46);
  const clasp = new T.Mesh(new T.CylinderGeometry(claspTopR, claspBotR, 0.026 * scale, 12), metalMat);
  clasp.name = 'LanyardClasp';
  clasp.position.set(0, 0.002 * scale, 0);
  pendant.add(clasp);

  const ring = new T.Mesh(new T.TorusGeometry(0.009 * scale, 0.0026 * scale, 8, 16), metalMat);
  ring.name = 'BadgeSlotRing';
  ring.position.set(0, -0.013 * scale, 0);
  pendant.add(ring);

  const cardW = (horiz ? 0.164 : 0.118) * scale;
  const cardH = (horiz ? 0.112 : 0.166) * scale;
  const holderMat = new T.MeshBasicMaterial({ color: holderHex });
  const holder = new T.Mesh(roundedPlateGeometry(cardW + 0.014 * scale, cardH + 0.018 * scale, 0.006 * scale, 0.010 * scale), holderMat);
  holder.name = 'BadgeHolder';
  holder.position.set(0, -0.021 * scale - cardH * 0.5, 0);
  pendant.add(holder);

  const texW = horiz ? 680 : 512;
  const texH = horiz ? 464 : 680;
  const [contrast1, contrast2] = pickContrastColors(accentHex);
  const titleText = String(p.badgeTitle || 'W&W 馆员').slice(0, 10);
  const roleText = String(p.badgeRole || '站务管理').slice(0, 12);
  let portraitBox = null;
  let texDisposed = false;
  let avatarToken = 0;

  const tex = makeCanvasTexture(texW, texH, (ctx, W, H) => {
    ctx.fillStyle = '#faf9f2';
    ctx.fillRect(0, 0, W, H);
    // Bold W&W Wiki color-blocked header with geometric contrast corner block
    const barH = Math.round(H * (horiz ? 0.21 : 0.19));
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, W, barH);
    ctx.fillStyle = contrast1;
    ctx.beginPath();
    ctx.moveTo(W * 0.68, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, barH);
    ctx.lineTo(W * 0.60, barH);
    ctx.closePath();
    ctx.fill();
    // Header wordmark
    ctx.fillStyle = '#faf9f2';
    ctx.font = `bold ${Math.round(barH * (horiz ? 0.42 : 0.34))}px sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('W&W WIKI', Math.round(W * 0.065), barH / 2);
    ctx.font = `bold ${Math.round(barH * 0.27)}px sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText('STAFF', W - Math.round(W * 0.065), barH / 2);

    // Bottom dual-tone Wiki masthead color stripe
    const footH = Math.round(H * 0.065);
    ctx.fillStyle = contrast2;
    ctx.fillRect(0, H - footH, Math.round(W * 0.62), footH);
    ctx.fillStyle = '#39b8a6';
    ctx.fillRect(Math.round(W * 0.62), H - footH, W - Math.round(W * 0.62), footH);

    // Portrait frame + text layout
    const pad = Math.round(W * 0.08);
    if (horiz) {
      const bw = Math.round(W * 0.36);
      const bh = bw;
      const bx = pad;
      const by = barH + Math.round((H - barH - footH - bh) / 2);
      portraitBox = { x: bx, y: by, w: bw, h: bh, r: 16 };
      const tx = bx + bw + Math.round(W * 0.06);
      const tw = W - tx - pad;
      ctx.fillStyle = '#343a45';
      ctx.font = `bold ${Math.round(H * 0.105)}px sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(titleText, tx, by + bh * 0.34, tw);
      // Role contrast pill
      const pillH = Math.round(H * 0.11);
      const pillY = by + bh * 0.56;
      roundRectPath(ctx, tx, pillY, Math.min(tw, W * 0.42), pillH, pillH / 2);
      ctx.fillStyle = contrast1;
      ctx.fill();
      ctx.fillStyle = '#faf9f2';
      ctx.font = `bold ${Math.round(H * 0.064)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(roleText, tx + Math.min(tw, W * 0.42) / 2, pillY + pillH / 2, tw - 16);
    } else {
      const bw = Math.round(W * 0.54);
      const bh = bw;
      const bx = Math.round((W - bw) / 2);
      const by = barH + Math.round(H * 0.065);
      portraitBox = { x: bx, y: by, w: bw, h: bh, r: 18 };
      ctx.fillStyle = '#343a45';
      ctx.font = `bold ${Math.round(H * 0.072)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(titleText, W / 2, by + bh + Math.round(H * 0.095), W - pad * 2);
      const pillW = Math.round(W * 0.62);
      const pillH = Math.round(H * 0.068);
      const pillX = Math.round((W - pillW) / 2);
      const pillY = by + bh + Math.round(H * 0.145);
      roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fillStyle = contrast1;
      ctx.fill();
      ctx.fillStyle = '#faf9f2';
      ctx.font = `bold ${Math.round(H * 0.044)}px sans-serif`;
      ctx.fillText(roleText, W / 2, pillY + pillH / 2, pillW - 20);
    }

    ctx.save();
    roundRectPath(ctx, portraitBox.x, portraitBox.y, portraitBox.w, portraitBox.h, portraitBox.r);
    ctx.clip();
    drawAvatarFallback(ctx, portraitBox.x, portraitBox.y, portraitBox.w, portraitBox.h, accentHex, contrast2);
    ctx.restore();
    roundRectPath(ctx, portraitBox.x, portraitBox.y, portraitBox.w, portraitBox.h, portraitBox.r);
    ctx.strokeStyle = contrast1;
    ctx.lineWidth = 6;
    ctx.stroke();
  });

  function drawBadgeAvatar(nextUrl) {
    avatarToken++;
    const ticket = avatarToken;
    if (!tex || texDisposed || !portraitBox) return;
    const canvas = tex.image;
    const ctx = canvas?.getContext?.('2d');
    if (!ctx) return;
    const src = typeof nextUrl === 'string' ? nextUrl.trim() : '';
    if (!src) {
      ctx.save();
      roundRectPath(ctx, portraitBox.x, portraitBox.y, portraitBox.w, portraitBox.h, portraitBox.r);
      ctx.clip();
      drawAvatarFallback(ctx, portraitBox.x, portraitBox.y, portraitBox.w, portraitBox.h, accentHex, contrast2);
      ctx.restore();
      roundRectPath(ctx, portraitBox.x, portraitBox.y, portraitBox.w, portraitBox.h, portraitBox.r);
      ctx.strokeStyle = contrast1;
      ctx.lineWidth = 6;
      ctx.stroke();
      tex.needsUpdate = true;
      p.onTextureUpdate?.();
      return;
    }
    if (typeof Image === 'undefined') return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (texDisposed || ticket !== avatarToken) return;
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      if (!iw || !ih) return;
      const { x, y, w, h, r } = portraitBox;
      const fit = Math.max(w / iw, h / ih);
      const dw = iw * fit;
      const dh = ih * fit;
      ctx.save();
      roundRectPath(ctx, x, y, w, h, r);
      ctx.clip();
      ctx.fillStyle = '#faf9f2';
      ctx.fillRect(x, y, w, h);
      ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      ctx.restore();
      roundRectPath(ctx, x, y, w, h, r);
      ctx.strokeStyle = contrast1;
      ctx.lineWidth = 6;
      ctx.stroke();
      tex.needsUpdate = true;
      p.onTextureUpdate?.();
    };
    img.src = src;
  }

  if (tex) {
    const baseDispose = tex.dispose.bind(tex);
    tex.dispose = () => {
      texDisposed = true;
      baseDispose();
    };
    if (p.avatarUrl) drawBadgeAvatar(p.avatarUrl);
  }

  const faceGeo = new T.PlaneGeometry(cardW, cardH);
  const faceMat = tex
    ? new T.MeshBasicMaterial({ map: tex })
    : new T.MeshBasicMaterial({ color: accentHex });
  const face = new T.Mesh(faceGeo, faceMat);
  face.name = 'BadgeCard';
  face.position.set(0, -0.021 * scale - cardH * 0.5, 0.0046 * scale);
  pendant.add(face);

  root.userData.badgeDimensions = { cardW, cardH, horiz, scale };
  root.userData.updateBadgeAvatar = drawBadgeAvatar;
  root.userData.badgeMotion = {
    pendant,
    restTilt,
    ax: 0, az: 0, vx: 0, vz: 0,
  };
  return root;
}

export function updateBadgePhysics(root, dt, turn = 0) {
  const m = root?.userData?.badgeMotion;
  if (!m || !Number.isFinite(dt) || dt <= 0) return false;
  const h = Math.min(dt, 0.04);
  const omega = clamp((Number.isFinite(turn) ? turn : 0) / Math.max(dt, 1e-4), -12, 12);
  // Centrifugal lift outward (+X rotation) + tangential lag (Z rotation)
  const targetX = m.restTilt + Math.min(0.28, omega * omega * 0.006);
  const targetZ = clamp(-omega * 0.025, -0.25, 0.25);
  m.vx += ((targetX - m.ax) * 34 - m.vx * 6.5) * h;
  m.vz += ((targetZ - m.az) * 34 - m.vz * 6.5) * h;
  m.ax = clamp(m.ax + m.vx * h, Math.max(-0.08, m.restTilt - 0.08), 0.52);
  m.az = clamp(m.az + m.vz * h, -0.35, 0.35);
  m.pendant.rotation.x = m.ax;
  m.pendant.rotation.z = m.az;
  return Math.abs(m.vx) + Math.abs(m.vz) + Math.abs(m.ax - m.restTilt) + Math.abs(m.az) > 1e-4;
}

const SKIRT_AVATAR_ARM = [
  [1.32, 0.289, 0.000, 0.127, 0.133],
  [1.40, 0.279, 0.000, 0.116, 0.127],
  [1.48, 0.266, 0.000, 0.105, 0.123],
  [1.55, 0.250, 0.000, 0.100, 0.120],
  [1.64, 0.224, 0.000, 0.096, 0.116],
  [1.72, 0.195, 0.000, 0.093, 0.112],
];

// Measured smooth VolumeDoll sleeve cross-section (shared by skirt-avatar.glb and profile-granddaughter.glb)
function armSectionAt(y, ease) {
  const rows = SKIRT_AVATAR_ARM;
  if (y <= rows[0][0]) {
    const [, cx, cz, rx, rz] = rows[0];
    return { cx, cz, rx: rx + ease, rz: rz + ease };
  }
  const last = rows[rows.length - 1];
  if (y >= last[0]) {
    const [, cx, cz, rx, rz] = last;
    return { cx, cz, rx: rx + ease, rz: rz + ease };
  }
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], b = rows[i + 1];
    if (y >= a[0] && y <= b[0]) {
      const f = (y - a[0]) / (b[0] - a[0]);
      return {
        cx: T.MathUtils.lerp(a[1], b[1], f),
        cz: T.MathUtils.lerp(a[2], b[2], f),
        rx: T.MathUtils.lerp(a[3], b[3], f) + ease,
        rz: T.MathUtils.lerp(a[4], b[4], f) + ease,
      };
    }
  }
  return { cx: last[1], cz: last[2], rx: last[3] + ease, rz: last[4] + ease };
}

export function buildArmband(input = {}) {
  const p = { ...armbandDefaults, ...input };
  const mainHex = isHex(p.armbandColor) ? p.armbandColor : armbandDefaults.armbandColor;
  const trimHex = isHex(p.trimColor) ? p.trimColor : armbandDefaults.trimColor;
  const height = num(p.height, armbandDefaults.height, 1.38, 1.70);
  const width = num(p.width, armbandDefaults.width, 0.055, 0.190);
  const thick = num(p.thickness, armbandDefaults.thickness, 0.002, 0.014);
  const ease = num(p.ease, armbandDefaults.ease, 0.002, 0.085);
  const style = ['stripe', 'plain', 'emblem'].includes(p.style) ? p.style : 'plain';
  const side = ['left', 'right', 'both'].includes(p.side) ? p.side : 'left';

  const root = new T.Group();
  root.name = 'Armband';

  const tex = makeCanvasTexture(256, 128, (ctx, W, H) => {
    ctx.fillStyle = mainHex;
    ctx.fillRect(0, 0, W, H);
    // Subtle woven texture
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    if (style === 'stripe') {
      ctx.fillStyle = trimHex;
      ctx.fillRect(0, Math.round(H * 0.14), W, Math.round(H * 0.09));
      ctx.fillRect(0, Math.round(H * 0.77), W, Math.round(H * 0.09));
    } else if (style === 'emblem') {
      ctx.fillStyle = trimHex;
      ctx.fillRect(0, Math.round(H * 0.10), W, Math.round(H * 0.05));
      ctx.fillRect(0, Math.round(H * 0.85), W, Math.round(H * 0.05));
      const cx = W * 0.5, cy = H * 0.5, r = H * 0.24;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, tau);
      ctx.fillStyle = '#f5f1e6';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = trimHex;
      ctx.stroke();
      ctx.fillStyle = mainHex;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        const rad = i % 2 === 0 ? r * 0.65 : r * 0.30;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
        else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
    }
  });

  const bandMat = tex
    ? new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })
    : new T.MeshBasicMaterial({ color: mainHex, side: T.DoubleSide });
  // Sample the sleeve centreline across the worn span. Measure width along
  // that axis, and use its normal plane for every layer of the fabric.
  const signs = side === 'both' ? [1, -1] : side === 'left' ? [1] : [-1];
  for (const sign of signs) {
    const segs = 48, rows = 8;
    const low=armSectionAt(height-width/2,0), high=armSectionAt(height+width/2,0);
    const axis=new T.Vector3(sign*(high.cx-low.cx),width,high.cz-low.cz).normalize();
    const lateral=new T.Vector3(axis.y,-axis.x,0).normalize();
    const depth=new T.Vector3().crossVectors(lateral,axis);
    const mid=armSectionAt(height,ease);
    function point(distance,angle,extra){
      const {rx,rz}=armSectionAt(height+axis.y*distance,ease);
      return new T.Vector3(sign*mid.cx,height,mid.cz).sub(boneOff)
        .addScaledVector(axis,distance)
        .addScaledVector(lateral,Math.sin(angle)*(rx+extra))
        .addScaledVector(depth,Math.cos(angle)*(rz+extra));
    }
    const boneOff = p.attachMode === 'bone' ? new T.Vector3(sign * 0.155, 1.79, 0) : new T.Vector3(0, 0, 0);
    const pos = [], uv = [], idx = [];
    function ring(v,inset){
      for(let j=0;j<=segs;j++){
        const angle=j/segs*tau-sign*Math.PI/2;
        pos.push(...point((v-.5)*width,angle,inset?0:thick).toArray());
        uv.push(j/segs,v);
      }
    }
    for(let r=0;r<=rows;r++)ring(r/rows,false);
    for(let r=rows;r>=0;r--)ring(r/rows,true);
    const totalRings = 2 * (rows + 1);
    for (let r = 0; r < totalRings; r++) {
      for (let j = 0; j < segs; j++) {
        const a = r * (segs + 1) + j, b = ((r + 1) % totalRings) * (segs + 1) + j;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const band = new T.Mesh(geo, bandMat);
    band.name = 'ArmbandBand' + (sign > 0 ? 'L' : 'R');
    band.userData.sideSign = sign;
    root.add(band);

    if (style !== 'plain' && !tex) {
      // Pure geometry trim strips for headless / GLB export
      const trimH = width * 0.10;
      for (const offset of [-width * 0.34, width * 0.34]) {
        const tPos = [], tIdx = [];
        for(const d of [offset-trimH/2,offset+trimH/2]){
          for(let j=0;j<=segs;j++)tPos.push(...point(d,j/segs*tau,thick+.0006).toArray());
        }
        for (let j = 0; j < segs; j++) {
          const a = j, b = j + segs + 1;
          tIdx.push(a, a + 1, b, b, a + 1, b + 1);
        }
        const tg = new T.BufferGeometry();
        tg.setAttribute('position', new T.Float32BufferAttribute(tPos, 3));
        tg.setIndex(tIdx);
        tg.computeVertexNormals();
        const tm = new T.Mesh(tg, new T.MeshBasicMaterial({ color: trimHex, side: T.DoubleSide }));
        tm.name = 'ArmbandTrim' + (sign > 0 ? 'L' : 'R');
        tm.userData.sideSign = sign;
        root.add(tm);
      }
    }

    if(p.pin==='off'||p.pin===false)continue;
    const end=width*.275;
    const path=[[-end,.005],[-end-.003,0],[-end,-.005],[0,-.005],[end,-.005],[end+.003,0],[end,.005],[0,.005],[-end,.005]]
      .map(([d,z])=>point(d,sign*(Math.PI/2-(style==='emblem'?.62:0)),thick+.0018).addScaledVector(depth,z));
    const pin=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path,false,'centripetal'),48,.0016,8),
      new T.MeshBasicMaterial({color:'#c8cdd4'}));
    pin.name='ArmbandPin'+(sign>0?'L':'R');
    pin.userData.sideSign=sign;
    root.add(pin);
  }
  return root;
}

export const glassesDefaults={
  frameShape:'round',frameColor:'#48302c',lensColor:'#95b5ca',
  frameSize:1,frameThickness:.007,lensOpacity:.12,glassesHeight:0
};
export const glassesSpecs=[
  ['frameSize','镜框大小',.85,1.1,.01,'×'],
  ['frameThickness','镜框粗细',.003,.012,.001,' m'],
  ['glassesHeight','佩戴高低',-.025,.025,.001,' m'],
  ['lensOpacity','镜片深浅',0,.85,.01,'']
];
export const frameShapes=[['round','圆框'],['oval','椭圆框'],['square','圆角方框']];
export const frameColors=['#48302c','#252731','#9c4346','#c19958','#8b989d','#225860'];
export const lensColors=['#95b5ca','#353541','#754733','#547565','#b97784'];

export function buildGlasses(input={}){
  const p={...glassesDefaults,...input};
  for(const [key,,min,max] of glassesSpecs)p[key]=num(p[key],glassesDefaults[key],min,max);
  const group=new T.Group();
  group.name='Glasses';
  // Eye line relative to Head, with a fixed ear rest when the bridge moves.
  group.position.set(0,.292+p.glassesHeight,.352);
  if(p.attachMode!=='bone')group.position.add(new T.Vector3(0,2.004,.035));
  const frame=new T.MeshBasicMaterial({color:isHex(p.frameColor)?p.frameColor:glassesDefaults.frameColor});
  const lens=new T.MeshBasicMaterial({color:isHex(p.lensColor)?p.lensColor:glassesDefaults.lensColor,
    transparent:true,opacity:p.lensOpacity,depthWrite:false,side:T.DoubleSide});
  const radius=p.frameThickness;
  function add(name,geometry,material){
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;group.add(mesh);
  }
  function tube(name,points,r=radius,closed=false){
    const curve=new T.CatmullRomCurve3(points,closed);
    add(name,new T.TubeGeometry(curve,closed?80:32,r,10,closed),frame);
  }
  const square=p.frameShape==='square';
  const w=(p.frameShape==='round'?.084:.092)*p.frameSize;
  const h=(p.frameShape==='oval'?.061:square?.072:.084)*p.frameSize;
  const power=x=>Math.sign(x)*Math.abs(x)**(square?.52:1);
  const inner=.113-w;
  tube('GlassesBridge',[-1,-.6,0,.6,1].map(t=>new T.Vector3(t*inner,.021-.018*t*t,.008*(1-t*t))),radius*.83);
  for(const sign of [-1,1]){
    const suffix=sign>0?'L':'R';
    const ring=Array.from({length:80},(_,i)=>{
      const a=i*tau/80,x=w*power(Math.cos(a));
      return new T.Vector3(sign*(.113+x),h*power(Math.sin(a)),-.14*(x+w));
    });
    tube('GlassesRim'+suffix,ring,radius,true);
    const geo=new T.BufferGeometry().setFromPoints([new T.Vector3(sign*.113,0,-.14*w),...ring]);
    geo.setIndex(ring.flatMap((_,i)=>[0,i+1,(i+1)%ring.length+1]));
    geo.computeVertexNormals();
    add('GlassesLens'+suffix,geo,lens);
    const ear=.033-p.glassesHeight;
    tube('GlassesTemple'+suffix,[[.113+w,0,-.28*w],[.236,.004,-.074],[.265,.011,-.183],
      [.28,ear,-.307],[.28,ear-.005,-.353],[.277,ear-.053,-.388]]
      .map(([x,y,z])=>new T.Vector3(sign*x,y,z)),radius*.87);
  }
  return group;
}

// Self-contained GLB exporter mirroring beretGLB in beret-model.js
export function modernAccessoryGLB(kind, parameters = {}) {
  const model = kind === 'glasses' ? buildGlasses(parameters) : kind === 'armband' ? buildArmband(parameters) : buildStaffBadge(parameters);
  model.updateMatrixWorld(true);
  const doc = {
    asset: { version: '2.0', generator: 'W&W modern-accessories nodes' },
    scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [],
    accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }],
  };
  const chunks = [];
  let length = 0;
  function accessor(array, type, componentType, min, max) {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    const offset = length;
    chunks.push(bytes);
    length += bytes.length;
    const pad = (4 - length % 4) % 4;
    if (pad) { chunks.push(new Uint8Array(pad)); length += pad; }
    const vi = doc.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length }) - 1;
    return doc.accessors.push({ bufferView: vi, componentType, count: array.length / (type === 'VEC3' ? 3 : 1), type, ...(min ? { min, max } : {}) }) - 1;
  }
  model.traverse(part => {
    if (!part.isMesh) return;
    const g = part.geometry.clone().applyMatrix4(part.matrixWorld);
    g.computeBoundingBox();
    const pos = accessor(g.attributes.position.array, 'VEC3', 5126, g.boundingBox.min.toArray(), g.boundingBox.max.toArray());
    const normal = accessor(g.attributes.normal.array, 'VEC3', 5126);
    const idxArray = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: g.attributes.position.count }, (_, i) => i);
    const index = accessor(idxArray, 'SCALAR', 5125);
    const color = part.material.color;
    const mat = doc.materials.push({
      name: part.name,
      pbrMetallicRoughness: { baseColorFactor: [color.r, color.g, color.b, part.material.opacity], metallicFactor: 0, roughnessFactor: 1 },
      ...(part.material.transparent ? { alphaMode: 'BLEND' } : {}),
      doubleSided: true,
    }) - 1;
    const mesh = doc.meshes.push({ primitives: [{ attributes: { POSITION: pos, NORMAL: normal }, indices: index, material: mat }] }) - 1;
    doc.scenes[0].nodes.push(doc.nodes.length);
    doc.nodes.push({ name: part.name, mesh });
    g.dispose();
  });
  doc.buffers[0].byteLength = length;
  const raw = new TextEncoder().encode(JSON.stringify(doc));
  const jsonLength = Math.ceil(raw.length / 4) * 4;
  const output = new ArrayBuffer(12 + 8 + jsonLength + 8 + length);
  const view = new DataView(output);
  const bytes = new Uint8Array(output);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, output.byteLength, true);
  view.setUint32(12, jsonLength, true);
  view.setUint32(16, 0x4e4f534a, true);
  bytes.fill(32, 20, 20 + jsonLength);
  bytes.set(raw, 20);
  view.setUint32(20 + jsonLength, length, true);
  view.setUint32(24 + jsonLength, 0x004e4942, true);
  let offset = 28 + jsonLength;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  model.traverse(part => {
    part.geometry?.dispose();
    if (part.material?.map) part.material.map.dispose();
    part.material?.dispose();
  });
  return output;
}

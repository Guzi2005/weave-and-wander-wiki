import * as T from '../vendor/three/build/three.module.js';

const tau = Math.PI * 2;
const clamp = T.MathUtils.clamp;
const num = (v, fallback, min, max) => clamp(Number.isFinite(Number(v)) ? Number(v) : fallback, min, max);
const isHex = s => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);

export const modernAccessoryPalette = {
  lanyardColor: ['#264b6e', '#1f2937', '#7b2d26', '#2e5c4e', '#6d5438', '#4f4668'],
  holderColor: ['#2b3038', '#f0ece1', '#5a4638', '#33485c', '#6e2e2a', '#242426'],
  cardAccent: ['#3b7a68', '#264b6e', '#a94438', '#b88a44', '#5b4b78', '#2f3640'],
  claspColor: ['#c8cdd4', '#cfb06b', '#444850'],
  armbandColor: ['#b3322e', '#264b6e', '#2e5c4e', '#2b2d34', '#8b5e34', '#5c3c6b'],
  trimColor: ['#e8c468', '#f5f1e6', '#25272b', '#c94a42', '#70a8b8'],
};

export const staffBadgeDefaults = {
  lanyardColor: '#264b6e',
  holderColor: '#2b3038',
  cardAccent: '#3b7a68',
  claspColor: '#c8cdd4',
  orientation: 'vertical',
  lanyardLength: 0.28,
  strapWidth: 0.016,
  badgeScale: 1.0,
  badgeTilt: 4,
  chestOffset: 0.014,
  badgeTitle: 'W&W 馆员',
  badgeRole: '站务管理',
  attachMode: 'world',
};

export const staffBadgeSpecs = [
  ['lanyardLength', '挂绳长度', 0.16, 0.42, 0.01, ' m'],
  ['strapWidth', '挂带宽度', 0.010, 0.028, 0.001, ' m'],
  ['badgeScale', '工牌缩放', 0.75, 1.35, 0.05, '×'],
  ['badgeTilt', '牌面仰角', -15, 15, 1, '°'],
  ['chestOffset', '胸前贴合余量', 0.005, 0.050, 0.001, ' m'],
];

export const armbandDefaults = {
  armbandColor: '#b3322e',
  trimColor: '#e8c468',
  style: 'stripe',
  side: 'right',
  height: 1.52,
  width: 0.085,
  thickness: 0.005,
  ease: 0.008,
  attachMode: 'world',
};

export const armbandSpecs = [
  ['height', '佩戴高度', 1.42, 1.66, 0.01, ' m'],
  ['width', '袖章宽幅', 0.055, 0.140, 0.005, ' m'],
  ['thickness', '布料厚度', 0.003, 0.012, 0.001, ' m'],
  ['ease', '贴合松量', 0.004, 0.065, 0.002, ' m'],
];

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
  const strapW = num(p.strapWidth, staffBadgeDefaults.strapWidth, 0.008, 0.032);
  const scale = num(p.badgeScale, staffBadgeDefaults.badgeScale, 0.65, 1.5);
  const tiltDeg = num(p.badgeTilt, staffBadgeDefaults.badgeTilt, -20, 20);
  const chestOff = num(p.chestOffset, staffBadgeDefaults.chestOffset, 0.004, 0.06);
  const horiz = p.orientation === 'horizontal';

  const root = new T.Group();
  root.name = 'StaffBadge';
  const yBias = p.attachMode === 'bone' ? -1.54 : 0; // Spine bone sits at world (0, 1.54, 0)

  // Clasp pivot lies cleanly outside VolumeDoll collar/chest flower front surface (both modes share VolumeDoll body)
  const claspY = 1.93 - drop;
  const chestFrontZ = (drop < 0.20 ? 0.195 : 0.228) + chestOff;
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
  const clasp = new T.Mesh(new T.CylinderGeometry(0.0085 * scale, 0.010 * scale, 0.022 * scale, 12), metalMat);
  clasp.name = 'LanyardClasp';
  clasp.position.set(0, 0.002 * scale, 0);
  pendant.add(clasp);

  const ring = new T.Mesh(new T.TorusGeometry(0.0075 * scale, 0.0022 * scale, 8, 16), metalMat);
  ring.name = 'BadgeSlotRing';
  ring.position.set(0, -0.012 * scale, 0);
  pendant.add(ring);

  const cardW = (horiz ? 0.112 : 0.082) * scale;
  const cardH = (horiz ? 0.076 : 0.118) * scale;
  const holderMat = new T.MeshBasicMaterial({ color: holderHex });
  const holder = new T.Mesh(roundedPlateGeometry(cardW + 0.010 * scale, cardH + 0.014 * scale, 0.005 * scale, 0.008 * scale), holderMat);
  holder.name = 'BadgeHolder';
  holder.position.set(0, -0.019 * scale - cardH * 0.5, 0);
  pendant.add(holder);

  const tex = makeCanvasTexture(256, horiz ? 180 : 340, (ctx, W, H) => {
    ctx.fillStyle = '#f6f2e8';
    ctx.fillRect(0, 0, W, H);
    // Header accent stripe
    const barH = Math.round(H * 0.22);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, W, barH);
    ctx.fillStyle = '#f6f2e8';
    ctx.font = `bold ${Math.round(H * 0.075)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('W&W WIKI', W / 2, barH / 2);
    // Portrait / emblem square
    const boxSize = Math.round(Math.min(W, H) * 0.34);
    const bx = Math.round((W - boxSize) / 2);
    const by = barH + Math.round(H * 0.08);
    ctx.fillStyle = '#e5dfd1';
    ctx.fillRect(bx, by, boxSize, boxSize);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(bx + 2, by + 2, boxSize - 4, boxSize - 4);
    // Stylized 8-point star / stitch motif inside box
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    const cx = W / 2, cy = by + boxSize / 2, r = boxSize * 0.26;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const rad = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    // Title & role
    ctx.fillStyle = '#24272d';
    ctx.font = `bold ${Math.round(H * 0.08)}px sans-serif`;
    ctx.fillText(String(p.badgeTitle || 'W&W 馆员').slice(0, 10), W / 2, by + boxSize + Math.round(H * 0.11));
    ctx.fillStyle = '#5a6069';
    ctx.font = `${Math.round(H * 0.062)}px sans-serif`;
    ctx.fillText(String(p.badgeRole || '站务管理').slice(0, 12), W / 2, by + boxSize + Math.round(H * 0.21));
  });

  const faceGeo = new T.PlaneGeometry(cardW, cardH);
  const faceMat = tex
    ? new T.MeshBasicMaterial({ map: tex })
    : new T.MeshBasicMaterial({ color: accentHex });
  const face = new T.Mesh(faceGeo, faceMat);
  face.name = 'BadgeCard';
  face.position.set(0, -0.019 * scale - cardH * 0.5, 0.0042 * scale);
  pendant.add(face);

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
  [1.40, 0.279, 0.000, 0.115, 0.125],
  [1.48, 0.268, 0.000, 0.100, 0.118],
  [1.56, 0.254, 0.000, 0.087, 0.110],
  [1.64, 0.225, 0.000, 0.083, 0.103],
  [1.72, 0.195, 0.000, 0.080, 0.095],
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
  const width = num(p.width, armbandDefaults.width, 0.045, 0.160);
  const thick = num(p.thickness, armbandDefaults.thickness, 0.002, 0.014);
  const ease = num(p.ease, armbandDefaults.ease, 0.002, 0.085);
  const style = ['stripe', 'plain', 'emblem'].includes(p.style) ? p.style : 'stripe';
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
  const liningMat = new T.MeshBasicMaterial({ color: mainHex, side: T.DoubleSide });
  const pinMat = new T.MeshBasicMaterial({ color: '#c8cdd4' });

  // Note: mannequin's anatomical left arm is +X (UpperArmR in rig naming = viewer left? Wait:
  // in mosuo_ensemble, ArmLeft = -X (x=-0.155) = viewer's left = character's right;
  // ArmRight = +X (x=+0.155) = character's left! Let's support 'left' (+X character's left) & 'right' (-X)).
  const signs = side === 'both' ? [1, -1] : side === 'left' ? [1] : [-1];
  for (const sign of signs) {
    const segs = 48, rows = 8;
    const lowY = height - width / 2, highY = height + width / 2;
    const boneOff = p.attachMode === 'bone' ? new T.Vector3(sign * 0.155, 1.79, 0) : new T.Vector3(0, 0, 0);
    const pos = [], uv = [], idx = [];
    function ring(y, v, inset) {
      const { cx, cz, rx, rz } = armSectionAt(y, ease, p.attachMode);
      const ax = rx + (inset ? 0 : thick);
      const az = rz + (inset ? 0 : thick);
      for (let j = 0; j <= segs; j++) {
        const a = j / segs * tau;
        // Angle shifted by -PI/2*sign so texture center (u=0.5) faces outward on the upper arm
        const phi = a + (sign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        pos.push(sign * cx + ax * Math.sin(phi) - boneOff.x, y - boneOff.y, cz + az * Math.cos(phi) - boneOff.z);
        uv.push(j / segs, v);
      }
    }
    for (let r = 0; r <= rows; r++) ring(T.MathUtils.lerp(lowY, highY, r / rows), r / rows, false);
    for (let r = rows; r >= 0; r--) ring(T.MathUtils.lerp(lowY, highY, r / rows), r / rows, true);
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
        for (const ty of [height + offset - trimH / 2, height + offset + trimH / 2]) {
          const { cx, cz, rx, rz } = armSectionAt(ty, ease + thick + 0.0006, p.attachMode);
          for (let j = 0; j <= segs; j++) {
            const a = j / segs * tau;
            tPos.push(sign * cx + rx * Math.sin(a) - boneOff.x, ty - boneOff.y, cz + rz * Math.cos(a) - boneOff.z);
          }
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

    // Small safety pin / clasp detail on inner side
    const mid = armSectionAt(height, ease + thick, p.attachMode);
    const pin = new T.Mesh(new T.CylinderGeometry(0.0018, 0.0018, width * 0.55, 8), pinMat);
    pin.name = 'ArmbandPin' + (sign > 0 ? 'L' : 'R');
    pin.userData.sideSign = sign;
    pin.position.set(sign * (mid.cx + mid.rx + 0.0015) - boneOff.x, height - boneOff.y, mid.cz - boneOff.z);
    pin.rotation.z = sign * -0.22;
    root.add(pin);
    void liningMat;
  }
  return root;
}

// Self-contained GLB exporter mirroring beretGLB in beret-model.js
export function modernAccessoryGLB(kind, parameters = {}) {
  const model = kind === 'armband' ? buildArmband(parameters) : buildStaffBadge(parameters);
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
      pbrMetallicRoughness: { baseColorFactor: [color.r, color.g, color.b, 1], metallicFactor: 0, roughnessFactor: 1 },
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

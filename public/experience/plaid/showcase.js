export const SHOWCASE_SETS = {
  weave: [
    { key: 'tote', name: '手提包', note: '侧裆与提手' },
    { key: 'pillow', name: '抱枕', note: '滚边与角缝' },
    { key: 'tie', name: '领带', note: '斜裁与折叠' },
  ],
  patch: [
    { key: 'tote', name: '手提包', note: '侧裆与提手' },
    { key: 'pillow', name: '抱枕', note: '滚边与角缝' },
    { key: 'apron', name: '邦典围裙', note: '拼片与系带' },
  ],
  geometry: [
    { key: 'tote', name: '手提包', note: '侧裆与提手' },
    { key: 'pillow', name: '抱枕', note: '滚边与角缝' },
    { key: 'tie', name: '领带', note: '斜裁与折叠' },
  ],
};

export function showcaseKind(workspaceMode, geometric) {
  return workspaceMode === 'patch' ? 'patch' : geometric ? 'geometry' : 'weave';
}

const grain = (() => {
  let value = 0x2f6e2b1;
  const random = () => (value = (value * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 72;
  const c = canvas.getContext('2d');
  const image = c.createImageData(72, 72);
  for (let at = 0; at < image.data.length; at += 4) {
    const tone = 90 + random() * 120;
    image.data[at] = tone; image.data[at + 1] = tone * .94; image.data[at + 2] = tone * .88; image.data[at + 3] = random() * 20;
  }
  c.putImageData(image, 0, 0);
  return canvas;
})();

function paintBackdrop(ctx, width, height, dpr) {
  const wall = ctx.createLinearGradient(0, 0, width * .6, height);
  wall.addColorStop(0, '#f5efe6'); wall.addColorStop(1, '#e7ddd0');
  ctx.fillStyle = wall; ctx.fillRect(0, 0, width, height);

  const back = height * .38, front = height * .94, slope = height * -.025 / width;
  ctx.save();
  ctx.transform(1, slope, 0, 1, 0, 0);
  const wallShadow = ctx.createLinearGradient(0, back - height * .035, 0, back);
  wallShadow.addColorStop(0, 'rgba(91,70,52,0)'); wallShadow.addColorStop(1, 'rgba(91,70,52,.09)');
  ctx.fillStyle = wallShadow; ctx.fillRect(0, back - height * .035, width, height * .035);
  const surface = ctx.createLinearGradient(0, back, width * .15, front);
  surface.addColorStop(0, '#e5d8c5'); surface.addColorStop(.4, '#eaddc9'); surface.addColorStop(1, '#deccb4');
  ctx.fillStyle = surface; ctx.fillRect(0, back, width, front - back);
  const edge = ctx.createLinearGradient(0, front, 0, height * 1.03);
  edge.addColorStop(0, '#cbb69b'); edge.addColorStop(.22, '#d6c3ab'); edge.addColorStop(1, '#c9b79f');
  ctx.fillStyle = edge; ctx.fillRect(0, front, width, height * .1);
  ctx.fillStyle = 'rgba(255,250,239,.28)'; ctx.fillRect(0, front, width, Math.max(dpr, height * .002));
  ctx.fillStyle = 'rgba(111,86,62,.08)'; ctx.fillRect(0, back, width, dpr);
  ctx.restore();

  const light = ctx.createRadialGradient(width * .22, height * .3, 0, width * .3, height * .4, Math.max(width, height) * .8);
  light.addColorStop(0, 'rgba(255,252,243,.25)'); light.addColorStop(1, 'rgba(255,252,243,0)');
  ctx.fillStyle = light; ctx.fillRect(0, 0, width, height);
  const texture = ctx.createPattern(grain, 'repeat');
  if (texture) {
    texture.setTransform(new DOMMatrix().scaleSelf(dpr));
    ctx.save(); ctx.globalAlpha = .32; ctx.fillStyle = texture; ctx.fillRect(0, 0, width, height); ctx.restore();
  }
}

function softShadow(ctx, cx, cy, rx, ry, alpha = .18) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(rx, ry);
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, `rgba(56,40,34,${alpha})`);
  shade.addColorStop(.56, `rgba(56,40,34,${alpha * .42})`);
  shade.addColorStop(1, 'rgba(56,40,34,0)');
  ctx.fillStyle = shade;
  ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Sample the original source in panel-local coordinates; never resize or recolor it.
// Scene sizing is independent of this pattern scale (already supplied in canvas pixels).
function fabricPattern(ctx, source, scale, { x = 0, y = 0, rotation = 0, aspect = 1, skew = 0 } = {}) {
  const pattern = source ? ctx.createPattern(source, 'repeat') : null;
  if (!pattern) return '#cfc2b3';
  const matrix = new DOMMatrix().translateSelf(x, y).rotateSelf(rotation).skewYSelf(skew).scaleSelf(scale * aspect, scale);
  pattern.setTransform(matrix);
  return pattern;
}

function patternFill(ctx, path, source, scale, placement) {
  ctx.save(); ctx.fillStyle = fabricPattern(ctx, source, scale, placement); ctx.fill(path); ctx.restore();
}

function edgeShade(ctx, path, x, y, w, h, strength = .2) {
  ctx.save(); ctx.clip(path);
  const vertical = ctx.createLinearGradient(0, y, 0, y + h);
  vertical.addColorStop(0, `rgba(52,36,31,${strength * .7})`);
  vertical.addColorStop(.14, 'rgba(52,36,31,0)'); vertical.addColorStop(.8, 'rgba(52,36,31,0)');
  vertical.addColorStop(1, `rgba(52,36,31,${strength})`);
  ctx.fillStyle = vertical; ctx.fillRect(x, y, w, h);
  const horizontal = ctx.createLinearGradient(x, 0, x + w, 0);
  horizontal.addColorStop(0, `rgba(52,36,31,${strength * .9})`);
  horizontal.addColorStop(.14, 'rgba(52,36,31,0)'); horizontal.addColorStop(.84, 'rgba(52,36,31,0)');
  horizontal.addColorStop(1, `rgba(52,36,31,${strength * .8})`);
  ctx.fillStyle = horizontal; ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function highlight(ctx, path, cx, cy, radius, alpha = .2) {
  ctx.save();
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, radius));
  glow.addColorStop(0, `rgba(255,251,243,${alpha})`);
  glow.addColorStop(.6, `rgba(255,249,240,${alpha * .32})`); glow.addColorStop(1, 'rgba(255,249,240,0)');
  ctx.fillStyle = glow; ctx.fill(path); ctx.restore();
}

function outline(ctx, path, dpr, alpha = .35, width = 1) {
  ctx.save(); ctx.strokeStyle = `rgba(88,68,58,${alpha})`; ctx.lineWidth = width * dpr; ctx.stroke(path); ctx.restore();
}

function crease(ctx, draw, width, alpha, dpr) {
  ctx.save(); ctx.strokeStyle = `rgba(52,36,31,${alpha})`;
  ctx.lineWidth = width * dpr; ctx.lineCap = 'round';
  ctx.beginPath(); draw(ctx); ctx.stroke(); ctx.restore();
}

function stitch(ctx, path, dpr, alpha = .5) {
  ctx.save(); ctx.strokeStyle = `rgba(255,248,238,${alpha})`; ctx.lineWidth = .8 * dpr;
  ctx.setLineDash([2.5 * dpr, 2.5 * dpr]); ctx.lineCap = 'round'; ctx.stroke(path); ctx.restore();
}

function contactFill(ctx, path, dpr, blur = 4) {
  ctx.save(); ctx.shadowColor = 'rgba(65,46,32,.23)'; ctx.shadowBlur = blur * dpr;
  ctx.shadowOffsetY = 2 * dpr; ctx.fillStyle = '#cfc2b3'; ctx.fill(path); ctx.restore();
}

function drawHandle(ctx, path, s, dpr, rear = false) {
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = rear ? '#846e58' : '#957b61'; ctx.lineWidth = s * .042; ctx.stroke(path);
  ctx.strokeStyle = rear ? '#a68c70' : '#bca181'; ctx.lineWidth = s * .032; ctx.stroke(path);
  stitch(ctx, path, dpr, .42); ctx.restore();
}

function drawTote(ctx, { x, y, size: s }, source, scale, dpr) {
  ctx.save(); ctx.translate(x, y);
  softShadow(ctx, s * .1, s * .035, s * .6, s * .115, .13);
  softShadow(ctx, -s * .015, s * .008, s * .47, s * .045, .3);
  softShadow(ctx, -s * .025, s * .006, s * .35, s * .018, .24);

  const rearHandle = new Path2D();
  rearHandle.moveTo(-s * .18, -s * .68);
  rearHandle.bezierCurveTo(-s * .23, -s * 1.1, s * .32, -s * 1.13, s * .35, -s * .68);
  drawHandle(ctx, rearHandle, s, dpr, true);
  const mouth = new Path2D();
  mouth.moveTo(-s * .46, -s * .65); mouth.lineTo(-s * .32, -s * .71);
  mouth.quadraticCurveTo(s * .08, -s * .675, s * .46, -s * .71);
  mouth.lineTo(s * .3, -s * .66); mouth.quadraticCurveTo(-s * .08, -s * .6, -s * .46, -s * .65);
  mouth.closePath();
  ctx.fillStyle = '#776151'; ctx.fill(mouth); outline(ctx, mouth, dpr, .35, 1.4);

  const side = new Path2D();
  side.moveTo(s * .3, -s * .66); side.lineTo(s * .46, -s * .71);
  side.bezierCurveTo(s * .51, -s * .46, s * .5, -s * .18, s * .43, -s * .065);
  side.quadraticCurveTo(s * .37, -s * .027, s * .3, -s * .025);
  side.quadraticCurveTo(s * .35, -s * .36, s * .3, -s * .66); side.closePath();
  patternFill(ctx, side, source, scale, { x: s * .3, y: -s * .66, aspect: .42, skew: -18 });
  ctx.fillStyle = 'rgba(63,43,31,.16)'; ctx.fill(side);
  edgeShade(ctx, side, s * .29, -s * .72, s * .23, s * .72, .28);
  outline(ctx, side, dpr);
  const sideFold = new Path2D();
  sideFold.moveTo(s * .4, -s * .665); sideFold.quadraticCurveTo(s * .46, -s * .34, s * .39, -s * .07);
  outline(ctx, sideFold, dpr, .23); stitch(ctx, sideFold, dpr, .25);

  const body = new Path2D();
  body.moveTo(-s * .46, -s * .65);
  body.quadraticCurveTo(-s * .08, -s * .605, s * .3, -s * .66);
  body.bezierCurveTo(s * .34, -s * .45, s * .35, -s * .16, s * .3, -s * .025);
  body.quadraticCurveTo(-s * .01, s * .012, -s * .365, 0);
  body.quadraticCurveTo(-s * .455, -s * .002, -s * .46, -s * .095);
  body.bezierCurveTo(-s * .48, -s * .28, -s * .48, -s * .46, -s * .46, -s * .65); body.closePath();
  patternFill(ctx, body, source, scale, { x: -s * .46, y: -s * .65, skew: -1.5 });
  edgeShade(ctx, body, -s * .49, -s * .67, s * .86, s * .69, .24);
  highlight(ctx, body, -s * .22, -s * .44, s * .58, .16);
  ctx.save(); ctx.clip(body);
  const lip = ctx.createLinearGradient(0, -s * .66, 0, -s * .56);
  lip.addColorStop(0, 'rgba(48,32,25,.2)'); lip.addColorStop(1, 'rgba(48,32,25,0)');
  ctx.fillStyle = lip; ctx.fillRect(-s * .5, -s * .67, s, s * .13);
  for (const sign of [-1, 1]) {
    crease(ctx, c => {
      c.moveTo(sign < 0 ? -s * .41 : s * .27, -s * .05);
      c.quadraticCurveTo(sign < 0 ? -s * .34 : s * .23, -s * .13, sign < 0 ? -s * .37 : s * .27, -s * .28);
    }, 1.5, .09, dpr);
  }
  ctx.restore(); outline(ctx, body, dpr, .38, 1.2);
  const topSeam = new Path2D();
  topSeam.moveTo(-s * .445, -s * .602); topSeam.quadraticCurveTo(-s * .07, -s * .561, s * .292, -s * .61);
  stitch(ctx, topSeam, dpr);
  const hem = new Path2D();
  hem.moveTo(-s * .418, -s * .047); hem.quadraticCurveTo(-s * .045, -s * .012, s * .286, -s * .066);
  outline(ctx, hem, dpr, .13); stitch(ctx, hem, dpr, .42);

  const frontHandle = new Path2D();
  frontHandle.moveTo(-s * .29, -s * .576);
  frontHandle.bezierCurveTo(-s * .35, -s * 1.16, s * .18, -s * 1.14, s * .2, -s * .597);
  drawHandle(ctx, frontHandle, s, dpr);
  for (const [ax, ay] of [[-.29, -.585], [.2, -.606]]) {
    const tab = new Path2D(); tab.rect(s * (ax - .022), s * (ay - .014), s * .044, s * .075);
    ctx.fillStyle = '#b59a79'; ctx.fill(tab); outline(ctx, tab, dpr, .24); stitch(ctx, tab, dpr, .4);
    ctx.beginPath(); ctx.arc(ax * s, (ay + .028) * s, s * .006, 0, Math.PI * 2); ctx.fillStyle = '#876b4f'; ctx.fill();
  }
  ctx.restore();
}

function pillowPath(cx, cy, s) {
  const L = cx - s / 2, R = cx + s / 2, T = cy - s / 2, B = cy + s / 2, k = s * .14, bow = s * .055;
  const path = new Path2D();
  path.moveTo(L + k, T);
  path.bezierCurveTo(L + s * .34, T - bow, R - s * .34, T - bow, R - k, T);
  path.quadraticCurveTo(R, T, R, T + k);
  path.bezierCurveTo(R + bow, T + s * .34, R + bow, B - s * .34, R, B - k);
  path.quadraticCurveTo(R, B, R - k, B);
  path.bezierCurveTo(R - s * .34, B + bow, L + s * .34, B + bow, L + k, B);
  path.quadraticCurveTo(L, B, L, B - k);
  path.bezierCurveTo(L - bow, B - s * .34, L - bow, T + s * .34, L, T + k);
  path.quadraticCurveTo(L, T, L + k, T); path.closePath();
  return path;
}

// The same foreshortened plane is shared by every flat-laid textile.
function tabletopPose(ctx, x, y, rotation = 0) {
  ctx.translate(x, y); ctx.transform(1, -.065, .16, .6, 0, 0); ctx.rotate(rotation);
}

function drawPillow(ctx, { x, y, size: s }, source, scale, dpr) {
  softShadow(ctx, x + s * .025, y + s * .065, s * .62, s * .26, .2);
  ctx.save(); tabletopPose(ctx, x, y, -.16);
  const lower = pillowPath(0, s * .045, s * .98), upper = pillowPath(0, -s * .055, s);
  contactFill(ctx, lower, dpr, 5); patternFill(ctx, lower, source, scale);
  ctx.fillStyle = 'rgba(66,45,34,.2)'; ctx.fill(lower); outline(ctx, lower, dpr, .3, 1.3);
  patternFill(ctx, upper, source, scale, { x: -s / 2, y: -s * .555 });
  edgeShade(ctx, upper, -s * .55, -s * .6, s * 1.1, s * 1.12, .3);
  highlight(ctx, upper, -s * .18, -s * .2, s * .62, .24);
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    crease(ctx, c => {
      c.moveTo(dx * s * .435, dy * s * .43 - s * .055);
      c.quadraticCurveTo(dx * s * .34, dy * s * .3 - s * .055, dx * s * .23, dy * s * .25 - s * .055);
    }, 1.3, .14, dpr);
  }
  outline(ctx, upper, dpr, .46, 2);
  stitch(ctx, pillowPath(0, -s * .055, s * .94), dpr, .5);
  ctx.restore();
}

function drawTie(ctx, { x, y, size: s }, source, scale, dpr) {
  ctx.save(); tabletopPose(ctx, x, y, -.7);
  const tail = new Path2D();
  tail.moveTo(-s * .024, -s * .31);
  tail.bezierCurveTo(-s * .19, -s * .62, s * .23, -s * .64, s * .18, -s * .29);
  tail.lineTo(s * .115, s * .11); tail.lineTo(s * .055, s * .15); tail.lineTo(s * .025, s * .09);
  tail.lineTo(s * .11, -s * .31);
  tail.bezierCurveTo(s * .16, -s * .52, -s * .09, -s * .55, s * .036, -s * .33); tail.closePath();
  contactFill(ctx, tail, dpr); patternFill(ctx, tail, source, scale, { rotation: 45 });
  ctx.fillStyle = 'rgba(52,36,31,.13)'; ctx.fill(tail); outline(ctx, tail, dpr, .3);
  const blade = new Path2D();
  blade.moveTo(-s * .037, -s * .32);
  blade.bezierCurveTo(-s * .07, -s * .11, -s * .135, s * .2, -s * .125, s * .31);
  blade.lineTo(0, s * .5); blade.lineTo(s * .13, s * .31);
  blade.bezierCurveTo(s * .12, s * .1, s * .075, -s * .19, s * .044, -s * .32); blade.closePath();
  contactFill(ctx, blade, dpr); patternFill(ctx, blade, source, scale, { rotation: 45 });
  edgeShade(ctx, blade, -s * .14, -s * .33, s * .28, s * .85, .23);
  highlight(ctx, blade, -s * .035, s * .02, s * .4, .16); outline(ctx, blade, dpr);
  crease(ctx, c => { c.moveTo(-s * .015, -s * .27); c.quadraticCurveTo(-s * .035, s * .1, 0, s * .44); }, 1, .12, dpr);
  const knot = new Path2D();
  knot.moveTo(-s * .065, -s * .375); knot.quadraticCurveTo(0, -s * .395, s * .067, -s * .375);
  knot.lineTo(s * .038, -s * .277); knot.quadraticCurveTo(0, -s * .26, -s * .038, -s * .277); knot.closePath();
  contactFill(ctx, knot, dpr, 3); patternFill(ctx, knot, source, scale, { rotation: -30 });
  edgeShade(ctx, knot, -s * .07, -s * .4, s * .14, s * .14, .3); outline(ctx, knot, dpr);
  const tip = new Path2D();
  tip.moveTo(-s * .111, s * .31); tip.lineTo(0, s * .479); tip.lineTo(s * .116, s * .31);
  stitch(ctx, tip, dpr, .4); ctx.restore();
}

function drawApron(ctx, { x, y, size: s }, source, scale, dpr) {
  ctx.save(); tabletopPose(ctx, x, y, .12);
  const straps = [new Path2D(), new Path2D(), new Path2D()];
  straps[0].moveTo(-s * .09, -s * .35);
  straps[0].bezierCurveTo(-s * .24, -s * .69, s * .24, -s * .7, s * .1, -s * .35);
  straps[1].moveTo(-s * .21, -s * .12);
  straps[1].bezierCurveTo(-s * .58, -s * .25, -s * .56, s * .02, -s * .39, s * .06);
  straps[2].moveTo(s * .21, -s * .12);
  straps[2].bezierCurveTo(s * .53, -s * .22, s * .55, s * .04, s * .4, s * .16);
  for (const strap of straps) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = s * .035;
    ctx.shadowColor = 'rgba(65,46,32,.2)'; ctx.shadowBlur = 3 * dpr; ctx.shadowOffsetY = 2 * dpr;
    ctx.strokeStyle = '#b5a08a'; ctx.stroke(strap); ctx.restore();
    ctx.save(); ctx.lineWidth = s * .026; ctx.strokeStyle = fabricPattern(ctx, source, scale); ctx.stroke(strap); ctx.restore();
    stitch(ctx, strap, dpr, .42);
  }
  const body = new Path2D();
  body.moveTo(-s * .13, -s * .37); body.quadraticCurveTo(0, -s * .345, s * .13, -s * .37);
  body.quadraticCurveTo(s * .135, -s * .17, s * .23, -s * .115);
  body.quadraticCurveTo(s * .28, s * .15, s * .36, s * .415);
  body.quadraticCurveTo(s * .33, s * .47, s * .23, s * .455);
  body.quadraticCurveTo(0, s * .48, -s * .26, s * .45);
  body.quadraticCurveTo(-s * .37, s * .47, -s * .36, s * .4);
  body.lineTo(-s * .23, -s * .115); body.quadraticCurveTo(-s * .135, -s * .17, -s * .13, -s * .37); body.closePath();
  contactFill(ctx, body, dpr, 5);
  patternFill(ctx, body, source, scale, { x: -s * .36, y: -s * .37 });
  edgeShade(ctx, body, -s * .38, -s * .39, s * .76, s * .88, .22);
  highlight(ctx, body, -s * .12, -s * .05, s * .54, .15); outline(ctx, body, dpr);
  for (const at of [-.16, .16]) {
    crease(ctx, c => { c.moveTo(at * s, -s * .1); c.quadraticCurveTo(at * s * .8, s * .18, at * s * 1.5, s * .43); }, 1.4, .09, dpr);
  }
  const waist = new Path2D();
  waist.moveTo(-s * .22, -s * .12); waist.quadraticCurveTo(0, -s * .105, s * .22, -s * .12);
  outline(ctx, waist, dpr, .15, 3); stitch(ctx, waist, dpr);
  const hem = new Path2D();
  hem.moveTo(-s * .33, s * .412); hem.quadraticCurveTo(0, s * .47, s * .33, s * .415); stitch(ctx, hem, dpr);
  const pocket = new Path2D();
  pocket.moveTo(-s * .13, s * .07); pocket.lineTo(s * .13, s * .07);
  pocket.lineTo(s * .12, s * .255); pocket.quadraticCurveTo(0, s * .28, -s * .12, s * .255); pocket.closePath();
  contactFill(ctx, pocket, dpr, 2);
  patternFill(ctx, pocket, source, scale, { x: -s * .13, y: s * .07 });
  edgeShade(ctx, pocket, -s * .14, s * .06, s * .28, s * .22, .17); stitch(ctx, pocket, dpr, .5);
  ctx.restore();
}

const painters = { tote: drawTote, pillow: drawPillow, tie: drawTie, apron: drawApron };

function stageItems(keys, width, height) {
  const portrait = width < height * 1.1;
  const stages = [];
  const place = (key, x, y, across, tall) => stages.push({ key, x: width * x, y: height * y, size: Math.min(width * across, height * tall) });
  if (keys.length === 1) {
    const key = keys[0];
    if (key === 'tote') place(key, .51, .79, .73, .7);
    else if (key === 'pillow') place(key, .5, .68, .76, .64);
    else if (key === 'tie') place(key, .5, .7, .99, .88);
    else place(key, .5, .7, .8, .68);
  } else if (keys.includes('tote')) {
    const others = keys.filter(key => key !== 'tote');
    if (others.length === 1) {
      if (portrait) {
        place('tote', .48, .57, .69, .45);
        place(others[0], .54, .79, .7, .43);
      } else {
        place('tote', .31, .79, .43, .69);
        place(others[0], .73, .7, .38, .6);
      }
    } else if (portrait) {
      place('tote', .47, .5, .64, .39);
      place('pillow', .35, .64, .57, .3);
      place(others[1], .64, .835, .65, others[1] === 'apron' ? .29 : .35);
    } else {
      place('tote', .28, .78, .4, .65);
      place('pillow', .72, .6, .31, .43);
      place(others[1], .71, .825, .36, others[1] === 'apron' ? .33 : .42);
    }
  } else if (keys.length === 2) {
    if (portrait) {
      place(keys[0], .43, .56, .69, .48);
      place(keys[1], .56, .8, .74, .4);
    } else {
      place(keys[0], .3, .64, .41, .62);
      place(keys[1], .75, .74, .4, .54);
    }
  }
  return stages.sort((a, b) => a.y - b.y);
}

export function drawShowcasePreview(ctx, source, { width, height, dpr = 1, scale = 1, kind = 'weave', items = ['tote'] }) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
  dpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  scale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const entries = Object.hasOwn(SHOWCASE_SETS, kind) ? SHOWCASE_SETS[kind] : SHOWCASE_SETS.weave;
  const selected = new Set(Array.isArray(items) ? items : []);
  // Catalog order keeps staging stable when toggles are clicked in a different order.
  const keys = entries.filter(entry => selected.has(entry.key)).map(entry => entry.key);
  ctx.save();
  paintBackdrop(ctx, width, height, dpr);
  for (const stage of stageItems(keys, width, height)) painters[stage.key](ctx, stage, source, scale, dpr);
  ctx.restore();
}

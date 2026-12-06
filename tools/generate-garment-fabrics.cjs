// Procedural seamless silk & jacquard textile swatch generator for Qipao and Republican Aoqun.
// Run with Playwright on NODE_PATH:
//   $env:NODE_PATH='D:\GodotProjects\weave-and-wander\asset-workbench\node_modules'; node tools/generate-garment-fabrics.cjs
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '../public/assets/node-styles/fabrics');
fs.mkdirSync(OUT_DIR, { recursive: true });

(async () => {
  const browser = await chromium.launch({
    channel: 'msedge',
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage();
    const swatches = await page.evaluate(async () => {
      const S = 1024;
      const OUT = 512;

      function mulberry32(seed) {
        let a = seed >>> 0;
        return () => {
          a |= 0; a = (a + 0x6D2B79F5) | 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }

      function makeCanvas(w = S, h = S) {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        return [c, c.getContext('2d')];
      }

      function addWeaveGrain(ctx, { seed = 11, amp = 8, ribY = 4, ribX = 4, diagonal = false, slub = 0.08 }) {
        const img = ctx.getImageData(0, 0, S, S);
        const d = img.data;
        const rnd = mulberry32(seed);
        // Precompute gentle row slub variations
        const rowBias = new Float32Array(S);
        for (let y = 0; y < S; y++) rowBias[y] = (rnd() - 0.5) * 2 * slub * 18;
        const colBias = new Float32Array(S);
        for (let x = 0; x < S; x++) colBias[x] = (rnd() - 0.5) * 2 * slub * 14;
        for (let y = 0; y < S; y++) {
          const wy = Math.sin((y / ribY) * Math.PI * 2);
          for (let x = 0; x < S; x++) {
            const idx = (y * S + x) * 4;
            const wx = Math.sin((x / ribX) * Math.PI * 2);
            const twill = diagonal ? Math.sin(((x + y * 1.5) / 8) * Math.PI * 2) * 0.65 : 0;
            const n = (rnd() - 0.5) * amp * 0.7 + (wx * 0.45 + wy * 0.55 + twill) * amp + rowBias[y] + colBias[x];
            d[idx] = Math.max(0, Math.min(255, d[idx] + n));
            d[idx + 1] = Math.max(0, Math.min(255, d[idx + 1] + n * 0.96));
            d[idx + 2] = Math.max(0, Math.min(255, d[idx + 2] + n * 0.92));
          }
        }
        ctx.putImageData(img, 0, 0);
      }

      function drawWrapped(ctx, x, y, drawFn, wrapX = true, wrapY = true) {
        const oxs = wrapX ? [-S, 0, S] : [0];
        const oys = wrapY ? [-S, 0, S] : [0];
        for (const ox of oxs) {
          for (const oy of oys) {
            ctx.save();
            ctx.translate(x + ox, y + oy);
            drawFn(ctx);
            ctx.restore();
          }
        }
      }

      function drawBlossom(ctx, petals, rx, ry, petalCol, rimCol, centerCol) {
        for (let i = 0; i < petals; i++) {
          const a = (i / petals) * Math.PI * 2;
          ctx.save();
          ctx.rotate(a);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-rx * 0.68, -ry * 0.35, -rx * 0.55, -ry * 1.05, 0, -ry);
          ctx.bezierCurveTo(rx * 0.55, -ry * 1.05, rx * 0.68, -ry * 0.35, 0, 0);
          ctx.fillStyle = petalCol;
          ctx.fill();
          if (rimCol) {
            ctx.lineWidth = 1.4;
            ctx.strokeStyle = rimCol;
            ctx.stroke();
          }
          ctx.restore();
        }
        if (centerCol) {
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(2, rx * 0.28), 0, Math.PI * 2);
          ctx.fillStyle = centerCol;
          ctx.fill();
        }
      }

      function drawLeaf(ctx, len, wid, fillCol, veinCol) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(wid, -len * 0.28, wid * 0.85, -len * 0.78, 0, -len);
        ctx.bezierCurveTo(-wid * 0.85, -len * 0.78, -wid, -len * 0.28, 0, 0);
        ctx.fillStyle = fillCol;
        ctx.fill();
        if (veinCol) {
          ctx.beginPath();
          ctx.moveTo(0, -2);
          ctx.lineTo(0, -len * 0.82);
          ctx.lineWidth = 1.1;
          ctx.strokeStyle = veinCol;
          ctx.stroke();
        }
      }

      function drawPeony(ctx, size, mainCol, hiCol, edgeCol) {
        // Outer ruffled peony petals
        const outer = 8;
        for (let i = 0; i < outer; i++) {
          ctx.save();
          ctx.rotate((i / outer) * Math.PI * 2);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-size * 0.42, -size * 0.35, -size * 0.52, -size * 0.92, -size * 0.14, -size * 0.98);
          ctx.quadraticCurveTo(0, -size * 0.88, size * 0.14, -size * 0.98);
          ctx.bezierCurveTo(size * 0.52, -size * 0.92, size * 0.42, -size * 0.35, 0, 0);
          ctx.fillStyle = mainCol;
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = edgeCol;
          ctx.stroke();
          ctx.restore();
        }
        // Inner curved petals
        const inner = 6;
        for (let i = 0; i < inner; i++) {
          ctx.save();
          ctx.rotate((i / inner) * Math.PI * 2 + 0.32);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-size * 0.28, -size * 0.2, -size * 0.30, -size * 0.58, 0, -size * 0.62);
          ctx.bezierCurveTo(size * 0.30, -size * 0.58, size * 0.28, -size * 0.2, 0, 0);
          ctx.fillStyle = hiCol;
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = edgeCol;
          ctx.stroke();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.14, 0, Math.PI * 2);
        ctx.fillStyle = edgeCol;
        ctx.fill();
      }

      function drawScrollVine(ctx, scale, col, lw = 2.6) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-80 * scale, 30 * scale);
        ctx.bezierCurveTo(-30 * scale, -45 * scale, 45 * scale, 42 * scale, 88 * scale, -28 * scale);
        ctx.stroke();
        // Curl offshoots
        ctx.beginPath();
        ctx.moveTo(-25 * scale, -4 * scale);
        ctx.bezierCurveTo(-35 * scale, -36 * scale, -6 * scale, -48 * scale, 10 * scale, -26 * scale);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(32 * scale, 10 * scale);
        ctx.bezierCurveTo(46 * scale, 38 * scale, 72 * scale, 28 * scale, 66 * scale, 6 * scale);
        ctx.stroke();
      }

      function finalize(canvas) {
        const out = document.createElement('canvas');
        out.width = OUT; out.height = OUT;
        const octx = out.getContext('2d');
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(canvas, 0, 0, OUT, OUT);
        return out.toDataURL('image/webp', 0.94).split(',')[1];
      }

      const results = {};

      // 1. qipao-floral-red.webp: Deep carmine crepe (#9a272a) with painterly white/blush scattered sprays
      {
        const [c, ctx] = makeCanvas();
        ctx.fillStyle = '#9a272a';
        ctx.fillRect(0, 0, S, S);
        const sprays = [
          [140, 150, -0.35, 1.15],
          [520, 120, 0.42, 0.98],
          [850, 210, 0.15, 1.10],
          [320, 405, 0.65, 1.18],
          [715, 450, -0.55, 1.05],
          [110, 690, 0.25, 1.02],
          [495, 760, -0.22, 1.16],
          [870, 790, 0.52, 1.04],
          [245, 920, -0.60, 0.94],
          [660, 955, 0.30, 0.96],
        ];
        for (const [x, y, rot, sc] of sprays) {
          drawWrapped(ctx, x, y, g => {
            g.rotate(rot);
            g.scale(sc, sc);
            g.strokeStyle = 'rgba(232, 198, 196, 0.52)';
            g.lineWidth = 2.2;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(-28, 28);
            g.quadraticCurveTo(0, 2, 30, -26);
            g.moveTo(-4, 6);
            g.quadraticCurveTo(-20, -12, -28, -24);
            g.stroke();
            g.save(); g.translate(-16, 12); g.rotate(-0.9); drawLeaf(g, 24, 10, 'rgba(236,208,208,0.68)', null); g.restore();
            g.save(); g.translate(12, -10); g.rotate(0.7); drawLeaf(g, 22, 9, 'rgba(236,208,208,0.68)', null); g.restore();
            g.save(); g.translate(5, -7); drawBlossom(g, 5, 12, 26, 'rgba(249,238,240,0.92)', 'rgba(222,168,174,0.58)', '#d27d84'); g.restore();
            g.save(); g.translate(-24, -22); drawBlossom(g, 5, 7, 15, 'rgba(247,226,228,0.88)', null, '#ca6f77'); g.restore();
            g.save(); g.translate(24, -26); drawBlossom(g, 4, 5.5, 12, 'rgba(247,226,228,0.84)', null, null); g.restore();
          });
        }
        addWeaveGrain(ctx, { seed: 101, amp: 7, ribY: 3.5, ribX: 3.5, slub: 0.08 });
        results['qipao-floral-red'] = finalize(c);
      }

      // 2. aoqun-brocade-apricot.webp: Warm apricot gold (#e1a333) with luminous champagne/cream damask
      {
        const [c, ctx] = makeCanvas();
        ctx.fillStyle = '#e1a333';
        ctx.fillRect(0, 0, S, S);
        const tiles = [
          [170, 170, 0.2, 1.0], [512, 80, -0.4, 0.85], [850, 190, 0.5, 0.95],
          [80, 512, -0.3, 0.9], [430, 440, 0.15, 1.08], [760, 530, -0.25, 0.96],
          [220, 820, 0.45, 0.94], [590, 790, -0.35, 1.02], [910, 880, 0.1, 0.86],
        ];
        for (const [x, y, rot, sc] of tiles) {
          drawWrapped(ctx, x, y, g => {
            g.rotate(rot);
            g.scale(sc, sc);
            drawScrollVine(g, 1.15, 'rgba(255,232,168,0.42)', 4.5);
            for (const [lx, ly, lr] of [[-52, 12, -0.8], [-24, -38, 0.4], [38, -28, 0.9], [56, 22, -2.2]]) {
              g.save(); g.translate(lx, ly); g.rotate(lr);
              drawLeaf(g, 46, 17, 'rgba(255,236,184,0.42)', 'rgba(255,247,222,0.45)');
              g.restore();
            }
            drawPeony(g, 56, 'rgba(252,226,154,0.52)', 'rgba(255,244,208,0.68)', 'rgba(201,134,26,0.34)');
          });
        }
        addWeaveGrain(ctx, { seed: 202, amp: 8, ribY: 4, ribX: 3.5, diagonal: true, slub: 0.12 });
        results['aoqun-brocade-apricot'] = finalize(c);
      }

      // 3. aoqun-brocade-ivory.webp: Warm ivory-cream (#f0ece0) with pearl-silver & champagne floral damask
      {
        const [c, ctx] = makeCanvas();
        ctx.fillStyle = '#efeadd';
        ctx.fillRect(0, 0, S, S);
        const tiles = [
          [160, 150, -0.2, 1.0], [500, 110, 0.35, 0.9], [840, 200, -0.45, 0.96],
          [110, 480, 0.5, 0.88], [460, 460, -0.15, 1.05], [790, 520, 0.3, 0.92],
          [210, 810, -0.35, 0.95], [570, 820, 0.25, 1.0], [890, 840, -0.2, 0.88],
        ];
        for (const [x, y, rot, sc] of tiles) {
          drawWrapped(ctx, x, y, g => {
            g.rotate(rot);
            g.scale(sc, sc);
            drawScrollVine(g, 1.1, 'rgba(255,255,252,0.75)', 4.2);
            for (const [lx, ly, lr] of [[-48, 16, -0.9], [-20, -35, 0.5], [40, -25, 0.8], [52, 24, 2.3]]) {
              g.save(); g.translate(lx, ly); g.rotate(lr);
              drawLeaf(g, 42, 15, 'rgba(255,255,255,0.68)', 'rgba(218,212,196,0.5)');
              g.restore();
            }
            drawPeony(g, 52, 'rgba(255,255,252,0.72)', 'rgba(255,255,255,0.88)', 'rgba(208,200,180,0.45)');
          });
        }
        addWeaveGrain(ctx, { seed: 303, amp: 5.5, ribY: 3.5, ribX: 3.5, diagonal: true, slub: 0.08 });
        results['aoqun-brocade-ivory'] = finalize(c);
      }

      // 4. aoqun-brocade-royal.webp: Royal blue (#1c42a8) with sweeping silver-white phoenix plumes & peonies
      {
        const [c, ctx] = makeCanvas();
        ctx.fillStyle = '#1b40a6';
        ctx.fillRect(0, 0, S, S);
        function drawPhoenixFeatherCluster(g) {
          for (let p = -3; p <= 3; p++) {
            g.save();
            g.rotate(p * 0.24);
            const len = 104 - Math.abs(p) * 10;
            const curveX = p * 22 + 12;
            // Silvery plume leaf body formed by tapered feathery curves
            g.fillStyle = 'rgba(224,236,252,0.62)';
            g.beginPath();
            g.moveTo(0, 0);
            g.bezierCurveTo(curveX * 0.3 - 10, -len * 0.4, curveX * 0.7 - 12, -len * 0.8, curveX, -len);
            g.bezierCurveTo(curveX * 0.7 + 12, -len * 0.72, curveX * 0.3 + 8, -len * 0.35, 0, 0);
            g.fill();
            g.strokeStyle = 'rgba(244,248,255,0.86)';
            g.lineWidth = 1.6;
            g.beginPath();
            g.moveTo(0, 0);
            g.quadraticCurveTo(curveX * 0.4, -len * 0.52, curveX, -len);
            g.stroke();
            g.restore();
          }
        }
        const medallions = [
          [175, 175, 0.22, 1.05], [535, 130, -0.35, 0.96], [875, 215, 0.45, 1.02],
          [135, 520, -0.30, 1.00], [495, 490, 0.12, 1.12], [835, 535, -0.42, 0.98],
          [215, 845, 0.35, 1.02], [595, 825, -0.18, 1.06], [910, 865, 0.50, 0.96],
        ];
        for (const [x, y, rot, sc] of medallions) {
          drawWrapped(ctx, x, y, g => {
            g.rotate(rot);
            g.scale(sc, sc);
            g.save(); g.translate(-12, -24); g.rotate(-0.42); drawPhoenixFeatherCluster(g); g.restore();
            g.save(); g.translate(24, 20); g.rotate(2.38); drawPhoenixFeatherCluster(g); g.restore();
            g.save(); g.translate(-42, 26); g.rotate(-2.1); drawLeaf(g, 38, 14, 'rgba(218,230,248,0.72)', 'rgba(244,249,255,0.85)'); g.restore();
            g.save(); g.translate(46, -24); g.rotate(0.7); drawLeaf(g, 36, 14, 'rgba(218,230,248,0.72)', 'rgba(244,249,255,0.85)'); g.restore();
            drawPeony(g, 54, 'rgba(202,216,242,0.85)', 'rgba(242,247,255,0.95)', 'rgba(18,45,126,0.58)');
          });
        }
        addWeaveGrain(ctx, { seed: 404, amp: 8, ribY: 3.5, ribX: 3.5, diagonal: true, slub: 0.11 });
        results['aoqun-brocade-royal'] = finalize(c);
      }

      // 5. aoqun-brocade-ginger.webp: Ginger-ochre (#c99c2e) with horizontal slub ribs & small tonal lattice
      {
        const [c, ctx] = makeCanvas();
        ctx.fillStyle = '#c89a2c';
        ctx.fillRect(0, 0, S, S);
        // Fine horizontal ottoman ribs (every 12px = 2.6mm silk weave at repeat 1.2)
        const rnd = mulberry32(505);
        for (let y = 0; y < S; y += 8) {
          const v = 0.06 * Math.sin(y * 0.4) + (rnd() - 0.5) * 0.08;
          ctx.fillStyle = v > 0 ? `rgba(252,226,138,${(0.18 + v).toFixed(3)})` : `rgba(138,94,14,${(0.14 - v).toFixed(3)})`;
          ctx.fillRect(0, y, S, 3.5);
        }
        // Subtle tiny tonal diamond-floral lattice weave
        const step = 64;
        for (let gy = step / 2; gy < S; gy += step) {
          for (let gx = step / 2; gx < S; gx += step) {
            const x = gx + ((Math.round(gy / step) % 2) * step * 0.5);
            drawWrapped(ctx, x, gy, g => {
              g.strokeStyle = 'rgba(252,224,140,0.22)';
              g.lineWidth = 1.6;
              g.beginPath();
              g.moveTo(0, -18); g.lineTo(18, 0); g.lineTo(0, 18); g.lineTo(-18, 0); g.closePath();
              g.stroke();
              drawBlossom(g, 4, 4.2, 9, 'rgba(248,220,136,0.24)', null, null);
            });
          }
        }
        addWeaveGrain(ctx, { seed: 506, amp: 9, ribY: 6, ribX: 3.5, slub: 0.16 });
        results['aoqun-brocade-ginger'] = finalize(c);
      }

      // 6. aoqun-skirt-black-jacquard.webp: Deep charcoal satin (#191b1f) + ornate tonal floral hem border (y in [640..1024])
      {
        const [c, ctx] = makeCanvas();
        ctx.fillStyle = '#191b1e';
        ctx.fillRect(0, 0, S, S);
        // Upper 62%: sparse glossy tonal dark-charcoal scattered leaves/buds (wraps X only)
        const upperLeaves = [
          [90, 95, 0.3], [275, 160, -0.5], [470, 80, 0.7], [680, 145, -0.2], [890, 105, 0.4],
          [170, 290, -0.6], [385, 255, 0.25], [595, 315, -0.45], [785, 270, 0.6], [960, 320, -0.3],
          [120, 470, 0.4], [320, 430, -0.35], [520, 495, 0.55], [740, 445, -0.5], [910, 480, 0.2],
        ];
        for (const [x, y, rot] of upperLeaves) {
          drawWrapped(ctx, x, y, g => {
            g.rotate(rot);
            drawLeaf(g, 24, 11, 'rgba(54,58,66,0.72)', 'rgba(72,76,86,0.45)');
          }, true, false);
        }
        // Lower 38% (y=630..1024, where bottom=hem v=0): continuous horizontal jacquard floral border band!
        // Scalloped top filigree arch + ornate tonal rosettes & scrolling tendrils
        const cols = 4;
        const unitW = S / cols;
        for (let k = -1; k <= cols; k++) {
          const cx = k * unitW + unitW * 0.5;
          // Scalloped hem trim at very bottom (y=965..1024)
          ctx.save();
          ctx.translate(cx, 976);
          drawPeony(ctx, 36, 'rgba(48,52,58,0.85)', 'rgba(68,72,80,0.88)', 'rgba(20,22,26,0.9)');
          ctx.restore();
          ctx.save();
          ctx.translate(cx - unitW * 0.5, 992);
          drawBlossom(ctx, 6, 10, 24, 'rgba(58,62,70,0.78)', 'rgba(24,26,30,0.7)', 'rgba(76,80,90,0.8)');
          ctx.restore();
          // Mid border medallions & arched tendrils (y=720..920)
          ctx.save();
          ctx.translate(cx, 835);
          drawPeony(ctx, 56, 'rgba(46,50,56,0.88)', 'rgba(66,70,78,0.90)', 'rgba(18,20,24,0.92)');
          ctx.restore();
          // Rising scroll leaves flanking the medallion
          for (const side of [-1, 1]) {
            ctx.save();
            ctx.translate(cx + side * 66, 770);
            ctx.rotate(side * 0.55);
            drawLeaf(g = ctx, 48, 17, 'rgba(56,60,68,0.80)', 'rgba(78,82,92,0.5)');
            ctx.restore();
            ctx.save();
            ctx.translate(cx + side * 42, 700);
            ctx.rotate(side * 0.30);
            drawBlossom(ctx, 5, 11, 24, 'rgba(54,58,66,0.78)', null, 'rgba(78,82,90,0.65)');
            ctx.restore();
          }
          // Upper vine wave crest at y≈645
          ctx.strokeStyle = 'rgba(58,62,70,0.75)';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(cx - unitW * 0.5, 678);
          ctx.quadraticCurveTo(cx, 622, cx + unitW * 0.5, 678);
          ctx.stroke();
        }
        addWeaveGrain(ctx, { seed: 606, amp: 5.5, ribY: 3.5, ribX: 3.5, diagonal: true, slub: 0.08 });
        results['aoqun-skirt-black-jacquard'] = finalize(c);
      }

      // 7. aoqun-skirt-silver-stripe.webp: Soft silver-celadon satin (#bec7c3) with luminous vertical weave stripes + floral jacquard
      {
        const [c, ctx] = makeCanvas();
        ctx.fillStyle = '#bcc6c1';
        ctx.fillRect(0, 0, S, S);
        // Alternating wide and narrow vertical jacquard stripes
        const stripeW = S / 8;
        for (let i = 0; i < 8; i++) {
          const x = i * stripeW;
          ctx.fillStyle = 'rgba(232,239,235,0.48)';
          ctx.fillRect(x + 12, 0, stripeW * 0.42, S);
          ctx.fillStyle = 'rgba(154,166,160,0.34)';
          ctx.fillRect(x + stripeW * 0.68, 0, stripeW * 0.14, S);
          // Delicate repeating tonal leaf/blossom squares inside stripe bands
          for (let y = 32; y < S; y += 64) {
            drawWrapped(ctx, x + stripeW * 0.33, y, g => {
              drawBlossom(g, 4, 6.5, 15, 'rgba(246,250,248,0.52)', null, 'rgba(170,180,175,0.4)');
            });
            drawWrapped(ctx, x + stripeW * 0.78, y + 32, g => {
              drawLeaf(g, 20, 7, 'rgba(236,242,238,0.45)', null);
            });
          }
        }
        addWeaveGrain(ctx, { seed: 707, amp: 6, ribY: 3.5, ribX: 3.5, slub: 0.09 });
        results['aoqun-skirt-silver-stripe'] = finalize(c);
      }

      return results;
    });

    for (const [name, b64] of Object.entries(swatches)) {
      const dest = path.join(OUT_DIR, `${name}.webp`);
      fs.writeFileSync(dest, Buffer.from(b64, 'base64'));
      console.log('Generated swatch:', dest);
    }
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});

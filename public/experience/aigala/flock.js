import * as T from '../../vendor/three/build/three.module.js';
import { noiseSource } from './wool.js';

let grain;
function pileGrain() {
  if (grain) return grain;
  const random = noiseSource(51);
  const data = new Uint8Array(768 * 384 * 4);
  for (let i = 0; i < data.length; i += 4) {
    const value = 255 * random() ** 1.65;
    data.fill(value, i, i + 3);
    data[i + 3] = 255;
  }
  grain = new T.DataTexture(data, 768, 384);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.generateMipmaps = grain.needsUpdate = true;
  return grain;
}

// A continuous dyed surface carries the body colour. Progressively lighter
// shells share one grain pattern so the pile stays attached during rotation.
export function flock(group, radius, hex, fluff, seed, { density = .78, pileLength = .85, mottling = .35 }, style) {
  const classic = style === 'velvet';
  const length = Math.min(radius * .29, pileLength * .001);
  const segments = classic ? 32 : 32 + Math.round(40 * density);
  const core = new T.SphereGeometry(1, segments, Math.round(segments * .72));
  const pos = core.attributes.position, uv = core.attributes.uv;
  const values = new Float32Array(pos.count * 3);
  const v = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const { x, y, z } = v;
    const wave = Math.sin(5*x + seed) * Math.cos(7*y - seed) + Math.sin(6*z + seed);
    const speckle = Math.sin(97*x + 137*y + 31*z + seed) * Math.cos(119*z - 61*x);
    const relief = wave * fluff * .12 + speckle * (classic ? .02 : .18);
    v.multiplyScalar(radius + length * (relief - (classic ? 0 : .35)));
    pos.setXYZ(i, v.x, v.y, v.z);
    uv.setX(i, uv.getX(i) + seed * .137);
    const tone = classic ? .95 + .035 * wave : .77 + mottling * (.45 * speckle + .065 * wave);
    values.fill(T.MathUtils.clamp(tone, .26, 1), i*3, i*3+3);
  }
  core.setAttribute('color', new T.BufferAttribute(values, 3));
  const material = new T.MeshPhysicalMaterial({
    color: hex, vertexColors: true, roughness: .99, metalness: 0,
    toneMapped: classic, specularIntensity: .03, sheen: classic ? .95 : .46,
    sheenRoughness: .9, sheenColor: new T.Color(hex).lerp(new T.Color('#ffffff'), classic ? .48 : .05),
    ...(classic ? {} : { bumpMap: pileGrain(), bumpScale: .00017 * density }),
  });
  if (!classic) {
    // Preserve fine light/dark flecks even when the diffuse lighting is flat.
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',
        `#include <color_fragment>
         diffuseColor.rgb *= 0.72 + 0.72 * texture2D(bumpMap, vBumpMapUv).r;`);
    };
  }
  const ball = new T.Mesh(core, material);
  ball.name = group.name + 'Velvet';
  group.add(ball);
  const layers = classic ? 1 : 3 + Math.round(density * 3);
  for (let i = 1; i <= layers; i++) {
    const t = i / layers;
    const shell = classic
      ? new T.MeshBasicMaterial({ color: hex, opacity: .22, side: T.BackSide })
      : new T.MeshLambertMaterial({ color: hex, alphaMap: pileGrain(), vertexColors: true,
        opacity: (.32 + density * .65) * (1 - .81*t), toneMapped: false });
    if (!classic) {
      // Fade the silhouette of each shell so it never draws a hard ring.
      shell.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
           diffuseColor.a *= smoothstep(0.0, 0.26, dot(normal, normalize(vViewPosition)));`);
      };
    }
    shell.transparent = true;
    shell.depthWrite = false;
    const pile = new T.Mesh(core, shell);
    pile.scale.setScalar(classic ? 1 + .045 * fluff : 1 + length / radius * t * (.78 + fluff * .77));
    pile.name = group.name + (classic ? 'Halo' : i === 1 ? 'Pile' : 'Pile' + i);
    pile.userData.skipGlbExport = true;
    pile.renderOrder = i;
    group.add(pile);
  }
}

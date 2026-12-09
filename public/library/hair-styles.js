// Node-style hair cards backed by the in-game parametric hairstyles.
// Each style is a GLB exported from weave-and-wander (tools/export_wiki_hair.gd) in HeadRig
// local space, so it is parented straight to the Wiki avatar's HeadRig.

export const hairStyles = [
  {
    id: 'hair-01-bob',
    model: '/assets/node-styles/hair/hair_01_bob.glb',
    title: '齐刘海内扣波波头',
    note: '游戏内参数化发型 #01。颅顶椭球罩 + 内扣发尾，鬓角遮耳。',
    braid: false,
  },
  {
    id: 'hair-02-high-ponytail',
    model: '/assets/node-styles/hair/hair_02_high_ponytail.glb',
    title: '挑染高马尾',
    note: '游戏内参数化发型 #02。高束马尾配发圈，不含编发结构。',
    braid: false,
  },
  {
    id: 'hair-03-half-up-long',
    model: '/assets/node-styles/hair/hair_03_half_up_long.glb',
    title: '温柔半扎长发',
    note: '游戏内参数化发型 #03。半扎长发，垂落发束为散发。',
    braid: false,
  },
  {
    id: 'hair-04-topknot-bun',
    model: '/assets/node-styles/hair/hair_04_topknot_bun.glb',
    title: '芭蕾高丸子头',
    note: '游戏内参数化发型 #04。高位发髻配发圈。',
    braid: false,
  },
  {
    id: 'hair-05-wavy-lob',
    model: '/assets/node-styles/hair/hair_05_wavy_lob.glb',
    title: '偏分大波浪锁骨发',
    note: '游戏内参数化发型 #05。偏分波浪，锁骨长度。',
    braid: false,
  },
  {
    id: 'hair-06-twin-pigtails',
    model: '/assets/node-styles/hair/hair_06_twin_pigtails.glb',
    title: '活力双马尾',
    note: '游戏内参数化发型 #06。两侧束发配发圈，无编发结构。',
    braid: false,
  },
  {
    id: 'hair-23-side-ponytail',
    model: '/assets/node-styles/hair/hair_23_granddaughter_side_ponytail.glb',
    title: '孙女深棕侧马尾与发夹',
    note: '游戏内双主角发型 #23。侧马尾配发夹。',
    braid: false,
  },
  // NPC paper-doll hairstyles (PaperDoll.hair_style 0-3), exported by tools/export_wiki_hair_legacy.gd.
  {
    id: 'legacy-00-low-buns',
    model: '/assets/node-styles/hair/legacy_00_low_buns.glb',
    title: '双低髻',
    note: '游戏内员工纸偶发型 0。两侧低位发髻，颅顶发罩带中分线。',
    braid: false,
  },
  {
    id: 'legacy-01-bob',
    model: '/assets/node-styles/hair/legacy_01_bob.glb',
    title: '斜刘海齐耳短发',
    note: '游戏内员工纸偶发型 1。整颗发罩收成齐耳短发，斜分刘海，无中分线。',
    braid: false,
  },
  {
    id: 'legacy-02-twin-braids',
    model: '/assets/node-styles/hair/legacy_02_twin_braids.glb',
    title: '双侧麻花辫',
    note: '游戏内员工纸偶发型 2。两侧各五节辫身，收尾系发圈。',
    braid: true,
  },
  {
    id: 'legacy-03-ukrainian-bob',
    model: '/assets/node-styles/hair/legacy_03_ukrainian_bob.glb',
    title: '乌克兰波浪短发',
    note: '游戏内员工纸偶发型 3。Blender 建模的参考发型，发丝带顶点色明暗。',
    braid: false,
  },
];

// Styles whose structure is a braid (麻花 / 辫 / 贴头编发) belong under 「发辫」.
export const braidHairStyles = hairStyles.filter(style => style.braid);
export const looseHairStyles = hairStyles.filter(style => !style.braid);

export const hairStyleById = id => hairStyles.find(style => style.id === id) || null;

// Built-in avatar hair that must be hidden so the exported hairstyle reads cleanly.
const BUILTIN_HAIR = /^(HairCap|HairPart|LowBun\d*|_MeshInstance3D_8)$/;

export function hideBuiltinHair(model) {
  model.traverse(node => {
    if (BUILTIN_HAIR.test(node.name)) node.visible = false;
  });
}

// Load one hairstyle GLB and parent it to the avatar's HeadRig.
export async function attachHairStyle(model, style, loader) {
  const headRig = model.getObjectByName('HeadRig');
  if (!headRig) throw Error('底模缺少 HeadRig 节点');
  const previous = headRig.getObjectByName('NodeStyleHair');
  if (previous) previous.removeFromParent();
  const gltf = await loader.loadAsync(style.model);
  const node = gltf.scene;
  node.name = 'NodeStyleHair';
  node.traverse(part => {
    if (!part.isMesh) return;
    for (const mat of [].concat(part.material)) {
      if (!mat) continue;
      // Exported unlit vertex-colour materials; keep them flat like the rest of the avatar.
      mat.vertexColors = true;
      mat.color.set('#ffffff');
      mat.side = 2;
      mat.needsUpdate = true;
    }
  });
  headRig.add(node);
  return node;
}

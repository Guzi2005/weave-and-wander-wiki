# 工坊应用图标

使用内置 ImageGen 生图；以网站游戏指南当前使用的插画作为风格参考。图标采用圆润色块、柔和配色和简化阴影，透明背景，无文字。

## 风格参考

- `public/assets/guide/workshop-design-game-blocks.png`
- `public/assets/guide/read-game-blocks.png`
- `public/assets/guide/supply-game-blocks.png`

## 交付文件

四个图标名：`cut-guide`、`skirt-guide`、`palette-guide`、`shelf-guide`。

- 原始透明 PNG：`public/experience/icons/*-guide.png`
- 页面使用的 512 × 512 WebP：`public/experience/icons/*-guide.webp`
- WebP 由原图等比缩小并编码，画面未重绘。

## 生成提示词

### cut

```text
Use case: stylized-concept. Create ONE app launcher icon for the same game as the three provided reference illustrations. All three input images are STYLE REFERENCES from the actual existing game guide, not edit targets to reproduce as whole scenes. Match their drawing language very closely: generous simple rounded shapes, broad clean pastel color blocks, soft tiny tonal shifts for depth, mostly flat layered paper-like illustration, no dark contour outlines, friendly slightly wonky geometry. Match the references' warm cream, muted jade/mint green, deep teal, dusty lavender, coral pink, and mustard yellow palette. Minimal surface detail exactly as in the guides; do not introduce realistic material textures, visible fabric fibers, wood grain, ornate metal, aged patina, glossy 3D product rendering or engraved decoration. Use a compact simple object group, clear at 120px, with the same gentle elevated viewpoint as the reference supply box. Square canvas; object centered and occupies 80-85% with safe margins. Actual transparent alpha background around the object, no enclosing tile or badge, no opaque scene background, no people, no words, letters, numbers, logos, watermark or slogan. Draw an illustrated game object, matching the references rather than a generic realistic inventory item.
Subject: craft scissors with two large rounded mustard-yellow handles and simple cream blades, laid diagonally over a mint-green paper square and a slightly offset cream sheet. The mint paper has one simple cream four-petal flower-shaped papercut opening. Just these main objects; very few broad shapes, cheerful and simplified exactly like the reference workshop tools.
```

### skirt

```text
Use case: stylized-concept. Create ONE app launcher icon for the same game as the three provided reference illustrations. All three input images are STYLE REFERENCES from the actual existing game guide, not edit targets to reproduce as whole scenes. Match their drawing language very closely: generous simple rounded shapes, broad clean pastel color blocks, soft tiny tonal shifts for depth, mostly flat layered paper-like illustration, no dark contour outlines, friendly slightly wonky geometry. Match the references' warm cream, muted jade/mint green, deep teal, dusty lavender, coral pink, and mustard yellow palette. Minimal surface detail exactly as in the guides; do not introduce realistic material textures, visible fabric fibers, wood grain, ornate metal, aged patina, glossy 3D product rendering or engraved decoration. Use a compact simple object group, clear at 120px, with the same gentle elevated viewpoint as the reference supply box. Square canvas; object centered and occupies 80-85% with safe margins. Actual transparent alpha background around the object, no enclosing tile or badge, no opaque scene background, no people, no words, letters, numbers, logos, watermark or slogan. Draw an illustrated game object, matching the references rather than a generic realistic inventory item.
Subject: one complete miniature pleated skirt, without a person, hanger or mannequin. Neat deep-teal waistband and upper skirt, wide gently flared lower skirt in soft blue-green/mint with a broad muted-lavender horizontal band and two slim warm-cream trim stripes near the hem. Show only 7 to 9 broad simplified pleat panels using adjacent flat light/darker color blocks, not dozens of realistic folds. Make it look like the flat illustrated clothes on the open book in style reference 2, with a slightly curved hem and clear full skirt silhouette.
```

### palette

```text
Use case: stylized-concept. Create ONE app launcher icon for the same game as the three provided reference illustrations. All three input images are STYLE REFERENCES from the actual existing game guide, not edit targets to reproduce as whole scenes. Match their drawing language very closely: generous simple rounded shapes, broad clean pastel color blocks, soft tiny tonal shifts for depth, mostly flat layered paper-like illustration, no dark contour outlines, friendly slightly wonky geometry. Match the references' warm cream, muted jade/mint green, deep teal, dusty lavender, coral pink, and mustard yellow palette. Minimal surface detail exactly as in the guides; do not introduce realistic material textures, visible fabric fibers, wood grain, ornate metal, aged patina, glossy 3D product rendering or engraved decoration. Use a compact simple object group, clear at 120px, with the same gentle elevated viewpoint as the reference supply box. Square canvas; object centered and occupies 80-85% with safe margins. Actual transparent alpha background around the object, no enclosing tile or badge, no opaque scene background, no people, no words, letters, numbers, logos, watermark or slogan. Draw an illustrated game object, matching the references rather than a generic realistic inventory item.
Subject: three rounded cream swatch cards fanned slightly apart, joined at one corner by a simple mustard-yellow ring. The foremost card has five broad parallel strip colors: deep teal, mint, warm cream, coral and lavender, with visibly different widths; the second shows three horizontal bands. All swatches are plain flat color blocks, not woven textures. Make the cards look like they belong beside the cloth color patches in reference 2.
```

### shelf

```text
Use case: stylized-concept. Create ONE app launcher icon for the same game as the three provided reference illustrations. All three input images are STYLE REFERENCES from the actual existing game guide, not edit targets to reproduce as whole scenes. Match their drawing language very closely: generous simple rounded shapes, broad clean pastel color blocks, soft tiny tonal shifts for depth, mostly flat layered paper-like illustration, no dark contour outlines, friendly slightly wonky geometry. Match the references' warm cream, muted jade/mint green, deep teal, dusty lavender, coral pink, and mustard yellow palette. Minimal surface detail exactly as in the guides; do not introduce realistic material textures, visible fabric fibers, wood grain, ornate metal, aged patina, glossy 3D product rendering or engraved decoration. Use a compact simple object group, clear at 120px, with the same gentle elevated viewpoint as the reference supply box. Square canvas; object centered and occupies 80-85% with safe margins. Actual transparent alpha background around the object, no enclosing tile or badge, no opaque scene background, no people, no words, letters, numbers, logos, watermark or slogan. Draw an illustrated game object, matching the references rather than a generic realistic inventory item.
Subject: one small open mustard-and-cream craft storage box, drawn in the same rounded simplified way as the supply box in style reference 3. Mint interior, two rolled cream drawing sheets on one side and three softly rounded folded swatches in coral, lavender and mint on the other. A simple cream latch, minimal compartments. No wooden grain, carvings, floral decoration or antique chest details. Large clean shapes with the reference's gentle shadows.
```

## 裙子透明边缘修订

以首次生成的裙子图为编辑对象，使用内置 ImageGen 清理背景。页面使用修订后的结果。

```text
Use case: background-extraction. The supplied image is the edit target: a flat pastel game-guide-style pleated skirt icon. Preserve the skirt's exact drawing style, simplified wide pleat color blocks, deep teal waistband, mint body, lavender band and cream trim. Remove ALL of the cloudy white/grey glow and ALL background pixels outside the skirt silhouette, including the faint haze at the four corners. Output real transparent alpha (alpha exactly zero away from the edge), with clean softly antialiased edges, no halo, no cast shadow, no white mat, no checkerboard. Center the complete skirt with at least 8 percent transparent margin on all four sides; uniformly scale the same skirt down slightly if necessary to achieve that padding. Do not add any new objects, detail, texture, text or background. Only clean the cutout and its framing.
```


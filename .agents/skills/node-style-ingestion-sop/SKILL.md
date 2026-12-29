---
name: node-style-ingestion-sop
description: >-
  Standard Operating Procedure (SOP) for ingesting a cultural object/wearable reference URL or image
  into W&W Wiki as a parametric Node Style, Research Website & Institution (with logo, realistic skyline
  cutout, and inline map), linked Library Image record, and Profile Avatar Wardrobe wearable.
  Triggers when the user provides a museum/object URL or reference photo and asks to add it as a node style.
---

# 节点样式与来源全链路收录 SOP（Node Style & Provenance Ingestion SOP）

涉及资料、图片和机构的部分先执行[资料入库通用 SOP](../wiki-ingestion-sop/SKILL.md)，包括原文逐段脚注、语言旗标、馆舍实景和可追溯的双向引用。仅有资料入库请求时，执行通用 SOP 即可。

当用户提供博物馆藏品页、参考图或文物链接（例如在括号中附上链接），并简要表达「我想要这个 XX 节点样式」时，按照本 SOP **先自主梳理完整方案并向用户征求意见**，获确认后再落地实施。

---

## 第一阶段：检索分析并向用户征求意见（决策门禁）

收到参考链接或图片后，先读取原页与站内 `public/assets/node-styles/manifest.json`、`public/library/research-presets.js`、`public/library/profile-wardrobe.js`，随后向用户呈现一份**精炼的确认清单（不超过 6 条）**：

1. **节点样式结构与参数方案**
   - 依据馆藏实测件数、尺寸、材质（贝壳/丝线/羊毛/金属/玻璃珠等）、色彩与佩戴方位，提出核心几何参数、默认参数（严格还原实物规格）及物理响应（如垂摆、离心张开、布料滞后）。
2. **节点样式分组归属决策**
   - **优先复用并入既有大组**（如 `headbands` 头带与发带、`hats` 帽子、`ethnic-pendants` 民族挂件、`ethnic-accessories` 民族配饰、`garment-patterns` 近现代旗袍等），仅在确无相近形制时建议新建分组；
   - 明确说明并入后将同步渲染单卡透明封面，并重绘对应的 `1420×352`（4:1）全排家族横幅图。
3. **来源「站点」（`websites`）提取方案**
   - 从目标官网抓取并提取：**页眉/底栏官方 Logo**（如 `footer` 矢量/PNG 徽标）、**馆方自我介绍**（官网 About / Mission 原文译写）、**地理位置与馆址**（国家 M49 编码 + 经纬度 `{ lat, lng }`，以启用条目内地图）。
   - 若站内已有同一官网预设，则汇报拟补充的字段（如补充 `coordinates` / 简介），避免重复建站。
4. **来源「机构」（`institutions`）提取与建筑视觉方案**
   - 录入对应博物馆/研究机构词条，从官方来源获取**官方 Logo**，依据实景制作并标明**代表建筑馆舍地平线版**（`buildingSticker: true`：纯平净天蓝底写实正立面 + 泛洪去背与边界去蓝边处理），设置 `relatedResources` 与「站点」双向关联，并配置经纬度以渲染条目内地图。
5. **馆藏图像条目与全链路关联**
   - 在许可允许时下载高清文物原图至 `public/assets/research/<site-slug>/`，创建或追加 `lib/<site-slug>.mjs`（`category: '图像'`、`record_type: 'object'`、完整引文与博物馆原页链接），实现：
     `图像词条 ↔ 节点样式（record_id）↔ 站点 & 机构（site_id / website_id）↔ 国家/地区地图（regionHref）` 全链路动态互通。
6. **个人主页形象换装接入方案**
   - 明确该节点样式挂载在 `profile-granddaughter.glb` 的目标骨骼（`Head` / `Spine` / `ForearmR` / `wardrobeGroup` 等）、默认贴合偏移与避让规则（如隐藏原生低发髻或替换原生上下装），以及写入 `cloud/accounts.mjs` `wardrobeKeys` 的字段名。

> 若用户在提问中已明确做出全部上述选择（例如明确指定分组、站点、机构与换装要求），可直接按其指示执行；否则先以简明清单征求确认，再一次性落地。

---

## 第二阶段：标准实施清单

### 1. 资源采集与建筑地平线贴纸
- 静态资源目录：`public/assets/research/<site-slug>/`（官方底栏 Logo PNG/SVG、藏品原图 JPG/WebP、建筑实景原图与透明底地平线贴纸 `*-skyline.webp`）。
- 建筑地平线贴纸制作规范（参考 `tools/build-brooklyn-museum-assets.py`）：
  1. 以日景正立面实景参考图为基础，调用 `image-generator` 去除树木、路灯、车辆、行人及标牌遮挡，补齐水平地面线与完整屋顶轮廓，背景设为纯匀浅蓝天空；
  2. 通过外缘泛洪连通域分割 + 2px 边界色彩解混与去蓝边导出 `2000px` 宽透明底 `.webp`；
  3. 计算 `facadeWidth = Math.round(1021 * width / height)` 填入 `research-presets.js` 使标志与建筑底线精确对齐。

### 2. 「站点」与「机构」及条目内地图
- 在 `public/library/research-presets.js` 注册站点（`kind: 'websites'`, `brandHeading: true`）与机构（`kind: 'institutions'`, `buildingSticker: true`）。
- 两类条目均配置 `regionId`（如 `world-036`）、`country`、`place`、`address` 与 `coordinates: { lat, lng, label }`，由 `public/library/entry-location-map.js` 在词条内自动渲染可点击的所属国定位地图（点击可跳转对应 `#/region/world-xxx`）。
- 在 `public/research.js` 中将新预设 ID 纳入 `curated`，确保所有由 AI 编写的小节均带稳定且全站唯一的 `data-ai-section="<id>:<section>"`。

### 3. 馆藏「图像」建库与双向关联
- 在 `lib/<site-slug>.mjs` 导出幂等注入函数（如 `add<Name>Records(db)`），记录精确像素 `width` / `height`、`source.site_id`、`source.website_id`、`source.regionHref`、`source.coordinates`、`citations`；
- 在 `server.mjs` 与 `build-public.mjs` 注册调用，并在 `public/library/asset-preview.js` 将 `source.site_id === '<slug>'` 纳入 `curated`（输出 `data-ai-section="<record-id>:description"`）及挂载 `mountEntryLocationMaps(root)`。

### 4. 参数化节点样式与家族封面重绘
- 新建模型构造器 `public/library/<node-slug>-model.js`（导出默认参数、`build*`、`*GLB`）与节点详情页 `public/library/<node-slug>.js`（严格零内联 `style=` 属性，含 `.glb` / `.json` 下载、`referenceObject` 关联卡片、`data-ai-section="node-<node-slug>:notes"`）；
- 注册至 `public/assets/node-styles/manifest.json`（设定 `group` 与 `record_id`）及 `public/library/asset-preview.js`；
- 在 `tools/` 下更新对应家族封面渲染脚本（如 `render-headband-and-pendant-family-covers.cjs`），使用 Playwright + WebGL 重绘单卡 `.webp` 与 `1420×352` 家族横幅。

### 5. 接入个人主页形象换装（全节点必通）
- 任何新增或既有节点样式都必须在 `public/library/profile-wardrobe-nodes.js` 中注册可穿戴构造器，挂载到 `profile-granddaughter.glb` 对应骨骼并处理好物理阻尼、遮挡避让与资源释放；
- 在 `public/library/profile-wardrobe.js` 暴露穿戴选择与配色/预设控件；
- 在 `cloud/accounts.mjs` 的 `wardrobeKeys` 登记所有新增换装字段，确保前后端保存与静态/云端同步一致。

### 6. 回归测试与收尾
- 在 `tests/` 新增或扩充单元测试，覆盖：预设完整性、经纬度条目内地图、馆藏记录注入与图库/详情关联、节点 GLB 几何校验、个人主页换装字段与 `manifest.json` 覆盖率。
- 运行 `npm run check`、`npm test`、`npm run build:public`，并启动本地服务用浏览器实机截图核验所有新页面与个人主页换装 0 报错、0 断图。
- 按日期更新根目录 `DEVLOG.md`。

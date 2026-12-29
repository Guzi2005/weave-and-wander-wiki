# 工坊体验

入口为 `#/experience`。默认打开「配方制作」，依次列出色彩分析、IrisLoom 条带纹样、织带生成器、色织编辑器、纹样编辑器、三生万物和材质实验室。点击页签或横向滑动可切换到「作品创作」。

抽屉沿用本机 `ww.workshop.shelf.v1`。在“配方”中选中作品，点击“打包为节点”下载 `.node.json`，可以在另一台设备的抽屉导入并继续编辑。文件采用 `ww-node-recipe-v1`，模型为 `workshop`，参数为经过对应编辑器校验的快照。保留现有色卡和条带格式，另有 `ww-plaid` 和 `ww-bead-material`。本机材质可在串珠个人预设使用，和登录珠库分开存储。

工坊配方包不自动加入服饰图鉴。“织锦与邦典”按图样资料分别复原《壮锦纹饰研究》封面边饰和 [Warp & Weft 五幅邦典](https://warpandweft.club/portfolio-item/other-tibetan-item-27/)，参数是根据图像估算的可编辑示意。可以从抽屉套用色卡或条带配色，邦典还可选幅拼入格纹或至多 32 条的条带，条宽按比例换算成纱数。图样页下载的 JSON 可在同一图样的“载入配方”中重开。

打开应用后占满浏览器视口，收起站点导航。百褶裙以三维场景为主，右侧面板编辑选中裙片，手机使用底部工具抽屉。支持立体/展开切换、自动环视、视角复位和手动进入浏览器全屏；返回工坊桌面会恢复网站导航与滚动。界面仅保留功能名称及操作提示。

## 文件与缓存

- `public/experience/desktop.js`：工坊入口、各工具界面及文件导入导出。
- `skirt-model.js`：分层裙参数、网格、条带绘制和可编辑 SVG 展开图；`skirt-preview.js`：三维旋转和缩放。
- `shelf-store.js`：版本化本地存储接口，最多 40 件、4 MiB。写入失败及损坏数据不会被静默覆盖；备份恢复先完整校验，再一次性合并写入。
- 缓存键为 `ww.workshop.shelf.v1`。缓存只保存在当前浏览器和站点域名下，没有上传、账号同步或服务器档案写入。重要作品可导出单件或整柜 JSON 备份。
- 色卡格式为 `ww-stripe-palette` v1，按顺序保存 `{color,weight}`。兼容 Irisloom 的 `stripes_data` / RGB / `ratio`。每层嵌入配色快照，修改抽屉中的色卡不会意外改变已有图纸。
- 分层裙格式仍为 `ww-layered-skirt` v1，已有图纸可以直接打开；支持 1–8 层，各层独立褶数、褶深、层高、重复次数和横/竖方向。褶数为 0 时是平顺裙片，密褶支持 8–160。黑蓝、绛紫、青绿预设依据用户本次提供的参考照片整理，不会覆盖已保存图纸。
- 所有裙片使用相同的环向网格采样，接缝位置与法线一致。同褶数直接延续，不同褶数在接缝邻域从共同轮廓分叉或汇合；仅真正的腰口收束为平顺边缘。整体垂坠轮廓和轻微大褶横跨各色带，不再将每层两端收束成光滑圆环。
- 三维为参数化结构预览；配色展开图未包含褶内布量和缝份，不是裁剪纸样或布料动力学模拟。参考照片仅在本地用于观察，未复制到公开站点。

## IrisLoom 条带纹样

在工坊打开 IrisLoom，可用邦典示例练习。点击「上传图片」选择抽屉里的图片或本地文件，也可以直接拖入或粘贴。先按条带走向选择横纹或竖纹，在参考图里框出一幅，拖动四角沿拼缝校正。角点获得焦点后用方向键逐像素移动。点击「提取条带」，横纹从上到下读取，竖纹从左到右读取。调低「颜色归并」可区分相近的颜色。自动提取最多保留 64 条，超过时合并相邻段，细节密集时建议按局部分次取样。

从色序列表选一条，在参考图或放大局部点取颜色，也可以填写 HEX 色值。拖动条带分界只改变相邻两条，直接输入百分比时其余条带按原比例分配。列表可拖动排序，也可用前移、后移和倒序。插入条带会平分选中条带。

抽屉和 JSON 保留色序、占比与方向。站内参考图保留来源路径和取样四角，本地图片只在当前页面使用。邦典节点每幅可拼入至多 32 条，需按幅分别保存。色彩分析的「编辑颜色」在原视图上校色，关闭后可继续分析原图。

## 剪贴编辑器

`public/experience/papercut/` 是既有剪贴编辑器的独立静态构建。来源提交记在该目录的 `UPSTREAM.json`；源工程默认位于 `D:/CodexWorkspace/papercut-editor`，也可传入其他绝对路径：

```powershell
node tools/package-workshop-editor.mjs D:/CodexWorkspace/papercut-editor
```

源工程须已安装其 Vite、React 和 Tailwind 构建依赖。脚本不修改源工程，通过 `tools/workshop-papercut-bridge.jsx` 在构建时替换旧本地项目连接栏，提供共享抽屉的保存和打开功能。剪贴文档仍采用原生 `weave-papercut` 文件格式。原编辑器的其他工作区保留，新分层裙不依赖这些工作区。

公开构建包含整个工坊。编辑器 iframe 的 CSP 单独允许 React 内联样式，脚本仍限同源；大型旧版动作资源与模型按 20 MiB 分块，由 Pages Worker 按固定数量重组，避免超过单文件上传限制。

## 验证

`npm run check`、`npm test` 和 `npm run build:public`。浏览器验收需要安装 `@playwright/test` 并有 Edge；若依赖位于其他工程，可用 `PLAYWRIGHT_PACKAGE` 指向该工程的绝对 `package.json` 路径。

- `node tools/verify-workshop.mjs`：默认验证 `http://127.0.0.1:4318/`，可用 `WORKSHOP_URL` 覆盖。使用全新浏览器上下文，检查色卡复用、独立褶数、缓存重载、剪贴图纸保存和打开、备份恢复、款式切换、全屏退出、手机工具抽屉以及返回桌面后的导航恢复。
- `node tools/verify-public-workshop.mjs`：验证刚生成的 Pages Worker、资源分块、CSP 和同一套浏览器流程。只读取构建目录，临时服务验证结束即关闭。

截图默认写到 `.local-development/workshop-checks/`，可用 `WORKSHOP_SCREENSHOTS` 指定输出目录。

## 三生万物

在 `#/experience/sansheng` 的「图谱」选一份馆藏复刻。点画布下方的纹样名可对照原图，按 Esc 返回。名称按取样局部描述，重复单元、比例和配色由照片目测复原。断损、织物变形和褪色未逐一模拟。图像来自大都会艺术博物馆 Open Access（CC0），仅用于对照。预览、导出和工坊填充共用矢量配方。

| 馆藏 | 取样纹样 |
| --- | --- |
| 印度古吉拉特印花棉布 [30.112.41](https://www.metmuseum.org/art/collection/search/448535) | 联珠菱格卷草 |
| 印度古吉拉特印花棉布 [30.112.40](https://www.metmuseum.org/art/collection/search/448534) | 对向枝叶 |
| 印度古吉拉特印花棉布 [30.112.39](https://www.metmuseum.org/art/collection/search/448533) | 方点八瓣花 |
| 印度古吉拉特印花棉布 [30.112.27](https://www.metmuseum.org/art/collection/search/448521) | 四叶眼纹带 |
| 西班牙丝织残片 [2002.494.742](https://www.metmuseum.org/art/collection/search/454520) | 八芒星团花、八角格花边 |
| 印加菱纹束腰衣 [1982.365](https://www.metmuseum.org/art/collection/search/314528) | 阶梯菱纹带 |

## 织带生成器

从「技艺与目录 → 技艺 → 织带 → 白俄罗斯织带」点编号，或从工坊的配方制作进入 `#/experience/ribbon`。图样按所提供 Spampavać.by 图版顺序转录，01 至 06 为站内编号。可参阅[站长访谈](https://www.svaboda.org/a/autar-sajtu-spampavac-by-pra-arnamenty/27913243.html)与[沃洛任织带技艺记录](https://livingheritage-by.com/nks/2087/)。地方技艺记录未用于认定六条图样的产地。

长度以厘米输入，步长 0.1 厘米。图纸每格按 1 毫米绘制，06 号边饰保留半格。各层左端对齐并独立重复，右端按指定长度裁切。点预览或拼接列表选层，再选择替换、接在上方或接在下方，点一次带样完成操作。支持 1 至 32 层，长度 1 毫米至 1 千米。SVG 保留毫米尺寸，抽屉保存的 `ww-ribbon` 配方可重新编辑和打包。

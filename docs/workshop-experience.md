# 工坊体验

入口为 `#/experience`，导航位于“参与共创”左侧。桌面包含剪贴编辑器、分层百褶裙、条带色卡和本机素材柜；各工具独立管理文档，仅通过图纸或色卡快照交换内容。

打开应用后占满浏览器视口，收起站点导航。百褶裙以三维场景为主，右侧面板编辑选中裙片，手机使用底部工具抽屉。支持立体/展开切换、自动环视、视角复位和手动进入浏览器全屏；返回工坊桌面会恢复网站导航与滚动。界面仅保留功能名称及操作提示。

## 文件与缓存

- `public/experience/desktop.js`：工坊入口、各工具界面及文件导入导出。
- `skirt-model.js`：分层裙参数、网格、条带绘制和可编辑 SVG 展开图；`skirt-preview.js`：三维旋转和缩放。
- `shelf-store.js`：版本化本地存储接口，最多 40 件、4 MiB。写入失败及损坏数据不会被静默覆盖；备份恢复先完整校验，再一次性合并写入。
- 缓存键为 `ww.workshop.shelf.v1`。缓存只保存在当前浏览器和站点域名下，没有上传、账号同步或服务器档案写入。重要作品可导出单件或整柜 JSON 备份。
- 色卡格式为 `ww-stripe-palette` v1，按顺序保存 `{color,weight}`。兼容 Irisloom 的 `stripes_data` / RGB / `ratio`。每层嵌入配色快照，修改素材柜中的色卡不会意外改变已有图纸。
- 分层裙格式仍为 `ww-layered-skirt` v1，已有图纸可以直接打开；支持 1–8 层，各层独立褶数、褶深、层高、重复次数和横/竖方向。褶数为 0 时是平顺裙片，密褶支持 8–160。黑蓝、绛紫、青绿预设依据用户本次提供的参考照片整理，不会覆盖已保存图纸。
- 所有裙片使用相同的环向网格采样，接缝位置与法线一致。同褶数直接延续，不同褶数在接缝邻域从共同轮廓分叉或汇合；仅真正的腰口收束为平顺边缘。整体垂坠轮廓和轻微大褶横跨各色带，不再将每层两端收束成光滑圆环。
- 三维为参数化结构预览；配色展开图未包含褶内布量和缝份，不是裁剪纸样或布料动力学模拟。参考照片仅在本地用于观察，未复制到公开站点。

## 剪贴编辑器

`public/experience/papercut/` 是既有剪贴编辑器的独立静态构建。来源提交记在该目录的 `UPSTREAM.json`；源工程默认位于 `D:/CodexWorkspace/papercut-editor`，也可传入其他绝对路径：

```powershell
node tools/package-workshop-editor.mjs D:/CodexWorkspace/papercut-editor
```

源工程须已安装其 Vite、React 和 Tailwind 构建依赖。脚本不修改源工程，通过 `tools/workshop-papercut-bridge.jsx` 在构建时替换旧本地项目连接栏，提供共享素材柜的保存和打开功能。剪贴文档仍采用原生 `weave-papercut` 文件格式。原编辑器的其他工作区保留，新分层裙不依赖这些工作区。

公开构建包含整个工坊。编辑器 iframe 的 CSP 单独允许 React 内联样式，脚本仍限同源；大型旧版动作资源与模型按 20 MiB 分块，由 Pages Worker 按固定数量重组，避免超过单文件上传限制。

## 验证

`npm run check`、`npm test` 和 `npm run build:public`。浏览器验收需要安装 `@playwright/test` 并有 Edge；若依赖位于其他工程，可用 `PLAYWRIGHT_PACKAGE` 指向该工程的绝对 `package.json` 路径。

- `node tools/verify-workshop.mjs`：默认验证 `http://127.0.0.1:4318/`，可用 `WORKSHOP_URL` 覆盖。使用全新浏览器上下文，检查色卡复用、独立褶数、缓存重载、剪贴图纸保存和打开、备份恢复、款式切换、全屏退出、手机工具抽屉以及返回桌面后的导航恢复。
- `node tools/verify-public-workshop.mjs`：验证刚生成的 Pages Worker、资源分块、CSP 和同一套浏览器流程。只读取构建目录，临时服务验证结束即关闭。

截图默认写到 `.local-development/workshop-checks/`，可用 `WORKSHOP_SCREENSHOTS` 指定输出目录。

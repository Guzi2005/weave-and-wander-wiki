# W&W Wiki

## 工作区待办

根目录的本地 `TODO.md` 供本工作区各会话共用。用户说“记一下”“加入 todo”“查看待办”或继续相关任务时，先读最新文件，按模块、子项目和可验收事项分层合并，保留其他会话的记录。新增用 `- [ ]`，验证完成后原位改为 `- [x]`，未完成保留。只记录用户交办或确认的事项。可直接在 Codex 侧栏打开此文件。个人清单不提交或发布。

This is the independent Wiki and Git root at `D:/workspace/W&W Wiki`. The Godot game is the sibling project at `D:/workspace/weave-and-wander`. Game asset export scripts use `tools/wiki_paths.gd` in the game repository to write to this Wiki's `public/assets` directory.

Preserve staged, unstaged, and untracked changes. `data/records.json` and `public/media/` are local user data excluded from Git; never replace them with seed data or delete them during tests. Run Wiki checks from this directory with `npm run check` and `npm test`.
## 顶栏样式

全站顶栏的站名、副标题、导航和操作链接在默认、已访问、悬停、聚焦与选中状态下一律不加下划线，也不用底边模拟文字下划线。保留清晰的键盘焦点提示。

## 图片查看器

灯箱、图片预览区和缩略图带不显示浏览器默认的横向或纵向滚动条。保留拖动、滚轮、触控与键盘操作，惯性动效遵循系统的减少动态效果设置。

## 参数轴

全站参数轴沿用 `public/library/node-range.css`。新增页面直接使用原生 range 输入框，沿用细轨道、窄方游标、键盘焦点和右对齐读数。独立页面也要加载这份样式。需要渐变或深色对比时改用轴的颜色变量，避免另画圆柄。需要精确输入的参数将右侧数字做成可编辑值。

## 版本管理

每次完成改动并验证通过后，默认提交、推送并同步正式站，核对远端提交号和正式域名上的实际效果，无需另等提醒。用户明确要求暂缓时按当次指示执行。

正式站统一用 `npm run deploy:public` 发布，不跳过管理员机构拼图、图书封面双向同步和发布后校验。冲突时并排展示两版，由用户选择。核验完成后清理本次临时备份，保留编辑历史及其图片。

日常开发使用本目录。提交前核对工作树、分支、暂存差异和远端状态，运行项目检查。每次功能或修复完成后，在根目录 DEVLOG.md 按日期记录改动和验证结果，随代码一起提交。Git 提交标题和说明使用中文；推送后核对远端分支上的提交号。

AI 整理的新增或改写正文必须在所属一级小节容器设置稳定且全站唯一的 `data-ai-section`（条目 ID 与小节键），一级小标题使用直接子元素 h2 或 summary。由管理员复核后通过页面按钮验收。直接引用的人工供稿保留署名与来源。

## 节点样式与来源收录 SOP

当用户给出博物馆/文物链接或参考图并索要对应节点样式时，读取并遵循项目技能 [node-style-ingestion-sop](.agents/skills/node-style-ingestion-sop/SKILL.md)：先抓取原页自主规划参数设计、分组归属（优先并入既有相近组）、来源站点（底栏/官网 Logo、自我介绍、经纬度地图）、机构（Logo 与馆舍地平线版）、馆藏图像与个人主页形象换装接入方案并向用户征求确认，再一次性落地实施。

## 资料访问与快照

调研时保留用户当前网络不能直接打开的有价值来源，同时查找可访问的替代链接。能读取原页时，按需将网页、原始 PDF 或相关页面快照留在本机 `.local-snapshots/`，记录原始链接、访问日期和页码，区分书目、全文和转引。快照仅供用户核对，核对后及时清理，不上传 Wiki，不随站点发布，不保存登录凭据。无法取得正文时明确标注，不能把书目当成原文。

档案与地图的完整日期统一显示为 YYYY-MM-DD。只有年或年月时保留原精度，直接引文保持原貌。

## 图书入库与丛书

新建前查站内题名、原题、责任者、ISBN 和封面。管理台会实时比对，脚本或批量补录用 `npm run audit:books` 复核。遇到同书不同封面、套书共用书号或不同版次，先核对版权页和册次，保留已有编号、图片及编辑历史。

遇到丛书时同步查出版社、馆藏目录或原书列出的分册，尽量一起收录与民族服饰、手工艺、纹样、颜色有关的各册。分册标明丛书名、册次和各自出处，分清合印目录与单册内容。只查到书目的不标全文，未核实的册次不补造。专讲具体民族或文化用色的图书、论文加「民族色」主题词。

图书内容简介只摘录与本版相符的原书、出版社或可核对来源的原文，标明出处和节选位置。缺少原文时留空，禁止根据封面、书名、书目字段自行撰写简介。

纸偶按历史服饰、民族服饰主题选收，纯现代时尚题材不收。Dover Paper Dolls 丛书仅收《English Country Paper Dolls》和《Glamorous Fashions of the Gilded Age Paper Dolls》。同一出版社的其他丛书和单册按题材判断。

## 地图条目

地图视图统一按「主题（来源）」命名，括号内用数据集、机构简称、文献短名或作者。条目主图置于面包屑上方，侧栏仅保留高亮本区的上一级定位图。来源、可考的更新日期及引用页码放入地图右下角的灰色信息按钮，支持悬停和点击。文献按 GREG 书目格式入库，地图与文献双向关联。不得把访问日期当作更新日期。

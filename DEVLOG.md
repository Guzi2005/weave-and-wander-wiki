## 2026-12-12 · 项链与挂件贴身垂坠

- 素材柜与个人形象按领口宽度约束项链，沿胸前衣料截面计算深度，长链不再绕向袖口。密排珠子按可用弧长等比限制预览放大倍率。
- 艾格拉挂绳与项链共用领口路径，平滑叠戴交叉处，主菱倾角按前胸曲线计算。
- 浏览器复查单戴和叠戴的正面、侧面与账户保存回读，增加宽袖长链回归测试。npm run check 通过，npm test 全部 488 项通过。

## 2026-12-12 · 素材柜沿用旧版素体与饰品试搭调整

- 素材柜使用 6c8be6ba 中的完整 VolumeDoll，保留原骨骼和手型。按模型掌宽调整手串避让，试搭珠径放大 65%，挂件放大 30%。
- 选中作品轻微上浮并显示短线，重复点选可取下佩戴或手持的作品。
- 核对素体文件哈希，浏览器验证桌面和竖屏点选、取消、拖放、翻页与账户保存回读。npm run check 通过，npm test 全部 487 项通过。

## 2026-12-11 · 素材柜贴纸与试搭比例

- 作品选中时沿透明轮廓描边，缩紧排布，名称悬停或键盘聚焦时出现。百褶裙按图纸扇形展开并保留分层配色。
- 按默认角色鞋底到发顶对应 160 厘米的试搭假设换算珠径和挂件尺寸。分开处理手持轨迹、腕部围度、衣领和挂绳交叠，靛蓝长链按项链试戴。
- 百褶裙按腰线和脚踝适配，增加近地网格、地面接触与蒙皮后的腿脚避让。调整手持姿势和袖口位置。
- 浏览器检查桌面、竖屏、旋转、触摸拖放、翻页及试搭保存回读。npm run check 通过，npm test 全部 487 项通过。

## 2026-12-11 · 艾格拉条目内嵌预览

- 移除独立深色背景与控件描边，完整展示挂绳、主菱和流苏。六套图谱使用透明图纸，绒球使用材质小样，旋转数据移到画布下方。
- 条目中试调的挂件可在同一标签页进入工坊继续编辑。保留 AR 与三种下载格式。
- 浏览器检查 390、768、1440 像素布局与透明画布，验证图谱切换、分支、绒球、旋转和工坊衔接。npm run check 通过，npm test 全部 486 项通过。

## 2026-12-11 · 素材柜全屏试搭与个人形象

- 中央使用个人主页的三维孙女模型与玩家装扮。两侧透明预览分栏错落排列，支持按类筛选、翻页和滚轮换批，保留导入、备份、编辑、导出和移除。空柜展示独立示例。
- 点击或拖拽穿戴百褶裙、艾格拉和珠串。手持挂件与珠串使用立体模型，图样和配色使用手持图版。登录后可独立保存搭配快照，个人主页同步展示，快照上限 160 KiB。
- 桌面和竖屏触控验证点击、拖放、取下与翻页。隔离测试账号验证保存、刷新与个人主页回显。npm run check 通过，npm test 全部 486 项通过。

## 2026-12-11 · 本串用珠与独立凹槽库存

- 珠盘顶部的“本串”按当前串的珠子样式归类计数，切换叠戴层时同步更新。单击取作自由珠，拖入凹槽放入一颗副本。直接从珠串拖入凹槽则取下原珠。左侧丢弃区只留白色渐亮边缘。
- 载入预设时每种样式随机备 1 至 3 颗，优先安放每种样式的第一颗并保留手放珠。凹槽独立保存位置和数量，编辑、取用、丢弃或重开图纸都不会自动补珠。
- npm run check 通过，npm test 全部 486 项通过。桌面和触屏验证了拖入凹槽、长按穿回、撤销与重做，并在独立浏览器会话验证保存重开后位置一致、清空后保持空槽。

## 2026-12-11 · 串珠工坊的立体穿绳、实物比例款式墙与左拖丢弃

- 五种绳材用透明底的绕圈微距图展示。丝线与蜡绳生成绞股，银链由交错链环组成。主预览静止后在后台合并绳线、珠面与托盘深度，按实际支撑高度、交叠关系和受光面计算落点与投影。拖动时保留轻量预览。
- 款式按同一毫米比例俯视排布，按珠串轮廓寻找空位，允许手串排入长项链内部。去掉卡片底板，绳材和款式只在悬停时浮出名称。工具切换并入面板，珠径、颜色和材质前置。
- 将串上珠或槽内样珠拖到左侧丢弃区松手即可移除，支持移回取消、Esc、撤销和重做。保留自由珠作为样式来源。
- npm run check 通过，npm test 全部 481 项通过。在当前工坊页面验证五种绳材的悬停显名、九个款式的 432 个点击位置、桌面拖放、取消、撤销重做与触屏丢弃。

## 2026-12-11 · 艾格拉随机色带和竹签直径

- 随机结构重排原有纱色，重新抽取 4 至 9 条色带及各带宽度。随机组合同步换色，单色图纸也能生成多色组合。随机配色保留色带结构。
- 六套预设和结构随机的竹签直径中位数调至 1.6 毫米，保留手调范围和已存直径。
- 浏览器验证三种随机操作，新增连续随机和单色图纸回归检查。npm run check 通过，npm test 全部 474 项通过。

## 2026-12-11 · 捷克珠经典配色与选项底色

- 按 8 张参考图补齐胖花、松石小鸟、叶子、蝴蝶、心形与压制小鸟的 19 套快选，连同蜻蜓牌和海马牌共 37 套。混色与彩绘颜色参与配色识别，保留压模、成形方式与节点连线。
- 串珠编辑器和材质实验室的选项默认透明，悬停或选中时显示底色。
- 浏览器验证 9 个捷克珠样珠切换、心形配色和悬停状态。npm run check 通过，npm test 全部 473 项通过。

## 2026-12-11 · 爱情之眼切换动效与竖屏工具栏

- 选择图谱、随机配色、随机结构和随机组合后，立体挂件轻摆回稳，图纸绕挂点短暂摆动。遵循系统减少动态效果设置。
- 竖屏使用图标工具栏，移除侧边收藏按钮与重复标题，保留底部保存。编辑区拖动不选中文字，文本输入仍可选择。
- 已在浏览器检查手机、平板竖屏与桌面布局，以及四种切换、图纸动效和拖动选区。npm run check 通过，npm test 全部 472 项通过。

## 2026-12-11 · 托盘遮挡、样珠尺寸与弯腕试戴

- 珠串、槽内样珠和叠戴的各串共用托盘坐标，按深度排序。依据凹槽高度图裁切珠子、阴影和绳线，低视角保留露出槽沿的部分，拖动和吸附也使用同一投影。
- 槽内和拖拽中的珠子沿用串珠的毫米尺寸及材质精度。空间不足时优先保留手动放置的珠子，减少自动样珠。选中只显示底色，预设名在悬停或键盘聚焦时从底部滑出。
- 腕部试戴从前臂两侧持续可见的轮廓估算角度、中心和宽度，保留转腕方向，减轻弯手时手掌倾角的影响。对突变和短暂遮挡做时间平滑，背面珠子只在腕缘外露出，并增加皮肤上的接触阴影。
- 用四张试戴截图和估计的初始手串位置复测轮廓拟合，用合成姿态检查转腕与镜像绘制，未用真人实时摄像头验证。Edge 桌面、模拟手机验证正反侧视、叠戴、预设悬停、落珠、长按穿珠、取消、撤销和 SVG 导出。npm run check 通过，npm test 全部 472 项通过。

## 2026-12-11 · 托盘落珠、长按穿珠与穿绳样式

- 有托盘时，轻点自由珠会从画面上方抛下一颗珠子，按珠子材质和托盘表面回弹。支持连续落珠，开启减少动态效果时直接落位。无托盘时保留轻点添加或替换。
- 长按自由珠或凹槽中的珠子可拖入珠串。槽中珠子仍可轻点取样、直接拖动移位，穿入成功后才从槽中移除，撤销时同时恢复珠串和托盘。
- 每串可单独选择弹力线、水晶线、丝线、蜡绳或银链，设置线径和透明度。预览、图纸导出、素材柜存取和相机试戴共用穿绳设置。
- Edge 桌面和模拟手机验证连续落珠、长按穿珠、移位、取消、撤销重做、分串设置和素材柜读回。用合成姿态核对腕部和颈部试戴绘制。npm run check 通过，首次全量测试的页面采集进程异常退出，单独运行该组 7 项通过，重跑 npm test 全部 469 项通过。

## 2026-12-11 · 工坊编辑器标题与排珠性能

- 编辑画面左上角不再显示作品名和工具标题，保留可访问的页面标题。百褶裙、条带和配色卡在存入素材柜时命名，格纹项目在导出窗口改名，材质实验室的预览保留材质、形状和珠径。
- 转动视角时复用珠子贴图并更新投影、遮挡顺序和点击位置，松手后分帧精绘。珠径拖动时直接调整珠位，木纹、凹槽和绒面由后台线程生成，缺少相应浏览器能力时仍可在主线程生成。珠型和材质缩略图分批绘制。
- 珠串和凹槽样珠增加接触阴影与方向投影，平面图纸保留硬边。珠盘、预设和自由珠同步增加阴影。
- Edge 本地测试中，春日猫眼、薄荷四叶草在底座加载完成后的转动帧间隔多数由 100–170 毫秒降到 18–25 毫秒。验证连续转动、叠戴、跨槽拖动、撤销和存取、各编辑器命名、模拟手机及禁用 Worker 的回退。npm run check 通过，npm test 全部 466 项通过。

## 2026-12-11 · 底座样珠移位与艾格拉色带排序

- 底座中自动生成的样珠和手动放入的自由珠都可拖动。按倾斜视角和珠心高度换算位置，限制槽边与珠间间距，保留其余样珠的位置。轻点仍取样，移位可撤销并随图纸保存。
- 艾格拉色带逐圈显示边界、绕线和选中轮廓，支持双层骨架。拖动下方色块可连同宽度排序，预览同步更新。随机结构与随机组合会重新抽取各分支的绒球数，保留末端流苏与对称设置。
- 在 Edge 验证桌面排序、手机触控模拟下十圈换位、项链跨槽移动、拖动取消、轻点取样、撤销重做和素材柜重开。npm run check 通过，npm test 全部 465 项通过。

## 2026-12-11 · 爱情之眼色带编辑与侧挂珠串修正

- 色带按匝数显示为可选的同心图，共用调色与宽度控件。臂数移到标题旁，竹签直径改为 0.8–4 毫米。收紧预设图谱和随机菜单，统一骰子与下载按钮。
- 立体珠子与材质示例共用色阶，调整木纹、珠光、毛线和捆剪绒球。双色麻花由两根连续绞股绕过挂绳折返点，图纸、按钮与下垂绳段同步更新。
- 侧挂分支按各自角球约束高度，避免上段拉长和末端挤压。挂绳按绳径和珠型联动最小珠径，按有效绳长与节距限制珠数。
- 四、六、八臂各运行 500 帧旋转及回稳测试，核对桌面与手机布局、调色换位和绳珠联动。npm run check 通过，npm test 全部 462 项通过。

## 2026-12-11 · 全屏排珠与底座取样

- 手串预设更名为「海豹之歌」，款式列表按实际珠序绘制缩略图。串珠预览铺满窗口，菜单以毛玻璃浮层显示。空白处左键旋转、中键缩放、右键平移，保留珠子换位、转珠与双击聚焦。
- 自由珠去掉外框与底色，支持拖入底座凹槽并随图纸保存。点击手动或自动摆放的样珠即可取样。串珠和艾格拉编辑器统一在存入素材柜时命名。
- 项目检查与 459 项测试通过。浏览器验证鼠标三键、收起菜单后双击聚焦、手机触摸拖入项链双槽、样珠撤销与重开、两种图纸命名和保存。

## 2026-12-11 · 爱情之眼常驻结构图与可视化选项

- 结构视图复用挂件图纸，独立选择挂绳、主菱、角球和垂饰，按明暗区分选中部件。默认拖动整段分支，可关闭整支拖动或按 Alt 单独移动。
- 珠形、骨架和挂点使用纯色图示，珠材、毛线、绒面使用立体样本。精简预设名与说明，加入全宽随机配色、骰子三种随机操作和独立下载菜单。
- 浏览器检查桌面、手机布局及选取、跨股拖动、随机与撤销。npm run check 和 18 项专项测试通过。混合工作区复测有 2 项串珠测试失败，隔离本次修改后 npm test 458 项全部通过。

## 2026-12-11 · 地域条目归档与地图分层浏览

- 将“服饰地图”改为“地图”。地域条目按国家、地域类型及标识组织网址和档案编号，保留原始记录键和旧网址兼容。来源网站保留为引文，行政县的登记名称、县代码、邻县移入元数据。
- 地图单击选区、双击聚焦并展开已有下级边界。左上切换图层及进入词条，接入中国民族志区域、四川贵州已有市县边界、京都市和俄罗斯联邦主体索引。
- 后台投影并复用世界底图路径，拖动期间平移缓存画面，按记录索引地域筛选。Edge 本地复测 32 步拖动，优化最后一次拖动提交前后 viewBox 更新从 22 次降到 2 次。
- 核验旧链接重定向、考纳斯县相邻链接、立陶宛双图层、川西词条、四川至凉山逐层聚焦与恢复、日本京都和俄联邦主体入口。npm run check 通过，npm test 455 项通过。

## 2026-12-11 · 手串试戴贴合腕宽

- 相机沿腕部横向采样，用多行一致的两侧轮廓校正串线半径和中心，转腕时按椭圆截面换算。收紧关键点估算的基础宽度，袖口遮挡或运动模糊时平滑回退。
- 项目检查和 453 项测试通过。回放正面和斜侧面手腕，验证桌面及手机视口的单串、双串显示、跟踪丢失和镜头释放，另用左右手旋转样本检查宽度连续性。

## 2026-12-11 · 颜色区接入 IrisVista 国色光谱

- 「颜色」卡片使用群青原图，打开全屏色盘默认定位到群青 #1772B4。按 IrisVista 原顺序保留 901 条色名和色值，含同名异色。
- 支持滚轮、拖拽、触摸、方向键浏览，点击转盘随机选色，点击色名或色值复制，返回时回到颜色区。
- 已逐条核对原色表及封面哈希，检查桌面和手机布局并验证浏览器交互。npm run check 通过，npm test 全部 453 项通过。

## 2026-12-11 · 馆藏著录、双语展签与民族关联

- 布鲁克林博物馆和澳大利亚博物馆馆藏共用 museumObject 著录字段，补充字段手册和公开导出。档案编号、地区、支系与馆藏著录统一归入元数据，展签原文和译文在正文配对显示。布鲁克林博物馆简介采用相同的引文顺序与翻译标记。
- 侧栏来源标志占满栏宽，悬停或键盘聚焦显示引文，原图入口并入原文按钮。阿伊努民族接入日本地域索引、搜索和关联图。
- npm run check 通过，npm test 448 项通过。本地 Edge 核对机构简介、馆藏展签、悬停引文、桌面及窄屏标志宽度与日本民族关联。

## 2026-12-11 · 串珠画质、珠盘样珠与挂绳独立配色

- 爱情之眼随机配色保留挂绳的主色和副股色。串珠编辑器内右键显示磨砂菜单，可重设视角，支持 Esc 和点外部收起。
- 提高移动、静止和放大时的采样精度，缩采样平滑透明边缘，复用无方向差异的圆珠。图纸保留磨砂内珠的扩散、偏移和浓度，居中色芯用光学剖面生成 SVG 径向渐变。
- 加宽项链首尾弧线，珠盘凹槽、尺标、串线和拖放共用弧长坐标。按实际配方在可用凹槽内摆放样珠，样珠不影响作品珠数和长度。
- Edge 检查四叶草、彩芯磨砂、猫眼款式、旋转、缩放、右键复位、窄屏菜单及挂绳配色。npm run check 通过，npm test 447 项全部通过。

## 2026-12-11 · 爱情之眼图纸连线与毛线捆剪

- 节点面板以挂绳、菱形、角球及各段垂饰的小图显示实物结构。连线跟随挂点，可在同股或跨股拖放、复制及并排复制，跨股移动自动转为独立编辑。支持集中底角和分挂各角。
- 毛线增加纹理、捻度、柔软度、绒毛长度和密度，提供四组样本。中心采用圆弧交叉绑线，收头内藏并封闭自由截面。细密植绒使用柔边和纤维颗粒，保留经典柔绒选项。
- 毛线捆剪在图纸和三维模型中都由线束形成，移除芯球。角球和垂饰可调线径 0.3–5.5 毫米，预设采用 1.2 毫米。更新节点配方和 GLB。
- Edge 检查 320、375、1280 像素宽度及复制、拖放、分挂、撤销重做、线径上下限，放大比较三档捆剪图纸与网格。npm run check 通过，npm test 445 项全部通过，其中爱情之眼 15 项。

## 2026-12-11 · 爱情之眼细线排布与双面绕线

- 毛线默认直径改为 1.3 毫米，排线密度为 115%。按骨架尺寸、线径与密度计算实际匝数，按原图纸色带比例分配。经典款正面从 12 匝增至 31 匝，面板实时显示各色带匝数。
- 单面绕线保留背面可见的竹签十字。双面绕线在同一副骨架上交替绕半圈换面，两趟补齐每匝两面的色带。可直接翻面查看，与双层错位骨架分别设置。小菱形、节点图、预设配方及 GLB 同步更新。
- Edge 验证 320、375、1280 像素宽度下的操作，检查翻面、参数调整、撤销重做及双层叠加。检查六套配方和单、双面 GLB。npm run check 通过，npm test 440 项全部通过，其中爱情之眼 10 项。

## 2026-12-11 · 恢复《千秋佳人》展览原文

- 依用户提供的馆方原文恢复三段前言和两个单元，保留 AI 和原文标记。展名改为「新春佳宴」，增加封面标题左内边距。
- Edge 核实五段正文、三处原文标及卡片标题。项目检查通过，HTTP 测试单独复跑通过，全量复跑 436 项通过。

## 2026-12-11 · 展览卡片标题左对齐

- 展览列表与研究资料首页统一显示「机构名 | 展览名」，去掉方头括号。Edge 核对两处悬停标题，项目检查和 436 项测试通过。

## 2026-12-11 · 主按钮对比度与个人地图配色

- 限制浅色背景规则的作用范围，恢复生成邀请码、保存权限等主按钮的靛蓝底白字，禁用时使用深灰字。
- 个人主页地图移除底图说明，使用纸色海洋、浅青陆地、青绿关注与玫红到访，图例及国别标签同步。
- 429 个脚本语法与模块引用检查通过，436 项测试通过。Edge 验证管理、AI 整理、书目和账户按钮，检查地图标记与窄屏布局。

## 2026-12-11 · 核对站点与人文机构正文来源

- 复核 7 个站点和 19 家机构，保留已校过的故宫两条，整理其余 24 条。按官网、主办单位或主管部门资料删去推演式导读，校正北京大学数字人文研究中心链接。三家编纂单位只列书目可核实的作品。
- 简介和下属正文分节标注 AI 与「原文」「原文·改」，翻译及节编均标为改写。书目来源可直接进入图书页。
- Edge 逐页检查 26 条、35 个小节的标记和出处，并打开三条书目链接。npm run check 和 436 项测试通过。

## 2026-12-11 · 汇总上线模型预设、图鉴导航与书架更新

- 配方并入模型详情，保留博拉五套预设和独立下载，图鉴导航改用配色入口。同步书目识别与索引，清理已停用的头饰与冠辫旧模块。
- 同步旧测试的模块名、栏目及博拉预设路径。npm run check 通过，npm test 435 项全部通过。

## 2026-12-11 · 精简故宫名画记专题，更新条目地图与右栏

- 保留「千秋佳人」「众生百态」「新春文化“佳”宴」及各自原展址，移除其余九展和对应横幅。删去自拟的服饰导读，依据馆方资料整理简介及单元名，显示 AI 与「原文」或「原文·改」标记。
- 展览页缩小两侧留白，封面暗幕使用汉仪润圆。著录链接平时沿用正文颜色，悬停或键盘聚焦时显示链接样式。引用机构和站点并列进入右栏，目录正文调至 15px。
- 以 OpenFreeMap 的 OpenMapTiles 矢量数据绘制 8 处北向街区图，标明 OpenStreetMap 数据来源。校正北京、上海和贵阳的馆址，点击地图可打开对应地点。未配图的新坐标保留外部地图链接。
- Edge 实测 1400 和 390 像素宽页面，核验展名实际字体、元数据悬停、侧栏跳转、来源标记和地图无横向溢出。npm run check 通过。独立提交快照 435 项测试通过。共享工作区 429 项通过，另有资料库两项、拉萨服及模型目录共 4 项既有失败。

## 2026-12-11 · 爱情之眼绕线、植绒与预览环境

- 底栏默认收起，指针靠近停留 180 毫秒后展开，离开 580 毫秒后收起。触屏可点按底部短条。影棚和宣纸右侧的环境面板可调背景色、全局灯色与 0–200% 的光照强度，设置只影响本次预览。
- 毛线绕过每根竹签，在第一根签背面推进一匝，正面各边按相同臂长比例转角。去掉展示横杆，挂绳默认直接折回，可选穿过铜环后折回。
- 植绒以染色底球和短毛簇表现，提供短密绒、细平绒、蓬松长绒和独立绒长、密度、毛色深浅差。上方挂绳和下垂串珠可改珠径、珠距、珠型、材质等，挂绳按长度限制珠数。更新节点图、配方和 GLB。
- Edge 实测 320、390、760 和 1280 像素宽窗口的底栏、环境、节点、铜环及串珠操作。npm run check 通过，爱情之眼 8 项测试通过。npm test 复跑 428 项通过，资料库两项、拉萨服饰和模型目录共 4 项既有失败。

## 2026-12-10 · 爱情之眼全屏影棚和磨砂菜单

- 影棚改为近黑色环境，预览铺满窗口，顶部导航透明。将节点分类集中到默认收起的「节点」入口，展开后显示半透明磨砂面板，可用收起按钮或 Esc 关闭。
- 桌面侧栏、手机底部面板和横屏布局共用全幅画布。根据菜单占用空间调整取景，保留用户旋转和缩放；切换节点图后再回到立体视图也能正确取景。
- Edge 实测 320 至 1280 像素宽的五种窗口，验证全屏进退、五个节点分类、参数修改后收起重开、宣纸与节点图切换。npm run check 和爱情之眼 6 项测试通过。npm test 通过 426 项，资料库、拉萨服饰和模型目录仍有 4 项既有失败。

## 2026-12-10 · 爱情之眼逐签缠线

- 竹签按实际粗细前后交叠，中心用交叉线束绑扎。彩线从第一根竹签背面起线，绕到正面后跨向下一根，沿签逐圈外移，最后收在背面。换色处共用截面，取消正反两套独立闭环。
- 主菱、子菱、双层错位和节点图共用走线计算，重新生成默认 GLB。Edge 核对正面、侧面、背面、四至八臂和编辑器两种视图，静态模型与实时导出逐字节一致。
- npm run check 和爱情之眼 6 项测试通过，覆盖逐签绕行角、外移、起收线与换色接缝。共享工作区 npm test 通过 426 项，资料库、拉萨服饰与模型目录仍有 4 项既有失败。

## 2026-12-10 · 薄荷四叶草亚克力珠

- 按照片收浅四处缺口，展宽叶瓣，压低正反面鼓起并收窄圆角。15 毫米样珠最大厚度约 4.8 毫米，调浅薄荷底色，降低透光，项链模板的五颗主珠同步更新。
- 增加叶瓣饱满度调节，样珠设为 12%，未设该参数的旧图纸保留原有 65% 轮廓。Edge 核对正面、斜面、穿孔侧面和排珠板，并用临时账号验证实时编辑与保存回读。
- npm run check、62 项串珠测试通过。共享工作区 npm test 通过 425 项，资料库、拉萨服饰和模型目录仍有 4 项既有失败。

## 2026-12-10 · 捷克牌珠凹刻和经典配色

- 海马牌、蜻蜓牌预设改为双面凹刻。压模面板可独立切换凹刻、凸雕和深度，金银描饰跟随真实凹凸，桌切面保留纹样高度差。未记录方向的旧牌珠随新默认值显示为凹刻。
- 在材质实验室和串珠编辑器加入 5 款蜻蜓牌、13 款海马牌的配色快选，补全红铜涂层。切换底色、描饰与涂层保留珠径、压模、成形方式和节点连线。透光已接线时继续由节点控制。
- Edge 实测桌面与手机面板、凹凸切换、配色撤销和临时账号珠库保存回读。npm run check、62 项串珠测试通过。隔离副本 431 项测试、公开站构建和 Worker 语法检查通过。共享工作区 npm test 通过 425 项，另有 4 项既有失败涉及资料库、拉萨服饰和模型目录。

## 2026-12-10 · 立体排珠底座、四叶草和树脂猫眼

- 项链与手串可在「环境与渲染」中选择黑胡桃木、灰色植绒或无底座。根据串线轮廓生成凹槽、分格、侧壁与单串刻度，随预览俯仰和缩放，保存到图纸并包含在浏览器 SVG 导出中。旧图纸默认无底座。
- 新增独立的四叶草珠型、薄荷色亚克力样珠和丁香紫、樱粉、青柠三款树脂猫眼珠。猫眼节点用局部纤维方向和光线计算光带，可调宽度、方向和强度。新增「薄荷四叶草」项链与「春日猫眼」手串。参照原图重描小鸟圆牌的眼和翼羽、海马牌的头冠、鳞格与卷尾，调整浮雕采样密度。
- Edge 实测两种底座与无底座切换、俯仰、撤销、桌面与手机布局、素材柜图纸重开、SVG 解码以及临时账号个人珠库保存。npm run check 与 59 项串珠测试通过。隔离副本 428 项测试、公开站构建和 Worker 语法检查通过。共享工作区 npm test 通过 422 项，另有 4 项既有失败涉及资料库、拉萨服饰和模型目录。

## 2026-12-10 · 可调磨砂珠与彩色珠中珠

- 材质实验室和串珠编辑器共用磨砂面板，可独立调整外壳和内珠颜色、外壳透光、磨砂度、砂粒感、内珠相对直径、边缘扩散、浓度和偏移。直径设为零即可去掉内珠。新增八款彩芯、两款纯色磨砂预设和 12 mm 大珠与 6 mm 小珠交替的「彩芯磨砂」手串。
- 渲染时沿折射视线求球形内珠的位置，按穿过外壳的距离近似散射。偏心内珠跟随旋转，内珠投影节点可连接颜色、粗糙度、凹凸和透光输入。外壳透光与材质输出同步，已接线时沿用节点控制。
- Edge 实测桌面和手机宽度、参数联动、临时账号个人珠库保存与回读、编辑器撤销和示例直达。npm run check 和 55 项串珠测试通过。隔离副本 424 项测试、公开站构建与 Worker 语法检查通过。共享工作区 npm test 通过 418 项，另有 4 项既有失败涉及资料库、拉萨服饰和模型目录。

## 2026-12-10 · 捷克压制玻璃珠与共享工艺面板

- 按参考图新增胖花、飞鸟、蜻蜓牌、海马牌、叶子、蝴蝶、心形和压制小鸟圆牌。九款预设包含同模的红色胖花与绿色丝纹桌切花。压模有双面起伏、实体侧壁和横向穿孔。
- 串珠编辑器与材质实验室共用压模和工艺参数。可调花瓣数、叶脉对数、心形放射纹数、饱满度、浮雕深度和纹样大小。压制、桌切、火磨以及底料、涂层、做旧和描饰可独立组合，切换珠型能保留工艺。新增可连线的压模纹样节点。
- Edge 实测桌面与手机布局、光照下的正侧面、纹样分支连线、图纸保存、个人预设重开与全站珠型参数，写入验证使用临时测试账号。npm run check 通过。隔离副本通过 421 项测试、公开站构建和 Worker 语法检查。共享工作区 npm test 通过 415 项，另有 4 项失败涉及并行修改的资料库、拉萨服饰和模型目录。

## 2026-12-10 · 串珠透视、宝石切型与材质近看

- 手串和项链按俯仰深度投影，近珠放大、远珠缩小，串线、落点、吸附预览和导出共用坐标。试戴保留自身的三维投影。调整拖动方向，实验室横向拖动可观察珠子侧壁。
- 串珠与实验室共用渲染器，圆润度可在 0–100% 连续调节并兼容旧切面开关。满值圆珠和橄榄珠按视线与曲面的交点计算法线。透光强度可调至 150%，增加背面切面的明暗变化、气泡和发晶金丝纹理，补入白水晶、碧玺、月光石等九款样珠。
- 新增圆钻、阿斯切、椭圆切、梨形、公主方、祖母绿切、雷迪恩、马眼、梯形、风筝形、三角形和六边形。实验室支持滚轮和双指以观察点为中心放大至 12 倍、平移及双击复位。
- Edge 验证桌面预览、双指缩放、节点画布分离、切型切换、入库重读和串珠拖放。npm run check 通过。隔离副本通过 417 项测试和公开站构建，生成的 Worker 语法检查通过。共享工作区 npm test 通过 411 项，另有 4 项失败涉及并行修改的资料展示、拉萨服饰和模型目录。

## 2026-12-10 · 材质节点自由连线与串珠毛玻璃侧栏

- 材质实验室改为可平移、缩放和拖动节点的连线画布。端口支持拖线或依次点选，可改接、断开、分支、撤销与重做。旧配方自动展开成纹理和混色节点，图纸与珠库一并保存连线、节点坐标和参数。
- 纹理可以直接驱动粗糙度、透光率、凹凸等输入，也可用反相、映射、加法、乘法与最大值组合。按依赖关系求值，用高度场在曲面切平面上的梯度扰动法线。客户端与账号服务共用图结构、循环和参数校验。
- 串珠编辑器和实验室使用可收起的毛玻璃侧栏。窄屏支持点按端口连接和双指缩放。Edge 验证分支、改接、循环拦截、撤销重做、保存重开、跨页面带入、桌面与手机布局和触控操作。
- npm run check 通过。仅包含本次改动的隔离副本通过全部 412 项测试和公开站构建。共享工作区 npm test 通过 406 项，4 项失败涉及并行修改的资料展示、拉萨服饰和模型目录。

## 2026-12-10 · 展览封面暗幕与故宫博物院天际线

- 展览卡片取消图下标题，悬停或键盘聚焦时在框内上拉暗幕，显示【机构名】|【展览名】。研究资料总览、展览目录及机构和站点内的展览共用这一格式，减少动态效果模式下直接切换。
- 参照故宫博物院官网太和殿正面照片，经 ImageGen 处理为透明背景建筑示意图。院徽和建筑分层，沿用机构拼图编辑器与放大查看。研究资料总览同步载入已保存的机构构图。
- Edge 验证 13 张展览卡片、两种屏幕宽度、暗幕和键盘交互，以及机构天际线、馆舍列表、详情和放大图。npm run check 通过，隔离验证 408 项测试全部通过。共享工作区 npm test 通过 402 项，另有 4 项原有配方与模型测试失败。

## 2026-12-10 · 站点封面拼图拖放与粘贴

- 管理员可直接拖入图片文件开始编辑，选中图格后用剪贴板替换图片，也可拖到加号新增。文件解码成功后才更新草稿，保存沿用修订号校验。
- 鼠标拖动换位时通过指针捕获标出起点与落点，交换两张图，禁止原生拖图和选中文字。保留 Shift 平移、双指缩放和键盘换位。
- Edge 实测剪贴板图片、文件落入、跨格交换、空文本选区及保存结果。独立检出通过 npm run check 和 403 项测试；共享工作树的模型与配方测试另有 4 项失败。

## 2026-12-10 · 串珠材质实验室与个人珠库

- 工坊桌面新增材质实验室，串珠编辑器可在新标签页带入当前样珠。提供 20 款材质样本、11 种可排序和停用的纹理节点，以及粗糙度、金属度、透光、珠光和自发光参数。使用物体空间纹理、曲面法线和前后深度近似光照与透射，实验室、串珠、图纸预览和试戴共用配方。
- 巴洛克珍珠按颗保存随机种子，支持换形、调节异形度和锁定复刻。珠型比例参与排珠、拖动和线长计算，旋转时降低预览采样，结束后恢复细节。图纸保留珠型和材质快照。
- 登录后可管理个人预设，在编辑器独立成行。直接授予管理员身份且没有分权记录的账号可管理全站珠型与预设。SQLite 和 D1 共用鉴权、配方校验与版本冲突检测。
- 验证通过 npm run check、45 项串珠及账号专项测试和 Edge 桌面、窄屏操作检查。在 HEAD 加本次改动的隔离副本中，406 项测试全部通过，公开站构建成功，构建出的 Worker 珠库接口返回 200。共享工作区 npm test 通过 400 项，另有 4 项失败，涉及并行修改中的资料展示、拉萨服饰和模型目录。

## 2026-12-10 · 收录故宫名画记线上展览

- 核对馆方专题目录和 12 个展览详情页，按原顺序收录题名、独立网址、主视觉缩略图、图源和导览简介。《典则：唐宋书画展》两期分列，线上展览不套用线下展期。
- 补齐故宫博物院、故宫名画记的标志、简介、地址、地图和引文。两个条目都列出线上展览，展览页可直达官方展厅并回到机构和站点。关系图读取双向关联并去重。国内省级地址在世界地图定位到中国，地区链接仍指向所在省市。
- 核对 12 组馆方题名、专题编号和原图路径。Edge 验证电脑和手机布局、12 个详情页、地图及往返链接。仅含本次改动的版本通过全部 403 项测试。共享工作区运行 npm test 时 397 项通过，4 项涉及正在改动的配方与模型目录。主视觉仅供本地预览，公开转载前需核实馆方授权。

## 2026-12-10 · 彝族头帕重做：真瓦片人字坡、盘辫绑住下缘，并修回渲染不出来的材质

上一版头帕是一块平板方巾：正面坡只有 19°，层厚 0.006 在渲染尺度下看不见，盘辫还斜跨在顶面上。
本轮按参考图与实测头部尺寸整体重做，并顺带查出一个「模型在真实页面上根本画不出来」的问题。

- **先实测再建模**：新增 `.local-development/probe-scene-tree.cjs` 导出头像全部网格在 Head-local 下的包围盒，
  得到头骨 x±0.27 / y 0–0.59 / z±0.288、眉毛 y≈0.35、耳 y 0.16–0.31、发帽顶 y=0.622。
  头帕的檐口、脊顶、盘辫高度全部按这些数值定，不再靠目测。
- **人字坡改成真的坡**（`public/library/yi-headwrap-model.js`）：脊线高度 `ridgeHeight()` 由前缘、脊顶、后缘三段构成，
  前坡短陡、脊顶偏前（`peakV` 0.28）、后坡长；坡线在脊顶处斜率归零（`ease`），布是圆折过去而不是尖角。
  横向 `gable` 用 `1-|u|^1.35`，檐口处更陡、贴着头，不外翻成斗笠。
  正面与侧面因此都读得出人字形。
- **层叠改成厚摞**：默认 9 层、单层 0.011、层间 0.002；端面按奇偶交替明暗，能一层层数出来。
  最下一层用内衬色并放大 3%，从外缘露出一圈红。相邻两层在端部用 U 形布弯相连（偶数层前缘、奇数层后缘），
  仍然是一条长布前后交替折回，不是若干独立实心板。
- **底面改圆角矩形**：方形网格在四角按 `cornerRound` 向内收，布边成弧。
  原来四角距轴 0.424，而盘辫环半径只有 0.32，四个角戳出去把辫子挡成了两截。
- **盘辫改成沿头帕轮廓走一圈**：保留 `braid-crown-path.js` 的冠圈走向与起伏，
  半径换成 `outlineRadius()`（头帕轮廓半径 + `braidOutset`），于是辫子贴着布边连续绕完一整圈；
  高度前高后低（`braidFrontY` 0.565 / `braidBackY` 0.490），前方压住前檐，后脑落在后翘之下。
  中途曾把 tilt 的分母写成 `frontLength - backLength`（负数），整圈辫子被倾斜 2.5 倍，已改回前后总跨度。
- **修回「页面上画不出来」**：头帕与盘辫原来用 `MeshStandardMaterial`，但 viewer 是扁平着色管线——
  `applyFlatMaterials()` 在 `prepareModel` 之前把网格统一转成不受光照的 `MeshBasicMaterial`，
  之后才加入的头帕保留了受光材质，在无光照场景里渲染不出来（上一轮实时页里头帕是一团纯黑，就是这个原因）。
  两个材质都改为 `MeshBasicMaterial({vertexColors, side: DoubleSide})`，与项目其余节点模型一致。
  排查过程：离线对照实验确认裸 viewer 截图同样空白（截图方式问题），改用 `viewer.captureFrame()` 抓帧，
  再用亮红 `MeshBasicMaterial` 替换判定出是材质而非几何或可见性问题。
- **页面参数同步**（`public/library/yi-headwrap-page.js`）：`gableHeight` / `pitchHeight` 已被 `peakHeight` / `backLift` 取代，
  滑杆改为前坡长度、后坡长度、单层厚度、层间缝隙、叠压层数、脊顶高度、后缘上翘、盘辫半宽；
  颜色仍是表面、内衬、发色三项。`tests/hat-node-preview.test.mjs` 的断言同步更新。
- **验证**：`npm run check` 通过（401 文件），`npm test` 401 项全过，`npm run build:public` 通过
  （`wiki-62f7cfe-752c13df`，847 条记录、38 个模型）。
  离线渲染五个角度（`wrap-r9-*`）与封面 `public/assets/node-styles/yi-headwrap.webp` 14002 字节已重出；
  用项目真实 viewer 管线抓帧确认头帕与盘辫都正常画出。
- **未做**：本轮没有启预览服务器（用户已取消后台服务且要求不重启），页面交互未做线上实测。



上一轮把发辫并入新的「发型」父卡片后，`tests/asset-preview.test.mjs` 与 `tests/hat-node-preview.test.mjs` 仍有 5 项按旧的顶层结构断言（`node-braids` 应与 `node-hats` 平级），一直挂着未处理。

- **先核实结构本身无回归再改测试**：`node-braids`、`node-legacy-single` 等旧直链全部仍能解析（`indexItems()` 会把 `children` 一并建索引，渲染时 `node-braids` 走 `families` 分支、`node-legacy-single` 走发辫预设分支）；顶层卡片数仍是 4，只是 `node-braids` 换成 `node-hair`。确认「发型」是真实功能（7 款游戏导出参数化发型 GLB + 封面 + 独立页面）而非重建丢失后，才更新断言。
- **断言改为反映新结构并保留旧链接可用性**：顶层不再出现 `node-braids`（改为 `assert.equal(..., false)`），同时新增「旧直链仍渲染 `<h1>发辫</h1>`」「`node-hair` 页内含 `node-braids` 子卡片」两条断言；排序断言由 `node-braids` 改为 `node-hair` 仍在帽子之前。
- **验证**：`npm test` 400 项全部通过（0 失败）；`npm run check`（398 文件）与 `npm run build:public`（`wiki-8b417c5-748f68d6`，847 条记录、38 个模型）通过；关系图审计 2643 节点、0 孤立节点、0 悬空边、脱离主图仅剩游戏基础资产 17 节点。
- **提交与推送**：`8b417c5`（270 个文件），远端 `origin/main` 提交号已核对一致。
- **上线**：先执行 `wrangler d1 execute ww-wiki-accounts --remote --file cloud/accounts.sql` 应用 `content_origins` 新表（14 张表全部 `CREATE TABLE IF NOT EXISTS`，幂等；首次因网络抖动失败，重试成功并已查表确认 `content_origins` 存在），再 `wrangler pages deploy dist-public --project-name ww-wiki --branch main` 部署至 `https://e8ebf395.ww-wiki.pages.dev` / `https://ww-wiki.fluorescentmice.fun`。
- **线上验收**：关系图整条动态导入链（含镜像内 `world-m49.json`、`china.geo.json`、`china-ethno-regions.geo.json`、`book-covers/manifest.json`）全部 200；用 CDP 实测 `#/relations` 完整渲染出「摩梭人服饰套装 · 资料关系图」及全部分组、14 个节点链接，**0 控制台错误**。加载失败页、AR 预热模块、贵州区划模块线上均可达。
- **未入库的临时产物**：`vibe_images/`（12-07 的布鲁克林博物馆截图）与 `public/library/research/book-bibliography.json.bak-20261209-1130` 已加入 `.gitignore`，未提交、未删除。

## 2026-12-09 · AR 试戴预热识别模型，关系图补齐脱网分量

- **AR 准备时长改为并行**（新增 [`public/experience/ar-runtime.js`](public/experience/ar-runtime.js)）：原来两个试戴页都是「拿到摄像头权限 → 视频开始播放 → 才下载 wasm 与模型」，移动端等于串行等十几 MB。现在页面一打开就后台预取并创建识别器，摄像头授权与模型下载同时进行；模型字节直接以 `modelAssetBuffer` 交给 MediaPipe、wasm 走 blob 地址，不再二次请求；关闭摄像头不再销毁识别器，再开时直接复用；下载期间状态栏显示百分比。
- **主模型先出画面**（[`public/experience/aigala/try-on/camera.js`](public/experience/aigala/try-on/camera.js)）：肩颈模型就绪即开始渲染，手势模型在后台补，捏起模式在其就绪前提示「准备中」。手串页只预热实际要用的那一个识别器（[`public/experience/beads/try-on/camera.js`](public/experience/beads/try-on/camera.js)）。
- **three 改为按需加载**：两个试戴页原本静态引入 three（2MB 余），它排在模型预热前面，等于把 23MB 的模型下载又往后推了一截；改为动态 `import()`，页面打开即可开始拉模型。
- **本地服务与线上缓存策略对齐**（[`server.mjs`](server.mjs)）：`/vendor/` 静态资源加 `Cache-Control: public, max-age=31536000, immutable`。
- **关系图脱网分量从 19 个降到 1 个**（[`public/library/relations.js`](public/library/relations.js)）：行政区划单元连回所属省份；世界地域统一挂到世界地图页、中国连到 34 个省级地域；图书条目挂到图书栏目；只记来源国家、没有 places 的资料按国家名补来源地域边；研究资料引用但尚不存在的地域按 `placeParts` 补节点。新增 [`tools/audit-relation-graph.mjs`](tools/audit-relation-graph.mjs)（`npm run audit:relations`）可随时复核连通性。
- **修回被误筛的地域分面**：研究资料引用的分面没有记录也被上一轮的「空分类不进图」过滤掉，导致中国工艺美术馆与北京分面断连；改为「有记录或被研究资料引用」才加入。
- **验证**：无头 Edge 实测两个试戴页均正常初始化（按钮启用、three 渲染、pose 与 hand 识别器预热成功）；`npm run check`（398 文件）通过，`npm test` 400 项中 395 项通过，剩余 5 项失败均来自上一轮节点样式改动（`node-braids` 被并入新的「发型」父卡片，测试仍按顶层卡片断言），与本次改动无关，待确认结构后处理；`npm run build:public` 通过；关系图审计为 2643 节点、0 孤立节点、0 悬空边。

## 2026-12-09 · 修复海贝头圈节点退化并统一节点样式参数轴外观

- **海贝头圈退化根因是头皮法线朝内**（[`public/library/scalp-surface.js`](public/library/scalp-surface.js)）：`scalpSurfaceNormal` 用 `pv.cross(pu)` 求法线，实际得到的是指向 `SCALP_CENTER` 的朝内向量（抽样 104 个方位/仰角组合，修正前 91 个朝内）。`shell-band-model.js` 用它做两件事——把贝壳沿法线外推 `0.009×size`、以及决定贝壳正面朝向——于是贝壳被压进头发里、正面螺口朝内，深色绳圈反而浮在上面，看起来又小又黑。改为 `pu.cross(pv)` 并统一按径向校正一次，保证恒朝外；`braid-assembly.js` 只 import 未调用，`shell-forehead-band-model.js` 的贝片是双面实体网格，修正后贝片正面朝外、缝线绳外移，视觉无回退。
- **节点样式参数轴统一为「提取版型裁剪参数」样式**（新增 [`public/library/node-range.css`](public/library/node-range.css)，在 [`public/index.html`](public/index.html) 排在所有样式表之后）：3px 细线轨道 + 6×14 方形小游标 + 标签在左、数值右对齐等宽。作用域限定节点样式详情页：`.shell-band-editor`（海贝头圈 / 贝片额带 / 诺斯头环 / 腿套）、`.modern-acc-controls`、`.braid-page`（发辫各页）、`.ap-beret-controls`（帽子与彝族黄伞）、`.ag-node-detail-page`（艾格拉）。工坊体验与个人主页换装面板不受影响。艾格拉深色舞台工具条上的角速度轴形状统一但保留浅色。
- **验证**：无头 Chromium 实机截图核对海贝头圈（贝壳恢复饱满、螺口朝外，与 `shell-band-model.webp` 缩略图一致）、贝片额带、诺斯头环、腿套、贝雷帽、彝族黄伞、艾格拉、工牌、发辫节点面板；`npm run check`（390 文件）与 `npm test`（397 项）全部通过。
- **未做**：`贝片额带` 节点页（`public/library/shell-forehead-band.js`，工作树未跟踪文件）尚未接入 `asset-preview.js` 路由，点开仍落到通用详情页；本次未擅自接线。

## 2026-12-09 · 修复公开站点「展开该词条的关系图」失效，镜像补齐相对引用并加构建守卫

线上 `#/relations` 整页报「Failed to fetch dynamically imported module」。根因在版本化模块镜像：`build-public.mjs` 把 `public/library` 复制到 `dist-public/library-<version>/` 时排除 `world-m49.json`，而镜像里的 `catalog-headings.js` 用 `import world from './world-m49.json'`、`world-map.js` 用 `new URL('./world-m49.json', import.meta.url)` 引用它。模块自身在镜像内，相对路径就解析到镜像里，Cloudflare Pages 的 SPA 回退返回 200 的首页 HTML，JSON 模块解析失败，整条动态导入链断掉。`relation-map.js → relations.js → book-subjects.js → catalog-headings.js` 正好在链上。

- **镜像自动补齐相对引用**（新增 [`lib/versioned-mirror.mjs`](lib/versioned-mirror.mjs)）：`collectReferenced()` 扫出模块用相对路径引用的文件，`mirrorFilter()` 把它们连同父目录一并复制进镜像（`world-m49.json`、`china.geo.json`、`china-ethno-regions.geo.json`、`japan-boundaries.svg`、`atlas-map-view.css`、`book-covers/manifest.json` 等），其余大文件仍在 `/library/` 下保持单份。
- **构建期守卫**：`build-public.mjs` 复制完镜像后跑 `findBrokenRefs()`，镜像内出现无法解析的引用就直接失败，不再等到线上白屏。
- **源码期检查**（新增 [`tools/check-library-imports.mjs`](tools/check-library-imports.mjs)，已接入 `npm run check`）：`public/library` 下所有模块的相对引用与 `/library/` 绝对引用都必须能解析到实际文件。
- **关系图补「节日」类型标签**（[`public/library/relation-map.js`](public/library/relation-map.js)）：`kinds` 缺 `calendar`，节日条目在图里显示成「条目」。
- **验证**：重建后用本地静态服务器模拟 Pages + Worker 的只读站点（`/api/*` 走 `worker-data` 快照、未知路径回退首页），无头 Edge 实测 `#/relations?focus=#/research/techniques/element/00287` 正常渲染出「列入国家 · 1」「UNESCO 关联概念 · 29」「相关节日 · 1」；`npm run check`（389 文件）与 `npm test`（397 项）全部通过。

## 2026-12-09 · 影像色调误判修正、方框页码、叙词表可持续发展目标分组

- **卡片左下角不再显示「节点样式」「纹样」白色方块**（[`public/library/asset-preview.js`](public/library/asset-preview.js)）：`card()` 里的 `.ap-format` 类型角标在这两个页签下只是重复信息，改为不渲染，其余类型（模型、影像、图纸、配方、图书画册等）保持不变。
- **修正「哥伦比亚帕斯托黑白狂欢节」影像被集体误标为单色照片**（[`public/library/image-taxonomy.js`](public/library/image-taxonomy.js)）：`MONO_RE` 含「黑白」，而 UNESCO 影像标题恒为「项目名 · 序号」，项目名里的「黑白」说的是题材不是画面色彩。UNESCO 来源改为只用文件路径与图注判断色调，9 张照片全部回到彩色照片；馆藏记录与展图仍按标题判断，行为不变。
- **UNESCO 名录分页改为一整排方框页码**（新增 [`public/library/ich/page-navigation.js`](public/library/ich/page-navigation.js)）：把中国非遗名录的方框页码组件抽成共享模块，`ich/pages.js` 的 `paginate()` 与 `china-pages.js` 共用，取代原来的「← 上一页 n / total 下一页 →」。按可用宽度折叠页码，首尾页常驻。
- **叙词表去掉圆点标记，可持续发展目标改为可展开分组**（[`public/library/ich/pages.js`](public/library/ich/pages.js)、[`public/library/ich/thesaurus.css`](public/library/ich/thesaurus.css)）：分组标题前的 `.ich-thesaurus-mark` 圆点全部移除；「可持续发展目标」不再是一行孤零零的链接，改成与其他组一致的 `details` 分组，展开后是 17 个官方图标小方卡（各带关联项目数），并保留索引页入口。
- **验证**：无头 Edge 实测叙词表 7 个分组均无圆点、可持续发展目标分组含 17 个方卡；名录页渲染出 1–13 整排方框页码且当前页高亮，中国名录分页未受影响；节点样式与纹样页签卡片无角标；`npm run check`（387 个文件）与 `npm test`（397 项）全部通过。

## 2026-12-09 · 优雅的加载失败页

主样式表整体加载失败时页面会退回浏览器默认排版，加载指示器里的 SVG 撑满全屏，「刷新本页」只剩裸文字。改为三层兜底。

- **启动层独立样式** `public/library/boot.css`：排在 `styles.css` 之前加载，且在 `lib/bundle-public.mjs` 里排除出 `wiki.bundle.css`，样式变量自带 `--boot-*` 前缀，不引用主样式表。
- **失败卡片** `public/library/boot.js`：样式表、`#wiki-app` 脚本、模块求值抛错三类失败都切到居中失败卡片，含「刷新本页」和「返回首页」；失败态给 `<html>` 加 `boot-failed` 隐藏 body 其余内容，避免露出半成品页面。路由切换时降级为不遮挡内容的小提示。
- **自包含错误页** `public/library/error.html`：启动样式自身也缺失时跳转过去，样式内联（该路径单独放开 `style-src 'unsafe-inline'`），只依赖一个可降级的 `error-page.js`；脚本未加载时刷新链接退回首页。
- **纯 CSS 兜底**：`boot.js` 自身加载失败时，由 `boot.css` 的 12 秒动画切到失败提示，不需要 JavaScript。
- 移除旧的 `public/library/page-loading.js` 与 `styles.css` 里的 `.route-loading` 规则。
- 用无头 Edge 验证了主样式表缺失、启动样式缺失、启动脚本缺失三种失败场景与正常加载路径；项目检查与 397 项测试通过。

## 2026-12-09 · 中国地图民族志区域视图：19 个地域标签的省/市/县级分色图层

- **词表状态**：飞书「地域标签」19 个选项（7 个大区 + 12 个民族志区域）在 146 条图书记录里**一条都没用上**，是纯词表。所以图层只能按词表本身的地理含义建，不能靠已有数据反推。
- **粒度**（用户确认）：有官方县级清单的用县级，其余用地市级；依据写进条目页。
- **边界数据**：DataV GeoAtlas（与站内 `china.geo.json` 同源，35 features 字段结构一致）。抓取 33 个省的 `_full`（地市级）与 66 个地市/州的 `_full`（县级），共 99 个文件缓存于 `.local-development/ethno-geo/cache/`。
  - 组装后 228 个单元（省级 34 / 地市级 85 / 县级 109），98536 点。
  - Douglas-Peucker 抽稀（容差 0.02 度 ≈ 0.18px）→ 25972 点 / 621 KB，与现有省级图（25240 点 / 582 KB）精度相当。
- **19 个标签的成员数与依据**：
  | 标签 | 单元 | 依据 |
  |---|---|---|
  | 华北/东北/华东/华中/华南/西南/西北 | 5/3/8/3/5/5/5 省 | 通行地理分区，34 省全覆盖 |
  | 青藏高原 | 2 省 + 59 县 | 《青藏高原生态保护法》+ 发改农经规〔2024〕971 号名录（唯一有法律定义） |
  | 川西 | 35 县 | 川西高原口径，与法律名录四川省部分完全一致 |
  | 东北三江流域 | 23 县市区 | 《黑龙江省造林绿化「十四五」规划》三江平原区官方列名 |
  | 湘西黔东南 | 26 县 | 文旅部国家级文化生态保护区（湘西州 8 县 + 黔东南州 16 县）+ 苗疆历史地理（麻阳、松桃） |
  | 黄土高原 | 37 地市 | 中科院黄土高原综合科学考察队 285 县研究范围（地市级近似） |
  | 云贵高原 | 19 市 + 1 县 | 自然地理口径 + 学界通行范围 |
  | 内蒙古草原 | 11 盟市 | 《内蒙古自治区「十四五」草原保护修复利用规划》北方防沙带 |
  | 滇西南 | 5 州市 | 中国气象地理区划 + 《云南省「十四五」兴水润滇工程规划》 |
  | 浙南闽东 | 4 市 | 2024 中央区域协调发展领导小组办公室口径（温州、丽水、南平、宁德） |
  | 新疆南疆 | 5 地州 | 《新疆 2024 年统计公报》官方定义 |
  | 岭南 | 5 省级 | 五岭界线 + 通行口径 |
  | 闽南潮汕 | 6 市 | 文旅部闽南文化生态保护区（泉、漳、厦）+ 潮汕三市口径 |
- **研究结论**：12 个民族志区域**大多没有县级权威定义**，只有 4 个有官方县级清单。文化地理学上文化区属「形式文化区」，有核心区与模糊边界，与有明确边界的行政区相对立；区划的「与行政区划尽量一致」原则只是操作简化。
- **实现**：
  - 新增 `public/library/ethno-regions.js`（图层切换、整图分色、图例点选、依据面板、条目页渲染）。
  - 新增 `public/library/china-ethno-regions.geo.json`。
  - `region-map.js`：中国面板加 `<details class="er-directory">`（懒加载，展开才取数据）；`article()` 加 `ethno:` 分支。
  - `knowledge-base.js`：`tagHref` / `readTagRoute` 支持 `#/region/ethno/<id>`。
  - `library.css`：方形极简样式，与 `rm-map` 同语言。
- **踩的坑**：
  - CSP `style-src 'self'` 拦截内联 `style="--er-fill:..."`，图例色块全变默认色。改用 `data-er-fill` + `style.setProperty()`。
  - `city_geometry()` 初版误把省级 `_full.json` 当成该 adcode 自身，39 个地市报「无几何」。改为遍历省文件按 adcode 取。
  - 地图槽原先放在图例与依据之后，被挤到页面底部。移进 `.er-panel` 置于图例之前。
- **验证**：`npm run check` 387 文件通过，`npm test` 397 项全绿。无头 Edge 实机截图确认省级 / 七大区 / 民族志区域三层、选中高亮、依据与成员清单、真实站点路由 `#/region/ethno/qingzang-gaoyuan` 全部正常，控制台无错误。

## 2026-12-09 · 飞书「图书」表 61 条上架：联网补齐元数据、回填飞书著录字段、新建 56 条站内书目条目

- **数据源**：飞书 Base `HAPTb4i8Fand9gsWhHLcCHVmnrc` 表 `tbl6ScnBDFKeFigX`（61 条记录、54 张封面、26 字段）。本地工作区 `.local-development/lark/`（gitignore）留存 `books-flat.json`、`meta.json`（联网元数据）、`covers/`、`build/`。
- **联网补齐 59/61 条元数据**：
  - 4 条无书名记录靠**封面读出原文**补全：`33` 封面 `Чувашское народное искусство = Чăваш халăх искусстви` → Меджитова / Трофимов 编，Чувашское книжное издательство，1981，245 页，OCLC ocm09786063；`34` 封面三语并列题名 → Николаев / Иванов-Орков / Иванов 著，2002，М.–Чебоксары–Оренбург，400 页。`59` / `60` 全空未处理。
  - `7` 黎锦据封面竖排「海南文物基础鉴定系列／国家文物进出境审核海南管理处 编著／陈江 主编」确认为科学出版社 2016，ISBN 9787030468857，341 页。
  - `36` 贵州民族风情图鉴据封面纠错：实为三位著者（戴文年、杨民生、冒国安）加一位摄影（曹宪阳），页数 206，大 16 开盒装。
  - `54` 北方四少数民族民间图案及缝布艺术作品集封面读出「胡秀杰 伊桑 编著／内蒙古出版集团 内蒙古文化出版社」；出版年、ISBN、页数公开书目库无著录，**未编造**。
  - 检索未命中同名出版物 5 条（`16` `23` `38` `43` `45`）不补出版项，建条目只用飞书现有信息。
- **飞书表改动**（已回读验证，35 字段 / 61 条）：
  - 新增 9 列：`出版社` `出版地` `出版年` `ISBN` `装帧` `丛书` `著录页数` `著录出处` `著录备注`。
  - **表内书名分工**：`图书名` 放外文原名（外文书直接填原文）、`汉译名` 放中文译名。两条俄文书的外文原名填进 `图书名`（select 列，已加两个俄文选项）。
  - 原 `页数` 列一律未改，联网值另记 `著录页数`。
- **页数冲突 19 条判定为版次差异**，非著录错：例 `40` Indonesian Textiles 1991 British Museum 版 192 页、1992 Icon Editions 版 208 页，飞书 196 页落在中间；`52` 衷藏雅尚 2018/2024 两版均著录 174 页而飞书记 181。仅 `33`（144 / 245）与 `36`（244 / 206）须翻实物版权页，备注已标【页数须以实物版权页核定】。
- **站内条目**（[`data/records.json`](data/records.json) 119 → 175，[`public/library/research/book-bibliography.json`](public/library/research/book-bibliography.json) 82 → 138）：
  - 新增 **56** 条 `costume_books` 记录，ID 形如 `WW-BIB-<ABBR>-<YEAR>`。
  - **3 本重复书合并进已有条目**（不新建，notes 追加并补民族标签）：`15` → `WW-BIB-ZGMZFSBL-2001`；`18` → `WW-BIB-ZZFSTADG`；`20` → `WW-BIB-ZGXBSSMZ-1993`。
  - **外文书名拆分规则**：只有飞书 `图书名` 本身是外文原名时才写 `bookTitles`，主 `title` 用原文、汉译名放 `bookTitles.chinese`。中文原名书的英译名**不能**写进 `bookTitles.foreign`，否则 `normalizeBookTitle` 会按 `language` 把主书名渲染成英文。共 11 条外文原名书 + 2 条俄文书。
  - 民族标签 27 条（`ethnic-NN`，支系写法如「苗族-台江苗族」归主民族），省份 `place` 15 条。
  - 书签款 tag 与外文斜体经无头 Edge 实机截图验证（`#/record/WW-BIB-TJMZFSWHYJ-2025` 贵州/苗族/台江苗族书签、`WW-BIB-CWSH-1981` 外文题名斜体、`WW-BIB-LTC-1999` 主标题英文原文）。
  - 备份 `data/records.json.bak-20261209-1130`、`book-bibliography.json.bak-20261209-1130`；`npm run check` 383 文件通过，`npm test` 392 项全绿。
- **发现的飞书录入错位（未擅自修改）**：`32` Traditional Indian Testiles 的 `外国民族` 标了「楚瓦什人」而 `34` 楚瓦什服饰该项为空（疑串行）；`54` 的 `作者` 选项作「胡秀洁」，封面与全部新闻报道均作「胡秀杰」。
- **待办**：机构双向关联、地域标签民族志区域地图。

## 2026-12-09 · 新增管理员书目条目创建工具（内建四锚点封面裁切）并裁切飞书 54 张图书封面

- **管理员后台「新建书目」入口与创建工具**（[`public/admin-book.html`](public/admin-book.html)、[`public/library/admin-book-entry.js`](public/library/admin-book-entry.js)、[`public/library/admin-book-entry.css`](public/library/admin-book-entry.css)、[`public/admin.html`](public/admin.html)、[`public/admin.js`](public/admin.js)）：
  - 在管理工作台导航新增「新建书目」入口（按 `content` 权限显示），新页录入书名（中/外文/副标题/语种）、条目编号、责任者、出版项、页数装帧语言丛书、民族与族群、简介、目录、出处与备注。
  - **四锚点封面裁切**：上传原图后在画布上拖动四个方形锚点（方向键微调、Shift 为 10 像素），四边形之外实时压暗、右侧按透明棋盘格预览抠图；「自动识别四角」在浏览器内复刻 SOP 的边框背景泛洪 + 凸包最大内接四边形算法。裁切图与原图均以 WebP 提交。
  - 界面沿用本站设计语言：方角、1px 细线、`--indigo / --sage / --rust` 配色、`lineIcon` 单线方形图标按钮（新增 `crop / upload / crosshair / rotate / plus / trash / check` 七个符号）。
- **服务端写入与回滚**（[`lib/admin-book-entry.mjs`](lib/admin-book-entry.mjs)、[`lib/store.mjs`](lib/store.mjs)、[`server.mjs`](server.mjs)）：
  - 新增 `POST /api/admin/books`（管理员 + `content` 权限）：校验先于写盘；原图写入 `public/assets`，裁切图写入 `public/library/book-covers`，并登记进新的 `book-covers/manifest.json`；记录经 `store.createBook` 建立（附加 `bookTitles / ethnicities / culturalGroups`），书目著录写入 `research/book-bibliography.json`。记录创建失败时回滚已落盘的封面与清单。
  - `asset-preview.js` 改为「静态白名单 ∪ manifest.json」，新裁切封面无需再改源码即可生效。
- **飞书「图书」表 54 张封面裁切**（`public/library/book-covers/lark-*.webp`、`public/assets/lark-*.webp`）：按现有 14 张成品的形态（沿书本真实轮廓抠出透明背景、不做透视校正）批量处理，其中 6 张（`09 / 11 / 15 / 25 / 30 / 55`）因自动分割缺口或带进相邻物体改为人工指定四角。
- **验证**：新增 [`tests/admin-book-entry.test.mjs`](tests/admin-book-entry.test.mjs)（落盘、编号冲突、回滚、四类入参校验）；`npm run check` 通过 383 个文件，`npm test` 392 项全绿；用 Edge 无头实机截图核对了裁切区、民族标签与按钮区。

## 2026-12-07 · 修复项链自然垂挂轮廓与固定顶点、开放 12× 串珠深缩放、重组模型结构与动作互通、上线人文机构地平线轮播

- **串珠工坊：修复项链轮廓、支持固定顶点与 12× 深缩放**（[`public/experience/beads/model.js`](public/experience/beads/model.js)、[`public/experience/beads/necklace-ainu.js`](public/experience/beads/necklace-ainu.js)、[`public/experience/beads/editor.js`](public/experience/beads/editor.js)、[`public/experience/beads/drag.js`](public/experience/beads/drag.js)、[`public/experience/beads/controls.js`](public/experience/beads/controls.js)、[`public/experience/beads/editor.css`](public/experience/beads/editor.css)）：
  - 对照布鲁克林博物馆阿伊努项链实照重构 `necklaceCurve`，由偏宽圆弧改为顶部圆拱、两侧修长顺直微收至底部主珠的垂挂廓形，并重绘 `ainu-necklace.webp` 与 `ethnic-accessories-family.webp`。
  - 新增 `pinApex`（`AINU_NECKLACE` 默认开启）：锁定时 `yaw` 恒定居于首尾顶心（辅以顶部/底部微型顶点锚点标识）且允许绕俯仰角检视；并在设计页与顶栏工具条提供即时切换开关。
  - 新增画布连续深缩放（`1×`–`12×`，空白处滚轮或 `Ctrl + 滚轮` 以指针为中心缩放、工具栏 `− / % / ＋` 步进、放大后左键平移与更深聚焦倍数）。
- **模型栏目重组、子部件拆分、跨模型动作互通与舞台界面焕新**（[`tools/split-model-parts.mjs`](tools/split-model-parts.mjs)、[`tools/render-split-model-covers.cjs`](tools/render-split-model-covers.cjs)、[`lib/model-catalog.mjs`](lib/model-catalog.mjs)、[`public/assets/catalog.json`](public/assets/catalog.json)、[`server.mjs`](server.mjs)、[`build-public.mjs`](build-public.mjs)、[`public/viewer.js`](public/viewer.js)、[`public/library/recipe-gallery.js`](public/library/recipe-gallery.js)、[`public/library/asset-preview.js`](public/library/asset-preview.js)、[`public/library/library.css`](public/library/library.css)）：
  - 无损拆分并压缩 GLB 子件：从乌克兰套装拆出独立「绑带鞋」（`ukrainian_shoes_001.glb`，入库 `WW-UKR-001-C06`），从摩梭人服饰套装拆出「宽幅织花腰带」（`mosuo_sash_001.glb`，入库 `WW-MOS-001-C04`）并同步从 `mosuo_top_001.glb` 移除腰带网格、重绘 3 套高清封面。
  - 通过幂等迁移脚本将 `WW-GEN-001`「深色鞋履」更名为「圆头鞋」并归入「游戏基础模型（`ww_game_basics`）」，去除 `WW-UKR-001`「（参考照片适配）」后缀。
  - 在 `viewer.js` 为所有标准 22 骨模型接入按骨轨按需共享裁切后的标准动作集（`idle` / `walk` / `sewing` / `handwork` / `sit` / `lie`）并持久化当前动作选择；同时重构模型列表（整套三维与参考原照并置 + 部件网格 / 游戏基础模型网格）与详情页悬浮磨砂动作胶囊、新增「原照对照」并排对比模式。
- **人文机构栏目：90% 尺度单排地平线自动轮播**（[`public/library/institution-horizon.js`](public/library/institution-horizon.js)、[`public/research.js`](public/research.js)、[`public/research.css`](public/research.css)）：
  - 将研究资料「人文机构」馆舍剪影列表缩小至约 90% 尺度并对齐到同一条地平线，构建双倍克隆轨道实现无限无缝自动巡航，同时支持滚轮横移、阈值防误触拖拽、键盘左右键与悬停/聚焦停泊，并预置急加载避免横移白块。
- **验证**：新增 [`tests/beads-necklace-zoom.test.mjs`](tests/beads-necklace-zoom.test.mjs)、[`tests/model-catalog.test.mjs`](tests/model-catalog.test.mjs) 与 [`tests/institution-horizon.test.mjs`](tests/institution-horizon.test.mjs)；完成全部代码检查、测试、静态构建与 Playwright 实机截图验收。

## 2026-12-07 · 实现个人主页手持彝族黄伞动作（手杖式 / 举伞 / 平滑过渡）与袖臂蒙皮联动

- **手持动作编排、解析手臂 IK 与袖臂蒙皮**（[`public/library/umbrella-hold.js`](public/library/umbrella-hold.js)、[`public/library/profile-wardrobe-nodes.js`](public/library/profile-wardrobe-nodes.js)）：
  - 新建 `umbrella-hold.js`，实现 `evaluateUmbrellaPose` 三段式无穿模动作编排：`p = 0` 时右手自然弯曲握住伞把、伞面收拢、伞尖前倾落于右前方地面形成**手杖式**；过渡阶段 `p ∈ (0, 0.48)` 保持伞面合拢向右前方顺滑抬起翻转再逐渐展开伞骨；`p = 1` 时右臂抬起握柄于肩前、微向内倾稳定**撑开举伞**，并随转身叠加轻柔滞后摇摆（`p = 0` 时锁定地面不漂移）。
  - 实现 4 次迭代收敛的二段右臂解析 IK `solveTwoBoneArmIK` 与手部锚点锁定 `applyUmbrellaHoldPose`，配左侧手臂微幅平衡抬势；同步实现 `skinStaticArmMeshesToHost`，将旗袍与民国袄裙的静态 `PreviewArm` / `QipaoSleeve` / `AoqunSleeve` / `AoqunCuff` 网格自动绑定至宿主骨骼，避免举臂时断臂或穿模。
  - 在 `profile-wardrobe-nodes.js` 将伞柄挂载至 `HandR` 手掌握持点 `UmbrellaHandAnchor`，状态切换时不重建节点而是通过 `tick` 在 ~1.05 s 内连续插值开合过渡。
- **手持换装面板与抓拍定格保持**（[`public/library/profile-wardrobe.js`](public/library/profile-wardrobe.js)）：
  - 在「手持」页新增**「手持姿态」**快捷切换（`收起 · 手杖式` / `半开过渡` / `撑开 · 举伞`）并联动 `0.02` 步进「开合过渡」滑杆；同步修正 `tickIdle` 在暂停与头像抓拍冻结期仍维持握伞骨骼姿态。
- **验证**：新增 [`tests/umbrella-hold.test.mjs`](tests/umbrella-hold.test.mjs)；执行 `npm run check`、`npm test`、`npm run build:public` 与 Playwright 四态实机截图验证（手杖式、半开翻转、举伞、旗袍举伞与交互点击过渡）全部通过且 0 报错。

## 2026-12-07 · 确立节点样式收录 SOP、收录澳大利亚博物馆与贝片额带节点、打通全站节点样式个人形象换装

- **确立节点样式与来源收录 SOP**（[`.agents/skills/node-style-ingestion-sop/SKILL.md`](.agents/skills/node-style-ingestion-sop/SKILL.md)、[`AGENTS.md`](AGENTS.md)）：
  - 固化“先检索查重与分析方案、向用户征求确认，再一次性落地实现”的两阶段标准作业程序，涵盖节点样式参数与分组归属、来源站点、人文机构（Logo 与真实建筑地平线剪影）、条目内位置地图、馆藏参考图像与个人主页形象换装接入。
- **新增「贝片额带（Shell forehead band）」参数化节点并并入 `头带与发带` 分组**（[`public/library/shell-forehead-band-model.js`](public/library/shell-forehead-band-model.js)、[`public/library/shell-forehead-band.js`](public/library/shell-forehead-band.js)、[`public/assets/node-styles/manifest.json`](public/assets/node-styles/manifest.json)、[`public/library/asset-preview.js`](public/library/asset-preview.js)、[`tools/render-headband-and-pendant-family-covers.cjs`](tools/render-headband-and-pendant-family-covers.cjs)）：
  - 基于澳大利亚博物馆藏品（藏品号 `E016557`，约 1900 年前采集于北昆士兰库克敦周边），建模 59 枚逐片叠压并贴合 `scalpSurfacePoint` 额弧线的鹦鹉螺珠母贝片，配双股树皮纤维纵向缝线、红褐色内衬与转折缠线及后脑平结，支持实时交互调参（贝片数、尺寸、贝壳弧度/反光与各绳线色彩）与 `.glb`/`.json` 导出。
  - 将 `shell-forehead-band` 并入既有 `headbands` 分组卡片，重绘 `shell-forehead-band-model.webp` 与含 `shell-forehead-band` 的五人偶合集封面 `headbands-family.webp`。
- **收录澳大利亚博物馆官网、机构与馆藏参考图，并落地条目内交互地图组件**（[`public/library/research-presets.js`](public/library/research-presets.js)、[`public/research.js`](public/research.js)、[`public/library/entry-location-map.js`](public/library/entry-location-map.js)、[`public/library/library.css`](public/library/library.css)、[`lib/australian-museum.mjs`](lib/australian-museum.mjs)、[`server.mjs`](server.mjs)、[`build-public.mjs`](build-public.mjs)、[`tools/build-australian-museum-assets.py`](tools/build-australian-museum-assets.py)）：
  - 提取澳大利亚博物馆官网底栏三峰徽标（`am-logo.png`）、建馆 200 周年字标（`am-wordmark.svg`）、馆舍威廉街砂岩翼楼与 Crystal Hall 透明抠图地平线剪影（`australian-museum-skyline.webp`）及官方馆史简介，分别入库研究资料 `websites`（`australian-museum-site`）与 `institutions`（`australian-museum`）。
  - 下载并入库实物参考图 `WW-AM-SHELL-BAND`（`shell-forehead-band.jpg`），双向关联贝片额带节点、澳大利亚博物馆网站/机构与大洋洲澳大利亚区域（`world-036`）。
  - 新建通用 Equal Earth 15°E 条目内定位地图组件 `entry-location-map.js`（复用 `/assets/world-map/world-countries-detail.json` 与城市中心/采集地标记），装配至站点、机构（含悉尼与布鲁克林博物馆、Black Silk Press 坐标）及库图条目页。
- **全站节点样式接入个人主页形象换装，并修复蒙皮与珠链渲染缺陷**（[`public/library/profile-wardrobe-nodes.js`](public/library/profile-wardrobe-nodes.js)、[`public/library/profile-wardrobe.js`](public/library/profile-wardrobe.js)、[`public/library/avatar-jewelry.js`](public/library/avatar-jewelry.js)、[`public/library/leg-warmers.js`](public/library/leg-warmers.js)、[`cloud/accounts.mjs`](cloud/accounts.mjs)）：
  - 在 `PROFILE_NODE_CATALOG` 统一映射全站 22 个节点样式及 `pleated-skirt`，在 `/account.html` 换装面板开放民族盘辫与编发变体、阿都女郎帽、彝族解放帽、贝雷帽、博士帽、海贝头圈、贝片额带、诺斯头环、阿伊努玻璃珠项链/手串、德昂族爱情之眼（艾格拉）、旗袍与民国袄裙、百褶裙节点、腿套与彝族黄伞，并持久化至 `cloud/accounts.mjs`。
  - 修复可视化验证中发现的两个缺陷：`avatar-jewelry.js` 重绘阿伊努变径珠链时 `perBeadScale` 分支引用未定义循环变量 `s` 导致的 `ReferenceError`；以及 `profile-wardrobe-nodes.js` 穿戴 `WardrobePleatedSkirt` 时因同时设置 `SkinnedMesh` 位置缩放与骨骼根变换导致的双重缩放上移至肩颈部的问题（改用单位绑定矩阵并仅变换 `rig.root`）。
- **验证**：新增 [`tests/australian-museum.test.mjs`](tests/australian-museum.test.mjs) 与 [`tests/profile-wardrobe-nodes.test.mjs`](tests/profile-wardrobe-nodes.test.mjs)；`npm run check`、`npm test` 与 `npm run build:public` 全数通过，Playwright 无头浏览器实测图鉴、研究资料与 `/account.html` 换装双搭配均零控制台报错与零坏图。

## 2026-12-07 · 升级个人主页世界地图清新配色与查看/编辑/缩放体验、隶书感小标题及工坊悬停显名

- **世界地图清新配色、双模式分离与滚轮缩放**（`public/library/profile-interests.js`、`public/account.css`）：
  - 基于站内暖纸、青靛、苔青与朱砂色系提纯为清新水彩图鉴版本：浅雾青海面（`#F4F8F6`）、清透豆青未选陆地（`#E2EBE6`）、晴岚靛/浅石青/新竹绿冷青色阶「关注」染色、暖杏陶珊瑚（`#DF876D`）「去过」染色，以及按缩放倍率自适应保持细密清晰的蓝红丝织双色斜纹「均已标记」叠层，并保留自然资源部 1:1 亿原比例尺与清晰国界/十段线；
  - 区分默认**查看模式**（隐藏标记画笔与国别标签删除键，点击国家直接前往对应地域词条）与**编辑模式**（点击 `编辑` 切出「标记关注 / 标记去过」画笔及删除键，点击国家即刻染色并保存，画框随当前画笔色轻提示）；
  - 接入以指针为中心的鼠标滚轮缩放（`1×`–`12×`）、放大后左键拖拽平移（防拖拽误触点击）以及右下角悬浮 `放大 / 缩小 / 复位` 与倍率读数控件。
- **隶书感小标题排印**（`public/account.css`）：定义 `--profile-display-font: Ysabeau, "Wiki RunYuan 45W", "Wiki Ming TC", var(--sans)`，将个人主页「个人收藏」「工坊作品陈列」「感兴趣的主题词」「世界地图」「创建的词条」「修订的词条」以及换装/改密弹窗与子页标题统一为 `font-weight: 400` 隶书感排印。
- **工坊作品陈列完整露图与悬停显名**（`public/account.css`、`public/library/profile-showcase.js`）：修复原 CSS Grid 隐式行高叠加 `overflow: hidden` 导致竖向/高图作品上下裁切的问题，改用 `1:1` 独立定位容器加四周留白与 `object-fit: contain` 完整露出挂件、串珠、色卡与条纹全貌；默认隐藏作品名与类型，仅在 hover / focus-within 时于底部浮现半透明暖纸标题条。
- **验证与上线**：在 `tests/world-map.test.mjs` 新增个人主页地图双模式、清新配色、滚轮缩放、隶书感小标题及工坊悬停显名回归用例；`npm run check`（365 文件通过）、`npm test`（`373/373` 全通过）与 `npm run build:public` 全部通过；浏览器实机核验 0 控制台报错、四类工坊作品完整露出且 hover 显名、查看/编辑模式切换及滚轮缩放复位正常，完成推送与 Cloudflare Pages 部署上线。

## 2026-12-07 · 重构「艾格拉」逐股立体毛线缠绕网格、1:1 比例与灵动摆动 AR 项链

- **重构逐股立体毛线缠绕与 3 股搓捻绒面材质**（`public/experience/aigala/mesh.js`）：
  - 将 `buildRingShellGeometry` 从平滑薄膜壳重构为真正一根根并排紧密缠绕的**圆柱形羊毛线线圈**（`strandCount = 2..12` 股、每段 `6` 边圆管，中心线于十字竹木骨架交角处自动平滑包绕形成斜向凸起包脊），并在顶点色烘焙深层线间缝隙 AO，消除平滑平板感；
  - 将 `getWoolTextures()` 升级为 `256×128` 3 股 Z 捻毛线凹凸高度图、切线空间 `normalMap`（`normalScale: 1.45–1.55`）与低光泽高对比纤维明暗图（`specularIntensity: 0.02`、`sheen: 0.95`），正反面、侧视及细绳均呈现清晰的搓捻羊毛线绒感；同步重导 `public/assets/models/deang_aigala.glb`（`955 KB`）与 `public/assets/node-styles/deang-aigala.json`。
- **修复 AR 项链偏小、跟踪不准与僵硬问题**（`public/experience/aigala/try-on/tracker.js`、`ar-stage.js`、`camera.js`）：
  - 新增 `trackNecklacePose`，改用真实肩宽基准（`0.37 m`）结合三维前后景透视缩短补偿、嘴部与颈窝中心对齐、`roll` 倾角、`yaw` 偏转及左右锁骨挂绳出绳点（`collarL`/`collarR`），并以速度自适应 1-Euro 滤波消除抖动与掉帧闪烁；
  - 在 `ar-stage.js` 将僵硬直线双绳改为 **12 段曲线动态垂坠羊毛挂绳**，接入围绕挂绳顶点的次级胸前摆锤（侧向加速度惯性晃动、颠簸微弹、重心竖直回正、微弱呼吸摆及实时触屏拨动/旋转），顶部工具条补齐 `－ 1.0× ＋`（`0.75×–1.45×`）佩戴缩放微调（`public/experience/aigala/try-on/index.html`、`try-on.css`、`public/experience/aigala/editor.css`）。
- **验证与发布**：`tests/aigala.test.mjs` 新增立体羊毛股数/`normalMap` 校验与 `trackNecklacePose` 1:1 比例/侧身防缩水回归测试；`npm run check`（365 文件通过）、`npm test`（`372/372` 全通过）与 `npm run build:public`（`wiki-31c3706-8721ee6a`，788 条记录）全部通过；浏览器近距特写与 AR 弹窗实机复核 0 控制台/CSP 报错，并完成 `origin/main` 推送与 Cloudflare Pages 部署上线。

## 2026-12-07 · 修复线上管理员主页信息保存后被重置与个人主页世界地图中国地图规范问题

- **修复管理员主页无法保存信息、随即被重置的问题**：
  - 根因定位：线上 Cloudflare D1 数据库 `ww-wiki-accounts` 缺失后增的 `account_preferences` 表（及 `media_annotations` 表），而 `cloud/accounts.mjs` 对 `preferencesRead` / `preferencesWrite` 使用了静默 `try/catch {}`，导致每次修改身份标签、主题词、关注/去过国别或管理员形象装扮（工牌/袖章）均静默写入失败并返回 `200 OK` + 空偏好，`account.js` 随即用空偏好重绘页面造成“刚改完马上被重置”。
  - 修复方案：已在远端 D1 `ww-wiki-accounts` 幂等执行 `cloud/accounts.sql` 建齐 `account_preferences` 与 `media_annotations` 表；在 `cloud/accounts.mjs` 新增 `ensurePreferencesSchema` / `readPreferences` 自动容错补表逻辑，并在真正写入失败时返回 `500` 而不再静默回传空数据覆盖前端；在 `public/account.js` 为所有账户接口显式禁用缓存（`cache: 'no-store'`）、修复 350ms 换装防抖与并发字段保存之间的状态覆盖竞态、仅在用户或视图切换时重拉贡献列表，并显式提示保存错误；在 `build-public.mjs` 将 `account.html` 资源版本号由固定 `profile-20261204-return` 改为 `PUBLIC_VERSION` 并接入 `versionedLibrary`，彻底消除旧脚本缓存。
- **修复个人主页世界地图中国地图规范问题**：
  - 在 `public/library/profile-interests.js` 将自然资源部 1:1 亿世界地图（`world-map.topo.json`）的画布比例尺由被横向拉伸 11.6% 的 `1000×560` 恢复为严格等比原始投影 `1000×625`（中国大陆、台湾岛、海南岛、藏南、阿克赛钦形态无变形），为「克什米尔地区」「英国阿根廷争议地区」补绘中性陆地底色层（`.profile-world-disputed`，消除西部边界白洞），并在地图下方注明自然资源部标准地图服务系统来源说明；
  - 在 `public/account.css` 废除原本几乎不可见的 `rgba(74,84,82,.25) / 0.5` 无缩放保护描边，按国界层级配置 `vector-effect: non-scaling-stroke` 的清晰实线已定国界与南海诸岛十段线（`.rm-world-border-national`）、虚线未定国界/地区界（`.rm-world-border-uncertain` / `.rm-world-border-region`）及停火线样式（`.rm-world-border-ceasefire`）。
- **验证**：在 `tests/cloud-accounts.test.mjs` 新增缺失 `account_preferences` 表自动建表与管理员资料/偏好持久化回归测试，在 `tests/world-map.test.mjs` 新增个人主页自然资源部比例尺、争议地区填充与国界/十段线样式校验；`npm run check`、`npm test` 与 `npm run build:public` 全部通过并部署上线。

## 2026-12-07 · 修正人体底模手部轮廓（流畅带大拇指）、更名「近现代旗袍」并重绘满排节点样式卡片

- **修正人体模型手部轮廓（去除肿大圆团手套，改为上下流畅且带大拇指造型）**：在 `tools/export-profile-granddaughter.gd` 重写 `ProfileAvatarDoll._build_shared_hand`，以与前臂手腕自然衔接的流线掌指轮廓（`rx ≈ 0.039–0.040 m`，不再向两侧鼓出）搭配内前侧平滑过渡的大拇指网格替换旧版宽大 `shared_hand.json` 手套，同步微调 `public/library/garment-patterns-model.js` 中 `attachSmoothUnderbody` 的前臂下端与手腕对齐坐标；通过 Godot 4.7.1 重导 `public/experience/profile-granddaughter.glb` 与 `public/experience/skirt-avatar.glb`（`11403` 顶点），并重绘 `qipao.webp`、`aoqun.webp`、`staff-badge.webp` 与 `armband.webp`。
- **「服装版型」更名「近现代旗袍」**：在 `public/library/asset-preview.js`、`public/library/garment-patterns-page.js` 与 `tests/garment-patterns.test.mjs` 将节点样式大类标题与面包屑统一更名为「近现代旗袍」（保持 `#/asset/node-garment-patterns` 路由兼容）。
- **节点样式全景卡片站满一排人物与样式**：按与「帽子」「发辫」一致的 `1420×352`（4:1）满宽排布规格重绘各组封面：
  - `garment-patterns-family.webp`（`tools/render-garment-pattern-covers.cjs`）：8 位全身模特并排展示全部 4 款旗袍与 4 款民国袄裙配色；
  - `modern-accessories-family.webp`（`tools/render-modern-accessory-covers.cjs`）：5 位半身模特并排展示竖版工牌、横版工牌、红色纯色袖章、藏蓝条带袖章与青碧徽章袖章+工牌组合；
  - `headbands-family.webp`（新增 `tools/render-headband-and-pendant-family-covers.cjs`，在 `asset-preview.js` 接入 `node-headbands`）：4 位模特并排展示 2 层/4 层海贝头圈与青蓝/素白诺斯头环；
  - `ethnic-pendants-family.webp`：6 套德昂族爱情之眼预设横向排满全幅。

## 2026-12-07 · 移除布鲁克林博物馆词条硬编码并改用框式卡片展示动态关联条目

- **解除 `brooklyn-museum` 词条硬编码**：在 [research-presets.js](file:///d:/workspace/W&W%20Wiki/public/library/research-presets.js) 移除写死在博物馆预设中的 `馆藏与阿伊努文物` 小节、`relatedLinks` 超链接与单件馆藏来源条目，使博物馆词条仅保留机构自身的概要与建筑史信息。
- **研究资料收录与关联条目改为动态框式卡片**：
  - 在 [research.js](file:///d:/workspace/W&W%20Wiki/public/research.js) 复用 `regionCardGrid` 与 `recordCard`（[region-entry-cards.js](file:///d:/workspace/W&W%20Wiki/public/library/region-entry-cards.js)），将「本站收录条目」与「关联条目 / 关联服饰图鉴」全面由旧式文字超链接改为带缩略图、标题与分类标识的框式卡片（单国收录直接于卡片标示 `分类 · 国家`，并自动依据 `node.record_id` 反向发现引用馆藏记录的节点样式如「民族配饰 · 项链 / 手串」）。
  - 在 [asset-preview.js](file:///d:/workspace/W&W%20Wiki/public/library/asset-preview.js) 为 `WW-BKM-12-446` 等馆藏条目动态补充「关联节点样式」卡片区块，与节点的「参考对象」卡片双向互通。
- **验证**：更新 [tests/brooklyn-museum.test.mjs](file:///d:/workspace/W&W%20Wiki/tests/brooklyn-museum.test.mjs)，`npm run check`、`npm test`、`npm run build:public` 与 Playwright 实机核验（`#/research/institutions/entries/brooklyn-museum`、`#/asset/WW-BKM-12-446`、`#/research/websites/entries/fourdculture`、`#/research/institutions/entries/china-ich-museum`）全部通过，0 控制台报错、0 断图。

## 2026-12-07 · 重新提取布鲁克林博物馆（BKM）写实实景天际线建筑贴纸

- **写实实景立面重建**：针对先前插画风格建筑图与站内其余人文机构实景抠图贴纸不统一的问题，基于 p3 日景主立面并结合 p2（全幅翼楼比例）与 p4（双柱端亭、檐顶站立雕像队列），使用 `image-generator` 重新生成无标语、无黄牌与路面杂物遮挡的纯天蓝背底写实建筑正立面原图。
- **精细泛洪去背与无泛蓝边缘处理**：重构 [build-brooklyn-museum-assets.py](tools/build-brooklyn-museum-assets.py) 的 `cut_out_sky`，采用四角主色采样 + 外缘与封闭天隙连通域识别 + 2px 边界色彩解混与去蓝边（de-fringe）导出 `public/assets/research/brooklyn-museum/brooklyn-museum-skyline.webp`（`2000 × 720`，宽高比 `2.7778`），同步将 [research-presets.js](public/library/research-presets.js) 中 `brooklyn-museum.facadeWidth` 校准为 `2836`。
- **验证**：`npm run check`、`npm test` 与 `npm run build:public` 全数通过；Playwright 实机截图核验 `#/research/institutions` 与 `#/research/institutions/entries/brooklyn-museum`，实景石材与玻璃入口亭质感自然、边缘在浅纸底上干净无蓝边、字标与天际线底边对齐，0 控制台报错、0 断图。随本次提交推送至 `origin/main`。

## 2026-12-07 · 加宽「工牌」默认挂带并完成「布鲁克林博物馆」词条与馆藏摘抄收尾核验

- **加宽「工牌」默认挂带并重导资产**：
  - 在 `public/library/modern-accessories-model.js` 将 `staffBadgeDefaults.strapWidth` 从 `0.018` 加宽至 `0.028 m`，滑块与构造夹紧区间同步放宽至 `0.012–0.044 m`（构造限幅 `0.010–0.048 m`），并令金属扣件 `LanyardClasp` 半径随 `strapW` 自适应缩放（同步更新 `public/library/profile-wardrobe.js` 个人换装滑块范围）；
  - 重导 `public/assets/models/staff_badge.glb`、`public/assets/node-styles/staff-badge.json`、`public/assets/models/modern_accessories.blend` 及封面 `public/assets/node-styles/staff-badge.webp`、`modern-accessories-family.webp`。
- **接续并完善「布鲁克林博物馆」机构词条与「串绳玻璃珠（12.446）」图像收录**：
  - 保留并核对已采集的 `lib/brooklyn-museum.mjs`、`tools/build-brooklyn-museum-assets.py`、`public/assets/research/brooklyn-museum/*`（天际线建筑透视立面图、官方双圆字标 `SVG/PNG` 及馆藏高清图 `beads-strung-on-cord-12.446.jpg`）、`server.mjs`、`build-public.mjs`、`public/library/image-library.js` 与 `public/library/asset-detail-ui.js`；
  - 在 `lib/brooklyn-museum.mjs` 为 `WW-BKM-12-446` 补全 `culture` 与 `date_text`，将 `source.country` 修正为 `日本`（与馆藏产地及 `regionHref` 一致，使机构页「本站收录条目」正确归类），合并原 `notes` 入 `observations` 首段消除详情页导语重复；
  - 在 `public/library/research-presets.js` 为 `brooklyn-museum` 补充 `nodeRefs: ['#/region/world-840']` 与 2004 年玻璃入口亭设计者（Polshek Partnership / 现 Ennead Architects）说明，移除未经证实的外部旧链；
  - 在 `public/research.js` 为 `.institution-composite` SVG 增加 `preserveAspectRatio="xMidYMax meet"` 使宽幅天际线建筑卡贴合底线；在 `public/library/asset-preview.js` 统一机构面包屑为「人文机构」。
- **测试、构建与实机核验**：
  - 更新 `tests/modern-accessories.test.mjs`（校验默认挂带宽度及宽带网格有限性）并新增 `tests/brooklyn-museum.test.mjs`；
  - 运行 `npm run check`（365 个 JS/MJS 文件通过）、`npm test`（370/370 全部通过，0 失败）与 `npm run build:public`（788 条记录，核对 `dist-public/assets/research/brooklyn-museum/` 与 `worker-data-*.json` 均已包含新增资源与条目）；
  - Playwright 实机截图核验 `#/asset/node-staff-badge`、`#/research/institutions`、`#/research/institutions/entries/brooklyn-museum`、`#/assets?type=images&source=brooklyn-museum` 与 `#/asset/WW-BKM-12-446`，页面渲染、AI 小节标识、图库筛选与图片加载均正常，0 报错、0 断图。随本次提交推送至 `origin/main`。

## 2026-12-07 · 把腾讯文档《2026-针脚与远方》两张子文档的智能表格迁入飞书

- **数据来源**：腾讯文档 `DZUFLSXJrWkxoS2hM`（padId `300000000$eDnfNcrsuOAE`）经 `/dop-api/get/sheet` 读取，服务端快照与页面内部数据模型（`smartsheetAdapter.externalSheetSDK.core.base.blocks`）双向核对一致。文档共 5 张智能表，迁移目标是文末两个子文档的 3 张表。
- **飞书落地（lark-cli 用户身份创建）**：Base「2026-针脚与远方 · 调研采集」（`LQUSbW9oOaFCx3sZ8KRcRZf6nNb`，时区 Asia/Shanghai）
  - 「竞品与参考项目调研」（`tbloaQeWQQKUp6j5`）：14 列、7 条有效记录；主字段「网站/项目名」，保留采集日期（日期）、发布时间、网址、项目简介、开发者等文本列，开发主体 / base / 国别研究 / 内容主题 / 产品形态 / 核心功能 / 参考价值 7 个多选列按源选项名与色序映射为彩色胶囊，「剪藏」为附件列并已上传 12 张原图。
  - 「图书」（`tblPfDENgsxHGHcK`）：仅结构（书名 / 采集日期 / 封面 / 采集深度 3 项单选），源表 6 行全空，未写入记录。
  - 「网站」（`tblFoeROFjJCpjcG`，源表标题为「智能表格1」）：7 列、1 条记录（Kupiškio muziejus 官网，采集日期 2026-12-04，含剪藏截图）；源表「多选」列无任何选项，建为文本列。
  - 「竞品与参考项目调研」与「网站」各加「画册」视图，封面取附件字段并设置可见字段。
- **迁移规则**：仅迁移有内容的行（跳过只填了日期的空行与整表空行）；日期按 Asia/Shanghai 零点写入；附件经 `docimg*.docs.qq.com`（带 Referer）下载后用 `+record-upload-attachment` 上传，保留原文件名。
- **验证**：`lark-cli base +table-list` / `+record-list` 读回核对——竞品表 7 条记录、附件 3/2/1/2/2/1/1 共 12 个；网站表 1 条记录、附件 1 个；图书表 0 条记录、字段与选项齐备。未提交、未推送。

## 2026-12-07 · 创建飞书「W&W 调研采集」表并让导入器识别「类型 · 分类」

- **飞书采集表（由官方 lark-cli 以用户身份创建）**：
  - Base「W&W 调研采集」（`HAPTb4i8Fand9gsWhHLcCHVmnrc`）首表「调研采集」（`tbl6ScnBDFKeFigX`），时区 Asia/Shanghai，字段与站内导入器列名一一对应：标题、记录ID、采集日期（日期）、类型（单选 7 项）、分类（单选 38 项）、标签（多选）、网址（超链接文本）、原文摘录、调研笔记、待核实事项、图片网址、附件。
  - 类型与分类按类型族分配彩色胶囊；因单选字段内「其他」重名，分类选项统一写作「类型 · 分类」，并附字段说明。
  - 视图：默认「表格」、新增「画册」（封面取附件字段）与「按采集日期」（按采集日期升序）。
- **导入器适配**：
  - `lib/page-intake.mjs` 新增 `categoryFor`，接受「类型 · 分类」写法（分隔符支持 · ・ / ／ |），前缀与该行类型不符时报「分类与类型不匹配」，无前缀写法保持原有校验；CSV 与飞书接口共用同一逻辑。
  - `tests/page-intake.test.mjs` 新增前缀分类用例（匹配通过、跨类型前缀拒绝、类型内非法分类拒绝）。
- **验证**：`npm run check`（361 个 JS/MJS 文件通过）、`npm test`（368/368 全部通过，0 失败）；飞书字段与视图经 `lark-cli base +field-list` / `+view-list` 读回核对。
- **限制**：站内「读取飞书新数据」仍需服务端配置 `WIKI_FEISHU_APP_ID` / `WIKI_FEISHU_APP_SECRET` 且该应用被加为该表协作者；本次仅用 CLI 的用户授权建表，未把任何凭据写入仓库或服务端。飞书附件不会自动搬运，PDF 不自动解析。未提交、未推送。

## 2026-12-07 · 修正旗袍与摩梭上衣为圆弧元宝领、接入格纹生成器与格纹图鉴并部署上线

- **旗袍、民国袄裙与摩梭上衣领口全面改为圆弧「元宝领」**：
  - 废除旧版平顶直切缺口式“牧师领”造型：在 `public/library/garment-patterns-model.js` 将 `buildMandarinCollar` 重构为 `yuanbaoCollarPoint` + `buildYuanbaoCollar`（64 段周向 × 8 行细网格），前领左右端采用四分之一椭圆平滑下弧收口至喉部对接点，配连续圆弧领缘滚边与底滚边，并同步微调大襟领口盘扣坐标与「元宝领高度」参数标注（`public/library/garment-patterns-page.js`）；重导 `qipao.glb`、`aoqun.glb`、`qipao.json`、`aoqun.json` 及透明底封面 `qipao.webp`、`aoqun.webp`、`garment-patterns-family.webp`（同步在 `tools/render-garment-pattern-covers.cjs` 补充 `playwright` 回退加载）。
  - 同步升级 `tools/refine-mosuo-neckline.gd`，使摩梭上衣领口采用同款前中圆弧下收的对称元宝领曲线（去除旧版前中竖向白条），通过 Godot 4.7.1 无头重建并经 `tools/patch-mosuo-neckline.mjs` 写回 `mosuo_top_001.glb`、`mosuo_ensemble.glb`、`mosuo_top_001.tscn`、`mosuo_ensemble.tscn`，重新渲染 `mosuo_top_001-cover.png` 与 `mosuo_ensemble-cover.png`。
- **接入 Qoder 格纹生成器与格纹图鉴（剔除钩织模块）**：
  - 将 Qoder 独立色织工坊的格纹生成与格纹库核心模块接入 `public/experience/plaid/`（含经纬条带直编、1/1 平纹 / 2/2 斜纹 / 2×2 方平、格子单元编辑器、上机图解与 PNG/SVG/JSON/OXS/WIF/TXT 导出、平铺/物件/WebGL 3D 棉布·羊毛·丝绸垂坠预览，以及含 16 种结构模板、苏格兰 Clan 登记与 6 组工坊配色的「格纹图鉴」）。
  - 彻底剔除所有 `crochet*` 钩织源码、钩织图解配置与拼布/钩织标签页，顶栏仅保留「格纹」与「格纹图鉴」入口；清除全部内联 `style=` 属性以严格遵守全站 `style-src 'self'` CSP；在 `public/experience/desktop.js`、`public/library/navigation-sections.js` 与 `public/library/line-icons.js` 注册 `#/experience/plaid` 工坊卡片、导航项与 `sandbox` 权限（含 `allow-forms` 与弹窗直接关闭事件）。
- **验证与上线**：
  - 在 `tests/garment-patterns.test.mjs` 新增旗袍/民国袄裙元宝领前中下凹几何回归断言，新增 `tests/plaid-experience.test.mjs` 校验格纹生成器、16 套模板、Clan 配方、无钩织文件、CSP 零内联样式及导航路由；
  - `npm run check`（358 个 JS/MJS 文件通过）、`npm test`（366/366 全部通过，0 失败）与 `npm run build:public` 全部通过；
  - 浏览器实机核验 `#/asset/node-qipao`（圆弧元宝领与「元宝领高度」控件）、摩梭上衣与套装新封面、`#/experience/plaid`（经纬编辑、格纹图鉴载入/关闭、导出弹窗开关、3D 垂坠预览、无钩织界面）均为 0 控制台报错、0 CSP 违规。

## 2026-12-07 · 加大「工牌」尺寸、应用全站主题撞色并联动管理员实时头像

- **增大工牌几何尺幅与采用全站主题撞色**：在 `public/library/modern-accessories-model.js` 将工牌默认卡面放大至竖版 `0.118 × 0.166 m` / 横版 `0.164 × 0.112 m`（同步缩放护套厚度、金属扣环尺寸并将挂绳默认垂长调为 `0.25 m`，`badgeScale` 范围扩展至 `0.75–1.50×`）；色卡与默认方案改为全站主题撞色搭配——靛蓝挂绳 `#3936a5`、青碧卡套 `#247d72`、茜红卡头斜切块 `#bb4e59`、暖金扣件 `#e8c468` 及底栏双色条 `#247d72`/`#39b8a6` 配合暖纸卡面 `#faf9f2`（卡片内部自动按主色选配异色块，避免白色色点隐没背景并将次浅卡套色调整为 `#d6e3dc`）。
- **接入管理员实时头像同步**：在 `buildStaffBadge` 为卡面纹理新增 `avatarUrl` 异步载入（中心裁剪圆角填充、`tex.needsUpdate = true` 与 `onTextureUpdate` 回调及纹理释放防抖保护），默认回退为全站同源人物半身剪影并挂载 `root.userData.updateBadgeAvatar`；在 `public/library/profile-wardrobe.js` 将 `adminUser?.avatar` 纳入 `nextBadgeKey` 变更检测并传入工牌构造器（在 `account.html` 更换管理员头像后小人胸前工牌随之实时刷新）；在 `public/library/modern-accessories-page.js`（`#/asset/node-staff-badge`）通过 `/api/auth/session` 读取当前管理员会话头像并在窗口聚焦/切回可见时自动重绘。
- **重烘与验证**：同步更新 `tools/render-modern-accessory-covers.cjs` 与 `tests/modern-accessories.test.mjs`，重新导出 `staff_badge.glb`、`staff-badge.json`、`modern_accessories.blend` 及封面 `staff-badge.webp`、`modern-accessories-family.webp`；Playwright 实机核查竖版/横版布局、模拟管理员头像会话动态替换与 `#/assets?type=nodes` 均控制台零报错；`npm run check`（357 个 JS/MJS 文件通过）、`npm test`（363/363 全部通过，0 失败）与 `npm run build:public`（`wiki-ff78643-9f70cbf2`）全部通过。本轮未提交、未推送。

## 2026-12-06 · 优化「现代配饰」工牌与袖章界面控件细节及默认参数

- **调整袖章默认宽幅与款式**：在 `public/library/modern-accessories-model.js` 与 `public/library/profile-wardrobe.js` 将袖章默认式样调整为红色纯色款（`style: 'plain'`、`#b3322e`）、默认宽幅增至 `0.130 m`（调节范围扩展至 `0.065–0.180 m`），同步更新 `tools/render-modern-accessory-covers.cjs` 渲染默认加宽红色纯色袖章，并重新导出 `armband.glb`、`armband.json`、`modern_accessories.blend` 及封面 `armband.webp`、`modern-accessories-family.webp`。
- **统一重构工牌/袖章交互控件与页眉**：
  - 移除页眉冗长说明文字，在 `<h1>` 标题旁添加胶囊徽标「管理员only」（`.modern-acc-admin-pill`）；
  - 将原 3 个独立下载文字链接归一收拢为右侧圆形「下载」图标下拉菜单（`.modern-acc-download-circle`，含悬停/展开白色高对比图标与 `.glb` / `.json` / `.blend` 三项下载）；
  - 将单选控件改造成三段/两段式方框切换开关（`.modern-acc-switch` / `.modern-acc-seg`）；
  - 去除全部色卡圆点描边（改为无边框纯色圆，激活态以中心反差小圆点标识）并与左侧标签、右侧自选色块及下方滑块轨道严格左对齐；
  - 滑块改用无圆柄极简细长条竖块游标（`.modern-acc-controls input[type="range"]`）。
- **验证**：Playwright 实机核查 `#/asset/node-armband`（含圆形下载菜单展开态）、`#/asset/node-staff-badge` 与 `#/assets?type=nodes` 均零控制台报错且视觉细节逐项确认；`npm run check`（344 个 JS/MJS 文件通过）、`npm test`（362/362 通过，0 失败）与 `npm run build:public`（`wiki-ff78643-9f70cbf2`，初次瞬时未解析重跑通过）均通过。本轮未提交、未推送。

## 2026-12-06 · 恢复「现代配饰」全身下身展示并消除预览留白断层

- **切换全身完整底模**：`public/library/modern-accessories-page.js`、`tools/render-modern-accessory-covers.cjs` 与 `tools/build-modern-accessories.py` 由无裙短上衣的 `public/experience/skirt-avatar.glb` 切换回携带平滑肩袖与完整腰带长裙（`WaistRibbon`、`LongSkirt`、`HemRibbon` 及鞋袜）的 `/experience/profile-granddaughter.glb`（`public/experience/skirt-preview.js` 继续保留使用 `skirt-avatar.glb`）。
- **避免内层穿模与重烘封面**：在三维视图与封面脚本中自动隐藏内部占位腿部（`PreviewThigh`）与闭眼节点（`ClosedEye`）；重跑 `tools/build-modern-accessories.py` 更新 `public/assets/models/modern_accessories.blend`，并重跑 `tools/render-modern-accessory-covers.cjs` 刷新 `staff-badge.webp`、`armband.webp` 与 `modern-accessories-family.webp`，封面与详情页底部均可完整呈现绿色腰带与下裙衔接。
- **验证**：Playwright 实机核查 `#/asset/node-armband`、`#/asset/node-staff-badge` 与 `#/assets?type=nodes` 均控制台零报错且画面下身衔接完整；`npm run check`（344 个 JS/MJS 文件通过）、`npm test`（362/362 通过，含初跑 `tests/aigala.test.mjs` 偶发阈值抖动后复跑全过）与 `npm run build:public`（`wiki-64f00d8-9f70cbf2`）均通过。本轮未提交、未推送。

## 2026-12-06 · 平滑 `VolumeDoll` 肩部与袖笼连接曲线并同步更新全身底模与「现代配饰」

- **消除肩臂连接凹陷**：在 `tools/export-profile-granddaughter.gd` 新增 `SmoothGarmentShell`（继承 `res://components/simple_garment.gd`），重构 `TailoredShell` 躯干上部与衣袖肩部截面环列（单调递变外缘斜率，在 `y=1.78–1.86` 填平肩袖交界凹槽并将袖笼根部圆顺收进肩线），保留原有胸前花朵/纽扣贴合厚度与 `arm_weights` 蒙皮权重；同时在脚本内增加 `--skirt-avatar` 静态顶点色烘焙导出分支（将 `Color` 正确经 `.srgb_to_linear()` 写入 `COLOR_0`），通过 Godot 4.7.1 无头导出更新 `public/experience/profile-granddaughter.glb` 与 `public/experience/skirt-avatar.glb`（`19103` 顶点，保留游戏仓库原脚本未改）。
- **同步袖章贴合截面与重烘资产/封面**：更新 `public/library/modern-accessories-model.js` 中 `SKIRT_AVATAR_ARM` 采样截面使其紧密贴合平滑后的上臂衣袖；重跑 `tools/export-modern-accessories.mjs`、`tools/build-modern-accessories.py`、`tools/render-modern-accessory-covers.cjs` 与 `tools/render-worn-hat-covers.cjs`，刷新 `staff_badge.glb`、`armband.glb`、`modern_accessories.blend` 及 `staff-badge.webp`、`armband.webp`、`modern-accessories-family.webp` 封面。
- **验证**：Playwright 实机核查 `#/asset/node-armband`、`#/experience/skirt`（含「坐姿」形变切换）与 `#/assets?type=nodes` 均控制台零报错且肩臂过渡平滑无凹陷；`npm run check`（344 个 JS/MJS 文件通过）、`npm test`（362/362 全部通过，0 失败）与 `npm run build:public`（`wiki-64f00d8-9f70cbf2`）全部通过。本轮未提交、未推送。

## 2026-12-06 · 统一「节点样式」画廊卡片行高并修复「彝族黄伞」首页预览

- **统一「节点样式」画廊卡片行高**：更新 `public/library/site-navigation.css` 中 `.ap-card-grid.ap-filter-results > .ap-kind-nodes` 规则，将节点样式列表所有卡片图片容器统一为与「发辫」「帽子」一致的行高（`height: clamp(6rem, 23vw, 11.5rem)`，`box-sizing: border-box`，桌面端统一为 `184px` 图片框 / `210px` 卡片总高），图片采用 `object-fit: contain` 自适应居中等比缩放，并同步调整「半身裙」横向长图在统一行高下的滚动画幅，消除「头带与发带」「现代配饰」「民族挂件」「服装版型」「彝族黄伞」「腿套」等卡片高度参差问题（次级子页与详情页底部条带保持原样不受影响）。
- **修复「彝族黄伞」首页预览（`public/assets/node-styles/yi-yellow-umbrella.webp`）**：旧预览因俯视相机角度（`z=2.6`）导致对侧扇面花边高出近侧伞缘，产生“双层伞”错觉且竹骨遮挡。现直接基于权威三维几何模块 `public/library/umbrella-model.js` 在伞缘下方视角（`y=1.30`, `z=4.95`, 仰视中心 `y=1.03`）重新渲染为单层清透透明底 `720×720` RGBA WebP，完整呈现单层明黄油布伞面、清晰竹质伞骨与木质撑骨；同步校准 `tools/build-yi-umbrella.py` 相机机位与 `Standard` 色彩视图。
- **验证**：Playwright 实机测量桌面端（`1440×1000`）9 张节点样式卡片均严格对齐为 `184px` 图片框高 / `210px` 卡片高、移动端（`390×844`）对齐为 `96px` / `122px`、`node-hats` / `node-garment-patterns` 子页保持未变并目视核查无裁切变形；`npm run check`（344 个 JS/MJS 文件通过）、`npm test`（362/362 全部通过，0 失败）与 `npm run build:public`（`wiki-64f00d8-9f70cbf2`）全部通过。本轮未提交、未推送。

## 2026-12-06 · 新增「服装版型」节点样式（旗袍与民国袄裙提取版型及程序化织锦碎花贴图）

- **7 组无缝丝绸与织锦提花布料贴图**：新增 `tools/generate-garment-fabrics.cjs`，在 `public/assets/node-styles/fabrics/` 生成 `512×512` 丝绸/提花平铺无缝 WebP 贴图：`qipao-floral-red.webp`（朱红散点碎花绉绸）、`aoqun-brocade-apricot.webp`（杏黄织锦云花缎）、`aoqun-brocade-ivory.webp`（米白暗花织锦缎）、`aoqun-brocade-royal.webp`（宝蓝凤尾牡丹织锦）、`aoqun-brocade-ginger.webp`（姜黄横纹暗花锦）、`aoqun-skirt-black-jacquard.webp`（玄黑提花花卉裙襕）与 `aoqun-skirt-silver-stripe.webp`（银灰竖纹提花缎）。
- **旗袍与民国袄裙参数化提取版型模型**：新增 `public/library/garment-patterns-model.js` 与交互编辑页 `public/library/garment-patterns-page.js`，贴合流畅底模 `public/experience/profile-granddaughter.glb`（配套 `attachSmoothUnderbody` 平滑裸臂无缝衔接 `Mitten` 手腕）实现：
  - **旗袍（`qipao`）**：平肩连袖、双壁立领、右衽圆弧大襟滚边、立体盘扣、左右开衩与包络裙身；内置朱红散花、黛青碎花、松烟墨花、月白暗锦 4 套配色方案，支持更换布料图案、主色/滚边/盘扣染底与立领/袖长/收腰/裙长/开衩/下摆微喇/图案密度调节（支持光泽保留重染色着色器）。
  - **民国袄裙（`aoqun`）**：平肩连袖七分倒大袖（含撞色里衬及蕾丝/镶滚缘饰切换）、圆弧下摆短袄、立领斜襟盘扣与高腰及踝提花筒裙（底边映射花卉裙襕）；完整复刻杏黄织锦+黑提花裙、米白织锦+银灰条纹裙、宝蓝凤尾牡丹+黑提花裙、姜黄横纹锦+黑提花裙 4 款参考图鉴配色并开放自由裁剪参数。
- **图鉴分组与资产管线**：在 `public/assets/node-styles/manifest.json` 与 `public/library/asset-preview.js` 新增「服装版型」（`node-garment-patterns`）大类卡片及路由；新增 `tools/export-garment-patterns.mjs`、`tools/build-republican-garments.py` 与 `tools/render-garment-pattern-covers.cjs`，导出 `qipao.glb`、`aoqun.glb`、`republican_garments.blend`（纳入 `build-public.mjs` 构建产物）、配方 JSON 及 `qipao.webp`、`aoqun.webp`、`garment-patterns-family.webp` 封面。
- **验证**：新增 `tests/garment-patterns.test.mjs`；`npm run check`（344 个 JS/MJS 文件通过）、`npm test`（362/362 全部通过，0 失败）、`npm run build:public`（787 条记录、1 条已核准问答、36 个模型）及 Playwright 全套配色页面与封面图视觉核查均通过（0 控制台报错）。本轮未提交、未推送。

## 2026-12-07 · 升级「艾格拉」毛线质感、前后双球撞色、精简参数栏并新增 AR 试戴（项链/手拎）

- **毛线质感与粗细解耦**：在 `public/experience/aigala/mesh.js` 为同心绕线、捆绳与流苏生成程序化无缝股捻毛线凹凸/明暗 `DataTexture` 并改为哑光 `MeshPhysicalMaterial`（`roughness: 0.96–0.98`、`specularIntensity: 0.04`、柔和织物 `sheen`），加深绕线股纹凹凸与折缝阴影，消除塑料光泽；将粗毛线绒球线径（`yarnThickness`）与球径彻底解耦并在工坊/挂链节点面板开放独立参数（`0.10–0.45 cm`），调大球径仅增加毛束根数。
- **前后双球撞色与界面精简**：在 `public/experience/aigala/model.js`、`mesh.js` 与 `editor.js` 新增 `POMPOM_ARRANGEMENTS.paired`（`前后双球撞色`）、背面色板 `backColors` 及一键「前后对调」/ 同步下垂节点支持；移除 `"竹暖"` 背景并精简解释文字，采用更细 `2px` 滑轨配 `8px` 小圆柄及紧凑行距（[editor.css](file:///d:/workspace/W&W%20Wiki/public/experience/aigala/editor.css)）。
- **新增 AR 实景互动试戴（`/experience/aigala/try-on/`）**：新增 `tracker.js`、`ar-stage.js`、`camera.js`、`index.html` 与 `try-on.css`，整合 MediaPipe `PoseLandmarker` 与 `HandLandmarker`（并在 `server.mjs` 与 `build-public.mjs` 为独立 AR 页面启用 `'wasm-unsafe-eval'` CSP），支持「当项链戴」（V 形颈绳挂至胸前并随晃动摆动）、「手捏拎起」（拇指与食指捏合滞回识别，带动摆动、捻绳扭转及自动回正）与「自动」无缝切换，工坊底栏/侧栏及详情页均可一键唤起。
- **验证**：重导 `deang_aigala.glb` 与 `deang-aigala.json`；`tests/aigala.test.mjs` 新增哑光毛线质感、绒球线径解耦、前后双球网格与 AR 跟踪回归用例；`npm run check`（361 文件通过）、`npm test`（367/367 全通过）与 `npm run build:public` 全部通过；浏览器实机核查 `#/experience/aigala` 与 `/experience/aigala/try-on/` 均零控制台/CSP 报错。

## 2026-12-06 · 升级「艾格拉」挂件编辑器为全屏竖排工坊、隶书感排印与挂绳自动散开并上线

- **挂绳未取模扭转与自动散开回正**：移除 `public/experience/aigala/physics.js` 顶挂绳与下垂支链扭矩计算中的 `2π` 取模截断，改用连续累积扭转角（`MAX_CORD_TWIST = 8π`）搭配强化回弹系数与扭转圈数遥测（`cordTwist` / `cordTurns`），使多圈拧紧的挂绳在松手或停止驱动后自然散开回正至 `0°`；同步在 `public/experience/aigala/mesh.js` 将顶绳升级为 `24` 段 / `16` 采样点动态收缩双股螺旋管，`preview.js` 增加轻拨脉冲并暴露 `cordTurns`。
- **隶书感条目标题字体接入**：在 `public/experience/aigala/preview.js` 导出 CSP 合规的 `ensureRunYuanFont()`（复用站内 `article-reading` 字体声明），于 `editor.js` 与 `public/library/ethnic-pendants-page.js` 初始化时按需加载，并将 `public/experience/aigala/editor.css` 与详情页全部标题、抽屉标题及作品名从 `var(--serif)` 替换为 `Ysabeau, "Wiki RunYuan 45W", "Wiki Ming TC", var(--sans)`（`font-weight: 400`），同步覆盖 `.xp input` 特异性以去除标题输入框底框。
- **全屏无框工坊与竖排单色线条 icon 书签栏**：对照百褶裙工坊规范重构 `#/experience/aigala` 交互布局——全视口无边框三维/节点图画布、悬浮半透明 `.xp-hud`、左上角悬浮无框作品名与结构/物理读数（`.ag-caption`）、右侧竖排五色标记单色线条 icon 书签轨与操作键（`.ag-rail`）联动可收起纸墨抽屉（`.ag-drawer`，默认收起、支持 `Escape` 与底部粘滞「存入素材柜 + 导出弹出菜单」），以及底部居中悬浮工具栏（新增「拧绳」一键测试自动散开回正）。
- **验证与上线**：`tests/aigala.test.mjs` 新增多圈拧绳自动散开回正物理回归用例；`npm run check`（344 文件通过）、`npm test`（362/362 全通过）与 `npm run build:public`（`wiki-ff78643-9f70cbf2`）全部通过；浏览器实机验收确认零控制台/CSP 报错、「拧绳」由 `386° (1.1 圈)` 自动回正至约 `1°`；已通过 `wrangler pages deploy dist-public` 部署上线至 Cloudflare Pages（`https://a10f79c7.ww-wiki.pages.dev` / `https://ww-wiki.fluorescentmice.fun/#/experience/aigala`）。

## 2026-12-06 · 德昂族爱情之眼「艾格拉」民族挂件节点样式、参数化物理引擎与工坊编辑器

- **节点化参数模型与 6 套德昂族实物预设**：新增 `public/experience/aigala/model.js`（`schema: "ww-ethnic-pendant"`, `version: 1`），围绕竹木骨架（4 十字 / 6 六角 / 8 八角及双层错位）、由内向外同心绕线色带节点、角点毛绒球（支持 `表面植绒` `flocked` 与 `粗毛线捆剪` `yarn` 双工艺）、顶部悬绳与可自由编排的下垂分支节点链（编绳段 `cord`、串珠段 `beads`、绒球 `pompom`、子菱形 `miniEye`、流苏 `tassel`），内置三台山经典彩珠双穗、暖橙茶阳编绳双球、艾格拉绛红青翠单穗、彩球簇垂山花七彩、阿婆织锦红蓝古韵双层与乌黑茶山墨红织纹 6 套预设，支持严格校验、V 叉挂点布局计算与独立 SVG 矢量节点图导出。
- **修复节点图挂点对齐与升级双工艺绒球**：修正 `computeAigalaLayout` / `exportAigalaSvg` 与 `physics.js` 中多分支顶挂点与坐标基准，使双股挂链从底绒球中心自然倒 V 分叉并补齐节点间连绳；重写 `mesh.js` 中 `buildPompomObject`，消除旧二十面体硬棱，区分实现高细分天鹅绒柔罩「表面植绒」与暗芯放射状 96 束手剪毛线「粗毛线捆剪」两种三维质感，并在工坊「绒球/挂链」面板与节点详情页开放实时切换。
- **多级挂件链接物理引擎与三维预览**：新增 `public/experience/aigala/physics.js`、`mesh.js` 与 `preview.js`。顶悬轴旋转驱动主菱形通过悬绳扭转弹簧与空气阻力产生扭转滞后和复摆，下垂多分支通过世界空间 Verlet/PBD 约束链、分支间球体软碰撞、链路扭转滞后及流苏离心张角实时求解；支持单指水平拖拨惯性旋摆、轻点轻拨脉冲、恒速角速度滑块（-360°/s 至 +360°/s）、疾转/往复摆/微风测试以及纯 JS 二进制 glTF 2.0（`.glb`）导出。
- **「民族挂件」节点样式与工坊「爱情之眼挂件编辑器」**：在 `manifest.json` 与 `asset-preview.js` 增设 `ethnic-pendants`（`民族挂件`）分组及 `deang-aigala` 详情页（`public/library/ethnic-pendants-page.js`，含 `data-ai-section="node-deang-aigala:notes"`）；在工坊新增 `#/experience/aigala`（`public/experience/aigala/editor.js` / `editor.css`），连通素材柜保存/重开/缩略图（`work-thumbnails.js`）、个人主页陈列（`profile-showcase.js`）及全站导航检索（`navigation-sections.js`）；新增 `tools/export-ethnic-pendants.mjs` 与 `tools/render-ethnic-pendant-covers.py` 生成 `public/assets/models/deang_aigala.glb`、`public/assets/node-styles/deang-aigala.json` 及透明底 WebP 封面/图标。
- **验证**：新增 `tests/aigala.test.mjs` 覆盖 6 套预设往返校验、4/6/8 臂与双层网格生成、GLB 导出、多级角速度物理（静止平衡、正反角速度扭转滞后、流苏离心张开、分支碰撞、脉冲回稳）及节点样式整合；运行 `npm run check`（340 个 JS/MJS 文件通过）、`npm test`（359/359 全部通过）与 `npm run build:public`（`wiki-ac6789c-cfe9b476`）全部通过。

## 2026-12-05 · 世界日历全球化年/月视图、Zotero 77 册书目语义化重编与三册藏书精拆

- **世界日历全球卡头、年视图与非遗档案节庆入库**：为 1–12 月绘制 12 张互不相同、放眼全球的黑色细线纯色填充伪 SVG 风格月历卡头（`public/assets/calendar/banner-01.webp`–`banner-12.webp` 及 `banner-10.svg`），纳入 `build-public.mjs` 静态构建；初次进入 `#/research/calendar` 展示 3×4 年视图总览，月历内支持返回年视图；从站内 UNESCO 非遗名录档案提取并建立 19 项世界节庆条目（含帕斯托狂欢节、苏罗瓦、班什狂欢节、巴塞尔狂欢节、法雅节、诺鲁孜、孟加拉新年、奔马节、跳魔舞、江陵端午祭、比利牛斯夏至火节、那达慕、那智火祭、鹿特丹夏日狂欢节、丘蒂约斯节、梅斯克尔节、圣帕乔节、排灯节与贾卡努节），扩充复活节偏移（`easter-offset`）与年表（`yearly-table`）规则，词条页自动联动 UNESCO 馆藏实拍图；彻底清除日历中废弃的 `var(--serif)` 衬线字体并取消节日名称的白底胶囊框，改用直接贴合插画的编辑部排印与紧凑弹出式年份选择器（`‹ 2026 年 ▾ ›`）。
- **全面自查与 Zotero 77 册书目彻底重编（废除 `-ZOT-` 与随机键）**：在 `public/library/book-identifiers.js` 建立全部 77 条旧 Zotero 随机键的向下兼容映射表 `LEGACY_BOOK_IDS`（同时兼容 `WW-BIB-ZOT-<KEY>` 与 `WW-BIB-<KEY>`），赋予全部 77 册书目与原生书目一致的语义化馆藏编号（`WW-BIB-<题名缩写>[-<年份>]`），备份并同步迁移 `data/records.json`、`book-bibliography.json`、`book-ocr.json`、`book-scan-index.json` 及全部 8 处代码/规范/测试引用，补齐 30 册缺失出版年与 25 册出版社/ISBN 备注，保留全部既有媒体原路径。
- **按书分片识读器升级与三本 Zotero 藏书高质量精拆**：升级 `public/library/book-scans.js` 优先按需加载 `/library/research/book-scans/<BOOK_ID>.json`（兼容旧 `book-ocr.json` 回退），支持章节标题、实拍/文物图注与主色板展示，并在 `build-public.mjs` 避免分片目录双倍复制；新增 `tools/extract-epub-book.py`、`tools/ocr-pdf-winrt.ps1` 与 `tools/build-buyi-monograph.py`，高质量完成三册藏书原文与插图拆解：
  1. `WW-BIB-GDRDRCSH-2020`《古代人的日常生活》（2020）：拆解为 67 篇独立主题短文与 48 幅附博物馆实录原图注插图（含序言摘录与节庆索引）。
  2. `WW-BIB-DC-FORD-2021` *Dress Codes: How the Laws of Fashion Made History*（2021）：拆解 30 章正文与 49 幅历史服饰图版（含 21 幅彩色插页图版，全部保留原著学术图注与出版简介/引言摘录）。
  3. `WW-BIB-GZSSMZ-BYZ-1983`《贵州少数民族服饰资料（布依族）》（贵州人民出版社，1983）：逐页核校版权页书影（纠正旧著录 1980 年误记为 1983 年 2 月第 1 版，书号 `8115·929`）与《出版说明》，视觉逐幅精拆并裁切全部 16 幅手绘布依族彩图（乔德珑、余碧芳、陈慎恪绘，逐幅著录头饰、衣袖纹样、围腰裙裤与主色板并关联 `#/ethnic/ethnic-09` 与 `#/region/520000`）。
- 验证：`npm run check`（332 文件通过）、`npm test`（355/355 全通过，含新增 77 册书目无 `-ZOT-` 校验与三册精拆完整性测试）、`npm run build:public` 构建通过，并在本地预览浏览器核验世界日历年/月视图及精拆书目详情页。

## 2026-12-05 · 全站底模统一换装、拉萨服与发型/帽饰/现代配饰三维重构及来源摘录内容更新

- **全站小人底模统一切换为流畅版 `VolumeDoll`**：更新 `tools/export-profile-granddaughter.gd` 并通过 Godot 4.7.1 无头导出完整 22 骨骼绑定、含 `idle` / `walk` / `sewing` 动画、`PreviewThigh` 连贯大腿与 `HeadwearSlot` 锚点的流畅 `public/experience/profile-granddaughter.glb`（与百褶裙编辑器 `skirt-avatar.glb` 同源），同步改造 `avatar-appearance.js`、`avatar-jewelry.js`、`ribbon-contact.js`、`profile-wardrobe.js`、`avatar-outfit.js`、`model-toolbar.js`、`braid-renderer.js`、`shell-band.js`、`norse-band.js`、`leg-warmers.js` 与 `viewer.js` 默认底模；更新 `tools/build-lhasa-outfits.py` 与 `public/experience/character-idle.js`，基于新流畅底模重烘 5 套拉萨服（同步更新掌心 AR 底模 `lhasa_ensemble.glb`），并重截更新 4 张发辫画册缩略图（`320×320` WebP）。
- **拉萨服（博拉）与帽饰、发辫、阵列细辫三维与物理修复**：重制 `tools/build-lhasa-bola.py` 消除袖口外鼓、肩袖脱节、翻领单层破面、领口间隙及黑色宽檐毡帽偏心悬空问题；新增 `public/library/scalp-surface.js`，重构 `braid-placement.js`、`shell-band-model.js`、`braid-assembly.js`、`braid-catalog.js` 与 `braid-motion.js`，消除帽饰与发带/发辫悬浮并加入人体与服饰包络碰撞避让；将 `array` 阵列细辫重构为自然贴合发旋分区走向、带层次下垂与可选束扎的无穿模完整发型；校准 `tools/render-worn-hat-covers.cjs` 并刷新 `beret`、`doctorate`、`yi-adu-hat`、`yi-liberation-cap-plain` 与 `hats-family` 封面图。
- **新增节点样式大类「现代配饰」与管理员专属换装加成**：新增参数化节点模型 `public/library/modern-accessories-model.js`、`public/library/modern-accessories-page.js`、导出脚本 `tools/export-modern-accessories.mjs`、Blender 装配脚本 `tools/build-modern-accessories.py` 及封面渲染脚本 `tools/render-modern-accessory-covers.cjs`，提供**工牌**（竖版/横版卡套、挂绳/卡套/卡面/扣件多色、挂绳长宽、缩放仰角、胸前余量及转身摆动物理）与**袖章**（左臂/右臂/双臂、双条纹/徽章款/纯色款、底色与饰边色、佩戴高度/宽幅/厚度/松量），展示与封面底模统一贴合 `VolumeDoll` / `skirt-avatar.glb`；接入 `public/assets/node-styles/manifest.json`、`asset-preview.js` 与个人主页换装（`cloud/accounts.mjs`、`lib/accounts.mjs`、`profile-wardrobe.js`、`account.js`），前后端严格校验仅 `role === 'admin'` 可保存和显示（满足 CSP `style-src 'self'` 策略）。
- **民族、省份、书目与研究预设来源摘录重编**：扩展 `public/library/knowledge-base.js`、`library.css` 与 `metadata/handbook.html`，新增带署名与原文引用的 `clothingExcerpts` 原文摘录卡片与全站唯一 `data-ai-section` 一级容器；基于本地 `china-catalog.json`、`book-ocr.json`、`data/liangshan-yi/ocr.txt` 与研究资料重编 `ethnic-a.json`、`ethnic-b.json`（29 个民族）、`provinces.json`（23 个省区市）、`book-bibliography.json`（校勘 16 条序言摘录并基于真实目录与书目事实改写 15 条内容简介，新增 `WW-BIB-QFFXHELU`、`WW-BIB-HY6CZCTA`、`WW-BIB-NJSKSH93` 原文序言摘录）及 `fourdculture-lithuania.mjs`、`fourdculture-europe.mjs`、`research-presets.js`（去除 AI 元叙事套话）。
- **验证**：`npm run check` 通过（334 个 JS/MJS 文件）；`npm test` 355 项单元测试全部通过（0 失败，包含新增 `tests/modern-accessories.test.mjs`）；`npm run build:public` 构建通过（787 条记录、1 条已核准问答、33 个模型）；Playwright 实机校验各节点页、现代配饰、发辫缩略图及骨骼配饰装配均无控制台错误。`data/records.json`、`public/media/` 及游戏仓库 `D:/workspace/weave-and-wander` 未做任何修改。本轮未提交、未推送。

## 2026-12-05 · 管理员页面工作区与按采集日期的 AI 资料队列

- 新增「页面管理」入口，统一表格、画册、页面关系知识图谱的数据与筛选，提供彩色胶囊标签、按类型限定分类、批量状态与标签、来源摘录、独立调研笔记、附件和私有页面关系；沿用本站纸色、墨色、靛蓝和细线样式。公开页正文与管理元数据分开维护，修正原档案编辑对话框及表格选择器，避免多视图相互干扰。
- 私有草稿与附件存放在账户库同目录，不进入公开记录、媒体或导出；读取、下载与写入均需 content 权限，支持原子保存与修订冲突检查。附件支持 PNG/JPEG/GIF/WebP、PDF 与 UTF-8 TXT，单个上限 8 MiB。
- 支持飞书多维表格开放 API 读取（服务端需配置 WIKI_FEISHU_APP_ID / WIKI_FEISHU_APP_SECRET 并授予表格读取权限）及 UTF-8 CSV/TSV 导入，以采集表标识和记录ID去重；无记录ID时使用网址与标题。同日新增不会被日期水位跳过，源表更新保留已人工修改字段与原始快照。飞书附件不自动搬运，需另行上传或提供图片网址。
- 新增「采集日期」与手动触发的日期排序 AI 队列，每批 1–10 条，支持失败重试、完成当前条目后停止、网页安全读取与可选图片文字识别；网页与图片读取共用公网地址/DNS 固定/跳转和大小限制。模型沿用 WIKI_AI_URL / WIKI_AI_MODEL / WIKI_AI_KEY；图片需视觉模型，识别结果单独标记为待人工核对，不覆盖原文和笔记，不自动发布。PDF 本轮仅存储，需补充原文或页面图片；未配置周期定时执行。
- 验证：330 个 JS/MJS 文件语法检查通过，349 项测试全部通过，覆盖私有数据隔离、权限、上传、并发、CSV、飞书分页模拟、日期去重、队列失败重试、模拟模型与 OCR、图片 SSRF 防护。两处测试夹具改为分离公开媒体和私有数据目录。隔离预览服务已启动，但内置 Browser 面板未显示（NATIVE_BROWSER_VIEWPORT_UNAVAILABLE），三视图视觉验收与完整点击流程尚待继续；真实飞书表格及模型尚未联调。本轮未部署、未提交，保留原有未提交改动。

## 2026-12-05 · 首页视口与无框漫游、登录排印及个人主页全面重构

- **首页视口适配与无框漫游**：调整 `.home-portal`、`.home-introduction` 与 `.home-wander` 采用视口高度自适应比例；移除「漫游模式」下方小字说明，卡片改为无框、无底色、无条目编号的 4 列无感画廊样式，并采用 `object-fit: contain` 避免纹样与家纹缩略图裁切。
- **登录页排印协调**：修复 `admin.css` 中 `input:is(..., #code)` ID 级特异性覆盖 `.account-field input` 下划线输入框的问题，统一标题、标签、无框横线输入框、靛蓝主按钮与静谧次级链接的字号与字族层级。
- **个人主页交互与去冗余**：移除登录后的「已登录」提示及冗余的 `#settings`「个人设置」子页；将修改密码（弹窗表单）与退出账号改为纯色圆形图标按钮置于用户名行右侧；全字段行内编辑统一字号、以绿色对勾图标保存、无「取消」按钮并支持点击空白处或切换编辑其他字段自动退出，且用户名采用同行高横线输入避免排版抖动。
- **学历双字段与高校代码检索**：新增 `public/library/universities.js` 覆盖中国全部 985/211 高校及 QS 世界前 100 高校，支持学校代码（如 `WHU` → 武汉大学）、中文名、简称与英文名实时检索，并在学历行同排提供可选学位下拉与高校检索框。
- **多彩书签兴趣词与国别填色世界地图**：新增 `account_preferences` 持久化表（本地 SQLite 与云端 D1 同步支持）及 `public/library/profile-interests.js`，以多彩燕尾书签样式展示关注主题词，并复用 `world-map.topo.json` 展开交互式填色世界地图，点击国家即可切换关注并实时填色。
- **全身待机三维形象、节点换装与圆形半身头像**：右侧人物升级为全身待机动画，新增 `public/library/profile-wardrobe.js` 提供衣架图标按钮与底部抽屉换装（肤色、发色、五官、耳饰、首饰、上装、下装、腰带结、套装、袜子、鞋子，支持跨模型骨骼重绑定与 CSP 合规色板）；左上角用户名左侧以圆形裁切展示半侧面半身头像，悬停压暗并滚动浮现「更新」，点击即从当前三维装扮重拍半身像并保存。
- **封面拼图仅编辑模式可调、精细缩放与正文西文字号校准**：调整 `public/library/collage-zoom.js`，阅读态仅回放已保存取景，不再拦截滚轮/拖拽/捏合缩放，仅在点击编辑按钮进入编辑模式后才可调整封面组成与放缩；同时将拼图编辑与全屏看图（`image-reader.js`）的滚轮、键盘与双指缩放步进调细约 3 倍；为 `catalog-type.css` 中 `Ysabeau` `@font-face` 增加 `size-adjust: 116%`，使 Wiki 正文中西文与中文字高视觉对齐。
- **宽窄两列个人主页、近全屏换装弹窗、待机东张西望与个人收藏/工坊陈列/去过足迹**：个人主页改为左宽右窄两列排布，右侧窄列承载带待机呼吸与自然东张西望/眨眼动画的全身小人；点击换装图标进入近全屏弹窗（`#wardrobe-dialog`，左大舞台右面板）；个人主页新增首批 5 项身份标签（`学生`、`学者`、`手工艺从业者`、`游戏美术`、`独立工作室`）、词条页静默书签收藏（`entry-favorite.js`）与「个人收藏」陈列、「工坊作品陈列」（对接本机素材柜并支持置顶）、以及世界地图「关注 / 去过」双层标记与斜纹叠加。
- **移除顶栏常驻检索按钮**：从 `global-search.js` 与 `site-navigation.css` 移除一级导航栏旁/下方常驻的 `.wiki-search-trigger` 检索框，仅保留 `Ctrl+K` / `/` 快捷键唤出全站搜索面板。
- **个人主页细节打磨与全局输入/地图焦点修复**：移除圆形头像描边并放大至 96px；`account.html` 引入词条标题同款「朝華打字機 + 汉仪润圆 45W」中西文字体组合用于用户名展示与编辑；修复 `styles.css` `input[type="text"]` 特异性与 `mobile-reading.css` `@media (any-pointer:coarse)` 在触屏笔记本上放大字号导致检索框出现框式残余与占位提示被裁切的问题，统一改为纯下划线输入；为 `.profile-world-country` 补齐 `outline: none` 消除点击世界地图国家时浏览器默认的圆角粗边框。
- **词条与用户名字体统一为 Ysabeau + 汉仪润圆 45W、条目说明改为 Callout 卡片**：从 `article-reading.css` 移除打印机西文字体，将 Wiki 条目标题与个人主页用户名统一改为 `Ysabeau, "Wiki RunYuan 45W", "Wiki Ming TC", var(--sans)` 中西文隶书感字体组合；为 `asset-preview.js` 的「条目说明」小节加入 `.ap-entry-callout` 左侧石青绿竖线 + 浅纸底 Callout 卡片样式（保留 `data-ai-section` 与直接子元素 `<h2>`）。
- **AI 验收标记改为可切换圆角方形纯色图标**：将 `ai-reviews.js` / `library.css` 中「AI生成」胶囊改为 `1.4rem` 圆角方形靛蓝纯色「AI」图标（已验收为同尺寸深绿「✓」图标）；前后端（`lib/accounts.mjs`、`server.mjs`、`cloud/accounts.mjs`）新增 `DELETE /api/admin/reviews/:hash`，支持管理员再次点击在「AI 待验收」与「✓ 已人工验收」之间往返切换。
- **修复三维装扮项链与 `wearable-lag` 冲突**：`wearable-lag.js` 跳过 `InstancedMesh`，修复穿戴项链后重进个人主页触发 `three.module.js` morphTargets 报错的问题；修正 `admin.css` `.account-facts > div` 子代选择器避免挤压学历高校检索框宽度。
- **收藏图标紧跟条目名 & 本页目录紧凑排印**：将 `entry-favorite.js` 的收藏书签改为纯图标并直接内联追加至条目 `<h1>` 末尾，不再换行占位；收紧 `library.css` 中 `.rm-article-toc`「本页目录」的标题字号（`11px`）、目录项字号（`11.5px`）与行间距（`padding: .13rem .32rem`、`line-height: 1.28`）。
- **个人主页待验收盒高度与下划线输入框降部留白修复**：将 `.profile-actions a`（「待验收」与「管理后台」）加高至 `min-height: 4.2rem`；增大用户名与行内下划线输入框的行高与下内边距（`line-height: 1.32` + `padding-bottom: .12em` 等），彻底避免 `Ysabeau` 下伸字母（如 `g`/`y`/`p`/`q`）在编辑框底部被裁切。
- **首页双页磁吸、看板分组统计与 7 行全透明反向漫游轮播墙**：`lib/library-assets.mjs` 扩充 `books` 与 `kamon` 统计；`player-pages.js` 移除播放/暂停与翻页按钮，改为每组 3 项的看板式自动轮播，并以文档级 `scroll-snap-type: y mandatory` 将首页分为首屏入口页与第二页全屏图墙；重写 `home-wander.js` 呈现无标题、无筛选、无底框的 7 行透明底匀速反向轮播墙（随机纹样——单色透明纹样与家纹按主题色彩色化、随机书、随机机构透明抠图、随机展览、随机站点、随机影像、随机技艺），支持悬停单行暂停与点击直达条目。
- **掌心 AR 竖直稳立与脚踏实地**：`public/experience/palm/figure.js` 在掌心站立模式下将姿态法线以 0.94 权重拉回竖直向上并微沉足底接触点，消除手掌微倾导致人物歪斜浮空的问题。
- **串珠工坊配色联动、宝石质感参数、黑/粉珍珠预设与手腕/项链 AR 试戴升级**：`controls.js` / `editor.js` 让备选珠型缩略图随当前颜色与材质实时重绘；`model.js`、`lighting.js`、`facets.js`、`organic.js`、`pressed-glass.js` 与 `try-on/bracelet.js` 新增可选的 `clarity`（透亮）、`marrow`（珠髓）、`sparkle`（闪点）宝石光学参数与实时滑块，同时新增球形「黑珍珠」（孔雀青紫晕彩）与「粉珍珠」（玫瑰香槟晕彩）经典预设；`try-on/wrist.js` 改用多基线 2D/3D 尺度拟合、结合掌长防手心/握拳缩水，并将前臂与指关节轴对齐画面角度以修复非手背视角的尺寸偏小与定位/角度偏差；`try-on/neck.js` 抬高颈基锚点并在嘴角关键点可见时按解剖比例锁定颈底，修复项链 AR 试戴偏下落在胸口的问题。
- **图像细化标注与首页照片轮播过滤**：新增 `public/library/image-taxonomy.js` 及 `media_annotations` 持久化表与 `/api/media-annotations`、`/api/admin/media-annotations` 接口（本地 SQLite 与云端 D1 同步支持），将图像细分为「照片（彩色照片 / 单色照片）」「纹样」「图纸」并支持关联节日词条；`image-library.js` 增加类型筛选栏与角标；`home-wander.js` 首页第 6 行影像轮播严格过滤仅播放「照片」类。
- **后台飞书多维表格风「图像管理」智能表格**：在 `/admin.html` 新增「图像管理」标签页（`public/library/admin-media-table.js`），内置视图筛选胶囊、冻结表头网格、缩略图灯箱、行内彩色单选下拉、节日多标签关联、勾选批量修改，以及兼容飞书多维表格的 UTF-8 BOM CSV 导出/导入。
- **研究资料新增「世界日历」Tab 与节日词条体系**：在 `navigation-sections.js` 与 `app.js` 新增 `#/research/calendar` 与 `#/research/calendar/entries/:id` 路由并接入全站搜索与关系图谱；新增 `calendar-rules.js`（支持农历、除夕、天文二十四节气、公历固定日、星期序数如「5 月第二个星期日」及跨多日规则解析）、`calendar-data.js`（2026 年中国 16 项传统节日含小年 2 日与春节 7 日跨日及全部 24 节气）、`calendar-art.js`（38 幅定制黑色细线纯色填充 SVG 风味小插画 + 12 幅月度插画横幅）与 `calendar-pages.js` / `calendar.css`（月历左右翻页、跨日高亮、节日详情页与引用图像反链）。
- **条目标题与个人主页用户名字号收敛**：将 `article-reading.css` 阅读页条目 `<h1>` 从 `clamp(2.25rem, 1.55rem + 2.7vw, 4rem)` 调小为 `clamp(1.9rem, 1.25rem + 2.3vw, 3.4rem)`；将 `account.css` 个人主页用户名与行内编辑输入框从 `clamp(2.15rem, 3.8vw, 3.15rem)` 调小为 `clamp(1.85rem, 3.2vw, 2.65rem)`，移动端同步从 `clamp(1.5rem, 6vw, 2.2rem)` 调小为 `clamp(1.35rem, 5.4vw, 1.95rem)`。
- 验证：全仓语法检查通过，全量单元测试全部通过，公开构建及本地实时预览验证通过。

## 2026-12-04 · P0–P2 全站性能、检索漫游、SEO 与协作升级

- **首屏与构建瘦身**：`app.js` 解除顶层 `await /api/auth/session` 对首屏的阻塞，改为渐进水合登录状态并仅在受控管理路由等待会话；清理约 530 行不可达的旧 `renderArchive`/`renderDetail` 死代码（`app.bundle.js` 165 KB → 141 KB）；修复 `line-icons.js` 重复 `search` 键告警。`build-public.mjs` 改用 Git 短提交号加内容哈希自动生成版本号、为 `_headers` 补齐版本化资源长效缓存、剔除 `library-<version>/` 对字体/图版/GeoJSON 的重复拷贝（28.8 MB → 4.8 MB），并将公开 API 快照拆至静态资源，使 `_worker.js` 从 1.04 MB 降至 36 KB。
- **字形热度重排与按需加载**：新增 `tools/build-article-fonts.py` 按全站真实字频重排 `Wiki RunYuan 45W`、`Wiki Mincho JP` 与 `Wiki Ming TC` 分片，清理 26 个废弃字体文件（`faces.css` 49 KB → 174 B）；将词条阅读样式拆为 `article-reading.bundle.css` 在命中 `.wiki-entry-reading` 时按需加载（首屏 `wiki.bundle.css` 543 KB → 375 KB）。
- **全站搜索、首页漫游与打印**：新增顶栏搜索与 `Ctrl+K` / `/` 全站命令面板（`global-search.js`，聚合条目、家纹编号、书目、研究资料、地域民族与工坊）；在首页加入「漫游模式」（`home-wander.js`，按范围随机展示 3 条标本并支持换组与直达漫游）；补充 `@media print` 学术打印样式。
- **SEO、历史回滚与自助改密**：新增 `lib/seo-entry.mjs` 与 `entry-redirect.js`，在本地与公开站同时支持 `/entry/:id`、`/research-entry/:id`（带 OG/Canonical 元数据与 CSP 合规跳转）、`/robots.txt` 与 `/sitemap.xml`；新增 `section_edit_history` 表及回滚接口，并在账户设置页补齐 `POST /api/auth/password` 自助修改密码（轮换会话并下线其他设备）；将 `npm run check` 升级为 `tools/check-syntax.mjs` 自动覆盖全仓 306 个 JS/MJS 文件。
- 验证：全仓 306 文件语法检查通过，321 项单元测试全部通过，公开构建（`wiki-b2091d9-a646fb80`）零告警通过。

## 2026-12-04 · 词条日文与繁体标题字体及排印收尾

- 补齐 `article-reading.css` 引用的区域字体分片（`public/library/article-fonts/regional/faces.css`）：以开源 Noto Serif JP (Light) 切分 `Wiki Mincho JP`（13 片、1.32 MB，首片 57 KB 含假名与站内高频日文，次片 133 KB 覆盖全量 850 个家纹用字），以开源一點明體 I.Ming 切分 `Wiki Ming TC`（11 片、1.15 MB，首片 37 KB 补全汉仪润圆 45W 缺字），保留 `京の黒染屋` 与「家紋一覧」`lang="ja"` 标注、条目元数据无衬线回退及地点链接悬停下划线。
- 修复 `#view.wiki-entry-reading h1` 优先级覆盖 `research-poster-heading` 行高与 `cnarts-library` 紧凑建筑头图单行标题字号导致溢出的隐患，新增 `tests/article-fonts.test.mjs` 校验全部 `@import` 与 WOFF2 魔数。
- 项目检查、318 项测试、本地服务字体响应探针及公开构建通过。

## 2026-12-04 · 词条中文标题采用汉仪润圆 45W

- 词条中文标题及小标题统一使用汉仪润圆 45W ExtraLight；按字形范围加载网页字体。保留西文标题的打字机字形及原有小标题配色。
- 在 390px 和 1280px 视口关闭本地字体后，均确认中文 h1 与 h2 实际使用 HYRunYuan-DEW。项目检查及 317 项测试通过。

## 2026-12-04 · 站点封面拼图滚轮与条目字体

- 拼图上的滚轮始终用于单图缩放，触及上下限仍停留在当前页面。拼图与其全屏单图支持缩至适应尺寸的 25%。桌面管理员编辑入口在悬停或键盘聚焦时显示。
- 恢复条目正文中文黑体和面包屑原字族，保留正文西文 Ysabeau，标题单独排印。
- 已验证连续滚轮缩至 25% 时页面纵向位置不变，并核对面包屑与正文计算字体。项目检查及 317 项测试通过。

## 2026-12-04 · 移动端全屏看图与安全区

- 站点拼图与原书目录共用全屏查看器，支持焦点捏合缩放与平移；目录从选中的扫描页打开并可连续竖读。
- 手机端目录、前进与后退控件避让底部与右侧安全区，放大热区，保留原图标尺寸。
- 在 390×844 的 WebKit 下打开十页目录，在触屏仿真中验证拼图捏合与焦点恢复。模拟 34px 底部安全区时，历史按钮距底边 44px、热区 48px、图标 16px。项目检查及 317 项测试通过。

## 2026-12-04 · 词条字体与触屏阅读

- 主标题采用朝華打字機，中文小标题与正文采用霞鹜文楷等宽 Light，西文正文沿用 Ysabeau。中文网页字体按字符范围加载，标题保留稳定的小节层级色彩。
- 站点拼图支持绕鼠标或两指中心缩放单张图片、平移与复位。管理员保存取景，读者的操作仅在当前页面生效。移动端保留单指翻阅，抑制页面过度滚动与捏合误触。
- 在 390px 触屏仿真中验证图片缩放独立于页面，并禁用本地字体核验实际渲染字形。项目检查及 317 项测试通过。

## 2026-12-04 · 站点词条页首拼图

- 4DCulture 使用项目标志、Erasmus+ 共同资助标和平台首页截图，删除「与本站的对读」。各站点统一在顶栏与面包屑之间展示图片。
- 内容管理员可选择四种排版、拖动分界、拖入或替换图片、换位并保存。拼图按词条读取，使用修订号检查并发修改。
- 已检查 1280px、390px 布局和其他站点的单图显示，验证编辑器选图、换位、调节与保存回显。项目检查和 317 项测试通过。

## 2026-12-04 · 恢复研究资料多图拼图墙

- 保留规范示例条目，并用同类真实条目补齐拼图。展览可补入馆方图集，展览、站点与人文机构的拼图只展示图片。分类卡片去除附加说明。
- 1280px 与 390px 视口均验证五类共 14 张图片。项目检查及 317 项测试通过。

## 2026-12-04 · 书目目录列宽编辑

- 管理员可在目录编辑态拖动扫描图与文字间的分隔线，也可用方向键微调。比例随小节修订保存，取消恢复原宽；旧文字修订继续兼容。
- 浏览器验证拖动、取消、键盘调整及读者刷新后的列宽，云端存储回归验证正常与越界输入。项目检查及 317 项测试通过。

## 2026-12-04 · 服饰地图正北平面视图

- 世界底图和各国区划统一使用米勒圆柱投影，聚焦地区时正北朝上。核对底图与区划坐标转换，Edge 验证日本图层，项目检查与 317 项测试通过。

## 2026-12-04 · 日本地图入口与地方站点著录

- 地区页仅列关联站点。京の黒染屋的运营机构和地址列入站点著录项，移除公司交通链接。
- 世界地图快捷栏新增日本，共用既有 47 都道府县边界。Edge 验证日本图层生成 47 个可交互区域，京都府链接匹配条目。项目检查及 317 项测试通过。

## 2026-12-04 · 地区条目站点侧栏

- 地区关联的站点统一列在侧栏，京都市保留站点地址与交通链接。日本元数据只列国别代码。
- 项目检查、317 项测试及公开构建通过；浏览器验证日本元数据、桌面侧栏、手机展开与站点跳转。

## 2026-12-04 · 地区地图焦点轮廓

- 京都府等日本行政区和四川行政区地图的 SVG 链接沿区域轮廓提示键盘焦点，并取消外接矩形。项目检查与 317 项测试通过，4327 服务已提供更新样式。

## 2026-12-04 · 首页资料库统计轮播

- 首页介绍区改为四项统计轮播，按记录 ID 去重计算条目、纹样、套装与部件数量。本地按请求取数，公开站构建生成同口径的轻量数据文件。支持手动切换、暂停及减少动态效果偏好。
- 手机视口验证自动与手动翻页，项目检查及 317 项测试通过。

## 2026-12-04 · 家纹图版与京都市地图

- 家纹按七类、180 个纹族浏览。4,547 幅图例和 180 张封面改为透明墨色图，樱纹与葵纹采用同一层级。检索和旧链接继续识别原编号，页面按纹名展示。
- 档案编号移入元数据栏，来源集中于侧栏。京の黒染屋使用黑色标志，「查看原文」默认深绿底白字，人工验收完成后显示绿色方形勾选标记。
- 日本地图加入 47 个都道府县及京都市边界，按京の黒染屋的公司地址关联京都市。地图可以挂接后续条目。
- 项目检查、317 项测试及公开构建通过。浏览器实测纹族至单幅、透明通道、移动端侧栏，以及日本至京都市的导航和地图几何。

## 2026-12-04 · 拾色者抽象取色与操作提示

- 抽象模式下点选方形、圆形、几何色块或桌面对照原图即可复制色号。复制与下载成功共用底部提示，统一为 12 像素文字和左侧绿色勾号。
- 在桌面和手机视口验证三种图形的剪贴板内容、PNG 下载、提示样式及权限失败反馈。类型检查、生产构建、Wiki 检查与 317 项测试通过。

## 2026-12-04 · 元数据栏管理员编辑

- 家纹侧栏的元数据支持有内容编辑权限的管理员原位修改、保存和取消；读者可查看已保存的字段值。
- Edge 模拟接口验证编辑、取消、保存及切换读者后的回显。项目检查和 316 项测试通过。

## 2026-12-04 · 拾色者抽象化颗粒

- 将抽象化面板的网格数字改为七档颗粒大小，从极细排到极粗。默认沿用原先的 32 列，对应偏粗。
- 在 320 与 1280 像素视口逐档验证渲染结果。类型检查、生产构建、Wiki 检查与 316 项测试通过。

## 2026-12-04 · 京の黒染屋家纹编目

- 收录原站七类的 180 个纹族及 4,547 条图例，保存四位原编号、日文题名、图序、跨类及重号。站点目录支持按编号、名称、读音和中文分类检索，每幅图可独立定位并查看原图。
- 站点卡片、来源侧栏及日本国别页采用官方品牌图。樱纹沿用已有地址，以向山樱为标题代表图，原语与中文同字号；赏录园图版保留原署名。
- 项目检查、316 项测试及公开构建通过。浏览器验证标题字号、来源侧栏、67 幅樱纹、七类标签、编号 0100 的图版及日本国别反向索引。逐格校验 4,547 个图例与 180 张纹族代表图。

## 2026-12-04 · 诺斯头环串接结构

- 按用户提供的蓝、白头巾佩戴照片重做头环：带孔隔片与四排独立短棍交替串接。两张照片已加入节点页，实戴封面同步更新。
- 浏览器验证模型载入、两张照片解码及隔片和短棍实例数量。项目检查及 315 项测试通过。

## 2026-12-04 · 藏品条目原语标题与影像选项

- 藏品原语名称及已有语种标记紧接标题。纹样主图省略重复的地域与名称图注。仅展示一组图片的条目省去参考影像切换项。
- 项目检查、315 项测试与公开构建通过。浏览器验证一上山樱的日语标题、图注和影像选项，以及 20 幅樱纹图的桌面和手机布局与往返导航。

## 2026-12-04 · 拾色者图库拉柄箭头

- 拉柄改用 3.5 像素粗的灰色圆端折线，深色主题使用浅灰。已在 320、390 和 1280 像素宽度检查明暗主题、悬停及展开和收起方向。项目检查与 315 项测试通过。

## 2026-12-04 · 樱纹图版网格

- 基本纹样置于标题右侧，20 幅变体沿图版次序并排显示。点选图或名称可打开单幅条目，面包屑可返回总图版。
- 通过项目检查、公开构建与全量测试。浏览器核对全部缩图可解码、桌面五列和手机四列布局，以及单幅往返导航。

## 2026-12-04 · 首页入口与樱纹图版

- 四个主栏目入口使用圆形裁图和栏目名，移除卡片横线与重复说明。公开资料保留纹样子目录图版，恢复首页日本樱纹链接及同组图例。
- 通过项目检查、315 项测试及公开构建。在 1200 和 390 像素宽度核对四个圆形，并从首页打开樱纹条目，确认标题和原图加载。

## 2026-12-04 · 诺斯头环与头巾

- 移除金属头环的黑色衬圈，刷新实戴封面。头巾固定在冠部，垂向肩侧，随转身分段滞后和回落。静态节点预览移除旋转缩放提示。
- 浏览器实测节点页，验证羊毛、亚麻和丝绸的固定点、摆动与收稳。项目检查及 315 项测试通过。

## 2026-12-04 · 拾色者图库拉柄与分享弹层

- 加宽图库书签拉柄，左端贴齐画布边缘。分享弹层直接显示二维码，网址与关闭按钮放在下方。
- 在 320、390、1280 像素宽度验证拉柄开合与边缘对齐、分享弹层内容和关闭操作。类型检查、生产构建、Wiki 检查与 315 项测试通过。

## 2026-12-04 · 拾色者工具栏、图库与图像导出

- 图库改用靠左的书签柄，并随内容高度平滑展开。抽象化菜单在不同宽度下均可操作。下载菜单对齐按钮，旁边新增站点分享二维码；打赏图随页面预加载，失败后可重试。
- 色卡导出沿用当前作品、视图、色数、主题、锁定颜色与射线焦点，支持抽象化结果。工作区截图支持本地上传图片和密集 SVG，并排除下载菜单。
- 在 Edge 测试 320 至 1280 像素宽度、打赏图重试、图库动效、分享码解码、四种色卡与桌面和手机截图。类型检查、生产构建、Wiki 检查及 315 项测试通过。

## 2026-12-04 · 穿戴预览的转身惯性

- 共用模型查看器从模型朝向驱动裙摆骨骼，并将转身惯性叠加到蒙皮发型、流苏及项链等部件。静态姿势也可在拖动时模拟，掌心人物复用穿戴形变，保留坐姿权重。
- 实测流苏腰带配方载入，以及乌克兰套装在静态模式拖动时头发、流苏和裙摆的响应。项目检查及 315 项测试通过。

## 2026-12-04 · 修复公开站启动与数据下载

- 正式站复现首页模块连接中断、条目资料请求被取消及章节修订接口异常。公开构建合并首屏脚本和样式，纹样、题库等模块按路由加载。将公开资料库快照作为静态资源分发，读取超时按连续无传输进度计算。
- 正式 D1 补齐章节修订、管理权限及申请表。项目检查、315 项测试与公开构建通过，浏览器在构建产物中打开首页、非遗馆条目及服饰图鉴。

## 2026-12-04 · 用正式条目逐字段说明元数据

- 移除 32 个虚构示例、两幅插画与对应数据。旧条目书签回到规范，公开站对撤下的文件返回 410。
- 规范按资料类型折叠，每行列出一个字段的含义、填写方法与本站实录；有据才填值。研究资料目录的五个类别各固定展示一条真实资料，并保留分类列表入口。
- 项目检查、313 项测试和公开构建通过。手机视口核对图版字段及馆藏号，浏览器检查 28 个不同参照目标、目录五个入口与旧路由。

## 2026-12-04 · 拾色者标签页图标

- 参照米勒《拾麦穗者》左侧人物绘制马克笔速写，保留蓝头巾、弯背与俯身拾穗的动作。独立站与站内拾色编辑器共用六档尺寸的图标。
- 已检查 16 与 32 像素图标，拾色者类型检查、生产构建、Wiki 检查与 314 项测试通过。

## 2026-12-04 · 页面加载与恢复

- 首次打开与站内导航共用带转动轮辐的纺车。慢请求提供刷新入口，启动模块下载失败及路由错误均可刷新当前地址。
- 资料库按需加载，章节修订在后台读取。主要只读数据请求对网络中断、超时及临时服务错误重试一次，保存操作保持单次提交。
- 项目检查、314 项测试及公开构建通过。浏览器注入慢响应、断网、连续 503 和入口模块下载失败，验证纺车、自动恢复、读取超时及刷新原条目。

## 2026-12-04 · 虚构示例的插画图版

- 以 ImageGen 制作系带平面图和围裙穿带场景，各有独立条目、真实文件尺寸、画面说明和生成标记。套装、系带、纹样、图录及穿搭配方按需引用，正文可点图回到相应图版。规范补入虚构配图的著录约定。
- 项目检查、公开构建及测试通过。浏览器核对两幅图均可解码，检查 32 个示例的手机布局，并从套装与穿搭配方点入图版核对题名与图注。

## 2026-12-04 · 拾色者图库按行展开

- 桌面图库随缩略图行数伸缩，达到画布高度的 40% 后在图库内滚动。三幅样例分别取色，默认打开亨利·瑞兰的《摘鸢尾花的女子》。
- 浏览器验证三幅样例切换、60 张上传图换行与滚动、删除后收回一行，以及手机选图。拾色者类型检查、生产构建、Wiki 项目检查与 313 项测试通过。

## 2026-12-04 · 元数据著录规范与虚构示例

- 从研究资料页可进入著录规范。按实物与影像、文献与研究、地域与人群、技艺与名录、数字资产与编目五组收录 31 个虚构示例。条目可互相引用，并可展开原始字段与专用附表。示例独立于正式藏品数据。
- 增加与公开档案、书目、地理、名录及穿搭配方数据对照的覆盖测试。编辑数据项时同步更新规范、示例和测试。示例配图待提供风格图后制作。
- 项目检查、306 项测试与公开构建通过。浏览器核对规范入口、系带到图版再到书目的路径、原始数据及 31 页移动端布局。

## 2026-12-04 · 珠子选中轮廓

- 串内珠、自由珠、样珠和珠型选项统一使用炭灰描边与细白外缘。浏览器已核对深浅珠色和选中切换，项目检查和 310 项测试通过。

## 2026-12-04 · 多串首饰编辑与叠戴试戴

- 预览左上可切换手串、项链，复制和管理独立珠串。双击可聚焦单珠，油漆桶可连续染珠。材质预设改用一排实物珠样，增加球形珍珠，调整珍珠的冷暖珠光与蜜蜡的乳浊纹理。
- 「环境与渲染」提供柔光、强光、纯色色块图纸和桌垫颜色。图纸保存各串排布、佩戴方式与渲染设置，SVG 导出全部珠串；相机按手腕或肩颈定位叠戴首饰。
- 项目检查与 310 项测试通过。桌面和手机尺寸下验证了聚焦、染色、素材柜重开、叠串撤销；使用手腕和肩颈画面回放验证两串首饰同时显示。

## 2026-12-04 · 书目元数据栏编辑入口

- 元数据直接从字段开始显示，管理员的铅笔及保存、取消操作位于栏内右下。保留目录定位和小节复核。桌面与手机宽度验证按钮位置和编辑切换，项目检查及 310 项测试通过。

## 2026-12-04 · 管理员小节原位编辑

- 条目和指南的小标题旁增加单个铅笔按钮，管理员可就地修改标题与正文、保存或取消。文字修订保留原有图文布局、链接及复核版本，服务端校验内容权限和版本冲突。
- 本地及公开站账户服务接入修订存储。通过项目检查、309 项测试，并在书目页面模拟管理员及读者验证编辑、撤销、保存与刷新后的展示。

## 2026-12-04 · 地区条目卡片目录

- 地区页分列「下一级地区」与「本地区收录条目」。按行政目录、民族志地区和来源的具体地名建立关系，邻县不列作下级。同页已有正文图版继续链接独立影像，服装卡片共用图版时只展示一次图片。
- 补入扬博尔六个村庄的上级地区，公开构建携带地区关系。测试覆盖立陶宛 15 个地区、奥克施泰蒂亚服装和图版、小立陶宛空目录、扬博尔村庄及凉山州县。
- 项目检查、303 项测试和公开构建通过。浏览器实测国家至地区至服装的卡片跳转，在手机视口检查村庄卡片布局并打开村庄条目。

## 2026-12-04 · 管理员申请与分项授权

- 个人主页压缩顶栏下方留白，两个管理入口等宽、高 56px。身份胶囊随权限显示，普通用户可通过右侧圆形箭头提交申请，并在刷新后查看待审状态。
- 管理后台支持审核申请、按模板或逐项授予内容编辑、图书验收、邀请码和人员权限。本地及云端接口按项校验，调整权限会使被调整账户的旧会话失效，原有管理员保留完整权限。
- 桌面与 390px 宽手机布局、申请按钮和后台审核交互经隔离浏览器验证。项目检查、303 项测试及公开构建通过。

## 2026-12-04 · 人文机构导航图标

- 顶栏菜单、次级导航与面包屑统一使用青绿色的 Tabler 拱门线标，线宽沿用同排图标的 1.6。项目检查和 305 项测试通过。

## 2026-12-04 · 串珠工坊自由珠与珠面调整

- 排珠台左下角保留独立的自由珠。点空白回到自由珠，单击自由珠追加，选中串内珠子后单击自由珠则原位替换。珠盘样珠可取样，选中珠子沿自身轮廓高亮，相机入口收为右下角圆形图标。
- 支持滚轮、中键及从珠心上下拖动来绕穿线轴转珠。光滑与切面可独立切换，珠径可用滑杆调整，颜色旁的加号打开调色板。新增珍珠、琥珀、漆、塑料；每种材质提供两款经典样珠。珠面和转角随图纸保存、导出和试戴。
- 通过项目检查及 305 项测试。浏览器验证添加、原位替换、空白取消选中、取样、调色、珠径、旋转、撤销和桌面及窄屏布局，并回归手腕识别及退出释放摄像头。

## 2026-12-04 · 账户角标与阅读位置

- 右上角仅滚动显示账户文字，返回入口向上滚出 Wiki。由账户设置返回时还原来源路由和可用的滚动位置。
- 项目检查与 305 项测试通过。浏览器验证已登录悬停、进入设置、返回中国非物质文化遗产馆条目并恢复到离开时的 420 像素处，以及直接打开账户页时的首页回退。

## 2026-12-04 · 管理员待验收角标与个人贡献

- 管理员的两个入口等宽并排。待验收圆形角标和待验收列表共用章节版本及验收记录，其他标签页验收后同步数量。
- 个人主页和个人设置可独立访问。主页各用一行展示最近创建、最近修订的词条，支持进入对应的完整列表。条目、研究资料及资料库修改随实际写入记录当前账号；未记录作者的旧内容不追溯归属。
- 隔离管理员验证桌面与 390px 手机的等宽入口、角标与列表计数、设置保存和贡献列表跳转。项目检查、301 项测试及公开构建通过。

## 2026-12-04 · 个人主页与头像快照

- 个人主页保留可旋转的半身像。点击小人可保存固定角度的头像快照或上传图片，透明区域按图像主色随机配底。已有头像与实时形象独立保存。
- 注册收录可重名的用户名，个人资料按 UID 区分，支持行内编辑用户名、城市及选填的学位和大学。管理员入口使用带 U 形缺口的档案盒，退出按钮使用品牌玫红。
- 整合个人设置后，主页与设置共用资料编辑及头像选择；通过项目检查及 301 项测试，并用临时账户在手机尺寸和桌面浏览器验证注册、头像持久化、上传、重新拍摄、资料修改和退出。

## 2026-12-04 · 非英语拉丁文字排印

- 本站自托管 Ysabeau Regular。多词名称的词间距收紧 0.045em。按语种及文字系统排印原名和转写，中文混排的已著录专名在标题、正文图版、影像库和来源引文使用同一字体。
- 波兰舞蹈书的英文目录按原书拼写标注波兰地名。保留原文、英文字体与西里尔文字体。
- 项目检查、297 项测试和公开构建通过。浏览器核验立陶宛地区多语名称、馆藏题名和波兰目录，并用实际名称组件对照乌克兰语西里尔原文和拉丁转写。


## 2026-12-04 · 拾色者使用 Gleaner.art 新域名

- 将拾色者独立站迁至 `gleaner.art.fluorescentmice.fun`。旧域名 `palettemaker.fluorescentmice.fun` 返回 HTTP 308 永久跳转，保留路径和查询参数。
- 在线核验旧首页和示例图片的跳转地址，以及新域名的 HTML 和 JPEG 响应。项目检查与 296 项测试通过。

## 2026-12-04 · 串珠工坊的摄像头手串试戴

- 排珠台新增「相机试戴」。直接试戴当前排列，沿用珠型、色彩、材质和相对珠径。返回时保留未保存的修改，桌面摄像头与移动设备沿用同一入口。
- 使用本地手部识别模型估算腕部位置与转向，随腕部缩放和遮挡后排珠子。支持切换已授权镜头、权限重试及离开时释放摄像头。
- 项目检查和 298 项测试通过。浏览器以照片回放驱动实际识别模型，核验桌面与手机视口、手腕跟随与丢失、图纸保留、空串、权限重试及镜头释放。

## 2026-12-04 · 立陶宛馆藏影像的中文馆名写法

## 2026-12-04 · 服饰地图侧栏旗帜目录

- 国家和地区以等宽旗帜网格展示，保留中文名称提示和词条链接。侧栏顶部检索框统一查询地域、民族及国家代码，清空时恢复展开状态。保留地图上的套装检索与地域筛选。
- 在桌面与 390px 视口核验非洲 58 项、中文和代码查询、跨洲检索及旗帜跳转；项目检查与 296 项测试通过。


- 修订三家博物馆的 17 条影像题名及相应图注。中文保留 Kupiškio、Biržų、“Sėla” 和 Zanavykų 等专名，翻译机构类别。资料来源保留馆方全名，Kupiškio 的馆史引文可对照图版刊行时的旧称。
- 对照上版 18 幅图版检查既有题名与图注迁移，通过项目检查、296 项测试与公开构建。浏览器核验三馆题名及从树皮编鞋服装条目点击配图进入独立影像的路径。

## 2026-12-04 · 英语名称的语种标识

- 英文名称与英文来源默认仅显示原文。仅当同一名称组同时展示英式与美式称谓时显示两面国旗，保留语言代码与其他语种原有标注。
- 通过项目检查、296 项测试和公开构建。浏览器核验树皮编鞋的英、立双语名称与英文来源侧栏，以及夏季长裤的英美异名。

## 2026-12-04 · 修复正式站账户服务

- 正式 D1 补齐账户资料和验收表，发布说明补入数据库初始化步骤。已查询确认两张表存在，并验证正式站匿名会话返回 200、无效登录返回 401。

## 2026-12-04 · 四国配图复核、馆名原文与移除取色入口

- 逐条核对四国 64 个服装、饰品和地区条目，并检查 8 个相关专题。补入索布教堂礼服与头饰、Kamenets 村 sukman 等原文有据的图版，区分文化归类与实物地点。旧组图也改用正文图版，图片与图名均打开对应影像，历史链接可定位到原来的那一幅。
- 国家地区页的图像目录直接展示图片。逐页浏览验证 72 个专题页中的 65 个原始图像文件，同一页每幅只出现一次，并从四国各选一条实测点击及返回。
- 17 个馆藏影像的题名采用馆方原名；立陶宛篇 KEM 图版沿用刊图时的 Kupiškio etnografijos muziejus，并引馆方更名记录。按旧版默认值更新既有数据，保留人工校订。
- 移除共用资料模板上的「用此图取色」「提取条带」及切图时创建链接的逻辑。整合账户入口更新后通过项目检查、296 项测试和正式站构建，构建产物中也已核对这两个入口的文案与选择器全部清除。

## 2026-12-04 · 右上角登录入口

- 三角、针形图标和导航留白统一移回右侧，保留桌面及竖屏高度逻辑。项目检查、292 项测试及正式构建通过。

## 2026-12-04 · 条目内配图、白底实物与立陶宛县界加载

- 17 个立陶宛服饰条目直接展示可放大、可进入独立条目的图像，格纹裙含三幅，奥克施泰蒂亚地区页含十八幅。其他四国也按实际描绘的主题和地方引用图版，每张照片只在同一条目内展示一次。
- 木底皮面鞋采用扎纳维凯博物馆的实物照片，分别著录 LIMIS 藏品号 ZM E 1819、总登记号 ZM GEK 41802、馆方原图与公共领域标识。原文的十八个图号与新引用的馆藏影像分别保留。
- 为核实过的 130 幅白底图像增加透明遮罩，覆盖 4DCulture 实物、凉山书中图版与非遗资料图。站内按原图尺寸显示，保留原像素、图内标号及原图地址。用深色衬底复核了浅色亚麻、腰带流苏与树皮鞋系带。
- 独立加载县界与世界底图，十县使用不同填色。底图请求失败时仍可点选县区。县界精简到 270 KB，图层重试时保留当前地图与网址。浏览器验证十个县治的点选、返回父图和手机重试。
- 通过项目检查、265 项测试和公开构建，核验 17 个条目的公开数据、桌面与手机的正文配图、放大和图像条目跳转。

## 2026-12-04 · 坐肩时的手掌支撑与小腿轻晃

- 深坐时双手搭在抬起的膝盖上，重新塑造臀部后缘和裙摆下缘，保留贴肩的承重面。浅坐时一手搭腿、一手在身侧撑肩，支撑手随肩面坡度和角色朝向调整高度。
- 坐稳一会儿后，小腿偶尔从膝下轻摆，裙摆下半段和鞋一起动。上身呼吸时双手维持落点，减少动态效果时关闭摆腿。
- 通过项目检查及 289 项测试。浏览器回放验证了倾肩、肩边挥手和跳跃换位。用实际模型在五个朝向测量撑肩手掌，在摆腿峰值复核臀部接触点，并检查膝上双手、袖口及臀部后缘的遮挡。

## 2026-12-04 · 串珠材质区分陶与瓷

- 单珠编辑可分别选择陶和瓷。陶使用暖底、细颗粒和较柔的明暗，瓷沿用青瓷样珠的平滑釉面。常规珠盘新增赤陶样珠，原有陶瓷图纸及样珠按瓷打开。
- 项目检查、286 项测试及公开站构建通过。Edge 在 390 像素宽窗口验证六个材质按键同排、同色切换、撤销重做和图纸保存重开。

## 2026-12-04 · 肩上的深浅坐姿与比心转向

## 2026-12-04 · 个人主页开放式排版

- 姓名、头像和城市与透明三维人物并排展示。移除个人主页外框与人物底板，使用站点靛蓝、朱红与青绿色；将个人资料表单收进编辑入口。
- 隔离管理员浏览器验证 1417px 和 390px 排版、人物拖转、资料修改保存与管理入口。两个尺寸均无横向溢出。项目检查与 286 项测试通过。


- 拉萨小人落肩时先浅坐，上身轻靠、大腿向下。肩面平稳后逐渐抬膝收脚，肩面倾斜时过渡回浅坐。两种坐姿共用臀部接触点，裙摆沿膝盖和小腿折转。模型详情的坐下动作也从浅坐过渡到深坐。
- 单手和双手比心均以刚识别时的方向作为起点，支持转腕和在画面里旋转手势，手动拖动可以继续微调朝向。双手之间用接触的指尖作深度参照。
- 通过 `npm run check` 和 285 项测试。在浏览器中核验了模型侧面、裙摆遮挡、袖子包覆及工坊坐姿，用三组单手和一组双手照片回放验证转向，另验证肩面倾斜、手在肩边晃过和起跳换位。

## 2026-12-04 · 四国独立图版与立陶宛地图导航

## 2026-12-04 · 个人主页日常裙装三维小人

- 从游戏 GranddaughterDoll 导出日常装束，保留侧马尾、针织毛衣纹样、绿百褶裙和布包。登录后加载项目三维查看器，支持拖拽旋转，退出后释放。保存个人资料时保留当前视角。
- 隔离账户浏览器实测正面全身与拖拽至侧面，公开构建模型与源文件哈希一致。项目检查与 285 项测试通过。


- 逐幅核对 4DCulture 保加利亚、德国、希腊、葡萄牙四篇正文，分别收录 22、14、11、18 幅。补入 35 幅此前遗漏的图像和 50 条地方、服装、舞蹈等关联条目。保留原版的合图、分图、未编号插图和原图注定位，按原资料标明出版物、馆藏或作者。
- 影像库的 83 幅 4DCulture 图像各有独立题名与入口，可从图像前往服装与地区，也可从服装组图当前选中的照片打开相应图像条目。旧组图定位链接与已有编目修改继续可用。
- 国家条目间切换时复用地图，每次只渲染一次正文与目录。地图平移缩放期间复用边界图形。世界地图和国家条目的侧栏地图均支持双击立陶宛进入十县视图，可切换至五个民族志区域，刷新或分享链接时保留所选图层。
- 通过项目检查、262 项测试及正式站构建。逐幅核验四国原图网址、图注定位与本地文件尺寸，浏览器核验影像库至图像、服装和地方的往返，另核验快速切换国家、前进后退、触屏双点与十县入口。

## 2026-12-04 · 捷克压制花珠与鸟珠的厚度和浮雕

## 2026-12-04 · 图书待验收列表与个人主页

- 管理工作台、管理员个人主页均可进入待验收列表。列表按图书归组，章节链接打开并定位相应小节。从列表进入的章节验收后自动返回列表，已验收的版本移除，同书最后一节验收后移除书组。
- 三角账户入口直接前往登录或个人主页，注册从登录页面进入。个人主页可上传头像、保存用户名和来自城市，展示全身博拉小人形象。本地 SQLite 与云端 D1 以独立资料表保存。
- 隔离管理员会话实测逐节验收、队列回跳和整组移除，检查头像上传和资料刷新；390px 竖屏验证登录与注册。项目检查、283 项测试与公开构建通过。


- 保留两款珠子的正面轮廓，按双面压模建立圆肩、侧壁和沿串线贯通的孔。花瓣、花心、翼肩、羽槽和眼窝都有实际深度。造型参考 [Rutkovsky 的压制工艺](https://www.rutkovsky.com/bead-innovations/) 和 [PRECIOSA 的压制花珠](https://www.preciosa-ornela.com/one-news/mackane-perle-kytky-11133115-1783)。
- 预览、珠盘、投影和图纸导出共用珠模。按观察角度处理遮挡、漫反射色块和玻璃厚薄透色。图纸继续沿用原珠型标识。
- 项目检查、283 项测试与公开站构建通过。覆盖两款珠子的 336 个投影视角，并在 Edge 验证正面、斜侧、近侧面、穿孔方向、手串旋转、触屏拖放及保存重开。

## 2026-12-04 · 小人换位立定跳与待机动作

- 确认换位后，小人先屈膝，再沿弧线跃向持续跟踪的新落点，落地时缓冲。跳到肩上会收腿坐稳，从肩上跳回掌心会伸腿站立。
- 掌心相机和博拉套装预览加入胸口呼吸、低频眨眼与短暂环视。转头时帽子和五官同步，呼吸保留脚底和臀部的接触点。系统开启减少动态效果时，换位采用平移。
- Edge 回放验证掌心与肩头间的往返跳跃、肩旁晃手和短暂遮挡，并在相机待机预览验证呼吸、转头、眨眼。项目检查、工作区 283 项测试及公开站构建通过。

## 2026-12-04 · 肩面接触与博拉套装修整

## 2026-12-04 · 复核全馆图书目录、出处与简介

- 用本地书架数据逐本渲染 91 本书，检查 278 个引用图书的图版条目。目录保留印刷页码，收起时只占一个标题，展开时扫描图在左、文字在右。修复旧书号打开资料入口的问题。
- 清理 38 段仅据目录或题名编写的简介，屏蔽旧备注中的对应概述。序言摘录单列，保留有来源的简介。为现有整理内容接入 141 个独立的管理员验收标记。
- 在 390 像素宽的浏览器核验《东方服饰研究》的 248 行目录及扫描图。项目检查和 282 项测试通过。


- 掌心相机沿人体肩部轮廓放置臀部。转身时用双肩深度稳定侧倾，耸肩时继续追踪同一侧肩膀；手掠过肩头时继续坐在原位，持续托手或比心可接走小人。设备无法读取人体轮廓时沿用骨架估计。
- 调整坐姿的髋、膝、肘和裹裙，让小腿自然下垂。博拉的两只袖子按前臂和手掌截面重新放量，无袖裙后片补到领座。珠绳沿实际衣面绕颈闭合，戴帽配色单独收拢头顶发量。已更新五套试穿模型、封面、服装部件和 Blender 工程。
- Edge 相机回放中，已识别的手在肩头晃动 2.4 秒，姿态保持为坐肩；连续关键点测试覆盖转至侧面时耸肩。实测四个坐姿进度下的 74 个手臂采样点、21 颗珠子与衣面的接触、帽冠覆盖和后领下方的裙料。项目检查、279 项测试和公开站构建通过。

## 2026-12-04 · 本地整合影像库与图书目录校订

- 保留已校订的图书目录、扫描页与内容复核标记，将书目检索键转换为新编号。整合后通过项目检查及 274 项测试。

## 2026-12-04 · 采集图像入库、图版题名与书目编号

- 影像库按图片收录与分页，图像标签可打开图库。4DCulture 的 48 幅图各有题名，组图中的每幅可直达对应画面。收录用户资料图、馆方展图及 3,288 张非遗照片，图书封面与界面装饰保留其原用途。
- 重订 19 个图像条目标题，图 15 据 BKM GEK 4217 著录为「比尔扎伊地方博物馆藏高冠毡帽」。站点来源与原图链接集中在侧栏，绿色「查看原文」按钮占满卡片宽度，切图时更新定位。单独著录的外语名称在中文主标题下按语种排写。
- 76 本由 Zotero 导入的图书沿用原末尾键，统一使用 WW-BIB 前缀。旧条目链接和 API 地址兼容，书架、书目引文、OCR 及扫描索引同步对应。
- 通过项目检查、261 项测试和公开构建。桌面与手机核验了图 15、48 幅图的来源筛选、组图定位、语种排版、侧栏按钮、旧编号及原有扫描入口。

## 2026-12-04 · 串珠提前让位与圆润珠型

- 调低拖起和吸附距离。珠子进入串线附近时，相邻珠子先让出实际珠宽；手中珠子继续跟随指针，到达空位才吸附。拖动期间复用现有珠子图形和阴影。
- 海贝保留细齿贝缝，巴洛克珍珠保留不规则轮廓，两者使用连续曲面明暗。特殊珠盘加入捷克花珠和小鸟，原有的捷克花瓣、扁豆沿用旧珠盘键并归入特殊类。
- 预览与工具共用底色，键盘聚焦通过操作提示标识。珠型使用紧凑图标，保存移至作品标题旁。桌面、549 × 600 和 390 × 844 窗口的编辑选项均可一屏显示，320 × 568 窗口内仅需滚动 68 像素。
- 项目检查、269 项测试和公开站构建通过。Edge 鼠标和模拟触屏实测抓起、让位时跟手、吸附、旋转换位、撤销重做和新珠型图纸重开。

## 2026-12-04 · 本地整合立陶宛地图与条目复核

- 合并地图与多语种著录时保留本地新版图书版面，并为新增的条目说明、机构介绍及引文接入按小节复核。合并后通过项目检查、268 项测试、公开构建及桌面和手机端浏览验证。

## 2026-12-04 · 立陶宛分区地图、语种与来源著录

- 世界地图默认使用 Natural Earth 5.1.1 的 1∶1000 万数据，世界地图侧栏可切换自然资源部 1∶1 亿原图。两种底图沿用 212 个国家和地区的站内入口。
- 立陶宛国家页和全屏图鉴提供五个民族志区域、十个行政县两层可交互地图。地方条目的右栏填色标出该地，可返回相应图层。民族志几何出自立陶宛地理信息门户，县界取自地址登记册。十县中译名据《对外投资合作国别（地区）指南：立陶宛（2018 年版）》第 3 页，县条目列出登记名称、县代码与邻县。
- 条目与机构支持带语种的名称，采用扁平旗帜，英语可分别著录英美用词。4DCulture 五国 63 条正文与 48 处图像引用逐条核对定位文字，出处列明题名、责任者、可查的更新日、引用日期及章节或图号。机构与站点条目互链。
- 新增考纳斯理工大学。将用户提供的 Santaka 科技谷建筑照片沿外轮廓裁至地面，左上后层叠入官网黑色校标。人文机构导航采用 Martin Wehl 为 OpenMoji 绘制的建筑图标。
- 本地编辑既有鞋履等细分类别时保留原类别。通过 HTTP 验证首次编辑内置机构后，多语种字段、校标及引文继续可用。
- 通过项目检查、255 项测试和正式站构建。桌面与手机浏览器验证了图层切换、地方定位图、返回原图层、来源段落链接、语种旗帜与机构封面。

## 2026-12-04 · 拖珠吸附与海贝样珠

- 从珠盘或手串抓起珠子后，珠子跟随指针。靠近串线时按当前视角和各颗珠子的实际宽度预览插入位置，两侧珠子提前让位。松手确认，拖离串线松手或按 Esc 可取消。空串的第一颗落在指针所指的位置。
- 珠盘“特殊”分组新增海贝，与海贝头圈共用壳体比例、弯曲贝缝及细齿参数。海贝支持换材质、改色、调整珠径和保存图纸。
- 项目检查、259 项测试及公开站构建通过。Edge 桌面和触屏实测跟手、吸附让位、空串落珠、取消与撤销、连续点选和保存重开。另验证头圈模型生成及旋转手串后换位。

## 2026-12-04 · 角色坐姿与掌心相机坐肩跟随

- 角色模型预览保留原生坐姿，为五套拉萨造型和乌克兰套装补上屈髋屈膝的坐姿。百褶裙工坊的立体试穿可切换坐姿，衣片随双腿变化。
- 相机识别到肩膀后让角色坐下，以臀部对齐肩面。双肩高度、前后深度和躯干倾斜共同控制坐姿朝向，画面内拖动仍可调整角度。回到手上或比心上方时，小人重新站起。
- 连续视频帧沿用手部跟踪，裁切和高光恢复单独识别。位置随手速调整平滑程度，短时漏检限制外推距离，确认新落点后平滑移动。
- 项目检查、259 项测试和公开站构建通过。Edge 验证了七个套装的落座和复位、工坊坐姿与展开图切换，以及相机回放中的移手、斜肩、比心和 230 毫秒遮挡。一次约 58 像素的横移动作中，小人移动约 60 像素。

## 2026-12-04 · 串珠工作台与本机珠盘

- 手串支持拖动空白区域旋转、俯仰与视角复位，拖动珠子可直接换位。珠盘、单珠编辑和整串图纸使用可折叠的竖向工具栏，窄屏保留预览和独立滚动的工具面板。
- 珠盘包含一颗自由珠、十二款常规样珠及手动收藏。支持单击连续串入、选样编辑、自定义命名和本机保存。单独选中成串珠子可以修改这一颗。珠径输入与步进实时预览，一次连续输入对应一次撤销。
- 新增琥珀原石、巴洛克珍珠、捷克花瓣与捷克扁豆造型。珍珠的不对称轮廓与花瓣的扁平造型分别参考了 [GIA 的珍珠形状资料](https://www.gia.edu/doc/GIA_2013_PearlSpeciesandLocalities.pdf) 和 [PRECIOSA Pip 压制玻璃珠资料](https://www.preciosa-ornela.com/content/files/downloads/infocards/PRECIOSA_Pip_en.pdf)。
- 通过项目检查、252 项测试与公开站构建。Edge 验证桌面及窄屏布局、触屏旋转、旋转后拖珠、实时尺寸、键盘撤销重做、自定义样珠和图纸分别重开。

## 2026-12-04 · 图片入柜取色与图书基本信息

- 移除条目标题下的取色和提取条带链接，图片放大后可用图标收藏当前图片；色卡制作页按最近入柜顺序选图，重复收藏更新排序。图书封面与元数据在竖屏同排，合计为目录第一项“基本信息”。已在 4327 实测两图入柜、去重排序、取色器载入以及 390px 图书布局和目录编号，项目检查及 250 项测试通过。

## 2026-12-04 · 全屏掌心相机与稳定落点

- 取景框铺满页面，以白色线条圆键控制镜头、肩部优先和全屏。直接载入站内形象，移除角色面板与本地 GLB 导入，保留画内拖动旋转。
- 手心和手背均可承托小人，以画面竖直方向为基准将倾斜限制在 30° 圆锥内。位置与姿态分别平滑，短时漏检保留原落点，持续识别后才切换位置。
- 支持单手指尖比心、双手合心和肩部承托。手部与人体模型均在本机运行。
- 项目检查、250 项测试及公开站构建通过。Edge 用照片回放验证手心、手背、三张单手比心、双手合心、自动落肩及肩部优先。在 230 毫秒遮挡后翻至手背，角色保持显示。另验收手机全屏布局、触屏旋转和关闭相机后释放镜头。

## 2026-12-04 · 串珠按键与扩展珠型

- 珠形、材质和款式改为直接点选的按键。珠形按实际轮廓显示，色板支持点选和输入色值。移除“串珠顺序”横条，可在珠串上拖动换位，或用方向键选珠、Shift 加方向键换位。
- 新增方糖、双锥、水滴、瓜棱、圆环、花朵和星形七种珠型，共十二种，可搭配五种材质。每种珠型的占线宽度参与排珠与线长计算。
- 项目检查通过。独立检出叠加本次改动后，247 项测试全部通过。Edge 实测 320 至 1300 像素五档宽度、预设与新珠型选择、拖动和键盘换位、图纸保存及重开。

## 2026-12-04 · 4DCulture 站点、民族志地区与服饰图版

- 研究资料的「站点」收录 4DCulture，以官网页首的图形及字标作封面。五国共整理 63 条记录、48 幅图，立陶宛篇完整对应图 1 至图 18。五个民族志区域与三种鞋履各有独立条目。
- 在世界地图的对应国家页列出关联资料。条目侧栏可返回来源站点档案或打开原文章节所在页面，图注保留编号和已知出处，原图链接随图版切换。
- 清理内部导航、档案卡与本地文件的外链箭头，动态来源链接按实际目标判断。
- 通过 npm run check、246 项测试与公开构建。以桌面和手机视口检查站点封面、地区索引、无图鞋履、图 17 馆藏号、原图链接与来源侧栏。

## 2026-12-04 · 掌心小人的尺度、掌面跟随与画内旋转

- 根据掌骨在画面中的投影和米制关键点估算像素比例，按约 66 毫米的罐身直径设置角色横向尺寸。双脚以掌心为支点，角色与接触阴影随掌面倾斜。
- 自动选择镜头和掌面，支持左右手、侧掌与弯指。漏检时轮流尝试局部放大和高亮对比度恢复，兼容摄像头可在持续高光溢出时自动下调曝光。鼠标和触屏均可直接在画面里横拖旋转角色。
- 项目检查、244 项测试与公开站构建通过。Edge 以握罐截图、摊掌与镜像样本、模拟强曝光、手背和空画面验证识别与释放，以鼠标和模拟触屏验证直接旋转。尺度为单目估算，完全泛白区域的掌面仍可能无法识别。

## 2026-12-04 · 串珠切面与排珠台

- 排珠台改用连续浅色台面，珠盘直接陈列样珠。选中位置用小三角标记，去除预览外框、珠子描边与手绘反光。
- 五种珠形采用三维网格正交投影，用暖色主光、冷色补光与分面明暗表现体积。玻璃叠合前后切面，管珠与隔片保留穿孔。素材柜缩略图与编辑预览共用渲染。
- 通过项目检查、工作树全量测试及公开站构建。在桌面和手机视口检查切面和布局，并验证拖动换位、修改线长、导入和保存重开。

## 2026-12-04 · 工坊串珠编辑器

- 新增串珠编辑器和三款整串预设。可从空线起稿，逐颗组合五种形状、五种材质、自定义颜色与珠径，在环形预览上拖动换位。
- 线长按 0.1 厘米调整，范围为 3 至 500 厘米。加长会增加珠间露线，加珠时若线长不足会自动延长。图纸可在本机素材柜保存、重开与导入导出。
- 通过项目检查、242 项测试与公开站构建。用 Edge 在桌面及手机视口验证选珠、改长、自定义组合、拖动、撤销重做、图纸导入及素材柜重开。

## 2026-12-04 · 工坊掌心小人

- 工坊新增「掌心小人」。可试玩站内拉萨服饰角色或导入自带贴图的 GLB。开启摄像头后，浏览器用本站提供的 MediaPipe 模型识别手部，离开页面或关闭镜头会释放摄像头。
- 按左右手、掌面朝向、手指舒展程度和所选机位判断托举。支持斜拍和俯拍，小人的脚落在掌根与指根之间，翻到手背或移开手后隐藏。
- 通过项目检查、240 项测试及公开站构建。Edge 在本地站和公开构建上用虚拟摄像头回放向上摊开的手心、手背和空画面，验证出现、隐藏和重新跟随。另验收 GLB 导入与失败回退、拒绝权限、摄像头释放及窄屏布局。真实设备上的跟手延迟和不同光照下的表现仍待试玩。

## 2026-12-03 · 站内 IrisLoom 与 EasyPalette

- 影像详情可将当前原图交给 EasyPalette 取色或 IrisLoom 取纹。独立版拾色者部署到 palettemaker.fluorescentmice.fun，Wiki 使用同一构建并连接素材柜。
- 用可拖动的纹样预览替换旧条带表格，参考图支持框选和点取颜色。支持撤销与重做、触摸与键盘操作。站内原版 IrisLoom 复刻台可将当前列直接应用到纹样。
- EasyPalette 原版来源 Guzi2005/EasyPalette，Wiki 集成分支 f91578d。IrisLoom 复用本地 IrisVista 的 PaletteMakerNew，通过 tools/package-irisloom-studio.mjs 构建。
- npm run check 与 237 项测试通过。Edge 在 1366px 和 390px 验证拖动分界、图像取纹、原版回传 34 条色带、素材柜保存与重开。

## 2026-12-03 · 开屏人物沿地球弧线定位

- 按背景球面设置人物底部落点与径向倾角，窗口变化时同步重算；加粗入口像素字的笔画。
- Edge 验证五种横竖屏尺寸的落点和倾角，项目检查及 237 项测试通过。

## 2026-12-03 · 开屏封面适配

- 背景等比铺满；竖屏将旅行者和读者贴纸错位放在标题与入口之间。「进入WIKI」使用专用中英像素字体。
- Edge 验证五种横竖屏尺寸，项目检查及 237 项测试通过。

## 2026-12-03 · 配色卡与条带纹样分开编辑

- 影像详情可用当前原图取色。配色卡保存独立色值和可回读的 Wiki 图源，最多 512 色，可从素材柜继续编辑，导出 PNG / JSON。
- 条带纹样保留色带顺序、重复颜色和宽度，支持 IrisLoom JSON。64 色以内的配色卡可以另建等宽纹样。
- 通过 npm run check 和 236 项测试。Edge 验证资产取色、来源图回读、编辑后重开、另存条带纹样。取色页按截图工作流新写，独立域名配置在 wrangler.palettemaker.toml。

## 2026-12-03 · 来源地区定位图

- 有县级来源关联的凉山图版按图片数量展示定位图，高亮来源行政区并链接地区词条。Edge 验证无图、单图、多图布局与高亮。项目检查通过，全量测试 230 项通过，另有一项因缺少 norse-band-model.webp 失败。

## 2026-12-03 · 公共 Wiki 云端账户上线

- 正式域名接入 Cloudflare Pages 与 D1，支持邀请码注册、会话、退出与管理员账户管理。
- 通过项目检查和 230 项测试。正式域名实测读者注册、登录、退出、权限隔离与管理员后台，已清理测试账户。

## 2026-12-03 · 合并图版书目引用

- 来源图书及该条目页码集中在目录侧栏的封面链接。4327 实测“葫芦纹”书名从六处收拢为一处，页码从两处收拢为一处，链接显示 p78–p81。项目检查及 230 项测试通过。

## 2026-12-03 · 地区著录从国家起列

- 地区著录、国家详情和地图国家提示省略大洲名。浏览器核验布拖县图版，项目检查及 230 项测试通过。

## 2026-12-03 · 地区著录从大洲直接接国家

- 地区路径与世界地图国家页省略次区域层级。已在布拖图版核验显示，项目检查及 229 项测试通过。

## 2026-12-03 · 影像库地图与条目书签

- 恢复影像库桌面地图侧栏和手机地域导航。资料条目的分类、专题和属性标签统一排在标题下，沿用燕尾书签造型。Edge 已核对桌面与手机导航及“葫芦纹”的标签位置和外形，项目检查及 229 项测试通过。

## 2026-12-03 · 服饰地图滚轮缩放

- 连续滚动时围绕指针缩放缓存图层，停稳后恢复矢量细节；移除横向循环图幅并限制两侧平移范围。在 Edge 验证连续及反向滚动、指针锚点和左右边界。项目检查及 229 项测试通过。

## 2026-12-03 · 分开著录并列书名与民族地域层级

- 图书按版本语种显示主标题，中外书名、副标题各自著录。按扉页补全《中国彝族服饰》英文题名，并兼容旧资料库中的混排标题。
- 图版和专题地域按词表层级用半角连字符展示，民族及支系另列。凉山图版的文化地区链接保留，县级行政区代码单独关联。
- 在 Edge 核验布拖图版及两本双语题名图书的条目。项目检查及 229 项测试通过。

## 2026-12-03 · 图书目录摘录

- 目录支持多级缩进，优先使用印刷页码。八本书已记录核对过的 PDF 页序差值及适用范围。
- 原书目录缩略图同排展示，点选后定位到对应扫描页并可连续滚读。项目检查和 227 项测试通过。

## 2026-12-03 · 管理员 AI 资料整理

- 上传与快速收录保留手动入口，新增多目标网页及原文整理。逐项校验原文引句，管理员审核后一次写入观察、出处和双向关联。
- 模型配置仅在服务端读取，网页获取限制公网地址和响应大小；并发版本冲突整批回退，重复确认可安全重试。
- 项目检查与 225 项测试通过。临时库验证从生成到条目详情展示，无头 Edge 使用模拟接口验证选择、编辑和确认流程。

## 2026-12-03 · 穿戴配方目录与预览

- 半身裙节点卡片将纵向滚轮映射为横移，在两端恢复页面滚动；与书架共用边界处理。
- 模型按系列分组，博拉五种搭配共用一张目录卡。色卡联动穿搭图、彩色服装图和详情入口；乌克兰罩裙、腰带流苏按实际穿戴部位取景，悬停显示布料展开或腰带正视图。
- 配方查看器增加服饰、头发与饰品的角速度形变，单排动作图标加入往返转身和踏步旋舞。浏览器验证滚轮交接、图纸、色卡、局部取景及旋转动作。项目检查、218 项测试及公开构建通过。

## 2026-12-03 · 校录图书目录与书签标签

- 对照原书目录、篇首页和图版清单著录印刷页码。区分印刷目录、按正文重建的分篇和 PDF 图版书签；据原书编写的内容简介标明来源。76 种本地书均有内容简介，42 种书提供目录影像，可在条目中展开。
- 图书形式标签改为无描边的燕尾书签。Edge 在《东方服饰研究》条目实测 248 项目录、影像解码与标签样式，项目检查及 218 项测试通过。

## 2026-12-03 · 统一站内滚动条

- 横向溢出保留滚动、隐藏滚动条；纵向使用细滑块、透明轨道，去除两端箭头。剪贴编辑器与主站共用样式。
- Edge 实测半身裙卡片可横滑到底；主站与剪贴编辑器实测纵条宽 5px、横条高 0、轨道透明。项目检查及 218 项测试通过。

## 2026-12-03 · 顶栏下拉菜单按文字宽度展开

- 单列菜单从标签左边缘向右扩展至最长选项所需宽度，遇到窗口右边缘时按差值左移。
- 浏览器在 320、390、768、1440 像素宽度逐项检查文字与菜单边界。项目检查及 215 项测试通过。

## 2026-12-03 · 彝族裙裙头与悬挂裙配色

- 半身裙节点封面补入平铺裙卷起处的 1 至 3 片裙头，并依据第二张照片可见的色层整理 11 款悬挂裙。被上衣遮盖的腰部使用深色近似。17 个穿搭保持单排，可横向浏览。
- 浏览器验证可滚至末款，项目检查及 215 项测试通过。

## 2026-12-03 · 纹样浏览密度与彝族裙色卡

- 桌面纹样瀑布流按可用宽度排列，1440 像素窗口实测从三列增至七列，390 像素窗口仍为两列。
- 半身裙节点卡片按参考照片顺序呈现六条彝族裙的游戏模特穿搭。前五条中层沿裙围拼色，下接深色阔带、细滚边和彩色裙边；第六条使用青绿褶面与黑边。色值与裙身比例依照片近似重建。
- 验证：浏览器检查两种窗口与六款渲染，项目检查及 212 项测试通过。

## 2026-12-02 · 半身裙节点卡片

- 为节点样式总览制作四款百褶裙的游戏模特并排穿搭图，分别设置裙长、摆围、廓形、褶数和色卡。浏览器验证卡片加载，项目检查及 212 项测试通过。

## 2026-12-03

- 密码只需非空，注册和登录取消字符数限制。书目检索卡采用朝華打字機 WOFF2 子集；本地服务支持字体响应。一字密码注册及登录测试通过。

- 将服饰地图聚焦交给浏览器合成层，落点恢复矢量清晰度；省区共享裁剪，屏外循环图幅跳过绘制。Edge 同一窗口下每组双击新疆五次，帧间隔第 95 百分位从 157.5 毫秒降至 18.2 毫秒，复测为 7.8 毫秒。实测中途右拖、滚轮反向缩放、中俄区划、世界轮廓、循环图幅、移动端及减少动态效果；项目检查及 214 项测试通过。

- 服饰地图双击后在原世界底图上连续平移和缩放，中俄一级区划按底图经纬网配准并淡入，筛选结果与地址同步更新。Edge 逐帧验证底图持续挂载，实测两国聚焦后的邻国陆地与海面、区划双击、深链接和横向循环。项目检查和 212 项测试通过。

- 首页移除研究快捷入口，保留四个栏目；账户三角保持固定，悬停仅放大图标。项目检查及 212 项测试通过。

## 2026-12-02 · 帽型参数精调与图标点选

- 参照百褶裙编辑器使用细轨滑条与数值框，支持直接输入、原生步进、有效值实时更新、失焦/回车校正范围和步长；双视图锚点继续同步。
- 帽冠角数使用圆形与 3–8 角离散刻度，不再出现无意义的 1/2 角；褶数、穗线股数和四角锐度显示整数刻度。
- 帽型预设、顶部结构、挂件用带线性 SVG 图标的单选按钮取代下拉菜单，保持键盘操作、选中态和条件参数隐藏。
- 验证：npm run check、212 项测试通过；浏览器实测数值输入、越界校正、刻度点选、预设恢复、挂件切换及条件参数隐藏。

## 2026-12-02 · 帽型双视图与分段锚点

- 帽冠新增下腹、肩部、顶面三层独立宽度和高度，共六个倍率参数；旧配方省略时默认为 1，并约束分层高度顺序。
- 侧视图提供三层左右成对宽高锚点；俯视图显示实际采样投影轮廓、帽口、分层轮廓与圆檐，联动帽口半径、长宽比、外扩、圆檐和流苏方位。博士帽显示 45° 方板，并隐藏不适用锚点。
- 两张图纸支持拖动与键盘微调；拖动期间固定图纸比例，按参数范围与步进约束输入，保留三维视角；重新挂载展示内容时恢复图纸与当前参数联动。
- 验证：npm run check、210 项测试通过；浏览器验证肩部拖点、俯视长宽比、挂件方位、预设切换和博士帽方板控制；390px 窄屏无横向溢出。

## 2026-12-02 · 帽型剖面图与穿戴封面

- 贝雷帽与独立博士帽可在配方剖面图中拖动锚点，联动参数、三维模型与下载。贝雷帽移除四角软顶选项与经典博士帽配方。
- 帽子总览与四款帽子的卡片使用实际游戏模特佩戴图。节点样式新增「半身裙 → 百褶裙」入口，复用现有编辑器。
- 验证：浏览器实测帽口拖点、四卡同排和百褶裙入口。项目检查及 208 项测试通过。

## 2026-12-02

- 账户与后台角色文案统一为用户，注册页移除插图并重排表单，加入邮箱域名联想及密码显隐。桌面和手机交互核对通过，208 项测试通过。 · 参考照片校正软帽曲面

- 软学位帽帽冠由等宽直筒改为帽口收束、侧面渐扩、肩部回收的连续曲面；多角轮廓沿帽冠生长，棱硬度不再把软布侧壁压成直线。
- 收褶集中于帽口上方，向顶部衰减，并加入沿高度变化的褶线相位，减轻规则齿轮状轮廓。
- 通过 Blender MCP 导入并检查两款软帽正面、侧面、俯视和四分之三视角；保留原始对照场景，保存本地“帽型曲面修订.blend”。几何规则同步供站内预览、配方和下载使用。
- 验证：npm run check 通过；帽型和流苏物理 10 项测试通过。全量测试 208 项中 207 项通过，现有封面路径断言拒绝另一处修改使用的 /experience/icons/skirt-dance-poster.webp，与本次几何改动无关。

## 2026-12-02 · 博士帽独立节点、软学位帽与叙词表样式

- 硬方板博士帽从贝雷帽预设拆为独立“博士帽”节点，加入帽子汇总，提供独立透明封面、GLB、JSON 与可调详情页。
- 贝雷帽增加参考照片中的圆顶、多角软学位帽预设，支持帽冠角数、褶数、褶深和圆檐宽度；软帽从侧面帽冠悬挂流苏。
- 修复绕竖轴转动时中心锚点不动导致拴绳与流苏留在原方向：贴帽固定段跟随帽体，悬垂段保留世界空间重力、惯性和碰撞。
- 叙词表按大类分色，概念使用原版英文/中文；删除“按词表浏览本名录项目的关联概念。”。非遗领域与生物群系采用不同色彩的等宽单行色块，窄屏横滑，不增加说明小字。
- 验证：npm run check、207 项测试通过；公开构建包含 398 条记录、30 个模型。本地浏览器验证独立博士帽、软帽预设和旋转跟随；宽屏两组色块等宽同排，窄屏单行横滑。

## 2026-12-02 · 拼图墙馆舍图

- 两座馆舍使用裁去透明余边的拼图墙缩略图；窄屏增加机构行可用高度并缩减内边距。已验证 320、390、1280px 布局与图片加载。项目检查通过，全量测试中四角帽预设断言失败。

## 2026-12-02 · 帽饰结构预设与流苏重力物理

- 流苏由固定悬空曲线改为世界空间 Verlet/PBD 绳链：固定锚点、重力、长度约束、帽面/方板碰撞与按秒衰减阻尼；转动帽子产生惯性滞后与回摆，复位清空旧动量，退出释放模拟。
- 扩展帽口半径/长宽比、帽身高度/外扩、下圈高度、倾角、轮廓硬度、四角锐度、方板尺寸/厚度以及流苏方位/绳长/穗长/股数/粗细/散开/重力/阻尼，共 19 项数值参数与四个色区。
- 增加法式贝雷帽、克拉科夫男子四角帽基础帽体、经典博士帽三个可调预设；圆形开口过渡四角软顶，博士帽独立帽筒与硬方板。不适用参数隐藏，预设切换后镜头适配并保留方向。
- 新增 docs/HAT_NODES.md 记录参数含义、馆藏依据、预设范围及导出方式。GLB 为静态几何，JSON 保留完整参数与预设。
- 验证：浏览器核对预设、实际垂落、转动响应与条件参数；新增物理稳定、重力、长度、碰撞、复位/释放及真实三帽型碰撞测试。npm run check、npm test（205/205）、npm run build:public（398 条资料、29 个模型）通过。

## 2026-12-02 · 研究资料拼图墙

- 汉字书名加书名号、外文书名使用斜体；窄屏竖排隐藏条目小字，图片加载失败时重排区域。实测 1280、390、320px 下各分区铺满；项目检查及 203 项测试通过。

## 2026-12-02 · 游戏指南桌面菜单

- 悬停游戏指南时，在四个顶栏标签正下方展开统一菜单。浏览器核对左右边界及全部 17 项，验证末项点击跳转，项目检查及 197 项测试通过。

## 2026-12-02 · 入站封面

- 以游戏标题页分层原画制作横竖屏动态封面；首页并行加载，按钮、滚轮下滑或上划可进入 Wiki。更新人文机构与四个工坊导航图标。已验证三种进入方式、同标签页刷新及 197 项测试。

## 2026-12-02 · 配方参数四列与跨列布局

- 模型/节点配方参数常规排列改为四列，按标签与参数值的中英文显示长度自动跨两至四列。
- 贝雷帽调色和挂件参数沿用同一四列网格，硬度滑杆跨两列；容器不足 620 px / 320 px 时分别降为两列 / 一列，并限制跨列宽度，避免窄屏横向溢出。
- 样式仅作用于配方参数，不影响图书著录项。npm run check 与 npm test（197/197）通过。

## 2026-12-02 · 贝雷帽空腔、可调配方与下载菜单

- 标题下载入口统一为常规下载图标，展开模型与配方两个现有选项；仅有模型的条目保留对应单项。
- 按游戏贝雷帽旋转轮廓重建可调壳体，帽口不封底，外壳、下缘圈、薄边与内衬连续接合；修复初版内衬偏移造成的外露分层，以及短梗穿入帽腔的问题。
- 帽身、下缘圈、内衬、挂件可分别调色，附八色可选色卡；棱的硬度在柔和与硬挺轮廓间调整；挂件提供无、短梗、绒球、流苏，流苏沿帽外垂落。
- 贝雷帽实时预览与下载使用同一节点生成逻辑，模型 GLB 和参数 JSON 均导出当前参数；新增可重复生成默认资源的 tools/export-beret.mjs，更新默认模型、透明封面和目录封面。
- 验证：浏览器核对帽底、下缘圈换色、绒球与流苏切换、下载展开；测试覆盖空腔、内衬不外露、下圈独立颜色、硬度几何变化与 GLB 配色/挂件。npm run check、npm test（197/197）和公开构建（398 条资料、29 个模型）通过；流苏位置最后调整后五项专项测试再次通过。

## 2026-12-02 · 指南菜单列宽

- 菜单以游戏指南标签格为宽度基准，竖屏占两格、横屏占四格。浏览器核对三种宽度及文字无溢出；项目检查通过，全量测试中模型下载图标断言失败。

## 2026-12-02 · 游戏指南菜单

- 竖屏菜单按两列逐行翻出，横屏沿用四列。浏览器验证 320、390 和 1280 像素宽度及动画延迟，检查及 192 项测试通过。

## 2026-12-02 · 解放帽接面与预览交互修正

- 解放帽移除独立帽箍包边，帽舌上下层分别贴合帽筒表面，取消向内嵌入，外沿直接封厚；更新模型、透明封面及配方。
- 复位视角改为预览左下角方形单图标按钮，与右下角放大按钮保持一致。
- 全屏直接迁移同一三维画布及动作控件，关闭后放回原位置；旋转、缩放与动作保持连续。窗口尺寸变化按比例调整距离，保留当前方向和相对缩放。
- 模型全屏铺满统一纸色背景，取消上下深绿色框带；其他节点样式使用单行横向滚动窗格。
- 验证：浏览器旋转后开关全屏、全屏复位、横向节点栏及解放帽侧面检查通过；新增模型顶点检查保证帽舌位于帽筒外侧、无额外帽箍。npm run check、npm test（192/192）、npm run build:public（398 条资料、29 个模型）通过。

## 2026-12-02 · 帽子节点汇总与轻微透视

- 解放帽帽舌根部向帽筒内嵌入 12 mm，伸出部分平滑下弯，帽箍与帽舌使用一致色调；显示名称统一为“彝族解放帽”，仍保留无红条模型。
- 阿都女郎帽去掉密褶、厚顶圈和底部装饰，改为上下正圆、侧面连续弧度的帽筒，保留下部开口与薄内衬；重新导出模型、透明封面和配方。
- 复用游戏原有贝雷帽模型，三款节点样式收入与“发辫”平级的“帽子”汇总卡片；各款详情、模型与配方下载保留。
- 站内公共模型预览恢复 28° 轻微透视，保留扁平材质；按模型深度和容器宽高比适配镜头，静态模型窗口变化时保持相对缩放与方向。
- 验证：Godot 模型导出与 Blender 三款透明封面渲染成功；浏览器核对汇总入口、阿都圆弧帽筒及解放帽侧面连接；npm run check、npm test（192/192）与 npm run build:public（398 条资料、29 个模型）通过。

# W&W Wiki 开发日志

## 2026-12-02

- 服饰地图平移、滚轮与按钮缩放、双击聚焦改用逐帧缓动。世界底图横向循环，纵向限于南北边界；重复地图上的国家也可选择及聚焦。放大的搜索框移入地图，世界目录恢复国旗 emoji 并随附本地旗帜字体。Edge 实测连续横拖、上下限位、跨图幅聚焦、中俄区划、搜索与移动端目录；项目检查及 192 项测试通过。

- 游戏指南图标恢复四种站点色，顶栏整格悬停打开下拉菜单，下缘感应仅控制次级栏。收紧菜单间距，在 1280、390、320px 下验证指南项目均单行且无溢出。项目检查及 192 项测试通过。

- 服饰地图恢复旧侧栏中国、世界词表，按地域浏览 34 个省级地域、56 个民族和 212 个国家与地区条目。搜索改用绿色放大镜，移除民族与服饰类别筛选。地图支持右键平移、屏蔽右键菜单、沿地区轮廓高亮与双击聚焦；世界边界按底图图层绘制。浏览器实测德国、四川、俄罗斯一级区划聚焦、右键拖拽、搜索和手机目录，项目检查及 190 项测试通过。

- 游戏指南四列菜单按入口语义分别采用 17 枚 Tabler 线性图标；已验证图形无重复，项目检查及 190 项测试通过。

- 将本地阿都女郎帽接入节点样式，沿用原阿都帽生成器的喇叭形褶筒、织带帽圈与顶圈。新增无红色条饰的彝族解放帽，重做平顶扇面与收口倒角、4mm内衬、贴合帽箍和6mm厚圆弧帽舌；深色内衬帮助平涂预览辨认开口。两款均提供透明封面、静态三维／全屏旋转和模型、JSON配方下载，公开构建纳入帽饰模型。已核对4327节点列表、正侧面、底部开口及文件引用，npm run check、190项测试与公开构建通过。

- 游戏指南下拉按四列逐行同步翻出，桌面导航从顶栏下缘触发，次级栏紧凑收放。浏览器验证四列各 120px、次级栏展开 28px 和收起 0px；项目检查通过，工作区素材预览数量断言未通过。

- 服饰地图改为地图主视区、紧凑筛选栏与可展开结果列表。双击中俄国家面可查看中国 34 个省级区域及俄罗斯 83 个一级区划，支持移动端筛选、平移和缩放。已验证两国实图双击、返回及手机布局，项目检查与 184 项测试通过。

## 2026-11-30

- 从 Zotero 所藏《再见传统·叁》扫描件第 2 页提取有卷次标记的黄色原封面，替换误用的内页。

- 展览目录在竖屏使用单列主视觉，实测 390px 和 820px 宽窗口均铺满内容栏，横屏维持多列。项目检查及 184 项测试通过。

- 拉近百褶裙环舞的俯视镜头，让部分裙摆越过画面边缘；已核对封面静帧与 144 帧循环，项目检查及 184 项测试通过。

- 修正环舞姿势下旧袖片与抬臂衣袖重叠的轮廓，重渲动画和静帧；核对牵手、自转画面，项目检查及 184 项测试通过。

- 百褶裙封面扩为六人牵手环舞，自转时松手再合拢。已核对环舞和自转画面、动态及静态封面入口，项目检查及 184 项测试通过。

- 百褶裙编辑器封面改为三位不同发型、上衣配色的舞者围绕篝火踏步并轮流自转，裙摆随角速度展开。已验证动态封面、减弱动态时的静帧和编辑器入口，项目检查及 184 项测试通过。

- 展览目录收录中国丝绸博物馆摩洛哥传统服饰展，使用官方主视觉及条目页首海报，收录六张图集和按段落排列的四幅插图；正文为展览概述。已核对展览入口、海报尺寸、展期，项目检查及 184 项测试通过。

- 工坊百褶裙入口改为三位游戏角色的俯视群舞。六秒循环按逐帧角速度驱动裙摆骨骼，首页与减少动态效果模式使用静帧。已核对封面资源选择和入口跳转，项目检查及 184 项测试通过。

- 工坊颜色直接显示为无边框色块，色卡以勾号表示选中，裙片编号以贴边色带提示配色。核对桌面和手机的边线、内距与阴影，工坊检查及 184 项测试通过。

- 腰围与模特缩放解耦。裙型正视图支持拖动上中下三个节点，参数可随图纸保存。核对 50 与 110 cm 腰围下头发轮廓像素边界一致，并验证鼠标、键盘、预设和保存重开。项目检查及 184 项测试通过。

- 图书画册恢复绿色通栏双层书架，次级导航采用胡桃木面板。底座三等分，中央无字抽屉保留向上抽卡与键盘操作。已在三种窗口核对固定高度、开卡与筛选，项目检查和 183 项测试通过。

- 按站姿模特的双腿和鞋面截面限制试穿裙片收缩，旋转变形和选片共用接触边界。核对最小腰围、裙摆围、短长轴比与拖地裙长组合及三视图；项目检查和 183 项测试通过。

- 百褶裙区分新增操作与当前编辑项：从当前裙片插入、在新色带上继续编辑，图纸按身份显示保存新图纸或保存修改。工坊浏览器流程及 182 项测试通过。

- 百褶裙以模特鞋底为接触面，过长裙摆铺地起褶；接地部分转动时滞后且较少抬起。核对 40、102、120 cm 及三种视图，检查和 182 项测试通过。

- 图书画册采用双层胡桃木柜与整宽底座，中央检索卡从抽屉向上抽出。已在 1366×768、375×667 和 800×420 窗口核对柜体、拖动开卡、组合界面筛选和页面高度；项目检查及 181 项测试通过。

- 百褶裙侧栏对齐末端按钮和条带编辑列，窄屏支持八片同排。裙型、下摆、面料、条带方向及已存色卡改为直接点选。实测桌面和手机布局、色卡选用及工坊流程，181 项测试通过。

- 书目检索抽屉改为胡桃木色内凹拉手与浅纸纹目录卡，采用中文行内著录和下划线输入。新增出版社、ISBN 与内容关键词检索，补全按著录出版年筛选。桌面、375px 窄屏及多条件组合检索已核对，项目检查与 181 项测试通过。

- 百褶裙新增可点选、可拖接缝和褶数的正视图，侧栏书签与常用动作使用 Lucide 图标，统一按钮高度。增删移动裙片保留预览相机。核验桌面与手机拖动、按钮对齐，工坊浏览器检查及 181 项测试通过。

- 图书画册书架下新增可拖拉、点击和键盘开合的检索卡，支持题名或责任者、出版年代和在线阅读条件组合筛选。已用本地 90 册书目验证筛选、空结果与清除条件，项目检查及 181 项测试通过。

- 百褶裙编辑器使用游戏模特站姿展示立体试穿，裙腰贴合躯干，旋转时人物和裙子同步。切换至平面、扇形时人物随展开淡出。已在本地浏览器核对三种视图及试穿画面，项目检查和 181 项测试通过。

- 国家级非物质文化遗产代表性项目名录采用正式名称，简介收录三段原文，本站收录范围移入采集说明。已从目录卡片进入名录并核对子项面包屑，项目检查和 181 项测试通过。

- 中国非遗名录分页改为方框页码和前后翻页按钮，按可用宽度折叠页码。实测桌面显示十页、320px 窄屏显示省略号，页码直达、下一页及末页禁用状态正确；项目检查及 181 项测试通过。

- 技艺入口以圆形裁切窗展示延川布堆画，名称置于图下。实测桌面与手机入口均可进入词条，两个目录仍为矩形卡片；项目检查及 181 项测试通过。

- 服饰图鉴六个品牌色入口改为左上标题、下方居中线性图标，图形沿用各分类导航的符号。已验证桌面及手机横竖屏图标边界与满屏布局，检查及 181 项测试通过。

- 删除服饰图鉴首页重复标题，六块入口铺满次级导航下方的剩余窗口。前进、后退按钮间距调整为 6px。已核对桌面、手机竖屏和横屏边界，无页面溢出；项目检查及 181 项测试通过。

- 服饰图鉴入口统一至 assets，服饰地图使用 atlas，与五种资料分类平级。六块采用原画的青绿、蓝紫、珊瑚粉、浅黄等亮色无缝排布。实测桌面三列、手机两列，核对地图和影像入口与选中态；项目检查及 179 项测试通过。

- 服饰图鉴首页保留地图栏，主区改为模型、影像、纹样、配方和节点样式五个纯色方块入口；原套装筛选保留在套装索引。核对桌面三列、手机两列的方形尺寸、链接和索引路由，项目检查与 178 项测试通过。

- 将图书画册的深绿底色延伸至整个页面画布。桌面与手机截图取样确认第二层隔板下方和窗口底边均为 #1D4B45；项目检查与 178 项测试通过。

- 修复书架占位书脊交叠：按倾角和高度预留横向空间，并让倾斜书脊最低角落在隔板上。在 320、390、1024、1366 像素宽度逐一核对 149 个书脊与相邻封面，均有正间距。项目检查及 178 项测试通过。

- 研究资料总览参考艺术与文献馆首页的 1200 毫秒整屏切换，滚轮以缓入缓出衔接拼图墙和数字策展专题，抑制惯性尾段并支持中途反向。触摸沿用原生吸附，减少动态效果设置下跳过定时动画。浏览器验证落点、反向、尾段与路由清理；项目检查与 178 项测试通过。

- 补齐书架缺少的 11 张真实封面。10 个 ISBN 版本使用对应的 NeoDB、Amazon 书图及东方书店封面（汉服制作专业图解教程，商品 213308）；《少数民族民俗资料·中》来自本地 Zotero 扫描本 MUS6L4SS 的封面页。核对本地 89 本书均有封面，并验证 390px、1366px 窗口新增图片解码和中册词条；项目检查及 178 项测试通过。

- 图书画册整页改用品牌绿调出的深青绿底。更正本地书目的封面关联：《20,000 Years of Fashion》归用实拍封面，《少数民族民俗资料·中》显示书名占位。桌面、手机核对背景、分排及英文书词条封面，项目检查与 178 项测试通过。

- 图书画册两排使用到达窗口两边的胡桃木色隔板，隐藏分排标题与滚动条，保留独立滚动、键盘入口与淡彩书脊。按轮廓为 14 张封面单独设置书架裁切，保留词条原图。在桌面及手机核对隔板边界、滚动和封面；项目检查与 177 项测试通过。

- 艺术与文献馆词条首图等比缩小至原显示尺寸的 50%，右侧馆名单行贴底。研究资料的机构、展览和站点词条统一使用栏目下的 entries 地址，原 item 链接保留查询参数并兼容既有关联。已验证 1366、390、320 像素宽度及新旧地址；项目检查和 177 项测试通过。

- 图书画册改为两排独立横滚书架，按中文版本和外国图书分组，保留错高、斜靠的装饰书脊并随机分配品牌淡彩。收紧书架边距和行高，去除背景及区域框。已在 1440×900、1024×600 及 390×844 下验证两排滚动与词条入口；项目检查和 177 项测试通过。

- 站点栏目和研究资料拼图墙的站点卡片先进入站内词条，词条内提供官网。桌面横屏每行三个，缩小左右边距。已逐一验证三个站点词条，并核对桌面和手机布局；项目检查及 177 项测试通过。

- 馆舍词条首图统一采用中国非遗馆的响应式图高，宽高比达到 2:1 的馆舍独占一行，其余馆舍左图右名。已在 1366 和 390 像素宽度验证两馆图高一致及馆名位置，项目检查与 177 项测试通过。

- 研究资料总览的标签栏与其他栏目对齐，拼图墙改用大号粗黑栏目标题及小号图注。全站浏览历史控件改为右下角纵向浮层。核对 1920、1366、390 像素宽度及前进后退操作；项目检查及 177 项测试通过。

- 艺术与文献馆馆舍贴纸局部修复左下角水印，词条首图按原比例显示完整屋顶。已验证桌面及手机尺寸，项目检查和 177 项测试通过。

- 清理研究资料各次级标签首页的同名正文标题，书架直接接在导航下。浏览器逐页验证六个标签及博物馆分类标题，项目检查及 177 项测试通过。

- 人文机构的拼图墙、总览和分类卡片统一进入站内词条，官网收在词条内。两张馆舍贴纸放大并完整展示建筑，下方排馆名。已在桌面与手机宽度验证卡片和词条跳转，项目检查及 177 项测试通过。

- 鞋垫条目更名为「玫红镶边灰面鞋垫」，删除冗长说明及重复专题链接；独立模型移除人物动作，普通与全屏预览只保留视角操作。重建连续圆角、等宽的玫红包边并同步套装手持模型，更新透明封面。同组资产改为中央套装、四角部件的透明贴纸，下载改为标题右侧的图标按钮。已核对普通／全屏预览、包边及贴纸实景，npm run check、173项测试和公开构建通过。

- 发辫编辑器共用持续显示的毛玻璃底层；菜单切换通过相机取景避让，三维画布始终铺在菜单背后。横竖屏逐帧检查了连续切换时的透明度和画布尺寸。

- 菜单避让与相机取景统一为 480ms 缓动。将 WebGL 缓冲区重设移到布局稳定后的绘制帧，避免过渡中反复清空画布。已在横竖屏逐帧核对模特投影位置与比例。

- 竖屏辫型与尺寸改为左列发根定位、右列尺寸滑杆，定位键恢复为准星图标。

- 博拉套装改为穿在本站游戏小人身上的完整静态试穿模型，保留三件独立衣装。依据用户六张参考图整理五套独立搭配（湖蓝墨黑、象牙白宝蓝、象牙白青绿、白色深青拼袖口、草绿墨黑），加入对应帽子、珠串、耳饰、颈绳与长垂带；P1仅取镜面配色，领口统一依P2，P5/P6合并穿法。套装页、配方页和资料库接入五套预览、独立JSON下载、原图切换与Blender源；公开构建纳入相关模型及封面。已核对正侧面、全屏、原图对应和独立配方下载路径，npm run check、171项测试及公开构建通过。

- 重绘造型工具栏的耳饰、首饰、套装、附加发髻、发绳和发色图标，沿用同栏 24 格画布、圆角线端与 2 格线宽。

- 发辫节点编辑区在横屏、近方形窗口与竖屏下均从次级导航底边铺至视口底部；实测四种尺寸下左右贴边。

- 竖屏飘带编辑默认只显示编号和色块，一次展开一条的弧长、带宽与张角；验证切换与移除后参数保留。

- 清理人文机构、展览和站点的旧专题，旧链接转到对应栏目；服饰图鉴「全部」改为六个彩色方块入口。发绳支持增删飘带，逐条调整颜色、弧长、宽度及张角，兼容旧预设。

- 生产核对发现拉萨服配方 JSON 未进入公开构建，静态模块导入收到 HTML 回退页后中断主脚本。补齐必需配方文件并更新资源版本，重新核对构建产物和生产入口。

- 叙词表概念改为可点击的胶囊标签，省略翻译角标星号，保持原词条跳转。更新公开资源版本，准备合并发布中国服饰非遗目录、17枚官方目标图标、叙词表导航层级与面包屑显隐调整。本地已核对573个概念标签无星号、胶囊外观与跳转，npm run check和167项测试通过。

- 移除旧「书目」专题及其缓存入口，旧链接跳转至「图书画册」，保留单本图书和纹样出处。

- 竖屏顶栏右侧显示后退和前进按钮，已在书目页验证双向跳转及横竖屏切换。

- 手机竖屏次级导航缩小字号与图标，压紧换行间距；320px 和 390px 屏宽下每行高 26px，左边距 18px。

- 次级标签对应的落地页隐藏面包屑，依据现有导航配置判定页面层级，兼容资料库旧入口与筛选参数。更深层目录、概念和条目仍显示完整面包屑，保留前进后退操作。已核对技艺与目录、人文机构的隐藏效果，以及 UNESCO 名录和博物馆子目录的显示效果；npm run check及167项测试通过。

- 将可持续发展目标移入 UNESCO 非遗名录的叙词表层级，移除技艺与目录总页的并列卡片。名录页新增叙词表入口，按词表分组浏览关联概念，由此进入17项目标索引；目标与概念页面的面包屑同步层级。已实测完整入口路径和总目录移除结果，npm run check及167项测试通过。

- 缩小手机竖屏主导航下拉项字号，次级导航沿正文左边线排列。
- 在 Blender 重做博拉连肩、外翻领和裹裙搭量，按模特颈胸表面校正领片；补充参考图穿搭配方与 Blender 源文件。

- 新增可持续发展目标索引，使用联合国官方17枚中文方块图标；非遗条目按实际目标编号显示小图标并保留主要/次要关联，兼容原词表链接。统一面包屑字号、扩大分隔符开口并压紧次级栏下方间距。从中国非物质文化遗产网完整扫描3610个国家级子项，筛选录入227个服饰相关子项（101个项目编号），保留地域子项、官方著录与项目介绍，提供分类、年份、地域筛选及原档案链接。已核对桌面和390px窄屏、图标跳转及旗袍条目；npm run check、167项测试及公开构建通过，构建产物含全部图标和227份项目介绍。

- 恢复次级标签栏原有的字号、间距和窄屏换行，撤销竖屏单排压缩。

- 发股材质与发绳样式改为分段点选；色块移除外框。绳下散开仅在蝴蝶结与飘带下可用。

- 盘发发髻归入发辫目录。节点菜单统一使用半透明毛玻璃，视口避让与取景同步缓动；放大发根定位圆，角度和选点按钮各占一行。

- 附加髻可在组合预览中调整方位、仰角、大小与隆起。服饰资料库和换装加入拉萨服（博拉），由藏式外翻领衬衣、无袖裹裙与腰带组成。

- 节点样式新增独立的盘发发髻，可叠加于发辫；发辫目录新增环头冠辫，沿两鬓绕到后脑收尾，支持单圈与多圈。

- 人文机构详情将馆舍移至标题上方，通过精确显示区域裁掉顶部透明空白，联合馆名使用空格连接。著录项移至标题下，统一为有上下分隔线的属性表；接入右侧单列目录，并修正隐藏章节的目录高亮。公开构建纳入策展图片与机构标志，更新脚本和样式版本以发布近期的横向策展、透明图悬停和著录项调整。本地横竖屏及目录操作已核对，npm run check和161项测试通过。

- 竖屏发辫参数菜单铺至右边缘，压紧行距；发根定位与角度并排，人物取景随菜单实际高度避让。

- 修正发辫和飘带起转时的惯性方向；下垂部分按弧长分配关节，长马尾采用更密的分段。重新调节默认柔度、阻尼及末段滞后。

- 研究资料详情将省级地域链接内嵌于所在地文字，删除单独的省级地域著录项，并抑制关联区重复的地域链接；保留原有数据关联。官网改为著录项，显示可点击的完整网址。已在馆舍页面核对所在地全文、下划线、唯一地域链接与官网网址，npm run check和159项测试通过。

- 发绳在系绳处收紧发束，并按整圈宽度包覆各股。发绳面板新增“绳下散开”，可从系绳位置结束编织。

- 联合馆名改为同排文字，中间留一格。透明图片取消悬停矩形底色和边框，馆舍、纹样瀑布流及同类缩略图统一轻微放大。数字策展改为先随下拉平滑扩展封面至全屏，再抽走封面进入紧凑的横向瀑布流，继续下拉推动条目横向移动；支持键盘浏览及减少动态效果模式。已核对横竖屏、最右侧条目可达、透明悬停样式，npm run check和159项测试通过。

- 长飘带按当前身体与衣装的截面滑落，地面接触保留转身拖尾。发辫尺寸与珠径按头部网格高度显示，1x 为一个头高。

- 数字策展卡片铺满左右边缘，专题展品恢复透明、无缝与无衬线排版。游戏基础资产使用用户提供的店铺封面，加入磁性跟随及下拉向左抽走的入场交互；八角星专题先使用玉器封面。撤下公开关系图和研究资料维护入口。两馆组合归入博物馆，使用透明馆舍与下方双馆名卡片，按官网补充简介、馆藏、北京市朝阳区湖景东路16号及双向地域关联。横竖屏、封面滚动退场、透明图片和入口移除已核对；npm run check 与155项测试通过。

- 发辫采用四段连续回摆，垂带独立六段运动并保持弧长，上限增至 2.8 模型单位。修正发辫面板长度单位，并按长带范围调整预览取景。

- 辫尾粗细支持负值。编辫末段可逐渐增粗散开，马尾可调出扇形宽尾。

- 下垂发辫可按辫型与粗细自动估算柔度、阻尼和辫尾滞后，也可手调。马尾和细辫采用更柔软的默认值，转身时辫尾延迟跟随。

- 发辫新增发绳工具，可沿每条辫子调整位置、宽度及颜色，分别调节无结缠绕、蝴蝶结结翼和飘带。

- 压缩竖屏次级 tab 的上下留白、横向间距、字号和图标尺寸，固定为单排；更窄窗口可在该栏内部横向滑动。节点预览跟随导航新底边扩大可用空间。

- 压缩竖屏发辫与模特菜单，改为高透明毛玻璃，移除占行的小标题，尺寸、位置、颜色、材质等参数以单排排列。菜单限制在上半部并内部滚动，右下空间留给预览；预设缩略图向右横向展开。检查 390×844、320×640 竖屏下的尺寸、预设、五官与逐股材质菜单，无横向溢出。

- 重做摩梭上衣的旗袍式立领与斜襟。收整上衣领口，按导出网格的实际边界接上立领，领底位置与蒙皮权重逐点匹配；将粗圆管斜襟改成贴随胸前布面的薄窄镶边。同步套装、独立上衣的 GLB、Godot 场景与透明预览图。正面、侧面和斜侧面近景已检查，核对两套资源几何一致、其他部件与骨架动画数据完整，npm run check 与 149 项测试通过。

- 调整节点样式竖屏工作区，从次级 tab 栏实际底边铺到可视窗口底边，随导航换行、窗口大小及软键盘变化更新。工具面板在预览上展开并独立滚动，取消竖屏中挤窄模型的侧栏偏移。

- 为自由下垂发辫接入角速度与角加速度驱动的阻尼摆动。单辫、双辫、马尾、阵列细辫及贴头辫的垂落段随转动滞后、向外甩开并衰减回摆，发根和贴头段固定。造型重建、视角复位和长时间间隔会重置惯性；加入发根固定、马尾甩动、暂停复位、稳定性和帧率回归。

- 修正盘髻侧面悬出的问题，盘圈沿后脑曲面收拢，头顶辫段连续接入盘髻，发股截面随头部曲面转向。检查辫尾盘髻、贴头扁髻与 1–3 圈参数，补充后脑突出范围、辫尾位置及定位调节回归。

- 发辫编辑器将预设收进第二列工具栏，扩展横向预览。发根定位图标出建议区域；数字双击可编辑。每股可独立选择头发、毛线或丝带、调整颜色，毛线可单独调粗细。

## 2026-11-29

- 将 4327 预览和临时工作树中的开发内容合回主目录，统一从本地 main 分支维护 Wiki。
- 整合服饰图鉴、书架、研究目录和资料关系图。人文机构与中国民俗学网提供官网入口，31 个省级条目加入地方非遗网链接。
- 地域索引加入世界地图，可按联合国 M49 地区筛选并查找国家和地区。
- 整合百褶裙工坊、下摆轮廓编辑、图纸柜、剪贴体验和辫饰预览。调整顶部翻板菜单的展开速度、缓动和边线。
- 迁移验证：主目录通过 npm run check 和全部 141 项测试，已核对 4327 提供的关键文件与主目录一致。
- 重写仓库首页，用三张可点击的插图介绍图鉴、研究资料和工坊，加入可展开的看图问答与本地运行指南。
- README 改用带插图的纵向两级导航，移除早期占位题。统一首页、研究目录、书架与导航的“图书画册”名称。
- 游戏指南统一使用站点 favicon，移除旧绘本系列插图。README 导航收窄栏目列，21 个二级入口各自配上站内同款图标。
- 调整 README 阅读布局，栏目插图与名称居中，右侧逐项介绍 21 个入口，并重写项目简介。

## 2026-11-30 邮箱账号与管理员访问控制

- Node 站点新增邮箱注册、登录和注销。读者可以浏览，资源写入统一检查管理员会话。
- 提供按账户编号授予管理员权限的本机命令，账号与会话独立保存在 SQLite。
- 验证通过：`npm run check`、`npm test`（178 项），包括注册、重复注册、角色隔离、授权和退出后会话失效。

## 2026-11-30 管理工作台与邀请注册

- 增加后台条目搜索、新建和编辑、用户角色管理及邀请码签发与撤销。邀请七天有效且单次使用，首次安装可在本机签发。
- 验证通过：npm run check、npm test（178 项）。在隔离数据目录中使用 Edge 实测新建条目、查看用户及生成邀请码。

## 2026-11-30 管理后台与账户页沿用 Wiki 视觉规范

- 两页复用主站页眉、标志、标题、按钮和字体变量，移除后台独立定义的 Georgia 标题与深绿主题。
- 浏览器对照首页与后台，主标题、站名及正文字体栈一致。npm run check 和全部 178 项测试通过。

## 2026-11-30 调整顶栏账户入口

- 登录与个人账户入口置于顶栏最右，沿用 Wiki 宋体、纸色与线描图标，窄屏将栏目导航排至下一行。
- 浏览器在 1440 和 375 像素宽度下确认右侧对齐。npm run check 与 178 项测试通过。

## 2026-11-30 读者入口与账户页

- 顶栏右侧采用针线标记与独立登录、注册链接。账户页搭配游戏中的绣花上衣图版，邀请码仅在注册时填写。
- 浏览器核对顶栏注册跳转和登录切换。npm run check、178 项测试通过。


## 2026-11-30 凉山服装图谱、地方支系与县市地图

- 依原书著录《凉山彝族文物图谱·服装》，本地 OCR 共 84 页，按图注提取 219 幅图片并归为 198 个书内条目。书中裤脚分区仅用作章节。经典纹样旧专题跳转原书，书目及图版采用无标题著录列表。
- 凉山彝族条目依地方支系文献关联 7 个支系，按 18 个地区查图。四川地图可进入凉山、乐山及其 28 个县级单位。书稿、图像和 OCR 存本地，公开构建使用书目与图版索引。
- npm run check、181 项测试通过；独立静态构建通过，核验本地图版 219 个资源地址、书内索引、旧专题跳转以及市县地图。

## 2026-11-30 上线凉山彝族服装图谱阅读版

- 为原书增加 PDF 阅读入口，图版保留扫描原图。书末 22 幅纹义图去底后收入纹样库，使用标题行右侧图示。
- 著录分列所属支系和有依据的地区，州级行政区地图以正式名称链接。书页采用 p 页码、点线目录及胶囊属性标签。
- 本地资源存在性及重复加载检查通过，npm run check 与全部 181 项测试通过。

## 2026-11-30 全站发布

- 汇总图书封面、条目与预览更新。项目检查、181 项测试及公开构建通过，构建含 398 条记录和 27 个模型。

## 2026-11-30 · 图书逐页识读与延川技艺地域索引

两部 Zotero 扫描书共 333 页使用 Windows 中文 OCR。图书页支持全文查找、按 PDF 页码浏览、民族链接和自动分割的纹样候选。配色书保留扫描 RGB、印刷色标 OCR 和图版坐标。地域页依延川县、延安市、陕西省、中国、亚洲的上下级关系显示延川布堆画。项目检查通过，181 项测试通过。静态资源字面链接扫描发现 0 个缺失目标。

## 2026-11-30 图鉴入口构图

- 六个栏目图标移至右下并沿两边裁切。验证手机及桌面布局，181 项测试通过。

## 2026-11-30 页面切换

- 导航随正文就绪更新，旧页淡出、等待时显示加载环、新页淡入；移除书名上方重复栏目标签。项目检查与测试通过。

## 2026-11-30 本页目录

- 目录按内容宽度布局，二级章节缩进编号；竖屏展开与收起有缓动。浏览器逐帧检查与 181 项测试通过。
2026-11-30：独立技艺采用统一记录、目录与详情路由。技艺及套装按地域上下级筛选，技艺可与民族交叉筛选。逐页识读入口从书档索引生成。静态目标检查为 0，项目测试 181 项通过。

## 2026-11-30 目录阅读宽度

- 为章节标题预留独立文本列。实测图书馆条目在 390、820、1280px 下「著录项」均为单行，181 项测试通过。

## 2026-11-30 目录章节顺序

- 按正文节点顺序生成目录，简介定位到实际段落。已核对图书馆页面三种屏宽的章节次序，项目检查与测试通过。

## 2026-11-30 图书详情封面

- 按书架的 14 份封面轮廓生成透明裁切图，详情主图与放大预览共用。浏览器核对两处图片路径，182 项测试通过。

## 2026-11-30 书架封面入场

- 加载时先展示题名书脊，封面解码后从左缘转至正面；减少动态效果时直接切换。验证延迟加载及 183 项测试。

## 2026-11-30 书目抽屉

- 接合次级导航与书架木纹，U 形槽露出叠卡和索引签，抽屉前移后卡片向上放大。验证横竖屏和 184 项测试。

## 2026-11-30 抽卡与书脊动效

- 次级导航与抽屉共用木纹；槽口显示无字纸边。目录卡从槽口上抽放大，封面转正时书列同步展开。184 项测试通过。

## 2026-11-30 总览页导航

- 移除下拉与次级栏中的“全部”，总览页隐藏次级栏。触屏栏目名直接进入总览，箭头打开菜单。390px 下两个总览实测顶栏间距均为零，184 项测试通过。

## 2026-11-30 正式站导航更新

- 为导航脚本、栏目数据和样式更换资源版本，避免旧缓存混用；184 项测试通过。

## 2026-11-30 节点编辑与指南导航

- 节点编辑器占满页面视口，保留面包屑与历史按钮。指南菜单补齐 16 个章节和练习入口，横竖屏验证，184 项测试通过。

## 2026-11-30 下载按钮图标

- 模型下载使用立方体与向下箭头，配方下载使用折角文档与向下箭头，沿用圆形按钮。已核对两种图标及下载地址，184 项测试通过。

## 2026-12-02

- 竖屏账户折角与品牌标题行对齐，桌面横屏与完整顶栏对齐。已验证 320、390、1366 像素窗口及交互，项目检查通过；全量测试受并行地图改动缺少 atlas-map-view.js 影响。

- 账户折角与顶栏实际高度同步，悬停时折边展开、针形图标轻转，尊重减少动态效果设置。已核对 1366、390 和 320 像素窗口及账户菜单，项目检查和 184 项测试通过。

- 读者账户入口改为顶栏右上角纯色三角折角，展开后可登录、注册或进入已有账户。已验证手机注册、桌面登录，项目检查及 184 项测试通过。 · 图书引用与书架加载
图书文字链接包含书名号。书架分组内随机排架，按视口邻近程度请求封面。项目检查通过，184 项测试通过。

## 2026-12-02 · 服饰图鉴分栏布局

移除模型、影像、纹样、配方与节点样式列表里的资料库标题和重复导航。项目检查通过，184 项测试通过。

## 2026-12-02 · 游戏指南下拉导航

游戏指南菜单从首个标签向右铺满主导航，17 个入口按可用宽度分列。项目检查和 184 项测试通过。

## 2026-12-02 · 本地藏书版本著录
核对 76 本本地电子书，按书籍 ID 展示版权页识读、版本信息、目录与原书摘录；分别标明印刷页、PDF 页及电子导航来源。项目检查及 210 项测试通过。

## 2026-12-03 · 彝族黄伞开合模型

参照用户照片新增黄色油布伞面、10 根竹木伞骨、直柄与木滑套。Blender 生成器以固定长度撑骨求解滑套位置，导出包含收拢—展开—收拢动画的 GLB；站内节点样式提供开合按钮与精细滑条，保持透明背景和扁平渲染。修正多姿态形变模型的取景包围盒。

验证：Blender 检查展开、半开、收拢及伞下结构；101 个开合状态几何有效、撑骨长度保持不变；浏览器验证按钮、50% 半开及无控制台错误。npm run check、完整 214 项测试和新增取景边界回归测试通过；npm run build:public 成功（31 个模型）。

## 2026-12-03 · 图书页阅读与版本信息
图书专题归入图书画册，旧孤页显示 404 和正式入口。按识读索引生成按钮，版权证据改为 33 张原页图，档案编号移入著录项。浏览器实查中西文书名、封面高度、识读入口和旧地址，项目检查与 215 项测试通过。

## 2026-12-03 · 黄伞受拉伞面修正

将绕轴正弦收边改成相邻伞骨之间的弦面与圆弧内凹，伞骨尖端形成明确折角，布片中部形成浅槽；增加横向细分并保留开合折叠。重新导出模型与透明封面，保证重复生成时动画名称不受 Blender 自动后缀影响。

验证：Blender 俯视和斜视检查；五个开合状态边缘贴合伞骨、展开布片位于支撑弦内侧且低于伞骨；npm run check 和全部 215 项测试通过。

## 2026-12-03 · 黄伞结构避让与实时参数

将伞面、竹木骨架与下载模型统一到参数化生成器。撑骨铰点移到伞骨下方，滑套和顶巢留出环形孔，折叠布面向外收褶；依据骨数与粗细计算铰点间距，避免布面穿骨、穿中杆及撑骨根部互相挤穿。新增 12 项尺寸／曲率／连接参数、8／10／12／16 骨点选和三组颜色，滑条配数值精调；下载模型保留当前配方、姿态与开合动画。Blender 由相同 GLB 导入验证并更新透明封面。

验证：布面与伞骨／撑骨最近距离、布面与中杆间距、联动杆长及参数边界回归检查通过；浏览器验证 16 骨加粗、半开和实际模型下载，下载文件含 21 个形变目标及开合动画。npm run check、全部 218 项测试、npm run build:public 通过。

## 2026-12-03 · 平塘海葩苗海贝头圈

新增甲茶镇上林村的海贝头圈节点，并在苗族词条提供入口。参照佩戴照片生成斜绕头部的双排海贝，可调整染色、大小、层数及佩戴位置。详情页收录 linman 的原帖、参考照片与二维码。

验证：浏览器检查默认佩戴效果、参数输入、键盘定位和模特点选开关。npm run check 通过，npm test 全部 225 项通过。

## 2026-12-03 · 模特头顶与海贝头圈封面

在 Wiki 三维预览中收合发帽顶部的小开口。海贝头圈节点卡片改用默认双排模型的侧面佩戴图，详情页保留原始参考照片及出处。

验证：浏览器加载三维模型并生成封面，核对成图。npm run check 和全部 230 项测试通过。

## 2026-12-03 · 诺斯头环、条带腿套与连续布带结

头带与发带目录收录海贝头圈、诺斯头环。诺斯头环配羊毛、亚麻或丝绸头巾，可调染色、尺寸和佩戴位置。新增独立腿套节点，联动调节长度及上下端，支持厚度、下摆外扩和六色条带。两种新节点的封面均来自默认模型。

发绳与系结腰带使用同一条带建模单耳结与蝴蝶结，连续贯通两端、围绕段和结耳。穿绕方式参考 CLO 的 Knot / Ribbon 教程：https://support.clo3d.com/hc/en-us/articles/115013661487 。

验证：浏览器核对两种新节点的实际佩戴和调参、发绳及腰带结型切换；索引拓扑检查验证单连通布条和两个裁切端。npm run check 及全部 233 项测试通过。

## 2026-12-03　维吾尔民间印花布与木模戳

- 在图书画册收录《维吾尔民间印花布图案集》，据扉页与版权页著录责任者、版次及印制信息，关联维吾尔族。保留用户所给封面与版权页，未拆分图案。
- 工坊新增木模戳编辑器，从参考照片提取 19 枚印面，支持调色、旋转、缩放、镜像盖印、撤销与导出 PNG。
- 验证通过 npm run check 与 npm test（233 项）。在浏览器验证工坊入口、19 枚印面加载、盖印、导出与撤销，并核对图书封面、责任者与民族双向链接。

## 2026-12-03　工坊作品缩略图与工具图标

- 桌面的最近作品与素材柜从保存数据绘制缩略图。条带按实际宽比显示，裙图使用分层展开图，剪贴原稿复用编辑器的 SVG 导出器，导入图片显示原图。
- 重绘木质素材柜与扇形条带色样图标，更新条带工具简介。
- 通过 npm run check、npm test。使用独立浏览器缓存验证四种预览均能解码、缩略图可打开相应编辑器，以及手机宽度下的排版。

## 2026-12-03　首页标语与封面字体

- 页眉副标题更新为「世界民族服饰的构成语法」，首页标语更新为「以针线为索引，探索世界」。首页标语与封面「进入Wiki」共用朝華打字機字形子集。
- 在 1366 和 375 像素宽度验证封面进入交互及实际渲染字体。项目检查与 237 项测试通过。

## 2026-12-03 · 账户角标

右上角针形图标在悬停、键盘聚焦或点开时向上滚动，按会话状态显示「登录」或「我」。项目检查与 237 项测试通过。

## 2026-12-03 · 个人主页排版

统一品牌文字与三角返回入口，调整账户表单并分行展示个人资料。项目检查和 237 项测试通过。

## 2026-12-03 · 控件悬停提示

主站、账户及管理页的控件提示使用纸色与细边线，支持键盘聚焦和 Esc 收起。本地 Edge 验证返回入口提示的显示和收起，项目检查及 237 项测试通过。
## 2026-12-04 · 图书封面与目录阅读

- 图书首张封面省略图下注字。目录页码统一带 p 前缀，已校对的页序差值收在折叠项内。扫描图同排展示，点击后从所选页开始纵向连读。
- 在 390px 和 1280px 窗口验证馆藏服饰封面、目录页码、十张缩略图同排及点击第三张后的阅读位置。项目检查和 268 项测试通过。


## 2026-12-04　黔东南节庆与服饰图书关联

- 核对两张目录扫描图，均为同一版面，条目保留 PDF 第 5 页。
- 依据目录建立苗族、侗族、水族及革家人关联。书名下用同色书签链接民族或族群页面，可从对应页面返回图书，并可用族名检索图书。革家人单列为族群。
- 浏览器核对标签颜色、四组往返链接、检索结果及目录图数量。项目检查及 269 项测试通过。

## 2026-12-04　Folk Costumes of the World 责任者与版本

- 分列 Robert Harrold 著、Phyllida Legg 绘，记录 1978 年初版和 1999 年修订增订版及馆藏出处，原封面所标 1989 年待核。
- 1999 年版关联 Internet Archive 的封面、扉页、版权页与目录。逐页清单和阅读器数据核对了扫描叶号与阅读器页序。
- 验证浏览器详情、绘者检索和同版 ISBN／年代组合筛选，项目检查及 283 项测试通过。

## 2026-12-04　图书版次与目录栏

- 在元数据栏按版次分组，缩进对齐历史书名、出版地、出版社和 ISBN。无目录文字或目录扫描图的图书省略目录栏。
- 桌面和手机宽度验证了两个版本的字段层级、原页链接、空目录隐藏及已著录目录展开。项目检查与 283 项测试通过。

## 2026-12-04　折叠版次并去重条目关联

- 图书元数据中的其他版本默认折叠，点选版次即可展开该版的缩进著录项。
- 页面关联统一排除已在标题书签中出现的目标，筛除后无关联时移除整个栏目。
- 浏览器验证两版折叠、键盘展开、点按收回及跨图书去重。项目检查和 284 项测试通过。

## 2026-12-04 · 日本樱纹图版

从署名赏录园的图版提取基本纹和 20 个变体，录入日本地域、日语别名和来源，首页简介链接图版索引。核对 21 个详情路由及图片路径，项目检查与 310 项测试通过。

## 2026-12-04 · 艺术与文献馆建筑标志

机构卡片与详情页共用双层构图，将用户提供的馆标置于建筑左上后方。已核对标志文件哈希，项目检查及 317 项测试通过。

## 2026-12-04 · 中国艺术研究院建筑封面

机构卡片与详情页使用透明建筑展示图和院标，详情页提供用户原照。项目检查与 317 项测试通过。

## 2026-12-04 · 研究院立面横向校正

基于原照重新生成近正视展示图，调整院标合成区域以容纳宽幅立面。项目检查及 317 项测试通过。

## 2026-12-04 · 机构建筑拼图编辑

有内容编辑权限的管理员可分别调整院标与建筑的位置和缩放，通过带版本校验的编辑接口保存。访客点击拼图可放大。Edge 验证条目入口和模拟保存后的放大预览，项目检查及 317 项测试通过。

## 2026-12-09 · 飞书录入阶段回填与封面替换

- 图书表 144 条已上架书目「录入阶段」设为「在库」（134 条批量更新 + 3 条原已在库 + 8 条补名后回填）。机构表原无该字段，新建 select（信息准备 / 在库 / 验收完毕）后把 17 个机构全部设为「在库」。
- 机构表 3 条占位行回填为站内已有的中国艺术研究院、中国艺术研究院艺术与文献馆、考纳斯理工大学，另新建布鲁克林博物馆与中国工艺美术馆·中国非物质文化遗产馆 2 条；机构类型补「专题图书馆」选项。
- 补全 9 条无「图书名」的记录：按 ISBN 与著录责任者反查站内书目确认均已上架，外文书按规则把外文原名写进「图书名」。其中《北方四少数民族民间图案及缝布艺术作品集》由封面视觉识读补名，作者由「胡秀洁」按封面与备注核实改为「胡秀杰」。2 条自始空白的记录按用户要求删除。
- 《Needlework through History: An Encyclopedia》封面换成用户提供的新图（`public/assets/needlework-through-history-cover.webp`，329×522），`data/records.json` 的 `media.path` 同步更新。
- 项目检查通过（398 文件）。当时 `npm test` 400 项中有 5 项失败，均为 `node-braids` 相关：该项已重构为 `node-hair` 的子卡片，测试断言仍按顶层节点查找，与本次改动无关。该断言随后已在提交 `8b417c5` 同步更新，现 `npm test` 400 项全过。
- 部署 `https://46fb18dd.ww-wiki.pages.dev`，无头 Edge 截图确认详情页显示新封面且无裁切。

**踩坑**：`field-update` 会删除提交列表之外的选项，而 `field-list` 只返回前 50 个（实际 135 个）。第一次按回填前快照重建选项列表，误删了刚加的 8 个书名选项，导致 8 条记录书名被清空。正确做法是选项列表取「field-list 返回 ∪ 全部记录在用值」，并在 `field-update` 后等待约 8 秒再写记录，否则 `record-batch-update` 仍按旧字段定义校验而报 not_found。

## 2026-12-09 · 旗袍布料解算与节点样式发型体系

- `garment-patterns-model.js` 新增 `axisLoft()` / `axisRingPoints()`：袖环改为沿手臂轴线建立正交标架生成，袖口不再恒平行于地面。裸臂中心线抽成共享常量 `ARM_PROFILE` + `armSectionAt(y)`，袖子中心线与环半径都跟随手臂，袖口滚边用 `axisRingPoints()` 收口。袄裙阔袖与蕾丝珠同改。修复前袖口中心偏离手臂中心 0.024 导致穿模。
- 新增 Verlet 布料解算 `createClothSolve()` / `stepClothSolve()`：从 index buffer 建邻接距离约束，顶部 pinRows 钉固、权重按高度渐变、collider 软回拉；`updateGarmentPhysics()` 在原 twist 逻辑后按摆动能量驱动，静止后 `settled` 跳过。旗袍袖子（pinRows 2 / stiffness 0.70 / gravity 0.30 / collider 0.20）与衣身、袄裙袖子与裙身均接入。
- 节点样式新增「发型」父卡片，「发辫」收为其子卡片；`indexItems()` 改为递归遍历，使任意深度的子卡片都能按自身 slug 寻址。
- 接入 11 款游戏内发型：7 款参数化发型（`garment_lab` 的 `HAIR_SLOT_OPTIONS`，由 `tools/export_wiki_hair.gd` 导出）与 4 款员工纸偶发型（`PaperDoll.hair_style` 0–3，由新增的 `tools/export_wiki_hair_legacy.gd` 导出）。其中「双侧麻花辫」符合发辫定义，收进「发辫」卡片。
- 新增 `public/library/hair-styles.js`、`hair-style-page.js` 与 `public/assets/node-styles/hair/` 下 11 个 GLB + 封面。发型详情页加「斜侧 / 侧面 / 背面 / 正面」视角切换，脑后马尾与发髻可从侧面、背面看清。
- `library.css` 新增 `.hair-view-angles` 分段按钮样式。
- 项目检查通过（398 文件），`npm test` 400 项全过，`npm run build:public` 完成。

**踩坑**：`VolumeDoll.configure()` 在 headless 下会中途退出（先建的平面插画与 rig 阶段失败），`_build_volume_head()` 根本没跑到，`hair_root` 是空的。导出脚本改为只搭最小 rig（`body_rig` + 直接调 `_build_volume_head()`）后正常。另外 `ShaderMaterial` 的 `use_vertex_color` 参数为 null 时 `bool(null)` 会报「Nonexistent 'bool' constructor」，要写成 `== true`。

## 2026-12-09 · 路由加载提示恢复青色与无框样式

- `8b417c5` 把加载层从 `.route-loading` 换成 `.boot-layer` 时重做了样式：颜色写死成 `--boot-sage: #6B7F5E`（灰橄榄），route 模式加了 `1px` 边框与纸色底，spinner 缩到 3.2rem×2.6rem，位置也从视口正中改成 `padding-top: 36vh`。
- 恢复为原 `.route-loading` 的观感：`--boot-sage` 改回 `#247d72`（与主样式表实际生效的 `--sage` 同值）；route 模式去掉边框与底色、spinner 回到 5rem×4rem、位置回到视口正中，文字改回 serif 1rem 青色。
- 保持 `boot.css` 自给自足：颜色直接写死进 `--boot-*`，不引用主样式表变量，主样式表缺失时失败卡片仍然可读。`--boot-line` 随边框一起移除。
- 验证：`npm run check` 通过（398 文件），`npm test` 400 项全过，`tests/boot-fallback.test.mjs` 5 项通过；无头 Edge 截图确认 route 模式为青色、正中、无框无底色。

## 2026-12-09 · 脸型选项彻底移除

- 之前只删了界面入口（`model-toolbar.js` 的 `optionIcons.faceShape` 与 face 面板选项、`profile-wardrobe.js` 的脸型选择行），塑形逻辑与后端白名单还留着。这次清干净：
- `avatar-appearance.js`：删掉 `Head2` 的脸型塑形分支（`slim` / `round` 脸颊缩放），`originalGeometry` 不再登记 `Head2`，`update()` 的分支回到「Smile 走表情、其余走眼型」两路。`Head2` 在肤色基准（`baseSkin`）与头饰贴合（`braid-renderer`、`shell-band` 等 `targets`）里仍在用，未动。
- `cloud/accounts.mjs`：`wardrobeKeys` 移除 `faceShape`，存量装扮配置下次保存时自动剥离该键。
- 验证：`npm run check` 通过（399 文件），`npm test` 400 项全过；全仓 grep `faceShape` / `脸型` 在源码、样式、SQL 中零残留（构建缓存 `.wrangler/tmp` 与本地 `data/accounts.sqlite` 的 1 条历史值除外）。
- 遗留：线上 D1 的存量 `faceShape` 未清（wrangler 远程查询当时网络不通）。前端已不读取该键，后端保存时自动剥除，不影响显示。

## 2026-12-09 · 艾格拉线圈可读性与彝族头帕模型（随本次提交一并入库）

- `experience/aigala/mesh.js`：线圈数改为「每声明圈数一圈」（`baseStrands = round(turns)`），线径范围放宽到 1.6–4.6mm，径向分段 6→8；靠近中心处按 `thin` 收细并补圈填满带面，相邻线圈交替抬高 `lap`，加深底面 AO（0.26–1.0）让圈间缝隙在任意缩放下保持暗部。`userData.strandCount` 改存 `baseStrands`。
- `experience/aigala/preview.js`：新增 `options.framing === 'diamond'`，镜头只框住缠绕的眼部本体，让单圈毛线在缩略尺寸下可辨；默认 `'full'` 仍框住整个吊坠。
- `library/ethnic-pendants-page.js`：德昂艾格拉页启用 `framing: 'diamond'`。
- 新增 `public/library/yi-headwrap-model.js`：彝族瓦片头帕几何（WrapCap / WrapBrim / WrapTail / WrapTies 四类节点，坐标空间同 `scalp-surface.js`），导出 `WRAP_DEFAULTS`。**目前没有任何页面引用它**，属预研件。
- 验证：`npm run check` 通过（399 文件），`npm test` 400 项全过。

## 2026-12-09 · 慢加载不再显示带框按钮（补 d0d8ff3 的漏项）

- `d0d8ff3` 合并了 boot / route 两套加载样式并去掉 `.boot-fallback` 里的带框按钮，但漏了一处：
  `boot.js` 的 `slowTimer`（`SLOW_AFTER = 16000`）在加载超过 16 秒时仍会 `actions.hidden = false`，
  把 `#boot-actions`（带边框的「刷新本页」「返回首页」）放出来。这正是「偶尔 fallback 到带框版本」的来源。
- 现在慢加载只把文案换成「加载时间较长」，带框按钮留给真正失败的 `fail()`。
- 验证：`npm run check` 通过（408 文件），`tests/boot-fallback.test.mjs` 5 项全过。
  `npm test` 400 项中 4 项失败，均为 node-yi-headwrap 接入后断言未跟上，单独 stash 本文件后依然失败。
- 部署 `https://b0b04d8a.ww-wiki.pages.dev`；线上校验 boot.css 含 `#39b8a6`、route 无边框、
  boot.js 慢加载不再放按钮、atlas.js 无「套装」标签。无头截图抓到慢加载态：青色纺车 + 无框 + 无按钮。

## 2026-12-09 · 彝族头帕接入收尾：恢复被清空的模型、补封面、断言跟上

- 工作树里 `public/library/yi-headwrap-model.js` 被清空成 0 字节，而 `yi-headwrap-page.js` 仍在 import
  `WRAP_DEFAULTS / buildYiHeadwrap / attachCrownBraid`。`npm run check` 只查文件存在、不查导出符号，
  所以这种断链能通过检查，但浏览器在模块链接阶段就会让整个 `asset-preview.js` 图失败。
  已从上一轮构建产物 `dist-public/library/yi-headwrap-model.js` 恢复（247 行，千层人字折布 + 盘辫合成版）。
- 新增 `public/assets/node-styles/yi-headwrap.webp`：按其它帽子封面规格（510×480、透明底、头肩裁切）
  离线渲染。渲染脚本 `.local-development/render-headwrap-cover.cjs` 只收掉会被头帕压住的 `LowBun*` 与
  `_MeshInstance3D_8`，保留发际与鬓发，与头帕页的隐藏规则一致。
- `tests/asset-preview.test.mjs`、`tests/hat-node-preview.test.mjs`：头帕是页面内合成卡片（不进 manifest，
  因此不触发个人主页换装的连带要求），排在 manifest 帽子之前，断言按四顶帽子更新。
- 新增测试「彝族头帕详情页渲染合成节点页，模型模块导出齐备」：校验页面结构，并直接 import 模型与盘辫路径
  模块确认导出存在——这类断链以后会被测试拦住，不再只靠构建产物兜底。
- 实测（项目服务器 + 无头 Edge，1440×1100）：页面标题正确、画布 761×468、9 个滑块、2 个节点开关，
  无控制台错误、无失败请求。交互逐项采样截图哈希：关闭千层片画面变化、重新打开后像素级完全恢复、
  「叠压层数」拉满触发重建（读数 10）、切背面视角生效且 `aria-pressed` 同步。
- 验证：`npm run check` 通过（408 文件），`npm test` 401 项全过，`npm run build:public` 通过，
  产物含 `library/yi-headwrap-{model,page}.js`、`library/braid-crown-path.js` 与封面，且已进入版本化镜像。
- 清理：删除 7 个一次性排查脚本 `tools/tmp-*.mjs`。

## 2026-12-09 · 头帕封面重渲（补 e2c1171 的漏项）

- `e2c1171` 入库的封面其实是「隐藏 HairCap/HairPart」那一版渲染结果：人物是光头，与头帕页和
  其它帽子封面的带发造型不一致。当时改了渲染脚本的隐藏规则却没重渲，看图时看到的是旧文件。
- 改为只收掉 `LowBun*` 与 `_MeshInstance3D_8` 后重渲，`public/assets/node-styles/yi-headwrap.webp`
  16992 字节，线上哈希与本地一致（`6b4efc32…`）。
- 验证：`npm test` 401 项全过，`npm run build:public` 通过；
  部署 `https://700538c7.ww-wiki.pages.dev`，线上帽子汇总页五张卡片齐全、头帕页渲染正常、
  顶栏青色 `rgb(57,184,166)`，无控制台错误、无失败请求。

## 2026-12-11 展览与机构录入

按阅读顺序编辑封面、名称、著录项与简介，复用详情渲染预览。支持拖入、粘贴、替换封面及搜索关联项。npm run check 通过，Edge 模拟验证类别切换、预览往返和保存失败保留输入。npm test 428 通过，资料库、拉萨配方和模型目录共 4 项失败。

## 2026-12-11 正式站研究资料在线录入

内容管理员可从机构和展览列表新增、从详情编辑。生产 Worker 复用账号授权和本地字段校验，D1 保存字段差异与版本号，R2 保存封面，目录、检索数据及分享页读取线上版本。首次部署需应用 cloud/research.sql 并绑定 RESEARCH_MEDIA。npm run check 通过，npm test 438 项通过，含内置条目校验、权限、上传读取和版本冲突。

## 2026-12-11 馆舍轮播与录入入口

机构、展览新增入口改用圆角方形加号。轮播放宽至 97vw，放大馆舍，悬停和键盘聚焦上拉馆名与管理员编辑键，触屏直接显示。无图机构收在下方文字索引。Edge 模拟内容管理员在 1440 和 390 像素宽下核对轮播和按钮尺寸、悬停显隐及横向溢出。npm run check、npm test（438 项）通过。

## 2026-12-11 档案编号与侧栏滚动

统一书目与资产的档案编号字段，移除正文和文件来源内重复的编号，研究条目的 WW-R 编号归入著录项。目录与地域侧栏独立滚动，按可视区域调整高度。Edge 核验八达晕纹、樱纹和摩梭套装；400px 高度下测试侧栏触底与正文滚动。npm run check 通过，npm test 440 项通过。

## 2026-12-11 内容标记与全局搜索

区分 AI总结、AI翻译与直接引用。纯翻译并列显示原文标，管理员可改标；布鲁克林博物馆简介按对应原句标为翻译。登录角下半区加入透明放大镜，复用全站检索框。Edge 在 1440px 和 390px 下验证点击搜索、结果及双标，npm run check 和 443 项测试通过。

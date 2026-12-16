# 编结建模与资料边界

## 两个入口

“技艺 → 结艺 → 中国结”按手工艺著录。用途、传承、结名需要文献或实物证据。节点样式的“绳结”按可操作的几何图样组织，中文名只描述形状。两者可通过技术说明互访，不能据轮廓相似推定产地。自动生成教程不收录、不引用。

[Decorative knots](https://www.knotplot.com/deco/) 的 35 款沿用原编号。原图仅在详情侧栏外链，失败时仍可回原页。模型、封面和挂饰由本站代码生成。原图只有正面，隐蔽段、透明端点和挑压次序属于推定。11sep03a 和 3sep03k 为适应悬挂增加了连接段。不要将几何练习当作可照做的编法。

## 阿什利与服饰

[KnotPlot 的 Ashley 页面](https://www.knotplot.com/Ashley/) 是找书的线索，逐结依据 [Clifford W. Ashley, The Ashley Book of Knots](https://www.paracordplanet.com/content/Ashley_Book_Knots.pdf#page=101) 的印刷编号。

| 编号 | 原书所述 | 建模时优先核对 |
|---|---|---|
| 599、604 | 中国纽扣结，599 用在内衣和睡衣上，604 的两尾偏心 | 扣头背面两尾出口、扣襻开口大小 |
| 629 | 由中国蝴蝶结演变的四环纽扣 | 比较紧收和放出环耳的两种轮廓 |
| 811、813、814 | 中国蝴蝶结的不同形式，813 可作坠饰末端，也可同其他结组合 | 先核对两股的走线和背面，再把环耳用作与其他挂饰连接的位置 |
| 1410 | 织工结一节举爱尔兰粗纺布接纱的例子 | 只作为纱线连接资料，不能据此命名爱尔兰装饰结 |

[Knot Carpets](https://www.knotplot.com/carpets/knot-carpets.html) 描述无限多个五重对称平凡结组成的链环及桌面背景用途。缺少经纬、绒结、实物对应记录。暂不并入棒针或地毯编织模拟器。

## 生成与检查

- 参考[典型结艺产品三维结构快速设计方法](https://www.jcad.cn/article/id/4901cb39-fcda-4729-a606-e92b61f28b02)，把走线与截面分开处理。knot-patterns.js 保存扇区内的角度分数、半径百分比、绕行步长与重复数。knot-model.js 负责闭合、按弧长采样、求平面交叉、分配挑压和局部接触松弛。收紧会牵引内圈，不能由该参数推断实物受力或绳长。
- Conway 输入仅实现 ±1 至 ±9 的整数缠结分子闭合，用交叉数、镜像和奇偶分量做回归。任意形状生成的图案按[算法设计](https://archive.bridgesmathart.org/2012/bridges2012-377.pdf)单列，不能拿来补传统归属。
- knot-contact.js 用线段间最近点调整两股间距。尤登帽和冬帽保留各自穿绳点与翻折动画。腰带和发带通过相邻切向量间的最短旋转传递宽度方向，限制连续帧的扭转。[不可伸长缎带研究](https://doi.org/10.1111/cgf.12753)供下一步验证长度与弯曲约束。当前实现没有引入论文求解器。
- [IMC-DER](https://github.com/QuantuMope/imc-der) 与 [ElasticKnots](https://github.com/EPFL-LGG/ElasticKnots) 可用于离线比较接触、回弹和弯曲。今后比较时固定端点、直径、总长与拉力，测最小间距、长度误差和结心空隙。仅凭展示图无法判断收紧程度。
- [Sketchfab 中国结示例](https://sketchfab.com/3d-models/chinese-knotting-5754888932e249aa9c3f0022c9867eac) 可旋转检查上下关系。翻领、蝴蝶结和领带也可用此类多角度参考核对折线与遮挡。模型使用权与资料出处另行核实。

启动本地 Wiki 后，令 WIKI_URL 指向服务根 URL，运行 `node tools/render-knot-covers.cjs`。工具使用 playwright-core、Edge 和 sharp，仅渲染本地代码。运行 `node --test tests/knot-model.test.mjs` 检查直径、闭合、两股间距、换装和缎带。

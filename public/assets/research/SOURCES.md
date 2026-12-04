# 研究专题图像

- `game-basics-cover.png`：用户提供的《Clipboard - 2026-10-15 11.28.26.png》，直接引用。
- `eight-pointed-star-cover.png`：用户提供的《红山文化晚期八角星形玉器.png》，直接引用。
- `china-ich-museum-cutout.png`：用户提供馆舍照片，经内置 image_gen 抠图，RGBA 透明底。两馆名称使用页面文字显示。
- `cnarts-library-building-cutout.png`：用户提供的带百度百科水印的中国艺术研究院艺术与文献馆馆舍照片，经内置 image_gen 抠出主体建筑与地面景观；保留左下水印及其原图背景片段，其余天空、邻近建筑与道路透明，RGBA。
- `4dculture-brand.png`：取自 [4DCulture 平台页首的官方标识](https://platform.4dculture.eu/wp-content/uploads/2023/01/Sem-titulo-1-3.png)，图形及字样均来自原图，缩小后衬深色底以显示白色字标。各国图版的原图网址、图号、馆藏号或出版出处随图著录。
- `shadow-digital-museum-logo.png`：用户提供的皮影数字博物馆标识，经内置 image_gen 移除白底，保留中英文题字与红色横线，RGBA 透明底。
- `chinese-traditional-music-archive-home.png`：用户提供的中国传统音乐录音档案网站首页截图，直接引用。

馆舍抠图提示词（built-in tool mode）：

> Edit type: background-extraction. Extract only the museum building from the supplied photograph, preserving the exact photographed facade, architectural silhouette, red lattice panels, existing signage, colors, perspective, and the visible stone lower floors. Remove all sunset sky and surrounding background to true alpha transparency. Keep the entire visible building and its bottom edge as photographed; do not reconstruct areas beyond the photograph. Clean precise roofline and side edges, no glow, no added backdrop, no added shadow, no text additions, no restyling. This is a factual architectural photograph cutout for a museum directory card.

中国艺术研究院艺术与文献馆馆舍抠图提示词（built-in tool mode）：

> Edit the supplied photograph into a transparent-background architectural cutout for a museum directory. Precisely isolate the full red-brick institute building on the horizon, preserving its exact facade, silhouette, windows, entrance, glass upper floor, perspective, colors, and proportions. Include the immediate landscaping at the building's base only where it naturally meets the building; remove the sky, neighboring buildings, distant city structures, road, cars, and all unrelated surroundings to true alpha transparency. CRITICAL: preserve the existing “Baidu Baike” watermark at the lower-left exactly as it appears in the source image, including its Chinese characters and icon; do not erase, retouch, obscure, relocate, recreate, or alter it. Since the watermark is separate from the building, keep it visible in its original lower-left position on a small intact patch of the original photograph, isolated along with the building on the transparent canvas. Do not add any other text or background. Do not reconstruct or retouch any building details. Clean natural cutout edges, no glow, no drop shadow, no restyling.

皮影数字博物馆标识去白底提示词（built-in tool mode）：

> Edit the supplied logo image only. Preserve the Chinese calligraphy, the English text “DIGITAL MUSEUM OF SHADOW”, and the small red horizontal rules exactly as shown. Remove the white background to true alpha transparency around and between the lettering. Keep the original dimensions, lettering, colors, and edges; do not redraw, translate, crop, add shadows, or restyle the logo.

馆址与文字来源：<https://www.gmfyg.org.cn/service>、<https://www.gmfyg.org.cn/overview/info>，核对于 2026-11-30。
站点来源与链接：<https://www.zgysyjy.org.cn/index.html>、<https://shadow.caa.edu.cn/>、<https://www.ctmsa-cnaa.com/#/>，由用户指定，核对于 2026-11-30。

- `ktu-en.svg` 取自[考纳斯理工大学官方英文校标](https://en.ktu.edu/wp-content/uploads/sites/5/2016/04/KTU-EN.svg)，原件为黑色。
- `ktu-santaka-cover.webp` 以用户提供的第二张 Santaka 科技谷照片为底图，沿建筑外轮廓和地面裁切，保留原照片中的构架、树木与人物，并在左上方的后层叠入官方黑色校标。

中国艺术研究院馆舍：cnarts-building-original.png 为用户提供的建筑原照。cnarts-building.webp 为基于原照经 imagegen 调整透视、重建部分立面细节及移除背景的展示图。

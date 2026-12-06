# 布鲁克林博物馆机构贴纸：把生成的实景天际线建筑图去掉纯色天空、消除边缘泛蓝并裁切成透明底，
# 再把页头字标 SVG 栅格化为 PNG。需要本机 Edge 无头模式、Pillow 与 NumPy。
# 用法：python tools/build-brooklyn-museum-assets.py [生成的建筑图原图]
from collections import deque
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, '..', 'public', 'assets', 'research', 'brooklyn-museum')
SOURCE = os.path.join(OUT_DIR, 'brooklyn-museum-skyline-source.webp')
CUTOUT = os.path.join(OUT_DIR, 'brooklyn-museum-skyline.webp')
WORDMARK_SVG = os.path.join(OUT_DIR, 'brooklyn-museum-wordmark.svg')
WORDMARK_PNG = os.path.join(OUT_DIR, 'brooklyn-museum-wordmark.png')
EDGE = os.environ.get('EDGE', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')


def _exterior_mask(candidate):
    h, w = candidate.shape
    visited = np.zeros((h, w), dtype=bool)
    queue = deque()
    for x in range(w):
        if candidate[0, x] and not visited[0, x]:
            visited[0, x] = True
            queue.append((0, x))
        if candidate[h - 1, x] and not visited[h - 1, x]:
            visited[h - 1, x] = True
            queue.append((h - 1, x))
    for y in range(1, h - 1):
        if candidate[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            queue.append((y, 0))
        if candidate[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            queue.append((y, w - 1))
    while queue:
        y, x = queue.popleft()
        if y > 0 and candidate[y - 1, x] and not visited[y - 1, x]:
            visited[y - 1, x] = True
            queue.append((y - 1, x))
        if y + 1 < h and candidate[y + 1, x] and not visited[y + 1, x]:
            visited[y + 1, x] = True
            queue.append((y + 1, x))
        if x > 0 and candidate[y, x - 1] and not visited[y, x - 1]:
            visited[y, x - 1] = True
            queue.append((y, x - 1))
        if x + 1 < w and candidate[y, x + 1] and not visited[y, x + 1]:
            visited[y, x + 1] = True
            queue.append((y, x + 1))
    return visited


def cut_out_sky(source, target):
    rgb = np.asarray(Image.open(source).convert('RGB'), dtype=np.float32)
    h, w, _ = rgb.shape
    border = np.vstack([
        rgb[:8, :, :].reshape(-1, 3),
        rgb[-8:, :, :].reshape(-1, 3),
        rgb[:, :8, :].reshape(-1, 3),
        rgb[:, -8:, :].reshape(-1, 3),
    ])
    sky = np.median(border, axis=0)
    sky_chroma = sky[2] - max(sky[0], sky[1])
    dist = np.linalg.norm(rgb - sky, axis=2)

    if sky_chroma > 35:
        blue_excess = rgb[:, :, 2] - np.maximum(rgb[:, :, 0], rgb[:, :, 1])
        candidate = (dist < 62.0) & (blue_excess > 28.0)
        bg = _exterior_mask(candidate) | ((dist < 52.0) & (blue_excess > 55.0))
    else:
        bg = _exterior_mask(dist < 22.0)

    # Dilate background mask by 2px so subpixel fringes near the silhouette can be de-fringed & smoothed.
    bg_img = Image.fromarray((bg * 255).astype(np.uint8), mode='L')
    fringe = (np.asarray(bg_img.filter(ImageFilter.MaxFilter(5))) > 0) & (~bg)

    alpha = np.where(bg, 0.0, 1.0).astype(np.float32)
    if sky_chroma > 35:
        fringe_alpha = np.clip((dist - 28.0) / 52.0, 0.0, 1.0)
        # Also suppress alpha proportionally if residual blue sky tint dominates the fringe pixel.
        blue_suppress = np.clip(1.0 - np.maximum(0.0, blue_excess - 14.0) / 50.0, 0.0, 1.0)
        alpha = np.where(fringe, np.minimum(alpha, np.minimum(fringe_alpha, blue_suppress)), alpha)
    else:
        alpha = np.where(fringe, np.clip((dist - 12.0) / 28.0, 0.0, 1.0), alpha)

    # Color unmix & neutral clamp on semi-transparent boundary pixels to remove any blue halo on light paper.
    fg = rgb.copy()
    edge_mix = fringe & (alpha > 0.02) & (alpha < 0.995)
    safe_a = np.maximum(alpha[..., None], 0.08)
    unmixed = np.clip((rgb - (1.0 - alpha[..., None]) * sky) / safe_a, 0.0, 255.0)
    fg = np.where(edge_mix[..., None], unmixed, fg)
    if sky_chroma > 35:
        fg_b_excess = fg[:, :, 2] - np.maximum(fg[:, :, 0], fg[:, :, 1])
        neutral_b = 0.5 * (fg[:, :, 0] + fg[:, :, 1])
        halo_fix = (fringe | edge_mix) & (fg_b_excess > 6.0)
        fg[:, :, 2] = np.where(halo_fix, np.minimum(fg[:, :, 2], neutral_b + 2.0), fg[:, :, 2])

    rgba = np.dstack([np.clip(fg, 0, 255).astype(np.uint8), np.clip(alpha * 255.0, 0, 255).astype(np.uint8)])
    cut = Image.fromarray(rgba, mode='RGBA')
    box = cut.getchannel('A').point(lambda p: 255 if p >= 8 else 0).getbbox()
    if not box:
        raise SystemExit('裁切失败：整张图都被判为天空')
    cut = cut.crop(box)
    cut = cut.resize((2000, round(2000 * cut.height / cut.width)), Image.LANCZOS)
    cut.save(target, 'WEBP', quality=94, method=6)
    print('skyline', cut.size, 'aspect', round(cut.width / cut.height, 4), 'facadeWidth', round(1021 * cut.width / cut.height))


def rasterize_wordmark():
    scaled = open(WORDMARK_SVG, encoding='utf-8').read().replace(
        'viewBox="0 0 898 70"', 'viewBox="0 0 898 70" width="1796" height="140"')
    with tempfile.TemporaryDirectory() as tmp:
        html = os.path.join(tmp, 'wordmark.html')
        png = os.path.join(tmp, 'wordmark.png')
        with open(html, 'w', encoding='utf-8') as handle:
            handle.write('<!doctype html><html><head><style>html,body{margin:0;background:transparent}</style></head><body>'
                         + scaled + '</body></html>')
        subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars',
                        '--default-background-color=00000000', '--window-size=1796,140',
                        '--screenshot=' + png, 'file:///' + html.replace('\\', '/')],
                       check=True, capture_output=True)
        image = Image.open(png).convert('RGBA')
        image = image.crop(image.getbbox())
        image.save(WORDMARK_PNG, optimize=True)
        print('wordmark', image.size)


def main():
    if len(sys.argv) > 1:
        Image.open(sys.argv[1]).convert('RGB').save(SOURCE, 'WEBP', quality=90, method=6)
    if not os.path.exists(SOURCE):
        raise SystemExit('缺少建筑图原图：' + SOURCE)
    cut_out_sky(SOURCE, CUTOUT)
    rasterize_wordmark()


if __name__ == '__main__':
    main()

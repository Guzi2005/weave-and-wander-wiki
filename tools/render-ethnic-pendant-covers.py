"""Render transparent RGBA WebP covers from exported Aigala GLB models."""
import argparse
import json
import math
import os
import struct
import numpy as np
from PIL import Image


def load_glb_meshes(path):
    with open(path, 'rb') as f:
        data = f.read()
    magic, version, _ = struct.unpack_from('<III', data, 0)
    assert magic == 0x46546C67 and version == 2, f'Invalid GLB: {path}'
    json_len, json_type = struct.unpack_from('<II', data, 12)
    assert json_type == 0x4E4F534A
    doc = json.loads(data[20:20 + json_len].decode('utf-8'))
    bin_off = 20 + json_len
    bin_len, bin_type = struct.unpack_from('<II', data, bin_off)
    assert bin_type == 0x004E4942
    buf = data[bin_off + 8:bin_off + 8 + bin_len]

    def read_accessor(idx):
        acc = doc['accessors'][idx]
        bv = doc['bufferViews'][acc['bufferView']]
        off = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
        comp = acc['componentType']
        dtype = np.float32 if comp == 5126 else np.uint32
        cols = 3 if acc['type'] == 'VEC3' else 1
        arr = np.frombuffer(buf, dtype=dtype, count=acc['count'] * cols, offset=off)
        return arr.reshape(-1, cols) if cols > 1 else arr

    parts = []
    for node in doc['nodes']:
        mesh = doc['meshes'][node['mesh']]
        for prim in mesh['primitives']:
            attrs = prim['attributes']
            pos = read_accessor(attrs['POSITION']).astype(np.float32)
            nrm = read_accessor(attrs['NORMAL']).astype(np.float32)
            if 'COLOR_0' in attrs:
                vcol = read_accessor(attrs['COLOR_0']).astype(np.float32)
            else:
                vcol = np.ones((pos.shape[0], 3), dtype=np.float32)
            idx = read_accessor(prim['indices']).astype(np.int32).reshape(-1, 3)
            mat = doc['materials'][prim['material']]
            pbr = mat.get('pbrMetallicRoughness', {})
            base_col = np.array(pbr.get('baseColorFactor', [1, 1, 1, 1])[:3], dtype=np.float32)
            rough = float(pbr.get('roughnessFactor', 0.85))
            metal = float(pbr.get('metallicFactor', 0.0))
            parts.append((pos, nrm, vcol, idx, base_col, rough, metal))
    return parts


def linear_to_srgb(c):
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-8), 1.0 / 2.4) - 0.055)


def rot_y_matrix(deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], dtype=np.float32)


def rot_x_matrix(deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], dtype=np.float32)


def render_scene(placements, out_w, out_h, ss=2):
    W, H = out_w * ss, out_h * ss
    color_buf = np.zeros((H, W, 3), dtype=np.float32)
    alpha_buf = np.zeros((H, W), dtype=np.float32)
    z_buf = np.full((H, W), -1e9, dtype=np.float32)

    all_tris = []
    min_x, max_x, min_y, max_y = 1e9, -1e9, 1e9, -1e9
    for parts, rot_m, offset, scale in placements:
        for pos, nrm, vcol, idx, base_col, rough, metal in parts:
            wp = (pos * scale) @ rot_m.T + offset
            wn = nrm @ rot_m.T
            min_x = min(min_x, float(wp[:, 0].min()))
            max_x = max(max_x, float(wp[:, 0].max()))
            min_y = min(min_y, float(wp[:, 1].min()))
            max_y = max(max_y, float(wp[:, 1].max()))
            all_tris.append((wp, wn, vcol, idx, base_col, rough, metal))

    cx = (min_x + max_x) * 0.5
    cy = (min_y + max_y) * 0.5
    span = max((max_x - min_x) / (W / H), max_y - min_y, 0.05) * 1.12
    px_scale = H / span

    key_dir = np.array([0.42, 0.65, 0.63], dtype=np.float32)
    key_dir /= np.linalg.norm(key_dir)
    fill_dir = np.array([-0.55, 0.25, 0.79], dtype=np.float32)
    fill_dir /= np.linalg.norm(fill_dir)
    rim_dir = np.array([-0.15, 0.45, -0.88], dtype=np.float32)
    rim_dir /= np.linalg.norm(rim_dir)
    view_dir = np.array([0.0, 0.0, 1.0], dtype=np.float32)

    for wp, wn, vcol, idx, base_col, rough, metal in all_tris:
        sx = (wp[:, 0] - cx) * px_scale + W * 0.5
        sy = H * 0.5 - (wp[:, 1] - cy) * px_scale
        sz = wp[:, 2]

        # Compute per-vertex shaded color
        n_len = np.linalg.norm(wn, axis=1, keepdims=True)
        n = wn / np.maximum(n_len, 1e-6)
        # Double-sided normal toward viewer
        n = np.where(n[:, 2:3] < 0, -n, n)

        hemi = 0.52 + 0.22 * n[:, 1:2]
        ndotl_key = np.maximum(0.0, (n @ key_dir)[:, None])
        ndotl_fill = np.maximum(0.0, (n @ fill_dir)[:, None])
        ndotl_rim = np.maximum(0.0, (n @ rim_dir)[:, None])

        half_k = key_dir + view_dir
        half_k /= np.linalg.norm(half_k)
        spec_pow = 8.0 + (1.0 - rough) * 90.0
        spec = np.power(np.maximum(0.0, (n @ half_k)[:, None]), spec_pow) * ((1.0 - rough) * (0.28 + 0.65 * metal))

        albedo = np.clip(vcol * base_col[None, :], 0.0, 1.0)
        lit = albedo * (hemi * 0.78 + ndotl_key * 0.92 + ndotl_fill * 0.42 + ndotl_rim * 0.32)
        spec_col = (1.0 - metal) * np.array([1.0, 0.97, 0.92], dtype=np.float32) + metal * albedo
        lit = lit + spec * spec_col
        if rough >= 0.93 and metal < 0.1:
            ndotv = np.clip(n[:, 2:3], 0.0, 1.0)
            sheen = np.power(1.0 - ndotv, 2.4) * 0.24
            lit = lit + sheen * (0.65 * albedo + 0.35)

        v0 = idx[:, 0]
        v1 = idx[:, 1]
        v2 = idx[:, 2]
        x0, y0, z0 = sx[v0], sy[v0], sz[v0]
        x1, y1, z1 = sx[v1], sy[v1], sz[v1]
        x2, y2, z2 = sx[v2], sy[v2], sz[v2]

        area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)
        valid = np.abs(area) > 1e-4

        for t in np.flatnonzero(valid):
            ax, ay, az = x0[t], y0[t], z0[t]
            bx, by, bz = x1[t], y1[t], z1[t]
            cx_, cy_, cz = x2[t], y2[t], z2[t]
            ar = area[t]
            ix0 = max(0, int(math.floor(min(ax, bx, cx_))))
            ix1 = min(W - 1, int(math.ceil(max(ax, bx, cx_))))
            iy0 = max(0, int(math.floor(min(ay, by, cy_))))
            iy1 = min(H - 1, int(math.ceil(max(ay, by, cy_))))
            if ix1 < ix0 or iy1 < iy0:
                continue

            px = np.arange(ix0, ix1 + 1, dtype=np.float32) + 0.5
            py = np.arange(iy0, iy1 + 1, dtype=np.float32) + 0.5
            gx, gy = np.meshgrid(px, py)

            w0 = ((bx - gx) * (cy_ - gy) - (by - gy) * (cx_ - gx)) / ar
            w1 = ((cx_ - gx) * (ay - gy) - (cy_ - gy) * (ax - gx)) / ar
            w2 = 1.0 - w0 - w1

            inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
            if not np.any(inside):
                continue

            pz = w0 * az + w1 * bz + w2 * cz
            sub_z = z_buf[iy0:iy1 + 1, ix0:ix1 + 1]
            mask = inside & (pz > sub_z)
            if not np.any(mask):
                continue

            sub_z[mask] = pz[mask]
            alpha_buf[iy0:iy1 + 1, ix0:ix1 + 1][mask] = 1.0
            c0, c1, c2 = lit[v0[t]], lit[v1[t]], lit[v2[t]]
            tri_col = w0[..., None] * c0 + w1[..., None] * c1 + w2[..., None] * c2
            color_buf[iy0:iy1 + 1, ix0:ix1 + 1][mask] = tri_col[mask]

    # Premultiplied-alpha box downsample from ss*W x ss*H to out_w x out_h
    srgb = linear_to_srgb(color_buf)
    rgba = np.zeros((H, W, 4), dtype=np.float32)
    rgba[..., :3] = srgb * alpha_buf[..., None]
    rgba[..., 3] = alpha_buf
    rgba = rgba.reshape(out_h, ss, out_w, ss, 4).mean(axis=(1, 3))
    a = rgba[..., 3:4]
    rgb = np.where(a > 1e-4, rgba[..., :3] / np.maximum(a, 1e-4), 0.0)
    out = np.concatenate([np.clip(rgb * 255.0, 0, 255), np.clip(a * 255.0, 0, 255)], axis=-1).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--stage-dir', required=True)
    args = parser.parse_args()

    p0 = load_glb_meshes(os.path.join(args.stage_dir, 'preset_0.glb'))
    p1 = load_glb_meshes(os.path.join(args.stage_dir, 'preset_1.glb'))
    p2 = load_glb_meshes(os.path.join(args.stage_dir, 'preset_2.glb'))

    # 1. Single hero cover: deang-aigala.webp
    tilt = rot_x_matrix(6) @ rot_y_matrix(-18)
    hero = render_scene([(p0, tilt, np.array([0, 0, 0], dtype=np.float32), 1.0)], 520, 560, ss=2)
    hero.save('public/assets/node-styles/deang-aigala.webp', 'WEBP', quality=92)

    # 2. Workshop launcher icon: public/experience/aigala/icon.webp
    icon = render_scene([(p0, rot_x_matrix(4) @ rot_y_matrix(-14), np.array([0, 0, 0], dtype=np.float32), 1.0)], 288, 288, ss=2)
    icon.save('public/experience/aigala/icon.webp', 'WEBP', quality=92)

    # 3. Family cover: ethnic-pendants-family.webp (3 presets arranged cleanly)
    fam = render_scene([
        (p1, rot_x_matrix(5) @ rot_y_matrix(16), np.array([-0.145, -0.015, -0.02], dtype=np.float32), 0.92),
        (p2, rot_x_matrix(5) @ rot_y_matrix(-16), np.array([0.145, -0.018, -0.02], dtype=np.float32), 0.92),
        (p0, rot_x_matrix(4) @ rot_y_matrix(-8), np.array([0.0, 0.012, 0.03], dtype=np.float32), 1.0),
    ], 560, 520, ss=2)
    fam.save('public/assets/node-styles/ethnic-pendants-family.webp', 'WEBP', quality=92)

    print('Rendered Aigala WebP covers & workshop icon.')


if __name__ == '__main__':
    main()

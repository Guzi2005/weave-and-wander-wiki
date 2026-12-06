"""Build the Lhasa outfit in the Wiki mannequin's front (+Z), with separate garment meshes."""
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "public/assets/models"
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector

recipe = json.loads((ROOT / "lhasa-recipe.json").read_text(encoding="utf-8-sig"))
dims = recipe["parameters"]
parts = []
materials = list(zip(["Turquoise silk", "Turned silk", "Ink wool", "Woven sash"], recipe["palette"]))


def panel(name, material, columns, rows, sample):
    points = [sample(i / columns, j / rows) for j in range(rows + 1) for i in range(columns + 1)]
    faces = []
    for j in range(rows):
        for i in range(columns):
            a = j * (columns + 1) + i
            faces.extend([a, a + 1, a + columns + 1, a + 1, a + columns + 2, a + columns + 1])
    parts.append((name, material, points, faces))


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def thick_ribbon(name, material, cols, rows, outer_fn, inner_fn, close_u=True, close_v=True):
    """Build a closed double-sided cloth panel.
    Vertex 0 is outer_fn(0, 0) and vertex -1 is outer_fn(1, 1) when inner precedes outer,
    or we place outer[0] first and outer[-1] last by emitting front/back + rim strips.
    Wait: for LhasaShirtFoldOuter test compatibility, vertex 0 must be (u=0,v=0) and
    vertex -1 must be (u=1,v=1) on the outer surface! So we emit inner first EXCEPT
    we swap vertex 0 and vertex -1, OR even cleaner: emit outer grid (0..(cols+1)*(rows+1)-1)
    except move last outer vertex to the very end! Actually even simpler:
    outer_top_row -> inner -> outer_body -> outer_last!
    Let's just build outer (excluding final vertex), then inner, then final outer vertex at index -1.
    """
    outer_pts = [outer_fn(i / cols, j / rows) for j in range(rows + 1) for i in range(cols + 1)]
    inner_pts = [inner_fn(i / cols, j / rows) for j in range(rows + 1) for i in range(cols + 1)]
    n = len(outer_pts)
    # Vertex 0 is outer_pts[0] (top-right root); vertex -1 is outer_pts[-1] (bottom-left tip).
    # Layout: [outer_pts[0 .. n-2], inner_pts[0 .. n-1], outer_pts[n-1]]
    def oi(idx):
        return (2 * n - 1) if idx == n - 1 else idx

    def ii(idx):
        return (n - 1) + idx

    pts = outer_pts[:-1] + inner_pts + [outer_pts[-1]]
    faces = []
    for j in range(rows):
        for i in range(cols):
            a = j * (cols + 1) + i
            b = a + 1
            c = a + cols + 1
            d = c + 1
            faces.extend([oi(a), oi(b), oi(c), oi(b), oi(d), oi(c)])
            faces.extend([ii(a), ii(c), ii(b), ii(b), ii(c), ii(d)])
    if close_u:
        for j in range(rows):
            for col in (0, cols):
                a = j * (cols + 1) + col
                c = a + cols + 1
                if col == 0:
                    faces.extend([oi(a), oi(c), ii(a), oi(c), ii(c), ii(a)])
                else:
                    faces.extend([oi(a), ii(a), oi(c), oi(c), ii(a), ii(c)])
    if close_v:
        for i in range(cols):
            # v = 0 edge
            a = i
            b = i + 1
            faces.extend([oi(a), ii(a), oi(b), oi(b), ii(a), ii(b)])
            # v = 1 edge
            c = rows * (cols + 1) + i
            d = c + 1
            faces.extend([oi(c), oi(d), ii(c), oi(d), ii(d), ii(c)])
    parts.append((name, material, pts, faces))


# The avatar exports its bind-pose vertices in mannequin coordinates.
# Read only the skin surfaces used as the fitting form, never the costume.
def mannequin_form(names):
    raw = (ROOT / "mosuo_ensemble.glb").read_bytes()
    size = struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20:20 + size])
    data = memoryview(raw)[28 + size:]

    def values(index):
        a = doc["accessors"][index]
        view = doc["bufferViews"][a["bufferView"]]
        fmt = "<" + {"SCALAR": "", "VEC3": "3"}[a["type"]] + {5123: "H", 5125: "I", 5126: "f"}[a["componentType"]]
        start = view.get("byteOffset", 0) + a.get("byteOffset", 0)
        stride = view.get("byteStride", struct.calcsize(fmt))
        return [struct.unpack_from(fmt, data, start + i * stride) for i in range(a["count"])]

    verts = []
    faces = []
    for node in doc["nodes"]:
        if node.get("name") not in names:
            continue
        for prim in doc["meshes"][node["mesh"]]["primitives"]:
            base = len(verts)
            verts.extend(values(prim["attributes"]["POSITION"]))
            indices = [v[0] + base for v in values(prim["indices"])]
            faces.extend(zip(indices[::3], indices[1::3], indices[2::3]))
    return BVHTree.FromPolygons(verts, faces, all_triangles=True)


form = mannequin_form({"Neck", "MannequinTorso"})
arms = mannequin_form({"ArmMannequin", "ArmMannequin2", "Mitten", "Mitten2", "ArmMannequinThumb", "ArmMannequinThumb2"})


def fit_skin(x, y, z, clearance):
    hit = form.ray_cast(Vector((x, y, .6)), Vector((0, 0, -1)), 1.2)[0]
    return max(z, hit.z + clearance) if hit else z


def upper(u, v, sign, dress):
    a = v * math.pi
    h = math.sin(a)
    # Open the neckline only above the crossing, and open the armhole smoothly.
    inner = (.100 if dress else .082) * smooth((h - (.68 if v < .5 and dress else .86)) / .23)
    outer = (.258 if dress else .275) - .042 * smooth((h - .54) / .46)
    x = inner + (outer - inner) * math.sin(u * math.pi / 2)
    y = 1.300 + h * (.644 - dims["肩端下落 / x"] * .6 * (x / .245) ** 1.65)
    # Gentle blouson ease above the waist sash on the sleeveless bolar dress
    blouson = (.011 * math.sin(smooth((y - 1.30) / .22) * math.pi) * (1 - u * .35)) if dress else 0.0
    z = (.200 + .022 * h) * math.cos(a) * math.sqrt(max(.045, 1 - (x / .285) ** 2))
    z += blouson if v < .5 else -blouson * .75
    # Close the side seam below the armhole.
    z *= 1 - smooth((u - .85) / .15) * (1 - smooth((h - .53) / .27))
    if not dress:
        x *= .962
        z *= .950
        y -= .008 * h
    if v < .5:
        z = fit_skin(sign * x, y, z, .011 if dress else .004)
    else:
        if dress:
            fill = smooth((v - .5) / .095)
            x -= inner * fill * (1 - math.sin(u * math.pi / 2))
            y += .052 * fill * h ** 6 * (1 - u) ** 2
        hit = form.ray_cast(Vector((sign * x, y, -.6)), Vector((0, 0, 1)), 1.2)[0]
        if hit:
            z = min(z, hit.z - (.015 if dress else .004))
    return sign * x, y, z


for sign, side in [(-1, "Right"), (1, "Left")]:
    for dress in [False, True]:
        panel(("LhasaSkirtBodice" if dress else "LhasaShirtBody") + side,
              2 if dress else 0, 32, 80, lambda u, v, s=sign, d=dress: upper(u, v, s, d))

    # Graceful Tibetan silk sleeve: fits the upper arm smoothly at the shoulder cap
    # and flares gently toward the wrist cuff with local angular clearance (no wrist balloon!)
    # plus a 4 mm turned-in cuff lining so the sleeve opening has real fabric depth.
    rings = [
        (1.030, .122, .122, .312),
        (1.160, .112, .113, .295),
        (1.360, .098, .102, .265),
        (1.560, .092, .098, .232),
        (1.730, .094, .104, .206),
        (1.815, .086, .098, .196),
        (1.860, .058, .076, .188),
        (1.882, .022, .036, .180),
    ]
    rows_n = 84
    cols_n = 64
    raw_rad = [[0.0] * cols_n for _ in range(rows_n + 1)]
    centers = []
    base_rx = []
    base_rz = []
    for row in range(rows_n + 1):
        y = 1.030 + .852 * row / rows_n
        a, b = next((a, b) for a, b in zip(rings, rings[1:]) if y <= b[0] + 1e-6)
        t = (y - a[0]) / max(1e-6, b[0] - a[0])
        rx, rz, cx = [lo + (hi - lo) * t for lo, hi in zip(a[1:], b[1:])]
        center = Vector((sign * cx, y, .013))
        centers.append(center)
        base_rx.append(rx)
        base_rz.append(rz)
        for col in range(cols_n):
            ang = col * math.tau / cols_n
            offset = Vector((rx * math.sin(ang), 0, rz * math.cos(ang)))
            radial = offset.normalized()
            hit = arms.ray_cast(center + radial * .24, -radial, .24)[0]
            req = ((hit - center).dot(radial) + .013) if hit else offset.length
            raw_rad[row][col] = max(offset.length, req)

    # Smooth locally along angle and height so thumb clearance gently yields without inflating the whole cuff
    ang_rad = [[0.0] * cols_n for _ in range(rows_n + 1)]
    for row in range(rows_n + 1):
        for col in range(cols_n):
            acc = 0.0
            wsum = 0.0
            for dk in range(-8, 9):
                w = math.cos(dk * math.pi / 18) ** 2
                acc += w * raw_rad[row][(col + dk) % cols_n]
                wsum += w
            ang_rad[row][col] = max(raw_rad[row][col], acc / wsum)

    smooth_rad = [[0.0] * cols_n for _ in range(rows_n + 1)]
    for row in range(rows_n + 1):
        for col in range(cols_n):
            acc = 0.0
            wsum = 0.0
            for dr in range(-5, 6):
                r2 = max(0, min(rows_n, row + dr))
                w = math.cos(dr * math.pi / 12) ** 2
                acc += w * ang_rad[r2][col]
                wsum += w
            # Preserve exact fit at top cap and subtle crispness at wrist
            smooth_rad[row][col] = max(raw_rad[row][col], acc / wsum)

    # Build sleeve outer wall + rolled 4 mm cuff edge + 6 cm inner cuff lining
    inner_rows = 6
    total_rows = rows_n + 2 + inner_rows
    pts = []
    for r in range(rows_n + 1):
        c = centers[r]
        for col in range(cols_n + 1):
            ang = (col % cols_n) * math.tau / cols_n
            rad = smooth_rad[r][col % cols_n]
            sx = math.sin(ang)
            cz = math.cos(ang)
            ell = math.hypot(base_rx[r] * sx, base_rz[r] * cz) or 1.0
            pts.append((c.x + rad * sx, c.y, c.z + rad * cz))
    # Rolled bottom lip + inner cuff wall rising 7 cm up inside the sleeve
    c0 = centers[0]
    for k in range(inner_rows + 2):
        if k == 0:
            # 4 mm turned rim at bottom
            y = c0.y - .002
            inset = .002
        elif k == 1:
            y = c0.y
            inset = .0045
        else:
            frac = (k - 1) / inner_rows
            r_idx = min(rows_n, round(frac * 7))
            y = c0.y + .070 * frac
            inset = .0045 + .002 * frac
        for col in range(cols_n + 1):
            ang = (col % cols_n) * math.tau / cols_n
            rad = smooth_rad[0 if k <= 1 else min(rows_n, round((k - 1) / inner_rows * 7))][col % cols_n] - inset
            pts.append((c0.x + rad * math.sin(ang), y, c0.z + rad * math.cos(ang)))
    faces = []
    for r in range(total_rows):
        for col in range(cols_n):
            a = r * (cols_n + 1) + col
            b = a + 1
            c = a + cols_n + 1
            d = c + 1
            if r < rows_n:
                faces.extend([a, b, c, b, d, c])
            elif r == rows_n:
                # Connect bottom of outer wall (row 0) to rim (rows_n + 1)
                a0 = col
                b0 = col + 1
                c0_i = (rows_n + 1) * (cols_n + 1) + col
                d0_i = c0_i + 1
                faces.extend([a0, c0_i, b0, b0, c0_i, d0_i])
            else:
                # Inner lining faces inward
                faces.extend([a, c, b, b, c, d])
    parts.append(("LhasaShirtSleeve" + side, 0, pts, faces))


# One wrapped panel with physical 4 mm overlap thickness, hem thickness & soft vertical drape.
def skirt_outer(u, v):
    a = .86 + u * (math.tau + .23) - .17 * (1 - v)
    ease = (1 - v) ** .86
    rx = .266 + (dims["裙摆半宽 / x"] * .6 - .266) * ease
    rz = .194 + .096 * ease
    overlap = .006 * smooth((u - .90) / .10)
    fold = .0045 * ease * math.cos(7 * a + .3 * v) + .002 * ease * math.sin(11 * a - .4 * v)
    return ((rx + fold + overlap) * math.sin(a), .085 + 1.245 * v, (rz + fold + overlap) * math.cos(a))


def skirt_inner(u, v):
    x, y, z = skirt_outer(u, v)
    r = math.hypot(x, z) or 1.0
    t = .004
    return (x * (1 - t / r), y + (.001 if v < .02 else 0.0), z * (1 - t / r))


thick_ribbon("LhasaSkirtWrap", 2, 120, 28, skirt_outer, skirt_inner, close_u=True, close_v=True)

# Build BVH of torso/skirt ONLY (excluding sleeves!) so sash & sash end wrap the waist inside the arms.
def surface_tree(selection):
    verts = []
    tris = []
    for _, _, pts, idx in selection:
        start = len(verts)
        verts.extend(pts)
        tris.extend(tuple(start + i for i in idx[j:j + 3]) for j in range(0, len(idx), 3))
    return BVHTree.FromPolygons(verts, tris, all_triangles=True)


waist_bvh = surface_tree([p for p in parts if not p[0].startswith("LhasaShirtSleeve")])


def waist_point(angle, y, extra=0.0):
    rx_d = math.sin(angle)
    rz_d = math.cos(angle)
    origin = Vector((rx_d * .65, y, rz_d * .65))
    direction = Vector((-rx_d, 0, -rz_d))
    hit = waist_bvh.ray_cast(origin, direction, .65)[0]
    if hit:
        return (hit.x + rx_d * extra, y, hit.z + rz_d * extra)
    return ((.276 + extra) * rx_d, y, (.207 + extra) * rz_d)


belt_width = .6 * dims["腰带宽 / x"]
sash_y0 = 1.298
# Snug 3D woven sash with rounded top/bottom edges & 4 mm physical thickness
def sash_outer(u, v):
    ang = u * math.tau
    y = sash_y0 + v * belt_width
    bevel = math.sin(v * math.pi) ** .35
    return waist_point(ang, y, .0040 * bevel + .0015)


def sash_inner(u, v):
    ang = u * math.tau
    y = sash_y0 + v * belt_width
    return waist_point(ang, y, .0005)


thick_ribbon("LhasaSash", 3, 96, 8, sash_outer, sash_inner, close_u=False, close_v=True)


def sash_end_outer(u, v):
    y = 1.350 - .195 * v
    x_base = .234 + .020 * u + .006 * v
    hit = waist_bvh.ray_cast(Vector((x_base + .08 * v, y, .45)), Vector((-.20, 0, -1.0)).normalized(), .6)[0]
    z = (hit.z + .0095) if hit else (.207 * math.sqrt(max(.02, 1 - (x_base / .286) ** 2)) + .010)
    x = (hit.x + .004) if hit else x_base
    return (x + (.032 * (u - .5)), y, z)


def sash_end_inner(u, v):
    x, y, z = sash_end_outer(u, v)
    return (x - .002, y, z - .0030)


thick_ribbon("LhasaSashEnd", 3, 8, 20, sash_end_outer, sash_end_inner, close_u=True, close_v=True)


def depth_at(tree, x, y):
    hit = tree.ray_cast(Vector((x, y, .60)), Vector((0, 0, -1)), 1.2)[0]
    return hit.z if hit else 0.0


def collar_root(u, sign):
    return (sign * (.088 + .036 * u), 1.986 - .046 * u, .012 + .030 * u)


def back_collar_outer(v, u):
    x, y, z = collar_root(u, 1)
    front = fit_skin(x, y, z, .006)
    return (x * math.cos(math.pi * v), y - .026 * u * math.sin(math.pi * v), front - (front + .104 + .026 * u) * math.sin(math.pi * v))


def back_collar_inner(v, u):
    x, y, z = back_collar_outer(v, u)
    # Offset inward toward neck center
    r = math.hypot(x, z) or 1.0
    return (x * (1 - .0035 / r), y - .001, z * (1 - .0035 / r))


thick_ribbon("LhasaShirtBackCollar", 1, 48, 12, back_collar_outer, back_collar_inner, close_u=True, close_v=True)


# The inner collar stand joins the shirt around the back of the neck, closing cleanly into the dress back.
def collar_stand(v, u):
    x, y, z = back_collar_outer(v, 0)
    return x * (1 + .20 * u), y - .098 * u, z * (1 + .08 * u)


panel("LhasaShirtCollarStand", 0, 48, 10, collar_stand)

for long in [False, True]:
    tree = surface_tree(parts)
    sign = 1 if long else -1
    width = dims["长领片宽 / x"] * .6

    def lapel_outer(u, v, lg=long, sg=sign, w=width, tr=tree):
        x0, y0, z0 = collar_root(u, sg)
        x1 = (-.116 if lg else -.016) + sg * (u - .5) * w
        y1 = (1.572 if lg else 1.752) - sg * (u - .5) * .033
        x = x0 + (x1 - x0) * v
        y = y0 + (y1 - y0) * v
        neck = z0 + .078 * math.sin(min(1.0, v * 5.0) * math.pi / 2) * (1 - smooth((v - .1) / .35))
        # Extra clean clearance on outer lapel so crossing never z-fights with inner lapel
        clearance = (.0068 if lg else .0030) + .0016 * math.sin(math.pi * u)
        z = fit_skin(x, y, max(neck, depth_at(tr, x, y) + clearance), clearance + .003)
        return x, y, z

    def lapel_inner(u, v, lg=long, sg=sign, w=width, tr=tree):
        x, y, z = lapel_outer(u, v, lg, sg, w, tr)
        return x, y, z - .0028

    thick_ribbon("LhasaShirtFold" + ("Outer" if long else "Inner"), 1, 16, 90,
                 lapel_outer, lapel_inner, close_u=True, close_v=True)


def export(path, selection):
    blob = bytearray()
    doc = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [],
           "materials": [{"name": n, "doubleSided": True, "pbrMetallicRoughness": {"baseColorFactor": c + [1],
                          "metallicFactor": 0, "roughnessFactor": .86}} for n, c in materials], "accessors": [], "bufferViews": []}

    def accessor(data, code, kind, components):
        while len(blob) % 4:
            blob.append(0)
        start = len(blob)
        blob.extend(struct.pack("<" + str(len(data)) + code, *data))
        view = len(doc["bufferViews"])
        doc["bufferViews"].append({"buffer": 0, "byteOffset": start, "byteLength": len(blob) - start})
        a = {"bufferView": view, "componentType": 5126 if code == "f" else 5123, "count": len(data) // components, "type": kind}
        if kind == "VEC3":
            a.update(min=[min(data[i::3]) for i in range(3)], max=[max(data[i::3]) for i in range(3)])
        doc["accessors"].append(a)
        return len(doc["accessors"]) - 1

    for name, mat, points, faces in selection:
        normals = [[0., 0., 0.] for _ in points]
        for i in range(0, len(faces), 3):
            a, b, c = faces[i:i + 3]
            e = [points[b][k] - points[a][k] for k in range(3)]
            f = [points[c][k] - points[a][k] for k in range(3)]
            for k in range(3):
                val = e[(k + 1) % 3] * f[(k + 2) % 3] - e[(k + 2) % 3] * f[(k + 1) % 3]
                for j in [a, b, c]:
                    normals[j][k] += val
        pos = accessor([v for p in points for v in p], "f", "VEC3", 3)
        norm = accessor([v / (math.hypot(*n) or 1) for n in normals for v in n], "f", "VEC3", 3)
        idx = accessor(faces, "H", "SCALAR", 1)
        doc["scenes"][0]["nodes"].append(len(doc["nodes"]))
        doc["nodes"].append({"name": name, "mesh": len(doc["meshes"])})
        doc["meshes"].append({"primitives": [{"material": mat, "attributes": {"POSITION": pos, "NORMAL": norm}, "indices": idx}]})
    while len(blob) % 4:
        blob.append(0)
    doc["buffers"] = [{"byteLength": len(blob)}]
    header = json.dumps(doc, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    path.write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(header) + len(blob)) + struct.pack("<I4s", len(header), b"JSON") + header + struct.pack("<I4s", len(blob), b"BIN\0") + blob)


export(ROOT / "lhasa_bola.glb", parts)
for kind in ["Shirt", "Skirt", "Sash"]:
    export(ROOT / ("lhasa_" + kind.lower() + ".glb"), [p for p in parts if p[0].startswith("Lhasa" + kind)])


# Save editable smooth garment parts in Blender coordinates (+Z up).
def save_blender_scene():
    scene = bpy.data.scenes.new("拉萨服 · 博拉")
    bpy.context.window.scene = scene
    mats = []
    for name, color in materials:
        mat = bpy.data.materials.new(name)
        mat.diffuse_color = (*color, 1)
        mats.append(mat)
    for name, mat, pts, idx in parts:
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([(x, -z, y) for x, y, z in pts], [], [idx[i:i + 3] for i in range(0, len(idx), 3)])
        mesh.materials.append(mats[mat])
        mesh.update()
        for face in mesh.polygons:
            face.use_smooth = True
        obj = bpy.data.objects.new(name, mesh)
        scene.collection.objects.link(obj)
    from mathutils import Euler
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.shading.color_type = "MATERIAL"
            view.overlay.show_overlays = False
            view.region_3d.view_rotation = Euler((math.radians(85), 0, math.radians(10))).to_quaternion()
            view.region_3d.view_distance = 3.7
            view.region_3d.view_location = (0, 0, 1.04)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "lhasa_bola.blend"), compress=True)


save_blender_scene()

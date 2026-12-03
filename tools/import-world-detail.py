"""Rebuild Natural Earth detail geometry. Requires pyshp, shapely >= 2, numpy.
Usage: python tools/import-world-detail.py <zip-cache-directory>
"""
import hashlib
import json
import sys
import urllib.request
from collections import defaultdict
from pathlib import Path

import numpy as np
import shapefile
from shapely import affinity, make_valid, union_all
from shapely.geometry import box, shape

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "public" / "library"
SOURCES = {
    "countries_chn": "16e7589083527d01208b9f645fc8643c767170258e9d13b59d37bc5a1f6a8758",
    "map_units": "45bebe2aaf8bf42b9daf4428594925bcb11eabd32fe9dc6e0acf681438053eb5",
    "boundary_lines_land": "16ead035f539c8b6c23650c5845d86ad3556553e7456bdf9b4730210f26aacbe"
}
# Equal Earth, central meridian 15 E. Keep Russia within the same map window
# for the atlas's subdivision overlay. Clip crossings before projection.
MERIDIAN = 15
QUANTUM = .0005
COUNTRIES = "分国设色无底色"


def source(cache, layer):
    name = f"ne_10m_admin_0_{layer}.zip"
    file = cache / name
    if not file.exists():
        url = f"https://naturalearth.s3.amazonaws.com/5.1.1/10m_cultural/{name}"
        with urllib.request.urlopen(url, timeout=90) as response:
            file.write_bytes(response.read())
    if hashlib.sha256(file.read_bytes()).hexdigest() != SOURCES[layer]:
        raise ValueError(f"Unexpected Natural Earth 5.1.1 checksum: {name}")
    return shapefile.Reader(str(file))


def parts(geometry, kind):
    if geometry.is_empty:
        return
    if geometry.geom_type == kind:
        yield geometry
    elif geometry.geom_type.startswith("Multi") or geometry.geom_type == "GeometryCollection":
        for child in geometry.geoms:
            yield from parts(child, kind)


def relative_longitudes(geometry):
    seam = MERIDIAN - 180
    lo, _, hi, _ = geometry.bounds
    if lo >= seam:
        return affinity.translate(geometry, xoff=-MERIDIAN)
    if hi <= seam:
        return affinity.translate(geometry, xoff=360-MERIDIAN)
    west = geometry.intersection(box(-180, -90, seam, 90))
    east = geometry.intersection(box(seam, -90, 180, 90))
    return union_all([affinity.translate(west, xoff=360-MERIDIAN),
                      affinity.translate(east, xoff=-MERIDIAN)])


def projected(coords):
    lon, lat = np.radians(np.asarray(coords)[:, :2]).T
    m = np.sqrt(3) / 2
    theta = np.arcsin(m * np.sin(lat))
    t2 = theta**2
    t6 = t2**3
    a1, a2, a3, a4 = 1.340264, -.081106, .000893, .003796
    x = lon*np.cos(theta)/(m*(a1+3*a2*t2+t6*(7*a3+9*a4*t2)))
    y = theta*(a1+a2*t2+t6*(a3+a4*t2))
    return np.rint(np.column_stack((500+180*x,280+180*y))/QUANTUM).astype(np.int64)


def generate(cache):
    rows = json.loads((LIB/"world-m49.json").read_text(encoding="utf8"))["countries"]
    routed = {code:row["m49Code"] for row in rows for code in row["m49Codes"]}
    # Match the Wiki's country directory. Smaller territories without an
    # existing route remain visible as contextual geography.
    routed.update({"344":"156", "446":"156"})
    faces = defaultdict(list)
    for item in source(cache,"countries_chn").iterShapeRecords():
        code = item.record["ISO_N3_EH"]
        if code == "250":
            continue  # use individual French overseas map units below
        faces[routed.get(code)].append(shape(item.shape.__geo_interface__))
    for item in source(cache,"map_units").iterShapeRecords():
        if item.record["ADM0_A3"] == "FRA":
            code = item.record["ISO_N3_EH"]
            faces["250" if code == "249" else routed.get(code)].append(shape(item.shape.__geo_interface__))

    arcs = []
    def append_arc(coords, closed=False):
        points = projected(coords)
        points = points[np.r_[True,np.any(np.diff(points, axis=0)!=0,axis=1)]]
        if len(points) < (4 if closed else 2):
            return None
        deltas = np.diff(points, axis=0, prepend=[[0,0]])
        arcs.append(deltas.tolist())
        return [len(arcs)-1]

    def polygons(geometries, name):
        shapes = [make_valid(g) if not g.is_valid else g for g in geometries]
        combined = relative_longitudes(union_all(shapes)).simplify(.001, preserve_topology=True)
        rings = []
        for polygon in parts(combined,"Polygon"):
            outer = append_arc(polygon.exterior.coords, True)
            if outer:
                holes = [append_arc(ring.coords,True) for ring in polygon.interiors]
                rings.append([outer, *filter(None,holes)])
        if not rings:
            raise ValueError(f"Missing geometry: {name}")
        return {"type":"MultiPolygon","arcs":rings,"properties":{"FCNAME":name}}

    objects = {}
    def layer(name):
        return objects.setdefault(name,{"type":"GeometryCollection","geometries":[]})["geometries"]
    for row in sorted(rows,key=lambda r:r["featureIndex"]):
        layer(COUNTRIES).append(polygons(faces[row["m49Code"]],row["name"]))
    for geometry in faces[None]:
        layer("地理背景").append(polygons([geometry],""))
    for item in source(cache,"boundary_lines_land").iterShapeRecords():
        # Publisher's China point-of-view classification overrides the default.
        classification = (item.record["FCLASS_CN"] or item.record["FEATURECLA"]).lower()
        if classification.startswith("international"):
            name = "已定国界"
        elif classification.startswith(("disputed","indefinite","indeterminant")):
            name = "未定国界"
        elif classification.startswith("line of control"):
            name = "停火线、军事分界线"
        elif classification in ("lease limit","map unit boundary"):
            name = "地区界"
        else:
            continue
        geometry = relative_longitudes(shape(item.shape.__geo_interface__)).simplify(.001)
        lines = [append_arc(line.coords) for line in parts(geometry,"LineString")]
        if any(lines):
            layer(name).append({"type":"MultiLineString","arcs":list(filter(None,lines))})
    topo = {"type":"Topology","bbox":[0,0,1000,560],
            "transform":{"scale":[QUANTUM,QUANTUM],"translate":[0,0]},
            "projection":"Equal Earth, 15 E","source":"Natural Earth 5.1.1, 1:10m; China POV",
            "objects":objects,"arcs":arcs}
    dest = LIB/"world-detail.topo.json"
    dest.write_text(json.dumps(topo,ensure_ascii=False,separators=(",",":")),encoding="utf8")
    print(f"{len(rows)} mapped faces, {sum(map(len,arcs))} vertices, {dest.stat().st_size:,} bytes")


if __name__ == "__main__":
    cache_dir = Path(sys.argv[1])
    cache_dir.mkdir(parents=True,exist_ok=True)
    generate(cache_dir)

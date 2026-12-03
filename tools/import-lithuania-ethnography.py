"""Extract tagged region vectors from EKGT's GeoPDF; requires pypdf.

Run from the repository root with an optional local copy of the source PDF.
The WMS 1.1.1 request fixes the longitude/latitude axis order and viewport.
"""
import argparse
from collections import defaultdict
from io import BytesIO
import json
from pathlib import Path
from urllib.request import urlopen

from pypdf import PdfReader

URL = ("https://www.geoportal.lt/mapproxy/etnografinis_zemelapis?"
       "SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Etnografiniai_regionai"
       "&STYLES=&SRS=EPSG%3A4326&BBOX=20.80%2C53.82%2C26.96%2C56.50"
       "&WIDTH=1848&HEIGHT=804&FORMAT=application%2Fpdf&TRANSPARENT=TRUE")
NAMES = {
    "AUKŠTAITIJA": ("AUKSTAITIJA", "奥克施泰蒂亚", "Aukštaitija"),
    "ŽEMAITIJA": ("ZEMAITIJA", "萨莫吉希亚", "Žemaitija"),
    "SUVALKIJA (SŪDUVA)": ("SUVALKIJA", "苏瓦尔基亚", "Suvalkija (Sūduva)"),
    "DZŪKIJA (DAINAVA)": ("DZUKIJA", "祖基亚", "Dzūkija (Dainava)"),
    "MAŽOJI LIETUVA": ("MINOR", "小立陶宛", "Mažoji Lietuva"),
    "Vilniaus ir Kauno teritorijos, nepriskiriamos etnografiniams regionams":
        ("", "未划入民族志区域的城市地带", "Vilniaus ir Kauno teritorijos"),
}


def signed_area(ring):
    return sum(a[0]*b[1] - b[0]*a[1] for a, b in zip(ring, ring[1:])) / 2


def contains(ring, point):
    x, y = point
    return sum((a[1] > y) != (b[1] > y) and
               x < (b[0]-a[0]) * (y-a[1]) / (b[1]-a[1]) + a[0]
               for a, b in zip(ring, ring[1:])) % 2


def polygons(rings):
    # The PDF uses even-odd fills, allowing disconnected parts and inner rings.
    result = []
    for ring in sorted(rings, key=lambda r: -abs(signed_area(r))):
        if len(ring) < 4 or not signed_area(ring):
            continue
        parent = next((p for p in reversed(result) if contains(p[0], ring[0])
                       and not any(contains(h, ring[0]) for h in p[1:])), None)
        if parent is None:
            result.append([ring if signed_area(ring) > 0 else ring[::-1]])
        else:
            parent.append(ring if signed_area(ring) < 0 else ring[::-1])
    return result


def extract(reader):
    page = reader.pages[0]
    viewport = page["/VP"][0].get_object()
    x0, y0, x1, y1 = map(float, viewport["/BBox"])
    measure = viewport["/Measure"]
    assert list(measure["/LPTS"]) == [0, 1, 1, 1, 1, 0, 0, 0]
    north, west, _, east, south, *_ = map(float, measure["/GPTS"])
    layer = reader.trailer["/Root"]["/StructTreeRoot"]["/K"][0].get_object()
    tags = {int(f.get_object()["/K"]): str(f.get_object()["/T"]) for f in layer["/K"]}
    by_name = defaultdict(list)
    current = None
    for operands, operator in page.get_contents().operations:
        if operator == b"BDC" and operands[0] == "/feature":
            current = tags[int(operands[1]["/MCID"])]
            rings = []
        elif current is not None:
            if operator in (b"m", b"l"):
                if operator == b"m":
                    rings.append([])
                x, y = map(float, operands)
                point = [round(west+(x-x0)/(x1-x0)*(east-west), 5),
                         round(south+(y-y0)/(y1-y0)*(north-south), 5)]
                if not rings[-1] or point != rings[-1][-1]:
                    rings[-1].append(point)
            elif operator == b"b*":
                for ring in rings:
                    if ring[-1] != ring[0]:
                        ring.append(ring[0])
                by_name[current].extend(polygons(rings))
                current = None
    assert set(by_name) == set(NAMES)
    features = []
    for original, (suffix, name, native) in NAMES.items():
        features.append({"type": "Feature", "properties": {
            "id": "WW-4DC-LT-"+suffix if suffix else "", "name": name, "nativeName": native},
            "geometry": {"type": "MultiPolygon", "coordinates": by_name[original]}})
    return {"type": "FeatureCollection", "source": URL, "features": features}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", nargs="?", type=Path)
    args = parser.parse_args()
    content = args.pdf.read_bytes() if args.pdf else urlopen(URL, timeout=90).read()
    destination = Path("public/library/lithuania-ethnography.geo.json")
    destination.write_text(json.dumps(extract(PdfReader(BytesIO(content))), ensure_ascii=False,
                                      separators=(",", ":"))+"\n", encoding="utf-8")

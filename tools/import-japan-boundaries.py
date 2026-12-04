"""Build the Wiki's simplified Japanese boundaries from MLIT's 2025 N03 GeoJSON.

Input 1: N03-20250101_prefecture.geojson from N03-20250101_GML.zip
Input 2: N03-20250101_26_GML.zip (Kyoto municipalities, same date).
"""
import argparse
import json
import math
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile

from shapely.geometry import Polygon, shape
from shapely.ops import unary_union

NAMES = """北海道 青森县 岩手县 宫城县 秋田县 山形县 福岛县 茨城县 栃木县 群马县
埼玉县 千叶县 东京都 神奈川县 新潟县 富山县 石川县 福井县 山梨县 长野县
岐阜县 静冈县 爱知县 三重县 滋贺县 京都府 大阪府 兵库县 奈良县 和歌山县
鸟取县 岛根县 冈山县 广岛县 山口县 德岛县 香川县 爱媛县 高知县 福冈县
佐贺县 长崎县 熊本县 大分县 宫崎县 鹿儿岛县 冲绳县""".split()


def path_data(polygons, tolerance):
    coords = []
    segments = []
    for polygon in polygons:
        simplified = polygon.simplify(tolerance, preserve_topology=True)
        if simplified.area < tolerance ** 2:
            continue
        for ring in [simplified.exterior, *simplified.interiors]:
            points = [(round((x - 120) * math.cos(math.radians(36)) * 100, 1),
                       round((47 - y) * 100, 1)) for x, y in ring.coords[:-1]]
            if len(set(points)) < 3:
                continue
            coords.extend(points)
            segments.append('M' + ' '.join(f'{x:g},{y:g}' for x, y in points) + 'Z')
    left, top = map(min, zip(*coords))
    right, bottom = map(max, zip(*coords))
    return {'box':[left, top, round(right-left,1), round(bottom-top,1)], 'path':''.join(segments)}


def generate(prefecture_file, kyoto_zip):
    grouped = defaultdict(list)
    original = {}
    with open(prefecture_file, encoding='utf8') as data:
        # MLIT stores each GeoJSON Feature on its own line in the nationwide download.
        for line in data:
            if '"N03_001"' not in line:
                continue
            feature = json.loads(line.rstrip().rstrip(','))
            props = feature['properties']
            code = props['N03_007'][:2]
            original[code] = props['N03_001']
            polygon = shape(feature['geometry'])
            if polygon.area > 0.00008:
                grouped[code].extend([polygon] if isinstance(polygon,Polygon) else polygon.geoms)
    expected = [f'{i:02d}' for i in range(1,48)]
    if sorted(grouped) != expected:
        raise ValueError('Expected all 47 Japanese prefectures')
    rows = [{'code':code, 'name':NAMES[i], 'ja':original[code],
             **path_data(grouped[code], 0.009)} for i,code in enumerate(expected)]
    with ZipFile(kyoto_zip) as source:
        features = json.loads(source.read('N03-20250101_26.geojson'))['features']
    wards = [f for f in features if f['properties']['N03_004'] == '京都市']
    if len({f['properties']['N03_007'] for f in wards}) != 11:
        raise ValueError('Expected all 11 wards of Kyoto City')
    city = unary_union([shape(f['geometry']) for f in wards])
    rows.append({'code':'26100', 'name':'京都市','ja':'京都市',
                 **path_data([city] if isinstance(city,Polygon) else city.geoms, 0.001)})
    return rows


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('prefectures',type=Path)
    parser.add_argument('kyoto',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    rows=generate(args.prefectures,args.kyoto)
    paths = [f'<path id="jp-{row["code"]}" d="{row.pop("path")}"/>' for row in rows]
    args.output.with_suffix('.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg"><defs>\n'+'\n'.join(paths)+'\n</defs></svg>\n',encoding='utf8')
    args.output.write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')

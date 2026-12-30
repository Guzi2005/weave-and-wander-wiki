"""Generalize Talve's cultural areas within the Finnish outline of the Wiki.

Source: Telinkangas (2005), printed/PDF p.40, fig.4 after Talve (1990:410).
Read the plate with pdftoppm -scale-to 1790 -f 40 -l 40 -singlefile.
Coordinates below are page pixels, origin top left. Dotted bands are sampled
along their middle. Lines ending in the sea are extended across open water
to close the cells before clipping. The source raster is not redistributed.
"""
import json
from pathlib import Path

import numpy as np
from shapely import set_precision
from shapely.geometry import LineString, Point, Polygon, box, shape, mapping
from shapely.ops import polygonize, unary_union

ROOT = Path(__file__).resolve().parents[1] / 'public/library'
URL = 'https://trepo.tuni.fi/bitstream/10024/67510/1/951-44-6367-6.pdf#page=40'

# Landmarks on the modern outline, not the historic dashed extensions.
# North tip, Kilpisjärvi, NW tripoint, easternmost point, Gulf of Finland
# border, Hanko, Åland, Tornio, Vaasa archipelago and SE Lapland.
CONTROLS = [
    (871,838,27.95,70.075), (695,894,21.0,69.31), (674,911,20.63,69.05),
    (1015,1394,31.57,62.91), (883,1597,27.81,60.55), (695,1644,22.89,59.81),
    (572,1610,19.93,60.15), (759,1178,24.15,65.82), (658,1377,21.5,63.2),
    (938,1187,29.13,65.7)
]
LINES = [
    [(480,944),(751,1006),(769,1012),(781,1033),(791,1089),(798,1145),
     (794,1191),(798,1248),(800,1338)],
    [(480,1200),(764,1184),(794,1191)],
    [(800,1338),(794,1401),(809,1491),(821,1548),(834,1611),(842,1730)],
    [(800,1338),(828,1316),(856,1300),(886,1283),(922,1268),(985,1255),(1140,1255)],
    [(794,1401),(768,1389),(733,1378),(707,1354),(665,1308),(480,1308)],
    [(809,1491),(759,1490),(694,1485),(608,1491),(480,1491)],
    [(821,1548),(841,1538),(871,1537),(898,1533),(927,1510),(961,1496),(988,1470)],
    [(988,1470),(992,1421),(1005,1403),(1040,1380),(1140,1370)],
    [(988,1470),(1000,1490),(1050,1526),(1140,1550)],
    [(898,1533),(904,1565),(910,1592),(882,1597),(834,1611)],
    [(480,1550),(580,1550),(606,1587),(620,1623),(632,1730)],
]
AREAS = [
    ('IA', '西南芬兰', 'Lounais-Suomi', 725,1547),
    ('IAa', '奥兰群岛', 'Ahvenanmaa', 572,1610),
    ('IB', '南博滕', 'Etelä-Pohjanmaa', 704,1425),
    ('IC', '中博滕', 'Keski-Pohjanmaa', 758,1330),
    ('IIA', '东南芬兰', 'Kaakkois-Suomi', 941,1572),
    ('IIAa', '东南芬兰西部', 'Kaakkois-Suomen länsiosa', 860,1566),
    ('IIAb', '边境卡累利阿', 'Raja-Karjala', 1025,1460),
    ('IIB', '萨沃－卡累利阿', 'Savo-Karjala', 879,1400),
    ('IIC', '北芬兰', 'Pohjois-Suomi', 868,1170),
    ('IICa', '托尔尼奥河谷', 'Tornionjokilaakso', 772,1141)
]


def project():
    # Fit the plate to a spherical transverse projection centred at 27° E.
    x,y,lon,lat = np.array(CONTROLS).T
    dl,phi = np.radians(lon-27),np.radians(lat)
    east = np.arctanh(np.cos(phi)*np.sin(dl))
    north = np.arctan2(np.tan(phi),np.cos(dl))
    mx = np.linalg.lstsq(np.c_[x,y,np.ones_like(x)],np.c_[east,north],rcond=None)[0]

    def convert(points):
        e,n = (np.c_[points,np.ones(len(points))] @ mx).T
        return np.c_[27+np.degrees(np.arctan2(np.sinh(e),np.cos(n))),
                     np.degrees(np.arcsin(np.sin(n)/np.cosh(e)))]
    return convert


def build():
    convert = project()
    base = json.loads((ROOT/'finland.geo.json').read_text('utf-8'))
    land = unary_union([shape(f['geometry']) for f in base['features']])
    # Form complete cells in plate space, then clip all cells to the
    # same coastline. This also assigns islands separated by open sea.
    edges = [box(480,750,1140,1730).boundary, *map(LineString,LINES)]
    cells = list(polygonize(unary_union(edges)))
    assert len(cells) == len(AREAS)
    features = []
    for key,zh,fi,x,y in AREAS:
        cell = next(c for c in cells if c.contains(Point(x,y)))
        points = list(cell.exterior.coords)
        vertices = [p for a,b in zip(points,points[1:]) for p in np.linspace(a,b,24,endpoint=False)]
        geom = set_precision(land.intersection(Polygon(convert(vertices))), .00001)
        print(key,geom.geom_type,round(geom.area,3))
        props = dict(id='FI-TALVE-'+key, name=zh, nativeName=fi, code=key)
        features.append(dict(type='Feature',properties=props,geometry=mapping(geom)))
    geoms = [shape(f['geometry']) for f in features]
    assert all(g.is_valid and not g.is_empty for g in geoms)
    assert abs(sum(g.area for g in geoms)-unary_union(geoms).area)<1e-6
    assert land.symmetric_difference(unary_union(geoms)).area<.001
    source = dict(url=URL, edition='Telinkangas 2005, p. 40, fig. 4 after Talve 1990, p. 410',
                  outline=base['source'],accessed='2026-12-30')
    data = dict(type='FeatureCollection',source=source,features=features)
    (ROOT/'finland-talve.geo.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n','utf-8')
    rows = [f['properties'] for f in features]
    (ROOT/'finland-talve.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n','utf-8')


if __name__ == '__main__':
    build()

"""Pack CC0 MakeHuman core geometry for the two fabric dress forms (no skin maps).
Source https://github.com/makehumancommunity/mpfb2/tree/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data
Run with a folder containing 3dobjs/base.obj and the six macrodetails/*-young.target.gz
files (flat, or arranged as in the repository under targets/macrodetails). Requires numpy.
"""
from pathlib import Path
import sys
import numpy as np

source = Path(sys.argv[1])
base = source / '3dobjs/base.obj'
vertices, groups = [], {}
for line in (base if base.exists() else source / 'base.obj').read_text().splitlines():
    if line.startswith('v '):
        vertices.append(list(map(float, line.split()[1:4])))
    elif line.startswith('g '):
        group = groups.setdefault(line.split()[1], [])
    elif line.startswith('f '):
        group.append([int(p.split('/')[0])-1 for p in line.split()[1:]])
faces = np.array(groups['body'])
count = faces.max()+1
assert np.array_equal(np.unique(faces), np.arange(count))
indices = faces[:, [0, 1, 2, 0, 2, 3]].astype('<u2')
output = Path(__file__).resolve().parents[1] / 'public/experience/flat-cut/forms.bin'
with output.open('wb') as dest:
    dest.write(np.array([count, indices.size], '<u4').tobytes())
    dest.write(indices.tobytes())
    for gender in ('female', 'male'):
        coords = np.array(vertices)
        for prefix in ('african', 'asian', 'caucasian'):
            name = f'{prefix}-{gender}-young.target.gz'
            data = np.loadtxt(source / name if (source / name).exists() else source / 'targets/macrodetails' / name)
            coords[data[:, 0].astype(int)] += data[:, 1:]/3
        coords[:, 1] -= coords[:count, 1].min()
        coords /= coords[:count, 1].max()
        # Neutral canvas, soften small surface details under the fitted fabric.
        body = coords[:count]
        a, b = faces.ravel(), np.roll(faces, 1, axis=1).ravel()
        weight = np.bincount(a)[:, None]
        mask = ((body[:, 1] > .425) & (body[:, 1] < .555) & (abs(body[:, 0]) < .085)) | (
            (body[:, 1] > .69) & (body[:, 1] < .78) & (body[:, 2] > .055))
        for _ in range(12):
            avg = np.stack([np.bincount(a, weights=c[b]) for c in body.T], axis=1) / weight
            body[mask] = (body[mask] + avg[mask]) / 2
        centers = [coords[np.unique(groups['joint-'+name])].mean(axis=0)
                   for name in ('l-shoulder', 'l-elbow', 'l-hand', 'l-eye', 'l-knee', 'l-ankle')]
        dest.write(np.vstack((centers, body)).astype('<f4').tobytes())

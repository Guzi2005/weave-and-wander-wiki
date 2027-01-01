"""Pack CC0 MakeHuman core geometry for the adult and school-age dress forms (no skin maps).
Source https://github.com/makehumancommunity/mpfb2/tree/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data
Run with a folder containing 3dobjs/base.obj and the six macrodetails/*-young.target.gz and six *-child.target.gz
files plus rigs/standard/{rig,weights}.mixamo.json (flat or in the repository tree).
Requires numpy.
"""
from pathlib import Path
import json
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
def standard(name):
    path = source / name
    return json.loads((path if path.exists() else source/'rigs/standard'/name).read_text())

rig = standard('rig.mixamo.json')['bones']
weights = standard('weights.mixamo.json')['weights']
names = list(rig)
links = [[n.split(':')[1], names.index(b['parent']) if b['parent'] else -1] for n,b in rig.items()]
metadata = json.dumps(links, separators=(',', ':')).encode()
metadata += b' ' * (-len(metadata) % 4)
skin = np.zeros((count,len(names)), dtype='<f4')
for i,name in enumerate(names):
    for vertex, weight in weights[name]:
        if vertex < count:
            skin[vertex,i] = weight
joints = np.argsort(-skin, axis=1)[:, :4]
values = np.take_along_axis(skin,joints,axis=1)
assert np.all(values.sum(axis=1)>0)
values /= values.sum(axis=1,keepdims=True)

def head(coords,bone):
    ref = bone['head']
    ids = ref['vertex_indices'] if ref['strategy']=='MEAN' else np.unique(groups[ref['cube_name']])
    return coords[ids].mean(axis=0)

output = Path(__file__).resolve().parents[1] / 'public/experience/flat-cut/forms.bin'
with output.open('wb') as dest:
    dest.write(np.array([count, indices.size, len(metadata)], '<u4').tobytes())
    dest.write(metadata)
    dest.write(indices.tobytes())
    dest.write(joints.astype('u1').tobytes())
    dest.write(values.tobytes())
    for gender in ('female', 'male'):
        coords = np.array(vertices)
        for prefix in ('african', 'asian', 'caucasian'):
            name = f'{prefix}-{gender}-young.target.gz'
            data = np.loadtxt(source / name if (source / name).exists() else source / 'targets/macrodetails' / name)
            coords[data[:, 0].astype(int)] += data[:, 1:]/3
        coords[:, 1] -= coords[:count, 1].min()
        # MakeHuman uses decimetres. Keep the source rest pose and all vertices.
        coords *= .1
        body = coords[:count]
        centers = [head(coords,rig[name]) for name in names]
        centers.append(coords[np.unique(groups['joint-l-eye'])].mean(axis=0))
        dest.write(np.vstack((centers, body)).astype('<f4').tobytes())

    # A separate neutral rest mesh. Derive all 52 pivots and both eye centres
    # from the child target data, never from either packed adult form.
    coords = np.array(vertices)
    for prefix in ('african', 'asian', 'caucasian'):
        for gender in ('female', 'male'):
            name = f'{prefix}-{gender}-child.target.gz'
            data = np.loadtxt(source / name if (source / name).exists() else source / 'targets/macrodetails' / name)
            coords[data[:, 0].astype(int)] += data[:, 1:]/6
    coords[:, 1] -= coords[:count, 1].min()
    coords *= 1.40 / coords[:count, 1].max()
    centers = [head(coords,rig[name]) for name in names]
    centers.append(coords[np.unique(groups['joint-l-eye'])].mean(axis=0))
    dest.write(np.vstack((centers, coords[:count])).astype('<f4').tobytes())

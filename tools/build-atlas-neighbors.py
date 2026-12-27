"""Rebuild the map peer graph after importing boundaries. Requires Shapely 2."""
import json
from collections import defaultdict
from pathlib import Path
from shapely import STRtree
from shapely.geometry import shape

root = Path(__file__).resolve().parents[1] / 'public/library'
layers = defaultdict(dict)
edges = defaultdict(set)


def collect(file, layer):
    for feature in json.loads(file.read_bytes())['features']:
        prop = feature['properties']
        key = str(prop.get('adcode') or prop.get('id'))
        if not feature['geometry'] or not prop.get('name') or key == 'None':
            continue
        area = shape(feature['geometry'])
        layers[layer][key] = area
        if layer.startswith('china-divisions/') or layer.startswith(('guizhou/', 'sichuan/')):
            # Compare across files as well, including municipal districts.
            tier = 'town' if len(key) == 9 else 'city' if prop.get('level') == 'city' or key.endswith('00') else 'county'
            layers[tier][key] = area


for folder in ['china-divisions', 'sichuan', 'guizhou']:
    for path in sorted((root / folder).glob('*.geo.json')):
        if path.name.split('.')[0].isdigit():
            collect(path, folder + '/' + path.stem)
for country in json.loads((root / 'atlas-coverage.json').read_bytes()).values():
    collect(root / (country['key'] + '.geo.json'), country['key'])

for layer in layers.values():
    ids, areas = list(layer), list(layer.values())
    # Boundaries are independently simplified. Include tiny gaps and point contacts.
    for i, j in STRtree(areas).query(areas, predicate='dwithin', distance=.0008).T:
        if i != j:
            edges[ids[i]].add(ids[j])

# Smallest-last ordering keeps the number of already assigned neighbours low.
pending = {key: set(row) for key, row in edges.items()}
ordered = []
while pending:
    key = min(pending, key=lambda k: (len(pending[k]), k))
    peers = pending.pop(key)
    for peer in peers:
        pending[peer].remove(key)
    ordered.append([key, *sorted(peers)])

ordered.reverse()
print(len(ordered), 'areas,', sum(len(row)-1 for row in ordered), 'contacts, max prior', max(map(len,ordered))-1)
(root / 'atlas-neighbors.json').write_text(json.dumps(ordered, separators=(',', ':'))+'\n', encoding='utf8')

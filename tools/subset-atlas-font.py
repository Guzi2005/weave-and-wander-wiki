"""Rebuild the bundled country label font with Python fonttools[woff] and Node."""
from pathlib import Path
import subprocess
import sys
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
LABELS = """
import fs from 'node:fs';
import {loadWorldMapData} from './public/library/world-map.js';
import {labelName} from './public/library/atlas-lettering.js';
global.fetch=async url=>({ok:true,json:()=>JSON.parse(fs.readFileSync(url))});
const {data}=await loadWorldMapData();
for(const {name,m49Code,isoAlpha2} of data.countries){
  for(const language of ['zh','en','native']){
    process.stdout.write(labelName({name,region:'world-'+m49Code,iso:isoAlpha2},language));
  }
}
"""

def build(font):
    if font['name'].getDebugName(6) != 'SJzhuanli-Regular':
        raise ValueError('Expected SJzhuanli-Regular')
    text = subprocess.check_output(['node','--input-type=module','-e',LABELS],cwd=ROOT).decode()
    chars = set(map(ord,text))
    covered = chars.intersection(font.getBestCmap())
    missing = ''.join(chr(c) for c in chars-covered if 0x4e00 <= c <= 0x9fff)
    if missing:
        raise ValueError(f'Missing Han characters: {missing}')
    options = subset.Options()
    options.layout_features = []
    options.name_IDs = ['*']
    options.name_languages = ['*']
    cutter = subset.Subsetter(options=options)
    cutter.populate(unicodes=covered)
    cutter.subset(font)
    font.flavor = 'woff2'
    target = ROOT/'public/library/article-fonts/sjzhuanli-countries.woff2'
    font.save(target)
    assert set(TTFont(target).getBestCmap()) == covered
    print(len(covered), 'characters,',target.stat().st_size,'bytes')

if __name__ == '__main__':
    build(TTFont(sys.argv[1]))

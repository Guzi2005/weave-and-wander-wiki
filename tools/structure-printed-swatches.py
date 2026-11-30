from pathlib import Path
import json,re,statistics
from PIL import Image,ImageStat
p=Path('public/library/research/book-ocr.json')
data=json.loads(p.read_text(encoding='utf8'))
pages=data['WW-BIB-ZOT-QFFXHELU']
for page in pages:
 n=page['page']; base=Path('.local-development/book-ocr/LS4ZNYKB')/str(n)
 words=[]
 for token in json.loads(base.with_suffix('.json').read_text(encoding='utf8')).get('words',[]):
  t,x,y,w,h=token.rsplit('|',4);words.append((t,*map(float,(x,y,w,h))))
 im=Image.open(base.with_suffix('.jpg')).convert('RGB'); W,H=im.size
 sw=[]
 for t,x,y,w,h in words:
  if not re.match(r'^C[0-9OIl]',t,re.I) or h<5:continue
  cy=round(y+h/2)
  # Sample the flat printed patch immediately preceding the cyan value.
  for dx in range(5,32):
   cx=round(x)-dx
   if cx<3:break
   stat=ImageStat.Stat(im.crop((cx-2,cy-2,cx+3,cy+3)))
   if min(stat.mean)>220 or max(stat.stddev)>13:continue
   printline=' '.join(a for a,b,c,d,e in words if x<=b<x+155 and abs(c+e/2-cy)<max(5,h*.5))
   sw.append(dict(point=[cx,cy],rgb='#%02x%02x%02x'%tuple(map(round,stat.median)),printed=printline));break
 page['plates']=[plate for plate in page.get('plates',[]) if '-row-' not in plate['image']]
 page['swatches']=sw
 # A horizontal line of chips under the illustration identifies its colourway.
 bands=[]
 for s in sorted(sw,key=lambda s:s['point'][1]):
  if not bands or s['point'][1]-bands[-1][0]['point'][1]>12:bands.append([])
  bands[-1].append(s)
 bands=[g for g in bands if len(g)>=2 and max(s['point'][0] for s in g)-min(s['point'][0] for s in g)>W*.18]
 top=int(H*.045)
 for j,g in enumerate(bands):
  bottom=min(s['point'][1] for s in g)-15
  if bottom-top<35:continue
  box=[int(W*.055),top,int(W*.945),bottom];name=f'{n}-row-{j+1}.webp'
  im.crop(box).save(Path('public/assets/book-analysis/LS4ZNYKB')/name,quality=84)
  page.setdefault('plates',[]).append(dict(image='/assets/book-analysis/LS4ZNYKB/'+name,box=box,rgb=[s['rgb'] for s in sorted(g,key=lambda s:s['point'][0])]))
  top=bottom+42
p.write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
print(sum(len(x['swatches']) for x in pages),sum(len(x.get('plates',[])) for x in pages))

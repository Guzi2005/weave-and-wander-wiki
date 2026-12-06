from pathlib import Path
from PIL import Image,ImageStat
import json,re,statistics
base=Path('.local-development/book-ocr')
out=Path('public/assets/book-analysis')
data={}
for key,id,count in [('LS4ZNYKB','WW-BIB-ZGSSMZ-TAPS',210),('B5ITK5I7','WW-BIB-YNSSMZ-FSJQ-2004',123)]:
 pages=[]
 dest=out/key
 dest.mkdir(exist_ok=True,parents=True)
 for n in range(1,count+1):
  lines=json.loads((base/key/f'{n}.json').read_text(encoding='utf8'))['lines']
  page={'page':n,'text':'\n'.join(lines)}
  pages.append(page)
  if key!='LS4ZNYKB':continue
  im=Image.open(base/key/f'{n}.jpg').convert('RGB')
  w,h=im.size
  thumb=im.resize((360,round(360*h/w)))
  pix=thumb.load(); H=thumb.height
  candidates=[]
  for x in range(12,65):
   ys=[]
   for y in range(20,H-20):
    c=pix[x,y]
    if max(c)>240 and min(c)>190:continue
    if max(abs(a-b) for a,b in zip(c,pix[x+3,y+2]))>14:continue
    if min(pix[x-5,y])<190 or min(pix[x+8,y])<175:continue
    if not ys or y-ys[-1][-1]>2:ys.append([])
    ys[-1].append(y)
   rows=[round(statistics.mean(g)) for g in ys if 3<=len(g)<=14]
   candidates.append((len(rows),x,rows))
  _,x,rows=max(candidates)
  groups=[]
  for y in rows:
   if not groups or y-groups[-1][-1]>25:groups.append([])
   groups[-1].append(y)
  groups=[g for g in groups if len(g)>=3]
  if not groups:continue
  page['plates']=[]
  mids=[statistics.mean(g) for g in groups]
  for i,g in enumerate(groups):
   y1=max(0,round((mids[i-1]+mids[i])/2 if i else mids[i]-65))
   y2=min(H,round((mids[i]+mids[i+1])/2 if i+1<len(groups) else mids[i]+65))
   box=[round((x+50)*w/360),round(y1*h/H),round(.94*w),round(y2*h/H)]
   name=f'{n}-{i+1}.webp'
   im.crop(box).save(dest/name,quality=84)
   page['plates'].append({'image':f'/assets/book-analysis/{key}/{name}','box':box,'rgb':['#%02x%02x%02x'%pix[x,y] for y in g]})
 data[id]=pages
Path('public/library/research/book-ocr.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')

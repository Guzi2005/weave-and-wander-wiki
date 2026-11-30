import json,re
from pathlib import Path
p=Path('public/library/research/book-ocr.json')
d=json.loads(p.read_text(encoding='utf8'))
ethnics=sum([json.loads(Path('public/library/research/ethnic-'+suffix+'.json').read_text(encoding='utf-8-sig')) for suffix in ['a','b']],[])
for pages in d.values():
 for page in pages:
  text=re.sub(r'\s+','',page['text'])
  page['mentions']=[{'name':row['name'],'href':'#/ethnic/'+row['id']} for row in ethnics if row['name'] in text]
  page['festivals']=[f for f in ['泼水节','火把节','三月街','目瑙纵歌','刀杆节','阔时节','三朵节','绕三灵','花山节','盘王节','开门节','关门节','新米节','丰收节'] if f in text]
p.write_text(json.dumps(d,ensure_ascii=False),encoding='utf8')

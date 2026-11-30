from pathlib import Path
import re
root=Path('public'); missing={}
for f in root.rglob('*'):
 if f.suffix not in ['.js','.html','.css'] or 'vendor' in f.parts or 'papercut' in f.parts:continue
 for n,line in enumerate(f.read_text(encoding='utf-8-sig').splitlines(),1):
  for url in re.findall(r"""["'(](/(?:assets|library|experience)/[\w./-]+\.(?:png|jpg|webp|js|json|css|glb|svg))["')]""",line):
   if not (root/url[1:]).is_file():missing.setdefault(url,[]).append(f'{f}:{n}')
for url,refs in missing.items():print(url,' '.join(refs[:2]))
print(len(missing))

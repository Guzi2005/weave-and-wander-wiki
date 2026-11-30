from pathlib import Path
import json
folder=Path('public/library/research')
books=json.loads((folder/'book-ocr.json').read_text(encoding='utf8'))
(folder/'book-scan-index.json').write_text(json.dumps({key:len(pages) for key,pages in books.items()},indent=2),encoding='utf8')

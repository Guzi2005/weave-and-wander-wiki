"""Sync institution compositions, book covers, descriptions and paper doll plates."""
import argparse, hashlib, json, os, re, sqlite3, time
from pathlib import Path
from threading import local
from concurrent.futures import ThreadPoolExecutor
import requests
try:
    import tomllib as toml
except ImportError:
    import toml

root = Path(__file__).resolve().parents[1]
state = root/'.local-development/admin-art-state.json'
media = root/'public/media'
origin = 'https://ww-wiki.fluorescentmice.fun'
api = 'https://api.cloudflare.com/client/v4'
pattern = re.compile(r'/media/[\w-]+\.(?:webp|png)')
where = """id LIKE 'institution:%:composition' OR id LIKE 'book-cover:%' OR id LIKE 'sticker-page:%' OR id LIKE 'doll-picture:%' OR id LIKE 'card-picture:%' OR id LIKE 'limis-picture:%'
 OR id LIKE 'card-cover:%' OR id LIKE 'book-text:%' OR id LIKE 'WW-BIB-%:catalog' OR id LIKE 'WW-BIB-%:intro'
 OR id LIKE 'WW-BIB-%:preface' OR id LIKE '#/asset/WW-BIB-%|基本信息|0'
 OR id LIKE '#/asset/WW-BIB-%|内容简介|0'"""

def artwork(key):
    return key.startswith(('institution:', 'book-cover:', 'sticker-page:', 'doll-picture:', 'card-picture:', 'limis-picture:'))
def sha(data):
    return hashlib.sha256(data).hexdigest()

# Reuse a TLS connection per worker only for public, read-only image checks.
# Cloudflare writes and authenticated requests keep their original retry policy.
_image_clients = local()

def call(method,url,**kw):
    image = method=='GET' and url.startswith(origin+'/media/')
    if image and not hasattr(_image_clients, 'session'):
        _image_clients.session = requests.Session()
    request = _image_clients.session.request if image else requests.request
    attempts = 10 if image else 4
    for attempt in range(attempts):
        try:
            r=request(method,url,timeout=(12,35) if image else 35,allow_redirects=False,**kw)
            if r.status_code<500 and r.status_code!=429: break
        except requests.RequestException:
            if attempt+1==attempts: raise
        time.sleep(1+attempt)
    if not 200<=r.status_code<300:
        raise RuntimeError(f'{method} {url.split("/")[-1]} HTTP {r.status_code}')
    return r

def cf(path,**kw):
    method=kw.pop('method','GET')
    response=call(method,api+path,headers={'Authorization':'Bearer '+token,**kw.pop('headers',{})},**kw)
    if method=='PUT': return
    data=response.json()
    if not data['success']: raise RuntimeError('Cloudflare request failed')
    return data['result']

def query(sql,args=()):
    result=cf(d1,method='POST',json={'sql':sql,'params':list(args)})
    if not result or not all(r['success'] for r in result): raise RuntimeError('D1 query failed')
    return result[0]['results']

def index(rows):
    return {row['id']:dict(row) for row in rows}

def remote_file(path):
    if not re.fullmatch(r'/media/ww-research-[a-f0-9]{64}\.(?:webp|png)',path):
        raise ValueError('Unexpected hosted path: '+path)
    digest=Path(path).stem.rsplit('-',1)[1]
    for attempt in range(3):
        # A CDN can return a stale response with status 200. Only accept the
        # named image after checking every byte against its content address.
        options={}
        if attempt:
            time.sleep(attempt)
            options={'params':{'verify':str(time.time_ns())},'headers':{'Cache-Control':'no-cache'}}
        data=call('GET',origin+path,**options).content
        if sha(data)==digest:
            return data
    raise ValueError('Hosted image mismatch '+path)

def local_file(path):
    f=media/Path(path).name
    if f.resolve().parent!=media.resolve(): raise ValueError(path)
    return f.read_bytes()

def canonical(text,uploads):
    def rewrite(m):
        path=m.group()
        data=local_file(path)
        target='/media/ww-research-'+sha(data)+Path(path).suffix
        uploads[target]=path
        return target
    return pattern.sub(rewrite,text)

def decision(old,a,b):
    if a==b: return 'equal'
    if old and (not a or not b): return 'conflict'
    if not a or a==old: return 'pull'
    if not b or b==old: return 'push'
    return 'conflict'

def save(key,text,old,local):
    rev=old['revision'] if old else 0
    sql="""INSERT INTO section_edits(id,revision,changes) SELECT ?,1,? WHERE ?=0
    OR EXISTS(SELECT 1 FROM section_edits WHERE id=? AND revision=?)
    ON CONFLICT(id) DO UPDATE SET revision=revision+1,changes=excluded.changes WHERE section_edits.revision=?
    RETURNING revision"""
    params=[key,text,rev,key,rev,rev]
    history='INSERT OR IGNORE INTO section_edit_history(id,revision,changes,editor,savedAt) VALUES(?,?,?,?,?)'
    def run(sql,args):
        return db.execute(sql.replace('RETURNING revision',''),args).rowcount if local else query(sql,args)
    with db:
        if not run(sql,params): raise RuntimeError('Concurrent edit: '+key)
        run(history,[key,rev+1,text,'admin-art-sync',int(time.time()*1000)])

def main():
    global token,d1,db
    parser=argparse.ArgumentParser()
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--apply',action='store_true')
    mode.add_argument('--verify',action='store_true')
    parser.add_argument('--prefer-online',action='append',default=[])
    parser.add_argument('--prefer-local',action='append',default=[])
    opts=parser.parse_args()
    if set(opts.prefer_local)&set(opts.prefer_online):
        parser.error('Choose only one version per record')
    token=os.getenv('CLOUDFLARE_API_TOKEN')
    if not token:
        config=Path(os.environ['APPDATA'])/'xdg.config/.wrangler/config/default.toml'
        token=toml.loads(config.read_text(encoding='utf8'))['oauth_token']
    account=os.getenv('CLOUDFLARE_ACCOUNT_ID')
    if not account:
        accounts=cf('/accounts')
        if len(accounts)!=1: raise RuntimeError('Set CLOUDFLARE_ACCOUNT_ID')
        account=accounts[0]['id']
    cfg=toml.loads((root/'wrangler.toml').read_text(encoding='utf-8-sig'))['env']['production']
    d1='/accounts/'+account+'/d1/database/'+cfg['d1_databases'][0]['database_id']+'/query'
    r2='/accounts/'+account+'/r2/buckets/'+cfg['r2_buckets'][0]['bucket_name']+'/objects/'
    db=sqlite3.connect((root/'data/accounts.sqlite').as_uri()+'?mode=rw',uri=True,timeout=10)
    db.row_factory=sqlite3.Row
    sql='SELECT id,revision,changes FROM section_edits WHERE '+where
    local=index(db.execute(sql))
    remote=index(query(sql))
    last=json.loads(state.read_text()) if state.exists() else {}
    uploads,plan,expected={},{},{}
    if last.keys()-(local.keys()|remote.keys()):
        raise RuntimeError('Previously synced records missing from both databases')
    for key in sorted(local.keys()|remote.keys()):
        a=local[key]['changes'] if key in local else None
        if a and artwork(key): a=canonical(a,uploads)
        b=remote[key]['changes'] if key in remote else None
        act=decision(last.get(key),sha(a.encode()) if a else None,sha(b.encode()) if b else None)
        if act=='conflict':
            if key in opts.prefer_online and b: act='pull'
            if key in opts.prefer_local and a: act='push'
        if act!='equal': print(act,key,flush=True)
        plan[key]=act
        expected[key]=a if act=='push' else b
    if 'conflict' in plan.values(): raise RuntimeError('Resolve conflicts before publishing')
    if opts.verify and any(act!='equal' for act in plan.values()):
        raise RuntimeError('Pending edits found')
    if not opts.apply and not opts.verify:
        print('Preview only:',len(plan))
        return
    def transfer(path):
        if path in uploads:
            data=local_file(uploads[path])
            if sha(data) not in path: raise ValueError('File changed')
            if opts.apply and path not in existing:
                cf(r2+Path(path).name,method='PUT',headers={'Content-Type':'image/'+path.split('.')[-1]},data=data)
        data=remote_file(path)
        if path in downloads:
            dst=media/Path(path).name
            if not dst.exists():
                with dst.open('xb') as f: f.write(data)
            if local_file(path)!=data: raise ValueError('Local image mismatch '+path)
    existing=set(pattern.findall(' '.join(r['changes'] for k,r in remote.items() if artwork(k))))
    downloads=set(pattern.findall(' '.join(expected[k] for k in plan if artwork(k) and plan[k]=='pull')))
    paths=set(pattern.findall(' '.join(v for k,v in expected.items() if artwork(k))))
    with ThreadPoolExecutor(4) as pool: list(pool.map(transfer,sorted(paths)))
    print('Verified images:',len(paths),flush=True)
    for k,act in plan.items():
        if act=='pull': save(k,expected[k],local.get(k),True)
        if act=='push': save(k,expected[k],remote.get(k),False)
    public=index(call('GET',origin+'/api/section-edits',headers={'Cache-Control':'no-cache'}).json())
    current=index(db.execute(sql))
    if current.keys()!=expected.keys() or {r['id']:r['changes'] for r in query(sql)}!=expected:
        raise RuntimeError('Records changed during verification')
    for k,v in expected.items():
        value=current[k]['changes']
        if public.get(k,{}).get('changes')!=v or (canonical(value,{}) if artwork(k) else value)!=v:
            raise RuntimeError('Verification failed: '+k)
    print('Verified records:',len(expected))
    if opts.verify: return
    state.parent.mkdir(exist_ok=True)
    temp=state.with_suffix('.tmp')
    temp.write_text(json.dumps({k:sha(v.encode()) for k,v in expected.items()},indent=2))
    temp.replace(state)

if __name__=='__main__': main()

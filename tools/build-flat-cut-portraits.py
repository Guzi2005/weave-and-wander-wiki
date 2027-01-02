"""Pack MakeHuman CC0 head assets for the flat-cut dress forms.
python tools/build-flat-cut-portraits.py <same flat MPFB inputs as build-flat-cut-forms.py> <unzipped MakeHuman system assets>
Requires NumPy and Pillow. No whole-body maps are exported.
CC0 MakeHuman System Assets (Data Collection AB, Joel Palmius, Jonas Hauquier)
https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html
https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip
Uses hm08 bind coordinates, not the raw asset pose. The child uses its own
macro target; female and child use the same face-only colour/detail atlas.

"""
import sys
import json
from pathlib import Path
import numpy as np
from PIL import Image

src, pack = map(Path, sys.argv[1:3])
out = Path(__file__).resolve().parents[1]/'public/experience/flat-cut/portrait'
out.mkdir(exist_ok=True)


def obj(path, body=False):
    pos, uv, faces = [], [], []
    group = None
    for line in path.read_text().splitlines():
        if line.startswith('v '):
            pos.append(line.split()[1:4])
        if line.startswith('vt '):
            uv.append(line.split()[1:3])
        if line.startswith('g '):
            group = line.split()[1]
        if line.startswith('f ') and (not body or group=='body'):
            face = [tuple(int(s)-1 for s in e.split('/')[:2]) for e in line.split()[1:]]
            for j in range(2,len(face)):
                faces.append([face[0],face[j-1],face[j]])
    return np.array(pos,float), np.array(uv,float), np.array(faces)


rest, tex, faces = obj(src/'base.obj',True)
count = faces[:,:,0].max()+1
coords = []
for kind in ['female','male','child']:
    v = rest.copy()
    genders = ['female','male'] if kind=='child' else [kind]
    for g in genders:
        for prefix in ['african','asian','caucasian']:
            age = 'child' if kind=='child' else 'young'
            tr = np.loadtxt(src/f'{prefix}-{g}-{age}.target.gz')
            v[tr[:,0].astype(int)] += tr[:,1:]/(3*len(genders))
    v[:,1] -= v[:count,1].min()
    v *= 1.4/v[:count,1].max() if kind=='child' else .1
    coords.append(v)

# Only the face UV island, cropped above the neck, with neutral padding.
region = (1308,366,2040,1752)
face_uv = np.zeros((count,2))
for i,j in faces.reshape(-1,2):
    x,y = tex[j]*2048
    if x>1310 and 303<y<1678 and rest[i,1]>6.1:
        face_uv[i] = [(x-region[0])/(region[2]-region[0]),(y-2048+region[3])/(region[3]-region[1])]
for g in ['female','male']:
    im = Image.open(next((pack/'skins'/('young_caucasian_'+g)).glob('*.png'))).convert('RGB')
    assert im.size==(2048,2048)
    im.crop(region).save(out/(g+'.webp'),quality=95)
eye = Image.open(next((pack/'eyes').rglob('grey_eye.png')))
eye.crop((603,186,843,426)).convert('RGB').save(out/'iris.webp',quality=97)

blob = bytearray()
table = {}


def append(values, dtype):
    blob.extend(np.asarray(values,dtype=dtype).tobytes())


valid = np.flatnonzero(face_uv[:,0])
table['uv'] = len(valid)
append(np.c_[valid,np.round(face_uv[valid]*65535)],'<u2')
styles = ['bob01','short02','short04','long01','ponytail01','eyebrow001','eyebrow005','eyebrow012','eyelashes01']
for name in styles:
    folder = 'eyebrows' if name.startswith('eyebrow') else 'eyelashes' if name.startswith('eyelash') else 'hair'
    path = pack/folder/name
    pos, uv, f = obj(path/(name+'.obj'))
    refs, factors, offsets, axes = [],[],[],{}
    for line in (path/(name+'.mhclo')).read_text().splitlines():
        t=line.split()
        if not t: continue
        if t[0].endswith('_scale'):
            axes[t[0][0]]=int(t[1]),int(t[2]),float(t[3])
        if t[0].isdigit():
            if len(t)==1: t=t*3+['1','0','0','0','0','0']
            refs.append(t[:3]); factors.append(t[3:6]); offsets.append(t[6:9])
    assert len(refs)==len(pos)
    pairs,idx=np.unique(f.reshape(-1,2),axis=0,return_inverse=True)
    table[name]=[len(blob)//2,len(pairs),idx.size]
    append(idx,'<u2')
    append(np.round(uv[pairs[:,1]].clip(0,1)*65535),'<u2')
    for v in coords:
        scale=[]
        for i,k in enumerate('xyz'):
            a,b,d=axes[k]
            scale.append(abs(v[a,i]-v[b,i])/d)
        xyz=(v[np.array(refs,int)]*np.array(factors,float)[:,:,None]).sum(1)+np.array(offsets,float)*scale
        # Store head-relative metres in 20 micron units.
        xyz-=v[881]
        if name=='long01':
            # Trim the length without compressing waves at the shoulders.
            t=np.maximum(-xyz[:,1]-.125,0)
            end=.276
            # Taper the cut ends, moving them clear of the collar.
            fade=np.clip((t-.055)/.12,0,1)
            xyz[:,0]*=1-.17*fade
            xyz[:,2]+=.013*fade
            xyz[:,1]=-np.minimum(-xyz[:,1],end)
            xyz[:,1]+=.004*np.sin(380*xyz[:,0])*fade
        if name=='bob01':
            x,y,z=xyz.T
            weight=np.clip((-y-.038)/.102,0,1)*np.clip((z-.038)/.048,0,1)
            angle=-1.20*weight*np.clip((.082-x)/.055,0,1)
            xyz[:,[0,2]]=np.stack([x*np.cos(angle)+z*np.sin(angle),z*np.cos(angle)-x*np.sin(angle)],axis=1)
        if name=='ponytail01':
            # Clear the back of the head and the neckline.
            xyz[:,2]-=.009*np.clip((-xyz[:,2]-.051)/.044,0,1)
            xyz[:,1]=np.maximum(xyz[:,1],-.15)+np.minimum(xyz[:,1]+.15,0)*.65

        assert abs(xyz).max()<.65
        append(np.round(xyz[pairs[:,0]]*50000),'<i2')
    im=Image.open(next(path.glob('*diffuse.png' if folder=='hair' else '*.png'))).convert('RGBA')
    im.thumbnail((1536,1536) if folder=='hair' else (512,512),getattr(Image, 'Resampling', Image).LANCZOS)
    a=np.array(im)
    active=a[:,:,3]>85
    value=np.mean(a[:,:,:3],axis=2)
    # Relative strand luminance lets the same style take a chosen pigment.
    if folder=='hair':
        grey=np.clip((value+4)/(np.percentile(value[active],65)+4)*164,0,255)
    else:
        grey=np.clip((value+6)/(np.median(value[active])+6)*168,0,255)
    if name=='long01':
        # Hair cards have bright baked highlights. Recover contrast within locks.
        from PIL import ImageFilter
        smoothed=np.array(Image.fromarray(value.astype('uint8')).filter(ImageFilter.GaussianBlur(7)))
        grey=np.clip((value+6)/(smoothed+6)*155+0.4*(value-50),0,255)
    a[:,:,:3]=grey[:,:,None]

    Image.fromarray(a).save(out/(name+'.webp'),quality=90,method=4)
header=json.dumps(table,separators=(',',':')).encode()
header+=b' '*(-len(header)%2)
(out/'heads.bin').write_bytes(len(header).to_bytes(2,'little')+header+blob)
# Recompute the fibre directions after all five atlases have been written.
import runpy
runpy.run_path(str(Path(__file__).with_name('bake-hair-flow.py')))

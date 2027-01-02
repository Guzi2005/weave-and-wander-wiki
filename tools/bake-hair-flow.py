"""Bake undirected fibre flow from the CC0 card atlases. Run after build-flat-cut-portraits.py."""
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]/'public/experience/flat-cut/portrait'
pack = root/'heads.bin'
n = 128
magic = b'FLOW128a'

def bake(key):
    rgb = np.asarray(Image.open(root/(key+'.webp')).convert('RGBA'), np.float32)[::-1]/255
    value, alpha = rgb[...,1], rgb[...,3]
    # Double angles make antiparallel fibres reinforce each other. In the UV
    # tangent plane, the strand axis is perpendicular to the strongest gradient.
    y,x = np.gradient(value)
    def pool(a):
        b = a.reshape(n,len(a)//n,n,len(a)//n).mean((1,3))
        for _ in range(2):
            for i in range(2):
                lo,hi = np.roll(b,1,i), np.roll(b,-1,i)
                b = (b*4+lo+hi)/6
        return b
    w = alpha**2
    xx,xy,yy = pool(w*x*x), pool(w*x*y), pool(w*y*y)
    length = np.hypot(yy-xx,2*xy)+1e-8
    signal = np.stack([.5+.5*(yy-xx)/length,.5-xy/length,
                       pool(value*w)/(pool(w)+1e-6),pool(alpha)],axis=2)
    return np.round(signal*255).clip(0,255).astype('uint8').tobytes()

names = ['long01','ponytail01','short02','short04','bob01']
content = pack.read_bytes()
if content.endswith(magic):
    content = content[:-len(magic)-len(names)*4*n*n]
pack.write_bytes(content+b''.join(map(bake,names))+magic)

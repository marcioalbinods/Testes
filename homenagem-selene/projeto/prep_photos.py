import numpy as np, os, sys
from PIL import Image, ImageFilter, ImageEnhance, ImageOps
SRC='/tmp/claude-0/-home-user-Testes/1e30e7c7-d34c-5121-b748-dbf080169229/images'
OUT='/tmp/claude-0/s/803110998049/scratchpad/w/photos'; os.makedirs(OUT,exist_ok=True)

def autocrop(im):
    a=np.asarray(im.convert('L')).astype(float)
    h,w=a.shape
    def edge(lines):
        n=0
        for L in lines:
            if L.mean()<28 and L.std()<14: n+=1
            else: break
        return n
    t=edge(a); b=edge(a[::-1]); l=edge(a.T); r=edge(a.T[::-1])
    pad=3
    box=(l+pad if l else 0, t+pad if t else 0, w-(r+pad if r else 0), h-(b+pad if b else 0))
    return im.crop(box), (t,b,l,r)

def levels(im, lo=0.4, hi=99.6, strength=0.75):
    a=np.asarray(im).astype(np.float32)
    # luminance-based stretch (preserves hue), plus mild per-channel white balance
    lum=a.mean(2)
    p0,p1=np.percentile(lum,lo),np.percentile(lum,hi)
    st=(a-p0)/(p1-p0)*255
    out=a*(1-strength)+st*strength
    return Image.fromarray(np.clip(out,0,255).astype(np.uint8))

def wb(im, amt=0.5):
    a=np.asarray(im).astype(np.float32)
    m=a.reshape(-1,3).mean(0); g=m.mean()
    gain=(g/m)**amt
    return Image.fromarray(np.clip(a*gain,0,255).astype(np.uint8))

# per-photo treatment: (wb amount, levels strength, saturation, denoise, sharpen)
cfg={
 1:(0.35,0.8,1.12,1,1), 2:(0.2,0.6,1.05,1,1), 3:(0.15,0.9,1.15,2,0), 4:(0.0,0.4,1.0,0,1),
 5:(0.1,0.5,1.03,1,1), 6:(0.1,0.5,1.03,0,1), 7:(0.1,0.5,1.05,0,1), 8:(0.15,0.6,1.05,1,1),
 9:(0.1,0.5,1.02,0,1), 10:(0.05,0.5,1.03,0,1), 11:(0.05,0.4,1.03,0,1), 12:(0.1,0.5,1.03,1,1),
 13:(0.3,0.8,1.08,1,1)}
for i in range(1,14):
    im=Image.open(f'{SRC}/{i}.jpg').convert('RGB')
    im,borders=autocrop(im)
    extra={1:(0,0,0,16)}.get(i)
    if extra: im=im.crop((extra[0],extra[1],im.width-extra[2],im.height-extra[3]))
    w,a_,s,dn,sh=cfg[i]
    if dn: im=im.filter(ImageFilter.MedianFilter(3)) if dn==2 else im.filter(ImageFilter.SMOOTH)
    if w: im=wb(im,w)
    im=levels(im,strength=a_)
    im=ImageEnhance.Color(im).enhance(s)
    # gentle warm grade
    arr=np.asarray(im).astype(np.float32); arr[...,0]*=1.02; arr[...,2]*=0.975
    im=Image.fromarray(np.clip(arr,0,255).astype(np.uint8))
    if sh: im=im.filter(ImageFilter.UnsharpMask(radius=1.6,percent=45,threshold=3))
    im.save(f'{OUT}/{i}.png')
    print(i,'borders t,b,l,r=',borders,'->',im.size)

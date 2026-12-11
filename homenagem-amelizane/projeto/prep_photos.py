import numpy as np, os, sys
from PIL import Image, ImageFilter, ImageEnhance, ImageOps
SRC='/tmp/claude-0/-home-user-Testes/1e30e7c7-d34c-5121-b748-dbf080169229/images'
OUT='/tmp/claude-0/s/803110998049/scratchpad/w2/photos'; os.makedirs(OUT,exist_ok=True)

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
cfg={14:(0.1,0.5,1.03,1,1),15:(0.1,0.5,1.03,1,1),16:(0.05,0.4,1.02,0,1),17:(0.1,0.5,1.03,0,1),
 18:(0.05,0.35,1.0,0,1),19:(0.1,0.5,1.03,1,1),20:(0.1,0.5,1.03,1,1)}
for i in range(14,21):
    im=Image.open(f'{SRC}/{i}.jpg').convert('RGB')
    im,borders=autocrop(im)
    w,a_,s,dn,sh=cfg[i]
    # low-res photos: upscale x2 first (Lanczos) so softening/sharpening work at display scale
    if max(im.size)<1200:
        im=im.resize((im.width*2,im.height*2),Image.LANCZOS)
    if dn: im=im.filter(ImageFilter.SMOOTH)
    if w: im=wb(im,w)
    im=levels(im,strength=a_)
    im=ImageEnhance.Color(im).enhance(s)
    arr=np.asarray(im).astype(np.float32); arr[...,0]*=1.02; arr[...,2]*=0.975
    im=Image.fromarray(np.clip(arr,0,255).astype(np.uint8))
    if sh: im=im.filter(ImageFilter.UnsharpMask(radius=2.0,percent=55,threshold=3))
    im.save(f'{OUT}/{i}.png')
    print(i,'borders',borders,'->',im.size)

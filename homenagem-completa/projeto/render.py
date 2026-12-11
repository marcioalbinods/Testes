"""Frame renderer for 'Uma vida que ensinou, uma história que fica.'
usage: python render.py timeline.json out.mp4 [start_frame end_frame] [--preview]"""
import json, sys, subprocess, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1920, 1080, 30
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FD = ROOT + '/fonts/'
F_SERIF = FD + 'cormorant-garamond-latin-500-normal.ttf'
F_SERIF_SB = FD + 'cormorant-garamond-latin-600-normal.ttf'
F_ITAL = FD + 'cormorant-garamond-latin-400-italic.ttf'
F_ITAL_M = FD + 'cormorant-garamond-latin-500-italic.ttf'
F_SANS = FD + 'montserrat-latin-300-normal.ttf'

LIGHT_TXT = (74, 57, 41); LIGHT_GOLD = (166, 128, 72)
DARK_TXT = (240, 228, 208); DARK_GOLD = (205, 168, 108)

def smooth(x):
    x = min(1.0, max(0.0, x)); return x * x * (3 - 2 * x)

# ---------------- backgrounds ----------------
def make_bg(c_center, c_edge, seed):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W * 0.5) / (W * 0.62)) ** 2 + ((yy - H * 0.44) / (H * 0.70)) ** 2)
    d = np.clip(d, 0, 1.4) / 1.4
    d = d ** 1.6
    c0 = np.array(c_center, np.float32); c1 = np.array(c_edge, np.float32)
    img = c0 * (1 - d[..., None]) + c1 * d[..., None]
    rng = np.random.default_rng(seed)
    grain = rng.normal(0, 1.6, (H, W, 1)).astype(np.float32)
    return np.clip(img + grain, 0, 255)

BG_LIGHT = make_bg((248, 242, 232), (222, 205, 180), 1)
BG_DARK = make_bg((38, 30, 24), (9, 7, 6), 2)

# soft bokeh particles
rng = np.random.default_rng(11)
PART = []
for i in range(16):
    r = rng.uniform(10, 46)
    PART.append(dict(x=rng.uniform(0, W), y=rng.uniform(0, H), r=r, vy=-rng.uniform(4, 12),
                     vx=rng.uniform(-3, 3), a=rng.uniform(0.05, 0.16), ph=rng.uniform(0, 6.28)))
SPR = {}
def sprite(r):
    k = int(r)
    if k not in SPR:
        s = 2 * k + 8
        yy, xx = np.mgrid[0:s, 0:s].astype(np.float32)
        d = np.sqrt((xx - s / 2) ** 2 + (yy - s / 2) ** 2) / k
        SPR[k] = np.clip(1 - d, 0, 1) ** 1.4
    return SPR[k]

def draw_particles(frame, t, strength, dark):
    if strength <= 0.01: return
    col = np.array((255, 236, 200) if dark > 0.5 else (255, 250, 238), np.float32)
    for p in PART:
        x = (p['x'] + p['vx'] * t) % (W + 120) - 60
        y = (p['y'] + p['vy'] * t) % (H + 120) - 60
        tw = 0.75 + 0.25 * math.sin(t * 0.6 + p['ph'])
        sp = sprite(p['r']); s = sp.shape[0]
        x0, y0 = int(x - s / 2), int(y - s / 2)
        xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + s), min(H, y0 + s)
        if xa >= xb or ya >= yb: continue
        a = sp[ya - y0:yb - y0, xa - x0:xb - x0, None] * p['a'] * tw * strength * (1.6 if dark > 0.5 else 1.0)
        reg = frame[ya:yb, xa:xb]
        frame[ya:yb, xa:xb] = reg * (1 - a) + col * a

# ---------------- text cards ----------------
def text_layer(blocks, dark):
    """blocks: list of dicts {text, font, size, gold?, gap_before, track} -> RGBA ndarray (premult float)"""
    img = Image.new('L', (W, H), 0)
    gold_mask = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(img); dg = ImageDraw.Draw(gold_mask)
    # measure
    items = []
    total = 0
    for b in blocks:
        if b.get('rule'):
            items.append(('rule', b, 0, b.get('gap', 30))); total += b.get('gap', 30) * 2; continue
        f = ImageFont.truetype(b['font'], b['size'])
        lh = int(b['size'] * b.get('lh', 1.28))
        lines = b['text'].split('\n')
        items.append(('text', b, f, lh, lines))
        total += b.get('gap_before', 0) + lh * len(lines)
    y = (H - total) / 2 + blocks[0].get('yoff', 0)
    for it in items:
        if it[0] == 'rule':
            b = it[1]; g = it[3]; y += g
            cx = W / 2; wv = b.get('w', 90)
            dg.line([(cx - wv, y), (cx - 9, y)], fill=255, width=2)
            dg.line([(cx + 9, y), (cx + wv, y)], fill=255, width=2)
            dg.polygon([(cx, y - 5), (cx + 5, y), (cx, y + 5), (cx - 5, y)], fill=255)
            y += g; continue
        _, b, f, lh, lines = it
        y += b.get('gap_before', 0)
        target = dg if b.get('gold') else d
        for ln in lines:
            tr = b.get('track', 0)
            if tr:
                widths = [f.getlength(c) + tr for c in ln]; tw = sum(widths) - tr
                x = (W - tw) / 2
                for c, wc in zip(ln, widths):
                    target.text((x, y + lh * 0.5), c, font=f, fill=255, anchor='lm'); x += wc
            else:
                target.text((W / 2, y + lh * 0.5), ln, font=f, fill=255, anchor='mm')
            y += lh
    a = np.asarray(img, np.float32) / 255; g = np.asarray(gold_mask, np.float32) / 255
    tc = np.array(DARK_TXT if dark else LIGHT_TXT, np.float32); gc = np.array(DARK_GOLD if dark else LIGHT_GOLD, np.float32)
    alpha = np.clip(a + g, 0, 1)
    rgb = a[..., None] * tc + g[..., None] * gc
    # soft glow / shadow for legibility
    sh = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))
    sh = np.asarray(sh, np.float32) / 255 * (0.18 if not dark else 0.45)
    return rgb, alpha, sh

# ---------------- photos ----------------
Q = 1.22  # supersample factor of the stage
def make_stage(path, mode):
    im = Image.open(path).convert('RGB')
    SW, SH = int(W * Q), int(H * Q)
    ar = im.width / im.height
    if mode == 'cover' or abs(ar - 16 / 9) < 0.12:
        s = max(SW / im.width, SH / im.height)
        im2 = im.resize((int(im.width * s + .5), int(im.height * s + .5)), Image.LANCZOS)
        x0 = (im2.width - SW) // 2; y0 = (im2.height - SH) // 2
        return im2.crop((x0, y0, x0 + SW, y0 + SH))
    # blurred backdrop
    s = max(SW / im.width, SH / im.height)
    bg = im.resize((int(im.width * s) + 2, int(im.height * s) + 2), Image.BILINEAR)
    bg = bg.crop(((bg.width - SW) // 2, (bg.height - SH) // 2, (bg.width - SW) // 2 + SW, (bg.height - SH) // 2 + SH))
    bg = bg.filter(ImageFilter.GaussianBlur(48))
    b = np.asarray(bg, np.float32) * 0.42 + np.array((40, 30, 20), np.float32) * 0.35
    stage = Image.fromarray(np.clip(b, 0, 255).astype(np.uint8))
    # foreground
    boxh = SH * 0.885; boxw = SW * 0.90
    s = min(boxw / im.width, boxh / im.height)
    fg = im.resize((int(im.width * s + .5), int(im.height * s + .5)), Image.LANCZOS)
    x0 = (SW - fg.width) // 2; y0 = (SH - fg.height) // 2
    # shadow
    sh = Image.new('L', (SW, SH), 0)
    ImageDraw.Draw(sh).rectangle([x0 + 6, y0 + 14, x0 + fg.width + 6, y0 + fg.height + 14], fill=170)
    sh = sh.filter(ImageFilter.GaussianBlur(26))
    stage = Image.composite(Image.new('RGB', (SW, SH), (8, 6, 4)), stage, sh)
    # thin warm border
    border = Image.new('RGB', (fg.width + 8, fg.height + 8), (244, 236, 222))
    stage.paste(border, (x0 - 4, y0 - 4))
    stage.paste(fg, (x0, y0))
    return stage

def kb_frame(stage, u, dur, mv):
    """Ken Burns: mv = (z0, z1, dx, dy) dx/dy in fraction of frame width over the clip"""
    z0, z1, dx, dy = mv
    p = u / dur
    p = p * p * (3 - 2 * p) * 0.6 + p * 0.4   # gentle ease
    z = z0 + (z1 - z0) * p
    SW, SH = stage.size
    cx = SW / 2 + dx * W * Q * (p - 0.5)
    cy = SH / 2 + dy * H * Q * (p - 0.5)
    k = Q / z
    img = stage.transform((W, H), Image.AFFINE, (k, 0, cx - W / 2 * k, 0, k, cy - H / 2 * k), resample=Image.BICUBIC)
    return np.asarray(img, np.float32)

# ---------------- video ----------------
class VideoSrc:
    def __init__(self, path, start_local, vertical=False):
        self.path = path; self.next = None
        if vertical:
            vf = (f'fps={FPS},split[a][b];[a]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},'
                  f'gblur=sigma=40,eq=brightness=-0.12:saturation=0.8[bg];[b]scale=-2:{H}:flags=lanczos,eq=contrast=1.14:brightness=-0.05:saturation=1.12:gamma=0.95[fg];'
                  f'[bg][fg]overlay=(W-w)/2:0,setsar=1')
        else:
            vf = f'fps={FPS},scale={W}:{H}:flags=lanczos,setsar=1'
        self.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{start_local:.4f}', '-i', path, '-filter_complex',
            vf, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
        self.last = None
    def read(self):
        b = self.p.stdout.read(W * H * 3)
        if len(b) == W * H * 3:
            self.last = np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32)
        return self.last if self.last is not None else np.zeros((H, W, 3), np.float32)

# ---------------- main ----------------
def main():
    tl = json.load(open(sys.argv[1]))
    out = sys.argv[2]
    clips = tl['clips']
    total = tl['total']
    nfr = int(round(total * FPS))
    f0, f1 = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 and sys.argv[3].isdigit() else (0, nfr)
    preview = '--preview' in sys.argv
    dark_pts = tl['dark']; part_pts = tl['particles']; black_pts = tl['black']
    interp = lambda pts, t: float(np.interp(t, [p[0] for p in pts], [p[1] for p in pts]))
    cache = {}
    videos = {}
    if preview:
        frames_to = [int(x) for x in sys.argv[sys.argv.index('--preview') + 1].split(',')]
    else:
        frames_to = range(f0, f1)
        enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
            '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p',
            '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-threads', '2', out], stdin=subprocess.PIPE)
    for fi in frames_to:
        t = fi / FPS
        dk = interp(dark_pts, t)
        frame = BG_LIGHT * (1 - dk) + BG_DARK * dk if 0 < dk < 1 else (BG_DARK.copy() if dk >= 1 else BG_LIGHT.copy())
        draw_particles(frame, t, interp(part_pts, t), dk)
        for ci, c in enumerate(clips):
            u = t - c['start']
            if u < 0 or u >= c['dur']: continue
            a = min(1.0, smooth(u / c['fi']) if c['fi'] > 0 else 1.0, smooth((c['dur'] - u) / c['fo']) if c['fo'] > 0 else 1.0)
            if a <= 0: continue
            if c['type'] == 'card':
                if ci not in cache: cache[ci] = text_layer(c['blocks'], c.get('dark', False))
                rgb, al, sh = cache[ci]
                lift = (1 - smooth(u / max(c['fi'], 0.01))) * 10
                if lift >= 0.5:
                    sft = int(round(lift))
                    rgb = np.roll(rgb, sft, 0); al = np.roll(al, sft, 0); sh = np.roll(sh, sft, 0)
                sa = (sh * a)[..., None]
                frame = frame * (1 - sa) + (np.array((20, 14, 8), np.float32) if not c.get('dark') else 0) * sa
                aa = (al * a)[..., None]
                frame = frame * (1 - aa) + rgb * a
            elif c['type'] == 'photo':
                if ci not in cache:
                    cache[ci] = make_stage(c['path'], c.get('mode', 'fit'))
                    for k in list(cache):
                        if k < ci - 2 and isinstance(cache[k], Image.Image): del cache[k]
                img = kb_frame(cache[ci], u, c['dur'], c['mv'])
                frame = frame * (1 - a) + img * a
            elif c['type'] == 'video':
                if ci not in videos:
                    videos[ci] = VideoSrc(c['path'], c.get('src_in', 0) + max(0, u), c.get('vertical', False))
                img = videos[ci].read()
                frame = frame * (1 - a) + img * a
        bl = interp(black_pts, t)
        if bl > 0: frame = frame * (1 - bl)
        f8 = np.clip(frame + 0.5, 0, 255).astype(np.uint8)
        if preview:
            Image.fromarray(f8).save(f'{out}_{fi:05d}.jpg', quality=88)
        else:
            enc.stdin.write(f8.tobytes())
        if fi % 300 == 0: print('frame', fi, '/', f1, flush=True)
    if not preview:
        enc.stdin.close(); enc.wait()

if __name__ == '__main__':
    main()

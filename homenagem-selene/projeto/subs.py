"""Builds subtitle cues from reviewed transcript JSON (cues_<name>.json: [[start,end,text],...] in source time)
and writes global ASS + SRT using the timeline."""
import json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def auto_cues(name, maxc=84):
    d = json.load(open(f'{R}/tr_{name}.json'))
    words = [w for s in d['segments'] for w in s['words']]
    cues, cur = [], []
    def flush():
        if cur:
            cues.append([cur[0][0], cur[-1][1], ''.join(w[2] for w in cur).strip()]); cur.clear()
    for i, w in enumerate(words):
        if cur and (w[0] - cur[-1][1] > 0.7): flush()
        cur.append(w)
        txt = ''.join(x[2] for x in cur).strip()
        end_p = re.search(r'[.!?…]$', w[2].strip())
        comma = re.search(r'[,;:]$', w[2].strip())
        if end_p and len(txt) > 18: flush()
        elif comma and len(txt) > 52: flush()
        elif len(txt) > maxc - 12: flush()
    flush()
    return cues

def wrap2(text, maxl=44):
    if len(text) <= maxl: return text
    words = text.split(); best = None
    for i in range(1, len(words)):
        a, b = ' '.join(words[:i]), ' '.join(words[i:])
        sc = max(len(a), len(b)) + (0 if re.search(r'[,.;:!?]$', a) else 4)
        if best is None or sc < best[0]: best = (sc, a, b)
    return best[1] + '\\N' + best[2]

def ts_ass(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h}:{m:02d}:{s:05.2f}'
def ts_srt(t):
    ms = int(round(t * 1000)); return f'{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}'

def build():
    tl = json.load(open(f'{R}/timeline.json'))
    allc = []
    for c in tl['clips']:
        if c['type'] != 'video': continue
        cues = json.load(open(f"{R}/cues_{c['name']}.json"))
        off = c['start'] - c.get('src_in', 0)
        for i, (s, e, txt) in enumerate(cues):
            # readability: min duration, small lead/tail, never overlap next cue
            s2 = s - 0.08; e2 = max(e + 0.35, s2 + max(1.3, len(txt) / 17))
            if i + 1 < len(cues): e2 = min(e2, cues[i + 1][0] - 0.1)
            gs, ge = s2 + off, e2 + off
            ge = min(ge, c['start'] + c['dur'] - 0.4); gs = max(gs, c['start'] + 0.3)
            if ge > gs: allc.append((gs, ge, txt))
    head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Leg,Montserrat Medium,50,&H00FFFFFF,&H00FFFFFF,&H00000000,&H8C0A0806,0,0,0,0,100,100,0.3,0,4,14,0,2,160,160,58,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ass = [head]; srt = []
    for i, (s, e, txt) in enumerate(allc):
        ass.append(f'Dialogue: 0,{ts_ass(s)},{ts_ass(e)},Leg,,0,0,0,,{{\\fad(120,120)}}{wrap2(txt)}\n')
        srt.append(f'{i+1}\n{ts_srt(s)} --> {ts_srt(e)}\n{wrap2(txt).replace(chr(92)+"N", chr(10))}\n')
    open(f'{R}/legendas.ass', 'w').write(''.join(ass))
    open(f'{R}/legendas.srt', 'w').write('\n'.join(srt))
    print(len(allc), 'cues')

if __name__ == '__main__':
    if sys.argv[1] == 'auto':
        for n in sys.argv[2:]:
            cues = auto_cues(n)
            json.dump([[round(a, 2), round(b, 2), t] for a, b, t in cues], open(f'{R}/cues_{n}.auto.json', 'w'), ensure_ascii=False, indent=0)
            for a, b, t in cues: print(f'{n} {a:6.2f} {b:6.2f} [{len(t)}] {t}')
    else:
        build()

import json, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FD = R + '/fonts/'
P = R + '/photos/'
V = '/root/.claude/uploads/1e30e7c7-d34c-5121-b748-dbf080169229/'
VID_AMIGOS = V + '82deb0c0-WhatsApp_Video_2026-12-07_at_21.30.15.mp4'
VID_FILHA = V + '11e41af1-WhatsApp_Video_2026-12-02_at_12.11.45.mp4'
cfg = json.load(open(R + '/video_cuts.json'))  # {amigos:{in,out}, filha:{in,out}}

SER = FD + 'cormorant-garamond-latin-500-normal.ttf'
SER_SB = FD + 'cormorant-garamond-latin-600-normal.ttf'
ITA = FD + 'cormorant-garamond-latin-500-italic.ttf'
SANS = FD + 'montserrat-latin-300-normal.ttf'

PACE = 0.8   # photos and cards ~20% faster (videos untouched)
clips = []; t = 0.0
def add(c, gap=0.0, overlap=0.0):
    """append clip sequentially. gap>0 = pause after previous end; overlap>0 = crossfade."""
    global t
    if c['type'] in ('card', 'photo'):
        c['dur'] = round(max(c['dur'] * PACE, c['fi'] + c['fo'] + 1.6), 2)
    c['start'] = t + gap - overlap
    t = c['start'] + c['dur']
    clips.append(c); return c

def card(text, size=64, font=ITA, dur=7.0, dark=False, rule=False, extra=None, fi=1.6, fo=1.4):
    blocks = []
    if extra: blocks += extra
    blocks.append({'text': text, 'font': font, 'size': int(size * 1.08), 'lh': 1.32})
    if rule: blocks.append({'rule': True, 'gap': 34, 'w': 70})
    return {'type': 'card', 'blocks': blocks, 'dur': dur, 'fi': fi, 'fo': fo, 'dark': dark}

MOV = [(1.0, 1.075, 0.02, 0.0), (1.075, 1.0, -0.02, 0.0), (1.0, 1.07, -0.015, -0.01), (1.07, 1.0, 0.015, 0.01)]
mi = 0
def photo(n, dur, mode='fit'):
    global mi
    mv = MOV[mi % 4]; mi += 1
    return {'type': 'photo', 'path': f'{P}{n}.png', 'dur': dur, 'fi': 1.4, 'fo': 1.4, 'mv': mv, 'mode': mode, 'n': n}

marks = {}
# ---------------- MOMENTO 1 ----------------
add({'type': 'card', 'dur': 10.0, 'fi': 2.4, 'fo': 1.6, 'blocks': [
    {'text': 'H O M E N A G E M', 'font': SANS, 'size': 24, 'gold': True, 'lh': 1.0, 'yoff': -10},
    {'rule': True, 'gap': 34, 'w': 80},
    {'text': 'Uma vida que ensinou,\numa história que fica.', 'font': SER_SB, 'size': 104, 'lh': 1.18}]}, gap=1.2)
add(card('Existem pessoas que passam pela nossa vida.\nE existem aquelas que deixam um pouquinho de si\nem cada pessoa que encontram.', 58, dur=10.0), gap=0.5)
marks['photos_start'] = t
add(photo(3, 9.5), gap=0.4)
add(photo(5, 8.0), overlap=1.3)
add(photo(8, 9.5), overlap=1.3)
add(card('Por trás de cada fotografia,\nexiste uma história.', 64, dur=6.0), gap=0.2)
add(photo(9, 9.0), gap=0.2)
add(photo(10, 8.0), overlap=1.3)
add(photo(11, 7.5), overlap=1.3)
add(photo(12, 7.5), overlap=1.3)
add(card('Ensinar é muito mais do que transmitir conhecimento.\nÉ deixar marcas que o tempo não apaga.', 60, dur=7.0), gap=0.2)
add(photo(6, 9.0), gap=0.2)
add(photo(4, 10.0), overlap=1.3)
add(card('Cada pessoa que cruzou seu caminho\nlevou consigo um pouquinho daquilo que você ensinou.', 58, dur=7.5), gap=0.2)
marks['photos_end'] = t
# ---------------- MOMENTO 2 ----------------
add(card('Mas uma história tão bonita\nnão poderia ser contada apenas por fotografias…', 62, dur=6.5), gap=0.6)
add(card('Ela também vive nas palavras e nas lembranças\nde quem teve a felicidade de caminhar ao seu lado.', 58, dur=7.5), gap=0.3)
a = cfg['amigos']
marks['amigos_start'] = t + 0.6
add({'type': 'video', 'path': VID_AMIGOS, 'src_in': a['in'], 'dur': a['out'] - a['in'], 'fi': 1.0, 'fo': 1.4, 'name': 'amigos'}, gap=0.6)
marks['amigos_end'] = t
# ---------------- MOMENTO 3 ----------------
add(card('Amizades que se transformaram em histórias.', 62, dur=5.5), gap=0.6)
add(card('Uma carreira assim não se mede em anos.\nMede-se em tudo o que floresce\nno coração das pessoas.', 62, dur=8.5), gap=0.4)
add(card('Você ensina muito mais do que está escrito nos livros.\nEnsina com sua presença, suas atitudes, sua dedicação\ne, principalmente, com seu jeito de ser.', 56, dur=10.5, rule=True), gap=0.4)
marks['m3_end'] = t
# ---------------- MOMENTO 4 (surpresa) ----------------
marks['dark_start'] = t + 0.5
add(card('E quando pensamos que já ouvimos\ntodas as palavras de carinho…', 64, dur=6.5, dark=True, fi=2.0, fo=1.8), gap=3.0)
add(card('Existe um amor que atravessa qualquer distância.', 66, dur=6.0, dark=True, fi=2.0, fo=2.0), gap=1.6)
f = cfg['filha']
marks['filha_start'] = t + 1.8
add({'type': 'video', 'path': VID_FILHA, 'src_in': f['in'], 'dur': f['out'] - f['in'], 'fi': 0.7, 'fo': 2.6, 'name': 'filha'}, gap=1.8)
marks['filha_end'] = t
# ---------------- MÃE E FILHA + ENCERRAMENTO ----------------
marks['montage_start'] = t + 3.5
add(photo(13, 8.5), gap=3.5)
add(photo(2, 8.0), overlap=1.4)
add(photo(1, 9.0), overlap=1.4)
add(photo(7, 9.0, mode='cover'), overlap=1.4)
marks['final_start'] = t + 0.8
add({'type': 'card', 'dur': 13.0, 'fi': 2.0, 'fo': 1.6, 'blocks': [
    {'text': 'Algumas distâncias não diminuem o amor.', 'font': ITA, 'size': 62, 'lh': 1.4},
    {'text': 'Algumas histórias atravessam o tempo.', 'font': ITA, 'size': 62, 'lh': 1.4, 'gap_before': 6},
    {'text': 'E alguns legados jamais terminam.', 'font': ITA, 'size': 62, 'lh': 1.4, 'gap_before': 6}]}, gap=0.8)
add(card('Obrigada por tudo o que você é, por tudo o que faz\ne por tudo o que representa\nna vida de tantas pessoas.', 58, dur=9.5), gap=0.3)
add(card('Que a sua história continue inspirando\ntodos que têm a sorte de cruzar o seu caminho.', 64, dur=8.0), gap=0.3)
add({'type': 'card', 'dur': 11.0, 'fi': 2.2, 'fo': 3.0, 'blocks': [
    {'text': 'Com todo nosso carinho,\nadmiração e gratidão.', 'font': SER, 'size': 76, 'lh': 1.25},
    {'rule': True, 'gap': 40, 'w': 90},
    {'text': 'U M A   V I D A   Q U E   E N S I N O U ,   U M A   H I S T Ó R I A   Q U E   F I C A', 'font': SANS, 'size': 20, 'gold': True, 'lh': 1.0}]}, gap=0.4)
total = t + 2.0
marks['end'] = total

# staged lines for the first final card (each line appears in turn): implemented as 3 overlapping cards
fc = [c for c in clips if c['type'] == 'card' and c['blocks'][0]['text'].startswith('Algumas dist')][0]
i = clips.index(fc); clips.pop(i)
lines = [b['text'] for b in fc['blocks']]
st = fc['start']
for k in range(3):
    blocks = []
    for j, ln in enumerate(lines):
        blocks.append({'text': ln if j == k else ' ', 'font': ITA, 'size': 62, 'lh': 1.4, 'gap_before': 6 if j else 0})
    clips.insert(i + k, {'type': 'card', 'blocks': blocks, 'start': st + k * 2.6, 'dur': fc['dur'] - k * 2.6,
                         'fi': 2.0, 'fo': 1.6, 'dark': False})

# ---------------- background state ----------------
ds, fs, fe = marks['dark_start'], marks['filha_start'], marks['filha_end']
dark = [[0, 0], [ds - 0.5, 0], [ds + 2.5, 1], [marks['final_start'] - 1.0, 1], [marks['final_start'] + 3.5, 0], [total, 0]]
particles = [[0, 1], [marks['amigos_start'] - 1, 1], [marks['amigos_start'], 0], [marks['amigos_end'], 0],
             [marks['amigos_end'] + 1, 1], [fs - 1, 1], [fs, 0], [fe + 0.5, 0], [fe + 2, 0.8], [total, 1]]
black = [[0, 1], [1.4, 0], [total - 2.6, 0], [total, 1]]

# ---------------- music plan ----------------
ps, pe = marks['photos_start'], marks['photos_end']
intensity = [[0, 0.12], [ps, 0.32], [ps + (pe - ps) * 0.5, 0.6], [pe - 6, 0.9], [pe + 8, 0.6],
             [marks['amigos_start'], 0.35], [marks['amigos_end'], 0.35], [marks['amigos_end'] + 4, 0.7],
             [marks['m3_end'] - 3, 0.95], [ds + 1, 0.2], [fs, 0.12], [fe, 0.12], [marks['montage_start'], 0.3],
             [marks['final_start'], 0.85], [total - 14, 0.9], [total, 0.4]]
# music gain (dB) automation
as_, ae = marks['amigos_start'], marks['amigos_end']
gain = [[0, -60], [1.0, -6], [as_ - 1.5, -6], [as_ + 0.5, -24], [ae - 0.8, -24], [ae + 1.5, -6],
        [ds - 1, -5], [ds + 3, -10], [fs - 1.5, -14], [fs + 1.0, -30], [fs + 14, -38], [fs + 20, -90],
        [fe + 1.5, -90], [fe + 3.5, -24], [marks['montage_start'] + 2, -8], [marks['final_start'], -5],
        [total - 6, -6], [total - 0.2, -60], [total, -90]]

json.dump({'clips': clips, 'total': total, 'marks': marks, 'dark': dark, 'particles': particles, 'black': black,
           'intensity': intensity, 'gain': gain}, open(R + '/timeline.json', 'w'), ensure_ascii=False, indent=1)
print('total %.1f s (%d:%02d)' % (total, total // 60, total % 60))
for k, v in marks.items(): print(f'  {k:15s} {v:7.2f}')

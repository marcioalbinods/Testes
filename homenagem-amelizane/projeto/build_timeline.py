import json, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FD = R + '/fonts/'
P = R + '/photos/'
V = '/root/.claude/uploads/1e30e7c7-d34c-5121-b748-dbf080169229/'
VID_LUCI = R + '/luci_ed.mp4'  # Luci sem as frases sobre aposentadoria
VID_FILHOS = V + 'a92cd3f4-WhatsApp_Video_2026-12-10_at_22.11.33.mp4'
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
    {'text': 'O que se ensina com afeto\nnunca se esquece.', 'font': SER_SB, 'size': 104, 'lh': 1.18}]}, gap=1.2)
add(card('Algumas pessoas chegam como colegas,\nficam como amigas\ne se tornam parte da nossa história.', 60, dur=9.5), gap=0.5)
marks['photos_start'] = t
add(photo(14, 9.0), gap=0.4)
add(photo(15, 8.5), overlap=1.3)
add(photo(19, 8.5), overlap=1.3)
add(card('Entre corredores, salas e pátios,\nnasceram laços que o tempo só fez crescer.', 62, dur=6.5), gap=0.2)
add(photo(20, 8.0), gap=0.2)
add(card('E a vida também aconteceu fora da escola:\nnos passeios, nas risadas\ne nos encontros que viraram lembrança.', 60, dur=7.5), gap=0.2)
add(photo(18, 8.0), gap=0.2)
add(photo(16, 8.0), overlap=1.3)
add(photo(17, 8.0), overlap=1.3)
add(card('Cada sorriso guardado aqui\né um pedaço da história que você escreveu.', 62, dur=7.0), gap=0.2)
marks['photos_end'] = t
# ---------------- MOMENTO 2 ----------------
add(card('Há histórias que as fotografias\nnão conseguem contar sozinhas…', 64, dur=6.5), gap=0.6)
add(card('Elas precisam da voz de quem esteve ao seu lado,\ndentro e fora da sala de aula.', 60, dur=7.0), gap=0.3)
a = cfg['luci']
marks['amigos_start'] = t + 0.6
add({'type': 'video', 'path': VID_LUCI, 'src_in': a['in'], 'dur': a['out'] - a['in'], 'fi': 1.0, 'fo': 1.4, 'name': 'luci'}, gap=0.6)
marks['amigos_end'] = t
# ---------------- MOMENTO 3 ----------------
add(card('Amizades assim não se medem pelo tempo.\nSe medem pelo que fica no coração.', 64, dur=6.5), gap=0.6)
add(card('Cada lição de carinho que você compartilha\nsegue viva em quem tem a sorte\nde aprender com você.', 58, dur=9.5), gap=0.4)
add(card('Você ensina com paciência, com alegria\ne com a generosidade de quem sempre\nsoube cuidar das pessoas.', 60, dur=9.0, rule=True), gap=0.4)
marks['m3_end'] = t
# ---------------- MOMENTO 4 (surpresa) ----------------
marks['dark_start'] = t + 0.5
add(card('E quando parece\nque tudo já foi dito…', 66, dur=6.5, dark=True, fi=2.0, fo=1.8), gap=3.0)
add(card('ainda existem palavras guardadas\ncom todo o amor do mundo.', 66, dur=6.5, dark=True, fi=2.0, fo=2.0), gap=1.6)
f = cfg['filhos']
marks['filha_start'] = t + 1.8
add({'type': 'video', 'path': VID_FILHOS, 'src_in': f['in'], 'dur': f['out'] - f['in'], 'fi': 0.7, 'fo': 2.6, 'name': 'filhos'}, gap=1.8)
marks['filha_end'] = t
# ---------------- ENCERRAMENTO ----------------
marks['montage_start'] = t + 3.0
marks['final_start'] = t + 3.0
add({'type': 'card', 'dur': 13.0, 'fi': 2.0, 'fo': 1.6, 'blocks': [
    {'text': 'Há histórias que se escrevem com dedicação.', 'font': ITA, 'size': 62, 'lh': 1.4},
    {'text': 'Há caminhos que se constroem com afeto.', 'font': ITA, 'size': 62, 'lh': 1.4, 'gap_before': 6},
    {'text': 'E há pessoas que fazem toda a diferença.', 'font': ITA, 'size': 62, 'lh': 1.4, 'gap_before': 6}]}, gap=3.0)
add(card('Gratidão por cada dia de entrega, por cada gesto de cuidado\ne por tudo o que você representa\npara tantas pessoas.', 58, dur=9.5), gap=0.3)
add(card('Que a sua trajetória siga leve, alegre\ne cheia de bons encontros,\ncomo tem sido até aqui.', 62, dur=8.5), gap=0.3)
add({'type': 'card', 'dur': 11.0, 'fi': 2.2, 'fo': 3.0, 'blocks': [
    {'text': 'Com carinho, admiração\ne muito amor.', 'font': SER, 'size': 76, 'lh': 1.25},
    {'rule': True, 'gap': 40, 'w': 90},
    {'text': 'O   Q U E   S E   E N S I N A   C O M   A F E T O   N U N C A   S E   E S Q U E C E', 'font': SANS, 'size': 20, 'gold': True, 'lh': 1.0}]}, gap=0.4)
total = t + 2.0
marks['end'] = total

fc = [c for c in clips if c['type'] == 'card' and c['blocks'][0]['text'].startswith('Há histórias que se')][0]
i = clips.index(fc); clips.pop(i)
lines = [b['text'] for b in fc['blocks']]
st = fc['start']
for k in range(3):
    blocks = [{'text': ln if j == k else ' ', 'font': ITA, 'size': 62, 'lh': 1.4, 'gap_before': 6 if j else 0} for j, ln in enumerate(lines)]
    clips.insert(i + k, {'type': 'card', 'blocks': blocks, 'start': st + k * 2.6, 'dur': fc['dur'] - k * 2.6, 'fi': 2.0, 'fo': 1.6, 'dark': False})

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
        [fe + 1.5, -90], [fe + 3.2, -24], [marks['final_start'] + 2.5, -5],
        [total - 6, -6], [total - 0.2, -60], [total, -90]]

json.dump({'clips': clips, 'total': total, 'marks': marks, 'dark': dark, 'particles': particles, 'black': black,
           'intensity': intensity, 'gain': gain}, open(R + '/timeline.json', 'w'), ensure_ascii=False, indent=1)
print('total %.1f s (%d:%02d)' % (total, total // 60, total % 60))
for k, v in marks.items(): print(f'  {k:15s} {v:7.2f}')

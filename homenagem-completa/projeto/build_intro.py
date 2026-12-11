import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FD = R + '/fonts/'
V = '/root/.claude/uploads/1e30e7c7-d34c-5121-b748-dbf080169229/ae99dbd0-WhatsApp_Video_2026-12-08_at_18.35.25.mp4'
SER_SB = FD + 'cormorant-garamond-latin-600-normal.ttf'
SANS = FD + 'montserrat-latin-300-normal.ttf'
clips = [
 {'type': 'card', 'start': 0.8, 'dur': 4.7, 'fi': 1.4, 'fo': 1.0, 'dark': False, 'blocks': [
   {'text': 'A N T E S   D E   C O M E Ç A R …', 'font': SANS, 'size': 24, 'gold': True, 'lh': 1.0, 'yoff': -10},
   {'rule': True, 'gap': 30, 'w': 70},
   {'text': 'Primeiro, um recado do Thiago:', 'font': SER_SB, 'size': 96, 'lh': 1.2}]},
 {'type': 'video', 'path': V, 'name': 'thiago', 'src_in': 0.0, 'start': 5.8, 'dur': 8.9, 'fi': 0.45, 'fo': 1.3, 'vertical': True},

 {'type': 'card', 'start': 15.2, 'dur': 6.4, 'fi': 1.8, 'fo': 1.4, 'dark': False, 'blocks': [
   {'text': 'Este é um momento de celebrar\ne reconhecer duas trajetórias que inspiram.', 'font': FD + 'cormorant-garamond-latin-500-italic.ttf', 'size': 70, 'lh': 1.32}]},
 {'type': 'card', 'start': 21.9, 'dur': 7.8, 'fi': 1.8, 'fo': 1.6, 'dark': False, 'blocks': [
   {'text': 'T R A J E T Ó R I A S', 'font': SANS, 'size': 24, 'gold': True, 'lh': 1.0, 'yoff': -10},
   {'rule': True, 'gap': 30, 'w': 70},
   {'text': 'Uma homenagem a histórias inteiras\nconstruídas com dedicação, afeto e propósito,\nque marcam a vida de tantas pessoas.', 'font': FD + 'cormorant-garamond-latin-500-italic.ttf', 'size': 66, 'lh': 1.32}]},
]
total = 30.7
tl = {'clips': clips, 'total': total, 'marks': {},
      'dark': [[0, 0], [total, 0]], 'particles': [[0, 1], [5.3, 1], [5.8, 0], [14.7, 0], [15.5, 1], [total, 1]],
      'black': [[0, 1], [0.9, 0], [total - 1.0, 0], [total, 1]],
      'intensity': [[0, 0.3], [14, 0.3], [19, 0.5], [total, 0.6]],
      'gain': [[0, -60], [0.8, -8], [4.9, -8], [5.7, -90], [14.6, -90], [16.2, -7], [total - 2.5, -7], [total - 0.3, -60], [total, -90]]}
json.dump(tl, open(R + '/timeline.json', 'w'), ensure_ascii=False, indent=1)
print('intro total', total)

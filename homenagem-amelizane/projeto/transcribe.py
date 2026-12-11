import sys, json, wave, numpy as np
def load(p):
    w=wave.open(p); return np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(np.float32)/32768
from faster_whisper import WhisperModel
m = WhisperModel('Systran/faster-whisper-large-v3', device='cpu', compute_type='int8', cpu_threads=4)
for name, path in [('v1', sys.argv[1]), ('v2', sys.argv[2])]:
    segs, info = m.transcribe(load(path), language=None, beam_size=5, word_timestamps=True, vad_filter=False,
                              condition_on_previous_text=True, initial_prompt='Homenagem de aposentadoria para a professora Amelizane.')
    out = {'lang': info.language, 'prob': info.language_probability, 'segments': []}
    for s in segs:
        out['segments'].append({'start': s.start, 'end': s.end, 'text': s.text,
            'words': [[w.start, w.end, w.word, w.probability] for w in s.words]})
        print(name, f'{s.start:7.2f}-{s.end:7.2f}', s.text, flush=True)
    json.dump(out, open(f'tr_{name}.json', 'w'), ensure_ascii=False, indent=1)
    print(name, 'LANG', info.language, info.language_probability, flush=True)

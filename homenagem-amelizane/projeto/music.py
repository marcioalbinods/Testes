# Original instrumental score (piano + soft strings), synthesized from scratch.
# Being an original composition rendered here, it is free of third-party rights.
import numpy as np, sys, json
from scipy.signal import fftconvolve, butter, sosfilt

SR = 48000
BPM = 66
BEAT = 60.0 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(23)

TRANSPOSE = 2  # A major (Selene: G major)
def midi_f(m): return 440.0 * 2 ** ((m + TRANSPOSE - 69) / 12)

# ---------- piano voice ----------
def piano_note(m, vel, dur):
    f0 = midi_f(m)
    rel = 0.35
    L = int(SR * (dur + rel + 0.05))
    t = np.arange(L) / SR
    B = 0.00035
    T0 = np.interp(m, [36, 60, 84, 96], [7.0, 4.2, 2.0, 1.2])
    bright = 0.55 + 0.45 * vel
    out = np.zeros(L)
    for n in range(1, 11):
        fn = f0 * n * np.sqrt(1 + B * n * n)
        if fn > 16000: break
        amp = (1.0 / n ** 1.25) * (bright ** (n - 1))
        Tn = T0 / (1 + 0.45 * (n - 1))
        env = 0.65 * np.exp(-t / (Tn * 0.18)) + 0.35 * np.exp(-t / Tn)
        det = 1 + (rng.uniform(-1, 1) * 0.0007)
        ph = rng.uniform(0, 2 * np.pi)
        out += amp * env * (np.sin(2 * np.pi * fn * t + ph) + 0.6 * np.sin(2 * np.pi * fn * det * t + ph * 1.3))
    att = np.clip(t / 0.004, 0, 1)
    # damper release
    rs = int(SR * dur)
    relenv = np.ones(L)
    relenv[rs:] = np.exp(-(t[rs:] - dur) / (rel / 4))
    # tiny hammer thump
    thump = rng.normal(0, 1, L) * np.exp(-t / 0.006) * 0.012 * vel
    y = (out * att * relenv + thump) * (0.18 + 0.82 * vel) * 0.18
    return y

# ---------- string pad voice ----------
def string_note(m, dur, amp=1.0):
    f0 = midi_f(m)
    atk, rel = 1.6, 2.2
    L = int(SR * (dur + rel))
    t = np.arange(L) / SR
    y = np.zeros(L)
    for d in (-7, 0, 6):
        f = f0 * 2 ** (d / 1200)
        vib = 1 + 0.0025 * np.sin(2 * np.pi * (4.8 + rng.uniform(-.3, .3)) * t + rng.uniform(0, 6))
        ph = 2 * np.pi * np.cumsum(f * vib) / SR
        for n in range(1, 14):
            if f * n > 9000: break
            y += np.sin(n * ph + rng.uniform(0, 6)) / n * (0.82 ** n)
    env = np.minimum(1, t / atk) ** 2
    env *= np.where(t < dur, 1, np.exp(-(t - dur) / (rel / 3)))
    return y * env * amp * 0.035

# ---------- harmony / melody (G major, 66 bpm) ----------
# chord: (bass midi, chord tones midi list)
CH = {
    'G':   (43, [55, 59, 62, 67]),
    'D/F#':(42, [54, 57, 62, 66]),
    'Em':  (40, [52, 55, 59, 64]),
    'C':   (36, [48, 55, 60, 64]),
    'G/B': (47, [55, 59, 62, 67]),
    'Am7': (45, [55, 57, 60, 64]),
    'Dsus':(38, [50, 55, 57, 62]),
    'D':   (38, [50, 54, 57, 62]),
    'Cmaj7':(36,[48, 55, 59, 64]),
    'Bm':  (35, [47, 54, 59, 62]),
    'Em7': (40, [50, 55, 59, 62]),
}
PROG_A = ['G', 'D/F#', 'Em', 'C', 'G/B', 'C', 'Am7', 'Dsus']
PROG_B = ['Em', 'Bm', 'C', 'G/B', 'Am7', 'Em7', 'Cmaj7', 'D']
# melodies: per bar list of (beat offset, midi, beats)
MEL_A = [
    [(0, 74, 1.5), (1.5, 71, .5), (2, 74, 2)],
    [(0, 73, 1), (1, 69, 1), (2, 66, 2)],
    [(0, 67, 1.5), (1.5, 71, .5), (2, 74, 1), (3, 76, 1)],
    [(0, 76, 3), (3, 74, 1)],
    [(0, 74, 1.5), (1.5, 71, .5), (2, 67, 2)],
    [(0, 72, 1), (1, 76, 1), (2, 79, 2)],
    [(0, 76, 1.5), (1.5, 74, .5), (2, 72, 1), (3, 71, 1)],
    [(0, 69, 4)],
]
MEL_B = [
    [(0, 71, 1.5), (1.5, 74, .5), (2, 79, 2)],
    [(0, 78, 1.5), (1.5, 74, .5), (2, 71, 2)],
    [(0, 72, 1), (1, 76, 1), (2, 79, 1), (3, 81, 1)],
    [(0, 79, 3), (3, 74, 1)],
    [(0, 76, 1.5), (1.5, 72, .5), (2, 69, 2)],
    [(0, 71, 1), (1, 74, 1), (2, 79, 2)],
    [(0, 78, 1.5), (1.5, 76, .5), (2, 74, 1), (3, 71, 1)],
    [(0, 74, 2), (2, 73, 2)],
]

def build(total, intensity_pts):
    """intensity_pts: list of (t, value 0..1). Returns stereo float array."""
    ti, vi = zip(*intensity_pts)
    I = lambda t: float(np.interp(t, ti, vi))
    L = int(SR * (total + 8))
    piano = np.zeros(L); strings = np.zeros(L)
    nbars = int(np.ceil(total / BAR)) + 1
    def add(buf, y, t0):
        s = int(t0 * SR)
        if s < 0: y = y[-s:]; s = 0
        if s >= L: return
        e = min(L, s + len(y)); buf[s:e] += y[:e - s]
    for b in range(nbars):
        t_bar = b * BAR
        lvl = I(t_bar + BAR / 2)
        section = (b // 8) % 4                      # A A' B A''
        prog = PROG_B if section == 2 else PROG_A
        mel = MEL_B if section == 2 else MEL_A
        name = prog[b % 8]
        bass, tones = CH[name]
        human = lambda: rng.uniform(-0.012, 0.012)
        # bass (sustained through bar, pedal)
        add(piano, piano_note(bass, 0.35 + 0.25 * lvl, BAR * 0.98), t_bar + human())
        if lvl > 0.15:
            add(piano, piano_note(bass + 12, 0.22 + 0.2 * lvl, BAR * 0.95), t_bar + 0.01)
        # arpeggio density by intensity
        pattern = [0, 1, 2, 3, 2, 1, 3, 2] if lvl > 0.55 else ([0, 2, 3, 2] if lvl > 0.25 else [1, 3])
        step = 4.0 / len(pattern)
        for k, idx in enumerate(pattern):
            v = 0.22 + 0.25 * lvl + (0.06 if k == 0 else 0)
            add(piano, piano_note(tones[idx], v, BAR - k * step * BEAT), t_bar + k * step * BEAT + human())
        # melody (enters above low intensity)
        if lvl > 0.3:
            for (off, m, beats) in mel[b % 8]:
                v = 0.45 + 0.4 * lvl
                oct_up = 12 if (lvl > 0.8 and section == 3) else 0
                add(piano, piano_note(m + oct_up, v, beats * BEAT * 1.05), t_bar + off * BEAT + human())
        # strings pad
        if lvl > 0.4:
            a = (lvl - 0.4) / 0.6
            for m in tones[1:]:
                add(strings, string_note(m, BAR, 0.6 + 0.6 * a) * a, t_bar - 0.05)
            add(strings, string_note(bass + 12, BAR, 0.8) * a, t_bar - 0.05)
    # stereo image
    def pan(x, p):
        return np.stack([x * np.cos((p + 1) * np.pi / 4), x * np.sin((p + 1) * np.pi / 4)], 1)
    mix = pan(piano, -0.08) + pan(strings, 0.12)
    # gentle lowpass on strings already; reverb (synthetic hall IR)
    irL = int(SR * 3.2)
    tt = np.arange(irL) / SR
    ir = np.stack([rng.normal(0, 1, irL), rng.normal(0, 1, irL)], 1) * np.exp(-tt / 0.62)[:, None]
    sos = butter(2, 5200, 'low', fs=SR, output='sos')
    ir = sosfilt(sos, ir, axis=0)
    ir[: int(SR * 0.018)] = 0
    ir /= np.sqrt((ir ** 2).sum(0))
    wet = np.stack([fftconvolve(mix[:, c], ir[:, c])[:L] for c in (0, 1)], 1)
    out = mix * 0.78 + wet * 0.42
    # warm eq: high-shelf-ish rolloff
    sos2 = butter(1, 9000, 'low', fs=SR, output='sos')
    out = sosfilt(sos2, out, axis=0)
    out = out[: int(SR * total)]
    out /= np.max(np.abs(out)) + 1e-9
    return out * 0.89

if __name__ == '__main__':
    cfg = json.load(open(sys.argv[1]))
    y = build(cfg['total'], cfg['intensity'])
    import wave
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2')
    with wave.open(sys.argv[2], 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print('music', len(y) / SR, 's')

import json, sys, wave, subprocess, os
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import music
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
tl = json.load(open(R + '/timeline.json'))
total = tl['total']
def readwav(p):
    w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768
    return x.reshape(-1, w.getnchannels())
mus_path = R + '/music_full.wav'
key = json.dumps([total, tl['intensity']])
if not os.path.exists(mus_path) or open(R + '/music_key.txt').read() != key if os.path.exists(R + '/music_key.txt') else True:
    y = music.build(total, tl['intensity'])
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2')
    with wave.open(mus_path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    open(R + '/music_key.txt', 'w').write(key)
mus = readwav(mus_path)
N = int(total * SR)
mus = np.pad(mus, ((0, max(0, N - len(mus))), (0, 0)))[:N]
tt = np.arange(N) / SR
g = tl['gain']
gdb = np.interp(tt, [p[0] for p in g], [p[1] for p in g])
MUSIC_BASE = 0.5   # raw music ~ -14 LUFS -> ~ -18.5 LUFS at 0 dB automation
mix = mus * (10 ** ((gdb + MUSIC_BASE) / 20))[:, None]
for c in tl['clips']:
    if c['type'] != 'video': continue
    src = R + f"/voice_{c['name']}.wav"
    if not os.path.exists(src):
        # clean voice: highpass, gentle denoise, measured linear gain to -16 LUFS
        tmp = src + '.tmp.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', c['path'], '-ac', '2', '-ar', str(SR),
                        '-af', 'highpass=f=75,afftdn=nr=8:nf=-40,lowpass=f=14000', tmp], check=True)
        out = subprocess.run(['ffmpeg', '-v', 'info', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
        I = float(out.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
        gain = -16.0 - I
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.93:attack=3:release=60:level=false', src], check=True)
        os.remove(tmp); print(c['name'], 'loudness', I, 'gain', gain)
    v = readwav(src)
    s0 = int(c.get('src_in', 0) * SR); n = int(c['dur'] * SR)
    v = v[s0:s0 + n]
    env = np.ones(len(v)); f = int(0.04 * SR)
    env[:f] = np.linspace(0, 1, f); env[-int(0.6 * SR):] = np.linspace(1, 0, int(0.6 * SR))
    st = int(c['start'] * SR)
    mix[st:st + len(v)] += v * env[:, None]
pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2')
with wave.open(R + '/mix_raw.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', R + '/mix_raw.wav', '-af', 'alimiter=limit=0.89:level=false', R + '/mix.wav'], check=True)
print('mix ok', total)

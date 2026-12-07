"""المحامي (lawyer v1): light synthesised SFX under the untouched voice.wav -> public/lawyer/mix.wav (no music)."""
import json, os, sys
import numpy as np
from scipy.io import wavfile
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import wing2_sfx as K  # noqa: E402
SR = K.SR
ROOT = os.path.dirname(HERE)
VOICE = os.path.join(ROOT, 'public', 'lawyer', 'voice.wav')
OUT = os.path.join(ROOT, 'public', 'lawyer', 'mix.wav')
W = json.load(open(os.path.join(ROOT, 'src', 'films', 'lawyer', 'words.json'), encoding='utf-8'))
s = lambda i: W[i]['s']  # authoritative 158-word transcript indices

def buzz(d=0.9):
    t = K.t_(d); g = (np.sin(2 * np.pi * 6 * t) > 0).astype(float)
    return (np.sin(2 * np.pi * 170 * t) * 0.6 + np.sin(2 * np.pi * 340 * t) * 0.3) * g * K.env(len(t), 0.005, 0.05)

def heartbeat(n=3, gap=0.42):
    out = np.zeros(int((n * gap + 0.4) * SR))
    for k in range(n):
        for off, a in ((0, 1.0), (0.14, 0.7)):
            c = K.hit(48, 0.25) * a; i = int((k * gap + off) * SR); out[i:i + len(c)] += c[:len(out) - i]
    return out

def main():
    sr, raw = wavfile.read(VOICE)
    assert sr == SR
    voice = raw.astype(np.float32) / 32768.0
    if voice.ndim == 2: voice = voice.mean(axis=1)
    n = len(voice); fx = np.zeros(n, np.float32)
    def put(t, clip, g):
        i = int(t * SR)
        if i >= n: return
        e = min(n, i + len(clip)); fx[i:e] += (clip[:e - i] * g).astype(np.float32)
    put(0.0, buzz(0.8), 0.10)                 # phone buzzes on the table
    put(s(3), K.bell(1760, 0.6), 0.05)        # message ding
    put(s(15), K.ticks(0.8, 2), 0.08)         # wall clock at 4
    put(s(18), K.whoosh(0.5), 0.08)           # crane over the street
    put(s(24), K.riser(0.6, 400, 120), 0.06)  # blood freezes
    put(s(28) + 0.2, K.creak(0.6), 0.08)      # door
    put(s(32), K.clack(4, 0.3), 0.06)         # footsteps out
    put(s(39), K.ticks(0.7, 18), 0.08)        # clock races
    put(s(40), K.creak(0.5), 0.07)            # door back
    put(s(52) - 0.15, K.whoosh(0.4), 0.06)    # time jump
    put(s(55), K.clack(5, 0.32), 0.06)        # footsteps to the cafe
    put(s(59), heartbeat(2, 0.3), 0.12)       # heartbeat
    put(s(61), K.crowd_laugh(1.2) * 0.4, 0.04)  # cafe murmur
    put(s(66), K.rip(0.3), 0.05)              # papers
    put(s(70), K.laugh(1.0, 300, 8, 3), 0.05) # she laughs
    put(s(72), K.hit(40, 1.0), 0.07)          # world goes dark
    put(s(76), K.clack(4, 0.28), 0.06)        # trembling steps
    put(s(88), K.creak(0.4), 0.05)            # he stands
    put(s(92), K.rip(0.35), 0.06)             # folder handed over (ملف)
    put(s(101), K.thud(0.2), 0.06)            # evidence stamp
    put(s(104), K.clink(), 0.06)              # partner's money
    put(s(116), K.hit(52, 0.8), 0.06)         # stunned
    put(s(125), K.bell(1760, 0.5), 0.04)      # shows the message
    put(s(128), K.laugh(1.2, 220, 7, 5), 0.07)  # lawyer laughs
    put(s(138), K.typewriter(1.0), 0.05)      # typing the message
    put(s(142), K.crunch(0.5), 0.06)          # wreck the home
    put(s(145), K.thud(0.25), 0.06)           # hearing notice
    duck = np.ones(n, np.float32)
    for w in W: duck[int(w['s'] * SR):int(w['e'] * SR)] = 0.63
    fx *= duck
    vr = float(np.sqrt(np.mean(voice ** 2))); fr = float(np.sqrt(np.mean(fx ** 2))) + 1e-9
    if fr > vr * 0.22: fx *= vr * 0.22 / fr  # SFX RMS >= 13 dB under voice
    vp = float(np.max(np.abs(voice)))
    for _ in range(20):  # keep the voice gain untouched; shrink only the SFX until the peak < -1 dBFS
        if np.max(np.abs(voice + fx)) <= 0.891: break
        fx *= 0.8
    mix = voice + fx
    assert np.max(np.abs(mix)) <= 0.9 or vp > 0.891, 'peak'
    wavfile.write(OUT, SR, np.clip(np.stack([mix, mix], 1) * 32767, -32767, 32767).astype(np.int16))
    print(f'wrote {OUT} {n / SR:.2f}s voice_peak={vp:.3f} mix_peak={np.max(np.abs(mix)):.3f} sfx_vs_voice_rms_db={20*np.log10((np.sqrt(np.mean(fx**2))+1e-9)/vr):.1f}')

if __name__ == '__main__':
    main()

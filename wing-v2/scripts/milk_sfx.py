"""ليه اللبن في آخر المحل (milk v1): light synthesised SFX under the untouched voice.wav -> public/milk/mix.wav (no music)."""
import json, os, sys
import numpy as np
from scipy.io import wavfile
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import wing2_sfx as K  # noqa: E402
SR = K.SR
ROOT = os.path.dirname(HERE)
VOICE = os.path.join(ROOT, 'public', 'milk', 'voice.wav')
OUT = os.path.join(ROOT, 'public', 'milk', 'mix.wav')
W = json.load(open(os.path.join(ROOT, 'src', 'films', 'milk', 'words.json'), encoding='utf-8'))
s = lambda i: W[i]['s']

def main():
    sr, raw = wavfile.read(VOICE)
    voice = raw.astype(np.float32) / 32768.0
    if voice.ndim == 2: voice = voice.mean(axis=1)
    if sr != SR:
        import scipy.signal as ss
        voice = ss.resample_poly(voice, SR, sr).astype(np.float32)
    n = len(voice); fx = np.zeros(n, np.float32)
    def put(t, clip, g):
        i = int(t * SR)
        if i >= n: return
        e = min(n, i + len(clip)); fx[i:e] += (clip[:e - i] * g).astype(np.float32)
    put(0.05, K.bell(1320, 0.8), 0.05)        # shop door chime
    put(s(13), K.whoosh(0.5), 0.06)           # push down the aisle to the far milk
    put(s(18), K.clack(4, 0.3), 0.05)         # footsteps
    put(s(22), K.rip(0.3), 0.06)              # grabs chips bag
    put(s(27), K.thud(0.2), 0.06)             # grabs biscuit box
    put(s(35), K.pop(), 0.07)                 # the "5" badge
    put(s(40), K.riser(0.5, 300, 900), 0.05)  # "why?"
    put(s(59), K.engine(1.6), 0.06)           # truck at the dock
    put(s(65), K.bell(1760, 0.4), 0.04)       # "that's true" ding
    put(s(66), K.hit(50, 0.7), 0.06)          # "but" half the story
    put(s(76), K.clack(4, 0.3), 0.05)         # walking further
    put(s(79), K.clink(), 0.06)               # buying more (till)
    put(s(92), K.pop(700, 250), 0.05)         # corner 1
    put(s(95), K.pop(800, 280), 0.05)         # corner 2
    put(s(99), K.pop(900, 310), 0.05)         # corner 3
    put(s(116), K.whoosh(0.6), 0.06)          # top-down path reveal
    put(s(128), K.hit(60, 0.6), 0.05)         # look at your hands
    mix = voice + fx
    peak = np.max(np.abs(mix))
    if peak > 0.98: mix = mix * (0.98 / peak)
    # keep the voice level untouched unless clipping would occur
    wavfile.write(OUT, sr if sr == SR else SR, (mix * 32767).astype(np.int16))
    print('wrote', OUT, len(mix) / SR, 's, sfx peak', float(np.max(np.abs(fx))))

if __name__ == '__main__':
    main()

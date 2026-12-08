"""مفيش ولا نقطة صفرا على شاشتك (yellow v1): light synthesised SFX under the untouched voice.wav -> public/yellow/mix.wav (no music).
Pattern copied from scripts/milk_sfx.py. Cues sit on word indices of src/films/yellow/words.json; every SFX is >= 12 dB under the voice."""
import json, os, sys
import numpy as np
from scipy.io import wavfile
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
# wing2_sfx.py (the shared synth kit) still reads src/films/wing2/words.json at import, which main 6a2d9ad removed.
# Load its synths without that line, film-locally, so the shared file stays untouched.
import types  # noqa: E402
K = types.ModuleType('wing2_sfx_kit'); K.__file__ = os.path.join(HERE, 'wing2_sfx.py')
_src = open(K.__file__, encoding='utf-8').read().replace(
    "WORDS = json.load(open(os.path.join(ROOT, 'src', 'films', 'wing2', 'words.json')))", "WORDS = [{'w': '', 's': 0.0, 'e': 0.1}] * 400")
exec(compile(_src, K.__file__, 'exec'), K.__dict__)
SR = K.SR
ROOT = os.path.dirname(HERE)
VOICE = os.path.join(ROOT, 'public', 'yellow', 'voice.wav')
OUT = os.path.join(ROOT, 'public', 'yellow', 'mix.wav')
W = json.load(open(os.path.join(ROOT, 'src', 'films', 'yellow', 'words.json'), encoding='utf-8'))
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
    put(0.0, K.whoosh(0.5), 0.04)               # hook push-in
    put(s(8), K.riser(0.4, 300, 900), 0.04)     # "قرّب" lens comes up
    put(s(14) - 0.35, K.whoosh(0.6), 0.06)      # fly into the lens
    put(s(17), K.pop(900, 300), 0.04)           # red dots
    put(s(18), K.pop(1000, 340), 0.04)          # green dots
    put(s(19) - 0.3, K.whoosh(0.5), 0.05)       # fly back out
    put(s(21), K.boing(0.4), 0.04)              # "?" pops
    put(s(37), K.sizzle(0.6), 0.03)             # paint pours
    put(s(40), K.trombone(0.8), 0.04)           # brown...
    put(s(57) + 0.6, K.whoosh(0.6), 0.06)       # into the pupil
    put(s(65), K.pop(700, 260), 0.05)           # red sensor on
    put(s(66), K.pop(820, 300), 0.05)           # green sensor on
    put(s(67), K.pop(940, 340), 0.05)           # blue sensor on
    put(s(70), K.hit(55, 0.6), 0.05)            # no yellow sensor
    put(s(77) + 0.4, K.whoosh(0.6), 0.05)       # fly into the bananas
    put(s(81), K.riser(0.6, 250, 800), 0.04)    # the light travels
    put(s(85), K.bell(1320, 0.7), 0.04)         # both sensors fire
    put(s(91), K.bell(1760, 0.6), 0.04)         # brain: yellow!
    put(s(99), K.clack(1), 0.05)                # red lamp switch
    put(s(102), K.clack(1), 0.05)               # green lamp switch
    put(s(103) + 0.6, K.whoosh(0.5), 0.05)      # fly into the light
    put(s(111), K.bell(1760, 0.5), 0.035)       # brain convinced
    put(s(116) + 0.4, K.whoosh(0.5), 0.05)      # into the blue lamp
    put(s(118), K.clack(1), 0.05)               # blue lamp switch
    put(s(122), K.ticks(0.6), 0.04)             # 16,000,000 counter
    put(s(132), K.riser(0.4, 400, 1200), 0.04)  # white
    put(s(133) - 0.3, K.whoosh(0.5), 0.05)      # end montage fly
    put(s(138) - 0.25, K.whoosh(0.4), 0.05)
    put(s(147), K.pop(600, 900), 0.035)         # the held callback
    mix = voice + fx
    peak = np.max(np.abs(mix))
    if peak > 0.98: mix = mix * (0.98 / peak)
    wavfile.write(OUT, SR, (mix * 32767).astype(np.int16))
    rms = lambda x: float(np.sqrt(np.mean(x ** 2)) + 1e-9)
    print('wrote', OUT, round(len(mix) / SR, 3), 's; sfx peak', round(float(np.max(np.abs(fx))), 3),
          '; voice/sfx RMS gap', round(20 * np.log10(rms(voice) / rms(fx)), 1), 'dB')

if __name__ == '__main__':
    main()

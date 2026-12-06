#!/usr/bin/env python3
"""Voice amplitude track for lip flap (Bible §24): one value 0..1 per video frame.
   python scripts/amp.py public/<slug>/voice.wav src/films/<slug>/amp.json [--fps 30]
Reads a PCM WAV (mono or stereo, 16/24/32-bit) with the standard library only, computes the RMS of each frame's
window, gates the room noise, normalises to the 97th percentile and smooths a touch. The film imports amp.json and
hands it to Stage.voice(); a bean whose shot sets talk > 0 then flaps its mouth to the real voice."""
import json, struct, sys, wave, math

def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    fps = 30
    if '--fps' in sys.argv:
        fps = int(sys.argv[sys.argv.index('--fps') + 1])
    src, out = a[0], a[1]
    w = wave.open(src, 'rb')
    ch, sw, sr, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
    raw = w.readframes(n)
    w.close()
    if sw == 2:
        vals = struct.unpack('<%dh' % (len(raw) // 2), raw); scale = 32768.0
    elif sw == 4:
        vals = struct.unpack('<%di' % (len(raw) // 4), raw); scale = 2147483648.0
    elif sw == 3:
        vals = [int.from_bytes(raw[i:i + 3], 'little', signed=True) for i in range(0, len(raw), 3)]; scale = 8388608.0
    else:
        raise SystemExit('unsupported sample width %d' % sw)
    mono = [sum(vals[i:i + ch]) / (ch * scale) for i in range(0, len(vals), ch)]
    hop = sr / fps
    frames = int(math.ceil(len(mono) / hop))
    rms = []
    for f in range(frames):
        s0 = int(f * hop); s1 = min(len(mono), int((f + 1) * hop))
        seg = mono[s0:s1] or [0.0]
        rms.append(math.sqrt(sum(x * x for x in seg) / len(seg)))
    srt = sorted(rms)
    floor = srt[int(len(srt) * 0.2)] * 1.5
    peak = max(srt[int(len(srt) * 0.97)], 1e-6)
    amp = [max(0.0, min(1.0, (r - floor) / max(peak - floor, 1e-6))) for r in rms]
    sm = [amp[i] if i == 0 else 0.6 * amp[i] + 0.4 * amp[i - 1] for i in range(len(amp))]
    json.dump([round(v, 3) for v in sm], open(out, 'w'), separators=(',', ':'))
    print('amp: %d frames @ %d fps -> %s' % (len(sm), fps, out))

if __name__ == '__main__':
    main()

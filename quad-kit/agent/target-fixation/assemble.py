"""Target Fixation — assembly (project pattern): concat the slice segments,
voice to -14 LUFS (content untouched), Arabic captions as ASS burned with the
Cairo Black font (1-2 words per event, ~70% from the top, never a box).

    python3 assemble.py SEGDIR OUTDIR [--font-dir DIR]
    SEGDIR: seg_s*.mp4 slice segments (frame order = slice order)
    OUTDIR: target_fixation.mp4 + captions.ass + report.json
"""
import glob, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SEG = sys.argv[1]; OUT = sys.argv[2]
FONTDIR = sys.argv[sys.argv.index("--font-dir") + 1] if "--font-dir" in sys.argv else \
    os.path.join(HERE, "..", "..", "stories", "yellow", "fonts")
os.makedirs(OUT, exist_ok=True)


def sh(cmd):
    print("+", cmd[:150])
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stdout[-800:]); print(r.stderr[-800:]); raise SystemExit("FAILED: " + cmd[:80])
    return r


# ---------------------------------------------------------------- concat
segs = sorted(glob.glob(os.path.join(SEG, "seg_*.mp4")))
assert segs, "no segments in " + SEG
lst = os.path.join(OUT, "concat.txt")
open(lst, "w").write("".join("file '%s'\n" % os.path.abspath(s) for s in segs))
NOCAP = os.path.join(OUT, "nocap.mp4")
sh("ffmpeg -v error -y -f concat -safe 0 -i %s -c copy %s" % (lst, NOCAP))

# ---------------------------------------------------------------- voice -14 LUFS
VN = os.path.join(OUT, "voice_norm.wav")
sh("ffmpeg -v error -y -i %s -af loudnorm=I=-14:TP=-1.0:LRA=11 -ar 48000 %s"
   % (os.path.join(HERE, "audio", "voice.wav"), VN))

# ---------------------------------------------------------------- captions (ASS)
words = json.load(open(os.path.join(HERE, "words.json"), encoding="utf8"))
ev = []
i = 0
while i < len(words):
    pair = words[i:i + 2]
    s, e = pair[0]["s"], pair[-1]["e"]
    ev.append((s, max(e, s + 0.24), " ".join(w["w"] for w in pair)))
    i += 2


def ts(t):
    h = int(t // 3600); m = int((t % 3600) // 60); s = t % 60
    return "%d:%02d:%05.2f" % (h, m, s)


ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1080", "PlayResY: 1920", "",
       "[V4+ Styles]",
       "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
       "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
       "Alignment, MarginL, MarginR, MarginV, Encoding",
       "Style: Cap,CairoCapBlack,92,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,6,0,2,40,40,500,1",
       "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
for s, e, t in ev:
    ass.append("Dialogue: 0,%s,%s,Cap,,0,0,0,,%s" % (ts(s), ts(e), t))
ASSPATH = os.path.join(OUT, "captions.ass")
open(ASSPATH, "w", encoding="utf8").write("\n".join(ass))
print("captions", len(ev))

FINAL = os.path.join(OUT, "target_fixation.mp4")
sh("ffmpeg -v error -y -i %s -i %s -vf \"ass=%s:fontsdir=%s\" -map 0:v -map 1:a "
   "-c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k "
   "-movflags +faststart %s" % (NOCAP, VN, ASSPATH, os.path.abspath(FONTDIR), FINAL))

r = sh("ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_type,width,height "
       "-of json %s" % FINAL)
rep = {"final": FINAL, "probe": json.loads(r.stdout), "segments": len(segs), "captions": len(ev)}
json.dump(rep, open(os.path.join(OUT, "report.json"), "w"), indent=1)
print(json.dumps(rep, indent=1)[:400])

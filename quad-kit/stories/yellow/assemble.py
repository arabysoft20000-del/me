"""Assemble + gate the Yellow quad-kit render (runs locally or in CI; needs ffmpeg with libass, numpy, opencv).

python3 assemble.py SEGDIR OUTDIR [--font-dir DIR]
  SEGDIR: seg_sNN.mp4 slices (+ faces_*.json) from the render workflow
  OUTDIR: yellow_quad_nocap.mp4, yellow_quad.mp4 (voice -14 LUFS + captions), captions.ass, gates/*.txt, report.json
Captions: Cairo Black, white, thin black outline, no box, centred at 70% of the height, 1-2 words (max 3) timed to
words.json; a caption whose span has an eye of an on-screen character near the caption band moves down to 80%.
"""
import os, sys, json, glob, subprocess, re, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import plan as P
TOOLS = os.path.abspath(os.path.join(HERE, "..", "..", "tools"))

SEG, OUT = sys.argv[1], sys.argv[2]
FONTDIR = sys.argv[sys.argv.index("--font-dir") + 1] if "--font-dir" in sys.argv else os.path.join(HERE, "fonts")
os.makedirs(os.path.join(OUT, "gates"), exist_ok=True)
def sh(c, **kw): print("+", c[:200], flush=True); return subprocess.run(c, shell=True, capture_output=True, text=True, **kw)

# ---------------------------------------------------------------- picture: concat slices
segs = sorted(glob.glob(os.path.join(SEG, "**", "seg_s*.mp4"), recursive=True), key=lambda p: int(re.findall(r"seg_s(\d+)", p)[0]))
open(os.path.join(OUT, "concat.txt"), "w").write("".join("file '%s'\n" % os.path.abspath(s) for s in segs))
NOCAP = os.path.join(OUT, "yellow_quad_nocap.mp4")
r = sh("ffmpeg -v error -y -f concat -safe 0 -i %s/concat.txt -c copy %s" % (OUT, NOCAP))
nf = int(sh("ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 %s" % NOCAP).stdout.strip() or 0)
print("segments", len(segs), "frames", nf, "expected", P.NFRAMES)

# ---------------------------------------------------------------- faces (for caption placement + framing gate)
FACES = {}
for fj in glob.glob(os.path.join(SEG, "**", "faces_*.json"), recursive=True):
    FACES.update({int(k): v for k, v in json.load(open(fj)).items()})

# ---------------------------------------------------------------- captions
W = P.WORDS
groups = []; cur = []
for i, w in enumerate(W):
    if cur:
        prev = cur[-1]; joined = sum(len(x["w"]) for x in cur) + len(w["w"])
        if prev["p"] or len(cur) >= 2 or w["s"] - prev["e"] > 0.12 or joined > 13 or (w["e"] - cur[0]["s"]) > 1.1:
            groups.append(cur); cur = []
    cur.append(w)
groups.append(cur)


def ts(t):
    t = max(0.0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return "%d:%02d:%05.2f" % (h, m, s)


def eye_conflict(a, b, y0=0.62, y1=0.79):
    for f in range(int(a * 30), int(b * 30) + 1):
        for (nm, x, y, z) in FACES.get(f, []):
            if z > 0 and 0.0 <= x <= 1.0 and y0 <= y <= y1: return True
    return False


ev = []
for gi, g in enumerate(groups):
    a = g[0]["s"]; b = g[-1]["e"]
    if gi + 1 < len(groups) and groups[gi + 1][0]["s"] - b < 0.25: b = groups[gi + 1][0]["s"]
    txt = " ".join(x["w"] for x in g)
    y = 0.70 if not eye_conflict(a, b) else 0.80
    ev.append("Dialogue: 0,%s,%s,Cap,,0,0,0,,{\\an5\\pos(540,%d)}%s" % (ts(a), ts(b), int(1920 * y), txt))
ass = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,CairoCapBlack,104,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,4,0,5,40,40,0,178

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n"
open(os.path.join(OUT, "captions.ass"), "w", encoding="utf8").write(ass)
moved = sum(1 for e in ev if "pos(540,1536)" in e)
print("captions", len(ev), "moved down for faces", moved)

# ---------------------------------------------------------------- voice: untouched apart from loudness (-14 LUFS), no music
VO = os.path.join(HERE, "audio", "voice.wav"); VN = os.path.join(OUT, "voice_m14.wav")
m = sh("ffmpeg -hide_banner -i %s -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null -" % VO).stderr
j = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
sh("ffmpeg -v error -y -i %s -af loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s:linear=true,aresample=48000,apad -t %.3f %s"
   % (VO, j["input_i"], j["input_tp"], j["input_lra"], j["input_thresh"], j["target_offset"], P.NFRAMES / 30.0, VN))

FINAL = os.path.join(OUT, "yellow_quad.mp4")
r = sh("ffmpeg -v error -y -i %s -i %s -vf \"ass=%s:fontsdir=%s\" -map 0:v -map 1:a -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -r 30 "
       "-c:a aac -b:a 192k -movflags +faststart %s" % (NOCAP, VN, os.path.join(OUT, "captions.ass"), FONTDIR, FINAL))
print(r.stderr[-800:])

# ---------------------------------------------------------------- gates
rep = {"segments": len(segs), "frames": nf, "expected_frames": P.NFRAMES}
pr = sh("ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames -of json %s" % FINAL).stdout
rep["probe"] = json.loads(pr)["streams"]
lu = sh("ffmpeg -hide_banner -i %s -af ebur128=peak=true -f null -" % FINAL).stderr
mI = re.findall(r"I:\s+(-?[\d.]+) LUFS", lu); mT = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", lu)
rep["lufs_I"] = float(mI[-1]) if mI else None; rep["true_peak"] = float(mT[-1]) if mT else None
fz = sh("ffmpeg -hide_banner -i %s -vf freezedetect=n=0.001:d=0.2 -map 0:v -f null -" % NOCAP).stderr
rep["freezes"] = re.findall(r"freeze_start: ([\d.]+)", fz)
open(os.path.join(OUT, "gates", "freezedetect.txt"), "w").write(fz[-3000:])
# camera gate on the clean picture and on the captioned final
for tag, src in (("nocap", NOCAP), ("final", FINAL)):
    js = os.path.join(OUT, "gates", "cam_%s.json" % tag)
    sh("python3 %s/camera_measure.py %s %s" % (TOOLS, src, js))
    g = sh("python3 %s/camera_gate.py %s" % (TOOLS, js)).stdout
    open(os.path.join(OUT, "gates", "camera_gate_%s.txt" % tag), "w").write(g); rep["camera_gate_" + tag] = g
# motion_check per section (each shot cut out of the clean picture)
mc = {}
os.makedirs(os.path.join(OUT, "gates", "shots"), exist_ok=True)
for s in P.S:
    clip = os.path.join(OUT, "gates", "shots", s["id"] + ".mp4")
    sh("ffmpeg -v error -y -i %s -vf \"select='between(n\\,%d\\,%d)',setpts=N/30/TB\" -an -c:v libx264 -crf 12 -r 30 %s" % (NOCAP, s["fa"], s["fb"] - 1, clip))
    o = sh("python3 %s/motion_check.py %s --fps 30" % (TOOLS, clip)).stdout
    v = re.findall(r"VERDICT: (\w+)\s*(\([^)]*\))?", o)
    mc[s["id"]] = (v[-1][0] + " " + v[-1][1]) if v else "?"
    open(os.path.join(OUT, "gates", "shots", s["id"] + "_motion.txt"), "w").write(o[-6000:])
rep["motion_check"] = mc
# framing: every on-screen eye with >= 5% margin, landed frames (after each shot's last key) and all frames
bad_all = []; bad_landed = []
for s in P.S:
    land = int(round(s["keys"][-1][0] * 30))
    for f in range(s["fa"], s["fb"]):
        for (nm, x, y, z) in FACES.get(f, []):
            if z <= 0: continue
            inside = -0.05 < x < 1.05 and -0.05 < y < 1.05
            if inside and not (0.05 <= x <= 0.95 and 0.05 <= y <= 0.95):
                bad_all.append((f, s["id"], nm, x, y))
                if f >= land: bad_landed.append((f, s["id"], nm, x, y))
rep["framing_eye_margin_violations_all_frames"] = len(bad_all)
rep["framing_eye_margin_violations_landed"] = len(bad_landed)
rep["framing_examples"] = bad_landed[:12] or bad_all[:12]
rep["captions"] = len(ev); rep["captions_moved_for_faces"] = moved
json.dump(rep, open(os.path.join(OUT, "report.json"), "w"), indent=1, ensure_ascii=False)
print(json.dumps({k: v for k, v in rep.items() if k not in ("probe",)}, indent=1, ensure_ascii=False))

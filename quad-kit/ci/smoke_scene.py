"""quad-kit CI smoke test (Redrawn, 2026-12-09). NOT channel content: a neutral test set only.

Builds one tiny scene with the kit's own set + light rig (sets.py: render_settings, HDRI sky, one key sun + bounce fill,
blended Poly Haven ground) and ONE flat 2D card (a plain wooden sign, painted here in code) that stays exactly parallel to
the camera and casts a real shadow. Camera: the kit's camlib.EaseTurn (move-land-hold smootherstep), a slow push-in.
Renders 30 fps, 1080x1920 x pct, CPU Cycles, and writes per-frame timings.

blender -b -y --factory-startup -P smoke_scene.py -- --out DIR [--pct 25] [--samples 16] [--frames 30] [--still N] [--lock]
"""
import bpy, sys, os, math, time, json, glob
import numpy as np
from mathutils import Vector, Euler

KIT = os.environ.get("KIT_ROOT", "/opt/cartoon-kit")
ST = os.path.join(KIT, "rick-match", "stories", "01-salted-cows")
for p in (KIT, os.path.join(KIT, "rick-match"), ST, os.path.join(ST, "cow3d")):
    if p not in sys.path: sys.path.insert(0, p)
import kit_config as KC
import sets as S          # the kit's set/light library (generic functions only; no Salted Cows characters or story)
import camlib

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(k, d): return argv[argv.index(k) + 1] if k in argv else d
OUT = os.path.abspath(arg("--out", "out")); PCT = int(arg("--pct", "25")); SPP = int(arg("--samples", "16"))
NF = int(arg("--frames", "30")); STILL = arg("--still", None)
LOCK = "--lock" in argv          # locked camera: any change in a flat area is renderer boil (the true flicker test)
os.makedirs(OUT, exist_ok=True)
T_START = time.time()

# ---------------------------------------------------------------- clean scene + render settings (kit, adapted)
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene
S.render_settings(samples=SPP, w=KC.RES[0], h=KC.RES[1])        # kit settings: seed 0, no adaptive, OIDN, bounces, ACES
view = KC.apply_view(sc)                                          # belt and braces: never AgX
device = KC.apply_device(sc)
sc.render.resolution_percentage = PCT; sc.render.fps = KC.FPS; sc.render.use_persistent_data = True
sc.frame_start, sc.frame_end = 1, NF
print("SMOKE view=%s device=%s res=%dx%d@%d%% spp=%d fps=%d" % (view, device, KC.RES[0], KC.RES[1], PCT, SPP, KC.FPS), flush=True)

# ---------------------------------------------------------------- sky + one key light (kit light rule)
hdr = sorted(glob.glob(os.path.join(KC.ASSETS, "dl_hdri", "kloofendal_48d_partly_cloudy_puresky_*.hdr")))
assert hdr, "HDRI missing: run scripts/polyhaven.py get hdri:kloofendal_48d_partly_cloudy_puresky"
S.sky(os.path.basename(hdr[0]), strength=1.0, sun_az=210.0)
key = S.sun(S.sky_sun_az(210.0), 32.0, 4.5, "#fff0d8", angle=S.KEY_ANGLE, name="key_sun")
S.bounce_fill(key, 0.4)
S.one_shadow_check()

# ---------------------------------------------------------------- ground: two Poly Haven layers blended (kit ground_mat)
gm = S.ground_mat("smoke_ground", [("sparse_grass", "#6f7a45", 1.6, 0.35), ("park_dirt", "#8a7456", 1.3, 0.35)])
def hf(x, y): return 0.25 * S.fbm(x, y, s=0.06, oct=3) * min(1.0, (abs(x) + abs(y)) / 6.0)
def g1(x, y): return 0.5 + 0.5 * math.sin(x * 0.21 + 0.6) * math.cos(y * 0.17)
S.ground("smoke_ground", (70.0, 70.0), (90, 90), hf, gm, attrs={"g1": g1}, center=(0.0, 12.0))

# ---------------------------------------------------------------- the flat card: a plain wooden sign painted in numpy
CW, CH = 1.1, 1.75                    # metres
PW, PH = 352, 560                     # pixels
yy, xx = np.mgrid[0:PH, 0:PW].astype(np.float32)
img = np.zeros((PH, PW, 4), np.float32)
def fill(mask, rgb):
    img[mask, :3] = [((c / 255.0) ** 2.2) for c in rgb]; img[mask, 3] = 1.0
wob = 3.0 * np.sin(yy / 23.0) + 2.0 * np.sin(xx / 17.0)          # hand-drawn wobble on the outline
post = (np.abs(xx - PW / 2 + wob * 0.3) < 22) & (yy > PH * 0.40)
board = (np.abs(xx - PW / 2) < PW * 0.46 + wob) & (np.abs(yy - PH * 0.27) < PH * 0.20 + wob * 0.6)
ink_post = (np.abs(xx - PW / 2 + wob * 0.3) < 30) & (yy > PH * 0.40 - 8)
ink_board = (np.abs(xx - PW / 2) < PW * 0.46 + wob + 8) & (np.abs(yy - PH * 0.27) < PH * 0.20 + wob * 0.6 + 8)
fill(ink_post | ink_board, (28, 22, 30))
fill(post, (122, 86, 54))
fill(board, (226, 178, 72))
for k in range(3):                                               # plank lines
    fill(board & (np.abs(yy - (PH * 0.14 + k * PH * 0.09)) < 2.5), (150, 108, 52))
img = img[::-1].copy()                                           # Blender images start bottom-left
bim = bpy.data.images.new("smoke_card", PW, PH, alpha=True)
bim.pixels.foreach_set(img.ravel())
card_png = os.path.join(OUT, "smoke_card.png"); bim.filepath_raw = card_png; bim.file_format = "PNG"; bim.save()
mat = S.image_mat("smoke_card_mat", card_png, rough=0.7, alpha=True)

me = bpy.data.meshes.new("card")                                 # origin at the feet; front faces -Y
me.from_pydata([(-CW / 2, 0, 0), (CW / 2, 0, 0), (CW / 2, 0, CH), (-CW / 2, 0, CH)], [], [(0, 1, 2, 3)])
uv = me.uv_layers.new()
for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = c
me.materials.append(mat)
card = S.link(bpy.data.objects.new("card", me)); card.location = (0.0, 0.0, hf(0.0, 0.0) - 0.02)
card.rotation_mode = "QUATERNION"

# ---------------------------------------------------------------- camera: kit EaseTurn, keys outside 1..NF so every frame moves
cd = bpy.data.cameras.new("cam"); cam = S.link(bpy.data.objects.new("cam", cd)); sc.camera = cam
cd.sensor_fit = "AUTO"; cd.sensor_width = 36.0; cd.clip_start = 0.05; cd.clip_end = 3000
cd.dof.use_dof = True; cd.dof.aperture_fstop = 4.0; cd.dof.aperture_blades = 7
path = camlib.EaseTurn([(-8, (0.55, -7.4, 1.75), (0.05, 0.0, 1.05), 30.0),
                        (NF + 10, (0.25, -4.9, 1.62), (0.0, 0.0, 1.0), 33.0)])
R0 = Euler((math.radians(-90.0), 0.0, 0.0)).to_quaternion()      # card plane (XZ, normal -Y) -> camera image plane
cam.rotation_mode = "QUATERNION"
for f in range(1, NF + 1):
    loc, aim, lens = path.at((NF + 1) / 2 if LOCK else f)
    cam.location = loc; cam.rotation_quaternion = (aim - loc).to_track_quat("-Z", "Y"); cd.lens = lens
    cd.dof.focus_distance = (Vector(card.location) + Vector((0, 0, 1.0)) - loc).length
    card.rotation_quaternion = cam.rotation_quaternion @ R0      # kit rule 9: card exactly parallel to the camera
    for o, p in ((cam, "location"), (cam, "rotation_quaternion"), (card, "rotation_quaternion")): o.keyframe_insert(p, frame=f)
    cd.keyframe_insert("lens", frame=f); cd.dof.keyframe_insert("focus_distance", frame=f)
for o in (cam, card, cd):
    ad = o.animation_data
    if ad and ad.action:
        for fc in getattr(ad.action, "fcurves", []):
            for kp in fc.keyframe_points: kp.interpolation = "LINEAR"

# ---------------------------------------------------------------- render with timings
TIM = {"setup_s": None, "frames": []}
_t = {}
def pre(scene, *a): _t["t"] = time.time()
def post(scene, *a): TIM["frames"].append(round(time.time() - _t["t"], 3)); print("frame %d %.2fs" % (scene.frame_current, TIM["frames"][-1]), flush=True)
bpy.app.handlers.render_pre.append(pre); bpy.app.handlers.render_post.append(post)
TIM["setup_s"] = round(time.time() - T_START, 2)
TIM.update(view=view, device=device, pct=PCT, spp=SPP, fps=KC.FPS, res=[KC.RES[0] * PCT // 100, KC.RES[1] * PCT // 100],
           threads=sc.render.threads, blender=bpy.app.version_string, lock=LOCK)
t0 = time.time()
if STILL:
    sc.frame_set(int(STILL)); sc.render.filepath = os.path.join(OUT, "still_f%04d.png" % int(STILL))
    bpy.ops.render.render(write_still=True)
else:
    os.makedirs(os.path.join(OUT, "frames"), exist_ok=True)
    sc.render.filepath = os.path.join(OUT, "frames", "f_")
    bpy.ops.render.render(animation=True)
TIM["render_total_s"] = round(time.time() - t0, 2)
fr = TIM["frames"] or [TIM["render_total_s"]]
TIM["s_per_frame_mean"] = round(sum(fr) / len(fr), 3)
TIM["s_per_frame_median"] = round(sorted(fr)[len(fr) // 2], 3)
json.dump(TIM, open(os.path.join(OUT, "timing_still.json" if STILL else "timing.json"), "w"), indent=1)
print("SMOKE DONE", json.dumps(TIM), flush=True)

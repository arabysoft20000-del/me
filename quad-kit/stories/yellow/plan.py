"""Yellow (اللون الأصفر) on the quad kit - the plan, in plain Python (no bpy), shared by the Blender render and the local
camera/framing predictor.

Units: metres, Blender axes (z up). Every set is built round its own origin SETS[name]; characters face -Y (the camera side).
Time: seconds of the voice (words.json). Frame f (0-based) shows time f / FPS. Cuts land on word starts (round(t * 30)).
Camera: kit EaseCam semantics (smootherstep between keys, zero speed at each key = move, land, hold) PLUS one constant
lateral drift per shot, so a landed hold never freezes and the velocity is continuous across the landing.
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30
WORDS = json.load(open(os.path.join(HERE, "words.json"), encoding="utf8"))
DURATION = WORDS[-1]["e"] + 0.45
NFRAMES = int(round(DURATION * FPS))          # 1868


def at(w, n=0):
    hits = [x for x in WORDS if x["w"] == w]
    return hits[n]["s"]


def fr(t): return int(round(t * FPS))


SETS = {"room": (0.0, 0.0), "shop": (60.0, 0.0), "eye": (120.0, 0.0), "lab": (180.0, 0.0), "out": (240.0, 0.0)}

# ---------------------------------------------------------------- set geometry (local) used by builder AND predictor
ROOM = dict(x0=-4.2, x1=4.2, y0=-7.0, y1=3.0, h=3.4)
PHONE = dict(x=0.45, y=1.25, w=1.0, h=1.9, d=0.09, z0=0.42)     # giant phone on a low stand; screen faces -Y
PHONE["zc"] = PHONE["z0"] + PHONE["h"] / 2
SCREEN_Y = PHONE["y"] - PHONE["d"] / 2 - 0.004
HOST_ROOM = (-0.62, 0.55, -22.0)                                  # x, y, yaw (deg, + turns toward +x/phone)
SHOP = dict(x0=-4.0, x1=4.0, y0=-7.0, y1=3.0, h=3.2)
BENCH = dict(x=0.0, y=0.95, w=2.2, d=0.62, h=0.86)
CANS = {"red": (-0.42, 0.86), "green": (0.42, 0.86)}             # x, y on the bench (bottom at bench top)
BUCKET = (0.0, 0.78)
PAINTER = (0.05, 1.62, 0.0)
EASEL = (-1.75, 1.35)
EYE = dict(x0=-4.6, x1=4.6, y0=-7.0, y1=4.8, h=5.4)
PED = {"red": (-1.25, 1.0), "green": (0.0, 1.0), "blue": (1.25, 1.0), "yellow": (2.6, 1.15)}
PED_H, CONE_H = 0.9, 0.62
WINDOW = (0.0, 4.6, 2.7, 0.95)                                    # x, y, z, radius (the pupil, light comes in here)
BRAIN = (-0.2, 3.2, 3.55, 0.75)                                   # x, y, z, radius
BEAM_HIT = (-0.62, 1.0)                                           # between red and green
HOST_EYE = (3.25, 0.75, -25.0)
LAB = dict(x0=-4.2, x1=4.2, y0=-7.0, y1=2.0, h=3.3)
LBENCH = dict(x=0.0, y=1.05, w=2.6, d=0.7, h=0.9)
BULBS = {"red": -0.52, "green": 0.0, "blue": 0.52}               # x on the lab bench, bulb radius 0.16
LAB_WALL_Y = 1.62
MECH = (-0.92, 0.32, 16.0)
BOSS = (0.92, 0.32, -16.0)
OUT_TABLE = (0.35, 1.05)
HOST_OUT = (-0.55, 0.7, -15.0)

BEAN_H = 1.5   # crown height at scale 1
CAST = {   # Bean Cast specs (wing-v2 beanCast.ts BEAN_SPECS): one saturated colour + one accessory each
    "host": dict(spec="girl", body="#e0338f", shoes="oxfords", shoe="#c81e2a", outfit="bow", accent="#ffd23a", mouth="smile", scale=0.95, seed=24),
    "painter": dict(spec="grocer", body="#6e7f22", shoes="boots", shoe="#6a4128", outfit="apron", accent="#c8402f", mouth="flat", scale=1.0, seed=23),
    "mech": dict(spec="mechanic", body="#24806f", shoes="boots", shoe="#4a4b4f", outfit="toolbelt", accent=None, mouth="smile", scale=1.0, seed=12),
    "boss": dict(spec="boss", body="#b97c1e", shoes="oxfords", shoe="#141416", outfit="tie", accent="#2a4fb0", mouth="smile", scale=1.02, seed=13),
}


def hfov(lens): return 2 * math.atan(18.0 * 9.0 / 16.0 / lens)     # sensor 36 mm on the long (vertical) side
def vfov(lens): return 2 * math.atan(18.0 / lens)


def F(cx, cy, zb, zt, lens=32.0, az=0.0, elev=0.1, top=0.15, bot=0.62, k=1.0, dx=0.0, wmin=0.0):
    """camera that puts a subject's bottom..top (zb..zt at (cx, cy)) between `top` and `bot` of the frame height.
    az swings round the subject (deg, 0 = from -Y, + = camera to the +x side); elev raises the camera (share of distance).
    k > 1 backs off. Returns (eye, target, lens)."""
    H = (zt - zb) / (bot - top) * k
    if wmin * 16.0 / 9.0 > H: H = wmin * 16.0 / 9.0; k = 2.0
    d = H / (2 * math.tan(vfov(lens) / 2))
    zc = zt + top * H - 0.5 * H
    a = math.radians(az)
    tgt = (cx + dx, cy, zc)
    eye = (cx + dx + d * math.sin(a), cy - d * math.cos(a), zc + elev * d)
    return (eye, tgt, lens)


def Pb(fr_, k=1.6, lens=None, up=0.0):
    """pull straight back (or push, k < 1) along the view axis from a framing: pure zoom, no lateral travel"""
    e, g, L = fr_
    e2 = tuple(g[i] + (e[i] - g[i]) * k for i in range(3))
    return ((e2[0], e2[1], e2[2] + up), (g[0], g[1], g[2] + up), lens or L)


def smoother(u):
    u = min(max(u, 0.0), 1.0); return u * u * u * (u * (u * 6 - 15) + 10)


def lerp3(a, b, u): return tuple(a[i] + (b[i] - a[i]) * u for i in range(3))


# ---------------------------------------------------------------- the shots
# keys: [(t_abs, (eye, tgt, lens))]  first key at the shot start; repeated framing = hold. drift: fw/s lateral (+ = to +x).
def K(t, f): return (t, f)


W = dict(
    screen0=at("شاشتك", 0), loupe=at("قرب"), banana=at("موزة", 0), macro=at("ما", 0), red0=at("حمرا", 0),
    how0=at("طب", 0), bright=at("فاقعة"), paint=at("هتقول"), art=at("الرسم"), half=at("وده"), but0=at("بس", 0),
    mix=at("اخلط"), red1=at("حمرا", 1), green1=at("وخضرا", 1), brown=at("يطلع"), brownw=at("بني", 0), notY=at("مش", 0),
    how1=at("طب", 1), secret0=at("السر", 0), secret1=at("السر", 1), inside=at("جوه"), eyew=at("عينك", 0), has=at("عينك", 1),
    coneR=at("أحمر", 0), coneG=at("أخضر"), coneB=at("وأزرق", 0), noS=at("ومفيش"), nature=at("طب", 2), light=at("الضوء"),
    between=at("الأحمر"), fires=at("فيشغل"), brain0=at("ومخك", 0), yellow0=at("أصفر", 3), eng=at("وهنا"), caught=at("قفشوا"),
    what=at("عملوا"), lit=at("نوروا"), lampR=at("حمرا", 2), lampG=at("خضرا"), eyeSent=at("عينك", 2), brain1=at("ومخك", 1),
    yellow1=at("أصفر", 4), trick=at("بس", 2), three=at("بالتلات"), phone=at("موبايلك"), m16=at("16"), magenta=at("أحمر", 1),
    purple=at("بنفسجي"), all3=at("والتلاتة"), white=at("أبيض"), never=at("شاشتك", 1), invents=at("مخك"), look=at("بص"),
    now=at("دلوقتي"), end=DURATION)

px, py = PHONE["x"], PHONE["y"]; zc = PHONE["zc"]
hx, hy = HOST_ROOM[0], HOST_ROOM[1]
S = []


DEFAULT_CAST = {"room": ["host"], "shop": ["painter"], "eye": [], "lab": ["mech", "boss"], "out": ["host"]}


def shot(sid, set_, a, b, keys, drift=0.06, **kw):
    kw.setdefault("cast", DEFAULT_CAST[set_])
    S.append(dict(id=sid, set=set_, a=a, b=b, keys=keys, drift=drift, **kw))


# 1  hook: the room, giant phone with a yellow banana, the host beside it - push in, land on the two-shot
shot("s01_hook", "room", 0.0, W["loupe"],
     [K(0.0, F(-0.05, 0.9, 0.0, 2.35, 24, az=-6, elev=0.16, k=1.55)), K(1.45, F(-0.08, 0.9, 0.05, 2.35, 28, az=-4, elev=0.12, wmin=2.4))],
     drift=0.055)
# 2  "bring a magnifier to the banana": swoop round to the magnifier over the screen (INSERT)
shot("s02_loupe", "room", W["loupe"], W["macro"],
     [K(W["loupe"], F(hx + 0.4, hy, 0.55, 1.6, 30, az=-18, elev=0.10)), K(W["loupe"] + 1.05, F(px - 0.15, py - 0.25, 0.95, 1.80, 34, az=8, elev=0.06))],
     drift=0.07)
# 3  macro: only red and green dots (the screen's subpixels), slow slide + push that lands before "حمرا"
shot("s03_macro", "room", W["macro"], W["how0"],
     [K(W["macro"], ((px - 0.10, SCREEN_Y - 0.62, zc + 0.10), (px - 0.02, SCREEN_Y, zc + 0.08), 40)),
      K(W["red0"] - 0.30, ((px + 0.02, SCREEN_Y - 0.40, zc + 0.12), (px + 0.06, SCREEN_Y, zc + 0.10), 40))],
     drift=0.06, macro=lambda t: 1.0)
# 4  "so how do you see it bright yellow?": pull out from the dots to the host + phone; dots melt back into yellow
shot("s04_pull", "room", W["how0"], W["paint"],
     [K(W["how0"], ((px + 0.04, SCREEN_Y - 0.42, zc + 0.12), (px + 0.07, SCREEN_Y, zc + 0.10), 40)),
      K(W["how0"] + 1.75, Pb(((px + 0.04, SCREEN_Y - 0.42, zc + 0.12), (px + 0.07, SCREEN_Y, zc + 0.10), 40), 4.2, 32))],
     drift=0.05, macro=lambda t: 1.0 - smoother((t - W["how0"] - 0.25) / 0.9))
sx_, sy_ = SETS["shop"]
# 5  "you'll say the screen mixes two colours like paint": the workshop, swoop from the easel to the painter
shot("s05_shop", "shop", W["paint"], W["half"],
     [K(W["paint"], F(EASEL[0], EASEL[1], 0.35, 1.95, 30, az=-24, elev=0.10)), K(W["paint"] + 1.15, F(PAINTER[0] - 0.35, PAINTER[1] - 0.4, 0.55, 1.62, 30, az=-10, elev=0.12))],
     drift=0.07)
# 6  "and that's half the story": push to the painter MS
shot("s06_half", "shop", W["half"], W["but0"],
     [K(W["half"], F(PAINTER[0] - 0.1, PAINTER[1] - 0.4, 0.55, 1.62, 30, az=12, elev=0.12)), K(W["half"] + 0.75, F(PAINTER[0], PAINTER[1] - 0.4, 0.75, 1.62, 34, az=8, elev=0.12))],
     drift=-0.07)
# 7  "but mix red and green paint": tilt down onto the cans and the bucket (INSERT), they pour
shot("s07_pour", "shop", W["but0"], W["brown"],
     [K(W["but0"], F(PAINTER[0], PAINTER[1] - 0.3, 0.8, 1.62, 32, az=-8, elev=0.14)), K(W["but0"] + 0.95, F(0.0, BUCKET[1], 0.82, 1.42, 32, az=-4, elev=0.45))],
     drift=0.07)
# 8  "comes out brown, not yellow!": pull out from the brown bucket to the painter's take
shot("s08_brown", "shop", W["brown"], W["how1"],
     [K(W["brown"], F(0.0, 1.05, 0.8, 1.66, 36, az=4, elev=0.3)), K(W["brown"] + 1.5, Pb(F(0.0, 1.05, 0.8, 1.66, 36, az=4, elev=0.3), 1.42))],
     drift=-0.07)
# 9  "if they make brown, how did the screen make yellow?": back in the room, swoop to the host puzzling at the phone
shot("s09_how", "room", W["how1"], W["secret0"],
     [K(W["how1"], F(px + 0.5, py, 0.4, 2.35, 30, az=26, elev=0.08)), K(W["how1"] + 1.2, F(-0.15, 0.85, 0.35, 2.3, 30, az=-12, elev=0.10))],
     drift=0.07)
# 10 "the secret isn't in the screen": pan off the screen onto the host (MS)
shot("s10_notscreen", "room", W["secret0"], W["secret1"],
     [K(W["secret0"], F(-0.1, 0.9, 0.5, 2.3, 30, az=-6, elev=0.08, wmin=2.2)), K(W["secret0"] + 0.85, F(hx, hy, 0.58, 1.45, 32, az=-10, elev=0.10))],
     drift=-0.07)
# 11 "the secret is a loophole inside your eye": push to the host's face (MCU)
shot("s11_eye", "room", W["secret1"], W["has"],
     [K(W["secret1"], F(hx, hy, 0.58, 1.45, 32, az=-8, elev=0.10)), K(W["eyew"] - 0.35, F(hx, hy, 0.80, 1.45, 40, az=-12, elev=0.06))],
     drift=0.07)
ex_ = SETS["eye"]
# 12 "your eye has only 3 sensors": inside the eye - pull out from the green cone to all three
shot("s12_three", "eye", W["has"], W["coneR"],
     [K(W["has"], F(PED["green"][0], PED["green"][1], 0.75, 1.62, 40, az=0, elev=0.18)), K(W["has"] + 1.6, Pb(F(PED["green"][0], PED["green"][1], 0.75, 1.62, 40, az=0, elev=0.18), 1.42))],
     drift=0.07)
# 13 "red, green, and blue": truck across, each lights as it is named
shot("s13_rgb", "eye", W["coneR"], W["noS"],
     [K(W["coneR"], F(PED["red"][0], PED["red"][1], 0.4, 1.7, 32, az=-12, elev=0.14)), K(W["coneB"] + 0.15, F(PED["blue"][0], PED["blue"][1], 0.4, 1.7, 32, az=6, elev=0.14))],
     drift=0.07)
# 14 "and there's no yellow sensor": onto the empty fourth pedestal (INSERT) with the host shrugging beside it
shot("s14_noyellow", "eye", W["noS"], W["nature"],
     [K(W["noS"], F(PED["blue"][0], PED["blue"][1], 0.4, 1.7, 32, az=10, elev=0.14)), K(W["noS"] + 0.95, F(PED["yellow"][0] - 0.35, PED["yellow"][1] - 0.2, 0.3, 1.55, 30, az=8, elev=0.12))],
     drift=-0.07, cast=["host"])
# 15 "how do you see a yellow banana in nature?": outdoors, crane down from the tree tops to the bananas + host
shot("s15_nature", "out", W["nature"], W["light"],
     [K(W["nature"], ((OUT_TABLE[0] - 0.4, OUT_TABLE[1] - 3.2, 3.0), (OUT_TABLE[0] - 0.35, OUT_TABLE[1] + 2.0, 3.9), 28)),
      K(W["nature"] + 1.1, F(OUT_TABLE[0] - 0.45, OUT_TABLE[1] - 0.2, 0.45, 1.5, 30, az=-6, elev=0.12))],
     drift=0.07)
# 16 "real yellow light falls between the red and the green": the beam comes in at the pupil, tilt down along it
shot("s16_beam", "eye", W["light"], W["fires"],
     [K(W["light"], ((0.0, -2.6, 2.1), (-0.25, WINDOW[1], WINDOW[2] - 0.35), 30)),
      K(W["between"] - 0.35, F(BEAM_HIT[0], BEAM_HIT[1], 0.1, 1.7, 30, az=-4, elev=0.16))],
     drift=0.07)
# 17 "so it fires both sensors together": pull out from the beam's landing to the lit pair
shot("s17_both", "eye", W["fires"], W["brain0"],
     [K(W["fires"], F(BEAM_HIT[0], BEAM_HIT[1], 0.5, 1.35, 40, az=4, elev=0.18)), K(W["fires"] + 1.45, Pb(F(BEAM_HIT[0], BEAM_HIT[1], 0.5, 1.35, 40, az=4, elev=0.18), 1.42))],
     drift=-0.07)
# 18 "and your brain reads the two signals: yellow!": tilt up the wires to the brain (MS on the brain)
shot("s18_brain", "eye", W["brain0"], W["eng"],
     [K(W["brain0"], F(BEAM_HIT[0] + 0.2, 1.6, 1.2, 2.9, 30, az=-4, elev=0.06)), K(W["yellow0"] - 0.35, F(BRAIN[0], BRAIN[1], BRAIN[2] - 0.9, BRAIN[2] + 0.85, 32, az=4, elev=-0.05))],
     drift=0.07)
lx_ = SETS["lab"]
# 19 "and here the engineers caught the loophole": the lab, swoop in on the two engineers at the bench
shot("s19_lab", "lab", W["eng"], W["what"],
     [K(W["eng"], F(0.0, 0.8, 0.0, 2.2, 26, az=-22, elev=0.14, k=1.2, wmin=3.6)), K(W["eng"] + 1.0, F(0.0, 0.35, 0.05, 1.75, 28, az=-4, elev=0.12, wmin=3.4))],
     drift=0.07)
# 20 "what did they do?": push to the two-shot
shot("s20_what", "lab", W["what"], W["lit"],
     [K(W["what"], F(0.0, 0.35, 0.05, 1.75, 28, az=4, elev=0.12, wmin=3.4)), K(W["what"] + 0.85, F(0.0, 0.35, 0.45, 1.6, 30, az=2, elev=0.12, wmin=3.1))],
     drift=-0.07)
# 21 "they lit a red bulb next to a green bulb!": onto the bulbs (INSERT) - the two pools meet as yellow on the wall
shot("s21_bulbs", "lab", W["lit"], W["eyeSent"],
     [K(W["lit"], F(0.45, 0.75, 0.6, 1.75, 30, az=8, elev=0.12)), K(W["lampR"] - 0.3, F(-0.26, LBENCH["y"], 0.85, 1.75, 32, az=-4, elev=0.10))],
     drift=0.07)
# 22 "your eye sent the same two signals": in the eye - pull out from the two lit cones
shot("s22_same", "eye", W["eyeSent"], W["brain1"],
     [K(W["eyeSent"], F(-0.62, 1.0, 0.75, 1.62, 40, az=-4, elev=0.16)), K(W["eyeSent"] + 1.35, Pb(F(-0.62, 1.0, 0.75, 1.62, 40, az=-4, elev=0.16), 1.42))],
     drift=0.07)
# 23 "and your brain believed it's yellow!": push in on the brain as it glows
shot("s23_believe", "eye", W["brain1"], W["trick"],
     [K(W["brain1"], F(BRAIN[0], BRAIN[1], BRAIN[2] - 1.3, BRAIN[2] + 1.0, 28, az=-10, elev=-0.02)), K(W["yellow1"] - 0.3, F(BRAIN[0], BRAIN[1], BRAIN[2] - 0.85, BRAIN[2] + 0.85, 32, az=-4, elev=-0.04))],
     drift=-0.07)
# 24 "but the trick isn't only for yellow!": lab - pull out from the boss's wagging finger
shot("s24_trick", "lab", W["trick"], W["three"],
     [K(W["trick"], F(BOSS[0] - 0.25, BOSS[1], 0.7, 1.6, 36, az=-6, elev=0.1)), K(W["trick"] + 1.8, Pb(F(BOSS[0] - 0.25, BOSS[1], 0.7, 1.6, 36, az=-6, elev=0.1), 1.42))],
     drift=-0.07)
# 25 "with these three bulbs": truck across the three
shot("s25_three", "lab", W["three"], W["phone"],
     [K(W["three"], F(-0.22, LBENCH["y"], 0.85, 1.6, 32, az=-8, elev=0.1)), K(W["three"] + 0.85, F(0.18, LBENCH["y"], 0.85, 1.6, 32, az=6, elev=0.1))],
     drift=0.07)
# 26 "your phone makes 16 million colours!": the room, push to the phone (rainbow on screen)
shot("s26_16m", "room", W["phone"], W["magenta"],
     [K(W["phone"], Pb(F(px + 0.05, py, 0.9, 2.3, 32, az=6, elev=0.06), 1.42)), K(W["phone"] + 1.05, F(px + 0.05, py, 0.9, 2.3, 32, az=6, elev=0.06))],
     drift=-0.05, screen="rainbow")
# 27 "red and blue make purple": lab, truck from the red pool to the blue pool, purple between
shot("s27_purple", "lab", W["magenta"], W["all3"],
     [K(W["magenta"], F(BULBS["red"] - 0.2, LBENCH["y"], 0.85, 2.0, 30, az=-16, elev=0.08)), K(W["purple"] - 0.3, F(0.0, LBENCH["y"], 0.85, 2.0, 30, az=8, elev=0.08))],
     drift=0.07)
# 28 "and all three together make white": pull out as the third lights, engineers cheer
shot("s28_white", "lab", W["all3"], W["never"],
     [K(W["all3"], F(0.0, LBENCH["y"], 0.85, 1.95, 34, az=4, elev=0.08)), K(W["all3"] + 1.15, Pb(F(0.0, LBENCH["y"], 0.85, 1.95, 34, az=4, elev=0.08), 2.1, 30))],
     drift=-0.07)
# 29 "your screen never put out yellow": push into the banana until the dots show again (only red + green)
shot("s29_never", "room", W["never"], W["invents"],
     [K(W["never"], Pb(((px + 0.02, SCREEN_Y - 0.48, zc + 0.12), (px + 0.05, SCREEN_Y, zc + 0.10), 40), 3.8, 32)),
      K(W["never"] + 1.95, ((px + 0.02, SCREEN_Y - 0.48, zc + 0.12), (px + 0.05, SCREEN_Y, zc + 0.10), 40))],
     drift=0.05, macro=lambda t: smoother((t - W["never"] - 1.2) / 0.75))
# 30 "your brain invents it!": the brain glows, pull out to the lit red + green cones
shot("s30_invents", "eye", W["invents"], W["look"],
     [K(W["invents"], F(BRAIN[0], BRAIN[1], BRAIN[2] - 0.85, BRAIN[2] + 0.85, 32, az=6, elev=-0.04)), K(W["invents"] + 1.5, Pb(F(BRAIN[0], BRAIN[1], BRAIN[2] - 0.85, BRAIN[2] + 0.85, 32, az=6, elev=-0.04), 1.42))],
     drift=-0.07)
# 31 "look at the yellow banana again": the room, swoop to the host holding up the magnifier at the screen
shot("s31_look", "room", W["look"], W["now"],
     [K(W["look"], F(hx, hy, 0.4, 1.6, 30, az=-30, elev=0.1)), K(W["look"] + 1.0, F(-0.1, 0.9, 0.3, 2.35, 30, az=6, elev=0.1, wmin=2.3))],
     drift=0.07)
# 32 "now you know there isn't a single yellow dot on your screen.": pull out wide, hold to the end
shot("s32_end", "room", W["now"], W["end"],
     [K(W["now"], F(-0.1, 0.9, 0.5, 2.25, 30, az=4, elev=0.08, wmin=2.5)), K(W["now"] + 2.0, Pb(F(-0.1, 0.9, 0.5, 2.25, 30, az=4, elev=0.08, wmin=2.5), 1.42))],
     drift=-0.045)

for s in S:
    s["fa"], s["fb"] = fr(s["a"]), fr(s["b"])
S[-1]["fb"] = NFRAMES
for i in range(len(S) - 1):
    assert S[i]["fb"] == S[i + 1]["fa"], (S[i]["id"], S[i]["fb"], S[i + 1]["fa"])


def shot_at(f):
    for s in S:
        if s["fa"] <= f < s["fb"]: return s
    return S[-1]


def cam_at(f):
    """(eye, target, lens) in WORLD coords for frame f"""
    s = shot_at(f); t = f / FPS
    ks = s["keys"]
    if t <= ks[0][0]: e, g, L = ks[0][1]
    elif t >= ks[-1][0]: e, g, L = ks[-1][1]
    else:
        i = max(j for j in range(len(ks) - 1) if ks[j][0] <= t)
        u = smoother((t - ks[i][0]) / (ks[i + 1][0] - ks[i][0]))
        e = lerp3(ks[i][1][0], ks[i + 1][1][0], u); g = lerp3(ks[i][1][1], ks[i + 1][1][1], u)
        L = ks[i][1][2] + (ks[i + 1][1][2] - ks[i][1][2]) * u
    # constant lateral drift (fw/s at the target distance), centred on the shot's middle
    vx, vy = g[0] - e[0], g[1] - e[1]; n = math.hypot(vx, vy) or 1.0
    px_, py_ = vy / n, -vx / n                      # horizontal, perpendicular to the view (screen right)
    d = math.dist(e, g); fw = 2 * d * math.tan(hfov(L) / 2)
    tm = (s["a"] + s["b"]) / 2; off = s["drift"] * fw * (t - tm)
    e = (e[0] + px_ * off, e[1] + py_ * off, e[2]); g = (g[0] + px_ * off, g[1] + py_ * off, g[2])
    ox, oy = SETS[s["set"]]
    return (e[0] + ox, e[1] + oy, e[2]), (g[0] + ox, g[1] + oy, g[2]), L


def macro_at(f):
    s = shot_at(f); m = s.get("macro"); return float(m(f / FPS)) if m else 0.0


def screen_at(f):
    return shot_at(f).get("screen", "banana")


# ---------------------------------------------------------------- move durations (seconds from the shot start to the landing),
# tuned with predict.py so every move peaks near 0.55-0.65 fw/s, eases >= 15 f, and lands with a hold of >= 0.5 s
TUNE = {}
TUNE_FILE = os.path.join(HERE, "tune.json")
if os.path.exists(TUNE_FILE): TUNE = json.load(open(TUNE_FILE))
for s in S:
    if s["id"] in TUNE and len(s["keys"]) == 2:
        s["keys"][1] = (s["a"] + TUNE[s["id"]], s["keys"][1][1])


# ================================================================ acting (pose-to-pose, keys land a few frames before the word)
# pose fields: arms (name), expr, look (pupil x, y: screen sense), turn (deg), lean (rad fwd), hop (m), squash (1 = none)
def A(t, **kw): return (t - 0.12, kw)


ACT = {
    "host": [
        A(0.0, arms="down", expr="smug", look=(0.0, 0.0), turn=0),
        A(W["screen0"] - 0.7, arms="point", expr="happy", look=(0.7, 0.1), turn=12),
        A(W["loupe"], arms="lens", expr="happy", look=(0.8, 0.2), turn=18),
        A(W["how0"], arms="chin", expr="worried", look=(0.2, 0.3), turn=6),
        A(W["bright"], arms="chin", expr="shocked", look=(0.0, 0.0), turn=0, squash=1.04),
        A(W["bright"] + 0.5, arms="chin", expr="worried", look=(0.1, 0.2), turn=0, squash=1.0),
        A(W["how1"], arms="hips", expr="worried", look=(0.7, 0.2), turn=15),
        A(at("إزاي", 1) - 0.2, arms="shrug", expr="worried", look=(0.0, 0.0), turn=4),
        A(W["secret0"], arms="finger", expr="smug", look=(0.0, 0.0), turn=-8),
        A(W["secret0"] + 0.45, arms="finger", expr="smug", look=(0.0, 0.0), turn=8),
        A(W["secret0"] + 0.9, arms="finger", expr="smug", look=(0.0, 0.0), turn=-6),
        A(W["secret1"] + 0.3, arms="eye", expr="happy", look=(0.0, 0.0), turn=0),
        A(W["noS"] + 0.2, arms="shrug", expr="worried", look=(-0.6, -0.2), turn=-10, squash=0.97),
        A(W["nature"], arms="point", expr="happy", look=(0.7, -0.2), turn=14, squash=1.0),
        A(W["phone"], arms="up", expr="happy", look=(0.4, 0.3), turn=10, hop=0.0),
        A(W["m16"], arms="up", expr="happy", look=(0.0, 0.0), turn=6, hop=0.10),
        A(W["m16"] + 0.35, arms="up", expr="happy", look=(0.0, 0.0), turn=4, hop=0.0),
        A(W["never"], arms="finger", expr="smug", look=(0.0, 0.0), turn=-8),
        A(W["never"] + 0.5, arms="finger", expr="smug", look=(0.0, 0.0), turn=8),
        A(W["never"] + 1.0, arms="hips", expr="smug", look=(0.6, 0.1), turn=12),
        A(W["look"], arms="lens", expr="happy", look=(0.8, 0.2), turn=18),
        A(W["now"] + 0.2, arms="hips", expr="smug", look=(0.0, 0.0), turn=4),
        A(at("شاشتك", 2) - 0.2, arms="hips", expr="happy", look=(0.0, 0.0), turn=0),
    ],
    "painter": [
        A(W["paint"], arms="wave", expr="happy", look=(0.0, 0.0), turn=0),
        A(W["art"] - 0.3, arms="point", expr="happy", look=(-0.7, 0.1), turn=-14),
        A(W["half"] + 0.1, arms="finger", expr="smug", look=(0.0, 0.0), turn=0, lean=0.0),
        A(W["half"] + 0.45, arms="finger", expr="smug", look=(0.0, -0.1), turn=0, lean=0.10),
        A(W["half"] + 0.85, arms="finger", expr="smug", look=(0.0, 0.0), turn=0, lean=0.0),
        A(W["mix"], arms="drum", expr="happy", look=(0.0, -0.8), turn=0, lean=0.12),
        A(W["brown"], arms="drum", expr="worried", look=(0.0, -0.9), turn=0, lean=0.16, squash=0.95),
        A(W["brownw"], arms="up", expr="shocked", look=(0.0, 0.0), turn=0, lean=-0.06, squash=1.07),
        A(W["brownw"] + 0.4, arms="up", expr="shocked", look=(0.0, 0.0), turn=0, lean=-0.04, squash=1.0),
        A(W["notY"] + 0.2, arms="hips", expr="angry", look=(0.0, -0.6), turn=0, lean=0.04),
    ],
    "mech": [
        A(W["eng"], arms="down", expr="neutral", look=(0.6, 0.2), turn=14),
        A(W["caught"], arms="up", expr="happy", look=(0.0, 0.0), turn=6, hop=0.08),
        A(W["caught"] + 0.3, arms="up", expr="happy", look=(0.0, 0.0), turn=6, hop=0.0),
        A(W["what"], arms="chin", expr="worried", look=(0.4, 0.4), turn=10),
        A(W["lit"], arms="down", expr="neutral", look=(0.8, 0.2), turn=22),
        A(W["lampG"], arms="hips", expr="happy", look=(0.8, 0.3), turn=22),
        A(W["trick"], arms="down", expr="shocked", look=(0.7, 0.0), turn=18, squash=1.04),
        A(W["trick"] + 0.4, arms="down", expr="shocked", look=(0.7, 0.0), turn=18, squash=1.0),
        A(W["three"], arms="point", expr="happy", look=(0.8, 0.3), turn=22),
        A(W["magenta"], arms="chin", expr="neutral", look=(0.8, 0.4), turn=22),
        A(W["white"] - 0.2, arms="up", expr="happy", look=(0.0, 0.0), turn=8, hop=0.1),
        A(W["white"] + 0.15, arms="up", expr="happy", look=(0.0, 0.0), turn=8, hop=0.0),
    ],
    "boss": [
        A(W["eng"], arms="hips", expr="smug", look=(-0.6, 0.2), turn=-14),
        A(W["caught"], arms="finger", expr="smug", look=(0.0, 0.0), turn=-6),
        A(W["what"], arms="hips", expr="smug", look=(-0.4, 0.0), turn=-10),
        A(W["lit"], arms="point", expr="happy", look=(-0.8, 0.0), turn=-26),
        A(W["lampG"], arms="point", expr="happy", look=(-0.8, 0.2), turn=-26),
        A(W["trick"], arms="finger", expr="smug", look=(0.0, 0.0), turn=-8),
        A(W["trick"] + 0.45, arms="finger", expr="smug", look=(0.0, 0.0), turn=6),
        A(W["trick"] + 0.9, arms="finger", expr="smug", look=(0.0, 0.0), turn=-6),
        A(W["three"], arms="hips", expr="happy", look=(-0.8, 0.2), turn=-22),
        A(W["magenta"], arms="point", expr="happy", look=(-0.8, 0.4), turn=-22),
        A(W["white"] - 0.2, arms="up", expr="happy", look=(0.0, 0.0), turn=-8, hop=0.1),
        A(W["white"] + 0.15, arms="up", expr="happy", look=(0.0, 0.0), turn=-8, hop=0.0),
    ],
}
ACT_SPOT = {"host": {"room": HOST_ROOM, "eye": HOST_EYE, "out": HOST_OUT}, "painter": {"shop": PAINTER}, "mech": {"lab": MECH}, "boss": {"lab": BOSS}}
NUM = ("turn", "lean", "hop", "squash")
DEF = dict(turn=0.0, lean=0.0, hop=0.0, squash=1.0)
MOVE_T = 0.38   # seconds a pose change takes (ease), lands on the key time
FACE_T = 4      # frames: face snaps over the last 4 frames before the key


def pose_at(name, f):
    """resolved pose for an actor at frame f: numbers eased, arms blended (armsFrom/armsK), expression snapped"""
    t = f / FPS; ks = ACT[name]
    out = dict(DEF); out.update(arms="down", expr="neutral", look=(0.0, 0.0))
    prev = dict(out)
    for kt, kv in ks:
        cur = dict(prev); cur.update(kv)
        t0 = kt - MOVE_T
        if t >= kt:
            prev = cur; continue
        if t > t0:
            u = smoother((t - t0) / MOVE_T)
            res = dict(prev)
            for k in NUM: res[k] = prev.get(k, DEF[k]) + (cur.get(k, DEF[k]) - prev.get(k, DEF[k])) * u
            res["look"] = tuple(prev["look"][i] + (cur["look"][i] - prev["look"][i]) * u for i in range(2))
            res["armsFrom"], res["arms"], res["armsK"] = prev["arms"], cur["arms"], u
            res["expr"] = cur["expr"] if f >= int(round(kt * FPS)) - FACE_T else prev["expr"]
            return res
        break
    prev.setdefault("armsK", 1.0)
    return prev


def talk_at(f):
    """lip sync for the narrator (host): 0 closed .. 1 wide, new shape every 3 frames inside a word, scaled by position"""
    t = f / FPS
    for x in WORDS:
        if x["s"] - 0.03 <= t < x["e"]:
            k = int((t - x["s"] + 0.03) * 10)
            h = abs(math.sin(k * 12.9898 + x["s"] * 78.233) * 43758.5453) % 1
            return 0.35 if k == 0 else (0.9 if h < 0.35 else 0.6 if h < 0.65 else 0.25 if h < 0.85 else 0.0)
    return 0.0


# ================================================================ set states (lights, paint, signals)
def ramp(t, t0, d=0.15): return smoother((t - t0) / d)


def cones(f):
    t = f / FPS; sid = shot_at(f)["id"]
    r = g = b = 0.0
    if sid == "s12_three": r = g = b = 0.12
    if sid == "s13_rgb": r, g, b = ramp(t, W["coneR"]), ramp(t, W["coneG"]), ramp(t, W["coneB"])
    if sid == "s14_noyellow": r = g = b = 1.0
    if sid == "s16_beam": r = g = b = 0.12
    if sid in ("s17_both", "s18_brain"): r = g = ramp(t, W["fires"] + 0.08); b = 0.12
    if sid in ("s22_same", "s23_believe", "s30_invents"): r = g = 1.0; b = 0.12
    for x in (r, g, b): pass
    return dict(red=max(r, 0.12), green=max(g, 0.12), blue=max(b, 0.12))


def beam(f):
    t = f / FPS; sid = shot_at(f)["id"]
    if sid == "s16_beam": return ramp(t, W["light"] + 0.2, 0.25)
    return 1.0 if sid in ("s17_both", "s18_brain") else 0.0


def pulses(f):
    """positions 0..1 along the red and green wires, or None"""
    t = f / FPS; sid = shot_at(f)["id"]
    if sid == "s18_brain": t0 = W["brain0"] + 0.1
    elif sid == "s22_same": t0 = at("بعتت") - 0.1
    else: return None
    u = (t - t0) / 1.05
    return u if 0 <= u <= 1 else None


def brain_glow(f):
    t = f / FPS; sid = shot_at(f)["id"]
    if sid == "s18_brain": return ramp(t, W["yellow0"] - 0.05, 0.12)
    if sid == "s23_believe": return ramp(t, W["yellow1"] - 0.05, 0.12)
    if sid == "s30_invents": return 1.0
    return 0.0


def bulbs(f):
    t = f / FPS; sid = shot_at(f)["id"]
    r = g = b = 0.0
    if sid == "s21_bulbs": r, g = ramp(t, W["lampR"], 0.1), ramp(t, W["lampG"], 0.1)
    if sid == "s24_trick": r = g = 1.0
    if sid == "s25_three": r = g = 1.0; b = ramp(t, W["three"] + 0.15, 0.1)
    if sid == "s27_purple": r = b = 1.0
    if sid == "s28_white": r = b = 1.0; g = ramp(t, W["all3"] + 0.12, 0.1)
    return dict(red=r, green=g, blue=b)


def paint(f):
    """can tilts (0..1), stream visibility, bucket brown mix 0..1"""
    t = f / FPS
    tr = ramp(t, W["mix"] + 0.35, 0.45); tg = ramp(t, W["red1"] + 0.2, 0.45)
    if t >= W["notY"] + 0.3: tr = tg = 1.0 - ramp(t, W["notY"] + 0.3, 0.4)
    swirl = ramp(t, W["mix"] + 0.6, 0.3)
    brown = ramp(t, W["brown"] - 0.05, 0.55)
    return dict(red=tr, green=tg, swirl=swirl, brown=brown)

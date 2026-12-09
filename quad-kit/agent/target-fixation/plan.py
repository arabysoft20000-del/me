"""Target Fixation (تثبيت النظر على الهدف) — the plan, pure Python (no bpy).
Time = the voice (words.json): frame f (0-based) shows time f/30.
World: road along +Y, car travels +Y; tree at (2.1, 60); the safe gap is the
left lane (x ~ -2). Cameras are RELATIVE to their anchor (the car or the tree)
so framing holds while the car travels. Kit grammar: smootherstep move ->
land -> hold, plus a constant slow drift so holds never freeze. The driver's
face stays front-on to camera (the kit's own rule); chase shots use the
back-of-head card; POV shots hide the card.
Saturated palette + one low warm sun = long dramatic shadows (Araby's brief).
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30
WORDS = json.load(open(os.path.join(HERE, "words.json"), encoding="utf8"))
DURATION = WORDS[-1]["e"] + 0.4
NFRAMES = int(round(DURATION * FPS))          # ~1202

TREE = (2.1, 60.0)
GAP = (-2.1, 60.0)


def _ss(u):
    return u * u * u * (u * (u * 6 - 15) + 10)


# car path keys: (frame, x, y, wheel_deg) — drift toward the tree while fixated,
# swing through the gap on the lesson, straighten after.
CAR_KEYS = [
    (0,    0.0, -150.0, 0),
    (130,  0.1, -95.0, 0),
    (200,  0.3, -60.0, 6),      # tree pops in; first swerve
    (300,  0.9, -25.0, 14),     # eyes locked: hands follow
    (420,  1.5, 5.0, 22),
    (560,  1.8, 30.0, 26),
    (700,  1.9, 38.0, 28),
    (860,  1.85, 47.0, 26),     # still locked on the tree
    (950,  0.4, 55.0, 2),       # the lesson lands: eyes shift to the gap
    (1005, -2.1, 60.5, -30),    # through the gap beside the tree
    (1060, -1.7, 76.0, -8),
    (1150, -0.7, 120.0, 0),
    (1201, -0.2, 185.0, 0),
]


def car_at(f):
    ks = CAR_KEYS
    if f <= ks[0][0]:
        return ks[0][1], ks[0][2], ks[0][3]
    for (f0, x0, y0, w0), (f1, x1, y1, w1) in zip(ks, ks[1:]):
        if f0 <= f <= f1:
            u = _ss((f - f0) / max(1, f1 - f0))
            return x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, w0 + (w1 - w0) * u
    return ks[-1][1], ks[-1][2], ks[-1][3]


def fr(t):
    return int(round(t * FPS))


def widx(i):
    return WORDS[i]["s"]


# shots: cam offsets are relative to the anchor; tgt is a named point:
#   car (0,2,1.1 rel car) | head (0,-0.6,1.7 rel car) | tree | gap | pan (tree->gap)
SHOTS = [
    dict(f0=0, f1=fr(widx(11)) - 1, anchor="car", off0=(-8, -19, 5.0), off1=(-7, -16, 4.6),
         tgt="car", card="back", tree=0, note="S1 chase WS: empty road, car flying"),
    dict(f0=fr(widx(11)), f1=fr(widx(20)) - 1, anchor="car", off0=(-3.0, 6.2, 2.05), off1=(-2.9, 5.9, 2.0),
         tgt="head", card="shock", tree=1, note="S2 front 3/4: the tree appears, shock"),
    dict(f0=fr(widx(20)), f1=fr(widx(32)) - 1, anchor="car", off0=(-9.5, 0.5, 2.3), off1=(-9.0, 0.2, 2.2),
         tgt="side", card="glance", tree=1, note="S3 side tracking: glance away, snap back, drift"),
    dict(f0=fr(widx(32)), f1=fr(widx(50)) - 1, anchor="car", off0=(0, -0.6, 1.78), off1=(0.3, -0.6, 1.78),
         tgt="tree", card=None, tree=1, note="S4 POV: the tree dead centre, growing"),
    dict(f0=fr(widx(50)), f1=fr(widx(57)) - 1, anchor="car", off0=(0.6, -0.6, 1.78), off1=(1.2, -0.6, 1.74),
         tgt="tree", card=None, tree=1, note="S5 POV pulled toward the tree: it fills the frame, the name"),
    dict(f0=fr(widx(57)), f1=fr(widx(75)) - 1, anchor="car", off0=(-2.2, 4.4, 1.92), off1=(-2.1, 4.2, 1.9),
         tgt="head", card="strain", tree=1, note="S6 front 3/4: focus hijacked, strain + sweat"),
    dict(f0=fr(widx(75)), f1=fr(widx(90)) - 1, anchor="car", off0=(-1.1, 2.2, 1.8), off1=(-1.05, 2.1, 1.79),
         tgt="head", card="locked", tree=1, note="S7 front ECU: eyes and hands are one"),
    dict(f0=fr(widx(90)), f1=fr(widx(98)) - 1, anchor="car", off0=(-2.4, 4.8, 1.98), off1=(-2.3, 4.6, 1.95),
         tgt="head", card="lookgap", tree=1, note="S8 front 3/4: his eyes leave the tree for the gap"),
    dict(f0=fr(widx(98)), f1=fr(widx(106)) - 1, anchor="car", off0=(1.2, -0.6, 1.74), off1=(-0.6, -0.6, 1.76),
         tgt="pan", card=None, tree=1, note="S9 POV pan: tree slides out, the gap opens, dust at the pass"),
    dict(f0=fr(widx(106)), f1=fr(widx(112)) - 1, anchor="car", off0=(-9, -15, 4.4), off1=(-8.4, -13, 4.2),
         tgt="car", card="back", tree=1, note="S10 chase: through and away, dust settling"),
    dict(f0=fr(widx(112)), f1=1185, anchor="car", off0=(-2.9, 6.0, 2.05), off1=(-2.8, 5.8, 2.02),
         tgt="head", card="relief", tree=1, note="S11a front 3/4: relief"),
    dict(f0=1186, f1=NFRAMES - 1, anchor="car", off0=(-8, -19, 5.0), off1=(-7.6, -17.5, 4.8),
         tgt="car", card="back", tree=1, note="S11b chase mirror of S1: the loop seam"),
]


def shot_at(f):
    for i, s in enumerate(SHOTS):
        if s["f0"] <= f <= s["f1"]:
            return i, s
    return len(SHOTS) - 1, SHOTS[-1]


def cam_at(f):
    i, s = shot_at(f)
    u = (f - s["f0"]) / max(1, s["f1"] - s["f0"])
    e = _ss(min(1.0, u * 1.15))                    # land before the shot ends, then hold
    drift = 0.012 * (f - s["f0"]) / FPS            # constant slow drift: holds never freeze
    cx, cy, _ = car_at(f)
    ax, ay = (cx, cy) if s["anchor"] == "car" else TREE
    cam = tuple((ax, ay, 0)[k] + s["off0"][k] + (s["off1"][k] - s["off0"][k]) * e for k in range(3))
    cam = (cam[0] + drift * 0.4, cam[1] + drift, cam[2])
    if s["tgt"] == "car":
        tgt = (cx, cy + 2.0, 1.1)
    elif s["tgt"] == "side":
        tgt = (cx + 0.3, cy, 1.0)
    elif s["tgt"] == "head":
        tgt = (cx, cy - 0.6, 1.7)
    elif s["tgt"] == "tree":
        tgt = (TREE[0], TREE[1], 3.4)
    elif s["tgt"] == "gap":
        tgt = (GAP[0], GAP[1], 1.2)
    elif s["tgt"] == "pan":
        p = _ss(u)
        tgt = (TREE[0] + (GAP[0] - TREE[0]) * p, TREE[1], 3.4 + (1.2 - 3.4) * p)
    else:
        tgt = s["tgt"]
    return cam, tgt, s

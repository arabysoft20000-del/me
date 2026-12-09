"""Target Fixation (تثبيت النظر على الهدف) — the plan, pure Python (no bpy).
Time = the voice (words.json): frame f (0-based) shows time f/30.
World: road along +Y, car travels +Y; tree at (2.1, 60); the safe gap is the
left lane (x ~ -2). Camera: kit EaseCam semantics — smootherstep between the
shot's two keys (move, land, hold) plus a small constant drift so holds live.
Saturated palette + one low warm sun = long dramatic shadows (Araby's brief).
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30
WORDS = json.load(open(os.path.join(HERE, "words.json"), encoding="utf8"))
DURATION = WORDS[-1]["e"] + 0.4
NFRAMES = int(round(DURATION * FPS))          # ~1202

TREE = (2.1, 60.0)
GAP_X = -2.1

# car path keys: (frame, x, y, wheel_deg) — drift toward the tree while fixated,
# swing through the gap on the lesson, straighten after.
CAR_KEYS = [
    (0,    0.0, -150.0, 0),
    (130,  0.1, -95.0, 0),
    (200,  0.3, -60.0, 6),      # tree pops in; first swerve
    (300,  0.9, -25.0, 14),     # eyes locked: hands follow
    (420,  1.5, 5.0, 22),
    (560,  1.8, 30.0, 26),      # closest approach building
    (700,  1.9, 38.0, 28),
    (860,  1.85, 47.0, 26),     # still locked on the tree
    (950,  0.4, 55.0, 2),       # the lesson lands: eyes shift to the gap
    (1005, -2.1, 60.5, -30),    # through the gap beside the tree
    (1060, -1.7, 76.0, -8),
    (1150, -0.7, 120.0, 0),
    (1201, -0.2, 185.0, 0),
]


def _ss(u):
    return u * u * u * (u * (u * 6 - 15) + 10)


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


# shots: f0, f1, cam0, cam1, tgt mode, card expr or None, tree state, note
# tgt mode: "car" (follow car), "tree", "gap", or fixed point tuple
SHOTS = [
    dict(f0=0,    f1=fr(widx(11)) - 1, cam0=(-13, -185, 4.5), cam1=(-10, -140, 3.6), tgt="car", card=None, tree=0,
         note="S1 WS: car flies down the empty road toward camera"),
    dict(f0=fr(widx(11)), f1=fr(widx(20)) - 1, cam0=(7.5, -52, 2.6), cam1=(6.4, -40, 2.4), tgt="car", card="shock", tree=1,
         note="S2 tree pops in ahead; driver shock, wheel jerks"),
    dict(f0=fr(widx(20)), f1=fr(widx(32)) - 1, cam0=(-6.5, -18, 2.2), cam1=(-6.0, 8, 2.2), tgt="car", card="glance", tree=1,
         note="S3 side tracking: glances away, snaps back; car drifts to the tree"),
    dict(f0=fr(widx(32)), f1=fr(widx(50)) - 1, cam0=(0.4, -30, 1.7), cam1=(0.9, 8, 1.7), tgt="tree", card=None, tree=1,
         note="S4 driver POV: the tree stays dead centre and grows"),
    dict(f0=fr(widx(50)), f1=fr(widx(57)) - 1, cam0=(3.4, 38, 3.2), cam1=(2.9, 47, 2.8), tgt="tree", card=None, tree=1,
         note="S5 the tree fills the frame: the phenomenon gets its name"),
    dict(f0=fr(widx(57)), f1=fr(widx(75)) - 1, cam0=(-2.6, 22, 1.9), cam1=(-2.4, 34, 1.9), tgt="car", card="strain", tree=1,
         note="S6 in-car strain: focus hijacked, sweat, grip"),
    dict(f0=fr(widx(75)), f1=fr(widx(90)) - 1, cam0=(-1.7, 40, 1.55), cam1=(-1.55, 47, 1.55), tgt="car", card="locked", tree=1,
         note="S7 ECU in-car: eyes and hands are one thing now"),
    dict(f0=fr(widx(90)), f1=fr(widx(98)) - 1, cam0=(-2.6, 47, 1.9), cam1=(-2.5, 52, 1.9), tgt="car", card="lookgap", tree=1,
         note="S8 the turn: his eyes leave the tree for the empty road"),
    dict(f0=fr(widx(98)), f1=fr(widx(106)) - 1, cam0=(0.9, 44, 1.7), cam1=(-1.4, 52, 1.7), tgt="gap", card=None, tree=1,
         note="S9 POV pan: tree slides out of centre, the gap opens"),
    dict(f0=fr(widx(106)), f1=fr(widx(112)) - 1, cam0=(-9, 34, 3.4), cam1=(-8, 52, 3.2), tgt="car", card=None, tree=1,
         note="S10 WS payoff: the car threads the gap, dust burst"),
    dict(f0=fr(widx(112)), f1=NFRAMES - 1, cam0=(-10, 96, 3.8), cam1=(-11, 130, 4.2), tgt="car", card="relief", tree=1,
         note="S11 relief: road ahead empty again, mirrors S1 (loop)"),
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
    cam = tuple(s["cam0"][k] + (s["cam1"][k] - s["cam0"][k]) * e for k in range(3))
    cx, cy, _ = car_at(f)
    if s["tgt"] == "car":
        tgt = (cx, cy + 2.0, 1.1)
    elif s["tgt"] == "tree":
        tgt = (TREE[0], TREE[1], 3.2)
    elif s["tgt"] == "gap":
        tgt = (GAP_X, TREE[1], 1.2)
    else:
        tgt = s["tgt"]
    cam = (cam[0] + drift * 0.4, cam[1] + drift, cam[2])
    return cam, tgt, s

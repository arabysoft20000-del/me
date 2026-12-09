"""pick each shot's move duration so its predicted peak speed is ~0.6 fw/s (writes tune.json)"""
import json, importlib, numpy as np
import plan as P, predict as Q
TARGET = 0.60
PULLMIN = {k: 1.35 for k in ["s04_pull", "s08_brown", "s12_three", "s17_both", "s22_same", "s24_trick", "s28_white", "s30_invents", "s32_end"]}
PULLMIN["s28_white"] = 0.9; PULLMIN.update({"s26_16m": 1.2, "s29_never": 1.75, "s04_pull": 1.6, "s24_trick": 1.7, "s32_end": 1.9}); PULLMIN["s12_three"] = 0.9; PULLMIN["s22_same"] = 1.0; PULLMIN["s30_invents"] = 1.1
def shot_peak(s):
    rows = []
    fps = 30.0
    for f in range(s["fa"] + 1, s["fb"]):
        e0, g0, L0 = P.cam_at(f - 1); e1, g1, L1 = P.cam_at(f)
        a0, b0 = Q.local(e0, g0, s["set"]); a1, b1 = Q.local(e1, g1, s["set"])
        p0, ok0 = Q.project(Q.SETPTS[s["set"]], a0, b0, L0); p1, ok1 = Q.project(Q.SETPTS[s["set"]], a1, b1, L1); ok = ok0 & ok1
        if ok.sum() < 12: continue
        M, _ = Q.cv2.estimateAffinePartial2D(p0[ok].astype(np.float32), p1[ok].astype(np.float32), method=Q.cv2.RANSAC, ransacReprojThreshold=2.0)
        c = np.array([Q.W_ / 2, Q.H_ / 2]); cm = M[:, :2] @ c + M[:, 2] - c
        rows.append(float(np.hypot(*cm)) / Q.W_ * fps)
    return max(rows)
T = {}
for s in P.S:
    if len(s["keys"]) != 2: continue
    dr = s["drift"]; s["drift"] = 0.0
    T0 = s["keys"][1][0] - s["a"]
    for it in range(4):
        v = shot_peak(s)
        Tn = T0 * v / TARGET
        Tn = max(PULLMIN.get(s["id"], 0.6), min(Tn, (s["b"] - s["a"]) - 0.5))
        s["keys"][1] = (s["a"] + Tn, s["keys"][1][1]); T0 = Tn
    s["drift"] = dr
    T[s["id"]] = round(T0, 3)
    print(s["id"], "T %.2f of %.2f  peak %.2f" % (T0, s["b"] - s["a"], shot_peak(s)))
json.dump(T, open("tune.json", "w"), indent=1)

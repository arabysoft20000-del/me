"""Predict the kit camera gate and the face-in-frame margins from plan.py alone (no render).
Projects sample points of each set through the planned camera, then measures them the way quad-kit/tools/camera_measure.py
measures a video (12 fps, similarity fit with RANSAC, centre speed in fw/s, zoom %/s). python3 predict.py [--shots]"""
import math, sys, random
import numpy as np, cv2
import plan as P

W_, H_ = 240, 426
rng = random.Random(3)


def room_pts(b, extra=()):
    pts = []
    for _ in range(900):
        pts.append((rng.uniform(b["x0"], b["x1"]), rng.uniform(-3.0, b["y1"]), 0.0))
    for _ in range(700):
        pts.append((rng.uniform(b["x0"], b["x1"]), b["y1"], rng.uniform(0, b["h"])))
    for x in (b["x0"], b["x1"]):
        for _ in range(350):
            pts.append((x, rng.uniform(-3.0, b["y1"]), rng.uniform(0, b["h"])))
    for (cx, cy, z0, z1, r) in extra:
        for _ in range(120):
            a = rng.uniform(0, 2 * math.pi); pts.append((cx + r * math.cos(a), cy + r * math.sin(a) * 0.5, rng.uniform(z0, z1)))
    return np.array(pts)


def actor_list(set_):
    import plan as P
    if set_ == "room": return [("host", P.HOST_ROOM)]
    if set_ == "shop": return [("painter", P.PAINTER)]
    if set_ == "eye": return [("host", P.HOST_EYE)]
    if set_ == "lab": return [("mech", P.MECH), ("boss", P.BOSS)]
    if set_ == "out": return [("host", P.HOST_OUT)]


def bean_extra(set_):
    return [(p[0], p[1], 0.0, P.BEAN_H * P.CAST[n]["scale"], 0.3) for n, p in actor_list(set_)]


SETPTS = {
    "room": room_pts(P.ROOM, [(P.PHONE["x"], P.PHONE["y"], 0.4, 2.3, 0.5)] + bean_extra("room")),
    "shop": room_pts(P.SHOP, [(0, P.BENCH["y"], 0, 0.9, 1.0), (P.EASEL[0], P.EASEL[1], 0.3, 2.0, 0.5)] + bean_extra("shop")),
    "eye": room_pts(P.EYE, [(P.PED[k][0], P.PED[k][1], 0, 1.5, 0.25) for k in P.PED] + [(P.BRAIN[0], P.BRAIN[1], P.BRAIN[2] - 0.7, P.BRAIN[2] + 0.7, 0.7)] + bean_extra("eye")),
    "lab": room_pts(P.LAB, [(0, P.LBENCH["y"], 0, 1.4, 1.2)] + bean_extra("lab")),
}
op = []
for _ in range(1500): op.append((rng.uniform(-15, 15), rng.uniform(-4, 30), 0.0))
for _ in range(500): op.append((rng.uniform(-12, 12), rng.uniform(8, 25), rng.uniform(0, 7)))
for _ in range(300): op.append((rng.uniform(-150, 150), 300.0, rng.uniform(5, 60)))
SETPTS["out"] = np.array(op + [(P.OUT_TABLE[0] + rng.uniform(-.5, .5), P.OUT_TABLE[1] + rng.uniform(-.3, .3), rng.uniform(0, .9)) for _ in range(200)])


def basis(eye, tgt):
    f = np.array(tgt) - np.array(eye); f /= np.linalg.norm(f)
    r = np.cross(f, [0, 0, 1.0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    return f, r, u


def project(pts, eye, tgt, lens):
    f, r, u = basis(eye, tgt); d = pts - np.array(eye)
    z = d @ f; x = d @ r; y = d @ u
    foc = H_ / 2 / math.tan(P.vfov(lens) / 2)
    ok = z > 0.2
    xi = W_ / 2 + foc * x / np.maximum(z, 1e-3); yi = H_ / 2 - foc * y / np.maximum(z, 1e-3)
    ok &= (xi > 2) & (xi < W_ - 2) & (yi > 2) & (yi < H_ - 2)
    return np.stack([xi, yi], 1), ok


def local(eye, tgt, set_):
    ox, oy = P.SETS[set_]; return (eye[0] - ox, eye[1] - oy, eye[2]), (tgt[0] - ox, tgt[1] - oy, tgt[2])


def measure(fps=12.0):
    rows = []; t = 1 / fps
    cuts = [s["a"] for s in P.S[1:]]
    while t < P.DURATION - 1 / fps:
        f0 = int(round((t - 1 / fps) * 30)); f1 = int(round(t * 30))
        s0, s1 = P.shot_at(f0), P.shot_at(f1)
        if s0 is not s1 or any(abs(t - c) <= 2.5 / fps for c in cuts): t += 1 / fps; continue
        e0, g0, L0 = P.cam_at(f0); e1, g1, L1 = P.cam_at(f1)
        pts = SETPTS[s1["set"]]
        a0, b0 = local(e0, g0, s1["set"]); a1, b1 = local(e1, g1, s1["set"])
        p0, ok0 = project(pts, a0, b0, L0); p1, ok1 = project(pts, a1, b1, L1)
        ok = ok0 & ok1
        if ok.sum() < 12: t += 1 / fps; continue
        M, inl = cv2.estimateAffinePartial2D(p0[ok].astype(np.float32), p1[ok].astype(np.float32), method=cv2.RANSAC, ransacReprojThreshold=2.0)
        sc = math.hypot(M[0, 0], M[1, 0]); c = np.array([W_ / 2, H_ / 2]); cm = M[:, :2] @ c + M[:, 2] - c
        rows.append(dict(t=t, shot=s1["id"], speed=float(np.hypot(*cm)) / W_ * fps, zoom=(sc ** fps - 1) * 100))
        t += 1 / fps
    return rows


def faces():
    bad = []
    for f in range(0, P.NFRAMES, 2):
        s = P.shot_at(f); e, g, L = P.cam_at(f); e, g = local(e, g, s["set"])
        for n, a in actor_list(s["set"]):
            if n not in s["cast"]: continue
            sc = P.CAST[n]["scale"]
            pts = np.array([[a[0], a[1], 1.165 * sc], [a[0] - 0.29 * sc, a[1], 1.165 * sc], [a[0] + 0.29 * sc, a[1], 1.165 * sc],
                            [a[0], a[1], 1.5 * sc], [a[0], a[1], 1.0 * sc]])
            f_, r, u = basis(e, g); d = pts - np.array(e); z = d @ f_
            if (z <= 0.2).any(): continue
            foc = H_ / 2 / math.tan(P.vfov(L) / 2)
            xi = (W_ / 2 + foc * (d @ r) / z) / W_; yi = (H_ / 2 - foc * (d @ u) / z) / H_
            cx, cy = xi[0], yi[0]
            inside = 0 <= cx <= 1 and 0 <= cy <= 1
            any_in = ((xi > 0) & (xi < 1) & (yi > 0) & (yi < 1)).any()
            ok_m = (xi.min() >= 0.05) & (xi.max() <= 0.95) & (yi.min() >= 0.05) & (yi.max() <= 0.95)
            if (inside or any_in) and not ok_m:
                bad.append((f, s["id"], n, round(float(xi.min()), 2), round(float(xi.max()), 2), round(float(yi.min()), 2), round(float(yi.max()), 2)))
            if inside and cy > 0.66:
                bad.append((f, s["id"], n, "face under caption line", round(float(cy), 2)))
    return bad


if __name__ == "__main__":
    rows = measure()
    sp = np.array([r["speed"] for r in rows]); zm = np.array([r["zoom"] for r in rows])
    print("speed median %.3f (0.04-0.08)  p90 %.3f (>=0.35)  pull-out %.1f%% (16-24)  push-in %.1f%%" % (
        np.median(sp), np.percentile(sp, 90), 100 * np.mean(zm < -5), 100 * np.mean(zm > 5)))
    if "--shots" in sys.argv:
        for s in P.S:
            rr = [r for r in rows if r["shot"] == s["id"]]
            if not rr: continue
            a = np.array([r["speed"] for r in rr]); z = np.array([r["zoom"] for r in rr])
            print("%-14s n%3d med %.3f max %.3f fast%% %3.0f  pull%% %3.0f  push%% %3.0f  zmin %6.1f" % (
                s["id"], len(rr), np.median(a), a.max(), 100 * np.mean(a >= 0.35), 100 * np.mean(z < -5), 100 * np.mean(z > 5), z.min()))
    b = faces()
    print("face issues:", len(b))
    for x in b[:60]: print(" ", x)

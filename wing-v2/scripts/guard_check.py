#!/usr/bin/env python3
"""Pre-render quality guard: decision step.

Checks NEW renders against telemetry and REF renders (CIEDE2000 bean colour),
writes report.json, then calls guard_sheet.make_sheet for the contact sheet.
"""
import argparse
import json
import math
import os
import re
import sys

import numpy as np
from PIL import Image

FRAME_RE = re.compile(r"^f(\d{4})\.png$")
PATCH = 9
BEAN_MIN_H = 90


def discover_frames(d):
    out = []
    for name in os.listdir(d):
        m = FRAME_RE.match(name)
        if m:
            out.append(int(m.group(1)))
    return sorted(out)


def load_tele(path):
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh) or {}
    new = {int(k): v for k, v in (data.get("new") or {}).items()}
    ref = {int(k): v for k, v in (data.get("ref") or {}).items()}
    return new, ref


def srgb_to_lab(rgb):
    """rgb: iterable of 3 values 0..255 -> (L, a, b), D65 white."""
    c = np.asarray(rgb, dtype=np.float64) / 255.0
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375],
                  [0.2126729, 0.7151522, 0.0721750],
                  [0.0193339, 0.1191920, 0.9503041]])
    xyz = M @ lin / np.array([0.95047, 1.0, 1.08883])

    def f(t):
        return np.where(t > 0.008856, np.cbrt(t), 7.787 * t + 16.0 / 116.0)

    fx, fy, fz = f(xyz)
    return 116.0 * fy - 16.0, 500.0 * (fx - fy), 200.0 * (fy - fz)


def cie_de2000(lab1, lab2):
    """CIEDE2000 colour difference (Sharma et al. 2005), kL=kC=kH=1."""
    L1, a1, b1 = lab1
    L2, a2, b2 = lab2
    C1 = math.hypot(a1, b1)
    C2 = math.hypot(a2, b2)
    Cbar = (C1 + C2) / 2.0
    G = 0.5 * (1.0 - math.sqrt(Cbar ** 7 / (Cbar ** 7 + 25.0 ** 7)))
    a1p = (1.0 + G) * a1
    a2p = (1.0 + G) * a2
    C1p = math.hypot(a1p, b1)
    C2p = math.hypot(a2p, b2)

    def hue(bb, ap):
        if bb == 0 and ap == 0:
            return 0.0
        h = math.degrees(math.atan2(bb, ap))
        return h + 360.0 if h < 0 else h

    h1p = hue(b1, a1p)
    h2p = hue(b2, a2p)
    dLp = L2 - L1
    dCp = C2p - C1p
    if C1p * C2p == 0:
        dhp = 0.0
    else:
        dhp = h2p - h1p
        if dhp > 180.0:
            dhp -= 360.0
        elif dhp < -180.0:
            dhp += 360.0
    dHp = 2.0 * math.sqrt(C1p * C2p) * math.sin(math.radians(dhp / 2.0))

    Lbarp = (L1 + L2) / 2.0
    Cbarp = (C1p + C2p) / 2.0
    if C1p * C2p == 0:
        hbarp = h1p + h2p
    elif abs(h1p - h2p) <= 180.0:
        hbarp = (h1p + h2p) / 2.0
    elif h1p + h2p < 360.0:
        hbarp = (h1p + h2p + 360.0) / 2.0
    else:
        hbarp = (h1p + h2p - 360.0) / 2.0

    hr = math.radians(hbarp)
    T = (1.0 - 0.17 * math.cos(hr - math.radians(30))
         + 0.24 * math.cos(2 * hr)
         + 0.32 * math.cos(3 * hr + math.radians(6))
         - 0.20 * math.cos(4 * hr - math.radians(63)))
    dTheta = 30.0 * math.exp(-(((hbarp - 275.0) / 25.0) ** 2))
    RC = 2.0 * math.sqrt(Cbarp ** 7 / (Cbarp ** 7 + 25.0 ** 7))
    SL = 1.0 + 0.015 * (Lbarp - 50.0) ** 2 / math.sqrt(20.0 + (Lbarp - 50.0) ** 2)
    SC = 1.0 + 0.045 * Cbarp
    SH = 1.0 + 0.015 * Cbarp * T
    RT = -math.sin(math.radians(2.0 * dTheta)) * RC
    return math.sqrt((dLp / SL) ** 2 + (dCp / SC) ** 2 + (dHp / SH) ** 2
                     + RT * (dCp / SC) * (dHp / SH))


def patch_median(img, x, y):
    """img: HxWx3 uint8 array; 9x9 patch centred at (x, y), clamped."""
    H, W = img.shape[:2]
    h = PATCH // 2
    x0, x1 = max(0, x - h), min(W, x + h + 1)
    y0, y1 = max(0, y - h), min(H, y + h + 1)
    return np.median(img[y0:y1, x0:x1, :3].reshape(-1, 3), axis=0)


def load_rgb(path):
    with Image.open(path) as im:
        return np.asarray(im.convert("RGB"))


def main():
    ap = argparse.ArgumentParser(description="Pre-render quality guard")
    ap.add_argument("--new", required=True)
    ap.add_argument("--ref", required=True)
    ap.add_argument("--tele", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--film", required=True)
    ap.add_argument("--max-de", type=float, default=3.0)
    ap.add_argument("--min-cue-rate", type=float, default=0.2)
    ap.add_argument("--legacy", action="store_true")
    ap.add_argument("--sheet-frames", default="", help="comma list: the frames shown on quality_sheet.jpg (all checked frames still decide)")
    ap.add_argument("--voice-sec", type=float, default=0.0, help="voice length from the film's words.json (source of truth)")
    ap.add_argument("--plain", default="", help="frames rendered without any guard flag: must match NEW")
    args = ap.parse_args()

    os.makedirs(args.out, exist_ok=True)
    frames = discover_frames(args.new)
    if not frames:
        print(f"ERROR: no fNNNN.png frames in {args.new}", file=sys.stderr)
        return 1
    tele_new, tele_ref = load_tele(args.tele)

    failures = []
    de_rows = []
    skipped = "skipped (legacy)"
    frame_info = []

    # Telemetry presence
    for f in frames:
        if f not in tele_new:
            if args.legacy:
                print(f"note: no telemetry for frame {f} (legacy)")
            else:
                failures.append(f"missing NEW telemetry for frame {f}")

    # Check 2: lifts (enforced in all modes)
    for f in frames:
        t = tele_new.get(f)
        if t is None:
            continue
        if t.get("lifts", 0) != 0:
            failures.append(f"lifts={t['lifts']} in frame {f}")
            for line in t.get("liftLog", []) or []:
                failures.append(f"    lift: {line}")
    lift_ok = not any(s.startswith("lifts=") for s in failures)
    print(f"[2 lifts] {'OK' if lift_ok else 'FAIL'}: frames={len(frames)}")

    cues = voice = rate5 = None
    if args.legacy:
        for c in ("envhq", "expressions", "cues", "beans", "bean colour",
                  "blocking"):
            print(f"[{c}] {skipped}")
    else:
        # Check 1, 3
        for f in frames:
            t = tele_new.get(f)
            if t is None:
                continue
            if not t.get("envhq"):
                failures.append(f"envHQ disabled in frame {f}")
            if not (t.get("expressions") is True and t.get("directDraws", 1) == 0
                    and t.get("performers", 0) >= 1):
                failures.append(
                    f"expressions check failed in frame {f} "
                    f"(expressions={t.get('expressions')}, "
                    f"directDraws={t.get('directDraws')}, "
                    f"performers={t.get('performers')})")
        print("[1 envhq] " + ("OK" if not any("envHQ" in s for s in failures)
                             else "FAIL"))
        print("[3 expressions] " + ("OK" if not any("expressions check" in s
                                                    for s in failures)
                                    else "FAIL"))

        # Check 4: cue density
        ref_t = next((tele_new[f] for f in frames if f in tele_new), None)
        if ref_t is not None:
            cues = int(ref_t.get("cues", 0))
            voice = max(float(ref_t.get("voiceSec", 0.0)), args.voice_sec)
            need = math.ceil(voice * args.min_cue_rate * 0.95)
            rate5 = cues / voice * 5.0 if voice > 0 else 0.0
            ok = cues >= need
            if not ok:
                failures.append(f"cue density {cues} < required {need} "
                                f"(voiceSec={voice:.2f})")
            print(f"[4 cues] {'OK' if ok else 'FAIL'}: cues={cues} "
                  f"voiceSec={voice:.2f} per5s={rate5:.2f} required>={need}")
        else:
            failures.append("no NEW telemetry available for cue density")
            print("[4 cues] FAIL: no telemetry")

        # Checks 5 and 6
        de_fail = 0
        block_fail = 0
        for f in frames:
            tn = tele_new.get(f)
            tr = tele_ref.get(f)
            if tn is None:
                continue
            if tr is None:
                failures.append(f"missing REF telemetry for frame {f}")
                continue
            ref_beans = {b.get("who"): b for b in tr.get("beans", []) or []}
            imgs = None
            for b in tn.get("beans", []) or []:
                if b.get("h", 0) < BEAN_MIN_H:
                    continue
                who = b.get("who")
                rb = ref_beans.get(who)
                # a set-dressing prop in front of the face (or of the whole body) that the bare set does not have
                if b.get("faceBlockedBy") is not None and (rb is None or rb.get("faceBlockedBy") is None):
                    failures.append(f"prop blocks {who}'s face in frame {f}: {b['faceBlockedBy']}")
                    block_fail += 1
                if b.get("blockedBy") is not None:
                    ref_blocked = rb is not None and rb.get("blockedBy") is not None
                    if not ref_blocked:
                        failures.append(f"prop blocks {who} in frame {f}: "
                                        f"{b['blockedBy']}")
                        block_fail += 1
                    continue
                if rb is None or rb.get("blockedBy") is not None:
                    continue
                if imgs is None:
                    imgs = (load_rgb(os.path.join(args.new, f"f{f:04d}.png")),
                            load_rgb(os.path.join(args.ref, f"f{f:04d}.png")))
                pn = patch_median(imgs[0], int(b["x"]), int(b["y"]))
                pr = patch_median(imgs[1], int(rb["x"]), int(rb["y"]))
                de = cie_de2000(srgb_to_lab(pn), srgb_to_lab(pr))
                de_rows.append({"frame": f, "who": who, "de": round(de, 3)})
                if de > args.max_de:
                    failures.append(f"deltaE {de:.2f} > {args.max_de} for "
                                    f"{who} in frame {f}")
                    de_fail += 1
        vals = [r["de"] for r in de_rows]
        mx = max(vals) if vals else 0.0
        print(f"[5 bean colour] {'OK' if de_fail == 0 else 'FAIL'}: "
              f"probes={len(vals)} max_dE={mx:.2f} limit={args.max_de} "
              f"failures={de_fail}")
        print(f"[6 blocking] {'OK' if block_fail == 0 else 'FAIL'}: "
              f"blocked_failures={block_fail}")

    # 7. a film must not behave differently while it is measured
    if not args.legacy and args.plain and os.path.isdir(args.plain):
        for name in sorted(os.listdir(args.plain)):
            a = os.path.join(args.new, name)
            if not FRAME_RE.match(name) or not os.path.exists(a):
                continue
            d = np.abs(load_rgb(a).astype(np.int16) - load_rgb(os.path.join(args.plain, name)).astype(np.int16)).max(axis=2)
            frac = float((d > 12).mean())
            if frac > 0.002:
                failures.append(f"{name}: the guard render differs from a plain render ({frac*100:.2f}% of pixels): the film reacts to the guard")
        print("[7 guard-mode consistency] " + ("FAIL" if any("reacts to the guard" in x for x in failures) else "OK"))

    for f in frames:
        t = tele_new.get(f, {})
        frame_info.append({"frame": f, "ref": t.get("ref"),
                           "envhq": t.get("envhq"), "lifts": t.get("lifts"),
                           "expressions": t.get("expressions"),
                           "performers": t.get("performers"),
                           "directDraws": t.get("directDraws")})

    passed = not failures
    report = {"film": args.film, "pass": passed, "failures": failures,
              "deltaE": de_rows, "cues": cues, "voiceSec": voice,
              "cuesPer5s": rate5, "frames": frame_info}
    with open(os.path.join(args.out, "report.json"), "w", encoding="utf-8") as fh:
        json.dump(report, fh, indent=2)

    print(f"RESULT: {'PASS' if passed else 'FAIL'} ({len(failures)} failure(s))")
    for s in failures:
        print("  - " + s)

    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from guard_sheet import make_sheet
        sheet = [int(x) for x in args.sheet_frames.split(",") if x.strip()] if args.sheet_frames else []
        failed = sorted({int(m) for x in failures for m in re.findall(r"(?:frame |\bf)(\d+)", x)})
        if sheet and not [f for f in sheet if f in frames]:
            print("WARNING: --sheet-frames matched no checked frame; the sheet shows all frames", file=sys.stderr)
        sheet = sorted(set([f for f in sheet if f in frames] + [f for f in failed if f in frames])) or frames
        make_sheet(args.out, args.film, passed, sheet, args.new, args.ref,
                   tele_new, de_rows, args.max_de)
    except Exception as e:  # noqa: BLE001
        print(f"WARNING: sheet generation failed: {e}", file=sys.stderr)

    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())

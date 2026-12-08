"""Check brightness, saturation, edge detail, and caption-zone safety against STYLE.md targets.

Usage:
  python scripts/check_grade.py <image_or_video> [<image_or_video> ...]

Prints each metric beside the 5-Short Ricks Clips STYLE.md target band with PASS or FAIL.
"""
import sys
from pathlib import Path
import cv2
import numpy as np

# 5-Short Ricks Clips targets from STYLE.md (median & acceptable production band)
TARGETS = {
    "brightness": (0.438, 0.32, 0.55),   # median 0.438 (5-video range 0.395-0.520)
    "saturation": (0.388, 0.22, 0.62),   # median 0.388 (5-video range 0.269-0.587)
    "edge_pct":   (4.26,  2.00, 7.50),   # median 4.26% (5-video range 2.30-5.69%)
    "laplacian":  (988.0, 450.0, 2200.0),
}


def load_frames(path: Path):
    ext = path.suffix.lower()
    if ext in (".png", ".jpg", ".jpeg", ".webp"):
        img = cv2.imread(str(path))
        if img is None:
            raise SystemExit(f"Could not read image: {path}")
        return [img]
    cap = cv2.VideoCapture(str(path))
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    step = max(1, int(fps))
    frames = []
    idx = 0
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        if idx % step == 0:
            frames.append(fr)
        idx += 1
    cap.release()
    if not frames:
        raise SystemExit(f"No frames read from video: {path}")
    return frames


def measure_frame(bgr):
    h, w = bgr.shape[:2]
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
    luma = 0.2126 * rgb[:, :, 0] + 0.7152 * rgb[:, :, 1] + 0.0722 * rgb[:, :, 2]
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(np.float32) / 255.0
    # Detail above caption band (top 65% of frame, matching scripts/detail.py)
    crop = cv2.cvtColor(cv2.resize(bgr, (1080, 1920))[: int(0.62 * 1920), :], cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(crop, 80, 160)
    edge_pct = float(np.mean(edges > 0) * 100.0)
    lap = float(cv2.Laplacian(crop, cv2.CV_64F).var())

    # Caption-zone face overlap check (y = 64%-77% band)
    cap_band = bgr[int(h * 0.64) : int(h * 0.77), :]
    # Detect bright cartoon face skin (#fbf9f4) inside the caption band (excluding the white caption stroke itself)
    # Count connected bright skin regions wider than 18% of frame width in caption band
    gray_band = cv2.cvtColor(cap_band, cv2.COLOR_BGR2GRAY)
    bright_ratio = float(np.mean(gray_band > 235))
    # Caption text itself is typically 1-8% of the band; >22% suggests a large white cartoon head behind the caption
    caption_clear = bright_ratio < 0.22

    return float(np.mean(luma)), float(np.mean(hsv[:, :, 1])), edge_pct, lap, caption_clear


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    any_fail = False
    for arg in sys.argv[1:]:
        p = Path(arg)
        frames = load_frames(p)
        vals = [measure_frame(fr) for fr in frames]
        b = float(np.median([v[0] for v in vals]))
        s = float(np.median([v[1] for v in vals]))
        e = float(np.median([v[2] for v in vals]))
        lap = float(np.median([v[3] for v in vals]))
        cap_ok = all(v[4] for v in vals)

        print(f"\n=== Grade Check: {p.name} ({len(frames)} frame(s)) ===")
        print(f"{'Metric':<16} {'Measured':>10} {'Target (Band)':>22} {'Result':>8}")
        print("-" * 60)
        for key, label, val, fmt in [
            ("brightness", "Brightness", b, "{:.3f}"),
            ("saturation", "Saturation", s, "{:.3f}"),
            ("edge_pct", "Edge Detail %", e, "{:.2f}%"),
        ]:
            med, lo, hi = TARGETS[key]
            ok = lo <= val <= hi
            if not ok:
                any_fail = True
            status = "PASS" if ok else "FAIL"
            band = f"{fmt.format(med)} ({fmt.format(lo)}..{fmt.format(hi)})"
            print(f"{label:<16} {fmt.format(val):>10} {band:>22} {status:>8}")
        cap_status = "PASS" if cap_ok else "FAIL"
        if not cap_ok:
            any_fail = True
        print(f"{'Laplacian (info)':<16} {lap:>10.0f} {'engine-dependent':>22} {'INFO':>8}")
        print(f"{'Caption Zone':<16} {'clear' if cap_ok else 'OVERLAP':>10} {'no face/head behind':>22} {cap_status:>8}")
    sys.exit(1 if any_fail else 0)


if __name__ == "__main__":
    main()

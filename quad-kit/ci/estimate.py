"""Summarise smoke-test timings and estimate a full 60 s short (1800 frames @ 30 fps, 1080x1920) on CPU runners."""
import json, os, sys, glob
D = sys.argv[1]
t = json.load(open(os.path.join(D, "timing.json")))
lines = ["## quad-kit smoke test", "",
         f"Blender {t['blender']}, device {t['device']}, view **{t['view']}**, {t['fps']} fps, threads {t['threads']}", "",
         f"Smoke: {len(t['frames'])} frames at {t['res'][0]}x{t['res'][1]} (pct {t['pct']}), {t['spp']} spp: "
         f"**{t['s_per_frame_mean']} s/frame** mean (median {t['s_per_frame_median']}), setup {t['setup_s']} s", ""]
N = 60 * 30
lines += ["| full-res frame (1080x1920) | s/frame | 1800 frames serial | 20 parallel slices | 40 parallel slices |", "|---|---|---|---|---|"]
for p in sorted(glob.glob(os.path.join(D, "full_*", "timing_still.json"))):
    s = json.load(open(p)); spf = s["render_total_s"]
    ser = N * spf / 3600; setup = (s["setup_s"] + 90) / 3600     # + ~90 s Blender download/install per job
    lines.append(f"| {s['spp']} spp | {spf:.1f} | {ser:.1f} h | {ser / 20 + setup:.2f} h | {ser / 40 + setup:.2f} h |")
lines += ["", "Estimate = measured single full-res frame x 1800; slices add per-job setup (+~90 s install). "
          "GitHub caps concurrent jobs (20 on Free) and each job at 6 h."]
md = "\n".join(lines); print(md)
open(os.path.join(D, "summary.md"), "w").write(md)
if os.environ.get("GITHUB_STEP_SUMMARY"): open(os.environ["GITHUB_STEP_SUMMARY"], "a").write(md + "\n")

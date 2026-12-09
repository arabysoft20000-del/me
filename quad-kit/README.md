# quad-kit (branch only, not merged)

Mr Quad's free **Cartoon Shorts Kit** imported for study and tooling. Commit 1 on this branch is the kit **as-is**;
later commits adapt it to our channel rules. Nothing here is channel content.

**Do not use the Salted Cows characters, story or art for any short.** `rick-style-short/kit/rick-match/stories/01-salted-cows/`
is reference code only, left at its original 24 fps timing (only paths, fonts and tone mapping were changed there).

## What was adapted (rick-style-short/)
| Rule | Change |
|---|---|
| Paths | `C:\cartoon-kit` / `C:/cartoon-kit` -> `/opt/cartoon-kit` (CI symlinks it); `set_root.py` re-points either form; Windows fonts -> `/opt/cartoon-kit/fonts/` linked to Liberation/DejaVu by `kit/fonts/setup_fonts.sh` |
| 30 fps | `kit/kit_config.py` (`FPS=30`, `F(n)` = 24-fps count x1.25, `frame_of(s,T0)` = `round((s-T0)*30)+1`); `kit2/anim2.py` FPS 30 + ease ramps 8/9/6 -> 10/11/8 f; `kit2/build2.py` demo timings x1.25, `render.fps=30`; `rig/lipsync.py`, `rig/toonrig.py` default fps 30; `motion_check.py` default fps 30, accel/jerk floors scaled to the same per-frame kick (15 fw/s^2, 234 fw/s^3), 1 s plot ticks; `camera_measure.py` cut-spread sampled at source fps (`--spread-fps`, default 30); SKILL.md + references: every frame count x1.25 (rounded), "24 fps" -> "30 fps", beat clock `*30` |
| Tone mapping | AgX -> **"ACES 1.3"** view, look None (Blender 5.3 ships "ACES 1.3" and "ACES 2.0" views; 1.3 matches three.js ACESFilmic). `kit_config.apply_view()` refuses AgX. Changed in `sets.render_settings`, `toon_cow`, `cow_design`, `cow_motion`, `build2` default, docs |
| Output | 1080x1920 (`kit_config.RES`, `sets.render_settings` default, `build2 --res` default) |
| Device | `kit_config.apply_device()`: GPU if present else CPU (`KIT_DEVICE=CPU`), used by `sets.render_settings` |

## Standalone gates (tools/) - run on any of our mp4s or frame folders
```
python quad-kit/tools/camera_measure.py VIDEO.mp4 cam.json && python quad-kit/tools/camera_gate.py cam.json
python quad-kit/tools/motion_check.py VIDEO.mp4|FRAMES_DIR [--plot --csv]     # fps read from the mp4
python quad-kit/tools/shimmer.py FRAMES_DIR|VIDEO.mp4                         # skips triplets at cuts
```
Deps: numpy, pillow, opencv-python, ffmpeg. Notes: motion_check is meant per section (cuts show up as ACCEL/HARD-START flags);
shimmer on an 8-bit h264 mp4 has a codec floor (~4 levels = 15.7) far above the 5.0 limit, so gate shimmer on PNG frames.
Rick targets (kit `rick_summary.json`): speed median 0.04-0.08 fw/s (Rick 0.065), p90 >= 0.35, pull-out 16-24% of the time.

## CI
`.github/workflows/quad-kit-smoke.yml` (push to `quad-kit` or dispatch): Blender 5.3.1 Linux, CPU Cycles, neutral test set
(kit sky/sun/bounce/ground + one flat sign card with shadow), 30 frames @ pct 25, gates, full-res timing, artifact `quad-kit-smoke`.

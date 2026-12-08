# 0003 — Pacing = Ricks Clips data: 33-Short shot lengths + 10-video frame-level camera (Bible v4.0; was v3.2)

- **Date:** 2026-12-08
- **Approved by:** Araby, in chat, 2026-12-08 02:41 EET: "انا عايز بالظبط زي ما كان انت محلل 33 فيديو بتوع ريكس كليبس" · "نحن كل اللي غيرناه الشخصيات بس". Long-shot correction 2026-12-08 02:43–02:44 EET (one camera ≤ 5.0 s; over 4.0 s must move). **Merge into `main` on hold** (02:46 EET) until Araby reviews a new reference-video analysis.
- **Revision 2 (Bible v4.0), 2026-12-08:** Araby 02:57 EET: "هو اسلوبه اصلا كله بنفس الادغام ممكن انت تكون حللت غلط 33 شورت"; 03:18 EET: frame-level analysis of 10 Ricks Shorts (optical flow + cut detection), verbatim in `docs/ricks10/`. **Merge into `main` still on hold pending Araby's review.**
- **Type:** threshold change → **MAJOR, v4.0** (CC-02). Revision 1 was numbered v3.2 on the owner's instruction; revision 2 changes thresholds again and takes the CC-02 major number.

## Problem
SH-01 (`round(D×33/60)…round(D×38/60)`), SH-02 (≥ 60% under 2 s) and SH-03 (6 s cap, 10 s mechanism allowance) were rounded from pooled figures and do not match the per-Short spread of the reference channel. The owner wants pacing and camera identical to the measured data; only the characters differ.

## Evidence
`docs/ricks33/RicksClips_33_ShotAnalysis.json` (33 Shorts, 981 shots; sha256 in `src/pacing/ricks33_stats.json`). Per-Short metric, then min / p10 / p50 / p90 / max across the 33 (linear percentiles), by `scripts/ricks33_stats.py`:

| Metric | min | p10 | p50 | p90 | max |
|---|---|---|---|---|---|
| cuts/min | 19.71 | 23.47 | 31.54 | 36.20 | 37.67 |
| mean shot s | 1.59 | 1.66 | 1.90 | 2.56 | 3.04 |
| median shot s | 1.20 | 1.40 | 1.70 | 2.17 | 2.50 |
| share < 2 s | 0.294 | 0.450 | 0.568 | 0.710 | 0.750 |
| share > 3 s | 0.026 | 0.072 | 0.139 | 0.309 | 0.407 |
| share > 4 s | 0.000 | 0.025 | 0.061 | 0.169 | 0.304 |
| longest s (as logged) | 3.9 | 4.12 | 5.2 | 8.0 | 10.1 |
| shortest s | 0.3 | 0.4 | 0.6 | 0.8 | 1.1 |
| static share (inferred: camera_note has "ثابت") | 0.059 | 0.148 | 0.244 | 0.396 | 0.684 |
| wide_establish share | 0.139 | 0.204 | 0.321 | 0.461 | 0.520 |
| same move in adjacent pairs | 0.000 | 0.060 | 0.147 | 0.258 | 0.346 |

Long tail: 28 shots over 5 s and 14 over 6 s are logged, but Araby checked them: Ricks never holds one camera for 6 s. `eQR3pgMiUF0` shot 15 is logged 10.1 s from 27.6 s; at 1 fps the camera changes at ≈ 28, ≈ 29 and ≈ 32 s. The detector merged soft cuts, dissolves and big moves, so the logged longest-shot p90 (8.0 s) is not used.

## Revision 2 (v4.0): what the 10-video analysis changes
**Problem with revision 1.** The 33-short set was logged from 1 fps storyboards. It cannot see 6–9 frame dissolves (so it read 93% hard cuts) and it merges dissolves and big moves into long "shots". Its shot-length bands (mean 1.66–2.56 s) agree with the frame-level data (Spike: 30–32 camera positions, 1.88–2.00 s each) and stay. Its transition mix and long-shot tail are dropped.

**Evidence.** `src/pacing/ricks10_stats.json` (typed from `docs/ricks10/ricks10_analysis.md`; the table reproduces the stated channel means): camera event every 1.59 s (1.18–2.06); motion 71.3% of frames (54.4–95.9%); per video 6.0 dissolves of 0.25 s (0.19–0.30), 10.1 fly-throughs of 1.30 s (0.73–1.91), 4.7 hard cuts (0–11); moves per video: vertical 8.9, depth 12.2, horizontal 3.0; roll mean 14.7°, median 12.3°, max 35.3°. Spike Effect: a single-camera push-in of 6.47 s (32.30–38.77 s); "static" moments carry a 3–9% micro push.

**Exact change (supersedes the SH-03 long-shot lines and SH-10 below).**
- SH-01 / SH-02 and the SH-03 shares (over 3 s ≤ 30.9%, over 4 s ≤ 16.9%) and shortest floor: unchanged (Ricks33).
- SH-03: the 5.0 s one-camera cap and "over 4.0 s must move" are **retired**. A moving camera holds ≤ **6.5 s** (fail). Over **3 s** must move (fail). A static camera over **0.6 s** needs a **3–9%** micro push (fail if declared outside; "data missing" warning if `microPush` is absent).
- New SH-08: camera event interval D ÷ (shot starts + `camEvents`) within **1.18–2.06 s** (fail when every row declares `camEvents`, or when the declared events alone already give < 1.18 s; otherwise a "data missing" warning with the upper bound). Motion share ≥ **54%** (warning; estimate from moves when `motion` is absent).
- SH-10 rewritten: 6–9 frame dissolve is the default; hard cuts warn above **11**; dissolves outside 6–9 frames warn; the same framing `size` twice in a row warns; rows without `transition` / `size` give "data missing" warnings.
- Retired warning: runs of 3+ moving shots (Ricks moves 71% of the time).
- Camera library `src/camera/ricksCameraConfig.ts` (Araby's v2 adapted: Remotion `Easing`/`interpolate` kept since the engine renders three.js inside Remotion; roll applied after `lookAt` via `rotateZ`; explicit `fovPunchDeg` replaces the `=== CAMERA_PRESETS.portalFlyThrough` identity check). No film uses it yet.

**Code (CC-05, same branch).** `src/pacing/ricks10_stats.json` (new), `docs/ricks10/*` (verbatim sources), `src/pacing/framing_guard.ts`, `scripts/test_framing_guard.ts`, `scripts/framing_check.mjs` (reads the new optional fields from `SHOT_LIST` objects), `scripts/ricks33_stats.py` + `src/pacing/ricks33_stats.json` (policy keys `one_camera_max` / `move_required_over` removed), `src/camera/ricksCameraConfig.ts`, `scripts/test_ricks_camera.ts`.

**Impact (read-only runs, films unchanged).** milk, lawyer and silence still fail only SH-01 (cuts/min and mean shot, as in revision 1). No new failures: their shot lists carry none of the new fields, so SH-08, motion, transition and size checks report "data missing" warnings. Estimated from moves: event interval ≤ 1.60 / 1.39 / 1.60 s, motion ≈ 83% / 72% / 83%.

## Revision 1 (v3.2) — kept for history; SH-03 long-shot lines and SH-10 superseded above

## Exact change
- SH-01: cuts/min 23.47–36.20 (N = ceil(D×23.47/60)…floor(D×36.20/60)), target round(D×31.54/60); mean shot 1.66–2.56 s; median ≤ 2.17 s.
- SH-02: share under 2 s ≥ 0.4497 (need ceil(0.4497×N)).
- SH-03: share over 3 s ≤ 0.3093; over 4 s ≤ 0.1688; one camera ≤ 5.0 s, no exceptions (mechanism allowance retired); over 4.0 s needs a camera move; over 3 s needs a camera move (unchanged); shortest ≥ 0.3 s fail, < 0.4 s warn.
- Beat rule unchanged (single-shot beat > 4 s must move; multi-shot beat > 4 s ≥ 2 angles; > 7 s fails). With the 5.0 s cap, a beat over 5 s is always several angles.
- Warnings now use the data p10…p90: static 14.8–39.6%, wide ≤ 46.1%, same move adjacent ≤ 25.8%; 3+ moving run and undeclared moves unchanged.

## Code (CC-05, same branch)
`scripts/ricks33_stats.py` (+ `--check`), `src/pacing/ricks33_stats.json`, `docs/ricks33/RicksClips_33_ShotAnalysis.json`, `src/pacing/framing_guard.ts`, `scripts/test_framing_guard.ts`, `scripts/framing_check.mjs` (prints the new stats; reads `SHOT_LIST` for older films that do not export `SHOT_STARTS`, read-only).

## Impact on Shorts
Read-only reports (films not changed): milk, lawyer and silence all cut faster than the Ricks p90 and now fail SH-01 (cuts/min and mean shot). `milk-render.yml` and the render template run `framing_check.mjs`, so a re-render of milk would stop at the framing guard once this is on `main`.

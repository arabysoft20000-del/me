# 0003 — Pacing = the Ricks Clips 33-Short data (SH-01…SH-03, Bible v3.2)

- **Date:** 2026-12-08
- **Approved by:** Araby, in chat, 2026-12-08 02:41 EET: "انا عايز بالظبط زي ما كان انت محلل 33 فيديو بتوع ريكس كليبس" · "نحن كل اللي غيرناه الشخصيات بس". Long-shot correction 2026-12-08 02:43–02:44 EET (one camera ≤ 5.0 s; over 4.0 s must move). **Merge into `main` on hold** (02:46 EET) until Araby reviews a new reference-video analysis.
- **Type:** threshold change. Numbered v3.2 as instructed by the owner; by CC-02 a threshold change would normally be MAJOR (v4.0). Flagged for Araby.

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

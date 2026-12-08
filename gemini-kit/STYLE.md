# STYLE.md — Ricks Clips Production Bible (All 5 Shorts)

Measured across all 5 Ricks Clips reference Shorts (`measure.py`, `listen.py`, `detail.py`, `compare.py`):

- `VS1Z_Q-Klt8` — **The Ancient Jar That Warned an Empire** (64.9s, 36,182,696 views, edge detail 5.69%, Laplacian 967)
- `7xS87iActkU` — **Why Perfect Railroads Don't Work** (65.2s, 33,411,709 views, edge detail 4.38%, Laplacian 988)
- `0m6G8pDtzNs` — **The Job Nobody Wants in Japan** (60.6s, 19,467,994 views, edge detail 2.30%, Laplacian 835)
- `Mz72MuPgnGY` — **Why Sailors Carried Storm Oil** (64.6s, 17,713,874 views, edge detail 3.15%, Laplacian 1448)
- `aD73kaL_PtY` — **The Instinct That Makes You Crash** (59.5s, 13,803,544 views, edge detail 4.26%, Laplacian 1008)

## 1. Measured Style Targets (Median & Range Across All 5 Shorts)

| Metric | Median | Range (5 Shorts) | Status |
|---|---|---|---|
| Duration | **64.6s** | 59.5–65.2s | STEADY |
| Cuts / min | **18.6** | 5.5–21.2 | VARIES |
| Mean shot length | **3.08s** | 2.70–9.32s | VARIES |
| Median shot length | **2.35s** | 1.30–3.97s | VARIES |
| Seconds between camera events | **3.08s** | 2.70–9.32s | VARIES |
| Cuts on word start | **76.2%** | 66.7–100.0% | STEADY |
| Camera moving share | **100.0%** | 100.0–100.0% | STEADY |
| Camera push/pull rate | **6.0%/s** | 3.1–17.6%/s | VARIES |
| Brightness (luma mean) | **0.438** | 0.395–0.520 | STEADY |
| Black level | **0.146** | 0.084–0.153 | STEADY |
| White level | **0.811** | 0.788–0.931 | STEADY |
| Saturation | **0.388** | 0.269–0.587 | VARIES |
| Edge detail (`detail.py`) | **4.26%** | 2.30–5.69% | STEADY |
| Laplacian sharpness (`detail.py`) | **988** | 835–1448 | STEADY |
| Text on screen (% frames) | **99.6%** | 99.6–100.0% | STEADY |
| Caption words per card | **1** | 1–1 | STEADY |
| Caption hold | **0.25s** | 0.25–0.25s | STEADY |
| Caption vertical position (y) | **70.5%** | 70.5–70.5% | STEADY |
| Caption height (% of frame) | **4.42%** | 4.37–4.47% | STEADY |
| Caption lead vs voice | **-0.03s** | -0.03–-0.02s | STEADY |
| Reference English WPM (while talking) | **224 wpm** | 208–232 wpm | STEADY |
| Talking share of runtime | **98.0%** | 96.3–99.0% | STEADY |
| Loudness (integrated) | **-14.1 LUFS** | -14.1–-14.0 LUFS | STEADY |
| True peak | **-2.1 dBFS** | -2.2–-2.1 dBFS | STEADY |
| Music presence (heard) | **100.0%** | 93.1–100.0% | STEADY |
| Music bed level vs voice | **-21.4 dB** | -22.8–-18.8 dB | STEADY |
| Confident added SFX hits | **4** | 0–12 | VARIES |

## 2. Narration Targets for User's Arabic Voice (Speech Override)

Keep every picture, camera, lighting, caption, and mix target above from Ricks Clips, and set narration targets for your Arabic voice:
- **Speaking rate:** ~**152 WPM** (Arabic natural pace, vs Ricks Clips' 224 WPM English)
- **Script length:** **145–160 words**
- **Target runtime:** **55–67 seconds** (matching Ricks Clips' 59.5–65.2 s Short window)
- **Timing rule:** Every shot boundary (`a`, `b`), camera join, and SFX cue is timed to `words.json` (`at('الكلمة')`), never raw seconds.
- **Captions:** 1 word at a time, `0.25s` hold, `y = 70.5%`, `4.42%` frame height, `#FAF9F9` with heavy `#090507` outline, leading voice by `0.03s`, **Cairo Black** font (RTL), never overlapping faces or key props.

## 3. Camera System Rules (Derived from All 5 Camera Logs)

- **Seconds between camera events:** **3.08s** median (range 2.70–9.32s) — alternating rapid 0.4–1.5s hook/turn beats with 4–13s gliding story takes.
- **Share of time camera is moving:** **100.0%** (range 100.0–100.0%) — the camera is *never* locked off; every frame carries handheld push/pull or gimbal drift.
- **Cut / join / dissolve split:** **33.3%** smooth transitions/camera joins/dissolves (range 20.0–76.5%) vs **66.7%** hard/jump/new cuts (range 23.5–80.0%).
- **Dissolve / transition length:** **6 frames** median (range **3–10 frames** at 30 fps; default `D = 9/30` s for place changes, `blend = 0.85s` for `joinAt()` camera flights).
- **Handheld shake amount & frequency:** Continuous dual-frequency aim/roll micro-wobble at **2.2–2.4 Hz** primary + **4.7–5.5 Hz** harmonic (`0.6%` horizontal/vertical frame jitter, `±0.3°–0.6°` roll), plus steady **6.0%/s** push/pull rate (range 3.1–17.6%/s).
- **Hook shot (0–3 s):** Opens immediately in motion (`push in` or `handheld push/pull`, first camera event at median `1.30s`), framing the central bizarre prop/action right at `0.0s`.
- **End shot:** Holds or glides smoothly (`handheld push/pull`, `pull out`, or `snap zoom`) for `0.6–8.0s` right to the final word + `0.45s` tail.

### Engine Camera Presets (`src/engine/camera.ts`)
Every move type in the 5 logs is exposed as a 1-line preset in `CAM_PRESETS`:
`hookPushIn`, `pushIn`, `pullOut`, `glideRoom`, `orbit`, `craneUp`, `craneDown`, `whipPan`, `flyThrough`, `handheldDrift`, `snapZoom`, `endPullBack`.

## 4. Shot-by-Shot Camera Logs (All 5 Reference Shorts)

### VS1Z_Q-Klt8 — The Ancient Jar That Warned an Empire (64.9s, 18 shots)

| # | Start | Length | Move Type | Speed | Lens Feel | Roll | Join to Next |
|---|---|---|---|---|---|---|---|
| 1 | 0.00s | 0.83s | push in | ~6.5%/s | wide (estab/3D) | ±0.15° gimbal | dissolve / cam join (6f) |
| 2 | 0.83s | 2.23s | handheld push/pull | ~6.5%/s | tight (MCU/CU) | ±0.4°–0.7° handheld | hard cut (1f) |
| 3 | 3.07s | 0.37s | too short | steady | wide (estab/3D) | ±0.15° gimbal | dissolve / cam join (4f) |
| 4 | 3.43s | 0.50s | too short | steady | wide (estab/3D) | ±0.15° gimbal | dissolve / cam join (3f) |
| 5 | 3.93s | 0.90s | handheld push/pull | ~6.5%/s | tight (MCU/CU) | ±0.4°–0.7° handheld | hard cut (2f) |
| 6 | 4.83s | 13.00s | handheld push/pull | ~6.5%/s | wide (estab/3D) | ±0.4°–0.7° handheld | dissolve / cam join (3f) |
| 7 | 17.83s | 9.03s | handheld push/pull | ~6.5%/s | wide (estab/3D) | ±0.4°–0.7° handheld | dissolve / cam join (4f) |
| 8 | 26.87s | 2.83s | pull out | ~6.5%/s | tight (MCU/CU) | ±0.15° gimbal | dissolve / cam join (7f) |
| 9 | 29.70s | 2.10s | push in | ~6.5%/s | medium | ±0.15° gimbal | dissolve / cam join (8f) |
| 10 | 31.80s | 1.33s | push in | ~6.5%/s | wide (estab/3D) | ±0.15° gimbal | dissolve / cam join (8f) |
| 11 | 33.13s | 7.40s | handheld push/pull | ~6.5%/s | medium | ±0.4°–0.7° handheld | dissolve / cam join (6f) |
| 12 | 40.53s | 1.37s | handheld push/pull | ~6.5%/s | wide (estab/3D) | ±0.4°–0.7° handheld | jump cut (1f) |
| 13 | 41.90s | 1.67s | snap zoom | fast snap | tight (snap) | ±0.8° punch | dissolve / cam join (6f) |
| 14 | 43.57s | 2.53s | push in | ~6.5%/s | wide (estab/3D) | ±0.15° gimbal | dissolve / cam join (7f) |
| 15 | 46.10s | 1.33s | handheld push/pull | ~6.5%/s | wide (estab/3D) | ±0.4°–0.7° handheld | dissolve / cam join (4f) |
| 16 | 47.43s | 7.90s | handheld push/pull | ~6.5%/s | wide (estab/3D) | ±0.4°–0.7° handheld | jump cut (1f) |
| 17 | 55.33s | 3.07s | pull out | ~6.5%/s | medium | ±0.15° gimbal | dissolve / cam join (5f) |
| 18 | 58.40s | 6.50s | handheld push/pull | ~6.5%/s | wide (estab/3D) | ±0.4°–0.7° handheld | end |

### 7xS87iActkU — Why Perfect Railroads Don't Work (65.2s, 7 shots)

| # | Start | Length | Move Type | Speed | Lens Feel | Roll | Join to Next |
|---|---|---|---|---|---|---|---|
| 1 | 0.00s | 3.73s | handheld push/pull | ~6.0%/s | medium | ±0.4°–0.7° handheld | hard cut (1f) |
| 2 | 3.73s | 7.93s | handheld push/pull | ~6.0%/s | wide (estab/3D) | ±0.4°–0.7° handheld | dissolve / cam join (8f) |
| 3 | 11.67s | 32.37s | handheld push/pull | ~6.0%/s | medium | ±0.4°–0.7° handheld | hard cut (1f) |
| 4 | 44.03s | 3.97s | handheld push/pull | ~6.0%/s | tight (MCU/CU) | ±0.4°–0.7° handheld | dissolve / cam join (8f) |
| 5 | 48.00s | 16.23s | handheld push/pull | ~6.0%/s | wide (estab/3D) | ±0.4°–0.7° handheld | hard cut (1f) |
| 6 | 64.23s | 0.23s | too short | steady | wide (estab/3D) | ±0.15° gimbal | hard cut (1f) |
| 7 | 64.47s | 0.76s | snap zoom | fast snap | tight (snap) | ±0.8° punch | end |

### 0m6G8pDtzNs — The Job Nobody Wants in Japan (60.6s, 22 shots)

| # | Start | Length | Move Type | Speed | Lens Feel | Roll | Join to Next |
|---|---|---|---|---|---|---|---|
| 1 | 0.00s | 0.13s | too short | steady | wide (estab/3D) | ±0.15° gimbal | dissolve / cam join (4f) |
| 2 | 0.13s | 1.07s | handheld push/pull | ~17.6%/s | wide (estab/3D) | ±0.4°–0.7° handheld | hard cut (1f) |
| 3 | 1.20s | 0.10s | too short | steady | wide (estab/3D) | ±0.15° gimbal | hard cut (1f) |
| 4 | 1.30s | 0.83s | handheld | steady | tight (MCU/CU) | ±0.4°–0.7° handheld | jump cut (1f) |
| 5 | 2.13s | 2.50s | handheld push/pull | ~17.6%/s | medium | ±0.4°–0.7° handheld | dissolve / cam join (5f) |
| 6 | 4.63s | 9.17s | handheld push/pull | ~17.6%/s | medium | ±0.4°–0.7° handheld | dissolve / cam join (6f) |
| 7 | 13.80s | 2.33s | push in | ~17.6%/s | tight (MCU/CU) | ±0.15° gimbal | dissolve / cam join (6f) |
| 8 | 16.13s | 1.37s | push in | ~17.6%/s | tight (MCU/CU) | ±0.15° gimbal | dissolve / cam join (5f) |
| 9 | 17.50s | 1.73s | snap zoom | fast snap | tight (snap) | ±0.8° punch | dissolve / cam join (4f) |
| 10 | 19.23s | 0.87s | handheld push/pull | ~17.6%/s | wide (estab/3D) | ±0.4°–0.7° handheld | dissolve / cam join (6f) |
| 11 | 20.10s | 1.33s | push in | ~17.6%/s | wide (estab/3D) | ±0.15° gimbal | dissolve / cam join (7f) |
| 12 | 21.43s | 4.27s | handheld push/pull | ~17.6%/s | tight (MCU/CU) | ±0.4°–0.7° handheld | hard cut (2f) |
| 13 | 25.70s | 3.07s | handheld push/pull | ~17.6%/s | medium | ±0.4°–0.7° handheld | hard cut (2f) |
| 14 | 28.77s | 0.77s | untracked | steady | wide (estab/3D) | ±0.15° gimbal | hard cut (1f) |
| 15 | 29.53s | 3.87s | handheld push/pull | ~17.6%/s | wide (estab/3D) | ±0.4°–0.7° handheld | dissolve / cam join (8f) |
| 16 | 33.40s | 3.03s | handheld push/pull | ~17.6%/s | tight (MCU/CU) | ±0.4°–0.7° handheld | dissolve / cam join (4f) |
| 17 | 36.43s | 6.13s | handheld push/pull | ~17.6%/s | tight (MCU/CU) | ±0.4°–0.7° handheld | dissolve / cam join (10f) |
| 18 | 42.57s | 2.67s | handheld push/pull | ~17.6%/s | wide (estab/3D) | ±0.4°–0.7° handheld | hard cut (2f) |
| 19 | 45.23s | 2.40s | snap zoom | fast snap | tight (snap) | ±0.8° punch | dissolve / cam join (6f) |
| 20 | 47.63s | 1.93s | handheld push/pull | ~17.6%/s | wide (estab/3D) | ±0.4°–0.7° handheld | punch-in (0.903x) |
| 21 | 49.57s | 4.50s | handheld push/pull | ~17.6%/s | medium | ±0.4°–0.7° handheld | dissolve / cam join (3f) |
| 22 | 54.07s | 6.49s | handheld push/pull | ~17.6%/s | tight (MCU/CU) | ±0.4°–0.7° handheld | end |

### Mz72MuPgnGY — Why Sailors Carried Storm Oil (64.6s, 21 shots)

| # | Start | Length | Move Type | Speed | Lens Feel | Roll | Join to Next |
|---|---|---|---|---|---|---|---|
| 1 | 0.00s | 1.30s | handheld push/pull | ~3.1%/s | wide (estab/3D) | ±0.4°–0.7° handheld | jump cut (1f) |
| 2 | 1.30s | 0.97s | handheld push/pull | ~3.1%/s | wide (estab/3D) | ±0.4°–0.7° handheld | jump cut (1f) |
| 3 | 2.27s | 16.50s | handheld push/pull | ~3.1%/s | wide (estab/3D) | ±0.4°–0.7° handheld | jump cut (1f) |
| 4 | 18.77s | 0.23s | too short | steady | wide (estab/3D) | ±0.15° gimbal | jump cut (1f) |
| 5 | 19.00s | 6.60s | handheld push/pull | ~3.1%/s | wide (estab/3D) | ±0.4°–0.7° handheld | jump cut (1f) |
| 6 | 25.60s | 1.07s | handheld push/pull | ~3.1%/s | wide (estab/3D) | ±0.4°–0.7° handheld | hard cut (2f) |
| 7 | 26.67s | 2.20s | handheld push/pull | ~3.1%/s | wide (estab/3D) | ±0.4°–0.7° handheld | hard cut (1f) |
| 8 | 28.87s | 0.77s | push in | ~3.1%/s | wide (estab/3D) | ±0.15° gimbal | jump cut (1f) |
| 9 | 29.63s | 6.87s | handheld push/pull | ~3.1%/s | tight (MCU/CU) | ±0.4°–0.7° handheld | jump cut (1f) |
| 10 | 36.50s | 0.23s | too short | steady | wide (estab/3D) | ±0.15° gimbal | dissolve / cam join (6f) |
| 11 | 36.73s | 2.63s | handheld push/pull | ~3.1%/s | medium | ±0.4°–0.7° handheld | dissolve / cam join (3f) |
| 12 | 39.37s | 1.27s | handheld | steady | wide (estab/3D) | ±0.4°–0.7° handheld | hard cut (1f) |
| 13 | 40.63s | 1.33s | handheld push/pull | ~3.1%/s | wide (estab/3D) | ±0.4°–0.7° handheld | hard cut (1f) |
| 14 | 41.97s | 0.90s | push in | ~3.1%/s | wide (estab/3D) | ±0.15° gimbal | punch-in (0.932x) |
| 15 | 42.87s | 0.10s | too short | steady | wide (estab/3D) | ±0.15° gimbal | punch-in (0.923x) |
| 16 | 42.97s | 6.97s | handheld push/pull | ~3.1%/s | wide (estab/3D) | ±0.4°–0.7° handheld | dissolve / cam join (6f) |
| 17 | 49.93s | 2.57s | handheld push/pull | ~3.1%/s | wide (estab/3D) | ±0.4°–0.7° handheld | dissolve / cam join (8f) |
| 18 | 52.50s | 3.30s | handheld push/pull | ~3.1%/s | wide (estab/3D) | ±0.4°–0.7° handheld | jump cut (1f) |
| 19 | 55.80s | 0.20s | too short | steady | wide (estab/3D) | ±0.15° gimbal | jump cut (1f) |
| 20 | 56.00s | 8.03s | handheld push/pull | ~3.1%/s | wide (estab/3D) | ±0.4°–0.7° handheld | jump cut (1f) |
| 21 | 64.03s | 0.59s | too short | steady | wide (estab/3D) | ±0.15° gimbal | end |

### aD73kaL_PtY — The Instinct That Makes You Crash (59.5s, 22 shots)

| # | Start | Length | Move Type | Speed | Lens Feel | Roll | Join to Next |
|---|---|---|---|---|---|---|---|
| 1 | 0.00s | 9.50s | handheld push/pull | ~4.2%/s | medium | ±0.4°–0.7° handheld | jump cut (1f) |
| 2 | 9.50s | 2.70s | handheld push/pull | ~4.2%/s | wide (estab/3D) | ±0.4°–0.7° handheld | dissolve / cam join (6f) |
| 3 | 12.20s | 5.10s | handheld push/pull | ~4.2%/s | tight (MCU/CU) | ±0.4°–0.7° handheld | dissolve / cam join (4f) |
| 4 | 17.30s | 4.70s | handheld push/pull | ~4.2%/s | medium | ±0.4°–0.7° handheld | dissolve / cam join (3f) |
| 5 | 22.00s | 0.90s | push in | ~4.2%/s | wide (estab/3D) | ±0.15° gimbal | hard cut (1f) |
| 6 | 22.90s | 1.50s | handheld push/pull | ~4.2%/s | wide (estab/3D) | ±0.4°–0.7° handheld | hard cut (1f) |
| 7 | 24.40s | 2.77s | handheld push/pull | ~4.2%/s | medium | ±0.4°–0.7° handheld | hard cut (1f) |
| 8 | 27.17s | 1.50s | handheld push/pull | ~4.2%/s | wide (estab/3D) | ±0.4°–0.7° handheld | hard cut (1f) |
| 9 | 28.67s | 2.60s | handheld push/pull | ~4.2%/s | tight (MCU/CU) | ±0.4°–0.7° handheld | hard cut (1f) |
| 10 | 31.27s | 4.37s | handheld push/pull | ~4.2%/s | tight (MCU/CU) | ±0.4°–0.7° handheld | hard cut (1f) |
| 11 | 35.63s | 1.77s | handheld push/pull | ~4.2%/s | tight (MCU/CU) | ±0.4°–0.7° handheld | hard cut (1f) |
| 12 | 37.40s | 2.80s | handheld push/pull | ~4.2%/s | wide (estab/3D) | ±0.4°–0.7° handheld | hard cut (1f) |
| 13 | 40.20s | 1.67s | handheld push/pull | ~4.2%/s | wide (estab/3D) | ±0.4°–0.7° handheld | dissolve / cam join (3f) |
| 14 | 41.87s | 1.47s | handheld push/pull | ~4.2%/s | wide (estab/3D) | ±0.4°–0.7° handheld | hard cut (1f) |
| 15 | 43.33s | 0.20s | too short | steady | wide (estab/3D) | ±0.15° gimbal | hard cut (1f) |
| 16 | 43.53s | 2.10s | push in | ~4.2%/s | wide (estab/3D) | ±0.15° gimbal | hard cut (1f) |
| 17 | 45.63s | 2.03s | handheld push/pull | ~4.2%/s | wide (estab/3D) | ±0.4°–0.7° handheld | dissolve / cam join (4f) |
| 18 | 47.67s | 1.43s | pull out | ~4.2%/s | wide (estab/3D) | ±0.15° gimbal | hard cut (1f) |
| 19 | 49.10s | 2.63s | push in | ~4.2%/s | wide (estab/3D) | ±0.15° gimbal | hard cut (1f) |
| 20 | 51.73s | 2.87s | snap zoom | fast snap | tight (snap) | ±0.8° punch | hard cut (1f) |
| 21 | 54.60s | 3.87s | push in | ~4.2%/s | wide (estab/3D) | ±0.15° gimbal | hard cut (1f) |
| 22 | 58.47s | 1.02s | handheld push/pull | ~4.2%/s | wide (estab/3D) | ±0.4°–0.7° handheld | end |

## 5. Look, Light, Tone Mapping & Sound Rules

- **Tone Mapping:** `THREE.ACESFilmicToneMapping` + ACES filmic curve in `core.ts` (never `NoToneMapping` or `AgX`).
- **Grade Targets:** Brightness `0.438` (acceptable band `0.38–0.52`), Saturation `0.388–0.465` (band `0.28–0.58`), Edge Detail `4.26%` (band `2.3–6.0%`), plum/slate shadow lift (`#3B2D3D` / `#402C3E`), warm amber practical lamps (`#E5B180` / `#ffbe70`).
- **Grade Verification:** Run `python scripts/check_grade.py <image_or_video>` to print brightness, saturation, edge detail, and caption-zone overlap with `PASS` / `FAIL`.
- **Sound:** `-14.1 LUFS` integrated, `-2.0 dBTP` ceiling, continuous tense suspense music bed at `-21.4 dB` under voice, `0–4` sparse SFX hits, driven by `src/films/<name>/sound.json` via `python scripts/mix.py --film <name>`.

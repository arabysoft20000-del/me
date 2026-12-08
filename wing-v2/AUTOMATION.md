# Production pipeline for an automated builder/reviewer (n8n + Gemini)

Version: tag `production-2026-12-08` (main). Read `docs/PRODUCTION_BIBLE_v3.md` §1 "Agent Quick Start" first; the Bible wins over this file.

## Input per Short
- `voice.wav` (the narrator's one take, never edited) and its word timings (`words.json`: `[{"w","s","e"}...]`).
- The approved script (Bible §3, 145–160 Arabic words, target ~155 (narrator ~2.5 words/s; 170 words = 68 s); story gate §16 ≥ 8.5).

## Loop (run from `wing-v2/`)
1. Scaffold: `node scripts/new_short.mjs <slug> <CompositionId> --voice <voice.wav> --words <words.json>`
   (copies `src/films/_template`, registers the film, adds `.github/workflows/<slug>-render.yml`; rolls back on any error).
2. Build: shot list in `src/films/<slug>/SHOTLIST.md`, sets in `world.ts`, shots in `film.ts` (export `DURATION`, `SHOT_STARTS()`).
   Bean Cast only (`src/engine/beanCast.ts`), ACES only, no music, props ≥ 5 mm from surfaces. Do not edit shared engine files
   (`envHQ.ts`, `beanCast.ts`, `core.ts`) inside a film's work.
3. Check fast (no render): `npx tsc --noEmit` · `node scripts/framing_check.mjs --film <slug>` · `node scripts/guard.mjs --id <CompositionId>`.
4. Stills review (§19): `GL=swangle node scripts/stills.mjs <frames...> --id <CompositionId> --out out/stills`
   then `python scripts/sheet.py out/stills out/sheet.jpg`. The reviewer scores §19; target ≥ 9.5 with no category < 0.75.
   Fix and repeat 2–4 until it passes. Commit with `[skip ci]` while iterating.
5. Light SFX: copy `scripts/milk_sfx.py` to `scripts/<slug>_sfx.py`, place cues on word indices → `public/<slug>/mix.wav`.
6. Full render (only after a human OK): push a change to `.github/workflows/<slug>-render.yml` on the film's branch
   (guard → 20 slices → assemble). Artifact = the MP4 + final quality sheet.
7. QA: `python3 scripts/short_qa.py out.mp4 --voice public/<slug>/voice.wav --words src/films/<slug>/words.json --out review/<slug>/qa`.

## Known gotcha
- Guard check 7 compares a guard render with a plain render. three.js ambient-occlusion denoise uses `Math.random`, so
  renders can differ ~0.25% and fail. Fix used in `src/films/milk/film.ts`: seed `Math.random` with the repo `rng()`
  around `core.view(...)` and restore it after. Copy that pattern into every new film until it lands in `core.ts`.

## Branches
- Work on `<slug>-v1`. Never push `main` without the owner's OK. Never touch SSH keys or `voice.wav`.

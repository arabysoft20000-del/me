# AGENTS.md

Repo: https://github.com/arabysft2-sudo/me (default branch `main`). Owner: Araby.

The animated-shorts engine lives in `wing-v2/` (three.js 0.187, Remotion 4, TypeScript). Full production rules: `wing-v2/docs/CHANNEL_PRODUCTION_BIBLE.md` (Arabic). Its "Agent Quick Start" mirrors this file.

## Output spec

- Format: 1080x1920, 30 fps.
- Voice: Arabic (Egyptian), with one-word captions.

## Setup

```bash
cd wing-v2
npm install
npx remotion browser ensure
```

The guard needs Python 3:

```bash
pip install numpy pillow
```

## Create a new short

```bash
cd wing-v2
node scripts/new_short.mjs <slug> <CompositionId> --voice /path/voice.wav --words /path/words.json
```

Example: `silver-key` and `SilverKey`.

The script:
- copies `src/films/_template/` to `src/films/<slug>/`,
- registers the film in `src/films/index.ts`,
- computes `amp.json` (voice amplitude for lip flap, via `scripts/amp.py`),
- creates `.github/workflows/<slug>-render.yml`, which runs the guard first.

## Files in a short

- `world.ts`: sets (walls, floors). Each set is its own `THREE.Group`.
- `dressing.ts`: props, built from the prop kit `kit` and `mat()` in `src/engine/envHQ.ts`.
- `film.ts`: shots. Each shot sets camera and acting for a time range.
- `cues.ts`: expressions and reactions.
- `words.json`: confirmed transcript timings.
- `guard.json`: 4 guard frames.

## Required structure in every film

Every film must build a `Stage` from `src/engine/stage.ts`.

- `stage.environment({...})`: applies envHQ (PBR micro-detail, bevels, soft 8K shadows, AO, window light shafts via `addLightShaft` from `src/engine/lightShafts.ts`, ACES tone mapping).
- `stage.cast(who, actor)`: gives each bean a Performer.
- `stage.draw(who, frame, pose)`: draws a bean.
- `stage.probe(frame)`: call once per view, before `core.view()` (guard telemetry). It measures with the camera the next render really uses; the camera/scene arguments are ignored.

Do not use AgX. It is banned.
Do not add any switch that turns envHQ or expressions off.

## Expressions and reactions

Source: `src/engine/expressions.ts`.

```ts
stage.performer('boss').expr(seconds, 'angry', { sec: true, hold: 60 }).react(seconds, 'angryShake', { sec: true });
```

- Presets: neutral, happy, laughing, angry, shocked, scared, sad, smug, confused, disgusted, embarrassed, determined.
- Reactions: blink, doubleTake, surpriseJump, angryShake, tremble, sweat, anticipate, nod, headShake, laughBounce.
- Automatic: blinks, eased transitions, and lip flap when a shot passes `talk: 1` (driven by `amp.json`).
- Units: `sec: true` converts only the cue time (seconds → frames at 30 fps); `hold`, `ease`, `dur` are always frames. `worried` is a legacy preset alias.
- Add all cues once in the film constructor (via `cues.ts`); the pose is then a pure function of the frame.

Cue rules:
- At least 1 cue per 5 s of voice.
- A visible reaction on every key story beat.

## Locked elements

Never change these without Araby's written OK:
- Bean body shapes, sizes and colours: `src/engine/beanCast.ts` (BEAN_SPECS) and the body geometry.
- The face design.
- Bean body colour must stay within CIEDE2000 ΔE ≤ 3 of the reference render.

Expressions may only move brows, lids, pupils, mouth, blush, cheeks, and add body squash, hop, or tilt.

## Set dressing rules

- Every prop sits at least 5 mm off the surface it rests on or hangs from. The co-planar lift log must be 0.
- No emissive lamp meshes. Use a real light.
- No prop between the camera and a character's face.

## Guard

The guard must pass before any render.

```bash
cd wing-v2
node scripts/guard.mjs --id <CompositionId>
```

It fails if:
- the film switches envHQ or expressions off,
- the lift log is not 0,
- any bean's ΔE2000 against the reference render is > 3,
- a set-dressing prop blocks a bean,
- there are fewer than about 1 cue per 5 s of voice.

Guard frames: `--frames a,b,c,d`, else `src/films/<slug>/guard.json`, else 12/37/62/90 % of the film.

Outputs:
- `out/guard/<CompositionId>/report.json` (must show `pass=true`)
- `out/guard/<CompositionId>/quality_sheet.jpg` (4-frame contact sheet for Araby; also uploaded as a workflow artifact)

## Quick checks while working

Stills:

```bash
cd wing-v2
node scripts/stills.mjs 20 170 770 --id <CompositionId> --out out/stills
```

Typecheck:

```bash
cd wing-v2
npx tsc --noEmit
```

## Render

Render through GitHub Actions only. Push the workflow or run it with workflow_dispatch: `<slug>-render.yml`.

Pipeline:
1. Guard job.
2. 20 render slices (depend on the guard).
3. Assemble MP4 and the final quality sheet artifact.

## Acceptance checklist

All items are required before a PR is merged:
- Typecheck is clean.
- Guard passes (`report.json` has `pass=true`).
- `quality_sheet.jpg` has been reviewed.
- At least 1 expression or reaction cue per 5 s, and every key beat has a visible reaction.
- Lift log is 0.
- ΔE ≤ 3 for each bean.
- No prop blocks a face.
- AgX is not used.
- Captions come from the confirmed transcript.
- The Bible's story, shot, and still gates (G1–G5) pass.

## Hard rules

Do not do any of the following. A render that does is rejected and will not be published:
- Remove the guard job from a workflow.
- Remove `needs: guard`.
- Edit the frozen LEGACY list in `scripts/guard.mjs`.
- Read the guard's reference prop in film code.
- Render outside the workflow for delivery.
- Edit or bypass the guard in any way.

## Git

- Work on a branch named after the short (e.g. `silver-key`).
- Commit with a clear message.
- Open a PR to `main`.
- Never force-push `main`.
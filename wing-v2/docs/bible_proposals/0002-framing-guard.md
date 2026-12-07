# 0002 — Framing / pacing guard (SH-01…SH-03 as code)

- **Date:** 2026-12-07
- **Approved by:** Pending (Araby)
- **Type:** MINOR (CC-02) — adds a read-only lint and angle presets. No Bible rule text changes. SH-01, SH-02 and SH-03 keep their wording; this proposal only defines how the guard reads them.

## Problem
SH-01 to SH-03 are checked by hand (H-SH-01, H-SH-02). Nothing checks them against `film.ts`, and nothing records which camera move a shot uses, so the mix in §5.2 and the 10 s mechanism allowance cannot be verified.

## Exact change
- New `src/pacing/framing_guard.ts`: pure check over a shot list (`id, a, b, move?, angle?, beat?, mechanism?`) and the voice duration D.
- New `src/pacing/angle_presets.ts`: the 11 moves of §5.1 with lens, speed, easing and length, the Ricks reference shares, and multi-angle plans for beats of 4–7 s in one room (`coverBeat`).
- New `scripts/framing_guard.ts` (CLI, read-only) and `scripts/test_framing_guard.ts` (unit tests, same runner as `test_expressions.ts`).
- No change to films, rendering, Captions, Stage or any engine file.

## How the rules are read
- **SH-01:** N in `round(D×33/60)`…`round(D×38/60)`. D is the film duration.
- **SH-02:** at least `ceil(0.6×N)` shots under 2.00 s.
- **SH-03:** a shot over 6 s needs a named mechanism and one camera move; a mechanism shot may run to 10 s; at most 2 mechanism shots per short. A shot over 3 s needs a camera move.
- **Beats (proposal rule):** a beat over 4 s must be one moving shot (if it is a single shot) or have 2 or more camera angles (if it is several shots). A multi-shot beat over 7 s fails. A single-shot beat is judged for length by SH-03 only, so a named mechanism shot of 7–10 s is legal. Beats are rows with the same `beat` id that are adjacent. A row without a beat id is its own beat.
- **Structure:** shots are contiguous, and the last shot ends at D (±0.05 s).
- **Warnings only:** 3+ consecutive moving shots; undeclared moves; static share outside 10–50% (reference 27%); wide_establish above 40%; the same move in more than 25% of adjacent pairs (reference 15%); over-3 s share above 20%.

## Move source
Shot rows do not carry a move today. The CLI infers the move from the shot label (`inferMoveFromLabel`). Labels with no shot type (medium, behind, street, office) stay undeclared and are reported as a warning. The label heuristic is for the Lawyer v1 read-only report only. New films should declare `move` in their shot definitions.

## Checks and checklist items that change
- H-SH-01 and H-SH-02 gain a machine check (`framing_guard`). The human check stays.
- Lawyer v1 is not re-rendered or edited. Expected result for the report: SH-01 fails (N=39, range 30–34 at D=54.37). This is reported, not fixed.

## Impact on Shorts in progress
None. No rendering value changes.

## Dropped from the branch `framing-guard` draft
The browser face-projection telemetry, the framing scan script, the Captions/Film/stage diff and the `cameraMoves.ts` draft are dropped (uncommitted). They measure face position in still renders and do not check SH-01..03. Revisit as a separate proposal if needed.

# Milk v1 — §19.2 stills score (round 16, commit after 76916c3)
12 key stills: f0015 f0125 f0270 f0477 f0565 f0710 f0750 f0870 f1100 f1165 f1345 f1533. framing_check: PASS (32 shots, mean 1.60 s, 25 under 2 s, longest 3.31 s). co-planar lifts: 0. Voice sha256 4ccaf885… unchanged. ACES (no AgX).

| # | Category | Score | Item failing / note | Shot | Fix |
|---|---|---|---|---|---|
| 1 | Story & logic | 0.75 | shot 20 "worker watching a shopper": no shopper in frame; bread corner (shot 25) not in this still set | 20 | add hero/shopper passing in foreground |
| 2 | Hook 0–3 s | 0.75 | frame 1 is hero's back entering a store, not a strange act; reads but low pull | 1 | start on the far-away milk / a stronger first image |
| 3 | Pacing & cuts | 1.0 | guard pass; "5" has its macro (11) | — | — |
| 4 | Framing & staging | 0.5 | shot 16 driver from behind dominates frame, trolley push not readable (§19.1 #6) | 16 | reframe 3/4 front, trolley in front of driver |
| 5 | Lighting & legibility | 1.0 | day frames bright, readable | — | — |
| 6 | Characters & acting | 0.75 | worker's eyeline goes nowhere (#17) | 20 | |
| 7 | Set/props/env §22.6 | 0.5 | partial red sign top-left shot 3 (#21); trolley handle/pole + driver tray show stripe noise texture | 3, 16 | crop sign out; matte metal on trolley parts |
| 8 | Captions & FX | 0.75 | shot 32 caption "خارج" touches bottom of the armful | 32 | raise cam target / move hero 0.3 m back |
| 9 | Ending & loop | 0.75 | type B: hero on same spot/size as frame 0 (facing vs back), held 2.65 s; not measured to ±5% | 32 | measure |
| 10 | Technical | 0.75 | stripe/moiré on trolley metal (#29) | 16, 17 | |
| | **Total** | **7.5 / 10** | below gate 9.5; categories 4 and 7 at 0.5 | | |

## Round 17 (2026-12-07, direct edits, no model API)
Stills: f0000 0125 0270 0477 0700 0750 0880 1100 1130 1165 1345 1533.
Story 1.0 | Hook 0.75-1.0 | Pacing 1.0 | Framing 0.75 | Lighting 1.0 | Acting 0.75 | Set/props 0.75 | Captions 1.0 | Loop 1.0 (sign bbox delta 0.0000, size 1.0000) | Technical 0.75
Total ~8.5-8.75 / 10 (gate 9.5). Open: shot 17 cut sign/cone, tiny shelf glints (needs shared envHQ.ts guard), hook strength, bloom off in store.

## Round 18 (2026-12-08, direct film-local edits, no model API; shared engine untouched)
Stills (final bundle): f0000 0125 0270 0477 0700 0750 0880 1100 1130 1165 1345 1533 -> review/milk/v1/stills_contact_round18.jpg.
framing_check: PASS (32 shots, mean 1.60 s, 25 under 2 s, longest 3.31 s; WARN 4 runs of 3+ moving shots). Voice sha256 4ccaf885... unchanged. ACES, bloom 0 in store.
Fixes: (1) shot 17 re-staged high behind-right of the truck: the brief's (62,2.5,-12) candidate was measured first and rejected (truck box hid door + driver); المخزن sign now on its board (dock.ts bug: the word plane was parented to the dock root at the door foot), faces camera ~22 deg, fully in frame; cones moved so each is fully in or out of shots 16/17. (2) glint dots: film-local guardThin() in film.ts gives thin parts (<2.5 cm) plain PBR; the DoF gather was copying their hot/NaN pixels into dot rows (also over beans). Isolated-hot-pixel scan: only eye catchlights and a shoe sheen remain (bean look is locked). (3) hook: HOOK_CAM raised to 1.8 m, a dense zigzag branch of the painted path runs the whole left aisle to the far milk; shot 32 on the same camera, hero stops 6.6 m out; f1533 vs f0000 mean diff 4.51 (type A <= 12). (4) shot 16: driver carries a new milk-crate prop toward camera, 3/4 front, brows down + gritted teeth + sweat; shot 20: OTS past the shopper, worker on a 25 cm step faces camera, smug, eyes on the pile. (5) shot 3 reframed so the hero is whole.

| # | Category | Score | Note |
|---|---|---|---|
| 1 | Story & logic | 1.0 | every beat literal; shot 20 shopper + pile in frame |
| 2 | Hook 0-3 s | 1.0 | frame 0 = long winding path to a tiny milk sign, push-in (no character in frame 0: judgment call) |
| 3 | Pacing & cuts | 1.0 | guard pass |
| 4 | Framing & staging | 0.75 | small notes: shot 29 mid-crane top-down cuts plants/checkout at the bottom edge; shot 20 till and shopper's head cut at the frame edges (OTS) |
| 5 | Lighting & legibility | 1.0 | day means 152-231 |
| 6 | Characters & acting | 1.0 | 16 effort reads, 20 smug face + eyeline to pile |
| 7 | Set/props/env | 1.0 | sign fixed, no cut cone, glints gone, crate prop 5 parts / 4 materials |
| 8 | Captions & FX | 1.0 | no face/sign/key prop in the box in any still |
| 9 | Ending & loop | 1.0 | type A diff 4.51, held 2.65 s |
| 10 | Technical | 1.0 | no artifacts found; voice untouched |
| | **Total** | **9.75 / 10** | gate 9.5 met, no category < 0.75. Next: full render only on Araby's go |

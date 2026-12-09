# Phase 2 — Beat sheet: «هادي راعي / الشاشة الصفرا» (hady-raie) — kit cast edition

Style: the Cartoon Shorts Kit as sent by Araby (rick-style-short) — the kit's own
people and design language. NO Bean Cast: the bean character is cancelled by
Araby's final decision (2026-12-09). This sheet supersedes the cast block of
BEATSHEET.md; every timing, subject, framing and camera move below is unchanged
from that draft because all of it is driven by the voice take itself
(167 words, 66.23 s, words.json is the clock: f = round(s*30)+1, total 1986 f).

## Cast — the kit's own people (rick10 / cast.py vocabulary)

People are drawn in the kit's design language: hand-drawn oval head (ry 1.04,
wobble, radial white fill, one shade crescent), ink #1b1622 outlines, clothes
clipped inside the one body outline, face always front-on. Expressions are
cast.EXPR presets; talking uses cast.mouth_param (rk4) on the voice words.

- HERO — the curious one who tells the story.
  spec: headk 1.00, bodyh 2.05, bodyw 0.62. Clothes: overalls_shirt plain in
  teal green (#1f8a7a) with buttons; no hat; hair_front short dark.
  EXPR set: smirk (default), shock, grin, laugh, sad/confused via brow+brow_lift.
- FRIEND — reactions beside the hero.
  spec: headk 0.98, bodyh 1.95, bodyw 0.58. Clothes: coat (jacket) fuchsia
  (#e0338f); hair_back + hair_front long dark; cheeks flush available.
  EXPR set: shock, grin, laugh, wink.
- ENGINEER A / ENGINEER B — the tiny crew inside the screen (PIXEL world).
  spec: headk 0.92, bodyh 1.90 (smaller in frame against the giant lamp posts).
  Both wear cast.hat "cap" (A: red cap, B: green cap — they ARE the red/green
  pair of the story). Clothes: overalls_shirt (A plain grey-blue, B plaid).
  EXPR set: proud, grin, shock, laugh.

## Sets (unchanged)
ROOM (sofa, big screen, banana on a stand, paint table), EYE (dark diagram
world: giant eye, 3 sensor cones R/G/B, empty fourth socket), PIXEL (inside
the screen: a field of giant lamp posts, red/green/blue).

## Camera grammar (kit)
EaseCam move → land → hold; end framing MS / INSERT / MCU; clean hard cuts
only on sentence beats; no crossfades, whips or freezes. Landings 8-15 f
before the beat; reaction holds 23-45 f.

## SEC A — ROOM: the hook (f1-283)
| S | frames | subject | end | hold | camera | acting (kit EXPR / mouth) |
|---|--------|---------|-----|------|--------|--------|
| S01 | 1-62 | HERO holds a yellow banana up beside the big screen, looks at camera | MS | 1.2 s | slow push-in from WS, lands f40 | point at banana, EXPR smirk, talk rk4 |
| S02 | 77-155 | HERO brings a magnifier to the banana ON the screen | MCU | 0.8 s | travel right along the screen, land f130 | lean in, brow_lift curious |
| S03 | 165-209 | INSERT: magnified dots — only red and green lamps | INSERT | 0.9 s | push into the screen surface (doorway), land f185 | — (dots twinkle) |
| S04 | 228-265 | HERO face, baffled | MCU | 0.7 s | cut to HERO, micro push | EXPR shock, head tilt |

## SEC B — ROOM: the paint trap (f284-636)
| S | frames | subject | end | hold | camera | acting |
|---|--------|---------|-----|------|--------|--------|
| S05 | 284-341 | HERO at a small table, red + green paint pots | MS | 0.8 s | pull out to MS | shrug, talk |
| S06 | 352-383 | HERO dips the brush in red | INSERT | 0.5 s | push to pot | nod |
| S07 | 403-444 | brush stirs red into green paint | INSERT | 0.6 s | hold on pot, drift 0.02 | — |
| S08 | 457-498 | the mix turns BROWN; HERO recoils | MCU | 0.9 s | quick push to face at payoff | disgusted take (EXPR frown via mouth_param + brow), hold 23-45 f |
| S09 | 517-582 | HERO looks from brown pot to the glowing screen | MS | 1.0 s | slow pan pot → screen | confused, brow_lift, question pop |

## SEC C — EYE world: the secret (f600-1100)
| S | frames | subject | end | hold | camera | acting |
|---|--------|---------|-----|------|--------|--------|
| S10 | 600-625 | black; a single eye opens (giant eye in the dark) | INSERT | 0.4 s | locked, eye fades up by light | — |
| S11 | 638-683 | camera pushes into the eye's world: three sensor cones | MS | 0.6 s | push through the pupil (doorway) | — |
| S12 | 699-793 | three cones light up in turn: red, green, blue | MS | 1.0 s | slow travel left→right across cones | cones pulse on their words |
| S13 | 806-831 | an empty fourth socket, dark | INSERT | 0.7 s | push to the empty socket | — |
| S14 | 849-896 | a real banana under a sun beam outside the eye | MS | 0.7 s | pull out of the eye, land on banana | — |
| S15 | 918-1039 | a yellow light beam hits the eye; red + green cones fire together | MS | 1.2 s | travel with the beam, land f1000 | both cones pulse together |
| S16 | 1053-1100 | a thought-bubble over the eye flashes YELLOW | MCU | 0.9 s | push in slightly | bubble pops on «أصفر!» |

## SEC D — PIXEL world: the engineers' trick (f1125-1491)
| S | frames | subject | end | hold | camera | acting |
|---|--------|---------|-----|------|--------|--------|
| S17 | 1125-1168 | ENGINEER A + B (caps) among giant lamp posts | WS | 0.6 s | crane down into the pixel field | look up, EXPR proud/determined |
| S18 | 1183-1203 | engineers glance at each other | MCU | 0.4 s | quick push | «عملوا إيه؟» — shrug to camera |
| S19 | 1221-1321 | they light a RED lamp post beside a GREEN one | MS | 1.0 s | travel with them, land f1290 | point, switch-on gag (payoff 5-13 f) |
| S20 | 1340-1379 | from outside: the eye receives the two signals | INSERT | 0.6 s | cut out to the eye, two pulses travel | — |
| S21 | 1395-1432 | thought-bubble flashes YELLOW again | MCU | 0.7 s | hold | bubble pop |
| S22 | 1448-1491 | engineers grin, arms up: the whole field behind them | WS | 0.8 s | pull out wide | EXPR grin/laugh, arms up |

## SEC E — PIXEL world: 16 million colours (f1501-1723)
| S | frames | subject | end | hold | camera | acting |
|---|--------|---------|-----|------|--------|--------|
| S23 | 1501-1608 | the lamp field blooms: rows of R/G/B posts mix into gradients | WS | 1.2 s | slow crane up over the field | colour waves on the words |
| S24 | 1627-1723 | red+blue posts glow → violet pool; all three → white burst | MS | 1.0 s | travel to the violet pool, then push to white | — |

## SEC F — ROOM: payoff + loop (f1741-1986)
| S | frames | subject | end | hold | camera | acting |
|---|--------|---------|-----|------|--------|--------|
| S25 | 1741-1803 | back in the ROOM: HERO + FRIEND before the screen (banana picture on it) | MS | 0.9 s | cut to room, slow push | HERO talk, FRIEND EXPR shock→grin |
| S26 | 1815-1845 | HERO taps his own head | MCU | 0.8 s | push to MCU | EXPR smirk take: «مخك هو اللي بيخترعه!» |
| S27 | 1862-1891 | FRIEND picks up the real banana, looks at it | MS | 0.6 s | pan to FRIEND | curious, brow_lift |
| S28 | 1905-1973 + hold to 1986 | both look at the screen banana, then at camera; final hold mirrors S01 framing | MS | 0.6 s + end hold | pull out to the S01 framing (loop callback) | FRIEND wink, HERO grin, still hold ~0.4 s |

Gag timing check (kit): setups ≥ 1 s (S02, S07, S19), payoffs 5-13 f
(S08 brown reveal, S19 switch-on, S24 white burst), reactions 23-45 f
(S08, S26). One idea per sentence; the viewer always sees what the VO names.

Phase 2 deliverable only — no code, no sets, no render. Waiting for Araby's OK
before Phase 3.

# STYLE.md — Ricks Clips (3-video teardown)

Measured across 3 top-performing Shorts:
- `VS1Z_Q-Klt8` — *The Ancient Jar That Warned an Empire* (64.9s, 36.2M views)
- `7xS87iActkU` — *Why Perfect Railroads Don't Work* (65.2s, 33.4M views)
- `Mz72MuPgnGY` — *Why Sailors Carried Storm Oil* (64.6s, 17.7M views)

## Story shape
- **Length:** 64.9s median (64.6s–65.2s) *(measured, STEADY)*
- **Hook (0:00–0:03):** Starts at 0.0s with an immediate, bizarre concrete action ("He put a bronze ball in a dragon's mouth...", "He sawed gaps into a railroad every 39 feet.", "He poured cooking oil into the sea.") — 9–13 words in the first 3 seconds *(measured)*.
- **Beat map:**
  1. **0:00–0:03** — Cold hook: counterintuitive action with zero preamble.
  2. **0:03–0:18** — Stakes & mockery: "You see..." establishes the world; authority/crowd laughs or calls the protagonist foolish.
  3. **0:18–0:35** — False victory for doubters: the "obvious" or rival approach looks smarter; protagonist sticks to the weird method.
  4. **0:35–0:46** — Crisis / turning point: disaster hits (earthquake, heatwave, giant wave); one final line of doubt or escalation.
  5. **0:46–1:05** — Mechanism reveal & payoff: explains the real-world science/engineering trick in plain, concrete analogies and ends on a visual mic-drop.
- **Narration pace:** 221 WPM while talking (208–232 WPM), talking 98.3% of the time (97–99%), 11.8 words/sentence (10.4–12.4), virtually zero dead pauses (>0.7s = 0) *(measured, STEADY)*.

## Picture
- **Format:** 1080×1920 (9:16), 30 fps *(measured, STEADY)*
- **Brightness:** 0.43 median (0.395–0.438) — moody mid-dark grade *(measured, STEADY)*
- **Saturation:** 0.465 median (0.388–0.587) *(measured)*
- **Detail (`detail.py`):** 4.38% median edge pixels (3.15%–5.69%), Laplacian median 988 (967–1448) *(measured)*
- **Palettes (per-video topic-driven):**
  - `VS1Z_Q-Klt8`: `#3B2D3D`, `#705D5F`, `#967756`, `#E5B180`
  - `7xS87iActkU`: `#402C3E`, `#97716D`, `#7794D2`, `#793136`
  - `Mz72MuPgnGY`: `#313FBC`, `#E3AC55`, `#332025`, `#814B32`

## Edit & Camera
- **Cuts / min:** 15.7 median (range 5.5–18.6; long gliding shots joined with camera moves, plus tighter cut clusters on hooks and turns) *(measured)*
- **Shot length:** 3.61s mean, 2.17s median, 28.6% under 1s *(measured)*
- **Cuts vs speech:** 88.2% land on a word start (±0.12s) *(measured, STEADY)*
- **Camera:** Continuous handheld push/pull (never locked/static), gliding between rooms/locations and pushing in on key beats *(measured, STEADY)*

## Captions
- **Words per caption:** 1 word at a time *(measured, STEADY)*
- **Hold:** 0.25s *(measured, STEADY)*
- **Position:** Centred at y = 70.5% of frame *(measured, STEADY)*
- **Size:** 4.42% of frame height (~62 px caps at 1080w) *(measured, STEADY)*
- **Case & colour:** Mixed case (0.5% all caps), white fill (`#FAF9F9`) with heavy dark outline (`#090507`), leading voice by -0.03s *(measured, STEADY)*
- **Presence:** 99.6% of frames *(measured, STEADY)*

## Sound
- **Loudness:** -14.1 LUFS integrated (-14.0 to -14.1), LRA ~2.1 LU, true peak -2.2 dBFS *(measured, STEADY)*
- **Music bed:** Continuous 100% of the time, sitting -21.4 dB under voice (-20.3 to -22.2 dB) *(measured, STEADY)*
- **Music style/mood (CLAP):** Tense suspense music (0.58–0.73), subtle dreamy/cinematic undertone *(heard, STEADY)*
- **SFX:** Sparingly placed punctuation hits/pops/boings/chimes (0–4 confident added effects per Short, plus rhythmic bed accents) *(heard)*
- **Voice:** Male narrator, brisk, dry, conspiratorial storytelling delivery *(heard)*

## The World
- **Characters & Sets:** Flat cartoon characters on a 2D rig with bold dark ink outlines standing in painted 3D sets with atmospheric lighting and subtle particles — **100% native match for the `style-short` starter kit** *(seen)*.

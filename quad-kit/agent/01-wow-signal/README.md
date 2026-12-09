# Phase 1 — 01-wow-signal (إشارة واو!)

## Story
Summer night 1977, Big Ear radio telescope, Ohio. A strong narrowband signal from
deep space, 72 seconds, then gone forever. Astronomer Jerry Ehman wrote one word
next to it by hand: "Wow!". It came from the direction of a distant star, on the
hydrogen frequency — the frequency scientists say an intelligent civilization would
use to communicate. Searched again with the same and stronger telescopes, never
found again. No satellite, plane, or earthly source explains it. Science still has
no definitive answer.

Sources: the channel's own stockpile script (batch-01-science-space.md, "إشارة واو!"),
facts as in Wikipedia "Wow! signal".

## Script
- `script.txt` — 151 words, Egyptian Arabic, one connected paragraph.
- Hook in the first 3 s (~17 words), mockery beat, "أصل الحكاية" turn, payoff is the
  last word ("ومشينا"). No CTA.
- Concrete numbers: 1977, 72 seconds, hydrogen frequency.

## words.json — BLOCKED on the voice
`words.py` needs `voice/raw.wav` (one take, 55–67 s) to make `words.json`. No voice
exists for this story yet. After the script is approved, araby records the voice in
one take (untouched, -14 LUFS), then `words.json` is produced from it.

## Gaps found in words.py (Arabic lane) — FIXED 2026-12-09
`quad-kit/rick-style-short/kit/cartoon-daily/tools/words.py` as written is English-only:
1. It transcribes with `language="en"` and normalizes words with `[^a-z0-9']` — Arabic
   words break the Whisper-to-script matching.
2. It rewrites the voice (pause tightening, tempo, loudnorm to -16 LUFS) — this
   conflicts with the "voice untouched at -14 LUFS" rule.
Fix applied: `quad-kit/agent/tools/words_ar.py` is a copy of `wing-v2/scripts/words.py`
(which has no tempo change and no loudnorm) with `language='ar'`. The kit's
`words.py` was NOT rewritten. Note: `words_ar.py` imports `_common` from
`wing-v2/scripts/` — run it with that folder on the path, or copy `_common.py`
alongside it when the voice arrives.

## Mining note
Two other stories were checked and rejected under the kit's "unmade anywhere" rule:
London Beer Flood 1814 (12+ recent Shorts) and the Pringles-can burial (2 videos in
the last 8 days). Wow! was chosen because it is araby's own stockpile candidate.

## Next
araby's OK on the script → he records the voice → words.json → Phase 2 (beat sheet).

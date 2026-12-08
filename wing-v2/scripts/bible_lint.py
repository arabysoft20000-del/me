#!/usr/bin/env python3
"""bible_lint.py: Production Bible v3 pre-production and audio checks (LINT-1..LINT-10).

Usage (from wing-v2/):
  python3 scripts/bible_lint.py --slug <slug> [--init] [--structures review/STRUCTURES.md]

Reads (per-short variables, Bible v3 Part B):
  src/films/<slug>/transcript.txt   owner-confirmed transcript, one paragraph (the only reference for words)
  src/films/<slug>/words.json       [{"w","s","e","p"}] timed words, must match transcript 1:1
  src/films/<slug>/STORY.md         Story Card (Bible v3 §3 template)
  src/films/<slug>/cues.ts          expression/reaction cues
  public/<slug>/voice.wav           the untouched take
  public/<slug>/voice.sha256        written once at G0 with --init; re-checked every run
  public/<slug>/mix.wav             voice + SFX mix (optional until G4)
Writes review/<slug>/lint.json and prints one line per check. Exit 0 only when no FAIL.
Hard rules are FAIL; advisory rules are WARN (a human must look, Bible v3 §12).
"""
import argparse, hashlib, json, os, re, subprocess, sys, wave

AR_NUM_WORDS = ['واحد', 'اتنين', 'إتنين', 'تلاتة', 'أربعة', 'اربعة', 'خمسة', 'ستة', 'سبعة', 'تمانية', 'تسعة',
                'عشرة', 'عشرين', 'تلاتين', 'أربعين', 'خمسين', 'ستين', 'سبعين', 'تمانين', 'تسعين', 'مية', 'ميت',
                'ألف', 'الف', 'آلاف', 'مليون', 'ملايين']
STORY_FIELDS = ['logline', 'hook', 'twist', 'reveal', 'last line', 'loop', 'beat', 'logic', 'policy', 'words',
                'genre', 'structure', 'world', 'names']
AR_DIGITS = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')


def norm(w):
    w = re.sub(r'[\u064B-\u0652\u0640]', '', w)  # diacritics + tatweel
    return re.sub(r'[^\w\u0600-\u06FF,.%]', '', w).strip('.,،؟?!:;"\'')


def duration(path):
    with wave.open(path) as f:
        return f.getnframes() / float(f.getframerate())


def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def loudness(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True)
    s = r.stderr
    i = re.findall(r'I:\s+(-?[\d.]+) LUFS', s)
    tp = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', s)
    return (float(i[-1]) if i else None), (float(tp[-1]) if tp else None)


def ladder(nums):
    """True when >= 3 numbers in order each >= 5x the previous one (10 -> 100 -> 1000, 1 -> 10 -> 100 ...)."""
    best = 1
    for i in range(len(nums)):
        run, last = 1, nums[i]
        for n in nums[i + 1:]:
            if last > 0 and n >= 5 * last:
                run, last = run + 1, n
        best = max(best, run)
    return best >= 3


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--slug', required=True)
    ap.add_argument('--init', action='store_true', help='G0: record voice.sha256 (refuses to overwrite)')
    ap.add_argument('--structures', default='review/STRUCTURES.md')
    o = ap.parse_args()
    fd, pd = f'src/films/{o.slug}', f'public/{o.slug}'
    rows = []

    def check(cid, ok, detail, hard=True):
        rows.append({'id': cid, 'result': 'PASS' if ok else ('FAIL' if hard else 'WARN'), 'detail': detail})

    voice = os.path.join(pd, 'voice.wav')
    vd = None
    if os.path.exists(voice):
        vd = duration(voice)
        check('LINT-1 voice 55-67 s (target 56-64)', 55 <= vd <= 67, f'{vd:.2f} s')
        if not (56 <= vd <= 64) and 55 <= vd <= 67:
            check('LINT-1b voice in target 56-64 s', False, f'{vd:.2f} s (legal, outside target)', hard=False)
        hp = os.path.join(pd, 'voice.sha256')
        if o.init:
            if os.path.exists(hp):
                print('voice.sha256 already exists; refusing to overwrite (a new take needs a new short version)')
                sys.exit(2)
            open(hp, 'w').write(sha(voice) + '\n')
        check('LINT-2 voice.wav unchanged since G0 (sha256)', os.path.exists(hp) and open(hp).read().strip() == sha(voice),
              'hash match' if os.path.exists(hp) else 'no voice.sha256 (run --init at G0)')
    else:
        check('LINT-1 voice 55-67 s', False, f'missing {voice}')

    tp = os.path.join(fd, 'transcript.txt')
    wp = os.path.join(fd, 'words.json')
    tw = []
    if os.path.exists(tp):
        text = open(tp, encoding='utf-8').read()
        unconf = text.count('[UNCONFIRMED]')
        check('LINT-3 no [UNCONFIRMED] words left', unconf == 0, f'{unconf} marked')
        tw = [norm(x) for x in text.split() if norm(x)]
        check('LINT-4 transcript 145-160 words (target ~155; narrator ~2.5 w/s, 170 words = 68 s)', 145 <= len(tw) <= 160, f'{len(tw)} words', hard=False)
        spelled = [w for w in tw if w in AR_NUM_WORDS or re.sub('^(و|ب|ل|ف)', '', w) in AR_NUM_WORDS]
        check('LINT-5 numbers written as digits (spelled number words found)', not spelled,
              ', '.join(spelled[:10]) or 'none', hard=False)
        nums = [float(n.replace(',', '')) for n in re.findall(r'\d[\d,]*\.?\d*', text.translate(AR_DIGITS))]
        check('LINT-6 no escalating number ladder (3+ numbers each >= 5x the last)', not ladder(nums),
              f'numbers in order: {nums[:12]}')
    else:
        check('LINT-3 transcript.txt present', False, f'missing {tp}')

    if os.path.exists(wp):
        W = json.load(open(wp, encoding='utf-8'))
        ww = [norm(x['w']) for x in W]
        if tw:
            diff = [(i, a, b) for i, (a, b) in enumerate(zip(tw, ww)) if a != b]
            check('LINT-7 words.json = transcript 1:1 (count and spelling)', len(tw) == len(ww) and not diff,
                  f'transcript {len(tw)} / words.json {len(ww)}; first diffs {diff[:5]}')
        mono = all(W[i]['s'] <= W[i]['e'] <= W[i + 1]['s'] + 0.02 for i in range(len(W) - 1))
        check('LINT-8 word timings monotonic, start < end', mono, f'{len(W)} words')
        if vd:
            check('LINT-8b last word ends before voice end', W[-1]['e'] <= vd + 0.04, f"{W[-1]['e']:.2f} / {vd:.2f} s")
    else:
        check('LINT-7 words.json present', False, f'missing {wp}')

    sp = os.path.join(fd, 'STORY.md')
    if os.path.exists(sp):
        s = open(sp, encoding='utf-8').read().lower()
        missing = [f for f in STORY_FIELDS if f not in s]
        check('LINT-9 Story Card has every field', not missing, 'missing: ' + ', '.join(missing) if missing else 'all fields')
        m = re.search(r'structure\s*[:|]\s*(.+)', s)
        if m and os.path.exists(o.structures):
            line = re.sub(r'\W+', ' ', m.group(1)).strip()
            pub = re.sub(r'\W+', ' ', open(o.structures, encoding='utf-8').read().lower())
            check('LINT-10 structure line not already in STRUCTURES.md', line and line not in pub, line[:80])
        elif not os.path.exists(o.structures):
            check('LINT-10 review/STRUCTURES.md exists', False, 'create it (one row per published short)', hard=False)
    else:
        check('LINT-9 STORY.md present', False, f'missing {sp}')

    cp = os.path.join(fd, 'cues.ts')
    if os.path.exists(cp) and vd:
        n = len(re.findall(r'\.(expr|react)\(', open(cp, encoding='utf-8').read()))
        check('LINT-11 cue calls >= 1 per 2.5 s (Bible v3 target; guard floor is 1 per 5 s)', n >= vd / 2.5,
              f'{n} cue calls for {vd:.1f} s', hard=False)

    mix = os.path.join(pd, 'mix.wav')
    if os.path.exists(mix):
        il, tpk = loudness(mix)
        check('LINT-12 mix integrated loudness -16 LUFS +-1', il is not None and -17 <= il <= -15, f'{il} LUFS')
        check('LINT-13 mix true peak <= -1 dBTP', tpk is not None and tpk <= -1.0, f'{tpk} dBTP')
        if vd:
            md = duration(mix)
            check('LINT-14 mix length = voice length (+-1 frame)', abs(md - vd) <= 1 / 30, f'{md:.3f} vs {vd:.3f} s')
    else:
        check('LINT-12 mix.wav present (required from G4)', False, 'not yet', hard=False)

    os.makedirs(f'review/{o.slug}', exist_ok=True)
    ok = not any(r['result'] == 'FAIL' for r in rows)
    json.dump({'slug': o.slug, 'pass': ok, 'checks': rows}, open(f'review/{o.slug}/lint.json', 'w'), ensure_ascii=False, indent=1)
    for r in rows:
        print(f"[{r['result']}] {r['id']}: {r['detail']}")
    print('LINT RESULT:', 'PASS' if ok else 'FAIL')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()

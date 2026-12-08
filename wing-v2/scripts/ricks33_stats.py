#!/usr/bin/env python3
"""Ricks Clips 33-short pacing stats -> src/pacing/ricks33_stats.json (the single data block the framing guard reads).

Run from wing-v2/:  python3 scripts/ricks33_stats.py          (writes the JSON)
                    python3 scripts/ricks33_stats.py --check  (exit 1 if the committed JSON is stale)
Source: docs/ricks33/RicksClips_33_ShotAnalysis.json (33 Shorts, 981 shots, measured shot by shot, Dec 2026).
Method: each metric is computed per Short, then min / p10 / p50 / p90 / max across the 33 Shorts
(linear-interpolation percentiles, same as numpy's default). Cuts/min = shots / sum(shot durations) x 60.
Static share is inferred: a shot counts as static when its camera_note contains "ثابت" (static / almost static);
the dataset has no explicit static field. Rules (Bible v4.0: shot-length bands of SH-01..SH-03; camera/transition limits are in ricks10_stats.json): hard band = p10..p90, target = p50.
"""
import hashlib, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'docs/ricks33/RicksClips_33_ShotAnalysis.json'
OUT = ROOT / 'src/pacing/ricks33_stats.json'


def pct(xs, p):
    s = sorted(xs)
    k = (len(s) - 1) * p / 100
    f = int(k)
    c = min(f + 1, len(s) - 1)
    return s[f] + (s[c] - s[f]) * (k - f)


def median(xs):
    return pct(xs, 50)


def band(xs):
    return {k: round(v, 4) for k, v in
            (('min', min(xs)), ('p10', pct(xs, 10)), ('p50', pct(xs, 50)), ('p90', pct(xs, 90)), ('max', max(xs)))}


def is_static(sh):
    return 'ثابت' in (sh.get('camera_note') or '')


def build():
    raw = SRC.read_bytes()
    data = json.loads(raw)
    per = {k: [] for k in ('cuts_per_min', 'mean_shot', 'median_shot', 'share_under2', 'share_over3', 'share_over4',
                           'longest', 'shortest', 'over6_count', 'static_share', 'wide_share', 'same_move_adj_share')}
    all_shots = []
    for s in data:
        sh = s['shots']
        du = [x['dur'] for x in sh]
        n, T = len(du), sum(du)
        all_shots += sh
        per['cuts_per_min'].append(n / T * 60)
        per['mean_shot'].append(T / n)
        per['median_shot'].append(median(du))
        per['share_under2'].append(sum(d < 2 for d in du) / n)
        per['share_over3'].append(sum(d > 3 for d in du) / n)
        per['share_over4'].append(sum(d > 4 for d in du) / n)
        per['longest'].append(max(du))
        per['shortest'].append(min(du))
        per['over6_count'].append(sum(d > 6 for d in du))
        per['static_share'].append(sum(is_static(x) for x in sh) / n)
        per['wide_share'].append(sum(x['camera_tag'] == 'wide_establish' for x in sh) / n)
        same = sum(sh[i]['camera_tag'] == sh[i - 1]['camera_tag'] for i in range(1, n))
        per['same_move_adj_share'].append(same / (n - 1))
    over6 = [x for x in all_shots if x['dur'] > 6]
    bands = {k: band(v) for k, v in per.items()}
    b = bands
    rules = {
        'SH-01_cuts_per_min': {'lo': b['cuts_per_min']['p10'], 'hi': b['cuts_per_min']['p90'], 'target': b['cuts_per_min']['p50']},
        'mean_shot': {'lo': b['mean_shot']['p10'], 'hi': b['mean_shot']['p90'], 'target': b['mean_shot']['p50']},
        'median_shot_max': b['median_shot']['p90'],
        'SH-02_share_under2_min': b['share_under2']['p10'],
        'share_over3_max': b['share_over3']['p90'],
        'share_over4_max': b['share_over4']['p90'],
        # Bible v4.0 (2026-12-08): the 33-short set was read from 1 fps storyboards, so it cannot see 6-9 frame
        # dissolves and its long merged shots are unreliable. Long-shot and camera-motion limits now come from the
        # 10-video frame-level analysis (src/pacing/ricks10_stats.json); the 5.0 s one-camera cap is retired.
        'data_longest_p90_not_used': b['longest']['p90'],
        'shortest_min': b['shortest']['p10'],
        'shortest_hard_floor': b['shortest']['min'],
        'warn_static_share': {'lo': b['static_share']['p10'], 'hi': b['static_share']['p90'], 'target': b['static_share']['p50']},
        'warn_wide_share_max': b['wide_share']['p90'],
        'warn_same_move_adj_max': b['same_move_adj_share']['p90'],
    }
    return {
        'source': 'wing-v2/docs/ricks33/RicksClips_33_ShotAnalysis.json',
        'source_sha256': hashlib.sha256(raw).hexdigest(),
        'generator': 'wing-v2/scripts/ricks33_stats.py',
        'method': 'per-Short metric, then min/p10/p50/p90/max across the Shorts (linear percentiles). '
                  'cuts_per_min = shots / sum(durations) * 60. static_share inferred from camera_note containing "ثابت".',
        'long_shot_correction': 'Araby 2026-12-08 02:43-02:44 EET: dataset entries over 5 s contain angle changes the 1 fps '
                                'detector merged (eQR3pgMiUF0 shot 15). Superseded 2026-12-08 (Bible v4.0): long-shot, motion '
                                'and transition limits now come from src/pacing/ricks10_stats.json (10-video frame-level analysis).',
        'scope_v4': 'Bible v4.0: only the shot-length bands (cuts/min, mean, median, shares, shortest) and the camera-mix warnings '
                    'are taken from this file. Its transition mix (93% hard cuts) and its long-shot tail are not used.',
        'approved': 'Araby 2026-12-08 02:41 EET: "انا عايز بالظبط زي ما كان انت محلل 33 فيديو بتوع ريكس كليبس" / "نحن كل اللي غيرناه الشخصيات بس"',
        'n_shorts': len(data),
        'n_shots': len(all_shots),
        'pooled': {
            'over5_shots': sum(x['dur'] > 5 for x in all_shots),
            'over6_shots': len(over6),
            'over6_with_move_tag_not_static_note': sum(not is_static(x) for x in over6),
            'static_share': round(sum(is_static(x) for x in all_shots) / len(all_shots), 4),
            'wide_share': round(sum(x['camera_tag'] == 'wide_establish' for x in all_shots) / len(all_shots), 4),
        },
        'per_short': bands,
        'rules': rules,
    }


if __name__ == '__main__':
    out = json.dumps(build(), ensure_ascii=False, indent=2) + '\n'
    if '--check' in sys.argv:
        ok = OUT.exists() and OUT.read_text(encoding='utf-8') == out
        print('ricks33_stats.json is current' if ok else 'ricks33_stats.json is STALE: run python3 scripts/ricks33_stats.py')
        sys.exit(0 if ok else 1)
    OUT.write_text(out, encoding='utf-8')
    print(f'wrote {OUT.relative_to(ROOT)}')

# 0001 — Unify the environment standard's version label to `env-hq-v2`

- **Date:** 2026-12-07
- **Approved by:** Araby (instruction relayed via Kamal, 2026-12-07): the ACES environment upgrade is approved as the standard, named **env-hq-v2**; AgX stays banned (HR-09).
- **Type:** MINOR (CC-02) — version label only, no rule change. Bible v3.0 → v3.1.

## Problem
The same environment standard carried three numbers: the `envHQ.ts` header said `env-hq-v1`, the Lawyer env contact sheet said `env-hq-v2`, and the surfaces code and the Bible (SE-05, H-SE-05, v2-lineage changelog) said `env-hq-v3` / "envHQ v3". Agents could read these as three different standards.

## Exact diff
- `PRODUCTION_BIBLE_v3.md`: SE-05 "Materials (envHQ v3)" → "Materials (env-hq-v2)"; H-SE-05 "per envHQ v3" → "per env-hq-v2"; v2-lineage row "Env HQ v3" → "env-hq-v2 (… labelled "Env HQ v3" at the time …)"; version v3.0 → v3.1; new changelog row.
- Code comments only: `src/engine/envHQ.ts` (header v1 → v2; two "env-hq-v3" comments → v2), `src/films/lawyer/dressing.ts` (v1 → v2), `src/films/lawyer/film.ts` (v3 → v2).

## Checks and checklist items that change
None. No guard/QA/LINT logic, threshold or tag changes (CC-05 not triggered).

## Impact on Shorts in progress
None. No rendering value, bean colour or shape changes; renders are bit-identical.

## Left as history (not renamed)
Git branch `env-hq-v1` and commit messages; the retired v2-lineage Bible `CHANNEL_PRODUCTION_BIBLE.md` ("جودة البيئة v3", "env-hq-v1"); shader identifiers `hq2Wood` / `hq2Plaster` / `hq2Wear` / `hq2Rot` (code names, not version labels); the module name `envHQ`.

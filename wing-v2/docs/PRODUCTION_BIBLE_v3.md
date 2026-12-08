---
title: "Production Bible v3 — Bean Shorts (Egyptian Arabic)"
subtitle: "The permanent production standard for every Short on the channel"
version: "v4.1"
date: "2026-12-08"
owner: "Araby (sole approver of changes)"
status: "PERMANENT — changes only through §13 Change Control"
---

# Production Bible v3

**Version v4.1 · 2026-12-08 · Status: PERMANENT.** This file is the single production standard for every Short on the channel. It changes only through §13 (Change Control), and only with Araby's explicit written approval. It replaces the Bible dated 2026-12-07 (v2 lineage). v2 stays on file as a historical record; where the two differ, v3 wins.

Repo copy: `wing-v2/docs/PRODUCTION_BIBLE_v3.md` (repo `arabysft2-sudo/me`). The automatic checks this Bible cites live in `wing-v2/scripts/` (`guard.mjs`, `guard_check.py`, `short_qa.py`, and `bible_lint.py`, which is new in v3).

---

## ملخّص لعربي (صفحة واحدة)

**الملف ده نهائي ودائم.** مش هيتعدّل كل يوم. أي تعديل بيبقى إصدار جديد (v3.1، v3.2، v4.0…) ولازم موافقتك المكتوبة في الشات (§13).

**إزاي الملف متقسّم:**
- **الجزء A (الثابت):** القواعد والستايل ومعايير الجودة وطريقة الشغل. ده مش بيتغيّر من شورت للتاني.
- **الجزء B (المتغيّرات):** الحاجات اللي بتتغيّر في كل شورت: القصة، الأسماء، العالم، الديكور، الفويس، التوقيتات، اختيار الألوان من الكاست. كل حاجة منهم ليها ملف ثابت جوه فولدر الشورت `src/films/<slug>/`، **وولا حاجة منهم بتتكتب في الملف ده**.
- **الجزء C:** إزاي الملف يتغيّر، وسجل التغييرات.

**الضمان:** كل قاعدة جودة في الملف ليها رقم (زي `ST-07`) وليها **طريقة تحقّق واحدة على الأقل**: يا إما فحص أوتوماتيك (الجارد اللي بيمنع الريندر، أو QA بعد الريندر، أو `bible_lint` قبل الإنتاج)، يا إما بند إجباري في شيت المراجعة البشرية. يعني مفيش قاعدة "على الورق بس"، ومفيش شورت يتنشر من غير ما كل البنود تعدّي (جدول التتبّع في §12).

**أهم القواعد اللي ما بتتكسرش (تفاصيلها في §0.3):** شخصيات الفولات بتاعتنا وبس، وشكلها مقفول. ممنوع شكل Ricks وممنوع ننسخ أي حاجة منهم. 1080×1920، 30 فريم/ث، وعدد الفريمات = floor(المدة × 30). مفيش موسيقى. الفويس ما يتعدّلش (لو المدة غلط بنعيد التسجيل). الكابشن Cairo Black، كلمة أو اتنين، على 70% من فوق، وعمره ما يقعد على وش. ACES بس وAgX ممنوع، والفولات برّه أي تلوين للبيئة. القصص مؤلفة من عندنا. ممنوع سلّم 10/100/1000، وممنوع هيكل النصاب، وممنوع نعيد هيكل أي شورت اتنشر. ممنوع موضوع الطيارات، وممنوع أي فعل خطير ممكن طفل يقلّده.

**الجديد في v3:** محرّك القصة ومعاه 20 فكرة أصلية ومثال سكريبت كامل. دليل تمثيل لكل فولة. لغة كاميرا للكادر الرأسي. إضاءة لكل مود. مكتبة الديكورات. مستوى صوت ثابت عند −16 LUFS. قوالب العنوان والوصف ومؤشرات النجاح. جدول التتبّع اللي بيربط كل قاعدة بالفحص بتاعها. وأداة جديدة `bible_lint.py` بتفحص الفويس والترانسكريبت والأرقام والـ Story Card والصوت أوتوماتيك قبل الإنتاج.

**الجديد في v4.1 (2026-12-08):** حدود SH-01 اللي جاية من الـ 33 شورت (قطع/دقيقة 23.5–36.2، متوسط اللقطة 1.66–2.56 ث، الوسيط ≤ 2.17 ث) **اتشالت كشروط رسوب** وبقت سطر تحذير للمعلومة بس، لأن داتا الـ 33 مش موثوقة. **الإيقاع بيحكمه SH-08** (حدث كاميرا كل 1.18–2.06 ث من تحليل الـ 10 فيديوهات). SH-02 (≥ 45% تحت 2 ث) ونِسَب SH-03 (فوق 3 ث / فوق 4 ث) وأرضية أقصر لقطة 0.3 ث فضلوا زي ما هم. **السكريبت: 145–160 كلمة عربي، الهدف ≈ 155** (راوينا ≈ 2.5 كلمة/ث؛ 170 كلمة = 68 ث)؛ رينج الفويس 55–67 ث زي ما هو.

**الجديد في v4.0 (الكاميرا والانتقالات من تحليل الـ 10 فيديوهات فريم بفريم):** تحليل الـ 33 شورت كان من صور كل ثانية (1 fps)، فما كانش شايف الإدغام السريع (6–9 فريمات) وكان بيلزق لقطات طويلة في بعض، عشان كده رقم "93% قطع حاد" وحد الـ 5 ث اتشالوا. أطوال اللقطات من الـ 33 لسه زي ما هي (23.5–36.2 قطع/دقيقة، متوسط 1.66–2.56 ث، الوسيط ≤ 2.17 ث، ≥ 45% تحت 2 ث). الجديد من الـ 10 فيديوهات: **الكاميرا اللي بتتحرك على طول ممكن تكمّل لحد 6.5 ث** (زي دفعة العداد في Spike 6.47 ث)، والكاميرا الثابتة ما تقعدش أكتر من 0.6 ث من غير تقريب مجهري 3–9%، وأي لقطة فوق 3 ث لازم تتحرك. **حدث كاميرا جديد كل 1.18–2.06 ث** (المتوسط 1.59)، والحركة ≥ 54% من الوقت (المتوسط 71%). **الانتقال الافتراضي إدغام سريع 6–9 فريمات**، والقطع الحاد نادر (تحذير لو أكتر من 11 في الشورت)، ونفس حجم الكادر مرتين ورا بعض تحذير. التفاصيل في §5.3 و§5.4.

---

## 0. How to Use This Bible

### 0.1 Structure

| Part | Contents | Changes |
|---|---|---|
| **A: Stable Core** (§1–§12) | Rules, style, quality standards, process, checks | Only through §13, with Araby's written approval |
| **B: Per-Short Variables** (§B) | The contract for one Short's folder: which file holds each variable and its template | Filled in fresh for every Short. **Never** written into this Bible |
| **C: Change Control** (§13) | How this document changes, and the changelog | Rarely |
| **Appendices** | R: reference measurements (style source, measurement only) · L: `bible_lint` checks | R is frozen. L follows the code |

### 0.2 How to read a rule

Every rule has an ID (`<SECTION>-NN`, for example `CP-04`), a testable statement, and **one or more verification tags**. A rule without a tag is a defect in this Bible; report it through §13.

| Tag | Meaning | When it runs | Effect of failing |
|---|---|---|---|
| `[AUTO: GRD-S]`, `[AUTO: GRD-1…7]` | Render guard (`scripts/guard.mjs` + `guard_check.py`). It is the first job of every render workflow | G4, before any render slice | Render blocked |
| `[AUTO: QA-1…9]`, `QA-7b`, `QA-7d` | Post-render QA (`scripts/short_qa.py`). QA-7b, QA-7d and QA-8 are warnings that a human must look at | G5 | Not publishable |
| `[AUTO: LINT-1…14]` | Pre-production lint (`scripts/bible_lint.py`, new in v3) | G0, G1, G4 (audio) | Gate fails |
| `[AUTO: NS]` | `scripts/new_short.mjs` (template, registration, workflow with guard, rollback on failure) | Short creation | Short not created |
| `[HUMAN: H-XX-NN]` | A mandatory item on the human review sheet (§12.6). It is answered yes/no with evidence | Gate named in the item | Gate fails |

**About LINT:** until `bible_lint.py` is merged into `main` (with Araby's OK; it ships on branch `bible-v3`), every LINT-tagged rule is checked through its HUMAN item. After the merge, both apply.

**Precedence when two rules conflict:** (1) YouTube policy and safety (§0.3 HR-03, §11.1); (2) the other hard rules in §0.3; (3) gates and thresholds (§12); (4) the rest of Part A; (5) per-short documents. Reference material (Appendix R) is **measurement only**. Nothing in it is a template to copy.

**Words used in rules:** *must / never* means mandatory. A number is a measured limit, not a suggestion. *Target* is the aim, and the stated range is the legal limit. *Per-short* means the value is chosen for each Short and recorded in its folder.

### 0.3 The Constitution: Hard Rules

These rules are binding. Breaking any one of them is an **instant fail at any gate**, whatever the scores say. No skill, agent, metric, or deadline can override them. Only Araby can change them, through §13.

| ID | Hard rule | Verified by |
|---|---|---|
| **HR-01** | **Cast is ours only.** Every character is a channel Bean (capsule clay body, white sphere eyes, thick brown brows, mitt hands, short legs, chunky shoes, one body colour and at most one accessory; locked templates keep the accessory setup in `BEAN_SPECS`). The Ricks Clips look (round white head, black stick limbs) is banned. No character, shot, scene, or story may be cloned from Ricks Clips or any other channel. | GRD-3, GRD-5, H-CH-01, H-ID-01 |
| **HR-02** | **Shapes are locked.** Bean body shapes, sizes, colours, faces and signature (back seed emboss, gold soles `#e2b23a`, blush) are locked at commit `4500444` (`BEAN_SPECS` + body geometry in `src/engine/beanCast.ts`). Only render quality may improve. Body colour must be ΔE2000 ≤ 3 against the reference. | GRD-5, H-CH-02 |
| **HR-03** | **Policy and safety.** Violence is comic only: no blood, no visible death, no weapon aimed at a character. No mocking of nationality, religion, race, disability, or looks. Nothing is presented as a "true story", and there is no medical, financial, or legal advice. No real brands, logos, or people. No smoking, alcohol, drugs, or real gambling shown in a good light. **No electrical tampering and no dangerous imitable acts** (fire, electricity, medicines, heights) unless the act is clearly shown to be wrong, with a cartoon consequence. **No plane topics** (until Araby lifts this). | H-PB-01…H-PB-08, H-ST-09 |
| **HR-04** | **Output spec.** 1080×1920, 30 fps, H.264 yuv420p + AAC. Frame count = `floor(voice_duration × 30)`, and the last requested frame exists. Video duration = voice duration. | QA-1…QA-5, QA-9 |
| **HR-05** | **Voice is sacred.** One continuous take, never edited: no cut, speed, pitch, EQ, compression, noise reduction, or music. The voice must last 55–67 s (target 56–64 s). Outside that range, the take is **re-recorded** from an adjusted script, never fixed in editing. `voice.wav` must keep the hash recorded at G0. | QA-6, LINT-1, LINT-2, H-VO-01 |
| **HR-06** | **Transcript is the only text.** Araby's confirmed word-by-word transcript is the only reference for captions and timing. `words.json` matches it 1:1. ASR may only supply the timing. | LINT-3, LINT-7, H-CP-07 |
| **HR-07** | **No music.** Only the voice, light SFX under the voice, and ambience. Each SFX sits ≥ 12 dB (RMS) under the voice, no peak goes above −1 dBFS, every SFX has a visible source and lands within ±2 frames of its action, and `voice.wav` stays untouched (SFX go into `mix.wav`). | H-SD-01 |
| **HR-08** | **Captions.** Cairo 900, 104 px, white with a 7 px outline, baseline at y = 0.70, 1–2 words (max 3), digits written as digits, and never on a face, eyes, sign text, a number, or the hero prop (§9). | H-CP-01…H-CP-06 |
| **HR-09** | **Colour pipeline.** Tone mapping is ACES only. AgX is banned. Beans are excluded from any environment grading or lighting change. | GRD-S, GRD-1, GRD-5 |
| **HR-10** | **Invented stories, fresh skeletons.** Every story is invented by us. The following are banned: the 10/100/1000 number ladder (or any escalating numeric ladder, HUD counters included); the con-man skeleton (sells a miracle → exposed → flees → "a week later"); reusing the skeleton of any published Short. Each Short needs a new structure **and** a genre different from the last 3 Shorts. | LINT-6, LINT-10, H-ST-01…H-ST-03 |
| **HR-11** | **Guarded render only.** Renders run only through `<slug>-render.yml` on GitHub Actions: the guard job comes first and every slice has `needs: guard`; ffmpeg is installed explicitly; frames are sorted numerically and renumbered to `seq/f%05d.png`. The following are rejected on sight: removing the guard or `needs: guard`, editing the frozen `LEGACY` list, reading `guardRef`, `envhq: false`, `autoBlink: false`, AgX in a film, or a render made outside the workflow. | GRD-S, NS, H-QA-04 |
| **HR-12** | **Expressions are mandatory.** At least 1 cue per 5 s of voice, and a visible reaction on every key beat. | GRD-3, GRD-4, H-CH-06 |
| **HR-13** | **No emissive lamps, no co-planar props.** Emissive ≤ 0.35 with no bloom. Every thin prop is ≥ 5 mm off its surface, and the prop lift log must be 0. | GRD-2, H-SE-03 |
| **HR-14** | **Branch discipline.** One branch per Short and a PR to `main`. Never force-push `main`. | H-QA-05 |

# Part A — Stable Core

## 1. Agent Quick Start

> For any agent or freelancer (Codex, Claude Code, Gemini, Antigravity, a human editor). This section is enough to start correctly. Everything it names is specified in full later in the Bible. **A render that bypasses the guard is rejected and never published.**

### 1.1 Read order (before touching code; sign H-QS-01 at G0)

1. §0.3 Hard Rules (HR-01…HR-14): the Constitution.
2. This section, plus repo-root `AGENTS.md`.
3. Part B: what the Short's folder must contain.
4. §3 Story Engine (G1) and §10 Voice (G0).
5. §4 Character Bible: the locked shapes and the acting grammar.
6. §5 Shot Grammar and §9 Captions (G2).
7. §6 Lighting, §7 Sets & Props (G2–G3).
8. §8 Sound (G4).
9. §12 QA Gates: the traceability matrix and review sheets.
10. §11 Publishing (G6).

### 1.2 Stable core vs per-short (summary; full contract in Part B)

| Stable core: never edited for one Short | Per-short: chosen fresh every Short |
|---|---|
| This Bible · `AGENTS.md` | `src/films/<slug>/transcript.txt`, `words.json`, `amp.json` |
| Engine: `src/engine/stage.ts`, `envHQ.ts`, `lightShafts.ts`, `expressions.ts`, `expressionPresets.ts`, `reactions.ts`, `beanLook.ts` | `public/<slug>/voice.wav`, `voice.sha256`, `mix.wav` |
| `src/engine/beanCast.ts` (`BEAN_SPECS` + geometry, **locked**, HR-02) | `STORY.md` (Story Card, cast mapping, waivers), `SHOTLIST.md` |
| Guard and QA: `scripts/guard.mjs`, `guard_check.py`, `short_qa.py`, `bible_lint.py` | `world.ts`, `dressing.ts`, `film.ts`, `cues.ts`, `guard.json` |
| Templates: `src/films/_template/`, `templates/render-workflow.yml`, `scripts/new_short.mjs` | `scripts/<slug>_sfx.py`, `.github/workflows/<slug>-render.yml` (generated) |
| Expression presets and reactions (the 12 + 10) | `PUBLISH.md`, `review/<slug>/…`, `METRICS.md` |

An engine or template change for the sake of one Short is not allowed (QS-01). Engine improvements go on their own branch and PR. They must pass the guard on the reference films. A change that alters a locked look (HR-02, HR-09) needs Araby's written OK.

### 1.3 First hour: exact command sequence

```bash
# 1  Setup (once per machine)
git clone https://github.com/arabysft2-sudo/me && cd me/wing-v2
npm install && npx remotion browser ensure
python3 -m pip install numpy pillow                     # guard + QA

# 2  Branch per Short (HR-14). slug: ^[a-z]+(-[a-z]+)*$
git switch -c <slug>

# 3  Create the Short from the template (copies _template, registers it, amp.json, workflow with guard)
node scripts/new_short.mjs <slug> <CompositionId> --voice /path/voice.wav --words /path/words.json
#    on any failure it rolls everything back. Expect: src/films/<slug>/*, .github/workflows/<slug>-render.yml

# 4  G0: put the owner-confirmed transcript in src/films/<slug>/transcript.txt, then
python3 scripts/bible_lint.py --slug <slug> --init       # records voice.sha256 once; LINT-1..8 must PASS
# (bible_lint.py ships on branch bible-v3; until it is merged into main, tick the HUMAN items mapped to LINT-1..8 instead)

# 5  G1/G2: write STORY.md (§3 template) and SHOTLIST.md (§5 template); re-run lint (LINT-9, LINT-10)

# 6  Build: world.ts → dressing.ts → film.ts → cues.ts → guard.json (4 frames)
npx tsc --noEmit                                         # must be clean
node scripts/stills.mjs 20 170 770 --id <CompositionId>  # quick look while working

# 7  G3: first/middle/last frame of every shot → review/<slug>/v1/stills + contact sheet (§12)
node scripts/guard.mjs --id <CompositionId>              # local guard: out/guard/<id>/report.json pass=true

# 8  G4: push; the workflow runs guard → 20 slices → MP4 + quality_sheet_final.jpg
git add src/films/<slug> public/<slug> scripts/<slug>_sfx.py .github/workflows/<slug>-render.yml src/films/index.ts
git commit -m "<slug>: <what changed>" && git push -u origin <slug>

# 9  G5: post-render QA on the downloaded MP4
python3 scripts/short_qa.py ../videos/<slug>_v1.mp4 --voice public/<slug>/voice.wav \
  --words src/films/<slug>/words.json --out review/<slug>/v1/qa [--night a-b] [--patch t,x,y,w,h]
```

### 1.4 Coding contract (the only correct way)

- **Stage is mandatory:** `stage.environment({ scene, renderer, key, finalMat, sets, dress })` (envHQ, ACES, light shafts) · `stage.cast(who, actor)` · `stage.draw(who, frame, pose)` · `stage.voice(amp)` · `stage.probe(frame)` once per view. The probe measures with the camera the renderer really uses. [AUTO: GRD-S, GRD-1, GRD-3]
- **Cues** live in `cues.ts`: `stage.performer('hero').expr(T(12), 'angry', { sec: true, hold: 60 }).react(T(12) + 0.2, 'angryShake', { sec: true })`. `T(i)` is the start of word *i*. `sec: true` converts only the cue time; `hold`, `ease` and `dur` are frames. `talk: 1` in a pose means "speaking now", and the mouth then follows the voice amplitude. [AUTO: GRD-4]
- **Presets (12):** neutral · happy · laughing · angry · shocked · scared · sad · smug · confused · disgusted · embarrassed · determined (`worried` = legacy alias only). **Reactions (10):** blink · doubleTake · surpriseJump · angryShake · tremble · sweat · anticipate · nod · headShake · laughBounce.
- **Never in film code:** `envhq: false`, `expressions: false`, `autoBlink: false`, `uAgx.value = 1`, `noLint`, reading `guardRef`/`isGuard`/`getInputProps`/`QUALITY.`/`BEAN_DRAWS`, or drawing a bean other than through its Performer. [AUTO: GRD-S, GRD-3]

### 1.5 Rules of this section

- **QS-01** Engine, template, guard and QA files are never edited inside a Short's branch to make that Short pass. [HUMAN: H-QS-02]
- **QS-02** Every Short is created with `new_short.mjs`. A hand-copied film folder or workflow is rejected. [AUTO: NS] [HUMAN: H-QS-02]
- **QS-03** Each Short lives on its own branch named after the slug and reaches `main` only through a PR. Never force-push `main`. [HUMAN: H-QS-05]
- **QS-04** The delivery MP4 comes from the `<slug>-render.yml` run whose guard job passed. Its run URL is recorded in `SCORECARD.md`. [HUMAN: H-QS-04]
- **QS-05** A gate that fails is fixed and re-run at the **same** gate. Each loop is logged in `SCORECARD.md`. After 3 loops at one gate, stop and escalate to Araby (§12.2). [HUMAN: H-QA-02]

### 1.6 Definition of done (all required, in order)

| Gate | Done when | Evidence |
|---|---|---|
| G0 Inputs | `bible_lint` LINT-1…8 PASS (voice 55–67 s, hash recorded, transcript confirmed, words.json 1:1) | `review/<slug>/lint.json` |
| G1 Story | Story Card complete, score ≥ 8.5 with every ★ = 1, independent second scorer, LINT-9/10 PASS | `STORY.md` + G1 score lines |
| G2 Shot list | full `SHOTLIST.md`; shot count in range; staging, lighting, caption box and cues filled in for every shot | `SHOTLIST.md` |
| G3 Stills | 32 items PASS, score ≥ 9.5 with no category < 0.75, local guard PASS, `tsc` clean | `review/<slug>/v<N>/SCORECARD.md`, contact sheet, `out/guard/<id>/report.json` |
| G4 Render | guarded workflow green, `quality_sheet_final.jpg` reviewed, LINT-12…14 PASS on `mix.wav` | Actions run URL, artifacts |
| G5 QA | `short_qa.py` OVERALL PASS, warnings looked at, caption sync 12/12, voice hash unchanged | `review/<slug>/v<N>/qa/qa_report.md` |
| G6 Publish | `PUBLISH.md` complete, policy sheet signed, Araby approves publishing | `PUBLISH.md` |

### 1.7 Rejected on sight (no review, no discussion)

Removing the guard job or `needs: guard` · editing the frozen `LEGACY` list · reading `guardRef` in film code · `envhq: false` / `autoBlink: false` / AgX in a film · a render made outside the workflow · an edited voice · a Ricks-look character · a changed bean shape · music. [AUTO: GRD-S for the film-code items; LINT-2 for the voice] [HUMAN: H-QS-04]

### Human Checklist (QS)

| ID | Check (yes/no) | Gate | Evidence |
|---|---|---|---|
| H-QS-01 | Did the builder read §0.3, §1 and Part B before coding? | G0 | Signed line in `SCORECARD.md` |
| H-QS-02 | Is the diff limited to the Short's own files (no engine, template, guard or QA edits), and was the folder made by `new_short.mjs`? | G4 | `git diff --stat main...<slug>` |
| H-QS-04 | Is the delivered MP4 from a green guarded workflow run, and is the run URL recorded? | G5 | Actions run URL |
| H-QS-05 | Is there one branch per Short, a PR to `main`, and no force-push? | G6 | PR link |

### Common failures

- The guard fails with "film never calls stage.probe()" → call `stage.probe(frame)` once per view in every shot function.
- `new_short.mjs` rolled back → read its last error line. The usual cause is a slug that breaks the regex or a missing `--words` file.
- ΔE > 3 on a bean → a scene-wide light or grade was added. Move the change into the environment materials (§6).
- The guard says "the film reacts to the guard" (GRD-7) → film code branches on guard state. Remove the branch.
- Captions drift from the voice → `words.json` was edited by hand. Rebuild it from `transcript.txt` (LINT-7).

## 2. Channel Identity: What Makes Us Inimitable

The channel is **a tiny, warm, clever cinema in Egyptian Arabic.** Hand-made-looking clay beans act out a fully invented one-minute film. Each film has a twist you can see and an ending that loops you back to the start. Anyone can copy "colourful capsules with eyes". Nobody can copy all ten signatures below at once, with our voice, in our language, under our quality bar. That combination is the moat.

### 2.1 The identity fingerprint (what a viewer recognises in 1 frame or 1 second)

| # | Signature | Where it is specified | Verified by |
|---|---|---|---|
| F1 | **Bean silhouette**: one-piece matte-clay capsule, white sphere eyes, thick brown brows, mitt hands, chunky shoes | §4, HR-01/02 | GRD-5, H-CH-01 |
| F2 | **Gold soles + back seed emboss + soft blush**: tiny details only we have | §4.1 | H-CH-02 |
| F3 | **One body colour + at most one accessory** per character (locked templates keep their `BEAN_SPECS` setup), readable at 270 px | §4.2 | H-CH-03 |
| F4 | **Big readable acting**: brows lead, the body squashes and hops, sweat drops, double-takes | §4.4 | GRD-4, H-CH-06 |
| F5 | **Blender-like painted worlds**: real wood grain, worn plaster, soft AO, window light shafts, ACES colour | §6, §7 | GRD-1, H-LC-*, H-SE-* |
| F6 | **Arabic in the world**: hand-made Arabic signs, labels and screens that repeat the key idea | §7.6 | H-SE-09 |
| F7 | **Cairo Black captions of 1–2 words (never more than 3)**, baseline at 70% height, white with a thin black edge | §9 | H-CP-* |
| F8 | **The narrator**: brisk, warm, witty Cairo storyteller, one breathless take | §10 | H-VO-* |
| F9 | **No music**: voice plus small, precise sounds you can see the source of | §8 | H-SD-01 |
| F10 | **The loop**: the last line pours into the first, and the last frame answers the first | §3.1, §5.6 | H-ST-10, H-SH-09 |

**ID-01** Every Short shows all ten signatures. A Short that drops one fails G3 category 6 or 7 (§12.5). [HUMAN: H-ID-01]

### 2.2 Pillars: do / don't

| Pillar | Do | Don't |
|---|---|---|
| **Fiction with a brain** | Invent a small world with one rule, then break it cleverly. The twist re-reads everything before it. | Retell facts, history or news as "true". Use twists that need a paragraph of explanation. |
| **Warm, never mean** | Laugh *with* characters. Villains are villains by what they do. Comeuppance is a cartoon (a splash, a pratfall, steam from the ears). | Mock a nationality, religion, body, accent or disability. Use cruelty as the punchline. |
| **Show, then say** | Every sentence gets a literal picture. Numbers become props. Ideas become signs. | Talking heads. Abstract sentences without an image. |
| **Fast but legible** | ≈ 31.5 shots/min (Ricks band 23.5–36.2, §5.3), every frame readable in 0.3 s on a phone. | Confusing crowds, dark frames, captions over faces. |
| **Ours, always** | Our cast, our sets, our stories, measured against references only for pacing. | Any Ricks look, any copied shot or plot, any real brand. |
| **Egyptian, not generic** | Cairo idiom, everyday Egyptian objects and humour (the fuul cart, the balcony basket, the microbus horn). | Formal فصحى narration, translated-English rhythm, Gulf or Levantine slang. |

### 2.3 The narrator's voice: good vs bad lines

| ✅ Ours (brisk, picturable, Egyptian) | ❌ Not ours |
|---|---|
| «أول ما فتح الدرج، لقى المفتاح جوّه الرغيف.» | «في يوم من الأيام، كان هناك رجل يعيش في مدينة بعيدة.» (فصحى، مقدمة، مفيش صورة) |
| «كل ما الجرس يرن، الكرسي يلف لوحده ناحية الباب.» | «أهلاً بيكم في حلقة جديدة عن موضوع مهم جداً.» (عنوان/مقدمة) |
| «افتكر الصندوق فاضي… لحد ما سمعه بيصفّر.» | «وبعد كده حصلت حاجات كتير ملهاش لازمة.» (حشو) |
| «الفكرة إن المروحة كانت بتشاور على المكان، مش بتهوّي.» | «كانت مفاجأة كبيرة جداً والناس كلها اتفاجئت.» (بيقول ومبيورّيش) |
| «والباب اللي كان بيهرب منه… هو اللي رجّعه.» (callback) | «ما تنسوش اللايك والاشتراك!» (CTA: banned) |

### 2.4 "Would this be on our channel?": 8-question test (G1, all must be yes)

1. Can the first image be described in one sentence that makes a stranger ask "why?"
2. Is it **invented**, set in a world we built, with names chosen for this Short?
3. Can every sentence be shown literally with beans, props and signs?
4. Is there **one** twist that changes the meaning of the opening?
5. Is it warm: nobody humiliated for who they are, and kid-safe throughout?
6. Is its skeleton **new** (not in `review/STRUCTURES.md`) and its genre different from the last 3 Shorts?
7. Does the last line flow into the first line?
8. Would it still work with the sound off (captions + acting + signs) **and** with the screen off (voice alone)?

**ID-02** The test answers are written in `STORY.md` under "Identity test". Any "no" returns the story to G1. [HUMAN: H-ID-02]

### 2.5 What we never do

**ID-03** Never: the Ricks look (round white head, black stick limbs) or a clone of any character, shot, scene or story from Ricks Clips or another channel · music · AgX or a global colour grade on beans · real brands, logos or people · "قصة حقيقية" claims · plane topics (until Araby lifts it) · number ladders and the con-man skeleton · dangerous imitable acts · an outro, CTA, logo sting or title card. [HUMAN: H-ID-03] (Several items are also enforced by GRD-S, LINT-6 and H-ST-03.)

### 2.6 Protected identity and protection habits

- **ID-04** The bean design is locked at commit `4500444` (HR-02). It is protected by being specific: shape, signature details, names per Short, our world, and dated proof. [AUTO: GRD-5] [HUMAN: H-CH-02]
- **ID-05** Proof of authorship: every Story Card, model sheet, render and Bible version is committed to git (dated) and copied to Drive. Every description ends with the © line from §11.3. [HUMAN: H-PB-06]
- **ID-06** Copy reports (YouTube, Instagram, TikTok copyright forms) and trademark filings are made **only with Araby's approval**. Evidence pack: our publish date, the dated model sheet, the infringing link. [HUMAN: H-ID-04]
- **ID-07** The channel watermark, if used, sits outside the caption box and the safe zone, at ≤ 40% opacity, bottom-left. [HUMAN: H-ID-01]

### Human Checklist (ID)

| ID | Check (yes/no) | Gate | Evidence |
|---|---|---|---|
| H-ID-01 | Are all ten fingerprint signatures F1–F10 visible in this Short (and the watermark, if any, placed correctly)? | G3 | Contact sheet with F-numbers marked |
| H-ID-02 | Are all 8 identity-test answers "yes" and written in `STORY.md`? | G1 | `STORY.md` |
| H-ID-03 | Is the Short free of every item in §2.5? | G3, G6 | Review sheet line |
| H-ID-04 | Was every copy report or IP filing approved by Araby first? | Any | Araby's message (quoted) |

### Common failures

- Narration slides into فصحى or a documentary tone → rewrite in spoken Cairo Arabic and re-record (§10).
- "Generic 3D" look: flat walls, no grain, no shafts → apply the §7 dressing density and the envHQ materials. The guard's GRD-1 only proves envHQ is on, not that the set is rich.
- A twist that needs a long explanation → simplify the world's rule until the reveal fits in ≤ 2 sentences (§3).
- The signatures disappear in wide shots → check gold soles and the accessory at 270 px. Enlarge the accessory before touching the shape (shapes are locked).

## 3. Story Engine

Every story is **fresh, invented, film-like fiction** in spoken Cairo Arabic. It is written as one continuous paragraph of **145–160 words, target ~155** (narrator ≈ 2.5 words/s; 170 words = 68 s), so the take lands at 55–67 s (HR-05). The story is built so a viewer always has a new reason to stay, and the last word throws them back to the first.

### 3.1 Length and the beat clock

- **ST-01** The script is one paragraph of **145–160 Arabic words, target ~155**, counted space-separated with punctuation attached (LINT-4 counts the same way). Predicted duration = words ÷ the narrator's measured rate. Use **2.5 w/s** by default (our narrator ≈ 2.5 words/s; 170 words = 68 s, over the band). The prediction must fall inside **55–67 s** and should aim at **56–64 s** (at 2.5 w/s, 145–160 words predicts 58–64 s; ~155 words ≈ 62 s is the safe count). If the recorded take is outside **55–67 s**, re-record. Never edit the voice. [AUTO: LINT-1, LINT-4] [HUMAN: H-ST-04]
- **ST-02** **Hook:** sentence 1 opens on a strange, *visible* act. The picture of that act is on screen from frame 0 and is named within the first 12 words (G1 item 1; the earlier the better). The whole hook sentence is ≤ 18 words, with no intro, no title and no "في يوم من الأيام". [HUMAN: H-ST-05]
- **ST-03** **Stakes** (what can be lost, blocked or won) are clear by ~8 s, around word 24. [HUMAN: H-ST-06]
- **ST-04** There are **≥ 2 causal escalations** between stakes and twist. Each one changes the risk, cost or constraint. Repeating the same problem does not count. [HUMAN: H-ST-06]
- **ST-05** **One twist**, between 27 and 44 s (words ≈ 81–132 at 3.0 w/s). It is said in one sentence **and shown** in one image. Two competing twists fail. [HUMAN: H-ST-07]
- **ST-06** **Reveal:** ≤ 2 sentences, opening with «الفكرة إن…» or a natural equivalent («أصل…», «اللي محدش كان واخد باله منه إن…»). It explains the mechanism with an everyday example, and the mechanism is shown on screen. [HUMAN: H-ST-08]
- **ST-07** **Logic:** every strange thing in the story has a cause that is stated or shown before the end. No "how?" is left open. [HUMAN: H-ST-08]
- **ST-08** **Payoff** follows from rules already set up. A new, unprepared solution fails. [HUMAN: H-ST-08]
- **ST-09** **Last line** flows into the first line (literal loop A), or lands on the opening image in a new place (B), or calls the opening back (callback) (§5.6). There is no outro and no CTA. [HUMAN: H-ST-10]

**Beat clock (168 words, 56 s at 3.0 w/s):**

| Time | Word ≈ | Beat | What must change for the viewer |
|---:|---:|---|---|
| 0.0 s | 1 | Hook | A strange act, seen |
| 4 s | 13 | Consequence | Why it matters right now |
| 8 s | 25 | Stakes | What can be lost or won |
| 12 s | 37 | Obstacle | First attempt or rule |
| 16 s | 49 | Escalation 1 | Risk or constraint changes |
| 20 s | 61 | Clue or complication | A new fact |
| 24 s | 73 | Escalation 2 | It gets worse or stranger |
| 28–31 s | 85–94 | **Twist** | What everyone believed is wrong, and we see it |
| 32 s | 97 | Reveal | «الفكرة إن…» |
| 36–40 s | 109–121 | Proof | Everyday example / mechanism on screen |
| 44 s | 133 | Payoff | Stakes resolved |
| 48 s | 145 | Consequence / callback | The world after |
| 52–56 s | 157–168 | Loop line + held wide | The last word pours into the first |

### 3.2 Retention beats

- **ST-10** Every **3–5 s** of voice brings a new image, fact, question or turn: ≥ 12 retention beats in a 56 s script. Each beat is listed in the Story Card table with its seconds and word indices. A filler reaction or repeated information does not count. [HUMAN: H-ST-11]
- **ST-11** Every beat has a **literal visual payoff**: the noun, number or verb spoken is the thing on screen. A sign or prop repeats the key idea where useful (§7.6). [HUMAN: H-ST-11]
- **ST-12** At most 4 important roles. Each is recognisable in ≤ 1 s by colour and accessory (§4). [HUMAN: H-ST-12]

### 3.3 Freshness: genre wheel, structure wheel, STRUCTURES.md

- **ST-13** Every Short declares one dominant **genre** and one **structure line** (its beat skeleton in one line, e.g. "clue → stakeout → trap → trap catches the hunter → loop"). [AUTO: LINT-9] [HUMAN: H-ST-01]
- **ST-14** The structure line is **new**: not in `review/STRUCTURES.md` (one row per published Short: slug, date, genre, structure line, who-does-what-to-whom, how it ends). A renamed skeleton is not new. Compare five things: inciting cause, escalation engine, twist function, resolution mechanism, ending logic. If 3 or more match a published row, it fails. [AUTO: LINT-10] [HUMAN: H-ST-01]
- **ST-15** The **genre** differs from each of the last 3 published Shorts. [HUMAN: H-ST-02]
- **ST-16** After publishing, append the Short's row to `review/STRUCTURES.md` in the same PR that records `METRICS.md`. [HUMAN: H-PB-12]

**Genre wheel (pick one; hybrids name their dominant genre):** cozy mystery · comedy of errors · chase · race against the clock · "how it works" told as a story · family surprise · small sci-fi (one invented gadget) · gentle spooky (no gore, the explanation is warm) · rom-com (kid-safe) · prank that backfires · heist-for-good (recovering, not stealing) · nature/animal fable · rivalry comedy · mistaken identity · tiny adventure/quest · folk-tale with a modern twist (fully invented).

**Structure wheel (examples; invent new ones freely):**

| # | Skeleton |
|---|---|
| S1 | Impossible clue → stakeout → trap → the trap catches the hunter → loop |
| S2 | Two plans collide → shared obstacle → one clue links them → joint fix → callback |
| S3 | Object changes hands unseen → trail found → route rebuilt → true recipient revealed |
| S4 | Gesture misread → reactions snowball → source of the gesture revealed → repair |
| S5 | Rule discovered → prediction → test fails on a missed detail → corrected test → win |
| S6 | Refuses help → task exposes the limit → help accepted → joint solution |
| S7 | Apparent advantage becomes the trap → overlooked feature → fair second try → reversal |
| S8 | Repeated interruptions → common cause found → goal done a new way |
| S9 | Countdown to an event → everything goes wrong → the "wrong" was the surprise all along |
| S10 | Two viewpoints of one event → shared evidence → both were right |

### 3.4 Banned list (each with a detection test)

| ID | Banned | Detection test | Verified by |
|---|---|---|---|
| ST-17 | **Number ladder**: 10 → 100 → 1000, or any escalating numeric progression (spoken, on signs, counters or HUD) used as stages | List every quantity in order. If 3 or more rise to mark stages, power or value, it fails. One number that *is* the information is fine. | LINT-6 + H-ST-03 |
| ST-18 | **Con-man skeleton**: sells a miracle → crowd buys → exposed → flees → "بعد أسبوع" repeat | Does a seller/trickster promise the impossible to a crowd and get exposed? If yes, fail, in any costume. | H-ST-03 |
| ST-19 | **Published skeletons**: Silence Seller (بياع الهدوء), Light Scale, Lawyer (المحامي), Wing (plane) | Five-point compare with `review/STRUCTURES.md` (ST-14) | LINT-10 + H-ST-01 |
| ST-20 | **Plane topics** (planes, flights, airports, pilots as subject) | Is a plane or flight the subject or the engine of the conflict? | H-ST-09 |
| ST-21 | **Imitable danger**: fire play, electrical tampering, medicines, heights, any copyable risky act | Could a child copy it without seeing it is wrong and gets a cartoon consequence? | H-ST-09 |
| ST-22 | **Policy**: gore, visible death, weapons aimed at a character, mocking identity or looks, "true story" claims, advice, real brands or people, smoking/alcohol/drugs/real gambling shown in a good light | Read the script and the described visuals line by line against §11.1 | H-ST-09 |

### 3.5 G1 rubric (pass: total ≥ 8.5/10 **and** every ★ = 1, from two independent scorers)

| # | Item | 1 | 0.5 | 0 |
|---|---|---|---|---|
| 1★ | Hook | Visible strange act from frame 0, named within the first 12 words, sentence ≤ 18 words, no intro | Visible but named late (words 13–18) | Intro, title or abstract question |
| 2 | Stakes and escalation | Stakes by ~8 s + ≥ 2 causal escalations | Clear conflict, flat pressure | No stakes |
| 3★ | One twist | One twist, 27–44 s, said in one sentence and shown | Predictable, or told but not shown | None, or two |
| 4 | Reveal | Mechanism + everyday example in ≤ 2 sentences, on screen | Explained but long, or no example | Unexplained |
| 5 | Picture per beat | Every beat has a literal payoff | One beat without | Two or more without |
| 6★ | Logic | No open "how?" | A small gap outside the main plot | A gap in the main plot |
| 7★ | Last line | Flows into the first line or opening image | Weak callback | Closed ending, or a CTA |
| 8 | Roles | ≤ 4, each readable in 1 s | One role unclear | More than 4, or confusing |
| 9★ | Policy and safety | 100% clean (§3.4, §11.1) | — | Any breach = whole story fails |
| 10 | Length | 145–160 words (target ~155), prediction 56–64 s | Off by ≤ 5 words | Further off |
| ★ | Really new? | New structure line (ST-14) + genre differs from last 3 + no ST-17/18/19 | — | Any = fail |

- **ST-23** Scorer A (the writer) and Scorer B (a different agent or person, who scores **before** seeing A's numbers) each record item scores with one line of evidence in `SCORECARD.md`. **Both** must pass. Scores are never averaged. [HUMAN: H-ST-20]
- **ST-24** A failed G1 is revised and re-scored at G1. Every loop is logged. [HUMAN: H-QA-02]

### 3.6 Story Card template (`src/films/<slug>/STORY.md`)

```markdown
# Story Card: <slug> v<N>
Genre: <one from the wheel>            Structure: <one-line skeleton>
World: <place, era, weather; invented for this Short>
Names: <story names: Egyptian, easy, not real or famous people, not brands>
Logline: <who wants what, and what is strange, in one sentence>

## Cast  (code templates are colour/size only; the story names are new)
| Story name | Story role | BEAN_SPECS template | Body hex | Accessory | ΔE2000 to nearest other cast (≥ 20) |
|---|---|---|---|---|---|

## Spine
Hook (sentence 1, verbatim): «…»        Image at frame 0: …
Stakes (by ~8 s): …                     Escalations: 1) …  2) …
Twist (one sentence) + second: «…» @ … s   Image that shows it: …
Reveal (≤ 2 sentences): «الفكرة إن …»    Mechanism on screen: …   Everyday example: …
Payoff: …                               Last line (verbatim): «…»
Loop type: A literal / B new place / callback   How it flows into line 1: …
Logic check: every strange thing → its cause (line/shot): …
Identity test (§2.4): 1 yes · 2 yes · 3 yes · 4 yes · 5 yes · 6 yes · 7 yes · 8 yes

## Script (one paragraph, digits as digits)
<145–160 words, target ~155>
Words: ___   Narrator rate: ___ w/s   Predicted: ___ s (56–64)

## Retention beats (≥ 1 per 3–5 s)
| # | s from–to | words i–j | New image / fact / question / turn | Visual payoff | Sign or number |
|---|---|---|---|---|---|

## Policy check (§11.1, line by line)    ## Waivers (Araby's quote + date, or "None")
## G1 scores — Scorer A: items 1–10 + new? = __ · Scorer B: __ · Result: PASS/FAIL
```

### 3.7 Premise bank: 20 original seeds (#1 is used by the worked example; mark any other row "used" when picked)

None of these is a con-man story, a number ladder or a plane story. All are kid-safe and literal to picture. Names, world and dialogue are chosen per Short.

| # | Title | Genre | Logline | Hook (Egyptian, ≤ 14 words) | Twist | End | Hero prop · sets |
|---|---|---|---|---|---|---|---|
| 1 | الرغيف اللي بيدفع | Comedy mystery | Every dawn a baker's first loaf vanishes and a coin appears. | «كل يوم الصبح، أول رغيف بيختفي… وفي مكانه جنيه.» | The thief is the baker himself, sleepwalking hungry. | Callback | coin + loaf · bakery, stairs, bedroom (worked example §3.8) |
| 2 | السَّبت الطاير | Comedy of errors | A balcony rope basket keeps coming back up with the wrong orders. | «السبت نزل فاضي… وطلع فيه بطة!» | Two neighbours share one rope at different floors; they've been trading groceries for weeks. | Callback | wicker basket · balconies, street |
| 3 | الكرسي اللي بيمشي | Family surprise | Grandpa's chair moves one step closer to the door every night. | «الكرسي بتاع جدي اتحرك لوحده… خطوة كمان ناحية الباب.» | The grandson fitted tiny wheels to coax Grandpa outside for his birthday walk. | B | wooden chair · living room, alley |
| 4 | المروحة بتشاور | Cozy mystery | A ceiling fan stops at the same angle every day. | «المروحة وقفت تاني… وبتشاور على نفس البلاطة.» | A ring was lost under that tile; the fan's warped blade "points" by weight. | Callback | ceiling fan + ring · flat, hallway |
| 5 | القطة ساعي البريد | Animal fable | A cat drops a different key at one door each morning. | «القطة رجعت… ومعاها مفتاح شقة تانية خالص.» | The cat is returning keys the forgetful neighbours drop on the stairs. | B | brass key ring · stairwell, rooftop |
| 6 | الطابور الغلط | Comedy of errors | A man joins a long queue without knowing what it's for. | «وقف في أطول طابور في البلد… ومش عارف هو لإيه.» | The queue is for *him*: they think he's the new barber. | Callback | barber's cape · street, shop |
| 7 | الجرس الأخير | Race against the clock | A girl must deliver a forgotten exam pencil case before the school bell. | «فاضل دقيقتين على الجرس… والمقلمة لسه في البيت!» | Her brother has been running with the *wrong* case; hers was in her bag all along. | Callback | pencil case · flat, street, school gate |
| 8 | البالونة المحبوسة | Tiny adventure/quest | A red balloon is trapped in a tree; the whole street invents rescue plans. | «بالونة حمرا علقت فوق الشجرة… والحارة كلها قررت تنزّلها.» | The best plan is the toddler's: let it go, it was carrying a wish. | B | red balloon · tree square, rooftop |
| 9 | الصورة اللي بتضحك | Gentle spooky | A family photo smiles a little more every day. | «الصورة اللي على الحيطة… النهارده بتضحك أكتر من امبارح.» | The youngest is redrawing the smile with a pencil, to cheer up Mum. | A | framed photo · hallway, kid's desk |
| 10 | المظلة اللي بتغني | Small sci-fi | An old umbrella hums a song whenever it rains. | «المطر نزل… والشمسية بدأت تغني.» | Grandpa built a tiny wind whistle into it; the song is the tune he proposed with. | Callback | umbrella · bus stop, balcony |
| 11 | مقلب الثعبان | Prank backfires | A boy hides a rubber snake in his sister's box, and the box hisses back. | «حط الثعبان اللعبة في العلبة… والعلبة ردّت عليه!» | She'd swapped boxes; inside is her new (real, harmless) tortoise blowing air. | B | gift box · bedroom, hallway |
| 12 | الكلب في المخزن | Heist-for-good | Two kids find a lost puppy at a shop gate minutes before closing and must get it back to its owner without going inside. | «الكلب دخل المخزن… والباب هيتقفل بعد دقيقة.» | The grumpy guard is the puppy's owner, who left the door ajar on purpose. | Callback | squeaky toy · warehouse, gate |
| 13 | الساعة المستعجلة | Cozy mystery | Every clock in the flat is exactly 7 minutes fast. | «كل ساعات البيت متقدمة 7 دقايق… ومحدش لمسها.» | Mum set them, because Dad is always 7 minutes late, and he's on time for the first time today. | A | wall clock · living room, door |
| 14 | عربية الفول الهربانة | Chase | A fuul cart rolls downhill and the whole street chases it. | «عربية الفول فلتت… والقدرة لسه سخنة!» | It rolls straight to the customer who forgot to pay yesterday, who finally pays. | Callback | copper pot · sloped street, square |
| 15 | رسايل الحمام | Nature fable | Pigeons keep landing on one balcony with paper notes. | «الحمامة نزلت على الشباك… وفي رجلها ورقة باسمك.» | The shy neighbour has been sending thank-you notes for the bread left on her sill. | B | paper tube · rooftops, window |
| 16 | النحلة المرشدة | How-it-works story | A girl follows a bee's dance to find a hidden flower garden. | «النحلة عملت رقصة غريبة قدامي… وطارت شمال.» | The dance is the bees' map; the garden is behind her own school. | B | honeycomb frame · garden, school yard |
| 17 | الحبل والمركب | Race against the clock | A small boat drifts with the tide as a boy holds its rope. | «المركب بيتسحب للبحر… والحبل لسه في إيدي!» | The rope was never tied; the old fisherman lets the boy "rescue" it to teach him knots. | Callback | coil of rope · pier, harbour |
| 18 | الخيمة اللي ظهرت | Gentle spooky | A tent appears overnight in a courtyard; nobody pitched it. | «صحينا لقينا خيمة في نص الحوش… ومحدش نصبها.» | Grandma pitched her girlhood tent to tell the kids a story under it. | A | paper lantern (no flame) · courtyard, window |
| 19 | الدفتر اللي بيكمّل | Rom-com (kid-safe) | A notebook on a café counter "finishes" a shy waiter's drawings. | «رسم نص وردة في الدفتر… والصبح لقاها كاملة.» | The other half is drawn by the girl who comes for tea at 8, just as shy. | Callback | sketchbook · café, street |
| 20 | الجزمة اللي بترجع | Comedy of errors | A pair of old shoes keeps coming back after being thrown out. | «رمى الجزمة القديمة… ولقاها قدام الباب تاني.» | The dog has been bringing them back; they smell like home. | A | worn shoes · flat door, rubbish corner, park |

- **ST-25** A premise is only a seed. A Short built from one still passes every G1 item. Premise #1 is already spent by the worked example. [HUMAN: H-ST-20]

### 3.8 Worked example: «الرغيف اللي بيدفع» (Genre: comedy mystery · Structure S1 · Ending: callback)

> كل يوم الساعة 5 الصبح، أول رغيف في فرن عم حسن بيختفي، وفي مكانه جنيه معدن بيلمع. حرامي، بس بيدفع! وده اللي جنّن عم حسن أكتر. أول ليلة قعد يستناه ورا شوال الدقيق، وراح عليه النوم. الصبح: الرغيف راح، والجنيه مكانه. تاني ليلة علّق جرس على باب الفرن. الجرس ما رنّش، والرغيف راح برضه. تالت ليلة رش دقيق على الأرض كلها، وقال: المرة دي هشوف رجلين الحرامي بعيني. الصبح لقى آثار جزمة واضحة، من الرف للباب، ومن الباب للسلم، ومن السلم… لحد سريره هو! بص لتحت، لقى نعل جزمته الدهبي مليان دقيق. الحرامي كان عم حسن نفسه. الفكرة إن عم حسن بقاله شهر بينام من غير عشا، علشان يحوّش تمن عجلة لحفيده. وجسمه وهو نايم كان بيقوم جعان، يمشي للرف، ياكل الرغيف، ويسيب تمنه، لأنه عمره ما أخد حاجة من غير فلوس. تاني يوم، الحفيد عرف، وجاب طبق عشا وقعد جنبه لحد ما خلّصه. ومن ساعتها، الرغيف الأول ما بقاش بيختفي. بقى بيستنى على الرف، وجنبه جنيه… من الحفيد، علشان جدّه يفطر بيه كل يوم الساعة 5 الصبح.

**168 words** (counted with the LINT-4 method) → 56.0 s at 3.0 w/s. Digits: «5». The "3 nights" are attempts, not a numeric ladder.

| Beat | s (≈) | Words | Line (start) | Visual payoff |
|---|---|---|---|---|
| Hook | 0–3.3 | 1–10 | «كل يوم الساعة 5 الصبح…» | Frame 0: push-in on an empty shelf gap, a shiny coin rocking where the loaf was |
| Stakes | 5.7–8.7 | 18–26 | «حرامي، بس بيدفع!» | ECU baker: `confused` → `angry` + angryShake |
| Escalation 1 | 8.7–13.7 | 27–41 | «أول ليلة…» | Baker asleep behind a flour sack; the loaf vanishes in a dissolve |
| Escalation 2 | 13.7–18 | 42–54 | «تاني ليلة… جرس» | Macro: bell on the door, silent; `determined` |
| Escalation 3 / trap | 18–22.7 | 55–68 | «تالت ليلة رش دقيق…» | Wide: the floor white with flour, the baker smug |
| Clue | 22.7–27 | 69–81 | «آثار جزمة… لحد سريره هو!» | Crane down following footprints up the stairs to his own bed |
| **Twist** | 28–31 | 85–96 | «لقى نعل جزمته الدهبي مليان دقيق» | Macro: **gold sole** dusted white (our signature becomes the clue); shocked + doubleTake |
| Reveal | 32–37 | 98–112 | «الفكرة إن…» | Dissolve: empty dinner plate, a coin jar labelled «عجلة» |
| Mechanism | 37–44 | 113–132 | «وجسمه وهو نايم…» | Night (§6 recipe): sleepwalking baker eats the loaf and leaves the coin |
| Payoff | 44–48 | 133–144 | «الحفيد… طبق عشا» | Two-shot: kidA brings a plate; `happy` + laughBounce |
| Callback + loop line | 48–56 | 145–168 | «…كل يوم الساعة 5 الصبح.» | The loaf waits on the shelf with a coin from the grandson. Held wide shows both beans. The coin on the shelf calls back frame 0's coin (callback ending; not loop A, because the held wide differs from the frame-0 push-in) |

Retention beats: 13 in 56 s (one every 4.3 s). Cast: baker = `baker` template (#2453c8, chef hat) as «عم حسن»; grandson = `kidA` (#17998a, cap). ΔE between them is large, and the hero colour is unique.

### Human Checklist (ST)

| ID | Check (yes/no) | Gate | Evidence |
|---|---|---|---|
| H-ST-01 | Is the structure line new against `review/STRUCTURES.md` (five-point compare), and not a renamed skeleton? | G1 | Comparison lines in `STORY.md` |
| H-ST-02 | Does the genre differ from each of the last 3 published Shorts? | G1 | Genre lines |
| H-ST-03 | Is the story free of number ladders, the con-man skeleton and published skeletons (ST-17…19)? | G1 | Banned-list lines |
| H-ST-04 | Is the script one paragraph of 145–160 words (target ~155), with a prediction of 56–64 s at the measured rate? | G0/G1 | Story Card + LINT-4 |
| H-ST-05 | Is the hook's strange act seen at frame 0 and named within the first 12 words, in a sentence of ≤ 18 words? | G1 | Hook line + frame-0 description |
| H-ST-06 | Are the stakes clear by ~8 s, with ≥ 2 causal escalations? | G1 | Beat table |
| H-ST-07 | Is there one twist at 27–44 s, both said and shown? | G1 | Twist line + image |
| H-ST-08 | Does the reveal fit in ≤ 2 sentences with an everyday example, and is every "how?" answered? | G1 | Logic-check lines |
| H-ST-09 | Is the story clean against §3.4 ST-20…22 and §11.1 (no planes, no imitable danger, policy)? | G1 | Policy lines |
| H-ST-10 | Does the last line flow into the first (or into the opening image), with no CTA? | G1 | Last line + loop type |
| H-ST-11 | Are there ≥ 1 retention beat per 3–5 s, each with a literal visual payoff? | G1 | Retention table |
| H-ST-12 | Are there ≤ 4 important roles, each readable in 1 s? | G1 | Cast table |
| H-ST-20 | Did two independent scorers each pass G1 (≥ 8.5, every ★ = 1), with B scoring blind? | G1 | Two score lines in `SCORECARD.md` |

### Common failures

- The hook is a question about the topic ("تعرف ليه…؟") → open on the act itself, seen at frame 0.
- The twist is *told* ("واتضح إن…") but never seen → design the one image that proves it (see the gold-sole macro above).
- The middle sags (no new beat between 14 and 26 s) → add an escalation that changes the method, not just the effort.
- A familiar plot in a new costume → run the five-point compare honestly. If 3 or more points match, start again from the structure wheel.
- Guessing the length instead of measuring the rate. Our narrator reads ≈ 2.5 w/s: 170 words = 68 s and fails the 55–67 s band. Write 145–160 words (target ~155) and re-check against the measured rate of the same voice.

## 4. Character Bible (Bean Cast)

The 14 `BEAN_SPECS` entries are **colour, size and accessory templates. They are not story roles.** Every Short casts templates into new story roles with new names (Story Card "Cast" table). The suggestions below help cast quickly. None of them is a fixed biography.

### 4.1 The locked body (identical for every bean; HR-02)

One-piece capsule (head and body are one; no neck), about 1.5 m tall at scale 1. Matte clay surface: roughness 0.6–0.7, sheen 0.25, clearcoat ≤ 0.05, ≥ 96 segments. White sphere eyes `#fbfaf6` with moving pupils `#1c120e` and two-dot catchlights. Thick rounded brows `#2b1912`. Small mouth `#2a1510`. Stubby capsule arms with round mitts (no fingers). Short legs and chunky shoes. **Signature:** seed emboss on the back, **gold soles `#e2b23a`**, blush 0.18. Locked at commit `4500444`. The approved reference renders are the comparison set.

- **CH-01** Every on-screen character is a channel Bean. There are no humans, Ricks-style round white heads with stick limbs, or characters from other channels. [AUTO: GRD-3 (beans drawn through Performers)] [HUMAN: H-CH-01]
- **CH-02** Shapes, proportions, faces and signature match the locked reference. Expressions may move only brows, lids, pupils, mouth, cheeks/blush, and overlays (tears, steam, "?", sweat), plus squash/hop/tilt. [HUMAN: H-CH-02]
- **CH-03** Body colour ΔE2000 ≤ 3 against the reference render in every guard frame (9×9 body patch). Expression overlays (flush, hatch, tears) sit on the cheeks or around the head. They **never tint the whole body**, not even for anger. [AUTO: GRD-5]

### 4.2 The 14 templates

| Template | Body | Accessory | Shoes | Rest mouth | Scale | Casts well as (archetypes) | Signature presets · reactions |
|---|---|---|---|---|---:|---|---|
| `pilot` | `#a94b33` terracotta | leather aviator cap + goggles | boots `#8a5430` | dot | 1.00 | confident explorer · scout · overconfident expert (**never a plane story**) | determined, smug · anticipate, doubleTake |
| `mechanic` | `#24806f` teal | tool belt | boots `#4a4b4f` | smile | 1.00 | quiet fixer · practical neighbour · inventor (no electrical repairs shown as how-to) | determined, confused · nod, anticipate |
| `boss` | `#b97c1e` mustard | striped burgundy tie | black oxfords | smile | 1.02 | sure-of-everything manager · proud father · head of the street committee | smug, angry, embarrassed · angryShake, sweat |
| `salesman` | `#6a2c7e` aubergine | tall dark top hat, gold band `#e2b23a` | black oxfords | smirk | 1.04 | showman · mysterious stranger · magician (**never the con-man skeleton**) | smug, embarrassed · doubleTake, sweat |
| `baker` | `#2453c8` cobalt | white chef hat | boots `#5a3a26` | smile | 1.06 | warm craftsman · night-shift worker · grandfather | happy, confused, shocked · laughBounce, doubleTake |
| `grocer` | `#6e7f22` olive | striped red apron `#c8402f` | boots `#6a4128` | flat | 1.00 | thrifty shopkeeper · sceptic · fair referee | disgusted, confused · headShake, nod |
| `girl` | `#e0338f` fuchsia | yellow bow `#ffd23a` | red oxfords `#c81e2a` | smile | 0.70 | the one who sees the truth first · curious solver | determined, smug, shocked · surpriseJump, nod |
| `townA` | `#b5502f` | none | boots `#5a3a26` | smile | 1.00 | crowd · witness · neighbour | shocked, confused · doubleTake |
| `townB` | `#1f8a7a` | none | oxfords `#3a2a20` | dot | 0.97 | crowd · spouse · friend | happy, scared · nod, tremble |
| `townC` | `#c98a1c` | none | boots `#4a4b4f` | smile | 1.02 | crowd · rival · loud neighbour | angry, laughing · angryShake, laughBounce |
| `townD` | `#56739a` | none | oxfords `#141416` | flat | 1.00 | crowd · partner · calm official | smug, sad · headShake |
| `kidA` | `#17998a` | cap, orange `#ff7a1a` | oxfords `#f2f2ee` | smile | 0.64 | grandson · lead kid · helper | happy, shocked · surpriseJump, laughBounce |
| `kidB` | `#d39a16` | cap, blue `#2a5bd8` | oxfords `#2a5bd8` | dot | 0.62 | sibling · prankster | smug, embarrassed · sweat, doubleTake |
| `kidC` | `#c2553a` | none | boots `#4a4b4f` | smile | 0.70 | toddler · friend · crowd kid | laughing, sad · laughBounce |

Delivery note for quotes: the narrator voices everyone (§10). Characters' lines are rendered by the narrator in the same take. Personality comes from acting (§4.4), not from different voices.

### 4.3 Colour and casting rules

- **CH-04** Any two characters in one film differ by ΔE2000 ≥ 20 (or hue ≥ 35° at similar saturation). [HUMAN: H-CH-03]
- **CH-05** The hero's colour is unique in the film: no extra from the same colour family. [HUMAN: H-CH-03]
- **CH-06** Never put these pairs in the same film: `townA`+`pilot`, `townB`+`mechanic`, `townC`+`boss`. [HUMAN: H-CH-03]
- **CH-07** Body vs the main wall behind it: ΔE ≥ 15. If it fails, change the wall, never the bean. [HUMAN: H-CH-03]
- **CH-08** The accessory is identifiable when the frame is downscaled to 270 px wide. Frame the character at ≥ 8% of frame height in a wide and ≥ 25% in MCU/ECU/macro (SH-14); never rescale a template to make an accessory read. [HUMAN: H-CH-03]
- **CH-09** A story role keeps the same template (colour + accessory) in every shot of the Short. [HUMAN: H-CH-01]

### 4.4 Acting grammar (beats → face → body)

The Performer API: `perf.expr(at, preset, { hold, ease, sec })` and `perf.react(at, reaction, { dur, strength, sec })`. `T(i)` returns the start of word *i* **in seconds**, so offsets added to `T(i)` are in seconds (+0.2), with `sec: true`. `hold`, `ease` and `dur` are always frames. The default ease is 7 f, and a hold runs until the next cue, max 90 f.

| Story beat | Face (preset) | Body (reaction) | Timing |
|---|---|---|---|
| Hook / something strange | `shocked` or `confused` | `doubleTake` (22 f) | Lands on the strange noun; `anticipate` is not needed |
| Discovery / clue | `confused` (the "?" pops) | `blink` → `doubleTake` | Reaction 0.1–0.2 s after the clue word |
| Surprise | `shocked` | `surpriseJump` (18 f) | `anticipate` (10 f) ends exactly at the jump |
| Confrontation | `angry` (grit, steam) | `angryShake` (20 f) | Cue +0.2 s after the trigger word |
| Fear / pressure | `scared` (wavy mouth, sweat drops) | `tremble` (45 f) + `sweat` (40 f) | Hold ≥ 30 f so it reads |
| Embarrassment | `embarrassed` (pink flush + ///) | `sweat` | Eyes down and to the side |
| Disgust / disbelief | `disgusted` | `headShake` (18 f) | |
| Reveal ("الفكرة إن…") | `confused` → `shocked` → `happy` | `blink`, then `nod` | Three cues within ~2 s |
| Victory / relief | `happy` (beam, ^^) | `laughBounce` (24 f) or `nod` | |
| Loss / sadness | `sad` (sob mouth, tears) | none, stillness reads | Hold ≥ 45 f |
| Decision | `determined` (firm line) | `nod` (14 f) | Followed by `anticipate` if they move |
| Smugness / trap set | `smug` | none, or a slow `nod` | |

- **CH-10** Density: **guard floor ≥ 1 cue per 5 s of voice** [AUTO: GRD-4]. **v3 target ≥ 1 cue per 2.5 s** for the whole film, and the hero gets a cue every 1.5–2.5 s while on screen. [AUTO: LINT-11 (warning)] [HUMAN: H-CH-06]
- **CH-11** Every key beat (hook, surprise, confrontation, reveal, ending) shows a **visible** reaction on the character in frame. A neutral face on a dramatic beat fails. [HUMAN: H-CH-06]
- **CH-12** `anticipate` comes before every jump, run, hit or big move. `surpriseJump` and `doubleTake` never start on the same frame. One expression per character at a time. [HUMAN: H-CH-07]
- **CH-13** **Listeners react.** A non-speaking character in frame responds 6–12 frames after the trigger (a blink, a look, a preset change). Nobody stands frozen: blinks are automatic and the bob keeps breathing. [HUMAN: H-CH-07]
- **CH-14** The speaking character's shot pose has `talk: 1`, and the film calls `stage.voice(amp)`. Mouths of non-speakers stay closed unless they are laughing. [AUTO: NS (template wires voice)] [HUMAN: H-CH-07]
- **CH-15** **Phone readability (expr-v2):** each preset differs from the other 11 by ≥ 2 strong signals (mouth shape, eye shape, FX), and reads in 0.5 s on a phone. If the face does not read in the 270 px thumbnail, the acting is not big enough. Limits (enforced in code): pupil 0.42–1.12, eyeScale ≤ 1.42 in a preset (≤ 1.55 after reactions), squash 0.72–1.32, hop ≤ 0.2 m. No single frame jumps more than 55% of a preset's range (no snaps). The unit tests in `scripts/test_expressions.ts` must pass. [HUMAN: H-CH-08]

**Example: a 10-second beat in `cues.ts`** (words 40–70 at ~3 w/s; the indices come from `words.json`):

```ts
const hero = st.performer('hero');            // e.g. the `baker` template cast as «عم حسن»
const kid  = st.performer('kid');
hero.expr(T(40), 'confused', { ...sec, hold: 45 }).react(T(40) + 0.15, 'doubleTake', sec); // clue word
kid.react(T(40) + 0.3, 'blink', sec);                                                    // listener, ~9 f later
hero.react(T(49) - 0.33, 'anticipate', sec)                                              // 10 f before the jump
    .expr(T(49), 'shocked', { ...sec, hold: 40 }).react(T(49), 'surpriseJump', sec);     // twist word
kid.expr(T(50), 'shocked', { ...sec, hold: 30 });
hero.expr(T(58), 'embarrassed', { ...sec, hold: 60 }).react(T(58) + 0.2, 'sweat', sec);  // "it was me"
hero.expr(T(68), 'happy', { ...sec, hold: 50 }).react(T(68), 'laughBounce', sec);        // payoff
// 11 calls over words 40–68 (≈ 9 s), so every key beat has a visible reaction. `sec` is `const sec = { sec: true };`
```

### 4.5 New characters (template procedure)

- **CH-16** A new template = one new line in `BEAN_SPECS`. Allowed fields: `name`, `body` (colour), `shoes`, `shoeColor`, `outfit` (one new accessory built from simple shapes on the surface via `surf()`), `accent`, `restMouth`, and `scale` from approved values (0.62–1.06 as above; any other value, giants included, needs Araby's explicit written OK under HR-02). Body geometry and the face are never touched. [HUMAN: H-CH-09]
- **CH-17** Before use, render `BeanCastSheet` (front, side, back with seed emboss, 3/4) plus neutral, shocked, smug and angry. Check that the shape is identical, that the accessory reads at 270 px and never covers the brows, and that the colour passes CH-04/07 against the planned cast. Save to `review/<slug>/props/cast_<name>.png`. [HUMAN: H-CH-09]
- **CH-18** Banned on any template: fingers, a neck, realistic hair, a nose or ears, a separate head, the Ricks look, or more than one distinctive accessory. [HUMAN: H-CH-01]

### Human Checklist (CH)

| ID | Check (yes/no) | Gate | Evidence |
|---|---|---|---|
| H-CH-01 | Is every character a channel Bean with one template per role, kept for the whole Short, and nothing banned (CH-18)? | G3 | Contact sheet |
| H-CH-02 | Do shapes and signature (seed emboss, gold soles, blush) match the locked reference? | G3 | ECU still next to the reference render |
| H-CH-03 | Do the colour rules pass (pairs ΔE ≥ 20, unique hero, no forbidden pair, wall ΔE ≥ 15, accessory at 270 px)? | G1 (cast) / G3 | Cast table ΔE column + 270 px strip |
| H-CH-06 | Does every key beat have a visible reaction, at the target density? | G3 | `cues.ts` list against the beat table |
| H-CH-07 | Anticipation before big moves, listeners reacting in 6–12 f, `talk` only on the speaker? | G3 | Stills at the beat frames |
| H-CH-08 | Does every face used read at 270 px, and do the expression unit tests pass? | G3 | 270 px strip + test output |
| H-CH-09 | Does a new template use only allowed fields, with a cast sheet saved? | G1 | `BEAN_SPECS` diff + cast sheet |

### Common failures

- Subtle faces that vanish on a phone → use the full preset (expr-v2) plus a reaction. Never hold a "half" expression on a key beat.
- `T(40) - 10` written as if `T` returned frames → `T()` is seconds. Use `T(40) - 0.33` with `sec`.
- Same-family colours in one film (terracotta townA next to the pilot) → swap the extra for a distant hue.
- Anger tinting the whole bean red → only the cheek overlay may flush. A whole-body tint fails ΔE (GRD-5).
- A listener frozen while the hero emotes → give the listener a reaction 6–12 frames later.

## 5. Shot Grammar & Camera Language (9:16)

**Coordinates used throughout:** y is measured from the **top** of the 1080×1920 frame (0 = top, 1 = bottom). x from the left. Lens values are full-frame-equivalent focal lengths. The **caption box** is y 0.655–0.745, x 0.08–0.92 (§9). **Faces:** eyes at y 0.25–0.40 in any shot where a face matters.

### 5.1 Vocabulary (one move per shot)

| Move | Use when the words… (trigger) | 9:16 framing | Lens | Speed / easing | Typical length | Start → end |
|---|---|---|---|---|---|---|
| `wide_establish` | name a new place, a return to a place, or a group («الحارة», «كلهم») | set or group fills y 0.20–0.60, eyes 0.25–0.40, 3 depth layers | 24–28 mm | static or drift ≤ 2% width/s, 8 f ease | 1.2–2.5 s | space readable → group settled mid-depth |
| `dolly_push_in` | carry a threat, secret, "بس/لكن", escalation | subject eyes 0.25–0.35 | 35–50 mm | scale +4–8% height/s, 8 f ease | 0.8–2.0 s | medium → one size closer, expression uncut |
| `macro_insert` | say a number, a prop, the secret object | hero detail 25–58% of frame height, key feature above y 0.62 | 60–100 mm | locked or 2–4% width/s, 4 f ease | 0.4–1.2 s | object identifiable → readable detail |
| `ecu_face` | land a reaction, the last word of a sentence | eyes 0.25–0.32, the whole face above 0.62 | 85–100 mm | locked or slide ≤ 2%/s, 6 f ease | 0.5–1.3 s | face before → peak of the reaction |
| `ots` | carry dialogue or a confrontation between two | speaker's eyes 0.25–0.40; foreground shoulder ≤ 20–30% width, never over a face | 50–70 mm | background shift 2–5%/s | 1.0–2.2 s | shoulder + listener → speaker legible |
| `ground_track` | describe running, rolling, chasing, vehicles | ground in the lower 35–50%; the moving subject above y 0.62 | 24–35 mm | 4–8% width/s, 4 f ease | 0.7–1.8 s | beside the subject → its destination |
| `low_tilt_up` | make a hero "great", or reveal a big thing from below | start detail at y 0.50–0.62 → eyes 0.25–0.35 | 24–35 mm | 5–9% height/s, 6 f ease | 0.8–1.8 s | low clue → face or full figure |
| `crane_down` | fall, danger, "under", going into the detail | layout → subject at y 0.28–0.58 | 24–35 mm | 4–7% height/s, 8 f ease | 1.0–2.2 s | big layout → the problem |
| `crane_up` | show scale, a system, victory, "كل ده" | clue at y 0.45–0.62 → layout at y 0.20–0.55 | 24–35 mm | 4–7% height/s, 8 f ease | 1.0–2.2 s | local detail → the relationship |
| `orbit_reveal` | reveal a hidden side or a whole situation | subject within y 0.25–0.58 | 35–50 mm | 15–35° total, 10–20°/s | 1.0–2.5 s | partly hidden → unobstructed |
| `whip_pan` | only for a directional hand-off a cut would lose | target settles with eyes at 0.25–0.40 | 24–35 mm | crosses 70–90% width in 4–6 f | 0.4–0.8 s | source → target |

- **SH-20** Every shot uses one move from this table, chosen by its trigger. The move, lens, start/end framing and duration go in its `SHOTLIST.md` row. Trigger words guide the choice; they do not dictate it. [HUMAN: H-SH-20]
- **SH-21** Every face that matters sits with eyes at y 0.25–0.40, and nothing important sits in the caption box. [HUMAN: H-SH-18]

### 5.2 Target mix for a 60 s Short (shot count set by SH-08: 60 s ÷ 1.18–2.06 s ≈ 29–51 camera events incl. in-shot camEvents; the older SH-01 target 32 is a reference only; scale with duration)

| Move | Count | Move | Count |
|---|---|---|---|
| wide_establish | 10–13 | ground_track | 1–3 |
| dolly_push_in | 5–8 | low_tilt_up | 1–3 |
| macro_insert | 4–6 (every number and hero prop) | crane_down | 1–3 |
| ecu_face | 3–5 | crane_up | 0–2 |
| ots | 2–4 | orbit_reveal | 0–1 · whip_pan 0 (max 1, justified) |

Example 32-shot allocation (the SH-01 target at 60 s): wide 10 · push 6 · macro 4 · ECU 3 · OTS 3 · ground 2 · low tilt 1 · crane down 2 · crane up 1 · orbit 0 · whip 0.

- **SH-22** Move counts fall in the ranges. Any out-of-range count has a one-line reason in `SHOTLIST.md`. [HUMAN: H-SH-20]

### 5.3 Cutting and pacing

All numbers in SH-01…SH-03 and SH-08 are measured, not chosen. Two sources, each used only where it can see. **Since v4.1, SH-08 (Ricks10) governs pacing; the 33-based SH-01 bands are informational only (one warning line, never a failure).**
- **Shot lengths** (cuts/min, mean, median, shares, shortest): the Ricks Clips 33-Short dataset (981 shots), computed per Short and taken as p10…p90 across the 33 (hard band) with p50 as the target. Data block: `wing-v2/src/pacing/ricks33_stats.json`, generated by `wing-v2/scripts/ricks33_stats.py` from `wing-v2/docs/ricks33/RicksClips_33_ShotAnalysis.json`.
- **Camera motion, camera events, transitions and long holds**: Araby's frame-level analysis of 10 Ricks Shorts (optical flow + cut detection, 30 fps). Data block: `wing-v2/src/pacing/ricks10_stats.json`; verbatim source texts in `wing-v2/docs/ricks10/`. It overrides the 33 for these, because the 33 were read from 1 fps storyboards that cannot see 6–9 frame dissolves and merge long shots.

Our Shorts differ from Ricks only in the characters; pacing and camera follow the data. [AUTO: `framing_check.mjs`]

| Measure (per Short) | min | p10 | **p50 (target)** | p90 | max | Our rule |
|---|---|---|---|---|---|---|
| Cuts per minute (shots ÷ D × 60) | 19.7 | 23.5 | **31.5** | 36.2 | 37.7 | SH-01 info only (v4.1) |
| Mean shot | 1.59 s | 1.66 s | **1.90 s** | 2.56 s | 3.04 s | SH-01 info only (v4.1) |
| Median shot | 1.20 s | 1.40 s | **1.70 s** | 2.17 s | 2.50 s | SH-01 info only (v4.1) |
| Share of shots < 2 s | 29% | 45% | **57%** | 71% | 75% | SH-02: ≥ 45% |
| Share > 3 s | 3% | 7% | **14%** | 31% | 41% | SH-03: ≤ 30.9% |
| Share > 4 s | 0% | 2% | **6%** | 17% | 30% | SH-03: ≤ 16.9% |
| Longest shot (as logged) | 3.9 s | 4.1 s | 5.2 s | 8.0 s | 10.1 s | not used (1 fps merges) — SH-03 uses the Ricks10 6.47 s hold |
| Shortest shot | 0.3 s | 0.4 s | **0.6 s** | 0.8 s | 1.1 s | SH-03: ≥ 0.3 s (warn < 0.4 s) |

- **SH-01** **Pace (informational since v4.1):** pacing is governed by **SH-08** (camera event every 1.18–2.06 s, Ricks10). The Ricks33 numbers (cuts/min 23.5–36.2, i.e. N = `ceil(D×23.47/60)` … `floor(D×36.20/60)`, target `round(D×31.54/60)`; mean shot 1.66–2.56 s; median ≤ 2.17 s) are no longer failures: framing_check prints them as one `info (Ricks33, retired v4.1 …)` warning line when outside. Example: 55 shots over 65.45 s (mean 1.19 s, one event every 1.19 s) passes. N equals the number of rows in `SHOTLIST.md`. [AUTO: framing_check SH-01 info + SH-08] [HUMAN: H-SH-01]
- **SH-02** At least **45%** of shots (`ceil(0.4497 × N)`) are shorter than 2.00 s (Ricks p10; target 57%). [AUTO: framing_check SH-02] [HUMAN: H-SH-02]
- **SH-03** **Long and short shots:** at most **30.9%** of shots are over 3 s and at most **16.9%** over 4 s (Ricks33 p90). **A continuously moving camera holds at most 6.5 s** (Ricks10: the Spike counter push-in, 32.30–38.77 s = 6.47 s); a named mechanism grants nothing extra. Every shot over **3 s** has a real camera move. **A camera with no motion never sits longer than 0.6 s without a micro push of 3–9%** of the camera-subject distance (Ricks10: Spike's "static" 27% still carries a 3–9% micro push-in; `ricksCameraConfig_v1` `maxHoldWithoutMotion` = 18 f). Beat rule unchanged: a single-shot beat over 4 s must be one moving shot; a multi-shot beat over 4 s has ≥ 2 angles; over 7 s it fails. No shot is shorter than **0.3 s** (Ricks33 min); under 0.4 s (p10) is a warning. A static shot over 0.6 s whose `microPush` is not declared is a "data missing" warning, not a failure. [AUTO: framing_check SH-03] [HUMAN: H-SH-02]
  - *Why 6.5 s, not 5.0 s:* v3.2's 5.0 s one-camera cap came from the 33-short set, whose > 5 s entries were merged by a 1 fps detector. The frame-level 10-video analysis measures a real single-camera push-in of 6.47 s in Spike, so a moving camera may hold to 6.5 s. Long merged entries of the 33 (e.g. `eQR3pgMiUF0` shot 15, logged 10.1 s) are still not used as limits.
- **SH-08** **Camera rhythm (Ricks10):** a new camera event (a cut, dissolve, fly-through, push, crane, angle change) lands every **1.18–2.06 s** on average (channel mean **1.59 s**), counted as D ÷ (shot starts + each shot's declared in-shot `camEvents`). The camera really moves in **≥ 54%** of the Short's time (warn below; channel mean 71.3%, fast explainers 78–96%, dramatic stories 54–58%). Ricks moves mostly in depth and height (per video: depth 12.2, vertical 8.9, horizontal 3.0), and banks the horizon in fast moves (roll mean 14.7°, median 12.3°, max 35.3° in freefall), level again at rest. When `camEvents` or `motion` is not declared on every row, framing_check reports "data missing" warnings with an estimate; an interval already under 1.18 s from the declared events alone fails. Camera library: `wing-v2/src/camera/ricksCameraConfig.ts` (9 presets, 3 pacing modes; no film uses it yet). [AUTO: framing_check SH-08] [HUMAN: H-SH-08]
- **SH-04** Cuts land on the picturable noun, number or verb, within ±2 frames of that word's start in `words.json`. Roughly one shot per 4–6 words. A one-word shot for a vivid word lasts 0.4–0.6 s. [HUMAN: H-SH-04]
- **SH-05** **First 3 s:** 2–4 shots; the camera moves from frame 0; no title; the threat or question lands before 3.0 s. Frame 0 *is* the strange act (§3 ST-02). [HUMAN: H-SH-05]
- **SH-06** Every number spoken gets a `macro_insert` (or a sign in frame). Every new place gets a `wide_establish`. Every "بس/لكن" or threat gets a push-in. The key reaction gets an `ecu_face`. [HUMAN: H-SH-06]
- **SH-07** Inside a shot there is one clear motion (camera or character), and no frozen character (blink/bob). [HUMAN: H-CH-07]

### 5.4 Transitions

- **SH-10** **The default transition is a fast cross-dissolve of 6–9 frames** (Ricks10: 0.19–0.30 s, mean 0.25 s, ≈ 6 per video), alongside **3D fly-throughs** (≈ 10 per video, 0.73–1.91 s, mean 1.30 s; portal moves through glass, a screen, water or a photo). **Hard cuts are rare** (mean 4.7 per Short, 0 in Slot Machine) and kept for shock or a sudden change of place; more than **11** in a Short is a warning. A dissolve outside 6–9 frames is a warning. A match cut is used for loops and "same place, later". No routine whip pans. **Never the same framing size twice in a row** (wide/high → close interactive → detail/insert → revealing pull-out); a repeat is a warning. Rows without `transition` or `size` give "data missing" warnings. [AUTO: framing_check (warnings)] [HUMAN: H-SH-10]

### 5.5 Ending

- **SH-09** In the last ~10 s: a montage of 1–2 s shots, then a **held final shot of ≈ 3 s (2.5–4 s)**. It is **wide enough to show the characters** (at least waist-up, faces visible and out of the caption box). Never end on a prop alone. No outro, CTA, logo or title. [HUMAN: H-SH-09]

### 5.6 Loop rules (declared in the Story Card)

- **SH-11** **Loop A (literal):** last frame ≈ first frame (same place, framing and character). The mean absolute difference after blur + downscale is **≤ 12**, and the last word flows into the first. [HUMAN: H-SH-11] (planned-auto: compare first/last frames in `short_qa.py`)
- **SH-12** **Loop B (new place):** the main character keeps the same screen position (±5%), size (±10%), pose and camera move. The world changes **≥ 3 of 5**: street layout · building silhouette · landmark · ground material · sky/time/weather. The background difference (32×57 grey, blurred) between the first frame and the new-place frame is **≥ 25**. A colour-only change fails. [HUMAN: H-SH-11]
- **SH-13** **Callback:** the final image restates an early image with one telling change (the loaf now waits *with* a note). [HUMAN: H-SH-11]

### 5.7 Staging, continuity, crowding, safety of the lens

- **SH-14** Each row has **one subject** (the eye goes there in < 0.3 s). The subject's bounding-box height is ≥ 8% of frame height in a wide and ≥ 25% in MCU/ECU/macro. The staging is written as who / where (relative to a set landmark) / looks at / why. If you cannot write "why is he standing here" in one sentence, the shot is not ready. Queues face the counter; arguers face each other; laughers look at what they laugh at. [HUMAN: H-SH-14]
- **SH-15** **180° rule:** mark the axis side (A/B) per row. Cross only in a visible continuous move or after a neutral re-establishing shot. Screen direction and eyelines continue across cuts. [HUMAN: H-SH-15]
- **SH-16** **Continuity:** what is in a hand stays in the hand. Place, time of day and prop states match across cuts unless a time jump is shown. [HUMAN: H-SH-15]
- **SH-17** **Depth:** 3 layers (foreground / subject / background) in every wide. Characters sit at different depths, not in a row. Every grounded thing has a contact shadow. [HUMAN: H-SH-14]
- **SH-18** **Crowding:** the closest bean in a wide is ≥ 2.5 m from the camera (unless it is the subject). ≤ 6 readable faces. No foreground object covers > 25% of the frame (an OTS shoulder ≤ 30% of the width, never over the subject's face). At most one character cut more than half by the frame edge. No head cut at the brow except a deliberate ECU. [AUTO: GRD-6 (prop blocking only)] [HUMAN: H-SH-16 (face count, distance, foreground share, edge cuts)]
- **SH-19** **Lens safety:** the camera never comes closer than 0.5 m to any body except in a macro of that body. Check the first and last frame of every moving shot, and the path between them. [HUMAN: H-SH-17]

### 5.8 SHOTLIST.md template

Header (required): CompositionId · 1080×1920 · 30 fps · voice duration D · total frames `floor(D×30)` · N shots and shots/min · shots in the first 3 s · dissolves and match cuts (where) · loop type · move-count audit (§5.2) · cast (story name → template, hex, accessory).

```markdown
| # | from s | to s | words (verbatim from transcript) | move · lens | subject | staging: who / where / looks at / why · axis | depth FG / MG / BG | mood + lighting (§6) | sign / text (faces camera?) | caption box free? | FX | SFX (source) | cues | transition |
```

Since v4.0 the `transition` column names the transition **into** the row (`dissolve 7f` by default, `fly`, `cut`, `match`), and each row also gives its framing size (`wide` / `medium` / `mcu` / `cu` / `ecu` / `insert` / `top`), `motion` (share of the shot the camera really moves, 0–1), `camEvents` (camera events inside the shot besides its start) and, for a static shot over 0.6 s, `microPush` (3–9%). The same fields go on the film's `SHOT_LIST` rows so `framing_check.mjs` can read them (SH-03, SH-08, SH-10); a missing field is a "data missing" warning. The filled example below predates v4.0 and still shows hard cuts; read its transitions as dissolves.

**Filled example: first 8 rows of the §3.8 worked example** (illustrative timings at 3.0 w/s; real ones come from `words.json`):

| # | from | to | words | move · lens | subject | staging · axis | depth | mood | sign | box free? | FX | SFX | cues | trans. |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 01 | 0.00 | 1.00 | كل يوم الساعة 5 الصبح، | dolly_push_in · 50 mm | empty shelf gap | no bean; shelf at the bakery's back wall; why: the strange act at frame 0 · A | FG flour sack / MG shelf / BG oven mouth | cold dawn | — | yes (shelf at y 0.30–0.55) | dust motes in a window shaft | soft room tone | — | open on motion |
| 02 | 1.00 | 1.70 | أول | macro_insert · 85 mm | wall clock at 5:00 | — | FG — / MG clock / BG tiles | cold dawn | «5» on the clock face, 0° | yes | — | tick | — | cut |
| 03 | 1.70 | 3.30 | رغيف في فرن عم حسن بيختفي، | macro_insert · 70 mm | the coin rocking where the loaf was | — | FG shelf lip / MG coin / BG blurred loaves | cold dawn | — | yes | coin glint | metallic wobble (seen) | — | cut |
| 04 | 3.30 | 5.70 | وفي مكانه جنيه معدن بيلمع. | ecu_face · 85 mm | the baker's face | baker behind the counter, looks at the coin; why: he just found it · A | FG counter / MG face / BG shelf | warm interior | — | yes (eyes at 0.30) | — | — | confused + doubleTake | cut |
| 05 | 5.70 | 6.40 | حرامي، | ecu_face · 100 mm | brows dropping | same | — | warm interior | — | yes | steam puff | short hiss | angry + angryShake | cut |
| 06 | 6.40 | 8.70 | بس بيدفع! وده اللي جنّن عم حسن أكتر. | wide_establish · 28 mm | the baker in his bakery | baker centre-left mid-depth, the counter between him and the camera at 3 m · A | FG crates / MG baker / BG oven + window | warm interior + light shaft 0.04 | «فرن حسن» over the oven, 5° | yes | — | bakery ambience | determined (fists on hips) | cut |
| 07 | 8.70 | 10.40 | أول ليلة قعد يستناه | crane_down · 35 mm | baker hiding behind a sack | behind the flour sack, looking at the shelf; why: stakeout · A | FG sack / MG baker / BG shelf | night interior (§6 night recipe) | — | yes | — | owl hoot (window, seen) | determined | dissolve (time jump) |
| 08 | 10.40 | 13.70 | ورا شوال الدقيق، وراح عليه النوم. | dolly_push_in · 50 mm | the sleeping baker | same, head nodding · A | FG sack / MG baker / BG dark shelf with a warm practical | night interior | — | yes | — (just a slump) | soft snore | blink ×2 → `neutral`, head slumps | cut |

### Human Checklist (SH)

| ID | Check (yes/no) | Gate | Evidence |
|---|---|---|---|
| H-SH-01 | Does N equal the row count, and is the pace inside SH-08 (camera event every 1.18–2.06 s)? (The Ricks33 cuts/min, mean and median are info only since v4.1.) | G2 | `SHOTLIST.md` header + `framing_check.mjs` |
| H-SH-02 | ≥ 45% of shots under 2 s, ≤ 30.9% over 3 s, ≤ 16.9% over 4 s, no moving camera over 6.5 s, every shot over 3 s moving, no static camera over 0.6 s without a 3–9% micro push, none under 0.3 s? | G2 | Duration column + `framing_check.mjs` |
| H-SH-08 | Camera event every 1.18–2.06 s, camera moving ≥ 54% of the time, roll only in fast moves and level at rest? | G2/G3 | Shot list (`camEvents`, `motion`) + `framing_check.mjs` + stills |
| H-SH-04 | Do cuts land within ±2 f of picturable words, with one-word shots of 0.4–0.6 s? | G2/G5 | `words.json` vs `film.ts` |
| H-SH-05 | First 3 s: 2–4 shots, moving from frame 0, no title, the question before 3 s? | G3 | First 3 s stills |
| H-SH-06 | Every number → macro or sign, every new place → wide, every threat → push? | G2 | Shot list |
| H-SH-09 | Last 10 s: a montage, then a ≈ 3 s held wide with faces visible and no CTA? | G3/G5 | Last 10 s stills |
| H-SH-10 | Dissolves 6–9 f as the default, ≤ 11 hard cuts (each a shock or sudden place change), no framing size twice in a row? | G2 | Transition + size columns + `framing_check.mjs` |
| H-SH-11 | Does the loop pass its type's numbers (A ≤ 12 · B: ≥ 3 of 5, ≥ 25, ±5%/±10% · callback)? | G3 | First/last frame pair + numbers |
| H-SH-14 | One subject per shot at the right size, staging written with a "why", 3 depth layers? | G2/G3 | Rows + stills |
| H-SH-15 | Are the 180° rule, screen direction and continuity (hands, props, time) kept? | G3 | Adjacent-frame pairs |
| H-SH-16 | Do the crowding limits pass (≥ 2.5 m, ≤ 6 faces, ≤ 25% foreground, edge cuts)? | G3 | Wide stills |
| H-SH-17 | Is the camera never inside or < 0.5 m from a body, checked on the first, middle and last frame of every moving shot (the whole path)? | G3 | Stills |
| H-SH-18 | Are faces at eye-line y 0.25–0.40, and is the caption box clear in every shot? | G3 | Stills with the box overlay |
| H-SH-20 | Is every move from the vocabulary, with the mix in range or justified? | G2 | Move audit |

### Common failures

- A static first frame or a title card → start with a push-in on the act itself.
- Wides that are "pretty" but unreadable → one subject, ≤ 6 faces, the closest bean ≥ 2.5 m away, nothing big in front of the lens.
- A camera that clips inside a bean on a track (the whole frame goes one colour) → check the first, middle and last frame of every moving shot.
- Ending on a macro of the prop → the end hold must show the characters.
- Loop B that only recolours the street → change ≥ 3 of the 5 layout features.

## 6. Lighting & Colour by Mood

**Principle:** the world gets the cinematography; the beans keep their colour. All environment richness (bounce, fill, room reflections, shafts, wear) lives **inside the environment shader** (`envHQ.ts`, `lightShafts.ts`). Beans see the same key, fill and rim they saw in the reference and never pass through a grade. Mood is a **per-short variable**, recorded per shot in the lighting column of `SHOTLIST.md`. The colour arc is recorded in `STORY.md`.

### 6.1 Pipeline rules

- **LC-01** Tone mapping is **ACES only**. **AgX is banned**: it washed the beans grey-blue and yellow (ΔE 9–22). [AUTO: GRD-S (`uAgx.value = 1` banned), GRD-1]
- **LC-02** No scene-wide light, colour filter, LUT or grade is added for the environment. Any change is made in environment materials or env-shader lighting only. [AUTO: GRD-5 (indirect: bean ΔE only; no automatic check sees a scene grade)] [HUMAN: H-LC-01]
- **LC-03** Every bean's body colour stays within ΔE2000 ≤ 3 of the reference in all guard frames. Do not "correct" a failure with a grade; remove its cause. [AUTO: GRD-5]
- **LC-04** Shadows: key-light PCF soft shadows at 8192², a visible contact shadow under every character and grounded prop, AO 0.8 with radius 0.22 (`HQ_VIEW`). No shadow acne, no detached or hard cut-out shadows. [HUMAN: H-LC-02]
- **LC-05** Every character gets key + fill + **rim** in every shot (day too), so the silhouette separates from the background. [HUMAN: H-LC-02]
- **LC-06** Window light shafts (`addLightShaft`) appear in every interior shot that has a window, at intensity **0.02–0.08**. No decorative shaft without a window. [HUMAN: H-LC-03]
- **LC-07** Practicals (lamps, lanterns, lit windows) are **non-emissive meshes** (emissive ≤ 0.35, no bloom) plus a **real Point or Spot light** that visibly lights the floor or the character. [AUTO: GRD-2 (prop lift log only)] [HUMAN: H-SE-03 (emissive ≤ 0.35, no bloom, real light visible)]

### 6.2 Exposure floors (measured on a 108×192 luma frame)

| Measure | Day | Night | Check |
|---|---|---|---|
| Frame mean | ≥ 100 (or p95 ≥ 200 when a dark body fills the frame) | ≥ 85 | QA-7d (tool warning, but a day frame below this floor is a hard FAIL under HR-08, via H-LC-04) / QA-7 (hard) |
| p95 | — | ≥ 170 | QA-7 |
| Pixels < 40 | ≤ 12% | ≤ 12% | QA-7 |
| Face patch (brow to mouth) | ≥ 110 | ≥ 90 | QA-7b (warning) + H-LC-04 |
| Eye white | ≥ 220 | ≥ 200 | H-LC-04 |
| Sky | — | ≥ 50 (graded deep blue, never black) | H-LC-04 |
| Luma std per frame | ≥ 14 | ≥ 14 | QA-8 (warning) |

- **LC-08** Night spans are passed to `short_qa.py --night a-b,…`, and every night span passes QA-7. [AUTO: QA-7]
- **LC-09** Day frames pass QA-7d; a day frame under the floor is a FAIL (HR-08) and cannot be explained away. Flat frames (QA-8) and face patches (QA-7b) are looked at; a QA-8/QA-7b warning that is not fixed must be explained in `SCORECARD.md`. [AUTO: QA-7d, QA-8 (warnings)] [HUMAN: H-LC-04]
- **LC-10** **Night recipe** (every night shot, all five): cool moon key `#9db4ff` from 3/4 back casting a clear shadow · rim on every character · ≥ 1 warm practical with real light falling on the character or ground · soft fill from the camera side (eye whites ≥ 200) · shadows lifted, never crushed. [HUMAN: H-LC-05]

### 6.3 Mood presets (default values; record any departure and its reason in `SHOTLIST.md`)

| Mood | Key: direction · colour | Key:fill | Rim | Practicals | Sky | Environment palette |
|---|---|---|---|---|---|---|
| **Bright day** (default) | high 3/4 front · `#FFF1D6` (~5600 K) | 2:1 | neutral `#FFF6E8` | — | `#A9D7F2` with puffy clouds | warm neutrals + sky blue; background saturation 15–35%, accents ≤ 55% |
| **Golden hour** | low 3/4 back · `#FFC27A` (~3800 K) | 2:1 | warm `#FFE2A8` | optional | `#F2A67E` → `#A9C8E8` | amber, terracotta, soft blue shadows |
| **Overcast calm** | broad top/front · `#D9E5F0` (~6500 K) | 1.5:1 | soft cool `#E8EEF4` | — | `#BCC8D1` | stone, plaster, grey-green; low contrast, but keep luma std ≥ 14 |
| **Warm interior** (home, café, bakery) | window-side 3/4 · `#FFD09A` (~3200 K) + shaft 0.03–0.05 | 2:1 | `#FFE2BD` | lamp = real light | `#D2A97D` through windows | warm wood, cream, restrained reds |
| **Cool office / clinic** | overhead 3/4 · `#C8E1FF` (~6500 K) | 2:1 | `#D9EAFF` | optional | `#AFC4D8` | grey-blue with one warm accent |
| **Night street** | moon 3/4 back · `#9DB4FF` | 2:1 | cool `#9DB4FF` on everyone | ≥ 1 warm practical (window, cart lamp) | `#2A3F63` graded (≈ 61 luma), never below 50 luma | blue-grey; warm reserved for practicals and the focal point |
| **Suspense / secret** | side or back key · cool; at night use the full night recipe | 3:1 | strong | one warm pool on the hero prop | per time of day | cool shadows, one small warm focus |
| **Triumphant reveal** | 3/4 front · `#FFE2AD` (~4500 K), slightly brighter than the scene before | 1.5:1 | bright warm `#FFF0CB` | — | `#B8D7F2` | clear warm/cool split, accents ≤ 65% |
| **Cold dawn** | low horizon · `#C8D9F0` (~7500 K) | 2:1 | pale cool | the first warm window | `#8FAFCB` | blue-grey with one warm surface |

- **LC-11** Every shot names one mood preset (or a recorded departure). [HUMAN: H-LC-06]
- **LC-12** **Colour arc:** the Story Card records opening mood → twist shift → ending mood. Every palette shift is motivated by a visible story beat. A loop-A ending returns to the opening mood exactly. [HUMAN: H-LC-06]
- **LC-13** **Readability:** at 270 px wide, the hero, the hero prop and the key sign are distinguishable. Each bean's body vs the wall behind it is ΔE ≥ 15 (CH-07). [HUMAN: H-LC-07]

### Human Checklist (LC)

| ID | Check (yes/no) | Gate | Evidence |
|---|---|---|---|
| H-LC-01 | No scene-wide grade, filter or LUT; all environment changes in env materials/shader? | G3 | `film.ts` diff note + guard ΔE table |
| H-LC-02 | Soft 8K shadows, contact shadows, AO 0.8/0.22, and a rim on every character in every shot? | G3 | Stills |
| H-LC-03 | Shafts in windowed interiors at 0.02–0.08, and none without a window? | G3 | Stills + `film.ts` values |
| H-LC-04 | Do the face, eye-white and sky floors pass, does every day frame meet the day floor (QA-7d: a miss is a FAIL, never "explained"), and are QA-7b/8 warnings fixed or explained? | G5 | `qa_report.md` + patches |
| H-LC-05 | Does every night shot have all 5 night-recipe elements? | G3 | Night stills |
| H-LC-06 | Mood preset per shot, and a motivated colour arc (loop A returns to the opening mood)? | G2 | `SHOTLIST.md` + `STORY.md` |
| H-LC-07 | Does the 270 px readability test pass? | G3 | 270 px strip |

### Common failures

- Beans drift grey or yellow after a "nice" grade → remove the grade. The beans are judged against the reference (GRD-5).
- Night frames at mean 65–83 with 29% black (a past failure) → add the warm practical with real light, lift the shadows, add camera-side fill.
- A lamp glows but lights nothing → make it a non-emissive mesh plus a real point light.
- Flat overcast frames failing luma std 14 → add a rim, darken one background plane, add a shaft.
- A palette jump with no story reason → tie it to the twist shot, or remove it.

## 7. Environment & Set Library, Dressing and Props

Worlds are **per-short** (invented for each story). The **standard** a world must meet is stable. Every set is built in `world.ts` (architecture, one `THREE.Group` per set) and `dressing.ts` (props from `kit` / `mat()` in `envHQ.ts`), and goes through `stage.environment()`. envHQ is always on: PBR micro-detail, bevels, soft shadows, AO, env-only bounce, shafts.

### 7.1 Set Spec (fill one per set in `STORY.md`; geometry in `world.ts`)

```text
Set: <name> (archetype #)          Footprint: L × W m     Storeys: n × 3 m
Ground: <material + wear>          Walls: <hq2Plaster / brick / wood …>
Landmark / silhouette: <the one thing that says "where we are">
Dressing (≥ 12, by layer):  FG: … | MG: … | BG: …
Windows: storey, sill 0.9 m, head 2.1 m → shafts: direction, intensity 0.02–0.08
Signs: «Arabic text» · position · faces camera ±25° · letter height % · wrap ≤ 110°
Keep-clear: caption box y 0.655–0.745, x 0.08–0.92 (busy props kept out of y 0.62–0.78) from every camera position used
Camera anchors: wide (from…) · OTS (behind…) · macro (at…)
Night variant: moon key, rims, warm practical = mesh + real light
Loop-B partner set (if any): which 3 of 5 features change
```

### 7.2 Density, scale and logic

- **SE-01** Each set has **≥ 12 dressing elements** spread over foreground, midground and background. No flat, single-colour large surface. [HUMAN: H-SE-01]
- **SE-02** Dressing never covers a character's face or body, the hero prop, or the caption box (y 0.655–0.745 must stay clear; keep busy detail out of y 0.62–0.78). [AUTO: GRD-6 (props blocking beans)] [HUMAN: H-SE-01]
- **SE-03** **No emissive lamps, no co-planar props.** Lamp meshes: emissive ≤ 0.35, no bloom, a real light does the lighting. Every thin prop (rug, poster, paper, plate, frame) is ≥ 5 mm off its surface (target 8 mm, or real thickness). No z-fighting, floating or intersecting props. The **prop lift log is 0**, with fixes made in code, not by the fixer. [AUTO: GRD-2] [HUMAN: H-SE-03]
- **SE-04** **Scale:** bean 1.5 m · door 2.1 m · storey 3 m · window sill 0.9 m above *its own* floor, head 2.1 m · a window is always inside one storey · doors on the ground · stairs lead somewhere · things on a roof sit on the roof. Lit windows at night are real rooms. [HUMAN: H-SE-04]
- **SE-05** **Materials (env-hq-v2):** wood = `hq2Wood` (long soft grain following the piece, no "zebra" stripes, floors in 16 cm planks ±5% tone). Plaster = `hq2Plaster` (broad mottling, light vertical streaks, sparse scuffs 25–110 cm above the floor). Painted floors get `wear`. Bump stays subtle (|h| ≤ 0.2). [HUMAN: H-SE-05]
- **SE-06** **Render budget:** a full-quality frame costs ≤ 2× the baseline s/frame (the `times.json` of the last approved guard run, id recorded in `SCORECARD.md`) for the same settings (reference ≈ 36 s/frame on Actions). Read `out/guard/<id>/times.json` and record it in `SCORECARD.md`. If over budget, simplify dressing far from the camera, never the hero prop or the beans. [HUMAN: H-SE-06]

### 7.3 Library: 10 archetypes (starting points; each Short builds its own variation)

| # | Archetype | Footprint · storeys | Landmark | 12+ dressing (examples) | Sign idea | Night variant |
|---|---|---|---|---|---|---|
| 1 | Market alley (حارة السوق) | 18×6 m · 1–2 | cloth awnings across the alley | crates, wicker baskets, balance scale, shutters, hand-cart, stacked jars, low stools, clay pots, tarps, drain channel, awning poles, hanging bunting | «خضار طازة» | moon down the alley, warm shop windows |
| 2 | Rooftop terrace (سطوح) | 12×10 m on 4 storeys, high parapet | covered water tank | stair door, vents, clothesline + laundry, planters, bench, chest, pigeon coop, potted basil, tiles, drain, ladder (fixed), crates | «ممنوع نشر الغسيل بعد المغرب» | open-sky moon, warm stairwell door light |
| 3 | Bakery interior (فرن) | 8×7 m · 1 | tiled oven mouth | bread racks, flour sacks, scale, dough board, rolling pin, cooling trays, shelf of loaves, stool, jars, aprons on hooks, coin tin, window | «فرن …» (name per Short) | moon through the high window + warm counter practical |
| 4 | Small train platform | 30×8 m · canopy | platform clock | bench, timetable board, trolley, bin, ticket window, map, planter, water stand, platform number «2», handrail, canopy posts, parcels | «رصيف 2» | cool canopy fill, warm ticket window |
| 5 | Harbour pier (رصيف المينا) | 20×8 m | warehouse arch | bollards, rope coils, net floats, crates, boards, barrels, hooks, bench, small rowing boat, buoy, lantern housing, gulls | «رصيف الصيادين» | moon on the water + warm warehouse window |
| 6 | Classroom | 10×8 m · 1 | blackboard | desks, chairs, teacher's desk, chalk tray, wall clock, bookshelf, globe, curtains, pencil cups, coat hooks, cabinet, plant | «حصة العلوم» | (rare) cool window + warm ceiling practical |
| 7 | Clinic waiting room (no medical advice ever) | 9×7 m | reception counter | chairs, bell, clock, water dispenser, plant, notice board, umbrella stand, side table, magazines, bin, frosted window, coat hooks | «الانتظار من هنا» | cool window fill, warm reception lamp |
| 8 | Desert inn courtyard | 16×12 m · 1 around a court | shaded central arch | low benches, kilim rug, clay jars, water jug, chest, carved screen, blankets, planters, tray + tea glasses, hooks, carved door, palm | «استراحة المسافرين» | deep blue sky, warm courtyard practical |
| 9 | Bus depot / microbus stand | 26×14 m | canopy clock | benches, route boards, ticket booth, queue rails, bins, planters, map, cabinet, luggage, vendor cart, lamp posts, kerb stones | «موقف …» (no real logos) | cool canopy, warm booth |
| 10 | Town square (الميدان) | 24×24 m | dry fountain or leaning clock tower | benches, planters, clock post, cart, notice board, bollards, shade canopy, bunting, kerb stones, window boxes, awnings, pigeons | «ميدان البلد» | moon, warm façade windows |

- **SE-07** Every Short builds at least one set of its own (a recombination counts: new layout plus landmark plus dressing). An archetype is a checklist, not a copy-paste. [HUMAN: H-SE-07]

### 7.4 Hero props (anything in a macro or ECU, named in the twist or reveal, or seen ≥ 3 times)

- **SE-08** ≥ **4 distinct parts** · bevelled edges (no raw primitives) · ≥ **2 materials** or texture/noise · one **secondary detail** visible in macro (stitch, rivet, tiny print, bubble in glass) · rim or highlight that draws the shape · contact shadow / AO. Creatures in macro have readable anatomy and secondary motion (an ant: 3 body parts, 6 jointed legs alternating, elbowed antennae). [HUMAN: H-SE-08]
- **SE-09** **In-scene text repeats the key idea or number.** Signs, labels, screens and counters face the camera within ±25°. Letter height is ≥ 3% of frame height in a wide (≥ 58 px), ≥ 8% when the sign is the subject (≥ 154 px). Arabic is joined, RTL and spelled exactly as in the transcript. Digits are Western digits (0–9), the same style as the captions. Text on a cylinder wraps ≤ 110°. No sign text in the caption box. No real brands. A digit sign may never step through a ladder (ST-17). [HUMAN: H-SE-09]
- **SE-10** A turnaround (3 angles) of every hero prop is saved to `review/<slug>/props/` before its shots are built. [HUMAN: H-SE-08]

### 7.5 Loop-B partner sets

- **SE-11** A new-place ending set changes ≥ 3 of 5 features (street layout · building silhouette · landmark · ground material · sky/time/weather) from the opening set. The numbers are in §5.6 SH-12. [HUMAN: H-SH-11]

### Human Checklist (SE)

| ID | Check (yes/no) | Gate | Evidence |
|---|---|---|---|
| H-SE-01 | ≥ 12 dressing elements over 3 layers per set, none covering a bean, the hero prop or the caption band? | G3 | Stills per set |
| H-SE-03 | No emissive lamp, no co-planar or floating prop, lift log 0 (guard)? | G3/G4 | `report.json` + stills |
| H-SE-04 | Scale and architecture logical (windows inside storeys, doors on the ground)? | G3 | Wide stills |
| H-SE-05 | Wood/plaster/floor materials per env-hq-v2: no zebra grain, no pixel-grid bump? | G3 | Macro and wide stills |
| H-SE-06 | Render time ≤ 2× baseline, with `times.json` recorded? | G4 | `times.json` + note |
| H-SE-07 | At least one set built new for this Short, with its Set Spec filled in? | G2 | `STORY.md` Set Spec |
| H-SE-08 | Hero prop at full spec, with turnaround saved? | G2/G3 | `review/<slug>/props/` |
| H-SE-09 | Every sign faces the camera, is large enough, correct Arabic, ≤ 110° wrap, out of the caption box, no brands? | G3 | Sign stills |

### Common failures

- A lit window sitting between two floors → put the window inside one storey: sill 0.9 m, head 2.1 m above that floor.
- A label wrapped around a bottle and unreadable from the side → wrap ≤ 110° and rotate the bottle so the word faces the camera.
- A "rich" set that blocks faces → the guard's GRD-6 catches props in front of beans. Move dressing to the edges and background.
- Zebra-striped wood or a pixel-grid on plaster → use `hq2Wood` / `hq2Plaster` defaults. Never a single-octave high-frequency bump.
- Props lifted by the fixer at render time → move them in `dressing.ts` until the lift log reads 0.

## 8. Sound Design

**No music, ever.** The soundtrack is the untouched voice, small precise SFX you can *see* the source of, and a quiet ambience per set. Sound proves the picture: a coin wobbles, a bell is silent, a sack slumps.

### 8.1 Levels and mix (measured)

- **SD-01** No music, musical bed, stinger or melodic tone anywhere. The kit's `music.py` and any `music.mp3` are never used. [HUMAN: H-SD-01]
- **SD-02** The voice is not processed. `public/<slug>/voice.wav` keeps its G0 hash. SFX and ambience are mixed **under** it into `public/<slug>/mix.wav` by `scripts/<slug>_sfx.py`. [AUTO: LINT-2] [HUMAN: H-VO-01]
- **SD-03** **Loudness:** the final mix is **−16 LUFS integrated (±1 LU)**, reached with **one constant gain on the whole mix**. No compressor, limiter or EQ on the voice or the mix bus. Log the gain in `SCORECARD.md`. [AUTO: LINT-12] [HUMAN: H-SD-02]
- **SD-04** **True peak ≤ −1 dBTP** on the mix. If the gain needed for −16 LUFS pushes the peak over, lower the SFX, not the voice. If the peak is still over, accept −17 LUFS (the bottom of the LINT-12 window) rather than limit. [AUTO: LINT-13]
- **SD-05** Each SFX is ≥ **12 dB below the voice** (RMS over the SFX's own window). Ambience is ≥ **18 dB below** the voice. [HUMAN: H-SD-03] (planned-auto: per-cue RMS in `<slug>_sfx.py`)
- **SD-06** Every SFX has a **visible source** in its shot (or the shot just before) and lands within **±2 frames** of the action frame. Whooshes are used on ≤ 20% of cuts. [HUMAN: H-SD-04]
- **SD-07** `mix.wav` is exactly the voice's length (±1 frame). [AUTO: LINT-14]
- **SD-08** Library hygiene: `wing-v2/public/sfx/<category>/<name>_v1.wav`, 48 kHz. Licences are **own recordings or CC0 only**. The source is logged in `public/sfx/LICENSES.md`. [HUMAN: H-SD-05]

### 8.2 SFX cue list (default pairing with reactions and presets; level vs voice)

| Trigger | Sound | Level | Note |
|---|---|---|---|
| `surpriseJump` | soft "boing" + cloth whoosh | −14 dB | on the take-off frame |
| `doubleTake` | short "zip" | −16 dB | ≤ 0.3 s |
| `angryShake` / `angry` steam | kettle hiss | −16 dB | only if steam is visible |
| `sweat` | tiny drip "plink" | −20 dB | when the drop leaves the brow |
| `tremble` / `scared` | cloth rustle (no teeth-chatter sound) | −20 dB | |
| `laughBounce` / `laughing` | soft body thumps (no laugh track) | −18 dB | |
| `anticipate` | short breath-in | −22 dB | never over a word onset |
| `nod` / `determined` | cloth/strap creak | −22 dB | optional |
| `confused` "?" pop | soft "pip" | −20 dB | on the pop frame |
| `embarrassed` flush | none (silence reads better) | — | |
| `sad` tears | none | — | |
| `blink`, `headShake`, `smug`, `disgusted`, `happy`, `neutral` | none | — | |

### 8.3 Ambience by set

| Set | Ambience (no words, no melody) |
|---|---|
| Street, market, square | distant chatter murmur (unintelligible), birds, far-off horn (no brand jingle) |
| Interior home or café | room tone, a fridge hum, a cup on a saucer |
| Bakery or workshop | oven roar (low), wood creaks, a tray clink |
| Harbour | small waves, gulls, rope creak |
| Rooftop | wind, pigeons, laundry flap |
| Night | crickets, a dog far off, one distant door |

**Measurement (print-only, never written back to the voice):**
```bash
ffmpeg -hide_banner -nostats -i public/<slug>/mix.wav -af ebur128=peak=true -f null -   # expect I: -16.0 LUFS, Peak ≤ -1.0 dBFS(TP)
python3 scripts/bible_lint.py --slug <slug>                                            # LINT-12..14
```

### Human Checklist (SD)

| ID | Check (yes/no) | Gate | Evidence |
|---|---|---|---|
| H-SD-01 | Is the mix free of music or melody from start to end (listened in full)? | G5 | Listening note |
| H-SD-02 | One constant gain only, no dynamics or EQ, gain logged? | G4 | `<slug>_sfx.py` diff + log line |
| H-SD-03 | SFX ≥ 12 dB and ambience ≥ 18 dB under the voice? | G5 | Level table |
| H-SD-04 | Does every SFX have a visible source, ±2 f sync, and whooshes on ≤ 20% of cuts? | G5 | Cue list vs frames |
| H-SD-05 | Are all SFX own or CC0, and logged? | G4 | `LICENSES.md` |

### Common failures

- A "subtle" music bed added for mood → banned. Remove it, and add ambience if the scene feels empty.
- A loud boing masking a word → SFX ≥ 12 dB under the voice, and never on a word onset.
- Reaching −16 LUFS with a limiter → not allowed. Use one gain and a lighter SFX.
- A sound with no visible source (an off-screen crash) → show the source or cut the sound.

---

## 9. Captions

Captions are the word you hear, at the moment you hear it, in the same place every time, and never on top of what matters.

### 9.1 Exact spec

| Property | Value |
|---|---|
| Font | **Cairo, weight 900 (Black)**, 104 px at 1080 px width, `dir: rtl` |
| Colour | white `#FFFFFF`, 7 px outline `#0a0808`, shadow `0 3px 6px rgba(0,0,0,0.45)`, **no box** |
| Position | centred horizontally; **baseline at y = 0.70** |
| Protected caption box | y 0.655–0.745 (1258–1430 px), x 0.08–0.92 |
| Words on screen | **1–2** (3 only when a function-word merge makes 3) |
| Timing | appears **0.05 s before** the word's start; changes with speech, **not** with cuts |
| Merge rule | short function words (في، مع، ما، من، دي، على، بس، وهو) join the **next** word if the gap is < 0.3 s |
| Numbers | **digits** (Western 0–9), exactly as narrated: «5»، «23»، «1,250» |
| Source | the owner-confirmed transcript (`transcript.txt` → `words.json`, 1:1) |

- **CP-01** Every caption property matches §9.1. [HUMAN: H-CP-01]
- **CP-02** The caption box never contains: a face (from brow top to mouth bottom + 30 px), eyes, sign or label text, a number, or the shot's hero prop. [HUMAN: H-CP-02]
- **CP-03** Fix order for an overlap: (1) reframe (eyes at y 0.25–0.40; props above 0.62 or below 0.78) → (2) move the prop → (3) last resort: shift the caption to y 0.62 or 0.78 **for that shot only**, logged in `SHOTLIST.md`. [HUMAN: H-CP-03]
- **CP-04** Important content stays in the YouTube safe zone: y 0.08–0.80, x 0.06–0.86. [HUMAN: H-CP-04]
- **CP-05** FX (shout rings, steam, sparkles, coins) never cross eyes or brows. Shout rings start ≥ ±0.36 m from the body's centre line at mouth height, open ≤ ±35°, max 3 sources in a wide. Anything over a face is ≥ 70% transparent. [HUMAN: H-CP-05]
- **CP-06** Digits are shown exactly as narrated. No tatweel (ـ), no added diacritics except where a word would be misread. Punctuation is not shown (the voice carries it). No colour changes or emphasis styling. [AUTO: LINT-5 (spelled numbers, warning)] [HUMAN: H-CP-06]
- **CP-07** Captions match the confirmed transcript word for word. ASR (Whisper or other) only supplies **times**; it never changes, adds, drops or reorders words. A doubtful word is marked `[UNCONFIRMED]` and asked before G1. [AUTO: LINT-3, LINT-7] [HUMAN: H-CP-07]

### 9.2 Grouping algorithm (from `words.json`)

```text
FUNC = {في، مع، ما، من، دي، على، بس، وهو}
for each word i in order:
    if w[i] in FUNC and next exists and (s[i+1] − e[i]) < 0.3:  group w[i] with w[i+1]
    else: group w[i] alone
show(group) from (s[first] − 0.05) until (s[next group] − 0.05); never past the voice end
```

| Narration | ✅ Caption groups | ❌ Wrong |
|---|---|---|
| «في مكانه جنيه» (gap 0.1 s) | «في مكانه» · «جنيه» | «في» alone; «في مكانه جنيه معدن» (4 words) |
| «الساعة 5 الصبح» | «الساعة» · «5» · «الصبح» | «الساعة خمسة» (digit spelled out) |
| «بس بيدفع!» | «بس بيدفع» | «بس بيدفع!» with a coloured «بيدفع» |
| «1,250 جنيه» | «1,250» · «جنيه» | «١٢٥٠» (inconsistent digit style) |

### 9.3 Caption sync review (G5)

`short_qa.py` writes `caption_sync.jpg` with 12 tiles at the starts of 12 spread-out words. A human confirms **12/12** show the expected word. [HUMAN: H-CP-07]

### Human Checklist (CP)

| ID | Check (yes/no) | Gate | Evidence |
|---|---|---|---|
| H-CP-01 | Font, size, colour, outline, shadow, baseline and RTL exactly as in §9.1? | G3 | Still with caption |
| H-CP-02 | Is the caption box free of faces, eyes, sign text, numbers and hero props in every shot? | G3 | Stills with the box overlay |
| H-CP-03 | Were overlaps fixed in order, with any shifted caption logged? | G2/G3 | `SHOTLIST.md` log |
| H-CP-04 | Is important content inside the safe zone? | G3 | Stills |
| H-CP-05 | Do FX stay clear of eyes and brows, within the ring and steam limits? | G3 | Stills |
| H-CP-06 | Digits as narrated, no tatweel, no styling? | G3 | Stills |
| H-CP-07 | Do captions equal the confirmed transcript (LINT-7), with caption sync 12/12? | G0/G5 | `lint.json` + `caption_sync.jpg` |

### Common failures

- A caption over a price sign («القزازة» on a 10-pound board, a past failure) → move the sign above y 0.62.
- Captions that change on the cut instead of the word → drive them from `words.json` only.
- An auto-captioned word replacing the owner's word → the transcript wins. Fix `words.json` and re-run LINT-7.

---

## 10. Voice

The narrator is the channel's soul: **one energetic Cairo storyteller, one continuous take, untouched.**

- **VO-01** **Persona:** Egyptian Cairo male storyteller. Brisk natural pace (≈ 3.0 words/s), warm, witty, high energy, few pauses, expressive, never فصحى. AI-voice style line (when a TTS voice is used): *"Brisk, natural conversational pace, energetic Cairo Egyptian male storyteller, minimal pauses between sentences, clear and expressive delivery."* [HUMAN: H-VO-02]
- **VO-02** **One continuous take** of the whole paragraph. **Never edited:** no cut, splice, speed, pitch, EQ, compression, noise reduction, de-breath or music. If a deliberate cut-off last word loops into the first, leave it. [AUTO: LINT-2] [HUMAN: H-VO-01]
- **VO-03** **Duration:** 55–67 s is legal, 56–64 s is the target. Outside 55–67 s → **stop and re-record** with an adjusted script. +1 word ≈ +0.33 s. [AUTO: LINT-1, QA-6]
- **VO-04** **Prediction before recording:** predicted s = words ÷ narrator rate (default 2.5 w/s since v4.1; use the measured rate of the same voice). The prediction must be inside 55–67 s and should aim at 56–64 s (at 2.5 w/s, 145–160 words predicts 58–64 s; target ~155 words; 170 words = 68 s fails). Outside 55–67 s, the script is edited before recording (never the audio). [HUMAN: H-ST-04]
- **VO-05** **Recording spec:** WAV, mono, 48 kHz/24-bit preferred (44.1 kHz accepted). Sample peak ≤ −1 dBFS, no clipping, room noise ≤ −60 dBFS between phrases. [HUMAN: H-VO-03]
- **VO-06** **Delivery notes** go in `STORY.md`: punch every number, a beat of surprise on the twist word, a smile in the voice on the payoff, and the last word *flowing* (not falling) so it can loop into the first. [HUMAN: H-VO-02]
- **VO-07** **Hash:** `bible_lint.py --init` records `voice.sha256` at G0. LINT-2 re-checks it at G4 and G5. A new take is a new Short version (v<N+1>) with a new hash. [AUTO: LINT-2]
- **VO-08** **Transcript workflow:** Araby confirms the transcript word by word → `transcript.txt`. Timings come from ASR aligned to *that* text → `words.json` (1:1). Differences between ASR and transcript are listed in `ASR_CHECK.md`, and the transcript wins. [AUTO: LINT-7, LINT-8] [HUMAN: H-CP-07]

**Re-record or not?**

| Problem | Re-record? |
|---|---|
| Duration outside 55–67 s | **Yes** (adjust the script ±words) |
| A misread word that changes meaning | **Yes** |
| A stumble or restart audible | **Yes** |
| Clipping or audible noise | **Yes** |
| 55.0–55.9 s or 64.1–67 s (legal, off target) | No, but note it. Lean on SFX and pacing |
| Delivery slightly flat on one line | No (acting and SFX carry it) unless it is the hook or the twist line |
| "Could trim a pause to fit" | **Never** trim. Re-record |

### Human Checklist (VO)

| ID | Check (yes/no) | Gate | Evidence |
|---|---|---|---|
| H-VO-01 | One continuous, unedited take, hash recorded and unchanged? | G0/G5 | `voice.sha256` + LINT-2 |
| H-VO-02 | Does the persona and delivery match VO-01/VO-06 (Cairo, brisk, warm, a flowing last word)? | G0 | Listening note |
| H-VO-03 | Recording spec met (format, peak ≤ −1 dBFS, no clipping, noise floor)? | G0 | `ffprobe` + ebur128 readout |

### Common failures

- A 170-word script read at 2.5 w/s = 68 s → fails (over 67 s). Write 145–160 words, target ~155.
- An editor "tightening" pauses → forbidden. The hash check (LINT-2) catches it.
- A formal فصحى read → re-record in Cairo dialect.

## 11. Publishing: Policy Safety, Metadata, Cover Frame, Experiments & Metrics

Publishing is gate **G6**. Araby alone approves publishing. Everything a Short needs for publishing is prepared in `src/films/<slug>/PUBLISH.md`.

### 11.1 Policy and safety sheet (every line "yes" before G6; any "no" = no publish)

| ID | Question | Yes = |
|---|---|---|
| H-PB-01 | Is violence comic only (pratfall, splash, steam), with no blood, injury close-ups, visible death, or weapon aimed at a character? | clean |
| H-PB-02 | Is there nothing mocking nationality, religion, race, disability, body or accent? A villain is a villain by actions only? | clean |
| H-PB-03 | Is there no dangerous imitable act (fire play, electrical tampering, medicines, heights, choking hazards) unless it is clearly shown as wrong with a cartoon consequence? | clean |
| H-PB-04 | Is there no smoking, alcohol, drugs or real gambling shown in a good light? Is there no medical, financial or legal advice? | clean |
| H-PB-05 | Are there no real brands, logos, products, people or places presented as real events? Is there no "قصة حقيقية" or "حصل فعلاً" claim? | clean |
| H-PB-06 | Is the work 100% original (our story, cast, sets, voice, SFX licences), with the © line in the description? | clean |
| H-PB-07 | Is the Studio audience setting ("made for kids" or not) chosen by Araby and recorded in `PUBLISH.md` (if he has not decided yet, ask him before publishing the first Short)? Content stays kid-safe either way. | recorded |
| H-PB-08 | Is altered/synthetic content disclosure set in Studio when YouTube's rules require it (realistic-looking synthetic people or events)? Our cartoon beans normally don't require it; record the decision. | recorded |

- **PB-01** All eight lines are answered in `PUBLISH.md` and signed by the reviewer. [HUMAN: H-PB-01…H-PB-08]

### 11.2 Title (Arabic, Egyptian)

- **PB-02** ≤ 60 characters. A curiosity gap built from the **hook image**, not the twist (never spoil it). It is true to the video (no bait the video doesn't pay off). No ALL-CAPS English, ≤ 1 emoji, no hashtags in the title. [HUMAN: H-PB-09]

Templates: «[فعل غريب]… و[نتيجة مش متوقعة]» · «ليه [حاجة عادية] [بتعمل حاجة غريبة]؟» · «[شخص] لقى [حاجة] في [مكان غلط]» · «محدش صدّق [اللي حصل] لحد ما [شاف]».

| Premise (§3.7) | Example title |
|---|---|
| #1 | «كل يوم أول رغيف بيختفي… والحرامي بيدفع!» |
| #2 | «السبت نزل فاضي… وطلع فيه بطة» |
| #3 | «كرسي جدي بيتحرك لوحده كل ليلة» |
| #4 | «ليه المروحة بتقف على نفس البلاطة؟» |
| #6 | «وقف في أطول طابور… ومش عارف ليه» |
| #9 | «الصورة اللي على الحيطة بتضحك أكتر كل يوم» |
| #13 | «كل ساعات البيت متقدمة 7 دقايق!» |
| #14 | «عربية الفول فلتت… والحارة كلها وراها» |
| #17 | «المركب بيتسحب للبحر والحبل في إيده» |
| #20 | «رمى الجزمة… ولقاها قدام الباب تاني» |

### 11.3 Description, hashtags, pinned comment

```text
Line 1: one-sentence hook (Egyptian, ≤ 100 chars), different wording from the title.
Line 2: (optional) a question that invites a reply, e.g. «لو كنت مكانه كنت هتعمل إيه؟»

#shorts #حكايات #<genre tag in Arabic>   (3–5 hashtags, no misleading or unrelated tags)

© 2026 <channel name>. شخصيات الحكاية وعالمها من تأليفنا.
```

- **PB-03** The description follows the template, with 3–5 relevant hashtags and the © line exactly. [HUMAN: H-PB-06]
- **PB-04** **Pinned comment:** one open question about the story (never "subscribe"). Example: «إنت كنت هتشك في مين الأول؟» The video itself has no CTA (HR-03, SH-09). [HUMAN: H-PB-09]

### 11.4 Cover / thumbnail frame

- **PB-05** Pick a frame from the rendered video that has: the hero's face at a strong preset (shocked, angry, laughing) in the upper 40%, the hero prop readable, a readable in-scene sign if there is one, **no caption over the face**, high contrast, and readability at 270 px. **Never** a twist-reveal frame. Record its timestamp in `PUBLISH.md`. [HUMAN: H-PB-10]

### 11.5 Experiments (one variable at a time)

- **PB-06** Allowed tests: YouTube Studio's built-in title/thumbnail testing where available. Title A vs B on Shorts uploaded weeks apart is *not* a test. Cross-platform (Instagram/TikTok) caption-line and cover tests are fine. Never re-upload the same Short to "retry" it. [HUMAN: H-PB-11]
- **PB-07** A test runs until ≥ 1,000 views per variant or 72 h, whichever comes later. Then log the winner in `METRICS.md`. [HUMAN: H-PB-11]
- **Ideas backlog:** hook image type (object vs face) · loop type (A vs callback) · narrator energy on the twist · cold-open length (2 vs 4 shots in the first 3 s) · genre families · title with a question vs a statement.

### 11.6 Metrics and targets (YouTube Studio; also Instagram/TikTok views and average watch time)

| Metric | Baseline (Silence v1, 6 h) | Target (every Short) | Red flag → likely cause → action |
|---|---|---|---|
| Viewed vs swiped away | (not recorded) | ≥ 70% | < 60% → hook or first frame → revisit ST-02/SH-05 |
| Average view duration (% of length) | 48 s / 51 s ≈ 94% | ≥ 90% (loops can exceed 100%) | < 90% → mid-story sag → retention beats (ST-10) |
| Stayed to the end | 75% | ≥ 75% | < 60% → weak payoff/loop → ST-09, SH-09 |
| Likes per 1K views | ≈ 15 | ≥ 15 | < 8 → low warmth/payoff |
| Shares per 1K views | IG 9 shares / 9,251 ≈ 1 | ≥ 2 | < 0.5 → twist not surprising enough |
| Subscribers per 1K views | ≈ 4 | ≥ 4 | < 2 → identity signatures weak (§2) |
| Views at 24 h / 7 d | 6.1K at 6 h | log only (trend) | 3 Shorts in a row below the previous 3 → post-mortem focus |

- **PB-08** `review/<slug>/METRICS.md` is filled at **1 h, 24 h and 7 d** with the table above, plus a **post-mortem**: what worked (with a timestamp), what dropped (retention graph dips with second and shot #), one change to try next, and a line confirming no hard rule was bent. The structure row goes into `review/STRUCTURES.md` (ST-16). [HUMAN: H-PB-12]
- **PB-09** **Metrics never override a hard rule or a gate.** A viral idea that needs a banned skeleton, music, a real brand or an edited voice is not made. [HUMAN: H-PB-12]

**METRICS.md template**
```markdown
# Metrics: <slug> v<N> (published <date time, Cairo>)
| Window | Views | Viewed-vs-swiped % | AVD % | Stayed % | Likes/1K | Shares/1K | Subs/1K | IG views/avg | TikTok views |
| 1 h | | | | | | | | | |
| 24 h | | | | | | | | | |
| 7 d | | | | | | | | | |
Retention dips: <second> → <shot #> → <why>
Worked: … · Try next: … · Hard rules intact: yes
```

### Human Checklist (PB, beyond 11.1)

| ID | Check (yes/no) | Gate | Evidence |
|---|---|---|---|
| H-PB-09 | Title ≤ 60 chars, honest, no spoiler, ≤ 1 emoji, and pinned comment a question (no CTA)? | G6 | `PUBLISH.md` |
| H-PB-10 | Is the cover frame chosen by PB-05 (face up, no caption over the face, readable at 270 px, no spoiler)? | G6 | Frame time + 270 px crop |
| H-PB-11 | Does any test change one variable, use supported tools, and meet the stop rule? | after G6 | Studio screenshot |
| H-PB-12 | METRICS.md at 1 h/24 h/7 d with a post-mortem, STRUCTURES.md updated, hard rules intact? | after G6 | `METRICS.md` |

### Common failures

- A title that gives away the twist → title the hook image instead.
- The audience setting left at a random default → it changes comments and recommendations. Follow Araby's decision and record it.
- Chasing one viral metric by bending a rule → PB-09: the rule wins.

## 12. QA Gates, Traceability & Review Sheets

**The guarantee:** every rule in this Bible carries a verification tag (§0.2). Automated checks block the pipeline by themselves. Human items are answered **yes/no with evidence** on the review sheet of the gate they belong to. A Short cannot pass a gate with an unanswered or "no" item. §12.7 is the generated index proving that every rule maps to a check.

### 12.1 The gates

| Gate | Entry | Exit (all required) | Automated | Signed by |
|---|---|---|---|---|
| **G0 Inputs** | voice take + confirmed transcript | voice 55–67 s, hash recorded, `[UNCONFIRMED]` = 0, `words.json` 1:1, the Short created by `new_short.mjs` | LINT-1…8, NS | builder |
| **G1 Story** | G0 passed | Story Card complete; Scorer A **and** Scorer B (blind) ≥ 8.5 with every ★ = 1; identity test all "yes"; policy clean | LINT-6, LINT-9, LINT-10 | builder + independent scorer |
| **G2 Shot list** | G1 passed | `SHOTLIST.md` full (§5.8); N in range; staging/lighting/caption/cue columns filled; Set Specs; hero-prop turnarounds | — | builder + reviewer |
| **G3 Stills** | build compiles (`tsc` clean) | first/middle/last frame of every shot reviewed; **G3 sheet all PASS**; **score ≥ 9.5 with no category < 0.75** (§12.5); local guard PASS | GRD-S, GRD-1…7 (local) | builder + independent reviewer |
| **G4 Render** | G3 passed | guarded workflow green (guard job first, `needs: guard`, ffmpeg, `sort -V`, `seq/f%05d.png`, count = total frames); `quality_sheet_final.jpg` reviewed; mix levels | GRD-*, LINT-2, LINT-12…14 | builder |
| **G5 Post-render QA** | MP4 from G4 | `short_qa.py` OVERALL PASS; warnings looked at and fixed or explained; caption sync 12/12; voice hash unchanged; full listen | QA-1…9 (hard), QA-7b/7d/8 (warnings), LINT-2 | reviewer |
| **G6 Publish** | G5 passed | `PUBLISH.md` complete; policy sheet 8/8; Araby approves | — | **Araby** |

### 12.2 Loop and escalation rule

- **QA-R1** A failed gate is fixed and **re-run at the same gate**, never the next one. Each loop is a new line in `SCORECARD.md`. [HUMAN: H-QA-02]
- **QA-R2** **More than 3 loops at one gate → stop and escalate to Araby**, with what failed, what was tried, and a proposal. [HUMAN: H-QA-02]
- **QA-R3** A change made after a gate passed (a re-light, a re-cut, a new prop) re-opens every gate whose evidence it touches (e.g. a lighting change re-opens G3 and G5). [HUMAN: H-QA-03]

### 12.3 Traceability matrix: the automated checks

| Check | What it verifies | Protects | Gate | On failure |
|---|---|---|---|---|
| **NS** `new_short.mjs` | template copy, registration, `amp.json`, `<slug>-render.yml` with the guard job; full rollback on any error | QS-02, HR-11 | G0 | the Short is not created; fix the inputs |
| **GRD-S** static source scan | no `envhq` off · no guard-state reads (`guardRef`, `isGuard`, `getInputProps`, `QUALITY.`, `BEAN_DRAWS`) · no `noLint` · no `expressions: false` · no `uAgx.value = 1` (AgX) · no `autoBlink: false` · builds `new Stage(` · calls `.environment(` and `.probe(` · has `.expr(`/`.react(` · `words.json` present · frozen `LEGACY` sha256 · no import of legacy files · telemetry for every guard frame · ≥ 1 bean measured | HR-09, HR-11, HR-12, QS-*, LC-01 | G3/G4 | render blocked |
| **GRD-1** envhq | envHQ active in the rendered frames | F5, §6, §7 | G4 | render blocked |
| **GRD-2** lifts | prop lift log = 0 | HR-13, SE-03 | G4 | render blocked |
| **GRD-3** expressions | Performers ≥ 1 and `directDraws` = 0 | CH-01, HR-12 | G4 | render blocked |
| **GRD-4** cue density | cues ≥ ceil(voice × 0.2 × 0.95) | HR-12, CH-10 | G4 | render blocked |
| **GRD-5** bean colour | ΔE2000 ≤ 3 per bean vs the reference render (9×9 patch) | HR-02, HR-09, CH-03, LC-02/03 | G4 | render blocked |
| **GRD-6** blocking | no set prop (absent from the reference) in front of a bean's face or body | SE-02, SH-18 | G4 | render blocked |
| **GRD-7** guard-mode consistency | the guard render = a plain render (the film does not react to being measured) | HR-11 | G4 | render blocked |
| **QA-1…4** | 1080×1920 · 30 fps · H.264 + AAC · yuv420p | HR-04 | G5 | not publishable |
| **QA-5** | frames = floor(voice × 30) | HR-04 | G5 | not publishable |
| **QA-6** | voice 55–67 s | HR-05 | G5 | not publishable |
| **QA-7** | night floor: mean ≥ 85, p95 ≥ 170, ≤ 12% < 40 on the `--night` spans | LC-08 | G5 | not publishable |
| **QA-9** | last word ends before the video ends | HR-04 | G5 | not publishable |
| **QA-7d / QA-7b / QA-8** (warnings) | day exposure · face-patch ≥ 90 · luma std ≥ 14 | LC-09, H-LC-04 | G5 | a human must fix or explain |
| **LINT-1…14** | voice length and hash, transcript, words 1:1, timings, digits, ladder, Story Card fields, structure novelty, cue target, loudness, true peak, mix length | HR-05, HR-06, HR-10, ST-*, SD-* | G0/G1/G4 | gate fails (WARN = human look) |

### 12.4 Render workflow requirements (checked by H-QA-04)

`<slug>-render.yml` is generated from `templates/render-workflow.yml`. Its first job is `guard` (typecheck + guard + sheet artifact). All 20 render slices have `needs: guard`. Assembly installs ffmpeg explicitly (`sudo apt-get install -y ffmpeg`). Frames are sorted with `sort -V` and renumbered to `seq/f%05d.png`. The count is checked = `total_frames` with no gaps. Encoding reads `seq/f%05d.png` at 30 fps and muxes `mix.wav`. `quality_sheet_final.jpg` is made from the final MP4 at the 4 guard frames.

### 12.5 G3 stills: the review sheet and score

**How:** render the first, middle and last frame of every shot, plus a frame at every caption that sits near a prop. Make a contact sheet. **Look at every still at full size**, not just the sheet. Each item is PASS/FAIL. All must PASS.

| Category (score 0 / 0.25 / 0.5 / 0.75 / 1) | Items (all must PASS) |
|---|---|
| 1 Story & logic | H-ST-01…12 still true in the pictures; every beat's literal payoff is visible (H-ST-11) |
| 2 Hook (0–3 s) | H-SH-05, H-ST-05 |
| 3 Rhythm & cutting | H-SH-01, H-SH-02, H-SH-04, H-SH-06, H-SH-10, H-SH-20 |
| 4 Framing & staging | H-SH-14, H-SH-15, H-SH-16, H-SH-17, H-SH-18 |
| 5 Lighting & readability | H-LC-01…07 |
| 6 Characters & acting | H-CH-01, 02, 03, 06, 07, 08, 09 · H-ID-01 (F1–F4) |
| 7 Sets, props & environment quality | H-SE-01, 03, 04, 05, 06, 07, 08, 09 |
| 8 Captions & FX | H-CP-01…06 |
| 9 Ending & loop | H-SH-09, H-SH-11, H-ST-10 |
| 10 Tech & sound | `tsc` clean, local guard PASS, H-SD-02/04, H-VO-01 |

**Scoring steps (only these values):** 1 = no note · 0.75 = one small note on a non-key shot · 0.5 = one item FAILED · 0.25 = two or more FAILED · 0 = category broken. **Render only at total ≥ 9.5 and no category < 0.75.** Because any FAIL scores ≤ 0.5, the sheet itself forces every item to PASS before a full render.

### 12.6 Review sheets, scorecard, reviewer independence

- **QA-R4** **Reviewer independence:** the builder self-scores, **and** a different agent or person scores G1 and G3 blind (before seeing the builder's numbers). Both must pass. Scores are never averaged. Warning: an earlier agent self-scored 9.5 while missing a 1.3 s blocked frame. [HUMAN: H-QA-01]
- **QA-R5** Evidence is attached for every human item (a still, a number, a file line). "Looks fine" is not evidence. [HUMAN: H-QA-01]

**`review/<slug>/v<N>/SCORECARD.md` template**
```markdown
# Scorecard: <slug> v<N>
Builder: <agent/person> · Independent reviewer: <agent/person> · Read-order signed (H-QS-01): yes
## Gate log
| Loop | Gate | Date (Cairo) | Result | Failed items (IDs) | Fix | Evidence |
## G1 scores  (A = builder, B = blind reviewer)
| Item 1★ | 2 | 3★ | 4 | 5 | 6★ | 7★ | 8 | 9★ | 10 | new?★ | Total |  — rows A and B
## G3 category scores (A and B)
| 1 Story | 2 Hook | 3 Rhythm | 4 Framing | 5 Light | 6 Cast | 7 Sets | 8 Captions | 9 Ending | 10 Tech | Total |
## Human items (every H-ID of every gate): ID · yes/no · evidence link
## Guard / QA / LINT: report.json pass · qa_report OVERALL · lint.json pass · Actions run URL · times.json s/frame · mix gain dB
## Warnings explained (QA-7d/7b/8, LINT WARN)
```

### Human Checklist (QA)

| ID | Check (yes/no) | Gate | Evidence |
|---|---|---|---|
| H-QA-01 | Did an independent reviewer score G1 and G3 blind, with evidence for every item, and did both pass? | G1/G3 | `SCORECARD.md` |
| H-QA-02 | Is every gate loop logged, and was a 4th loop escalated to Araby? | all | Gate log |
| H-QA-03 | Was every gate whose evidence a late change touched re-run? | G3–G5 | Gate log |
| H-QA-04 | Did the delivery come from a green, guard-first workflow (§12.4), and is the run URL recorded? | G4/G5 | Actions run URL + workflow file |
| H-QA-05 | Is there one branch per Short, a PR to `main`, and no force-push? | G6 | PR link |

### 12.7 Rule → check index (generated)

**158 rules indexed · every rule has ≥ 1 check · 48 have an automated check (guard, QA or LINT) · 92 mandatory human items.**

| Rule | Verified by |
|---|---|
| HR-01 | GRD-3, GRD-5, H-CH-01, H-ID-01 |
| HR-02 | GRD-5, H-CH-02 |
| HR-03 | H-PB-01…H-PB-08, H-ST-09 |
| HR-04 | QA-1…QA-5, QA-9 |
| HR-05 | QA-6, LINT-1, LINT-2, H-VO-01 |
| HR-06 | LINT-3, LINT-7, H-CP-07 |
| HR-07 | H-SD-01 |
| HR-08 | H-CP-01…H-CP-06 |
| HR-09 | GRD-S, GRD-1, GRD-5 |
| HR-10 | LINT-6, LINT-10, H-ST-01…H-ST-03 |
| HR-11 | GRD-S, NS, H-QA-04 |
| HR-12 | GRD-3, GRD-4, H-CH-06 |
| HR-13 | GRD-2, H-SE-03 |
| HR-14 | H-QA-05 |
| QS-01 | HUMAN: H-QS-02 |
| QS-02 | AUTO: NS; HUMAN: H-QS-02 |
| QS-03 | HUMAN: H-QS-05 |
| QS-04 | HUMAN: H-QS-04 |
| QS-05 | HUMAN: H-QA-02 |
| ID-01 | HUMAN: H-ID-01 |
| ID-02 | HUMAN: H-ID-02 |
| ID-03 | HUMAN: H-ID-03 |
| ID-04 | AUTO: GRD-5; HUMAN: H-CH-02 |
| ID-05 | HUMAN: H-PB-06 |
| ID-06 | HUMAN: H-ID-04 |
| ID-07 | HUMAN: H-ID-01 |
| ST-01 | AUTO: LINT-1, LINT-4; HUMAN: H-ST-04 |
| ST-02 | HUMAN: H-ST-05 |
| ST-03 | HUMAN: H-ST-06 |
| ST-04 | HUMAN: H-ST-06 |
| ST-05 | HUMAN: H-ST-07 |
| ST-06 | HUMAN: H-ST-08 |
| ST-07 | HUMAN: H-ST-08 |
| ST-08 | HUMAN: H-ST-08 |
| ST-09 | HUMAN: H-ST-10 |
| ST-10 | HUMAN: H-ST-11 |
| ST-11 | HUMAN: H-ST-11 |
| ST-12 | HUMAN: H-ST-12 |
| ST-13 | AUTO: LINT-9; HUMAN: H-ST-01 |
| ST-14 | AUTO: LINT-10; HUMAN: H-ST-01 |
| ST-15 | HUMAN: H-ST-02 |
| ST-16 | HUMAN: H-PB-12 |
| ST-17 | LINT-6 + H-ST-03 |
| ST-18 | H-ST-03 |
| ST-19 | LINT-10 + H-ST-01 |
| ST-20 | H-ST-09 |
| ST-21 | H-ST-09 |
| ST-22 | H-ST-09 |
| ST-23 | HUMAN: H-ST-20 |
| ST-24 | HUMAN: H-QA-02 |
| ST-25 | HUMAN: H-ST-20 |
| CH-01 | AUTO: GRD-3 (beans drawn through Performers); HUMAN: H-CH-01 |
| CH-02 | HUMAN: H-CH-02 |
| CH-03 | AUTO: GRD-5 |
| CH-04 | HUMAN: H-CH-03 |
| CH-05 | HUMAN: H-CH-03 |
| CH-06 | HUMAN: H-CH-03 |
| CH-07 | HUMAN: H-CH-03 |
| CH-08 | HUMAN: H-CH-03 |
| CH-09 | HUMAN: H-CH-01 |
| CH-10 | AUTO: GRD-4; AUTO: LINT-11 (warning); HUMAN: H-CH-06 |
| CH-11 | HUMAN: H-CH-06 |
| CH-12 | HUMAN: H-CH-07 |
| CH-13 | HUMAN: H-CH-07 |
| CH-14 | AUTO: NS (template wires voice); HUMAN: H-CH-07 |
| CH-15 | HUMAN: H-CH-08 |
| CH-16 | HUMAN: H-CH-09 |
| CH-17 | HUMAN: H-CH-09 |
| CH-18 | HUMAN: H-CH-01 |
| SH-20 | HUMAN: H-SH-20 |
| SH-21 | HUMAN: H-SH-18 |
| SH-22 | HUMAN: H-SH-20 |
| SH-01 | AUTO: framing_check SH-01 · HUMAN: H-SH-01 |
| SH-02 | AUTO: framing_check SH-02 · HUMAN: H-SH-02 |
| SH-03 | AUTO: framing_check SH-03 · HUMAN: H-SH-02 |
| SH-04 | HUMAN: H-SH-04 |
| SH-05 | HUMAN: H-SH-05 |
| SH-06 | HUMAN: H-SH-06 |
| SH-07 | HUMAN: H-CH-07 |
| SH-08 | AUTO: framing_check SH-08 · HUMAN: H-SH-08 |
| SH-10 | AUTO: framing_check (warnings) · HUMAN: H-SH-10 |
| SH-09 | HUMAN: H-SH-09 |
| SH-11 | HUMAN: H-SH-11 |
| SH-12 | HUMAN: H-SH-11 |
| SH-13 | HUMAN: H-SH-11 |
| SH-14 | HUMAN: H-SH-14 |
| SH-15 | HUMAN: H-SH-15 |
| SH-16 | HUMAN: H-SH-15 |
| SH-17 | HUMAN: H-SH-14 |
| SH-18 | AUTO: GRD-6 (prop blocking only); HUMAN: H-SH-16 (face count, distance, foreground share, edge cuts) |
| SH-19 | HUMAN: H-SH-17 |
| LC-01 | AUTO: GRD-S (`uAgx.value = 1` banned), GRD-1 |
| LC-02 | AUTO: GRD-5 (indirect: bean ΔE only; no automatic check sees a scene grade); HUMAN: H-LC-01 |
| LC-03 | AUTO: GRD-5 |
| LC-04 | HUMAN: H-LC-02 |
| LC-05 | HUMAN: H-LC-02 |
| LC-06 | HUMAN: H-LC-03 |
| LC-07 | AUTO: GRD-2 (prop lift log only); HUMAN: H-SE-03 (emissive ≤ 0.35, no bloom, real light visible) |
| LC-08 | AUTO: QA-7 |
| LC-09 | AUTO: QA-7d, QA-8 (warnings); HUMAN: H-LC-04 |
| LC-10 | HUMAN: H-LC-05 |
| LC-11 | HUMAN: H-LC-06 |
| LC-12 | HUMAN: H-LC-06 |
| LC-13 | HUMAN: H-LC-07 |
| SE-01 | HUMAN: H-SE-01 |
| SE-02 | AUTO: GRD-6 (props blocking beans); HUMAN: H-SE-01 |
| SE-03 | AUTO: GRD-2; HUMAN: H-SE-03 |
| SE-04 | HUMAN: H-SE-04 |
| SE-05 | HUMAN: H-SE-05 |
| SE-06 | HUMAN: H-SE-06 |
| SE-07 | HUMAN: H-SE-07 |
| SE-08 | HUMAN: H-SE-08 |
| SE-09 | HUMAN: H-SE-09 |
| SE-10 | HUMAN: H-SE-08 |
| SE-11 | HUMAN: H-SH-11 |
| SD-01 | HUMAN: H-SD-01 |
| SD-02 | AUTO: LINT-2; HUMAN: H-VO-01 |
| SD-03 | AUTO: LINT-12; HUMAN: H-SD-02 |
| SD-04 | AUTO: LINT-13 |
| SD-05 | HUMAN: H-SD-03 |
| SD-06 | HUMAN: H-SD-04 |
| SD-07 | AUTO: LINT-14 |
| SD-08 | HUMAN: H-SD-05 |
| CP-01 | HUMAN: H-CP-01 |
| CP-02 | HUMAN: H-CP-02 |
| CP-03 | HUMAN: H-CP-03 |
| CP-04 | HUMAN: H-CP-04 |
| CP-05 | HUMAN: H-CP-05 |
| CP-06 | AUTO: LINT-5 (spelled numbers, warning); HUMAN: H-CP-06 |
| CP-07 | AUTO: LINT-3, LINT-7; HUMAN: H-CP-07 |
| VO-01 | HUMAN: H-VO-02 |
| VO-02 | AUTO: LINT-2; HUMAN: H-VO-01 |
| VO-03 | AUTO: LINT-1, QA-6 |
| VO-04 | HUMAN: H-ST-04 |
| VO-05 | HUMAN: H-VO-03 |
| VO-06 | HUMAN: H-VO-02 |
| VO-07 | AUTO: LINT-2 |
| VO-08 | AUTO: LINT-7, LINT-8; HUMAN: H-CP-07 |
| PB-01 | HUMAN: H-PB-01…H-PB-08 |
| PB-02 | HUMAN: H-PB-09 |
| PB-03 | HUMAN: H-PB-06 |
| PB-04 | HUMAN: H-PB-09 |
| PB-05 | HUMAN: H-PB-10 |
| PB-06 | HUMAN: H-PB-11 |
| PB-07 | HUMAN: H-PB-11 |
| PB-08 | HUMAN: H-PB-12 |
| PB-09 | HUMAN: H-PB-12 |
| QA-R1 | HUMAN: H-QA-02 |
| QA-R2 | HUMAN: H-QA-02 |
| QA-R3 | HUMAN: H-QA-03 |
| QA-R4 | HUMAN: H-QA-01 |
| QA-R5 | HUMAN: H-QA-01 |
| CC-01 | HUMAN: H-CC-01 |
| CC-02 | HUMAN: H-CC-01 |
| CC-03 | HUMAN: H-CC-02 |
| CC-04 | HUMAN: H-CC-02 |
| CC-05 | HUMAN: H-CC-03 |
| CC-06 | HUMAN: H-CC-03 |
| CC-07 | HUMAN: H-CC-01 |

# Part B — Per-Short Variables (the Short Folder Contract)

Everything that changes from one Short to the next lives in the Short's own files, listed below. This Bible holds **none** of it. A per-short file may choose values *inside* the limits of Part A. It may never change a limit. Lessons learned from one Short go to §13 as a proposal; they are never patched into the Bible directly.

## B.1 The variables and where they live

| # | Variable | File (in `wing-v2/`) | Template / rules | Created at | Checked by |
|---|---|---|---|---|---|
| V-01 | slug + CompositionId | arguments to `node scripts/new_short.mjs` | slug `^[a-z]+(-[a-z]+)*$`; CompositionId = PascalCase of the slug | G0 | NS |
| V-02 | Owner-confirmed transcript (new in v3) | `src/films/<slug>/transcript.txt`: one paragraph, exactly as narrated, digits as digits | §3, §9, §10 | G0 | LINT-3…7 |
| V-03 | Voice take + its hash | `public/<slug>/voice.wav`, `public/<slug>/voice.sha256` (written once by `bible_lint.py --init`) | §10 | G0 | LINT-1, LINT-2, QA-6 |
| V-04 | Word timings | `src/films/<slug>/words.json` `[{"w","s","e","p"}]` | §9.4, §10 | G0 | LINT-7, LINT-8, QA-9 |
| V-05 | Voice amplitude (lip flap) | `src/films/<slug>/amp.json` (`scripts/amp.py`) | §4 | G0 | NS |
| V-06 | Story Card: genre, structure line, world, names, cast mapping, beats, loop type, waivers | `src/films/<slug>/STORY.md` | §3.6 template | G1 | LINT-9, LINT-10, H-ST-* |
| V-07 | Cast: story name → `BEAN_SPECS` template, hex, accessory, and the ΔE check between the cast | the "Cast" block of `STORY.md` (a new template goes into `BEAN_SPECS` through §4.6) | §4 | G1 | GRD-5, H-CH-* |
| V-08 | Shot list | `src/films/<slug>/SHOTLIST.md` | §5.8 template | G2 | H-SH-* |
| V-09 | Sets (architecture) | `src/films/<slug>/world.ts`, one `THREE.Group` per set | §7 Set Spec | G2 | GRD-2, GRD-6, H-SE-* |
| V-10 | Set dressing and props | `src/films/<slug>/dressing.ts` (`kit` / `mat()` from `src/engine/envHQ.ts`) | §7 | G2 | GRD-2, GRD-6, H-SE-* |
| V-11 | Shots: camera and acting per time range | `src/films/<slug>/film.ts` | §5 | G3 | GRD-1, GRD-3, H-SH-* |
| V-12 | Expression and reaction cues | `src/films/<slug>/cues.ts` | §4.5 | G3 | GRD-4, LINT-11, H-CH-06 |
| V-13 | Guard frames (4 representative frames) | `src/films/<slug>/guard.json` | §12.3 | G3 | GRD-* |
| V-14 | Mood and lighting per set and shot | the lighting column of `SHOTLIST.md` + `film.ts` | §6 | G2 | QA-7, QA-7d, H-LC-* |
| V-15 | SFX plan and mix | `scripts/<slug>_sfx.py` → `public/<slug>/mix.wav` | §8 | G4 | LINT-12…14, H-SD-* |
| V-16 | Hero-prop turnarounds | `review/<slug>/props/` | §7.5 | G2 | H-SE-* |
| V-17 | Review evidence | `review/<slug>/v<N>/` (`stills/`, `contact_sheet.jpg`, `SCORECARD.md`, `qa/`) | §12 | G3–G5 | H-QA-* |
| V-18 | Render workflow | `.github/workflows/<slug>-render.yml` (written by NS from `templates/render-workflow.yml`) | §12.4 | G0 | NS, GRD-S |
| V-19 | Publishing package: title, description, hashtags, cover frame, pinned comment | `src/films/<slug>/PUBLISH.md` (new in v3) | §11 templates | G6 | H-PB-* |
| V-20 | Results and post-mortem at 1 h / 24 h / 7 d | `review/<slug>/METRICS.md` (new in v3) | §11.6 template | after publishing | H-PB-12 |
| V-21 | Published skeleton record | one row appended to `review/STRUCTURES.md` after publishing | §3.3 | G6 | LINT-10 |

## B.2 Per-short waivers

- Only Araby can waive a rule, in writing, for one named Short. Record the waiver under `## Waivers` in `STORY.md`, quoting his message with its date and time. Example: Lawyer v1 was produced on a 54.37 s take on Araby's order.
- **HR-03 (policy and safety) can never be waived.** No waiver can disable the guard (HR-11).
- A waiver applies to that one Short only. If the same waiver is needed twice, it becomes a §13 proposal.

## B.3 Versions of a Short

Each full render is a new version: `v1`, `v2`, … Video `videos/<slug>_v<N>.mp4`, review folder `review/<slug>/v<N>/`. Nothing is deleted. Commit messages follow `<slug>: <what changed>`.

# Part C — Change Control

## 13. How This Document Changes

This Bible is **permanent**. Short-by-short learning goes into the Short's own files (Part B). The Bible changes only when a rule is proven wrong or missing across Shorts.

- **CC-01** **Authority:** only Araby can approve a change, in writing in chat. The approval is quoted in the changelog with date and time (Cairo). No agent, skill, metric, manager or deadline can change or suspend a rule. [HUMAN: H-CC-01]
- **CC-02** **Versions:** `v3.0` is this release. **MINOR** (`v3.1`, `v3.2`…) = a clarification, typo, new example or new archetype that changes no threshold. **MAJOR** (`v4.0`) = any change to a hard rule, threshold, gate, or verification tag. [HUMAN: H-CC-01]
- **CC-03** **Proposal first:** `wing-v2/docs/bible_proposals/NNNN-<title>.md` with: the problem; evidence (a measured failure, or the same issue in ≥ 2 Shorts); the exact diff; which checks and checklist items change; and the impact on Shorts in progress. [HUMAN: H-CC-02]
- **CC-04** **Cadence:** at most one batch of changes per calendar month. The only exceptions are a policy or safety problem, or a broken check, which may be fixed at once (still with Araby's OK). [HUMAN: H-CC-02]
- **CC-05** **Enforcement ships with the rule:** if a change adds or alters a rule that a script checks, the code change (`guard.mjs`, `guard_check.py`, `short_qa.py`, `bible_lint.py`) ships in the **same PR**. A rule never exists without its check tag. [HUMAN: H-CC-03]
- **CC-06** **Where it lives:** the canonical file is `wing-v2/docs/PRODUCTION_BIBLE_v3.md` on `main` (after Araby merges it). Drive copies (DOCX/PDF) are regenerated from it, and `AGENTS.md` mirrors §1. A copy that differs from `main` is wrong. [HUMAN: H-CC-03]
- **CC-07** **Retired rules** move to a "Retired" list in the changelog with the reason and date. They are never silently deleted. Waivers (Part B.2) never become rules without a proposal. [HUMAN: H-CC-01]

| ID | Check (yes/no) | When | Evidence |
|---|---|---|---|
| H-CC-01 | Is Araby's written approval quoted, with date and time, for this version? | every version | Changelog row |
| H-CC-02 | Does the proposal file exist with evidence and an exact diff, within cadence (or an emergency)? | every version | `bible_proposals/NNNN-*.md` |
| H-CC-03 | Do enforcing code changes ship in the same PR, and are the Drive copies regenerated from `main`? | every version | PR + Drive file dates |

## Changelog

| Version | Date | Approved by | What changed |
|---|---|---|---|
| **v4.1** | 2026-12-08 | Araby, in chat, 2026-12-08 (approved both changes). | **MAJOR in substance (CC-02: threshold change), numbered v4.1 as the owner instructed.** SH-01 33-based limits retired (cuts/min 23.5–36.2, mean shot 1.66–2.56 s, median ≤ 2.17 s): now one informational warning line, never a failure; **SH-08 governs pacing** (Ricks10 camera event every 1.18–2.06 s, events = shot starts + declared camEvents). SH-02 (≥ 45% under 2 s), SH-03 over-3 s / over-4 s shares and the 0.3 s shortest floor stay (they only push shorter, consistent with Ricks10). Script length: **145–160 Arabic words, target ~155** (narrator ≈ 2.5 words/s; 170 words = 68 s), was 165–170; voice band 55–67 s unchanged. Enforced by `src/pacing/framing_guard.ts` (tests `scripts/test_framing_guard.ts`) and `scripts/bible_lint.py` LINT-4. |
| **v4.0** | 2026-12-08 | Araby, in chat, 2026-12-08 02:57 EET: "هو اسلوبه اصلا كله بنفس الادغام ممكن انت تكون حللت غلط 33 شورت" (his style is all the same dissolve; the 33-short analysis may be wrong); 2026-12-08 03:18 EET: the 10-video frame-level analysis (optical flow + cut detection), copied verbatim to `docs/ricks10/`. **Merge into `main` on hold pending Araby's review.** | **MAJOR (CC-02: threshold change).** Camera motion, transitions and long holds now come from `src/pacing/ricks10_stats.json` (10 Ricks Shorts, frame-level); shot-length bands stay on the 33 (they agreed). SH-03: the 5.0 s one-camera cap is retired; a moving camera holds ≤ 6.5 s (Spike push-in 6.47 s); over 3 s must move; a static camera over 0.6 s needs a 3–9% micro push. New SH-08: camera event every 1.18–2.06 s (mean 1.59), motion ≥ 54% (warn; mean 71.3%). SH-10 rewritten: 6–9 frame dissolve is the default, fly-throughs, hard cuts rare (warn > 11), same framing size twice in a row warns. Fields a shot list lacks (`motion`, `microPush`, `transition`, `transitionFrames`, `size`, `camEvents`) give "data missing" warnings, never failures. The "3+ moving shots in a row" warning is retired (Ricks moves 71% of the time). Camera library `src/camera/ricksCameraConfig.ts` (from Araby's v2: 9 presets, pacing modes, easings; explicit `fovPunchDeg`; roll applied after lookAt) with tests; no film switched to it. Enforced by `src/pacing/framing_guard.ts` + `scripts/framing_check.mjs` (CC-05). Proposal: `wing-v2/docs/bible_proposals/0003-pacing-ricks33.md` (updated). |
| **v3.2** | 2026-12-08 | Araby, in chat, 2026-12-08 02:41 EET: "انا عايز بالظبط زي ما كان انت محلل 33 فيديو بتوع ريكس كليبس" · "نحن كل اللي غيرناه الشخصيات بس" (only the characters differ from Ricks; pacing and camera match the data). Long-shot correction 2026-12-08 02:43–02:44 EET: Ricks never holds one camera for 6 s; hard max for one camera 5.0 s, over 4.0 s needs a move. | **Pacing thresholds re-derived from the Ricks Clips 33-Short dataset (981 shots), p10…p90 per Short = hard band, p50 = target.** SH-01: cuts/min 23.5–36.2 (was `round(D×33/60)…round(D×38/60)`), mean shot 1.66–2.56 s, median ≤ 2.17 s. SH-02: ≥ 45% under 2 s (was ≥ 60%). SH-03: ≤ 30.9% over 3 s, ≤ 16.9% over 4 s, one camera ≤ 5.0 s with no exceptions, over 4.0 s must move, shortest ≥ 0.3 s (warn < 0.4 s). Camera-mix warnings now use the same data (static 14.8–39.6%, wide ≤ 46.1%, same move in a row ≤ 25.8%). Data block `src/pacing/ricks33_stats.json` from `scripts/ricks33_stats.py` over `docs/ricks33/RicksClips_33_ShotAnalysis.json`; enforced by `src/pacing/framing_guard.ts` + `scripts/framing_check.mjs` (same branch, CC-05). Version number v3.2 as the owner instructed; by CC-02 a threshold change would normally be MAJOR. Proposal: `wing-v2/docs/bible_proposals/0003-pacing-ricks33.md`. |
| **v3.1** | 2026-12-07 | Araby (instruction relayed via Kamal, 2026-12-07 18:01 EET; merge approved 2026-12-07 18:12 EET): "the ACES environment upgrade is approved as the standard (env-hq-v2); AgX stays banned (HR-09)" — unify the version number to env-hq-v2 | **Version label only, no rule change** (MINOR, CC-02). The environment standard is named **env-hq-v2** everywhere (SE-05, H-SE-05, v2-lineage row); the code comments in `envHQ.ts`, `lawyer/dressing.ts`, `lawyer/film.ts` that said env-hq-v1 / env-hq-v3 now say env-hq-v2. No threshold, gate, tag, rendering value, bean colour or shape changed. HR-09 (AgX banned) unchanged. Proposal: `wing-v2/docs/bible_proposals/0001-env-hq-v2-version-label.md`. |
| **v3.0** | 2026-12-07 | Pending: Araby's review of this draft (branch `bible-v3`) | Rewritten as the permanent standard. Split into a Stable Core, Per-Short Variables (folder contract) and Change Control. Constitution of 14 hard rules. Every rule has an ID and a verification tag (guard / QA / LINT / human item), plus a generated rule → check index (§12.7). New `bible_lint.py` (14 pre-production and audio checks). Story engine with beat clock, retention beats, genre and structure wheels, banned list with detection tests, Story Card template, 20 original premises and a fully worked 168-word example. Character bible for 14 templates with acting grammar and expr-v2 limits. 9:16 shot vocabulary with framing and lens, mix targets, SHOTLIST template with a worked example. Mood lighting presets. Set Spec and 10-archetype library. Sound levels (−16 LUFS via one gain, true peak ≤ −1 dBTP). Caption grouping algorithm. Voice re-record table. Publishing: policy sheet, title, description and cover templates, experiments, metrics with baseline targets, METRICS.md. Independent-review rule and 3-loop escalation. Built multi-model (see the build note). |
| v2 lineage | 2026-12-05 → 2026-12-07 | Araby (in chat) | 2026-12-05 Ricks 33-short measurement file · 2026-12-06 Bean Cast · 06b gates and 10/10 rubric · 06c identity and protection · 06-final script variety, free names and world, transcript authority, render workflow, Blender-like environments · 2026-12-07 env-hq-v2 (the ACES environment standard; labelled "Env HQ v3" at the time, renamed in v3.1), expressions and reactions (+ expr-v2), render guard, Agent Quick Start. All binding rules carried into v3. |

**Retired in v4.1:** the SH-01 failures from the Ricks33 dataset (cuts/min band, mean-shot band 1.66–2.56 s, median ≤ 2.17 s; kept as info) · the 165–170-word script length (now 145–160, target ~155).

**Retired in v4.0:** SH-10 "≥ 90% of transitions are hard cuts" and Appendix R's "93% hard cuts" (1 fps storyboards cannot see 6–9 frame dissolves; Araby 2026-12-08 02:57 / 03:18 EET) · the SH-03 one-camera cap of 5.0 s and "over 4.0 s must move" (replaced by moving camera ≤ 6.5 s, over 3 s must move, static ≤ 0.6 s without a micro push) · the warning for runs of 3+ moving shots.

**Retired in v3.2:** the SH-01 count `round(D×33/60)…round(D×38/60)` and the SH-02 60% floor (replaced by the Ricks 33 bands) · the SH-03 mechanism allowance (one shot up to 10 s, max 2 per Short) and the flat 6 s limit (replaced by one camera ≤ 5.0 s after the 2026-12-08 check of the dataset's long entries).

**Retired in v3 (kept for history):** the fixed hero names and world (§21.3/21.4 of v2; already optional since 06-final) are now examples only · the 150-word script length (superseded by 165–170 words in 06b, itself superseded by 145–160 words in v4.1) · per-film manual envHQ call chains (replaced by `Stage.environment()`).

# Appendix R — Reference Measurements (style source; measurement only)

Source: the latest 33 published Shorts on @ricksclips3000 (981 shots), analysed shot by shot in December 2026. The full per-shot analysis stays in the v2 Bible annex (`wing-v2/docs/CHANNEL_PRODUCTION_BIBLE.md`, "ملحق") and in `/workspace/work/ricks/PRODUCTION_FILE_33.md`. **Nothing here is a template.** No character, frame, scene, story, or twist from these videos may be copied (HR-01). We use only the numbers.

| Measure | Value | Our rule derived from it |
|---|---|---|
| Mean shot / median | pooled 1.96 s / 1.7 s; per Short p50 1.90 s / 1.70 s; 57% of shots < 2 s (p10 45%) | SH-01 mean/median info only since v4.1; SH-02 ≥ 45% under 2 s (§5.3 table) |
| Cuts per minute | 29.7 overall; per Short p10 23.5 · p50 31.5 · p90 36.2; newest 22 Shorts ≈ 32; Shorts above 10M views 31.1 | SH-01 info only since v4.1 (SH-08 governs) |
| Shots in the first 3 s | 2.5 on average (2–4) | SH-05 |
| Last shot | 3.2 s on average (1.2–6.1) | SH-09: held final wide ≈ 3 s |
| Transitions | **retired in v4.0:** the 33-short log read 93% hard cuts from 1 fps storyboards, which cannot see 6–9 frame dissolves. Frame-level 10-video analysis: per Short ≈ 6.0 dissolves (0.25 s), 10.1 fly-throughs (1.30 s), 4.7 hard cuts (0–11) | SH-10 |
| Camera moves (981 shots) | wide_establish 321 (33%) · dolly_push_in 178 (18%) · macro_insert 124 (13%) · ecu_face 78 (8%) · ots 75 (8%) · ground_track 54 (6%) · low_tilt_up 52 (5%) · crane_down 51 (5%) · crane_up 28 (3%) · orbit_reveal 15 (2%) · whip_pan 5 (<1%) | §5.3 mix ranges |
| Longest shots | logged 8–10 s, but checked (2026-12-08): these entries contain angle changes the detector merged (e.g. `eQR3pgMiUF0` shot 15). Frame-level: longest single camera in Spike 6.47 s (push-in) | SH-03: moving camera ≤ 6.5 s, over 3 s must move |
| Camera rhythm (10 Shorts, frame-level) | event every 1.59 s (1.18–2.06); motion 71.3% of frames (54.4–95.9%); per video depth 12.2 · vertical 8.9 · horizontal 3.0 moves; roll mean 14.7°, median 12.3°, max 35.3°; static moments carry a 3–9% micro push | SH-03, SH-08 |
| Shortest shots | 0.3–0.6 s, one picturable word (per Short p10 0.4 s, min 0.3 s) | SH-03 floor, SH-04 |
| Endings | literal loop · callback · viewer question + held shot · visual gag; never an outro or CTA | ST-12, SH-09 |
| Captions | white bold sans with a thin black outline, no box, ≈ 70% from the top, 1–2 words (max 3), change with speech not with cuts, digits | §9 (our exact numbers are in §9.1, not these) |
| In-scene text | signs and screens repeat the key idea or number | SE-09 |

**Our own baseline (first bean-cast Short, Silence v1, 51.27 s, after 6 h):** YouTube 6.1K views · average view 48 s (≈ 94% of length) · 75% stayed to the end · 91 likes (≈ 15 per 1K views) · +25 subscribers (≈ 4 per 1K). Instagram 9,251 views, average 36 s, 9 shares. TikTok 5,771 views. These numbers set the starting targets in §11.6.

# Appendix L — `bible_lint.py` checks (new in v3)

Run from `wing-v2/`: `python3 scripts/bible_lint.py --slug <slug> [--init]`. At G0, `--init` records `voice.sha256` once and refuses to overwrite it. Output: `review/<slug>/lint.json`. The exit code is 0 only when there is no FAIL. A WARN needs a human look and a note in `SCORECARD.md`.

| ID | Check | Level | Gate |
|---|---|---|---|
| LINT-1 | `voice.wav` is 55–67 s long (1b: WARN when it is outside the 56–64 s target) | FAIL | G0 |
| LINT-2 | `voice.wav` sha256 = `voice.sha256` recorded at G0 | FAIL | G0, G4, G5 |
| LINT-3 | `transcript.txt` exists and has no `[UNCONFIRMED]` word left | FAIL | G0 |
| LINT-4 | transcript has 145–160 words (target ~155) | WARN (the duration in LINT-1 is the binding rule) | G0/G1 |
| LINT-5 | spelled-out Arabic number words (should be digits, as narrated) | WARN | G0 |
| LINT-6 | no escalating number ladder (3 or more numbers in order, each ≥ 5× the one before) | FAIL | G1 |
| LINT-7 | `words.json` = transcript, 1:1 in count and spelling (diacritics and tatweel ignored) | FAIL | G0 |
| LINT-8 | word timings in order, start < end; last word ends before the voice ends (8b) | FAIL | G0 |
| LINT-9 | `STORY.md` contains every Story Card field (logline, hook, twist, reveal, last line, loop, beat, logic, policy, words, genre, structure, world, names) | FAIL | G1 |
| LINT-10 | the Story Card's `Structure:` line does not appear in `review/STRUCTURES.md` | FAIL | G1 |
| LINT-11 | `cues.ts` has ≥ 1 `expr`/`react` call per 2.5 s (the v3 target; the guard's hard floor is 1 per 5 s) | WARN | G3 |
| LINT-12 | `mix.wav` integrated loudness −16 LUFS ± 1 | FAIL | G4 |
| LINT-13 | `mix.wav` true peak ≤ −1 dBTP | FAIL | G4 |
| LINT-14 | `mix.wav` length = voice length (± 1 frame) | FAIL | G4 |

Trial run on Lawyer v1 (2026-12-07): LINT-1 FAIL at 54.37 s (a known waiver) · LINT-7 PASS 158/158 · LINT-12 PASS −16.0 LUFS · LINT-13 FAIL −0.9 dBTP (a 0.1 dB miss that would be fixed in the mix) · LINT-9 FAIL (its Story Card predates the v3 template). This shows the lint catches real gaps.

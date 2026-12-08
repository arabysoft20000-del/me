# SHOTLIST — yellow (Yellow) · "مفيش ولا نقطة صفرا على شاشتك"

**Reference film for the Ricks camera library** (`src/camera/ricksCameraConfig.ts`). Every view is aimed by
`applyRicksCamera(evalPath(...))`: each shot is a chain of `evaluateRicksCamera()` legs between library presets
(`P()` / `at()` in `cams.ts` scale or restate the 9 presets), pacing mode `STORY_PACING_MODES.channelBalanced`.
A leg = one eased, banked move (`transitionFrames`) then a micro-push hold (the preset's `microPushZ`, 3–9 % of the
distance). Every leg after the first is an in-shot camera event (`camEvents`). A pacing pass in `shots()` makes each
move fill ≥ 60 % of its leg (cap 3 s) and banks real moves ≥ 12° (portal legs 14–20°, one 30° freefall over the pixels).

- CompositionId **Yellow** · 1080×1920 · 30 fps · voice 62.15 s (Araby's take, untouched) · **1864 frames** = floor(62.15×30), D = 62.133 s
- **32 shots**, 30.9 shots/min · camera events 48 (one every 1.29 s; Ricks10 band 1.18–2.06) · camera moving 72.4 % (target ~71 %)
- First 3 s: 3 shots (01 push from frame 0 → 02 fly into the screen → 03), the question «…على شاشتك؟» lands at 2.10 s, no title
- Transitions into shots: **10 fly-throughs** (0.80–1.27 s: portal legs into the lens / screen / pupil / bananas / spectrum / lamp / white light, 4-frame mix at the cut) · **6 dissolves** (7–8 f) · **11 cuts** · **4 match cuts** (11 phone later, 23 brain later, 28 wall later, 32 loop)
- Loop **A (literal)**: shot 32 eases back onto frame 0's camera (end ≈ frame 0 within 4 mm) with the same pose; the one change = the bean is smug and the lens now shows the red/green sub-pixels (callback SH-13). The last word «شاشتك» flows into the first «عارف».
- End: montage 29–31 (2.13 / 1.77 / 1.03 s), then a **3.12 s held** medium of the bean with her face visible.
- Cast (Bean Cast, `beanCast.ts`): hero = `girl` (#e0338f pink, yellow bow) · eng1 = `mechanic` (#24806f, toolbelt) · eng2 = `townD` (#56739a)
- Sets (`world.ts`): ROOM (phone + paint table) · PIX (sub-pixel wall) · EYE (giant eyeball) · HALL (R/G/B cone sensors, empty yellow slot, brain) · NATURE (banana plant, spectrum board) · LAB (red/green/blue lamps on a wall = real additive light)
- Move audit vs §5.2 (32 rows): dolly_push_in 8 · macro_insert 7 · wide_establish 4 · ground_track 4 · crane_up 4 · crane_down 2 · ecu_face 1 · ots 1 · low_tilt_up 1 · orbit_reveal 1. Out of range on purpose: an explainer whose subjects are props and light (screen, paint, sensors, lamps); reactions are carried by medium/CU push-ins (03, 05, 07, 24).

`motion`, `camEvents`, `microPush`, roll are **measured** from the real camera chain (`node scripts/yellow_pacing.mjs`).

| # | from s | to s | words | move | size | set | camera legs (library presets) | motion | camEv | push | roll peak | transition in | picture |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 01 | 0.00 | 1.20 | عارف إن مفيش ولا نقطة | dolly_push_in | medium | room | Interior Dashboard 3/4 | 1.00 | 0 | 5.0% | 12° | open on motion | hook, bean + magnifier at the banana on the phone |
| 02 | 1.20 | 2.51 | صفرا على شاشتك؟ | macro_insert | insert | room | ECU Insert / Macro | 0.62 | 0 | 6.0% | 8° | fly 0.80 s | the yellow banana on the screen |
| 03 | 2.51 | 4.72 | قرّب بعدسة مكبرة على موزة صفرا... | dolly_push_in | mcu | room | Eye-Level Medium → Portal Fly-Through (portal) | 0.70 | 1 | 5.0% | 14° | cut | the bean raises the magnifier to the screen |
| 04 | 4.72 | 6.57 | متلاقيش غير نقط حمرا وخضرا! | macro_insert | ecu | pix | Lateral Tracking → Lateral Tracking → Portal Fly-Through (portal) | 0.93 | 2 | 5.0% | 15° | fly 1.03 s | inside the screen, only red and green sub-pixels |
| 05 | 6.57 | 8.37 | طب إزاي شايفها صفرا فاقعة؟ | dolly_push_in | cu | room | Eye-Level Medium | 0.61 | 0 | 5.0% | 18° | fly 1.13 s | out of the screen to the confused bean |
| 06 | 8.37 | 10.80 | هتقول الشاشة بتخلط لونين زي ألوان الرسم. | wide_establish | wide | room | High Angle / Drone | 0.63 | 0 | 5.0% | 12° | dissolve 8f | the room, the bean walks to the paint table |
| 07 | 10.80 | 12.19 | وده نص الحكاية، | dolly_push_in | mcu | room | Eye-Level Medium | 0.71 | 0 | 5.0% | 12° | cut | the bean at the paints, smug |
| 08 | 12.19 | 14.12 | بس اخلط بوية حمرا وخضرا... | crane_down | top | room | Top-Down Overhead 90° | 0.79 | 0 | 5.0% | 12° | cut | red and green paint poured into the bowl |
| 09 | 14.12 | 15.80 | يطلع بني، مش أصفر! | macro_insert | insert | room | ECU Insert / Macro → Low Angle Street/Building | 0.86 | 1 | 6.0% | 9° | dissolve 7f | brown, not yellow; up to the sign |
| 10 | 15.80 | 18.76 | طب لو بيعملوا بني، الشاشة عملت أصفر إزاي؟ | ots | medium | room | Eye-Level Medium → Interior Dashboard 3/4 | 0.70 | 1 | 4.0% | 12° | cut | brown bowl in hand, then over the shoulder to the yellow screen |
| 11 | 18.76 | 20.19 | السر مش في الشاشة... | low_tilt_up | wide | room | Low Angle Street/Building | 0.81 | 0 | 5.0% | 12° | match | the phone from below, the bean shakes her head |
| 12 | 20.19 | 22.18 | السر في ثغرة جوه عينك! | dolly_push_in | cu | eye | Low Angle Street/Building → Portal Fly-Through (portal) | 0.90 | 1 | 5.0% | 16° | dissolve 7f | the giant eye, into the pupil |
| 13 | 22.18 | 24.08 | عينك فيها تلات مستشعرات بس: | crane_up | wide | hall | High Angle / Drone | 0.61 | 0 | 5.0% | 14° | fly 1.13 s | inside the eye, three cone sensors |
| 14 | 24.08 | 25.91 | أحمر، أخضر، وأزرق... | ground_track | medium | hall | Lateral Tracking | 0.84 | 0 | 4.0% | 12° | cut | red, green, blue sensors light in turn |
| 15 | 25.91 | 27.52 | ومفيش مستشعر أصفر! | macro_insert | insert | hall | ECU Insert / Macro | 0.63 | 0 | 6.0% | 5° | cut | the empty yellow slot, crossed out |
| 16 | 27.52 | 29.77 | طب إزاي بتشوف موزة صفرا في الطبيعة؟ | wide_establish | wide | nature | High Angle / Drone → Portal Fly-Through (portal) | 0.78 | 1 | 5.0% | 14° | dissolve 8f | a banana plant in the sun |
| 17 | 29.77 | 32.47 | الضوء الأصفر الحقيقي بيقع بين الأحمر والأخضر، | ground_track | insert | nature | Lateral Tracking → Lateral Tracking → Portal Fly-Through (portal) | 0.74 | 2 | 5.0% | 16° | fly 1.27 s | real yellow light sits between red and green |
| 18 | 32.47 | 34.27 | فيشغّل المستشعرين سوا... | crane_up | wide | hall | High Angle / Drone | 0.59 | 0 | 5.0% | 14° | fly 1.03 s | the yellow beam lights red and green together |
| 19 | 34.27 | 36.67 | ومخك يترجم الإشارتين: أصفر! | crane_up | medium | hall | Low Angle Street/Building → Eye-Level Medium | 0.76 | 1 | 6.0% | 12° | cut | two signals climb to the brain, which says yellow |
| 20 | 36.67 | 38.65 | وهنا المهندسين قفشوا الثغرة... | wide_establish | wide | lab | Lateral Tracking | 0.80 | 0 | 5.0% | 12° | dissolve 7f | the engineers spot the loophole on the blueprint |
| 21 | 38.65 | 42.04 | عملوا إيه؟ نوّروا لمبة حمرا جنب لمبة خضرا! | ecu_face | ecu | lab | ECU Insert / Macro → High Angle / Drone → Portal Fly-Through (portal) | 0.72 | 2 | 6.0% | 13° | cut | what did they do? a red lamp next to a green lamp |
| 22 | 42.04 | 43.81 | عينك بعتت نفس الإشارتين... | crane_down | wide | hall | High Angle / Drone | 0.60 | 0 | 5.0% | 14° | fly 1.07 s | the red and green lamps light the same two sensors |
| 23 | 43.81 | 45.54 | ومخك صدّق إنه أصفر، | dolly_push_in | cu | hall | Eye-Level Medium | 0.77 | 0 | 5.0% | 12° | match | the brain believes it is yellow |
| 24 | 45.54 | 47.53 | بس الخدعة مش للأصفر بس! | dolly_push_in | mcu | lab | Eye-Level Medium → Portal Fly-Through (portal) | 0.70 | 1 | 5.0% | 13° | cut | not just yellow, the blue lamp |
| 25 | 47.53 | 49.35 | بالتلات لمبات دول، موبايلك بيألف | crane_up | wide | lab | Low Angle Street/Building | 0.60 | 0 | 5.0% | 12° | fly 1.00 s | three lamps, three circles of light |
| 26 | 49.35 | 51.00 | ستاشر مليون لون: | macro_insert | insert | lab | ECU Insert / Macro | 0.61 | 0 | 6.0% | 5° | cut | 16,000,000 colours |
| 27 | 51.00 | 52.60 | أحمر وأزرق يعملوا بنفسجي، | ground_track | cu | lab | Lateral Tracking | 0.75 | 0 | 4.0% | 12° | cut | red + blue = purple on the wall |
| 28 | 52.60 | 54.08 | والتلاتة سوا يعملوا أبيض! | orbit_reveal | wide | lab | High Angle / Drone → Portal Fly-Through (portal) | 0.91 | 1 | 5.0% | 16° | match | all three make white |
| 29 | 54.08 | 56.21 | شاشتك عمرها ما طلّعت أصفر... | ground_track | ecu | pix | Lateral Tracking → Lateral Tracking → Portal Fly-Through (portal) | 0.92 | 2 | 5.0% | 30° | fly 0.90 s | the screen never made yellow |
| 30 | 56.21 | 57.98 | مخك هو اللي بيخترعه! | dolly_push_in | cu | hall | Eye-Level Medium | 0.60 | 0 | 5.0% | 14° | fly 1.00 s | your brain invents it |
| 31 | 57.98 | 59.01 | بص تاني على الموزة الصفرا، | macro_insert | insert | room | ECU Insert / Macro | 0.68 | 0 | 6.0% | 8° | dissolve 7f | look at the banana again |
| 32 | 59.01 | 62.13 | دلوقتي عارف إن مفيش ولا نقطة صفرا على شاشتك. | dolly_push_in | medium | room | Eye-Level Medium | 0.51 | 0 | 4.8% | 6° | match | the callback, ends on frame 0 |

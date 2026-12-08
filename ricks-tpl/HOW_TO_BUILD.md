# دليل بناء أي شورت بأسلوب Ricks Clips على جهازك

هذا المجلد هو القالب الجاهز (Remotion 4 + Three.js) مضبوطاً بالكامل على أرقام **Ricks Clips** المقاسة من التحليل في `STYLE.md`، مع دعم كامل للعربية (`Cairo-Black.ttf` + RTL) والإنجليزية (`ArchivoBlack`).

## التشغيل أول مرة على جهازك (بـ GPU)
```bash
npm install
npm run typecheck
node scripts/stills.mjs 450 --id Mill
```
> لا تشغّل `npm audit fix --force` حتى لا يتغيّر إصدار Remotion المثبت (`4.0.530`).
> الإعدادات مضبوطة على `gl: 'angle'` للاستفادة من كارت الشاشة (GPU) مباشرة.

## بناء أي شورت جديد في 5 خطوات
1. **انسخ القالب:** انسخ مجلد `src/films/starter` (أو `src/films/yellow` كمثال عربي كامل من 4 بيئات) إلى `src/films/<اسم_الفيلم>` وسجّله في `src/films/index.ts`.
2. **جهّز الصوت وتوقيت الكلمات:** ضع تسجيلك الصوتي في `public/<اسم_الفيلم>/voice.wav` واستخرج توقيت كل كلمة في `src/films/<اسم_الفيلم>/words.json`:
   ```bash
   python scripts/words.py --film <اسم_الفيلم> path/to/voice.wav
   ```
3. **ابنِ البيئة والمشاهد:**
   - `world.ts`: ابنِ الغرف والعناصر ثلاثية الأبعاد بخامات `paint()` (`brick`, `wood`, `plaster`, `stone`, ...).
   - `looks.ts`: اضبط الإضاءة والسطوع لتقترب من هدف `STYLE.md` (`brightness ~0.43`).
   - `film.ts`: اربط كل لقطة بالكلمات عبر جدول `W` (`at('الكلمة')`)، واستخدم `joinAt()` للانتقالات السلسة بالكاميرا و`dissolve: true` (9 فريمات) عند تغيير المكان.
4. **افحص لقطات سريعة قبل الريندر الكامل:**
   ```bash
   node scripts/stills.mjs 20 150 450 900 --id <Id>
   ```
5. **الريندر النهائي ومكس الصوت (`-14.1 LUFS`):**
   ```bash
   node scripts/render.mjs --id <Id> --name final
   python scripts/mix.py --film <اسم_الفيلم> out/<اسم_الفيلم>/final.mp4 out/<اسم_الفيلم>/final_mix.mp4
   ```

## الأرقام المستهدفة للأسلوب (ملخص `STYLE.md`)
- **المدة:** ~60–65 ثانية (بداية خطّافة عند `0.0s` بلا مقدمات).
- **الإيقاع والكاميرا:** حركة كاميرا مستمرة (handheld push/pull)، ~15–16 قطع/دقيقة (88% عند بداية كلمة).
- **الكابشن:** كلمة واحدة في كل مرة (`0.25s`)، ارتفاع `y = 70.5%`، أبيض بحد أسود سميك، تسبق الصوت بـ `0.03s`.
- **الصوت:** `-14.1 LUFS`، وموسيقى خلفية مستمرة عند `-21 dB` تحت الصوت.

## استخدام مكتبة الـ 52 شخصية الجاهزة
تم دمج جميع ملفاتك الـ 52 داخل `src/engine/characters/specs/` وربطها بمحرّك الشخصيات في `src/engine/characters/index.ts`.
لإضافة أي شخصية في أي شورت جديد داخل `film.ts`:
```ts
import { createActor } from '../../engine/characters';

this.cast = {
  chef: createActor('chef'),
  ines: createActor('blind2_ines'),
  boss: createActor('boss'),
};
```
يمكنك استعراض كل أسماء الشخصيات الـ52 في `src/engine/characters/catalog.json` (مثل: `chef`, `engineer`, `farmer`, `inspector`, `nurse`, `postman`, `tycoon`, `walter`, `blind2_ines`, ...).

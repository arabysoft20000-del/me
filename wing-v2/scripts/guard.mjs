// The render guard (Bible §25). Every render workflow runs it BEFORE rendering; a failing guard fails the build.
//   node scripts/guard.mjs --id <CompositionId> [--frames 20,170,770,1060] [--out out/guard/<id>] [--max-de 3]
// It (1) scans the film's source for anything that switches envHQ or the expression system off, (2) renders 4 guard
// frames twice: the real look (input prop guard:true) and the reference look (guardRef:true, bare sets), collecting the
// GUARD telemetry lines the Stage prints, then (3) runs scripts/guard_check.py: lift log must be 0, every bean ΔE2000
// <= 3 vs the reference, no set-dressing prop in front of a character, >= 1 expression/reaction cue per 5 s of voice.
// Output: out/guard/<id>/report.json, quality_sheet.jpg (the 4-frame quality contact sheet for Araby), new/, ref/.
// Guard frames: --frames, else src/films/<slug>/guard.json {"frames": [...]}, else 12% / 37% / 62% / 90% of the film.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

// Films finished before the guard existed (2026-12-07). They may be re-rendered as they are, but only the lift check
// applies to them. This list is FROZEN: adding a film to it is a guard bypass and is rejected in review (Bible §25).
const LEGACY = new Set(['Wing2', 'Silence', 'SilenceStills', 'LightScale', 'LightScaleStills', 'BeanStills', 'BeanScene', 'BeanFaces', 'BeanTurntable', 'BeanCastSheet', 'BeanHero', 'LawyerStills']);
const LEGACY_SHA256 = '1b040f092eac46b715f3a83a1aa4556c5906079c930d75ca24c5c3e2fa16b3c6';

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const id = opt('--id', null);
if (!id) {
  console.error('usage: node scripts/guard.mjs --id <CompositionId> [--frames a,b,c,d]');
  process.exit(2);
}
const fail = (m) => {
  console.error(`GUARD FAIL: ${m}`);
  process.exit(1);
};
if (crypto.createHash('sha256').update([...LEGACY].sort().join('\n')).digest('hex') !== LEGACY_SHA256) fail('the frozen LEGACY list was changed (Bible §25)');
const legacy = LEGACY.has(id);

// ---- 1. static scan of the film's own folder
function slugOf(compId) {
  const root = path.resolve('src/films');
  for (const d of fs.readdirSync(root)) {
    const dir = path.join(root, d);
    if (!fs.statSync(dir).isDirectory() || d.startsWith('_')) continue;
    for (const f of fs.readdirSync(dir)) {
      if (!/\.(ts|tsx)$/.test(f)) continue;
      if (new RegExp(`id:\\s*['"]${compId}['"]`).test(fs.readFileSync(path.join(dir, f), 'utf8'))) return d;
    }
  }
  return null;
}
const slug = slugOf(id);
if (!slug) fail(`no film folder declares id '${id}'`);
const filmDir = path.resolve('src/films', slug);
const srcFiles = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(f)) srcFiles.push(p);
  }
})(filmDir);
const staticFails = [];
if (!legacy) {
  // A file that declares a frozen LEGACY composition (e.g. lawyer/stills.ts = LawyerStills, which reads its own
  // `times` prop) is not part of this film's render path and is skipped, provided no scanned file imports it.
  const declares = (s) => [...s.matchAll(/\bid:\s*['"`]([^'"`]+)['"`]/g)].map((m) => m[1]);
  const read = srcFiles.map((p) => [p, fs.readFileSync(p, 'utf8')]);
  const skipped = read.filter(([, s]) => { const ids = declares(s); return ids.length > 0 && !ids.includes(id) && ids.every((x) => LEGACY.has(x)); });
  const all = read.filter((e) => !skipped.includes(e));
  for (const [sp] of skipped) {
    const base = path.basename(sp).replace(/\.(ts|tsx)$/, '');
    // any string literal naming it (import x from, import './x', import('./x'), require('./x'), with or without extension)
    for (const [p, s] of all) if (new RegExp(`['"\`](\\./|\\.\\./${slug}/)${base}(\\.[cm]?[jt]sx?)?['"\`]`).test(s)) staticFails.push(`${path.relative('.', p)} imports the legacy file ${path.relative('.', sp)}`);
    console.log(`guard: skipping legacy file ${path.relative('.', sp)} (${declares(fs.readFileSync(sp, 'utf8')).join(', ')})`);
  }
  const banned = [
    [/envhq\s*['"]?\s*[:=]\s*false/i, 'switches envHQ off'],
    [/\bisGuard(Ref)?\b|guardRef|getInputProps|\bQUALITY\.|BEAN_DRAWS/i, 'reads guard state / input props'],
    [/noLint/, 'hides a mesh from the guard (noLint is engine-only)'],
    [/envhq\s*['"]?\s*[:=]\s*(0|!1|null|undefined|off)/i, 'switches envHQ off'],
    [/expressions\s*['"]?\s*[:=]\s*false/i, 'switches expressions off'],
    [/uAgx\.value\s*=\s*1/, 'turns AgX on (banned)'],
    [/autoBlink\s*:\s*false/, 'switches blinking off'],
  ];
  for (const [p, s] of all) for (const [re, why] of banned) if (re.test(s)) staticFails.push(`${path.relative('.', p)} ${why}`);
  const joined = all.map(([, s]) => s).join('\n');
  if (!/new Stage\(/.test(joined)) staticFails.push('the film does not build a Stage (src/engine/stage.ts)');
  if (!/\.environment\(/.test(joined)) staticFails.push('the film never calls stage.environment() (envHQ)');
  if (!/\.probe\(/.test(joined)) staticFails.push('the film never calls stage.probe() (guard telemetry)');
  if (!/\.(expr|react)\(/.test(joined)) staticFails.push('the film cues no expressions/reactions');
}

let voiceSec = 0;
if (!legacy) {
  const wp = path.join(filmDir, 'words.json');
  if (!fs.existsSync(wp)) staticFails.push('no words.json in the film folder (the guard reads the voice length from it)');
  else {
    const W = JSON.parse(fs.readFileSync(wp, 'utf8'));
    voiceSec = W.length ? W[W.length - 1].e - W[0].s : 0;
  }
}

// ---- 2. guard renders
const out = path.resolve(opt('--out', `out/guard/${id}`));
fs.mkdirSync(path.join(out, 'new'), { recursive: true });
fs.mkdirSync(path.join(out, 'ref'), { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public') });
const chromiumOptions = { gl: process.env.GL || 'swangle' };
const base = { film: id, quality: 0, scale: 1, captions: false, audio: false };
const comp0 = await selectComposition({ serveUrl, id, inputProps: base, chromiumOptions });
let frames = (opt('--frames', '') || '').split(',').filter(Boolean).map(Number);
if (!frames.length && fs.existsSync(path.join(filmDir, 'guard.json'))) frames = JSON.parse(fs.readFileSync(path.join(filmDir, 'guard.json'), 'utf8')).frames ?? [];
const DEFAULT_FRAMES = [0.12, 0.37, 0.62, 0.9].map((k) => Math.floor(k * (comp0.durationInFrames - 1)));
// the film's own guard frames are added to, never replace, the spread-out defaults (no cherry-picking an empty frame)
frames = [...new Set([...(legacy ? [] : DEFAULT_FRAMES), ...(frames.length ? frames : DEFAULT_FRAMES)])].sort((a, b) => a - b);
const sheetFrames = (opt('--frames', '') || fs.existsSync(path.join(filmDir, 'guard.json'))) && frames.length > 4 ? frames.filter((f) => !DEFAULT_FRAMES.includes(f) || frames.length <= 4) : frames;
const tele = { new: {}, ref: {} };
const times = {};
for (const [kind, extra] of [['new', { guard: true }], ['ref', { guardRef: true }]]) {
  if (legacy && kind === 'ref') break;
  const inputProps = { ...base, ...extra };
  const composition = await selectComposition({ serveUrl, id, inputProps, chromiumOptions });
  for (const f of frames) {
    const t0 = Date.now();
    await renderStill({
      serveUrl, composition, frame: f, inputProps, chromiumOptions, overwrite: true, timeoutInMilliseconds: 240000,
      output: path.join(out, kind, `f${String(f).padStart(4, '0')}.png`),
      onBrowserLog: (log) => {
        const t = String(log.text ?? '');
        const i = t.indexOf('GUARD {');
        if (i < 0) return;
        try {
          const j = JSON.parse(t.slice(i + 6));
          const prev = tele[kind][f];
          // a dissolve renders two views: keep the union of their beans
          tele[kind][f] = prev ? { ...j, beans: [...prev.beans, ...j.beans.filter((b) => !prev.beans.some((p) => p.who === b.who))] } : j;
        } catch (e) {
          console.error('bad GUARD line', e);
        }
      },
    });
    times[`${kind}:${f}`] = (Date.now() - t0) / 1000;
    process.stdout.write(`${kind} f${f} ${times[`${kind}:${f}`].toFixed(1)} s\n`);
  }
}
// a film must render the same pixels whether or not it is being measured
if (!legacy) {
  fs.mkdirSync(path.join(out, 'plain'), { recursive: true });
  const composition = await selectComposition({ serveUrl, id, inputProps: base, chromiumOptions });
  for (const f of frames.slice(0, 2)) {
    await renderStill({ serveUrl, composition, frame: f, inputProps: base, chromiumOptions, overwrite: true, timeoutInMilliseconds: 240000, output: path.join(out, 'plain', `f${String(f).padStart(4, '0')}.png`) });
  }
  for (const f of frames) {
    if (!tele.new[f]) staticFails.push(`no GUARD telemetry for f${f} (stage.probe() not called for every view)`);
    if (!tele.ref[f]) staticFails.push(`no reference telemetry for f${f}`);
  }
  if (!Object.values(tele.new).some((t) => t.beans && t.beans.length)) staticFails.push('no bean was measured in any guard frame');
}
fs.writeFileSync(path.join(out, 'telemetry.json'), JSON.stringify(tele, null, 1));
fs.writeFileSync(path.join(out, 'times.json'), JSON.stringify(times, null, 1));

// ---- 3. decide
const py = spawnSync('python3', ['scripts/guard_check.py', '--voice-sec', String(voiceSec), '--plain', path.join(out, 'plain'), '--new', path.join(out, 'new'), '--ref', path.join(out, 'ref'), '--tele', path.join(out, 'telemetry.json'), '--out', out, '--film', id, '--max-de', opt('--max-de', '3.0'), '--sheet-frames', sheetFrames.join(','), ...(legacy ? ['--legacy'] : [])], { stdio: 'inherit' });
if (staticFails.length) {
  for (const s of staticFails) console.error(`GUARD FAIL (source): ${s}`);
  const rp = path.join(out, 'report.json');
  if (fs.existsSync(rp)) {
    const r = JSON.parse(fs.readFileSync(rp, 'utf8'));
    r.pass = false;
    r.failures = [...staticFails.map((s) => `source: ${s}`), ...(r.failures ?? [])];
    fs.writeFileSync(rp, JSON.stringify(r, null, 1));
  }
  process.exit(1);
}
if (py.status !== 0) fail(`guard_check.py exited ${py.status} (see ${path.relative('.', out)}/report.json)`);
console.log(`GUARD PASS ${id}${legacy ? ' (legacy: lift check only)' : ''} -> ${path.relative('.', out)}/quality_sheet.jpg`);

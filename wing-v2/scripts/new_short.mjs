#!/usr/bin/env node
// scripts/new_short.mjs - scaffold a new short from src/films/_template (run from wing-v2/)
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';

// Everything this script creates is recorded; any failure after the first write rolls it all back (no half-made short).
const created = [];
let indexBackup = null;
function rollback() {
  for (const p of created.reverse()) {
    try { rmSync(p, { recursive: true, force: true }); } catch (e) { console.error(`rollback: could not remove ${p}: ${e.message}`); }
  }
  if (indexBackup) {
    try { writeFileSync(indexBackup.path, indexBackup.text); } catch (e) { console.error(`rollback: could not restore ${indexBackup.path}: ${e.message}`); }
  }
  if (created.length || indexBackup) console.error('rolled back: no files from this run were left behind');
  created.length = 0;
  indexBackup = null;
}
const die = (msg, code = 1) => { console.error(`error: ${msg}`); rollback(); process.exit(code); };
process.on('uncaughtException', (e) => die(`unexpected: ${e?.stack ?? e}`));
process.on('SIGINT', () => die('interrupted', 130));
const TEXT_EXT = new Set(['.ts', '.md', '.json']);

// ---- args ----
const argv = process.argv.slice(2);
const pos = [];
const flags = {};
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) {
    const k = argv[i].slice(2);
    if (!['voice', 'words', 'id'].includes(k) || i + 1 >= argv.length) die(`bad or incomplete flag ${argv[i]}`, 2);
    flags[k] = argv[++i];
  } else pos.push(argv[i]);
}
const [slug, COMP] = pos;
if (pos.length !== 2) die('usage: node scripts/new_short.mjs <slug> <CompositionId> [--voice p] [--words p]', 2);

// ---- 1. validate ----
if (!/^[a-z][a-z0-9-]{1,30}$/.test(slug)) die(`invalid slug "${slug}" (must match /^[a-z][a-z0-9-]{1,30}$/)`, 2);
if (!/^[A-Z][A-Za-z0-9]{1,30}$/.test(COMP)) die(`invalid CompositionId "${COMP}" (must match /^[A-Z][A-Za-z0-9]{1,30}$/)`, 2);
const filmDir = join('src', 'films', slug);
if (existsSync(filmDir)) die(`${filmDir} already exists`, 2);
if (!existsSync(join('src', 'films', '_template'))) die('src/films/_template not found; run from wing-v2/', 2);
if (existsSync(join('..', '.github', 'workflows', `${slug}-render.yml`))) die(`workflow ${slug}-render.yml already exists`, 2);
if (existsSync(join('public', slug, 'voice.wav'))) die(`public/${slug}/voice.wav already exists`, 2);

function walk(dir, pred, out = []) {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, pred, out);
    else if (pred(p)) out.push(p);
  }
  return out;
}
const idNeedle = `id: '${COMP}'`;
for (const f of walk('src/films', p => p.endsWith('index.ts'))) {
  if (readFileSync(f, 'utf8').includes(idNeedle)) die(`CompositionId ${COMP} already used in ${f}`, 2);
}

if (flags.words && !existsSync(flags.words)) die(`--words file not found: ${flags.words}`, 2);
if (flags.voice && !existsSync(flags.voice)) die(`--voice file not found: ${flags.voice}`, 2);
if (flags.words) { try { JSON.parse(readFileSync(flags.words, 'utf8')); } catch (e) { die(`--words is not valid JSON: ${e.message}`, 2); } }

const CAMEL = slug.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const subst = s => s.split('__SLUG__').join(slug).split('__COMP__').join(COMP).split('__CAMEL__').join(CAMEL);

// ---- 2. copy template ----
function copyTree(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const e of readdirSync(src, { withFileTypes: true })) {
    const s = join(src, e.name);
    const d = join(dst, subst(e.name));
    if (e.isDirectory()) copyTree(s, d);
    else if (existsSync(d)) die(`refusing to overwrite ${d}`);
    else if (TEXT_EXT.has(extname(s))) writeFileSync(d, subst(readFileSync(s, 'utf8')));
    else copyFileSync(s, d);
  }
}
created.push(filmDir);
copyTree(join('src', 'films', '_template'), filmDir);

// ---- 3. words / voice / amp ----
let words = null;
if (flags.words) {
  if (!existsSync(flags.words)) die(`--words file not found: ${flags.words}`);
  copyFileSync(flags.words, join(filmDir, 'words.json'));
  words = JSON.parse(readFileSync(flags.words, 'utf8'));
}
if (flags.voice) {
  if (!existsSync(flags.voice)) die(`--voice file not found: ${flags.voice}`);
  const dst = join('public', slug, 'voice.wav');
  if (existsSync(dst)) die(`${dst} already exists`, 2);
  if (!existsSync(dirname(dst))) created.push(dirname(dst));
  else created.push(dst);
  mkdirSync(dirname(dst), { recursive: true });
  copyFileSync(flags.voice, dst);
  const r = spawnSync('python3', ['scripts/amp.py', dst, join(filmDir, 'amp.json')], { stdio: 'inherit' });
  if (r.status !== 0) console.warn(`warning: amp.py failed (status ${r.status}); keeping template amp.json`);
}

// ---- 4. register in index.ts ----
const indexPath = join('src', 'films', 'index.ts');
let idx = readFileSync(indexPath, 'utf8');
indexBackup = { path: indexPath, text: idx };
const imports = [...idx.matchAll(/^import .*$/gm)];
if (!imports.length) die(`no import lines found in ${indexPath}`);
const lastImp = imports[imports.length - 1];
const impEnd = lastImp.index + lastImp[0].length;
idx = idx.slice(0, impEnd) + `\nimport { ${CAMEL} } from './${slug}';` + idx.slice(impEnd);
const marker = 'export const FILMS: FilmDef[] = [';
const mPos = idx.indexOf(marker);
if (mPos < 0) die(`marker "${marker}" not found in ${indexPath}`);
const insAt = mPos + marker.length;
idx = idx.slice(0, insAt) + `\n  ${CAMEL},` + idx.slice(insAt);
writeFileSync(indexPath, idx);

// ---- 5. render workflow ----
let duration = 60;
words = words ?? JSON.parse(readFileSync(join(filmDir, 'words.json'), 'utf8'));
if (words) {
  const arr = Array.isArray(words) ? words : words.words;
  const last = arr?.[arr.length - 1];
  const e = Number(last?.e ?? last?.end);
  if (!Number.isFinite(e)) die('could not read end time of last word in words.json');
  duration = e + 0.5;
}
const frames = Math.floor(duration * 30);
const wfTemplate = join('templates', 'render-workflow.yml');
if (!existsSync(wfTemplate)) die(`${wfTemplate} not found`);
const wfDst = join('..', '.github', 'workflows', `${slug}-render.yml`);
if (existsSync(wfDst)) die(`${wfDst} already exists`, 2);
if (!existsSync(dirname(wfDst))) created.push(dirname(wfDst));
mkdirSync(dirname(wfDst), { recursive: true });
created.push(wfDst);
writeFileSync(wfDst, readFileSync(wfTemplate, 'utf8')
  .split('__SLUG__').join(slug).split('__COMP__').join(COMP).split('__FRAMES__').join(String(frames)));

// ---- 6. done: nothing to roll back any more ----
created.length = 0;
indexBackup = null;
console.log(`\nCreated short "${slug}" (composition ${COMP}, ${CAMEL}), ${frames} frames (${duration.toFixed(1)} s).`);
console.log(`Next steps:
  1. Edit src/films/${slug}/world.ts (sets) and dressing.ts (prop kit).
  2. Write shots in src/films/${slug}/film.ts.
  3. Add cue expressions in src/films/${slug}/cues.ts (>= 1 per 5 s of voice).
  4. Run: node scripts/guard.mjs --id ${COMP}
  5. Commit.`);

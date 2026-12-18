// S5: the Persian content files (plans/S5/plan.md "Tests first").
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { CARD_IDS, ROLE_IDS } from '../../src/engine/ids.ts';
import { DEFAULT_NIGHT_ORDER } from '../../src/engine/roles.ts';
import {
  CARD_FIELDS,
  ROLE_FIELDS,
  cardProblems,
  glossaryProblems,
  isFaPath,
  isOneSentence,
  narrationProblems,
  PERSIAN,
  placeholdersIn,
  roleProblems,
  stringLeaves,
  stripPlaceholders,
  type Json,
} from './checks.ts';

const contentDir = path.resolve(import.meta.dirname, '../../content');
const load = (file: string): Record<string, Record<string, Json>> => {
  const p = path.join(contentDir, file);
  if (!existsSync(p)) throw new Error(`content/${file} does not exist`);
  return JSON.parse(readFileSync(p, 'utf8'));
};
const roles = () => load('roles.json');
const cards = () => load('cards.json');
const narration = () => load('narration.json');
const glossary = () => load('glossary.json');

const GLOSSARY_IDS = [
  'god',
  'citizens',
  'mafia',
  'introNight',
  'night',
  'day',
  'longTurn',
  'challenge',
  'defense',
  'accusationVote',
  'eliminationVote',
  'middaySleep',
  'deathLottery',
  'inquiry',
  'lastMoveCard',
  'silenced',
  'shield',
];

const EVENT_KEYS = [
  'lobbyWaiting',
  'introNightFall',
  'wake.introMafia',
  'introShow',
  'nightFall',
  'ask.mafia',
  'ask.cardDrawer',
  'insomniaNight',
  'morning',
  'deaths.one',
  'deaths.many',
  'deaths.none',
  'silenced',
  'bought',
  'inquiry',
  'middaySleep',
  'lotteryStart',
  'elim.vote',
  'elim.mayor',
  'elim.mayorCancel',
  'elim.lottery',
  'elim.none',
  'cardDraw',
  'end.citizens',
  'end.mafia',
];
const WAKE_SLOTS = [...DEFAULT_NIGHT_ORDER, 'cardDrawer', 'godfather', 'bodyguard', 'mayor'];
const NARRATION_KEYS = [...EVENT_KEYS, ...WAKE_SLOTS.flatMap((s) => [`wake.${s}`, `sleep.${s}`])];

// Literal copy of ux-spec "Persian vocabulary" (ZWNJ written as \u200c).
const ROLE_NAMES: Record<string, string> = {
  simpleCitizen: 'شهروند ساده',
  doctor: 'دکتر',
  detective: 'کارآگاه',
  professional: 'حرفه\u200cای',
  dieHard: 'جان\u200cسخت',
  mayor: 'شهردار',
  psychiatrist: 'روانپزشک',
  seller: 'فروشنده',
  sleepwalker: 'خوابگرد',
  godfather: 'پدرخوانده',
  drLecter: 'دکتر لکتر',
  joker: 'جوکر',
  simpleMafia: 'مافیای ساده',
  bodyguard: 'محافظ',
};
const CARD_NAMES: Record<string, string> = {
  greenPath: 'مسیر سبز',
  redCarpet: 'فرش قرمز',
  beautifulMind: 'ذهن زیبا',
  insomnia: 'بی\u200cخوابی',
  dizziness: 'گیجی',
  finalShot: 'شلیک نهایی',
};
const GLOSSARY_TERMS: Record<string, string> = {
  god: 'خدا',
  citizens: 'شهروندان',
  mafia: 'مافیا',
  introNight: 'شب معارفه',
  night: 'شب',
  day: 'روز',
  longTurn: 'نوبت اصلی',
  challenge: 'چالش',
  defense: 'دفاع',
  accusationVote: 'رأی\u200cگیری دفاع',
  eliminationVote: 'رأی\u200cگیری خروج',
  middaySleep: 'خواب نیم\u200cروز',
  deathLottery: 'قرعهٔ مرگ',
  inquiry: 'استعلام',
  lastMoveCard: 'کارت حرکت آخر',
  silenced: 'ساکت',
  shield: 'سپر',
};

const BANNED = [
  'شهروند عادی',
  'مافیای عادی',
  'جان سخت',
  'روان\u200cپزشک',
  'روان پزشک',
  'کاراگاه',
  'نگهبان',
  'بادیگارد',
  'اسنایپر',
  'گادفادر',
  'قرعه مرگ',
  'نیمروز',
];
// «رای» without hamza as a word (ZWNJ, space or punctuation around it count as word edges).
const RAY_WORD = /(?<![\u0600-\u06FF])رای(?![\u0600-\u06FF])/;

const allFaStrings = () =>
  ['roles.json', 'cards.json', 'narration.json', 'glossary.json'].flatMap((f) =>
    stringLeaves(load(f)).filter((l) => isFaPath(l.path)).map((l) => ({ ...l, path: `${f}:${l.path}` })),
  );

test('[D10] roles.json holds exactly the engine\'s role ids, each with the five _fa fields filled', () => {
  expect(roleProblems(roles(), ROLE_IDS)).toEqual([]);
});

test('[D10] cards.json holds exactly the engine\'s card ids, each with the four _fa fields filled', () => {
  expect(cardProblems(cards(), CARD_IDS)).toEqual([]);
});

test('[D10] glossary.json holds exactly the planned terms, each with term_fa and definition_fa filled', () => {
  expect(Object.keys(glossary())).toEqual(GLOSSARY_IDS);
  expect(glossaryProblems(glossary(), GLOSSARY_IDS)).toEqual([]);
});

test('[D10] reference_fa is a non-empty list of lines and every other field is one string', () => {
  const bad: string[] = [];
  for (const [id, r] of Object.entries(roles())) {
    const ref = r.reference_fa;
    if (!Array.isArray(ref) || ref.length === 0 || !ref.every((x) => typeof x === 'string' && x.trim()))
      bad.push(`${id}.reference_fa`);
    for (const f of ROLE_FIELDS) if (f !== 'reference_fa' && typeof r[f] !== 'string') bad.push(`${id}.${f}`);
  }
  for (const [id, c] of Object.entries(cards())) for (const f of CARD_FIELDS) if (typeof c[f] !== 'string') bad.push(`${id}.${f}`);
  for (const [id, g] of Object.entries(glossary()))
    for (const f of ['term_fa', 'definition_fa']) if (typeof g[f] !== 'string') bad.push(`${id}.${f}`);
  expect(bad).toEqual([]);
});

test('[UX14] narration.json holds exactly the planned keys', () => {
  expect(new Set(Object.keys(narration()))).toEqual(new Set(NARRATION_KEYS));
  expect(Object.keys(narration())).toHaveLength(NARRATION_KEYS.length);
});

test('[UX14] every narration key has at least three different variants', () => {
  const bad = Object.entries(narration())
    .filter(([, e]) => !Array.isArray(e.lines_fa) || new Set(e.lines_fa as string[]).size < 3)
    .map(([k]) => k);
  expect(bad).toEqual([]);
});

test('[UX14] every narration variant is one sentence of at most 110 characters', () => {
  const bad = Object.entries(narration()).flatMap(([k, e]) =>
    (e.lines_fa as string[]).filter((l) => !isOneSentence(l)).map((l) => `${k}: ${l}`),
  );
  expect(bad).toEqual([]);
});

test('[UX14] placeholders are only {name} and {names}, and every variant of a key uses exactly the key\'s declared ones', () => {
  const bad: string[] = [];
  for (const [k, e] of Object.entries(narration())) {
    const declared = e.placeholders as string[];
    if (!Array.isArray(declared)) {
      bad.push(`${k}: no placeholders list`);
      continue;
    }
    for (const p of declared) if (p !== 'name' && p !== 'names') bad.push(`${k}: declares ${p}`);
    const want = [...new Set(declared)].sort().join(',');
    for (const l of e.lines_fa as string[]) {
      const got = placeholdersIn(l);
      for (const p of got) if (p !== 'name' && p !== 'names') bad.push(`${k}: uses ${p}`);
      if (got.join(',') !== want) bad.push(`${k}: ${l}`);
    }
  }
  expect(bad).toEqual([]);
});

test('[UX14] roles, cards and glossary use no placeholders', () => {
  const bad = ['roles.json', 'cards.json', 'glossary.json'].flatMap((f) =>
    stringLeaves(load(f))
      .filter((l) => /[{}]/.test(l.value))
      .map((l) => `${f}:${l.path}`),
  );
  expect(bad).toEqual([]);
});

test('[UX14] role, card and glossary names are the ux-spec vocabulary, word for word', () => {
  expect(Object.fromEntries(Object.entries(roles()).map(([id, r]) => [id, r.name_fa]))).toEqual(ROLE_NAMES);
  expect(Object.fromEntries(Object.entries(cards()).map(([id, c]) => [id, c.name_fa]))).toEqual(CARD_NAMES);
  expect(Object.fromEntries(Object.entries(glossary()).map(([id, g]) => [id, g.term_fa]))).toEqual(GLOSSARY_TERMS);
});

test('[UX14] no banned synonym or misspelling of a vocabulary term appears in content', () => {
  const bad: string[] = [];
  for (const { path: p, value } of allFaStrings()) {
    for (const w of BANNED) if (value.includes(w)) bad.push(`${p}: ${w}`);
    if (RAY_WORD.test(value)) bad.push(`${p}: رای`);
  }
  expect(bad).toEqual([]);
});

test('[UX14] narration lines outside wake, ask, sleep and introShow name no role or card, except the Mayor in his two lines', () => {
  const mayorKeys = ['elim.mayor', 'elim.mayorCancel'];
  const names = [...Object.entries(ROLE_NAMES), ...Object.entries(CARD_NAMES)];
  const bad: string[] = [];
  for (const [k, e] of Object.entries(narration())) {
    if (/^(wake|ask|sleep)\./.test(k) || k === 'introShow') continue;
    for (const l of e.lines_fa as string[])
      for (const [id, n] of names) {
        if (id === 'mayor' && mayorKeys.includes(k)) continue;
        if (l.includes(n)) bad.push(`${k}: ${n}: ${l}`);
      }
  }
  for (const k of mayorKeys)
    for (const l of (narration()[k]?.lines_fa ?? []) as string[]) if (!l.includes(ROLE_NAMES.mayor ?? 'شهردار')) bad.push(`${k}: no Mayor: ${l}`);
  expect(bad).toEqual([]);
});

test('[T8] every Persian string in content/ sits under a key ending in _fa', () => {
  const files = readdirSync(contentDir).filter((f) => f.endsWith('.json'));
  for (const f of ['roles.json', 'cards.json', 'narration.json', 'glossary.json']) expect(files).toContain(f);
  const bad = files.flatMap((f) =>
    stringLeaves(load(f))
      .filter((l) => PERSIAN.test(l.value) && !isFaPath(l.path))
      .map((l) => `${f}:${l.path}`),
  );
  expect(bad).toEqual([]);
});

test('[T8] no _fa value holds a Latin letter after removing placeholders', () => {
  const bad = allFaStrings()
    .filter((l) => /[A-Za-z]/.test(stripPlaceholders(l.value)))
    .map((l) => l.path);
  expect(bad).toEqual([]);
});

test('[A2] content holds text only: roles.json and cards.json entries have no other fields', () => {
  const bad: string[] = [];
  for (const [id, r] of Object.entries(roles())) expect.soft(Object.keys(r), id).toEqual([...ROLE_FIELDS]);
  for (const [id, c] of Object.entries(cards())) expect.soft(Object.keys(c), id).toEqual([...CARD_FIELDS]);
  for (const [id, r] of Object.entries(roles()))
    for (const v of Object.values(r)) if (typeof v !== 'string' && !Array.isArray(v)) bad.push(id);
  expect(bad).toEqual([]);
});

test('[D10] the content checks report a missing role, a missing card and a key with two variants', () => {
  const r = structuredClone(roles());
  delete r.doctor;
  expect(roleProblems(r, ROLE_IDS)).toContain('roles: missing doctor');

  const c = structuredClone(cards());
  delete c.finalShot;
  expect(cardProblems(c, CARD_IDS)).toContain('cards: missing finalShot');

  const n = structuredClone(narration());
  const morning = n.morning ?? {};
  morning.lines_fa = ((morning.lines_fa ?? []) as string[]).slice(0, 2);
  expect(narrationProblems(n, NARRATION_KEYS)).toContain('narration.morning: 2 different variants, needs at least 3');
  expect(narrationProblems(narration(), NARRATION_KEYS)).toEqual([]);
});

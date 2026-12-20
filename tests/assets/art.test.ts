// S12: the game's own art (plans/S12/plan.md "Tests first").
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from 'vitest';
import { resolveArt, type Manifest } from '../../src/client/shared/art.ts';
import { CARD_IDS, ROLE_IDS } from '../../src/engine/ids.ts';
import { AVATAR } from '../../src/protocol/game.ts';
import { AVATAR_IDS, checkArt, checkSvg, type ArtFileKind } from './check.ts';

const assets = path.resolve(import.meta.dirname, '../../assets');
const DIRS = ['emblems', 'cardbacks', 'avatars'];
const EXPECTED_AVATARS = 'hedgehog cat fox rabbit turtle fish sparrow camel samovar pomegranate kite bicycle boat cactus mountain sun'.split(' ');
const BACKS = ['a', 'b', 'c'];

const manifest = (): Required<Manifest> => JSON.parse(readFileSync(path.join(assets, 'manifest.json'), 'utf8'));
const artFiles = (): string[] =>
  DIRS.flatMap((d) => (existsSync(path.join(assets, d)) ? readdirSync(path.join(assets, d)).map((f) => `${d}/${f}`) : []));
const read = (file: string) => readFileSync(path.join(assets, file), 'utf8');
const kindOf = (file: string): ArtFileKind => {
  if (file.startsWith('emblems/')) return 'emblem';
  if (file.startsWith('avatars/')) return 'avatar';
  return `cardback-${path.basename(file, '.svg')}` as ArtFileKind;
};
/** Every SVG of the given folders, checked to be all there so an empty folder cannot pass. */
function svgs(folder: string, count: number): [string, string][] {
  const found = artFiles().filter((f) => f.startsWith(`${folder}/`));
  expect(found, `${folder} files`).toHaveLength(count);
  return found.map((f) => [f, read(f)]);
}
const all = (): [string, string][] => [...svgs('emblems', 20), ...svgs('cardbacks', 3), ...svgs('avatars', 16)];

test('[UX11] the manifest maps all 14 roles, 6 cards, 3 card backs and 16 avatars to files that exist', () => {
  const m = manifest();
  expect(Object.keys(m).sort()).toEqual(['avatars', 'cardbacks', 'cards', 'roles']);
  expect(Object.keys(m.roles)).toEqual([...ROLE_IDS]);
  expect(Object.keys(m.cards)).toEqual([...CARD_IDS]);
  expect(Object.keys(m.cardbacks)).toEqual(BACKS);
  expect(Object.keys(m.avatars)).toEqual(EXPECTED_AVATARS);
  for (const [kind, dir] of [['roles', 'emblems'], ['cards', 'emblems'], ['cardbacks', 'cardbacks'], ['avatars', 'avatars']] as const) {
    for (const [id, file] of Object.entries(m[kind])) {
      expect(file).toBe(`${dir}/${id}.svg`);
      expect(statSync(path.join(assets, file)).size).toBeGreaterThan(0);
    }
  }
});

test('[UX11] the check fails when an id lacks a file or a manifest entry', () => {
  const copy = mkdtempSync(path.join(os.tmpdir(), 'mafia-art-'));
  try {
    cpSync(assets, copy, { recursive: true });
    expect(checkArt(copy)).toEqual([]);
    rmSync(path.join(copy, 'emblems/doctor.svg'));
    const m = manifest();
    delete m.avatars.fox;
    writeFileSync(path.join(copy, 'manifest.json'), JSON.stringify(m));
    const problems = checkArt(copy);
    expect(problems.some((p) => p.includes('doctor'))).toBe(true);
    expect(problems.some((p) => p.includes('fox'))).toBe(true);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});

test('[UX11] the art folders hold only SVG files, each listed in the manifest', () => {
  const listed = Object.values(manifest()).flatMap((map) => Object.values(map));
  const found = artFiles();
  expect(found).toHaveLength(39);
  for (const file of found) {
    expect(file.endsWith('.svg'), file).toBe(true);
    expect(listed, file).toContain(file);
  }
});

test('[UX11] each SVG has the 160 × 160 viewBox, round caps and joins, stroke widths 4 to 5, and no scaling transform', () => {
  for (const [file, text] of all()) {
    const root = text.match(/<svg\b[^>]*>/)?.[0] ?? '';
    expect(root, file).toContain('viewBox="0 0 160 160"');
    expect(root, file).toContain('stroke-linecap="round"');
    expect(root, file).toContain('stroke-linejoin="round"');
    const widths = [...text.matchAll(/stroke-width="([^"]*)"/g)].map((w) => Number(w[1]));
    expect(widths.length, file).toBeGreaterThan(0);
    for (const w of widths) expect(w >= 4 && w <= 5, `${file}: ${w}`).toBe(true);
    expect(text, file).not.toMatch(/scale\s*\(|matrix\s*\(/);
  }
});

test('[UX11] no SVG holds image, text, script, style, foreignObject, title, desc, metadata, a comment, an href, url( or an address other than the SVG namespace', () => {
  for (const [file, text] of all()) {
    expect(text, file).not.toMatch(/<(image|text|script|style|foreignObject|title|desc|metadata)\b|<!--|href|url\(/i);
    expect(text.replace('xmlns="http://www.w3.org/2000/svg"', ''), file).not.toMatch(/\/\//);
  }
});

const colours = (text: string, attr: 'fill' | 'stroke') => [...text.matchAll(new RegExp(`\\s${attr}="([^"]*)"`, 'g'))].map((m) => m[1]);
const filled = (text: string) => colours(text.replace(/<svg\b[^>]*>/, ''), 'fill').filter((c) => c !== 'none');

test('[UX11] emblems use only currentColor and none, with at most one filled shape', () => {
  for (const [file, text] of svgs('emblems', 20)) {
    for (const c of [...colours(text, 'fill'), ...colours(text, 'stroke')]) expect(['currentColor', 'none'], file).toContain(c);
    expect(filled(text).length, file).toBeLessThanOrEqual(1);
    expect(checkSvg('emblem', text), file).toEqual([]);
  }
});

test('[UX11] card backs and avatars use only their palettes; an avatar has one full tile and at most one accent fill', () => {
  for (const [file, text] of [...svgs('cardbacks', 3), ...svgs('avatars', 16)]) expect(checkSvg(kindOf(file), text), file).toEqual([]);
  for (const [file, text] of svgs('avatars', 16)) {
    expect(text.match(/<rect\b[^>]*\swidth="160"[^>]*\sheight="160"/g), file).toHaveLength(1);
    expect(filled(text).length, file).toBeLessThanOrEqual(2); // the tile and one accent
  }
});

const svg = (body: string, attrs = 'fill="none" stroke="currentColor" stroke-width="4.5"') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" ${attrs} stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

test('[UX11] the checker rejects a bad SVG', () => {
  expect(checkSvg('emblem', svg('<circle cx="80" cy="80" r="40"/>'))).toEqual([]);
  const bad = [
    '<text x="0" y="0">a</text>',
    '<path d="M20 20H80" stroke-width="2"/>',
    '<a href="http://example.com"><path d="M20 20H80"/></a>',
    '<circle cx="50" cy="80" r="20" fill="currentColor"/><circle cx="110" cy="80" r="20" fill="currentColor"/>',
    '<path d="M20 20H80" transform="scale(2)"/>',
  ];
  for (const body of bad) expect(checkSvg('emblem', svg(body)), body).not.toEqual([]);
});

test('[UX11] every avatar id fits the join schema as set:<id>', () => {
  expect([...AVATAR_IDS]).toEqual(EXPECTED_AVATARS);
  const ids = Object.keys(manifest().avatars);
  expect(ids).toHaveLength(16);
  for (const id of ids) expect(`set:${id}`).toMatch(AVATAR);
});

test('[UX11] the art lookup finds every role and card through the real manifest', () => {
  const files = Object.fromEntries(artFiles().map((f) => [f, `/assets/${f}`]));
  for (const id of ROLE_IDS) expect(resolveArt(manifest(), files, 'roles', id), id).toBe(`/assets/emblems/${id}.svg`);
  for (const id of CARD_IDS) expect(resolveArt(manifest(), files, 'cards', id), id).toBe(`/assets/emblems/${id}.svg`);
});

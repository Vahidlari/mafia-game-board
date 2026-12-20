// The rules of the game's art (plans/S12/plan.md): used by art.test.ts and sheets.ts. Pure apart from reading `root`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { CARD_IDS, ROLE_IDS, THEME_IDS } from '../../src/engine/ids.ts';

export type ArtFileKind = 'emblem' | 'avatar' | 'cardback-a' | 'cardback-b' | 'cardback-c';

export const AVATAR_IDS: readonly string[] = [
  'hedgehog', 'cat', 'fox', 'rabbit', 'turtle', 'fish', 'sparrow', 'camel',
  'samovar', 'pomegranate', 'kite', 'bicycle', 'boat', 'cactus', 'mountain', 'sun',
];

const NAMESPACE = 'xmlns="http://www.w3.org/2000/svg"';
const MAX_BYTES = 4096;
const SHAPES = ['path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon'];

const CARD_BACK: Record<'a' | 'b' | 'c', { lines: string[]; fills: string[] }> = {
  a: { lines: ['#7a5524'], fills: ['#f0a646'] },
  b: { lines: ['#dcbb67'], fills: ['#36c2b7'] },
  c: { lines: ['#1f1c17', '#2e4a6b'], fills: ['#d6bd86'] },
};

const AVATAR_PALETTE = {
  tiles: ['#13245a', '#1d4a4f', '#3b2347', '#4f2028', '#3d2c17', '#22303a', '#2b3d1f', '#0f2f3f'],
  lines: ['#f4eddc'],
  accents: ['#dcbb67', '#36c2b7', '#f3a542', '#d65a6c'],
};

type Element = { name: string; attrs: Record<string, string> };

const elements = (text: string): Element[] =>
  [...text.matchAll(/<([A-Za-z][\w:-]*)\b([^>]*?)\/?>/g)].map(([, name, rest]) => ({
    name,
    attrs: Object.fromEntries([...rest.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)].map((m) => [m[1], m[2]])),
  }));

/** Every problem with one file's text; empty when it is fine. */
export function checkSvg(kind: ArtFileKind, text: string): string[] {
  const problems: string[] = [];
  const say = (p: string) => problems.push(p);
  const [root, ...rest] = elements(text);
  if (root?.name !== 'svg') return ['the root element is not <svg>'];

  if (Buffer.byteLength(text) >= MAX_BYTES) say('4 KB or more');
  if (!text.includes(NAMESPACE)) say('no SVG namespace');
  if (root.attrs.viewBox !== '0 0 160 160') say('viewBox is not 0 0 160 160');
  if (root.attrs['stroke-linecap'] !== 'round' || root.attrs['stroke-linejoin'] !== 'round') say('no round caps and joins on the root');
  const forbidden = text.match(/<(image|text|script|style|foreignObject|title|desc|metadata)\b|<!--|<!|<\?|href|url\(|\sstyle\s*=/i);
  if (forbidden) say(`forbidden content: ${forbidden[0].trim()}`);
  if (text.replace(NAMESPACE, '').includes('//')) say('an address other than the SVG namespace');
  if (/scale\s*\(|matrix\s*\(/.test(text)) say('a scaling transform');
  if (/'/.test(text)) say('single-quoted attributes are not checked, so not allowed');
  for (const e of rest) if (e.name !== 'g' && !SHAPES.includes(e.name)) say(`element <${e.name}> is not allowed`);

  const all = [root, ...rest];
  const widths = all.flatMap((e) => (e.attrs['stroke-width'] === undefined ? [] : [Number(e.attrs['stroke-width'])]));
  if (!widths.length) say('no stroke-width');
  for (const w of widths) if (!(w >= 4 && w <= 5)) say(`stroke-width ${w} is outside 4..5`);
  // Colours are set on the root and on shapes, never on a group, so a shape's own colour can be judged.
  for (const e of rest) if (e.name === 'g' && (e.attrs.fill !== undefined || e.attrs.stroke !== undefined)) say('a colour on <g>');
  if (root.attrs.fill !== 'none') say('the root fill is not none');

  const shapes = rest.filter((e) => SHAPES.includes(e.name));
  const fills = shapes.filter((e) => e.attrs.fill !== undefined && e.attrs.fill !== 'none');
  const strokes = all.flatMap((e) => (e.attrs.stroke === undefined ? [] : [e.attrs.stroke]));
  const allow = (value: string, list: string[], what: string) => {
    if (!list.includes(value)) say(`${what} ${value} is not in the palette`);
  };

  if (kind === 'emblem') {
    if (root.attrs.stroke !== 'currentColor') say('the root stroke is not currentColor');
    for (const s of strokes) allow(s, ['currentColor', 'none'], 'stroke');
    for (const f of fills) allow(f.attrs.fill, ['currentColor'], 'fill');
    if (fills.length > 1) say(`${fills.length} filled shapes (at most one)`);
  } else if (kind === 'avatar') {
    for (const s of strokes) allow(s, [...AVATAR_PALETTE.lines, 'none'], 'stroke');
    const isTile = (e: Element) => e.name === 'rect' && e.attrs.width === '160' && e.attrs.height === '160';
    const tiles = shapes.filter(isTile);
    if (tiles.length !== 1 || shapes[0] !== tiles[0]) say('the first shape must be the one full tile');
    for (const t of tiles) {
      allow(t.attrs.fill, AVATAR_PALETTE.tiles, 'tile');
      if (t.attrs.stroke !== 'none' || t.attrs.rx !== undefined) say('the tile has a stroke or rounded corners');
    }
    const accents = fills.filter((e) => !isTile(e));
    for (const f of accents) allow(f.attrs.fill, AVATAR_PALETTE.accents, 'accent');
    if (accents.length > 1) say(`${accents.length} accent fills (at most one)`);
  } else {
    const palette = CARD_BACK[kind.slice('cardback-'.length) as 'a' | 'b' | 'c'];
    if (!palette) return [`no palette for ${kind}`];
    for (const s of strokes) allow(s, [...palette.lines, 'none'], 'stroke');
    for (const f of fills) allow(f.attrs.fill, palette.fills, 'fill');
  }
  return problems;
}

type Kind = 'roles' | 'cards' | 'cardbacks' | 'avatars';
const KINDS: { kind: Kind; dir: string; ids: readonly string[] }[] = [
  { kind: 'roles', dir: 'emblems', ids: ROLE_IDS },
  { kind: 'cards', dir: 'emblems', ids: CARD_IDS },
  { kind: 'cardbacks', dir: 'cardbacks', ids: THEME_IDS },
  { kind: 'avatars', dir: 'avatars', ids: AVATAR_IDS },
];

/** Every problem with the art under `root` (the assets folder), each naming its id or file; empty when fine. */
export function checkArt(root: string): string[] {
  const problems: string[] = [];
  let manifest: Partial<Record<Kind, Record<string, string>>>;
  try {
    manifest = JSON.parse(readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  } catch (e) {
    return [`manifest.json: ${(e as Error).message}`];
  }
  const listed = new Set<string>();
  for (const { kind, dir, ids } of KINDS) {
    const map = manifest[kind] ?? {};
    if (Object.keys(map).join() !== ids.join()) {
      for (const id of ids) if (!map[id]) problems.push(`${kind}: ${id} has no manifest entry`);
      for (const id of Object.keys(map)) if (!ids.includes(id)) problems.push(`${kind}: unknown id ${id}`);
      if (ids.every((id) => map[id])) problems.push(`${kind}: keys are not in the id order`);
    }
    for (const [id, file] of Object.entries(map)) {
      listed.add(file);
      if (file !== `${dir}/${id}.svg`) problems.push(`${kind}: ${id} points to ${file}`);
      if (!existsSync(path.join(root, file))) {
        problems.push(`${kind}: ${id} has no file ${file}`);
        continue;
      }
      const fileKind = (kind === 'avatars' ? 'avatar' : kind === 'cardbacks' ? `cardback-${id}` : 'emblem') as ArtFileKind;
      for (const p of checkSvg(fileKind, readFileSync(path.join(root, file), 'utf8'))) problems.push(`${file}: ${p}`);
    }
  }
  for (const dir of ['emblems', 'cardbacks', 'avatars']) {
    if (!existsSync(path.join(root, dir))) continue;
    for (const name of readdirSync(path.join(root, dir))) {
      if (!listed.has(`${dir}/${name}`)) problems.push(`${dir}/${name}: not listed in the manifest`);
    }
  }
  return problems;
}

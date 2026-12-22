// The rules of the game's art (plans/S12/plan.md): used by art.test.ts and sheets.ts. Pure apart from reading `root`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { CARD_IDS, ROLE_IDS, THEME_IDS } from '../../src/engine/ids.ts';

export type ArtFileKind = 'emblem' | 'avatar' | 'photo-avatar' | 'cardback-a' | 'cardback-b' | 'cardback-c';

/** The 16 drawn avatars: SVG shapes, the fixed palette. */
export const DRAWN_AVATAR_IDS: readonly string[] = [
  'hedgehog', 'cat', 'fox', 'rabbit', 'turtle', 'fish', 'sparrow', 'camel',
  'samovar', 'pomegranate', 'kite', 'bicycle', 'boat', 'cactus', 'mountain', 'sun',
];
/** The 10 portrait avatars (plans/S12/plan.md "Changed after approval"): a 256 px WebP inside an SVG wrapper. */
export const PHOTO_AVATAR_IDS: readonly string[] = [
  'laugher', 'gasper', 'moustache', 'smirker', 'grandma', 'hushed', 'winker', 'grumpy', 'sideeye', 'braid',
];
export const AVATAR_IDS: readonly string[] = [...DRAWN_AVATAR_IDS, ...PHOTO_AVATAR_IDS];
export const PHOTO_MAX_BYTES = 40 * 1024;

/** Every problem with a portrait avatar's text: the wrapper must be one `<image>` holding a bare 256 × 256 WebP. */
export function checkPhotoSvg(text: string): string[] {
  const problems: string[] = [];
  const m = text.match(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 256 256" width="256" height="256"><image width="256" height="256" href="data:image\/webp;base64,([A-Za-z0-9+/]+=*)"\/><\/svg>\s*$/);
  if (!m) return ['not exactly one 256 × 256 <image> with a base64 WebP data: address in an <svg> with the 0 0 256 256 viewBox'];
  const bytes = Buffer.from(m[1], 'base64');
  if (bytes.length > PHOTO_MAX_BYTES) problems.push(`the image is ${bytes.length} bytes, over ${PHOTO_MAX_BYTES}`);
  if (bytes.toString('latin1', 0, 4) !== 'RIFF' || bytes.toString('latin1', 8, 12) !== 'WEBP') return [...problems, 'the data is not a WebP'];
  if (bytes.readUInt32LE(4) + 8 !== bytes.length) problems.push('the WebP length field is wrong');
  const chunks: string[] = [];
  for (let at = 12; at + 8 <= bytes.length; at += 8 + bytes.readUInt32LE(at + 4) + (bytes.readUInt32LE(at + 4) % 2)) chunks.push(bytes.toString('latin1', at, at + 4));
  if (chunks.join() !== 'VP8 ') problems.push(`WebP chunks ${chunks.join()} (a bare lossy image has only "VP8 ": no metadata, no alpha)`);
  else {
    const width = bytes.readUInt16LE(26) & 0x3fff;
    const height = bytes.readUInt16LE(28) & 0x3fff;
    if (width !== 256 || height !== 256) problems.push(`the WebP is ${width} × ${height}, not 256 × 256`);
  }
  return problems;
}

export const PORTRAIT_MAX_BYTES = 80 * 1024;

/** Every problem with one role portrait file (plans/S12/plan.md "Changed after approval"): named by a role id, a bare 512 × 512 WebP, at most 80 KB. */
export function checkPortrait(file: string, bytes: Buffer): string[] {
  const problems: string[] = [];
  const m = file.match(/^([A-Za-z]+)\.webp$/);
  if (!m || !(ROLE_IDS as readonly string[]).includes(m[1])) problems.push(`${file}: not named <roleId>.webp for one of the 14 role ids`);
  if (bytes.length > PORTRAIT_MAX_BYTES) problems.push(`${file}: ${bytes.length} bytes, over ${PORTRAIT_MAX_BYTES}`);
  if (bytes.length < 30 || bytes.toString('latin1', 0, 4) !== 'RIFF' || bytes.toString('latin1', 8, 12) !== 'WEBP') return [...problems, `${file}: not a WebP`];
  if (bytes.readUInt32LE(4) + 8 !== bytes.length) problems.push(`${file}: the WebP length field is wrong`);
  const chunks: string[] = [];
  for (let at = 12; at + 8 <= bytes.length; at += 8 + bytes.readUInt32LE(at + 4) + (bytes.readUInt32LE(at + 4) % 2)) chunks.push(bytes.toString('latin1', at, at + 4));
  if (chunks.length !== 1 || !['VP8 ', 'VP8L'].includes(chunks[0])) return [...problems, `${file}: WebP chunks ${chunks.join()} (only one bare image chunk: no metadata, no alpha)`];
  let width: number;
  let height: number;
  if (chunks[0] === 'VP8 ') {
    width = bytes.readUInt16LE(26) & 0x3fff;
    height = bytes.readUInt16LE(28) & 0x3fff;
  } else {
    const bits = bytes.readUInt32LE(21);
    width = (bits & 0x3fff) + 1;
    height = ((bits >> 14) & 0x3fff) + 1;
  }
  if (width !== 512 || height !== 512) problems.push(`${file}: ${width} × ${height}, not 512 × 512`);
  return problems;
}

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

type Kind = 'roles' | 'cards' | 'cardbacks' | 'avatars' | 'portraits';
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
      const fileKind = (kind === 'avatars' ? (PHOTO_AVATAR_IDS.includes(id) ? 'photo-avatar' : 'avatar') : kind === 'cardbacks' ? `cardback-${id}` : 'emblem') as ArtFileKind;
      const body = readFileSync(path.join(root, file), 'utf8');
      for (const p of fileKind === 'photo-avatar' ? checkPhotoSvg(body) : checkSvg(fileKind, body)) problems.push(`${file}: ${p}`);
    }
  }
  const portraits = manifest.portraits ?? {};
  if (Object.keys(portraits).join() !== ROLE_IDS.join()) {
    for (const id of ROLE_IDS) if (!portraits[id]) problems.push(`portraits: ${id} has no manifest entry`);
    for (const id of Object.keys(portraits)) if (!(ROLE_IDS as readonly string[]).includes(id)) problems.push(`portraits: unknown id ${id}`);
    if (ROLE_IDS.every((id) => portraits[id])) problems.push('portraits: keys are not in the id order');
  }
  for (const [id, file] of Object.entries(portraits)) {
    listed.add(file);
    if (file !== `portraits/${id}.webp`) problems.push(`portraits: ${id} points to ${file}`);
    if (!existsSync(path.join(root, file))) {
      problems.push(`portraits: ${id} has no file ${file}`);
      continue;
    }
    for (const p of checkPortrait(`${id}.webp`, readFileSync(path.join(root, file)))) problems.push(p);
  }
  for (const dir of ['emblems', 'cardbacks', 'avatars', 'portraits']) {
    if (!existsSync(path.join(root, dir))) continue;
    for (const name of readdirSync(path.join(root, dir))) {
      if (!listed.has(`${dir}/${name}`)) problems.push(`${dir}/${name}: not listed in the manifest`);
    }
  }
  return problems;
}

// Pure checks over the content JSON (plans/S5/plan.md). Each returns a list of problems; empty means fine.
// Kept apart from the test file so test 16 can feed them broken copies.

export type Json = unknown;

export const ROLE_FIELDS = ['name_fa', 'prompt_fa', 'card_fa', 'reference_fa', 'example_fa'] as const;
export const CARD_FIELDS = ['name_fa', 'effect_fa', 'todo_fa', 'publish_fa'] as const;
export const GLOSSARY_FIELDS = ['term_fa', 'definition_fa'] as const;
export const ALLOWED_PLACEHOLDERS = ['name', 'names'] as const;

const isObj = (x: Json): x is Record<string, Json> => typeof x === 'object' && x !== null && !Array.isArray(x);
const filled = (x: Json) => typeof x === 'string' && x.trim().length > 0;

const sameKeys = (label: string, data: Json, ids: readonly string[]): string[] => {
  if (!isObj(data)) return [`${label}: not an object`];
  const out: string[] = [];
  for (const id of ids) if (!(id in data)) out.push(`${label}: missing ${id}`);
  for (const k of Object.keys(data)) if (!ids.includes(k)) out.push(`${label}: unexpected ${k}`);
  return out;
};

// Exact id set, each entry with exactly the given fields; list fields are non-empty lists of filled strings,
// every other field one filled string.
const entryProblems = (
  label: string,
  data: Json,
  ids: readonly string[],
  fields: readonly string[],
  listFields: readonly string[] = [],
): string[] => {
  const out = sameKeys(label, data, ids);
  if (!isObj(data)) return out;
  for (const [id, entry] of Object.entries(data)) {
    if (!isObj(entry)) {
      out.push(`${label}.${id}: not an object`);
      continue;
    }
    for (const f of fields) {
      const v = entry[f];
      if (listFields.includes(f)) {
        if (!Array.isArray(v) || v.length === 0 || !v.every(filled)) out.push(`${label}.${id}.${f}: not a non-empty list of lines`);
      } else if (!filled(v)) out.push(`${label}.${id}.${f}: missing or not one filled string`);
    }
    for (const k of Object.keys(entry)) if (!fields.includes(k)) out.push(`${label}.${id}: extra field ${k}`);
  }
  return out;
};

export const roleProblems = (data: Json, roleIds: readonly string[]) =>
  entryProblems('roles', data, roleIds, ROLE_FIELDS, ['reference_fa']);

export const cardProblems = (data: Json, cardIds: readonly string[]) => entryProblems('cards', data, cardIds, CARD_FIELDS);

export const glossaryProblems = (data: Json, termIds: readonly string[]) =>
  entryProblems('glossary', data, termIds, GLOSSARY_FIELDS);

export const placeholdersIn = (s: string): string[] => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? ''))].sort();

// One sentence: no sentence end before the last character, at most 110 characters.
export const isOneSentence = (s: string) => s.length <= 110 && !/[.!?؟]/.test(s.slice(0, -1));

export const narrationProblems = (data: Json, keys: readonly string[]): string[] => {
  const out = sameKeys('narration', data, keys);
  if (!isObj(data)) return out;
  for (const [key, entry] of Object.entries(data)) {
    if (!isObj(entry)) {
      out.push(`narration.${key}: not an object`);
      continue;
    }
    const lines = entry.lines_fa;
    const declared = entry.placeholders;
    for (const k of Object.keys(entry)) if (k !== 'lines_fa' && k !== 'placeholders') out.push(`narration.${key}: extra field ${k}`);
    if (!Array.isArray(lines) || !lines.every(filled)) {
      out.push(`narration.${key}.lines_fa: not a list of filled strings`);
      continue;
    }
    if (new Set(lines).size < 3) out.push(`narration.${key}: ${new Set(lines).size} different variants, needs at least 3`);
    if (!Array.isArray(declared) || !declared.every((p) => typeof p === 'string')) {
      out.push(`narration.${key}.placeholders: not a list of strings`);
      continue;
    }
    for (const p of declared)
      if (!(ALLOWED_PLACEHOLDERS as readonly string[]).includes(p)) out.push(`narration.${key}: placeholder {${p}} not allowed`);
    const want = [...new Set(declared as string[])].sort().join(',');
    for (const line of lines as string[]) {
      if (!isOneSentence(line)) out.push(`narration.${key}: not one sentence of at most 110 characters: ${line}`);
      const got = placeholdersIn(line);
      for (const p of got)
        if (!(ALLOWED_PLACEHOLDERS as readonly string[]).includes(p)) out.push(`narration.${key}: placeholder {${p}} not allowed`);
      if (got.join(',') !== want) out.push(`narration.${key}: variant uses {${got.join('},{')}}, declared {${want}}: ${line}`);
    }
  }
  return out;
};

// Every string leaf with its JSON path, array indices as `.N` (the form strings-static matches against).
export const stringLeaves = (data: Json, at = ''): { path: string; value: string }[] => {
  if (typeof data === 'string') return [{ path: at, value: data }];
  if (Array.isArray(data)) return data.flatMap((v, i) => stringLeaves(v, `${at}.${i}`));
  if (isObj(data)) return Object.entries(data).flatMap(([k, v]) => stringLeaves(v, at ? `${at}.${k}` : k));
  return [];
};

export const PERSIAN = /[\u0600-\u06FF]/;
export const isFaPath = (p: string) => /_fa(\.\d+)*$/.test(p);
export const stripPlaceholders = (s: string) => s.replace(/\{\w+\}/g, '');

// A8 engine purity lint on the real engine files and on inline code; UX14 reason keys are all listed.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { ESLint } from 'eslint';
import { expect, test } from 'vitest';
import { ENGINE_KEYS } from '../../src/engine/index.ts';

const root = path.resolve(import.meta.dirname, '../..');
const engineDir = path.join(root, 'src/engine');
const engineFiles = readdirSync(engineDir, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith('.ts'))
  .map((f) => path.join(engineDir, f));

test('[A8] lint: every src/engine file passes the purity rules', async () => {
  expect(engineFiles.length).toBeGreaterThanOrEqual(10);
  const eslint = new ESLint({ cwd: root });
  const results = await eslint.lintFiles(engineFiles);
  const messages = results.flatMap((r) => r.messages.map((m) => `${path.relative(root, r.filePath)}:${m.line} ${m.ruleId}: ${m.message}`));
  expect(messages).toEqual([]);
});

test('[A8] lint: globalThis.Date and console in the engine fail', async () => {
  const eslint = new ESLint({ cwd: root });
  const lint = async (code: string) =>
    (await eslint.lintText(code, { filePath: path.join(root, 'src/engine/x.ts') }))[0].messages.map((m) => m.ruleId);
  expect(await lint('export const t = () => globalThis.Date.now();\n')).toContain('no-restricted-globals');
  expect(await lint('export const log = (x: number) => console.log(x);\n')).toContain('no-restricted-globals');
  expect(await lint('export const add = (a: number, b: number) => a + b;\n')).toEqual([]);
});

test('[UX14] every reason key the engine can return is in ENGINE_KEYS', () => {
  const groups: readonly (readonly string[])[] = Object.values(ENGINE_KEYS);
  expect(Object.keys(ENGINE_KEYS)).toEqual(['refusal', 'warning', 'registration', 'disabled', 'fake', 'chip', 'line', 'outcome']);
  const listed = new Set<string>(groups.flat());
  const found = new Set<string>();
  for (const f of engineFiles) {
    for (const m of readFileSync(f, 'utf8').matchAll(/\bkey:\s*['"]([A-Za-z]+)['"]/g)) found.add(m[1]);
  }
  expect(found.size).toBeGreaterThan(20);
  expect([...found].filter((k) => !listed.has(k))).toEqual([]);
  // And nothing listed is unused.
  expect([...listed].filter((k) => !found.has(k))).toEqual([]);
  // No key in two groups.
  expect(listed.size).toBe(groups.reduce((n, g) => n + g.length, 0));
});

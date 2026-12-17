// The engine purity ban and the folder boundaries (A8), checked with the ESLint API on fixture files
// linted as if they sat under src/.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ESLint } from 'eslint';
import { expect, test } from 'vitest';

const root = path.resolve(import.meta.dirname, '../..');
const eslint = new ESLint({ cwd: root });

const lintAs = async (fixture: string, asPath: string) => {
  const code = readFileSync(path.join(root, 'tests/helpers/lint-fixtures', fixture), 'utf8');
  const [result] = await eslint.lintText(code, { filePath: path.join(root, asPath) });
  return result.messages.map((m) => `${m.ruleId ?? 'fatal'}: ${m.message}`);
};

test('[A8] lint: engine fixture with node:fs import fails', async () => {
  const messages = await lintAs('engine-node-fs.ts', 'src/engine/fixture.ts');
  expect(messages.some((m) => /restricted-imports/.test(m))).toBe(true);
});

test('[A8] lint: engine fixture with Date.now fails', async () => {
  const messages = await lintAs('engine-date-now.ts', 'src/engine/fixture.ts');
  expect(messages.some((m) => m.startsWith('no-restricted-globals'))).toBe(true);
});

test('[A8] lint: engine fixture with Math.random fails', async () => {
  const messages = await lintAs('engine-math-random.ts', 'src/engine/fixture.ts');
  expect(messages.some((m) => m.startsWith('no-restricted-properties'))).toBe(true);
});

test('[A8] lint: clean engine fixture passes', async () => {
  expect(await lintAs('engine-clean.ts', 'src/engine/fixture.ts')).toEqual([]);
});

test('[A8] lint: client importing server fails', async () => {
  const messages = await lintAs('client-imports-server.ts', 'src/client/god/fixture.ts');
  expect(messages.some((m) => /restricted-imports/.test(m))).toBe(true);
  // The same file is fine where server code may be imported.
  expect(await lintAs('client-imports-server.ts', 'src/server/fixture.ts')).toEqual([]);
});

test('boundary rules: engine values only in the God client, types in shared', async () => {
  const valueImport = "import { decide } from '../../engine/decide.ts';\nexport const d = decide;\n";
  const typeImport = "import type { Game } from '../../engine/state.ts';\nexport type G = Game;\n";
  const lint = async (code: string, asPath: string) =>
    (await eslint.lintText(code, { filePath: path.join(root, asPath) }))[0].messages.length;
  expect(await lint(valueImport, 'src/client/god/x.ts')).toBe(0);
  expect(await lint(valueImport, 'src/client/shared/x.ts')).toBeGreaterThan(0);
  expect(await lint(typeImport, 'src/client/shared/x.ts')).toBe(0);
  expect(await lint(typeImport, 'src/client/player/x.ts')).toBeGreaterThan(0);
  expect(await lint("import { z } from 'zod';\nexport const s = z.string();\n", 'src/engine/x.ts')).toBeGreaterThan(0);
  expect(await lint("import { x } from '../views/x.ts';\nexport const y = x;\n", 'src/engine/x.ts')).toBeGreaterThan(0);
  expect(await lint("import { x } from '../timers/x.ts';\nexport const y = x;\n", 'src/server/gateway/x.ts')).toBeGreaterThan(0);
  expect(await lint("import { x } from '../app.ts';\nexport const y = x;\n", 'src/server/sessions/x.ts')).toBeGreaterThan(0);
  expect(await lint("import { x } from '../../client/x.ts';\nexport const y = x;\n", 'src/server/x/x.ts')).toBeGreaterThan(0);
});

// Shared helpers for the gate checks. No npm dependencies.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

export const ROOT = process.cwd();

export const fail = (messages) => {
  for (const m of [messages].flat()) console.log(`FAIL: ${m}`);
  process.exit(1);
};
export const pass = (message) => console.log(`ok: ${message}`);

export const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : null);

export const git = (...args) => {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
};

export const config = () => JSON.parse(readFileSync(path.join(ROOT, 'scripts/checks/config.json'), 'utf8'));

// Tracked and untracked files, without ignored ones.
export const repoFiles = () =>
  (git('ls-files', '-z', '-co', '--exclude-standard') ?? '').split('\0').filter((f) => f && existsSync(f));

const CODE = /\.(ts|tsx|js|jsx|mjs|cjs|svelte|vue|html|css|json|webmanifest)$/;
const NOT_PRODUCT = /^(docs|scripts|plans|prompts|\.claude)\/|(^|\/)(package(-lock)?\.json|tsconfig[^/]*\.json)$/;
export const TEST_FILE = /\.(test|spec)\.[a-z]+$|(^|\/)(tests?|e2e|__tests__|fixtures)\//;

export const sourceFiles = () => repoFiles().filter((f) => CODE.test(f) && !NOT_PRODUCT.test(f) && !TEST_FILE.test(f));

export const walk = (dir) =>
  !existsSync(dir)
    ? []
    : readdirSync(dir).flatMap((name) => {
        const full = path.join(dir, name);
        return statSync(full).isDirectory() ? walk(full) : [full];
      });

// Test cases from every JUnit file in reports/.
export const testCases = () => {
  const cases = [];
  const re = /<testcase\b((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(?:\/>|>([\s\S]*?)<\/testcase>)/g;
  for (const file of walk('reports').filter((f) => f.endsWith('.xml'))) {
    for (const [, attrs, body = ''] of readFileSync(file, 'utf8').matchAll(re)) {
      const attr = (n) => attrs.match(new RegExp(`\\s${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`))?.slice(1).find((v) => v !== undefined) ?? '';
      cases.push({
        name: `${attr('classname')} ${attr('name')}`,
        passed: !/<(failure|error|skipped)\b/.test(body),
      });
    }
  }
  return cases;
};

// `plans/ACTIVE`: step id, base commit, then one owned path prefix per line.
export const active = () => {
  const text = read('plans/ACTIVE');
  if (!text) return null;
  const [step, base, ...owned] = text.split('\n').map((l) => l.trim()).filter(Boolean);
  return { step, base: base ?? 'HEAD', owned };
};

export const stepSections = (plan) =>
  plan
    .split(/^(?=## )/m)
    .map((body) => ({ id: body.match(/^## Step (S\d+)\b/)?.[1], body }))
    .filter((s) => s.id);

export const field = (body, name) => body.match(new RegExp(`^\\*\\*${name}[.:]?\\*\\*[.:]?[ \\t]*(.*)$`, 'm'))?.[1]?.trim() ?? null;

export const ids = (text, prefix) => [...new Set((text ?? '').match(new RegExp(`\\b${prefix}\\d+\\b`, 'g')) ?? [])];

export const defined = (file, prefix) =>
  [...(read(file) ?? '').matchAll(new RegExp(`^###\\s+(${prefix}\\d+)\\b`, 'gm'))].map((m) => m[1]);

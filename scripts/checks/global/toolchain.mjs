// Type check, lint and tests, through npm script names. Tests must write JUnit XML into reports/.
import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { fail, pass, read, testCases } from '../../lib.mjs';

const pkg = read('package.json');
if (!pkg) fail('toolchain is armed but there is no package.json');
const scripts = JSON.parse(pkg).scripts ?? {};
const missing = ['typecheck', 'lint', 'test'].filter((s) => !scripts[s]);
if (missing.length) fail(`package.json lacks npm script(s): ${missing.join(', ')}`);

rmSync('reports', { recursive: true, force: true });
for (const name of ['typecheck', 'lint', 'test']) {
  try {
    execSync(`npm run --silent ${name}`, { stdio: 'pipe', encoding: 'utf8' });
  } catch (e) {
    console.log(`${e.stdout ?? ''}${e.stderr ?? ''}`.slice(-2000));
    fail(`npm run ${name}`);
  }
}
const cases = testCases();
if (!cases.some((c) => c.passed)) fail('npm test wrote no passed test case to reports/*.xml (JUnit)');
pass(`toolchain (${cases.filter((c) => c.passed).length} tests passed)`);

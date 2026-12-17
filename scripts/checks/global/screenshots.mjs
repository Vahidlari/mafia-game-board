// Takes fresh screenshots of every view. `npm run shots` writes into $SHOTS_DIR:
//   <view>-<size>[-state].png, visible-text.json, external-requests.json
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { config, fail, pass, read } from '../../lib.mjs';

const step = process.argv[2];
const dir = path.join('plans', step, 'shots');
const pkg = read('package.json');
if (!pkg || !JSON.parse(pkg).scripts?.shots) fail('screenshots is armed but there is no "shots" npm script');

rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
try {
  execSync('npm run --silent shots', { stdio: 'pipe', encoding: 'utf8', env: { ...process.env, SHOTS_DIR: path.resolve(dir) } });
} catch (e) {
  console.log(`${e.stdout ?? ''}${e.stderr ?? ''}`.slice(-2000));
  fail('npm run shots');
}
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.png') && statSync(path.join(dir, f)).size > 0) : [];
const { views, sizes } = config();
const missing = views.flatMap((v) => sizes.map((s) => `${v}-${s}`)).filter((n) => !files.some((f) => f === `${n}.png` || f.startsWith(`${n}-`)));
if (missing.length) fail(`missing screenshot(s) in ${dir}: ${missing.join(', ')}`);
pass(`screenshots (${files.length} in ${dir})`);

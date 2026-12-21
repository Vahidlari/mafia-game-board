// npm run review [b|a ...] (S21): plays and films a whole game per theme, writes the review page and zips the folder.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
process.chdir(root);
const args = process.argv.slice(2).filter((a) => a === 'a' || a === 'b' || a === 'c');
const themes = args.length ? ['b', 'a', 'c'].filter((t) => args.includes(t)) : ['b', 'a', 'c'];
const started = Date.now();

const run = (cmd, argv, env = {}) => {
  console.log(`> ${cmd} ${argv.join(' ')}`);
  const r = spawnSync(cmd, argv, { stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) {
    console.error(`review: ${cmd} ${argv[0] ?? ''} failed (${r.status ?? r.signal})`);
    process.exit(1);
  }
};

const sizeOf = (p) => {
  const s = statSync(p);
  if (!s.isDirectory()) return s.size;
  return readdirSync(p).reduce((sum, f) => sum + sizeOf(path.join(p, f)), 0);
};
const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MB`;

for (const p of ['build/review', 'build/review-tmp', 'build/mafia-review.zip', 'build/review-junit.xml']) rmSync(p, { recursive: true, force: true });
mkdirSync('build/review', { recursive: true });

run('npm', ['run', 'build']);
run('npx', ['playwright', 'test', '-c', 'playwright.review.config.ts', '--grep', '@record'], { REVIEW_THEMES: themes.join(',') });
run('node', ['scripts/review/page.mjs']);

mkdirSync('build/review/fonts', { recursive: true });
for (const f of ['Vazirmatn.woff2', 'OFL-Vazirmatn.txt']) {
  if (!existsSync(`assets/fonts/${f}`)) {
    console.error(`review: assets/fonts/${f} is missing`);
    process.exit(1);
  }
  copyFileSync(`assets/fonts/${f}`, `build/review/fonts/${f}`);
}
rmSync('build/review-tmp', { recursive: true, force: true });
const zip = spawnSync('zip', ['-r', '-q', 'mafia-review.zip', 'review'], { cwd: 'build', stdio: 'inherit' });
if (zip.status !== 0) {
  console.error('review: zip failed');
  process.exit(1);
}

for (const t of themes) console.log(`theme ${t}: ${mb(sizeOf(`build/review/${t}`))}`);
console.log(`zip: ${mb(sizeOf('build/mafia-review.zip'))} at build/mafia-review.zip`);
console.log(`run time: ${Math.round((Date.now() - started) / 1000)} s`);
console.log('open build/review/index.html (or unzip the zip) in a computer browser');

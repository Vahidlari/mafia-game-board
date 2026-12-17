// The LAN may have no internet: nothing is loaded from outside the laptop.
import path from 'node:path';
import { active, config, fail, pass, read, sourceFiles, walk } from '../../lib.mjs';

const LOCAL = /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|www\.w3\.org|\$\{|\[)/;
// Source: any URL. Built files: only places that load something (libraries mention links in messages).
const ANY = /(?:https?|wss?):\/\/([^\s"'`<>)]+)/g;
const LOADS = /(?:\b(?:src|href)\s*=\s*["']?|url\(\s*["']?|@import\s+["']|\bimport\s*\(?\s*["']|\bfrom\s*["']|\bfetch\(\s*["'`]|new (?:WebSocket|EventSource)\(\s*["'`])(?:(?:https?|wss?):)?\/\/([^\s"'`<>)]+)/g;

const source = sourceFiles();
if (!source.length) fail('offline is armed but there are no source files');
const built = walk(config().buildDir).filter((f) => /\.(js|mjs|css|html|json|webmanifest)$/.test(f));

const problems = [];
for (const [files, pattern] of [[source, ANY], [built, LOADS]]) {
  for (const file of files) {
    for (const [, target] of read(file).matchAll(pattern)) {
      if (!LOCAL.test(target)) problems.push(`${file}: external address ${target.slice(0, 80)}`);
    }
  }
}
// Requests the browser run tried to make off the server (it must abort and record them).
const step = process.argv[2] ?? active()?.step;
const log = step && read(path.join('plans', step, 'shots', 'external-requests.json'));
if (log) for (const url of JSON.parse(log)) problems.push(`browser requested ${url}`);
const armed = read('scripts/checks/armed') ?? '';
if (!log && /^screenshots$/m.test(armed)) problems.push('external-requests.json missing from the browser run');

if (problems.length) fail(problems.slice(0, 40));
pass(`offline (${source.length} source, ${built.length} built files)`);

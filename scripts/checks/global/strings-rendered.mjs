// No English reaches the screen. The browser run writes visible-text.json:
// [{"view": "...", "size": "...", "texts": ["..."]}] with visible text, titles, labels and placeholders,
// leaving out elements (and their descendants) marked data-latin="address" (the LAN address) or
// data-latin="name" (a player name); the runner does the leaving-out.
import path from 'node:path';
import { config, fail, pass, read } from '../../lib.mjs';

const file = path.join('plans', process.argv[2], 'shots', 'visible-text.json');
const text = read(file);
if (!text) fail(`${file} missing (written by npm run shots; arm "screenshots" too)`);
const entries = JSON.parse(text);
const problems = config().views
  .filter((v) => !entries.some((e) => e.view === v && e.texts.length))
  .map((v) => `no rendered text collected for view ${v}`);
for (const { view, size, texts } of entries) {
  for (const t of texts) if (/[A-Za-z]/.test(t)) problems.push(`${view}/${size}: English on screen: ${JSON.stringify(t)}`);
}
if (problems.length) fail(problems.slice(0, 40));
pass(`strings-rendered (${entries.length} view renders)`);

// Persian text lives only in fa.json and content files, and those hold no Latin words.
import path from 'node:path';
import { config, fail, pass, read, sourceFiles } from '../../lib.mjs';

const { stringFileName, contentDirs } = config();
// Letters only: Persian digits and punctuation may appear in formatting code.
const PERSIAN = /[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC]/;
const isStrings = (f) => path.basename(f) === stringFileName;
const isContent = (f) => contentDirs.some((d) => f.startsWith(d) || f.includes(`/${d}`));

const files = sourceFiles();
if (!files.some(isStrings)) fail(`strings-static is armed but there is no ${stringFileName}`);

const problems = [];
const latin = (file, key, value) => {
  if (/[A-Za-z]/.test(value.replace(/\{\w+\}/g, ''))) problems.push(`${file}: English in "${key}"`);
};
// In fa.json every value is user-facing; in content data, only keys ending in _fa.
const walkJson = (file, node, key, all) => {
  if (typeof node === 'string') {
    if (all || /_fa(\.\d+)*$/.test(key)) latin(file, key, node);
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) walkJson(file, v, key ? `${key}.${k}` : k, all);
  }
};

for (const file of files) {
  if (isStrings(file) || (isContent(file) && file.endsWith('.json'))) {
    try {
      walkJson(file, JSON.parse(read(file)), '', isStrings(file));
    } catch {
      problems.push(`${file}: not valid JSON`);
    }
  } else if (!isContent(file)) {
    read(file).split('\n').forEach((line, i) => {
      if (PERSIAN.test(line)) problems.push(`${file}:${i + 1}: Persian text outside the string file`);
    });
  }
}
if (problems.length) fail(problems.slice(0, 40));
pass(`strings-static (${files.length} files)`);

// Every R# of a finished or active step has a passed test with [R#] in its name.
import { existsSync } from 'node:fs';
import { defined, fail, field, ids, pass, read, stepSections, testCases } from '../../lib.mjs';

const step = process.argv[2];
const rules = defined('docs/design/rules.md', 'R');
if (!rules.length) fail('rules-coverage is armed but docs/design/rules.md defines no "### R<n>" rule');
const plan = read('docs/plan/implementation-plan.md');
if (!plan) fail('rules-coverage is armed but there is no implementation plan');

const due = new Set();
for (const s of stepSections(plan)) {
  if (s.id === step || existsSync(`plans/${s.id}/verification.md`)) {
    for (const r of ids(field(s.body, 'Rules'), 'R')) due.add(r);
  }
}
const cases = testCases();
if (!cases.length) fail('no test report in reports/ (arm "toolchain" too)');

const problems = [];
for (const r of due) {
  if (!rules.includes(r)) problems.push(`${r} is in the plan but not in rules.md`);
  const tagged = cases.filter((c) => c.name.includes(`[${r}]`));
  if (!tagged.length) problems.push(`${r} has no test named [${r}]`);
  else if (tagged.some((c) => !c.passed)) problems.push(`${r} has a failing or skipped test`);
}
if (problems.length) fail(problems);
pass(`rules-coverage (${due.size} of ${rules.length} rules due)`);

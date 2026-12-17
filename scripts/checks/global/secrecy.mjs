// Protocol-level role-leak tests must exist, run and pass. Their names carry [SECRECY:player] or
// [SECRECY:public]. Each records every frame that client receives and asserts no forbidden role is in it.
import { fail, pass, testCases } from '../../lib.mjs';

const cases = testCases();
const problems = [];
for (const audience of ['player', 'public']) {
  const tagged = cases.filter((c) => c.name.includes(`[SECRECY:${audience}]`));
  if (!tagged.length) problems.push(`no [SECRECY:${audience}] test in reports/`);
  else if (tagged.some((c) => !c.passed)) problems.push(`[SECRECY:${audience}] test failing or skipped`);
}
if (problems.length) fail(problems);
pass('secrecy');

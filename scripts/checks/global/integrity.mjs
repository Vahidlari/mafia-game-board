// A step may not weaken the gate, leave its owned paths, or skip arming what its plan says it arms.
import { active, fail, field, git, pass, read, stepSections } from '../../lib.mjs';

const step = process.argv[2];
const run = active();
const current = run && run.step === step ? run : null;
const base = current?.base ?? 'HEAD';

if (git('rev-parse', '--verify', `${base}^{commit}`) === null) fail(`base commit ${base} does not exist`);

const changed = [
  ...(git('diff', '--name-only', '--no-renames', base) ?? '').split('\n'),
  ...(git('ls-files', '--others', '--exclude-standard') ?? '').split('\n'),
].filter(Boolean);

// The approved plan is read from the base commit, so it cannot be edited to allow a change.
const plan = step === 'tweak' ? '' : git('show', `${base}:plans/${step}/plan.md`) ?? '';
const allowed = (plan.match(/^\*\*Gate changes:\*\*(.*)$/m)?.[1] ?? '').split(/[,`\s]+/).filter(Boolean);

const problems = [];
const gateFile = /^(scripts\/|\.claude\/settings\.json$)/;
for (const file of changed) {
  if (!gateFile.test(file)) continue;
  if (file === `scripts/checks/${step}.sh` || file === 'scripts/checks/armed') continue;
  if (!allowed.includes(file)) problems.push(`gate file changed without "**Gate changes:**" in the approved plan: ${file}`);
}

const list = (text) => (text ?? '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const armed = list(read('scripts/checks/armed'));
for (const name of list(git('show', `${base}:scripts/checks/armed`))) {
  if (!armed.includes(name) && !allowed.includes('scripts/checks/armed')) problems.push(`check disarmed: ${name}`);
}

const section = stepSections(read('docs/plan/implementation-plan.md') ?? '').find((s) => s.id === step);
for (const name of (field(section?.body ?? '', 'Arms') ?? '').split(/[,`\s]+/).filter((n) => /^[a-z]/.test(n))) {
  if (!armed.includes(name)) problems.push(`${step} must arm "${name}" in scripts/checks/armed`);
}

if (current?.owned.length) {
  const always = [`plans/${step}/`, `scripts/checks/${step}.sh`, 'scripts/checks/armed', 'docs/plan/implementation-plan.md'];
  for (const file of changed) {
    if (![...always, ...current.owned, ...allowed].some((p) => file === p || (p.endsWith('/') && file.startsWith(p)))) {
      problems.push(`outside the step's owned paths: ${file}`);
    }
  }
}

if (problems.length) fail(problems);
pass(`integrity (${changed.length} changed file(s) since ${base.slice(0, 10)})`);

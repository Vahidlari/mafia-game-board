import { defined, fail, field, ids, pass, read, stepSections } from './lib.mjs';

const file = process.argv[2] ?? 'docs/plan/implementation-plan.md';
const plan = read(file);
if (plan === null) fail(`${file} does not exist`);

const problems = [];
const need = (ok, message) => ok || problems.push(message);
const lines = plan.split('\n');
need(lines[0]?.startsWith('**Latest implemented step:**'), 'line 1 must be **Latest implemented step:**');
need(lines[1]?.startsWith('**Latest completed wave:**'), 'line 2 must be **Latest completed wave:**');
for (const s of ['Deadline and cut order', 'Traced facts', 'Design decisions', 'Step matrix', 'Out of scope', 'Global rules']) {
  need(new RegExp(`^## ${s}`, 'm').test(plan), `missing section ## ${s}`);
}
need(/^### T\d+/m.test(plan), 'no traced-fact anchors (### T1)');
need(/^### D\d+/m.test(plan), 'no decision anchors (### D1)');

const steps = stepSections(plan);
need(steps.length, "no '## Step S<n>' sections");
const fields = ['Milestone', 'Tier', 'Rules', 'UX', 'Owned paths', 'Arms', 'Goal', 'In scope', 'Out of scope',
  'Mandatory reading', 'Tasks', 'Acceptance', 'Verification', 'Human check'];
for (const { id, body } of steps) {
  for (const f of fields) need(field(body, f) !== null, `${id}: missing **${f}**`);
  need(/^(core|standard)\b/.test(field(body, 'Tier') ?? ''), `${id}: Tier must be core or standard`);
  need(/^- \[[ x]\] /m.test(body), `${id}: no acceptance checkbox`);
}

const coverage = (doc, prefix, name) => {
  const known = defined(doc, prefix);
  need(known.length, `${doc} defines no "### ${prefix}<n>" items`);
  const assigned = new Set(steps.flatMap((s) => ids(field(s.body, name), prefix)));
  for (const id of known) need(assigned.has(id), `${id} is not assigned to any step`);
  for (const id of assigned) need(known.includes(id), `${id} is assigned but not defined in ${doc}`);
  return known.length;
};
const r = coverage('docs/design/rules.md', 'R', 'Rules');
const u = coverage('docs/design/ux-spec.md', 'UX', 'UX');

const armed = steps.map((s) => field(s.body, 'Arms') ?? '').join(' ').split(/[,`\s]+/);
for (const c of ['toolchain', 'screenshots', 'strings-static', 'strings-rendered', 'offline', 'rules-coverage', 'secrecy']) {
  need(armed.includes(c), `no step arms the "${c}" check`);
}

if (problems.length) fail(problems);
pass(`plan: ${steps.length} step(s), ${r} rules and ${u} UX decisions assigned`);

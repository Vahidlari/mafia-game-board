// A2: roles.ts against a literal copy of rules.md "Role data points".
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import {
  CARD_IDS,
  DEFAULT_NIGHT_ORDER,
  FIXED_ROLE_ORDER,
  ROLE_IDS,
  ROLES,
  sideOf,
  type RoleId,
} from '../../src/engine/index.ts';

const rulesMd = readFileSync(path.resolve(import.meta.dirname, '../../docs/design/rules.md'), 'utf8');

// Literal copy of the table in rules.md "Role data points".
const TABLE = `| Role | Side | Step | Action, uses | Self | Valid targets | Passive |
|---|---|---|---|---|---|---|
| Simple citizen | citizen | — | none | — | — | — |
| Doctor | citizen | 7 | save from the mafia shot or Final Shot, every night | once per game | any living player | — |
| Detective | citizen | 8 | ask mafia or citizen, every night | no | any living player but himself | — |
| Professional | citizen | 9 | shoot, every night | no | any living player but himself | — |
| Die-hard | citizen | 10 | request an inquiry, 2 per game | — | — | survives the first mafia shot that reaches him (R6) |
| Mayor | citizen | day | cancel the vote or eliminate a defendant, once (R27) | — | a defendant | — |
| Psychiatrist | citizen | 5 | silence for the next day, 2 per game (R25) | no | any living player but himself | — |
| Seller | citizen | 6 | buy, once (R12) | no | any living player but himself | — |
| Sleepwalker | citizen | 1 | sacrifice, once (R13) | — | — | — |
| Godfather | mafia | in 2 | final say on the mafia shot | — | — | reads "citizen" (R11) |
| Dr. Lecter | mafia | 3 | save from the Professional, every night | once per game | living mafia-side players | — |
| Joker | mafia | 4 | mark, 2 per game: one citizen-side, one mafia-side (R11) | yes (counts as his mafia-side mark) | any living player | — |
| Simple mafia | mafia | in 2 | joins the shot | — | — | — |
| Bodyguard | mafia | in 2 | none of his own | — | — | redirect and shield (R10) |`;

const SEASON_LINE =
  'Season data (spec 9 `season` field): seasons 1 to 3 for all roles except Seller, Sleepwalker and Bodyguard\n(season 4).';

const NAME: Record<string, RoleId> = {
  'Simple citizen': 'simpleCitizen',
  Doctor: 'doctor',
  Detective: 'detective',
  Professional: 'professional',
  'Die-hard': 'dieHard',
  Mayor: 'mayor',
  Psychiatrist: 'psychiatrist',
  Seller: 'seller',
  Sleepwalker: 'sleepwalker',
  Godfather: 'godfather',
  'Dr. Lecter': 'drLecter',
  Joker: 'joker',
  'Simple mafia': 'simpleMafia',
  Bodyguard: 'bodyguard',
};

// Each action cell: [kind or null, uses, passives the cell implies].
const ACTION: Record<string, [string | null, number | null, string[]]> = {
  none: [null, null, []],
  'save from the mafia shot or Final Shot, every night': ['save', null, []],
  'ask mafia or citizen, every night': ['ask', null, []],
  'shoot, every night': ['shoot', null, []],
  'request an inquiry, 2 per game': ['inquiry', 2, []],
  'cancel the vote or eliminate a defendant, once (R27)': ['mayor', 1, []],
  'silence for the next day, 2 per game (R25)': ['silence', 2, []],
  'buy, once (R12)': ['buy', 1, []],
  'sacrifice, once (R13)': ['sacrifice', 1, []],
  'final say on the mafia shot': [null, null, ['finalSay']],
  'save from the Professional, every night': ['saveMafia', null, []],
  'mark, 2 per game: one citizen-side, one mafia-side (R11)': ['mark', 2, []],
  'joins the shot': [null, null, []],
  'none of his own': [null, null, []],
};
const SELF: Record<string, number | null | 'markMafia'> = {
  '—': null,
  no: 0,
  'once per game': 1,
  'yes (counts as his mafia-side mark)': 'markMafia',
};
const TARGETS: Record<string, string> = {
  '—': 'none',
  'any living player': 'living',
  'any living player but himself': 'livingOthers',
  'living mafia-side players': 'livingMafia',
  'a defendant': 'defendant',
};
const PASSIVE: Record<string, string[]> = {
  '—': [],
  'survives the first mafia shot that reaches him (R6)': ['mafiaShotShield'],
  'reads "citizen" (R11)': ['readsCitizen'],
  'redirect and shield (R10)': ['redirectFromGodfather', 'professionalShield'],
};

const FIXED_LINE = 'Fixed role order (inquiry lists, R28; setup lists): Godfather, Dr. Lecter, Joker, Bodyguard, Simple mafia, Doctor,\nDetective, Professional, Die-hard, Mayor, Psychiatrist, Seller, Sleepwalker, Simple citizen.';

test('[A2] roles.ts matches the Role data points table row by row', () => {
  // The copy in this test is still the table in rules.md.
  expect(rulesMd).toContain(TABLE);
  expect(rulesMd).toContain(SEASON_LINE);
  const fixed = FIXED_LINE.split(':')[1].replace(/\.$/, '').split(',').map((s) => NAME[s.trim()]);
  const rows = TABLE.split('\n').slice(2);
  expect(rows).toHaveLength(14);
  expect(Object.keys(ROLES).sort()).toEqual([...ROLE_IDS].sort());
  for (const row of rows) {
    const [name, side, step, action, self, targets, passive] = row.split('|').slice(1, -1).map((c) => c.trim());
    const id = NAME[name];
    expect(id, name).toBeDefined();
    const [kind, uses, implied] = ACTION[action];
    expect(ACTION[action], action).toBeDefined();
    const want = {
      id,
      side,
      season: ['seller', 'sleepwalker', 'bodyguard'].includes(id) ? '4' : '1-3',
      nightStep: /^\d+$/.test(step) ? Number(step) : null,
      action: kind === null ? null : { kind, uses, selfUses: SELF[self], targets: TARGETS[targets] },
      passives: [...implied, ...PASSIVE[passive]].sort(),
      fixedOrder: fixed.indexOf(id) + 1,
    };
    expect({ ...ROLES[id], passives: [...ROLES[id].passives].sort() }, name).toEqual(want);
    expect(sideOf(id)).toBe(side);
  }
  expect(CARD_IDS).toEqual(['greenPath', 'redCarpet', 'beautifulMind', 'insomnia', 'dizziness', 'finalShot']);
});

test('[A2] default night order and fixed role order match rules.md', () => {
  expect(rulesMd).toContain(FIXED_LINE);
  const fixed = FIXED_LINE.split(':')[1].replace(/\.$/, '').split(',').map((s) => NAME[s.trim()]);
  expect(FIXED_ROLE_ORDER).toEqual(fixed);
  expect(FIXED_ROLE_ORDER).toHaveLength(14);
  // "Night call order (R29): 0 card drawer (...) · 1 Sleepwalker · 2 mafia team · 3 Dr. Lecter · ..."
  const line = rulesMd.match(/Night call order \(R29\):([\s\S]*?)\. The order is data/)?.[1] ?? '';
  const slots = line
    .split('·')
    .map((s) => s.trim().replace(/\s+/g, ' '))
    .filter((s) => !s.startsWith('0 '))
    .map((s) => s.replace(/^\d+ /, ''))
    .map((s) => (s === 'mafia team' ? 'mafia' : NAME[s]));
  expect(slots).toHaveLength(10);
  expect(DEFAULT_NIGHT_ORDER).toEqual(slots);
  // Every role with a step sits at its step in the default order.
  for (const id of ROLE_IDS) {
    const step = ROLES[id].nightStep;
    if (step !== null) expect(DEFAULT_NIGHT_ORDER[step - 1]).toBe(id);
  }
});

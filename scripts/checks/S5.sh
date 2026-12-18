#!/usr/bin/env bash
# S5 checks: every planned content test passed, the four content JSON files equal the plan's Persian tables cell by
# cell, and content/terminal.json is unchanged since the base commit.
# Typecheck, lint, tests and Latin letters already ran in the toolchain and strings-static checks.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S5: $1"; }
ok() { echo "ok: S5: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

# 1. Every test name from the plan's "Tests first" matches a passed testcase in reports/vitest.xml.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
if (!existsSync("reports/vitest.xml")) { console.log("reports/vitest.xml missing"); process.exit(0); }
const xml = readFileSync("reports/vitest.xml", "utf8");
const decode = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;|&#39;|&#x27;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const cases = [];
for (const [, attrs, body = ""] of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
  const name = decode(attrs.match(/\bname="([^"]*)"/)?.[1] ?? "");
  cases.push({ name, passed: !/<(failure|error|skipped)\b/.test(body) });
}
const titles = [
  "[D10] roles.json holds exactly the engine\x27s role ids, each with the five _fa fields filled",
  "[D10] cards.json holds exactly the engine\x27s card ids, each with the four _fa fields filled",
  "[D10] glossary.json holds exactly the planned terms, each with term_fa and definition_fa filled",
  "[D10] reference_fa is a non-empty list of lines and every other field is one string",
  "[UX14] narration.json holds exactly the planned keys",
  "[UX14] every narration key has at least three different variants",
  "[UX14] every narration variant is one sentence of at most 110 characters",
  "[UX14] placeholders are only {name} and {names}, and every variant of a key uses exactly the key\x27s declared ones",
  "[UX14] roles, cards and glossary use no placeholders",
  "[UX14] role, card and glossary names are the ux-spec vocabulary, word for word",
  "[UX14] no banned synonym or misspelling of a vocabulary term appears in content",
  "[UX14] narration lines outside wake, ask, sleep and introShow name no role or card, except the Mayor in his two lines",
  "[T8] every Persian string in content/ sits under a key ending in _fa",
  "[T8] no _fa value holds a Latin letter after removing placeholders",
  "[A2] content holds text only: roles.json and cards.json entries have no other fields",
  "[D10] the content checks report a missing role, a missing card and a key with two variants",
];
for (const t of titles) {
  const hits = cases.filter((c) => c.name === t || c.name.endsWith(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t}`);
}
')"
report "$out" "every planned content test passed"

# 2. The JSON files equal the plan's tables: same keys in the same order, same strings.
out="$(node --input-type=module -e '
import { existsSync, readFileSync } from "node:fs";
const plan = readFileSync("plans/S5/plan.md", "utf8");
const sections = {};
let cur = null;
for (const line of plan.split("\n")) {
  const h = line.match(/^### content\/(\w+)\.json\s*$/);
  if (h) { cur = h[1]; sections[cur] = []; continue; }
  if (/^## /.test(line)) cur = null;
  if (cur) sections[cur].push(line);
}
for (const f of ["roles", "cards", "narration", "glossary"]) if (!sections[f]?.length) console.log(`plan: section ### content/${f}.json missing`);
const cells = (l) => l.split("|").slice(1, -1).map((c) => c.trim());
const rows = (lines = []) => lines.filter((l) => /^\| `[^`]+` \|/.test(l)).map(cells).map(([k, ...r]) => [k.slice(1, -1), r]);
const variants = (s) => s.split(" / ");
const ph = (lines) => [...new Set(lines.flatMap((l) => [...l.matchAll(/\{(\w+)\}/g)].map((m) => m[1])))].sort();

const want = { roles: {}, cards: {}, narration: {}, glossary: {} };
for (const [id, [name_fa, prompt_fa, card_fa, ref, example_fa]] of rows(sections.roles))
  want.roles[id] = { name_fa, prompt_fa, card_fa, reference_fa: ref.split(" • "), example_fa };
for (const [id, [name_fa, effect_fa, todo_fa, publish_fa]] of rows(sections.cards)) want.cards[id] = { name_fa, effect_fa, todo_fa, publish_fa };
for (const [id, [term_fa, definition_fa]] of rows(sections.glossary)) want.glossary[id] = { term_fa, definition_fa };
const nl = sections.narration ?? [];
const slotAt = nl.findIndex((l) => /^\| slot \|/.test(l));
if (slotAt < 0) console.log("plan: narration | slot | table missing");
for (const [key, [lines]] of rows(nl.slice(0, slotAt < 0 ? nl.length : slotAt))) want.narration[key] = { lines_fa: variants(lines), placeholders: ph(variants(lines)) };
if (slotAt >= 0) for (const [slot, [wake, sleep]] of rows(nl.slice(slotAt))) {
  want.narration[`wake.${slot}`] = { lines_fa: variants(wake), placeholders: ph(variants(wake)) };
  want.narration[`sleep.${slot}`] = { lines_fa: variants(sleep), placeholders: ph(variants(sleep)) };
}

// Ordered deep comparison; reports the first differing path per entry.
const diff = (a, b, at) => {
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) || (a === null) !== (b === null)) return [`${at}: type differs`];
  if (typeof a !== "object" || a === null) return a === b ? [] : [`${at}: differs from the plan`];
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.join("\n") !== kb.join("\n")) return [`${at}: keys or their order differ (json: ${ka.join(",")} / plan: ${kb.join(",")})`];
  return ka.flatMap((k) => diff(a[k], b[k], Array.isArray(a) ? `${at}[${k}]` : `${at}.${k}`));
};
for (const f of Object.keys(want)) {
  const p = `content/${f}.json`;
  if (!existsSync(p)) { console.log(`${p} missing`); continue; }
  const text = readFileSync(p, "utf8");
  let got;
  try { got = JSON.parse(text); } catch (e) { console.log(`${p}: not JSON: ${e.message}`); continue; }
  for (const d of diff(got, want[f], f)) console.log(d);
  if (text !== JSON.stringify(got, null, 2) + "\n") console.log(`${p}: not 2-space JSON with a trailing newline`);
  if (f === "narration")
    for (const [k, e] of Object.entries(got)) if (JSON.stringify(e.placeholders) !== JSON.stringify(ph(e.lines_fa ?? []))) console.log(`narration.${k}: placeholders differ from the sorted set in its lines`);
}
')"
report "$out" "content JSON equals the plan's Persian tables"

# 3. content/terminal.json unchanged since the base commit.
base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
if [ -z "$base" ]; then
  fail "plans/ACTIVE has no base commit"
elif git diff --quiet "$base" -- content/terminal.json; then
  ok "content/terminal.json unchanged since $base"
else
  fail "content/terminal.json changed since $base"
fi

[ "$fails" -eq 0 ] || { echo "FAIL: S5 checks ($fails)"; exit 1; }
echo "ok: S5 checks"

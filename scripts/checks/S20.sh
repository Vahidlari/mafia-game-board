#!/usr/bin/env bash
# S20 checks: every planned test passed, no view type field changed, the existing view tests are byte-identical,
# only the public view (and the doc comment on its type) changed in src/views, the views copy no state record
# wholesale, and the stale card rule (shown in the morning, from any day) is gone. Typecheck, lint and tests already
# ran in the toolchain check.
set -uo pipefail
cd "$(dirname "$0")/../.."
. scripts/env.sh

fails=0
fail() { fails=$((fails + 1)); echo "FAIL: S20: $1"; }
ok() { echo "ok: S20: $1"; }
report() { local out="$1" label="$2"; if [ -n "$out" ]; then while IFS= read -r l; do fail "$l"; done <<<"$out"; else ok "$label"; fi; }

base="$(sed -n 2p plans/ACTIVE 2>/dev/null)"
[ -n "$base" ] || fail "plans/ACTIVE has no base commit"

# 1. Every planned title is a passed testcase.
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
  "[S20] God publishes today\x27s card: the public view shows it by day, also after the night is called",
  "[S20] the next day the public view no longer shows yesterday\x27s card, before any draw today",
  "[S20] today\x27s draw is not yet published: the public view shows no card, neither today\x27s nor yesterday\x27s; after publishing it shows today\x27s",
  "[S20] the night and the morning after a published card carry no card",
  "[S20] after End game on the day of a published card the public view still shows it",
  "[SECRECY:public] in every state the public view holds a card only by day while today\x27s draw is published, and never the id of an unpublished draw",
];
// A testcase name is the title, possibly after its describe blocks ("<describe> > <title>").
for (const t of titles) {
  const hits = cases.filter((c) => c.name.startsWith(t) || c.name.includes(` > ${t}`));
  if (!hits.length) console.log(`test missing: ${t}`);
  else if (hits.some((c) => !c.passed)) console.log(`test not passed: ${t}`);
}
')"
report "$out" "every planned S20 test passed"

# 2. No view type field changed: every `export type <X> = { ... };` block in src/views/types.ts, comment lines
#    dropped, is identical at the base and now; no block added or removed.
out="$(BASE="$base" node --input-type=module -e '
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const now = readFileSync("src/views/types.ts", "utf8");
let old = "";
try { old = execFileSync("git", ["show", `${process.env.BASE}:src/views/types.ts`], { encoding: "utf8" }); }
catch { console.log("src/views/types.ts not readable at the base commit"); process.exit(0); }
const blocks = (raw) => {
  const src = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  const out = new Map();
  for (const m of src.matchAll(/export type (\w+) = \{/g)) {
    let i = m.index + m[0].length, depth = 1;
    for (; i < src.length && depth > 0; i++) {
      if (src[i] === "{") depth++;
      else if (src[i] === "}") depth--;
    }
    const body = src.slice(m.index, i).split("\n").map((l) => l.trim()).filter((l) => l).join("\n");
    out.set(m[1], body);
  }
  return out;
};
const a = blocks(old), b = blocks(now);
if (!a.size) console.log("no view type block found at the base");
for (const [k, v] of a) {
  if (!b.has(k)) console.log(`type ${k} removed`);
  else if (b.get(k) !== v) console.log(`type ${k} changed`);
}
for (const k of b.keys()) if (!a.has(k)) console.log(`type ${k} added`);
')"
report "$out" "no view type field changed"

# 3. Every file under tests/views at the base commit is byte-identical now.
out="$(
  files="$(git ls-tree -r --name-only "$base" -- tests/views 2>/dev/null)"
  [ -n "$files" ] || echo "no files under tests/views at the base commit"
  for f in $files; do
    [ -f "$f" ] || { echo "removed: $f"; continue; }
    git diff --name-only "$base" -- "$f" | sed 's/^/changed: /'
  done
)"
report "$out" "existing view tests unchanged"

# 4. Only the public view and its type changed in src/views; no new file there.
out="$( {
  git diff --name-only "$base" -- src/views | grep -vxE 'src/views/(public|types)\.ts' | sed 's/^/changed: /'
  git ls-files -o --exclude-standard -- src/views | sed 's/^/untracked: /'
} )"
report "$out" "only src/views/public.ts and src/views/types.ts changed in src/views"

# 5. Views built field by field (S8 pattern).
out="$(grep -rnE '\.\.\.(state|game|g|player|p|night|day|timer|published)\b|structuredClone\(|Object\.assign\(' --include='*.ts' src/views | sed 's/^/wholesale copy: /')"
report "$out" "the views copy no state record wholesale"

# 6. The stale rule is gone: no line setting view.card in public.ts mentions the morning, and the five lines around
#    each `view.card =` name todaysDraw.
out="$(node --input-type=module -e '
import { readFileSync } from "node:fs";
const lines = readFileSync("src/views/public.ts", "utf8").split("\n");
let seen = 0;
lines.forEach((l, i) => {
  if (!/view\.card\s*=/.test(l)) return;
  seen++;
  if (/phase === .morning./.test(l)) console.log(`line ${i + 1} sets view.card in the morning`);
  const around = lines.slice(Math.max(0, i - 2), i + 3).join("\n");
  if (!/todaysDraw/.test(around)) console.log(`line ${i + 1} sets view.card without todaysDraw nearby`);
  if (/phase === .morning./.test(around)) console.log(`line ${i + 1} sets view.card in a block naming the morning`);
});
if (!seen) console.log("no line sets view.card in src/views/public.ts");
')"
report "$out" "the public card is set only beside todaysDraw, never for the morning"

[ "$fails" -eq 0 ] || { echo "FAIL: S20 checks ($fails)"; exit 1; }
echo "ok: S20 checks"

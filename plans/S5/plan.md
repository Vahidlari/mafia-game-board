# S5 plan — Persian content

## Summary
**What you get.** All long Persian text of the game in `content/`: 14 role cards and reference pages
(`roles.json`), 6 last-move cards (`cards.json`), every narrator line God reads aloud (`narration.json`, 3
variants each), the glossary (`glossary.json`). No screen changes (S9–S14 show them). `tests/content/` locks ids,
vocabulary, placeholders and "no Latin".
**What you do.** Read the Persian tables at the end of this plan (they are the content; the implementer copies
them exactly, `S5.sh` compares JSON and plan cell by cell) and approve them or list changes. Approve decisions
1–8.
**Risky.** (1) Wording is the whole step: a reference text that says more or less than rules.md would mislead
the table; the verifier checks each role against its R# entries. (2) A spoken line that changes with hidden
state leaks a role; decisions 2 and 3 keep every spoken night line the same whatever the state. (3)
`verify.sh S5` also runs the armed `screenshots` check (build and browser): run it alone, not while S4 verifies.
**Decisions needed (my pick in bold).**
1. **`narration.json` = `{ "<key>": { "lines_fa": [≥3 strings], "placeholders": ["name"|"names", …] } }`**, keys
   dotted (`wake.doctor`); the set of keys is fixed by this plan and tested as an exact set.
2. **`prompt_fa` is the question God asks on that role's own call, the same on a real and a fake wake.** Roles
   with no call of their own (Simple citizen, Simple mafia, Godfather, Bodyguard) get a short God note instead
   (the plan step requires the field for all 14). The mafia team step and the card drawer step use
   `ask.mafia` / `ask.cardDrawer` from narration, never a Godfather-specific line: if God said "Godfather,
   choose" only while the Godfather keeps his final say, a bought Godfather (R12) would be revealed aloud.
3. **The card drawer is woken and asked neutrally** («کسی که کارت حرکت آخر کشیده…»), so the spoken line does not
   name an unpublished card (R16) or tell Final Shot from Dizziness.
4. **`reference_fa` is a list of short lines** (one per rule point, shown as a bulleted list); every other field
   is one string.
5. **`publish_fa` carries no player name**: the room heard the chosen name aloud (Green Path, Red Carpet,
   Beautiful Mind); Dizziness's choice is never published (R19).
6. **Glossary = the general terms of the ux-spec vocabulary** minus «بیداری نمایشی» (marked God-only), «واگرد»
   and «بعدی» (buttons, not game terms); «شب، روز» becomes two entries. Roles and cards have their own pages.
7. **Narrator lines outside wake/ask/sleep name no role and no card**, except «شهردار» in the two Mayor lines
   (R27 requires "by the Mayor's decision"). Morning and elimination lines give names only, never a cause.
8. **"One sentence" is tested as: no `.`, `!`, `?`, `؟` before the last character, at most 110 characters.**

## Prerequisites and traced facts (re-checked 2026-12-18)
- HEAD `b33c532`, clean; `plans/S3/verification.md` has `**Verifier:** PASS` → V(S3).
- `src/engine/ids.ts` exports `ROLE_IDS` (14) and `CARD_IDS` (6) as the architecture lists; `roles.ts` exports
  `DEFAULT_NIGHT_ORDER` (with the `'mafia'` slot) and `FIXED_ROLE_ORDER`; `intro.ts` calls Godfather and
  Bodyguard at the mafia step and the Mayor last on a manual introduction night (all three need wake lines).
- T8 re-read in `strings-static.mjs`: in `content/**/*.json` only keys matching `_fa(\.\d+)*$` are checked for
  Latin, so arrays under `lines_fa`/`reference_fa` are checked, `{\w+}` placeholders are stripped, and Persian
  under any other key is **not** checked (test 13 closes that gap).
- `integrity.mjs` allows an owned path when it equals the file or is a `/`-ending prefix, so `plans/ACTIVE` lists
  the four files, not `content/`, and `terminal.json` stays outside by construction.
- Vitest runs `tests/**/*.test.ts` into `reports/vitest.xml`. Armed: integrity, toolchain, offline, screenshots,
  strings-static, strings-rendered, rules-coverage; S5 arms nothing. `content/` holds only `terminal.json`.

**Owned paths:** `content/roles.json`, `content/cards.json`, `content/narration.json`, `content/glossary.json`,
`tests/content/`

## Files and interfaces
- `content/roles.json`: `{ "<RoleId>": { name_fa, prompt_fa, card_fa, reference_fa: string[], example_fa } }`.
- `content/cards.json`: `{ "<CardId>": { name_fa, effect_fa, todo_fa, publish_fa } }`.
- `content/narration.json`: decision 1. `{name}` = one player name, `{names}` = several, joined by the UI
  («سارا و علی»). Keys: the two tables below.
- `content/glossary.json`: `{ "<id>": { term_fa, definition_fa } }`.
- Text only, no mechanics (A2). Key order follows the tables; UTF-8, 2-space indent, trailing newline.
- `tests/content/content.test.ts` reads the JSON with `node:fs`, imports ids from `src/engine/ids.ts` and the
  night order from `src/engine/roles.ts`; pure check functions (`roleProblems(data)` etc.) live in
  `tests/content/checks.ts` so test 16 can feed them broken copies.
- Where shown (for S9–S14): `name_fa` everywhere; `card_fa` player role card; `reference_fa`, `example_fa` and
  the glossary on the player's reference page; `prompt_fa` God's night step (Mayor: midday call); `effect_fa`
  and `todo_fa` drawer's phone and God's console, `effect_fa` and `publish_fa` public screen once God publishes;
  narration on God's console to read aloud, except `lobbyWaiting` (public screen lobby). Manual introduction
  night: `wake.introMafia` or `wake.<role>`, then `introShow`, then `sleep.<role>` (`sleep.mafia` after the team).

## Tests first (`tests/content/`, seen failing before the JSON exists)
No `R#` on this step and no `[SECRECY:*]` case: content is static, identical for every audience and holds no
game state; what a client receives per game is S8's.
1. `[D10] roles.json holds exactly the engine's role ids, each with the five _fa fields filled`
2. `[D10] cards.json holds exactly the engine's card ids, each with the four _fa fields filled`
3. `[D10] glossary.json holds exactly the planned terms, each with term_fa and definition_fa filled`
4. `[D10] reference_fa is a non-empty list of lines and every other field is one string`
5. `[UX14] narration.json holds exactly the planned keys` (wake/sleep for every `DEFAULT_NIGHT_ORDER` slot plus
   `cardDrawer`, `godfather`, `bodyguard`, `mayor`; the event keys as a literal list)
6. `[UX14] every narration key has at least three different variants`
7. `[UX14] every narration variant is one sentence of at most 110 characters`
8. `[UX14] placeholders are only {name} and {names}, and every variant of a key uses exactly the key's declared ones`
9. `[UX14] roles, cards and glossary use no placeholders`
10. `[UX14] role, card and glossary names are the ux-spec vocabulary, word for word` (literal copy in the test)
11. `[UX14] no banned synonym or misspelling of a vocabulary term appears in content` («شهروند عادی»,
    «مافیای عادی», «جان سخت», «روان‌پزشک», «روان پزشک», «کاراگاه», «نگهبان», «بادیگارد», «اسنایپر»,
    «گادفادر», «قرعه مرگ», «نیمروز», and «رای» without hamza as a word)
12. `[UX14] narration lines outside wake, ask, sleep and introShow name no role or card, except the Mayor in his two lines`
13. `[T8] every Persian string in content/ sits under a key ending in _fa`
14. `[T8] no _fa value holds a Latin letter after removing placeholders`
15. `[A2] content holds text only: roles.json and cards.json entries have no other fields`
16. `[D10] the content checks report a missing role, a missing card and a key with two variants`

## `scripts/checks/S5.sh`
Same frame as `S3.sh` (`set -uo pipefail`, repo root, `. scripts/env.sh`, count failures, exit 1 on any).
Typecheck, lint, tests and Latin letters are already covered by toolchain and strings-static.
1. Every test name in "Tests first" matches a passed `<testcase>` in `reports/vitest.xml`.
2. `node` parses the four tables below (sections `### content/<file>`, rows starting `` | `key` | ``, cells
   split on `|`, variants on ` / `, reference items on ` • `; narration rows after the `| slot |` header give
   `wake.<slot>` and `sleep.<slot>`, the "where shown" column is ignored) and requires the JSON to equal them
   exactly: same keys in the same order, same strings; each narration key's `placeholders` equals the sorted set
   of `{x}` in its lines.
3. `git diff --quiet <base> -- content/terminal.json` (base from line 2 of `plans/ACTIVE`).

## Persian content
### content/roles.json
`reference_fa` items are split by ` • `.

| id | name_fa | prompt_fa | card_fa | reference_fa | example_fa |
|---|---|---|---|---|---|
| `simpleCitizen` | شهروند ساده | شب‌ها صدا زده نمی‌شه. | تو شهروند ساده‌ای: کار شبانه نداری، ولی حرف و رأیت شهر رو نجات می‌ده. | شب‌ها بیدار نمی‌شی و کاری انجام نمی‌دی. • روزها مثل همه حرف می‌زنی، چالش می‌گیری و رأی می‌دی. • شهروندان وقتی می‌برن که هیچ مافیایی زنده نمونه. | روز دوم دیدی علی هر بار حرف رو عوض می‌کنه؛ توی نوبت اصلی‌ات گفتی و شهر بهش رأی داد. |
| `doctor` | دکتر | امشب کی رو نجات می‌دی؟ | تو دکتری: هر شب یک نفر رو از شلیک مافیا نجات می‌دی. | هر شب یک بازیکن زنده رو انتخاب می‌کنی؛ اگه مافیا همون رو بزنن، زنده می‌مونه. • نجاتت جلوی شلیک مافیا و شلیک نهایی رو می‌گیره، ولی جلوی شلیک حرفه‌ای رو نه. • خودت رو فقط یک بار در کل بازی می‌تونی نجات بدی. • یک نفر رو می‌تونی چند شب پشت سر هم نجات بدی. • می‌تونی هیچ‌کس رو نجات ندی. • اگه همون شب بهت شلیک بشه، انتخابت باز هم حساب می‌شه. | مافیا سارا رو زدن و تو هم سارا رو نجات دادی؛ صبح خدا گفت دیشب کسی نرفت. |
| `detective` | کارآگاه | امشب دربارهٔ کی می‌پرسی؟ | تو کارآگاهی: هر شب از خدا می‌پرسی یک نفر مافیاست یا نه. | هر شب دربارهٔ یک بازیکن زنده، به‌جز خودت، می‌پرسی؛ خدا فقط با اشاره جواب می‌ده: مافیا یا شهروند. • پدرخوانده برای تو «شهروند» دیده می‌شه. • جوکر می‌تونه کسی رو نشون کنه تا جوابت دربارهٔ اون، فقط همون شب، برعکس بشه. • اگه همون شب کشته بشی، جوابی که گرفتی سر جاشه. | علی رو پرسیدی و خدا گفت مافیاست؛ ولی شاید جوکر همون شب علی رو نشون کرده باشه. |
| `professional` | حرفه‌ای | امشب کی رو می‌زنی؟ | تو حرفه‌ای هستی: هر شب می‌تونی یکی رو بزنی؛ اگه مافیا باشه، می‌میره. | هر شب می‌تونی یک بازیکن زنده، به‌جز خودت، رو بزنی؛ تعداد شلیکت محدود نیست و می‌تونی هم نزنی. • اگه هدفت مافیا باشه، می‌میره؛ مگر دکتر لکتر نجاتش داده باشه. • اگه هدفت شهروند باشه، اون سالم می‌مونه و خودت می‌میری، حتی اگه دکتر نجاتش داده باشه. • تا محافظ زنده‌ست، شلیکت به پدرخوانده به محافظ می‌خوره. • اولین شلیکی که مستقیم به محافظ بخوره نمی‌کشدش و فقط سپرش رو می‌شکنه. • شلیکت به جان‌سخت، شلیک به یک شهروند حساب می‌شه و به سپرش کاری نداره. | رضا رو زدی؛ اگه مافیا باشه صبح اسم اون رو می‌شنوی، اگه شهروند باشه اسم خودت رو. |
| `dieHard` | جان‌سخت | استعلام می‌خوای؟ | تو جان‌سختی: اولین شلیک مافیا تو رو نمی‌کشه و دو بار استعلام داری. | اولین شلیک مافیا که بهت برسه نمی‌کشدت و خبرش هم بهت نمی‌رسه؛ سپرت می‌شکنه و شلیک بعدی مافیا می‌کشدت. • اگه دکتر همون شب نجاتت داده باشه، شلیک بهت نرسیده و سپرت سالم می‌مونه. • شلیک حرفه‌ای به تو، شلیک به یک شهروند حساب می‌شه و به سپرت کاری نداره. • آخر هر شب خدا صدات می‌کنه و با اشاره می‌گی استعلام می‌خوای یا نه؛ در کل بازی دو بار. • صبح خدا نقش همهٔ بیرون‌رفته‌ها، با کشته‌های همون شب، رو بدون اسم و به ترتیب ثابت اعلام می‌کنه؛ همون نقشی که اول بازی گرفته بودن. • اگه استعلام بخوای و همون شب کشته بشی، استعلامت باز هم اعلام می‌شه. • اگه مرده باشی یا خریده شده باشی، خدا باز هم صدات می‌کنه ولی استعلامی در کار نیست. | شب سوم استعلام خواستی؛ صبح خدا گفت: پدرخوانده، دکتر، شهروند ساده؛ حالا همه می‌دونن چه نقش‌هایی رفتن، ولی نه این‌که کیا بودن. |
| `mayor` | شهردار | رأی‌گیری رو لغو می‌کنی، یکی رو بیرون می‌کنی، یا هیچ‌کدوم؟ | تو شهرداری: یک بار، وقتی چند نفر توی دفاع‌اند، می‌تونی رأی‌گیری رو لغو کنی یا یکی‌شون رو مستقیم بیرون کنی. | فقط یک بار در کل بازی، وقتی دو نفر یا بیشتر توی دفاع‌اند و خودت جزوشون نیستی. • یا رأی‌گیری خروج رو لغو می‌کنی و اون روز کسی بیرون نمی‌ره، یا یکی از متهم‌ها رو مستقیم بیرون می‌کنی. • مخفیه: بعد از دفاع‌ها، توی خواب نیم‌روز که چشم همه بسته‌ست، خدا صدات می‌کنه و با اشاره جواب می‌دی. • خدا فقط نتیجه رو با «به تصمیم شهردار» اعلام می‌کنه، نه این‌که شهردار کیه. • خدا هر بار که دو نفر یا بیشتر توی دفاع باشن صدات می‌کنه، حتی وقتی نمی‌تونی کاری بکنی؛ پس صدا زدن چیزی لو نمی‌ده. • اگه تصمیم بگیری، اون روز رأی‌گیری خروج نیست و کسی که بیرونش کنی کارت حرکت آخر می‌کشه؛ اگه کاری نکنی، رأی‌گیری با چشم بسته انجام می‌شه. | سارا و رضا توی دفاع بودن و تو توی خواب نیم‌روز به رضا اشاره کردی؛ خدا گفت: «به تصمیم شهردار، رضا بیرون رفت.» |
| `psychiatrist` | روانپزشک | امشب کی رو ساکت می‌کنی؟ | تو روانپزشکی: دو بار در بازی می‌تونی یک نفر رو برای فردا ساکت کنی. | هر شب می‌تونی یک بازیکن زنده، به‌جز خودت، رو ساکت کنی؛ در کل بازی دو بار، و یک نفر رو می‌شه دوباره ساکت کرد. • ساکت فردا نوبت اصلی نداره، بهش چالش داده نمی‌شه، و اگه به دفاع بره وقت دفاعش در سکوت می‌گذره. • ساکت باز هم رأی می‌ده و می‌شه بهش رأی داد. • صبح خدا فقط اسم ساکت رو اعلام می‌کنه، نه دلیل و نه نقشش رو. | رضا دیروز جلسه رو به هم ریخت؛ امشب ساکتش کردی و فردا نوبت اصلی‌اش رد شد. |
| `seller` | فروشنده | امشب توانایی کی رو می‌خری؟ | تو فروشنده‌ای: یک بار در بازی یک نفر رو می‌خری و اون تا آخر بازی ساده می‌شه. | یک بار در کل بازی یک بازیکن زنده، به‌جز خودت، رو می‌خری. • از صبح فردا اون بازیکن شهروند ساده یا مافیای سادهٔ سمت خودشه؛ همهٔ توانایی‌هاش، حتی ویژگی‌های همیشگی، تا آخر بازی می‌ره و به تو هم نمی‌رسه. • همون شبی که می‌خریش هنوز کارش رو عادی انجام می‌ده. • صبح خدا فقط اسمش رو اعلام می‌کنه، نه نقشش رو؛ نقشش شب‌ها باز هم صدا زده می‌شه تا چیزی لو نره. • پدرخواندهٔ خریده‌شده برای کارآگاه «مافیا» دیده می‌شه و تصمیم آخر شلیک رو از دست می‌ده؛ جان‌سخت سپر و استعلام‌هاش، محافظ سپر و گرفتن تیر به‌جای پدرخوانده، شهردار قدرت روزش و بقیه کار شبشون رو از دست می‌دن. • خریدن شهروند ساده یا مافیای ساده چیزی رو عوض نمی‌کنه، ولی خریدت مصرف می‌شه. | شب سوم علی رو خریدی و صبح خدا اسمش رو گفت؛ اگه علی دکتر بوده باشه، نجات همون شبش حساب شده، ولی از فردا دیگه دکتر نیست. |
| `sleepwalker` | خوابگرد | امشب خودت رو فدا می‌کنی؟ | تو خوابگردی: یک بار می‌تونی خودت رو فدا کنی تا مافیا اون شب هیچ کاری نتونن بکنن. | تا وقتی فداکاری‌ات رو نکردی، اول هر شب (بعد از صاحب کارت حرکت آخر، اگه باشه) خدا صدات می‌کنه و با اشاره می‌گی خودت رو فدا می‌کنی یا نه؛ فقط یک بار. • شبی که خودت رو فدا کنی، همهٔ کارهای مافیا بی‌اثره: شلیک مافیا، نجات دکتر لکتر، نشان جوکر و شلیک نهایی. • ویژگی‌های همیشگی سر جاشه: پدرخوانده باز هم «شهروند» دیده می‌شه و محافظ باز هم شلیک حرفه‌ای به پدرخوانده رو به جاش می‌خوره. • نقش‌های شهروندی اون شب عادی کار می‌کنن. • صبح همون شب، تو هم کنار بقیهٔ رفته‌ها فقط با اسم و بدون دلیل اعلام می‌شی؛ اون روز حرف نمی‌زنی و رأی نمی‌دی. • اگه مرده باشی یا خریده شده باشی، خدا باز هم صدات می‌کنه ولی فداکاری اثری نداره. | شب چهارم خودت رو فدا کردی؛ مافیا به سارا اشاره کردن، ولی صبح فقط اسم تو اعلام شد و سارا سالم بود. |
| `godfather` | پدرخوانده | با تیم مافیا بیدار می‌شه؛ تصمیم آخر شلیک با اونه. | تو پدرخوانده‌ای: تصمیم آخر شلیک مافیا با توئه و کارآگاه تو رو شهروند می‌بینه. | هر شب با تیم مافیا بیدار می‌شی و شلیک امشب رو تو انتخاب می‌کنی: یک نفر، یا هیچ‌کس. • مافیا فقط شهروندها رو می‌تونن بزنن، نه خودی‌ها رو. • کارآگاه تو رو «شهروند» می‌بینه. • تا محافظ زنده‌ست، شلیک حرفه‌ای به تو، به محافظ می‌خوره. • اگه فروشنده بخرتت، از فردا مافیای ساده‌ای: کارآگاه «مافیا» می‌بیندت و تیم با هم تصمیم می‌گیره. • اگه نباشی، تیم مافیا با هم توافق می‌کنه و خدا نتیجه رو ثبت می‌کنه. | تیم بین سارا و علی دودل بود؛ تو به سارا اشاره کردی و خدا همون رو ثبت کرد. |
| `drLecter` | دکتر لکتر | امشب کدوم مافیا رو نجات می‌دی؟ | تو دکتر لکتری: هر شب یک مافیا رو از شلیک حرفه‌ای نجات می‌دی. | هر شب یک مافیای زنده رو انتخاب می‌کنی؛ اگه حرفه‌ای همون رو بزنه، زنده می‌مونه. • نجاتت فقط جلوی شلیک حرفه‌ای رو می‌گیره، نه هیچ مرگ دیگه‌ای رو. • خودت رو فقط یک بار در کل بازی می‌تونی نجات بدی و می‌تونی هیچ‌کس رو نجات ندی. • اگه محافظ رو نجات بدی، شلیکی که از پدرخوانده به اون برگشته هم بی‌اثره؛ ولی نجات پدرخوانده جلوی برگشتن شلیک به محافظ رو نمی‌گیره. | حدس زدی حرفه‌ای امشب سراغ رضا می‌ره؛ رضا رو نجات دادی و صبح هیچ مافیایی نرفت. |
| `joker` | جوکر | امشب کی رو نشون می‌کنی؟ | تو جوکری: دو بار در بازی یکی رو نشون می‌کنی تا جواب کارآگاه دربارهٔ اون همون شب برعکس بشه. | هر شب حداکثر یک بازیکن زنده رو نشون می‌کنی؛ اگه کارآگاه همون شب دربارهٔ اون بپرسه، جوابش برعکس می‌شه و نشان فقط همون یک شب می‌مونه. • در کل بازی دو نشان داری: یکی روی یک شهروند، یکی روی یک مافیا. • نشان روی پدرخوانده بی‌اثره، چون از قبل «شهروند» دیده می‌شه، ولی نشان مافیایی‌ات مصرف می‌شه. • خودت رو هم می‌تونی نشون کنی؛ این نشان مافیایی‌ات حساب می‌شه و کارآگاه تو رو «شهروند» می‌بینه. • نوبت تو همیشه قبل از کارآگاهه. | سارا رو که شهرونده نشون کردی؛ کارآگاه همون شب سارا رو پرسید و جواب «مافیا» گرفت. |
| `simpleMafia` | مافیای ساده | با تیم مافیا بیدار می‌شه. | تو مافیای ساده‌ای: هر شب با تیمت بیدار می‌شی و توی انتخاب شلیک نظر می‌دی. | هر شب با تیم مافیا بیدار می‌شی و توی انتخاب شلیک نظر می‌دی؛ تصمیم آخر با پدرخوانده‌ست. • اگه پدرخوانده نباشه، تیم با هم توافق می‌کنه و خدا نتیجه رو ثبت می‌کنه. • مافیا فقط شهروندها رو می‌زنن و می‌تونن یک شب کسی رو نزنن. • مافیا وقتی می‌برن که تعداد مافیاهای زنده با شهروندهای زنده برابر بشه یا ازشون بیشتر. | روز اول به‌جای دفاع از هم‌تیمی‌ات، آروم به یه نفر دیگه رأی دادی تا کسی شک نکنه. |
| `bodyguard` | محافظ | با تیم مافیا بیدار می‌شه؛ کار جداگانه‌ای نداره. | تو محافظی: تا زنده‌ای، شلیک حرفه‌ای به پدرخوانده به تو می‌خوره. | کار شبانهٔ جداگانه‌ای نداری و با تیم مافیا بیدار می‌شی. • تا زنده‌ای، شلیک حرفه‌ای به پدرخوانده به‌جاش به تو می‌خوره و حتی با سپر سالم می‌کشدت؛ پدرخوانده سالم می‌مونه. • اولین شلیک حرفه‌ای که مستقیم به خودت بخوره نمی‌کشدت و سپرت رو می‌شکنه؛ شلیک مستقیم بعدی می‌کشدت. • اگه دکتر لکتر تو رو نجات داده باشه، شلیک برگشته هم بی‌اثره؛ نجات پدرخوانده شلیک رو از تو برنمی‌گردونه. | حرفه‌ای پدرخوانده رو زد؛ صبح اسم تو اعلام شد و پدرخوانده هنوز توی بازیه. |

### content/cards.json
| id | name_fa | effect_fa | todo_fa | publish_fa |
|---|---|---|---|---|
| `greenPath` | مسیر سبز | یک بازیکن زنده رو انتخاب می‌کنی؛ توی رأی‌گیری دفاعِ روز بعد کسی نمی‌تونه به اون رأی بده، و اگه شبِ وسط بمیره کارت بی‌اثره. | بلند بگو کی رو انتخاب می‌کنی. | مسیر سبز: کسی که انتخاب شد، فردا توی رأی‌گیری دفاع نیست. |
| `redCarpet` | فرش قرمز | یک بازیکن زنده رو انتخاب می‌کنی؛ روز بعد اون بی‌رأی‌گیری به دفاع می‌ره، کنار هر کسی که رأی‌گیری بفرسته، و اگه شبِ وسط بمیره کارت بی‌اثره. | بلند بگو کی رو انتخاب می‌کنی. | فرش قرمز: کسی که انتخاب شد، فردا بی‌رأی‌گیری به دفاع می‌ره. |
| `beautifulMind` | ذهن زیبا | بلند اسم یک بازیکن زنده و یک نقش رو می‌گی؛ اگه درست باشه با نقش و توانایی‌های باقی‌مونده‌ات سر جات برمی‌گردی و نقش اون بازیکن برای همه رو می‌شه، اگه غلط باشه چیزی عوض نمی‌شه؛ هر نقشی توی بازی رو می‌شه گفت، حتی ساده‌ها، ولی مافیا فقط نقش شهروندی می‌گه. | بلند بگو کی و چه نقشی؛ اگه مافیایی، فقط یک نقش شهروندی رو می‌تونی بگی. | ذهن زیبا: اگه حدسش درست باشه، به بازی برمی‌گرده. |
| `insomnia` | بی‌خوابی | شب بعد هیچ‌کس صدا زده نمی‌شه، هیچ استفاده‌ای مصرف نمی‌شه و یه‌راست می‌ریم سراغ روز؛ صبحش نه کسی مرده و نه کسی ساکته. | لازم نیست کاری بکنی؛ خدا خودش می‌دونه. | بی‌خوابی: امشب شهر نمی‌خوابه و یه‌راست می‌ریم سراغ فردا. |
| `dizziness` | گیجی | اول شب بعد تنها بیدار می‌شی و مخفیانه یک بازیکن زنده رو نشون می‌دی؛ اون بازیکن اون شب و فرداش بی‌اثره: کار شبش اثر نداره ولی اگه محدود باشه مصرف می‌شه، قدرت روزش اثر نداره و رأی‌هاش شمرده نمی‌شه؛ ویژگی‌های همیشگی‌اش سر جاشه، شلیک تیمی مافیا انجام می‌شه و هیچ‌کس جز خدا نمی‌فهمه کیه. | به هیچ‌کس نگو؛ اول شب خدا بیدارت می‌کنه و فقط به یک نفر اشاره می‌کنی. | گیجی: یک نفر امشب و فردا گیجه و فقط خدا می‌دونه کی. |
| `finalShot` | شلیک نهایی | اول شب بعد تنها بیدار می‌شی و یک بازیکن زنده رو می‌زنی، مافیا هم باشه فرقی نمی‌کنه، یا کسی رو نمی‌زنی؛ اون شب مافیا شلیک ندارن؛ نجات دکتر جلوش رو می‌گیره و سپر جان‌سخت کار می‌کنه، ولی نجات دکتر لکتر و محافظ نه؛ اگه خوابگرد خودش رو فدا کنه شلیکت بی‌اثره، و چون بیرونی می‌تونی بقیهٔ شب بیدار بمونی. | اول شب خدا بیدارت می‌کنه؛ به یک نفر اشاره کن، یا نشون بده که کسی رو نمی‌زنی. | شلیک نهایی: امشب یک شلیک آخر در راهه. |

### content/narration.json
Variants are split by ` / `. Shown on God's console to read aloud, except `lobbyWaiting`.

| key | lines_fa | where shown |
|---|---|---|
| `lobbyWaiting` | تا بقیه برسن یه چای بریزید، شب طولانیه. / چند نفر هنوز توی راهن و بازی بی‌اونا مزه نداره. / گوشی‌ها رو دربیارید و کد رو اسکن کنید، شهر منتظره. | public lobby |
| `introNightFall` | شب معارفه‌ست؛ امشب کسی کاری نمی‌کنه، فقط آشنا می‌شیم. / همه چشم‌ها رو ببندن، امشب فقط برای آشناییه. / شب معارفه شروع شد؛ امشب نه شلیکی هست، نه نجاتی. | God, intro night |
| `wake.introMafia` | مافیا بیدار شن و همدیگه رو ببینن. / اعضای مافیا، چشم‌ها رو باز کنید و هم‌تیمی‌هاتون رو بشناسید. / مافیا بیدار شن؛ امشب فقط آشنایی، بدون شلیک. | God, intro night |
| `introShow` | دستت رو بالا ببر تا ببینمت. / یه اشاره کن که بدونم کی هستی. / دستت رو آروم بالا بیار. | God, manual intro |
| `nightFall` | شب شد، همه چشم‌ها رو ببندن. / شهر می‌خوابه… یا حداقل وانمود می‌کنه. / چراغ‌ها خاموش، چشم‌ها بسته؛ شب اومد. | God, night start |
| `ask.mafia` | هدف امشب کیه؟ / امشب کی رو می‌زنید؟ / با اشاره نشون بدید امشب سراغ کی می‌رید. | God, mafia step |
| `ask.cardDrawer` | به یک نفر اشاره کن. / انتخابت رو با اشاره نشون بده. / فقط با اشاره بگو کی رو انتخاب می‌کنی. | God, drawer step |
| `insomniaNight` | امشب کسی خوابش نمی‌بره، پس یه‌راست می‌ریم سراغ صبح. / امشب هیچ‌کس صدا زده نمی‌شه؛ بریم سراغ روز. / شهر امشب تا صبح پلک نمی‌زنه، بریم سراغ روز بعد. | God, Insomnia night |
| `morning` | صبح شد، همه چشم‌ها رو باز کنن. / آفتاب زد؛ چشم‌ها باز، ببینیم دیشب چی شد. / صبح بخیر شهر، بیدار شید که خبر داریم. | God, morning item 1 |
| `deaths.one` | دیشب {name} از پیش ما رفت. / آفتاب اومد، ولی {name} دیگه با ما نیست. / شهر دیشب {name} رو از دست داد. | God, morning item 2 |
| `deaths.many` | دیشب {names} از پیش ما رفتن. / شب سنگینی بود؛ {names} دیگه با ما نیستن. / شهر دیشب {names} رو از دست داد. | God, morning item 2 |
| `deaths.none` | صبح بخیر؛ دیشب کسی جایی نرفت، عجیبه، نه؟ / دیشب همه جون سالم به در بردن… فعلاً. / یه شب آروم؛ امروز همه هنوز سر جاشونن. | God, morning item 2 |
| `silenced` | {name} امروز ساکته؛ حرف نمی‌زنه ولی رأی می‌ده. / امروز صدای {name} رو نمی‌شنویم، ساکته. / {name} امروز ساکته و نوبت حرف نداره. | God, morning item 3 |
| `bought` | دیشب {name} خریده شد. / یه معامله دیشب سر گرفت و {name} خریده شد. / از امروز {name} خریده‌شده‌ست. | God, morning item 4 |
| `inquiry` | استعلام رسید؛ این نقش‌ها تا حالا از بازی بیرون رفتن. / استعلام امروز اومد؛ نقش کسایی که رفتن این‌هاست. / این هم نقش‌های بیرون‌رفته، بدون اسم و به ترتیب ثابت. | God, morning item 5 |
| `middaySleep` | خواب نیم‌روز؛ همه چشم‌ها رو ببندن. / وسط روز یه چرت کوتاه، چشم‌ها بسته. / همه سرها پایین، چشم‌ها بسته؛ خواب نیم‌روزه. | God, midday sleep |
| `lotteryStart` | رأی‌ها مساوی شد؛ قرعهٔ مرگ تصمیم می‌گیره. / تساوی شد؛ هر کدوم یه شماره بگید، یکی از کارت‌ها قرمزه. / حالا شانس حرف آخر رو می‌زنه؛ قرعهٔ مرگ. | God, death lottery |
| `elim.vote` | {name} با رأی شهر بیرون رفت. / شهر تصمیمش رو گرفت؛ {name} از بازی بیرون رفت. / رأی‌ها شمرده شد و {name} بیرون رفت. | God, elimination |
| `elim.mayor` | به تصمیم شهردار، {name} بیرون رفت. / شهردار تصمیمش رو گرفت؛ {name} بیرون رفت. / با حکم شهردار، {name} از بازی بیرون رفت. | God, elimination |
| `elim.mayorCancel` | به تصمیم شهردار، امروز کسی بیرون نمی‌ره. / شهردار رأی‌گیری رو لغو کرد؛ امروز همه می‌مونن. / با حکم شهردار، رأی‌گیری امروز لغو شد. | God, elimination |
| `elim.lottery` | کارت قرمز به {name} رسید و از بازی بیرون رفت. / قرعهٔ مرگ {name} رو انتخاب کرد. / شانس با {name} یار نبود؛ بیرون رفت. | God, death lottery |
| `elim.none` | امروز کسی به دفاع نرفت، پس کسی هم بیرون نمی‌ره. / رأی‌ها به جایی نرسید؛ امروز همه می‌مونن. / امروز کسی بیرون نرفت؛ آماده‌ی شب باشید. | God, end of day |
| `cardDraw` | {name}، کارت حرکت آخرت رو نگاه کن. / {name}، یه حرکت آخر داری؛ کارتت رو ببین. / {name}، قبل از رفتن نوبت کارت حرکت آخره. | God, after elimination |
| `end.citizens` | شهر پاک شد؛ شهروندان بردن! / دیگه هیچ مافیایی نمونده؛ پیروزی با شهروندانه. / آفتاب این بار واقعاً طلوع کرد؛ شهروندان برنده‌ان. | God, end |
| `end.mafia` | شهر دست مافیا افتاد؛ مافیا بردن! / دیگه زور شهروندان به مافیا نمی‌رسه؛ مافیا بردن. / از امشب شهر مال مافیاست؛ تبریک به برنده‌ها. | God, end |

Wake and sleep (keys `wake.<slot>`, `sleep.<slot>`; God's night step, real and fake wakes alike; Godfather,
Bodyguard and Mayor on the manual introduction night, the Mayor also at the midday sleep):

| slot | wake | sleep |
|---|---|---|
| `cardDrawer` | کسی که کارت حرکت آخر کشیده، بیدار شه. / صاحب کارت حرکت آخر، چشم‌هات رو باز کن. / کارت‌به‌دستِ امروز، نوبت توئه؛ بیدار شو. | صاحب کارت، چشم‌هات رو ببند. / کارت‌به‌دست، بخواب. / ممنون، حالا چشم‌هات رو ببند. |
| `sleepwalker` | خوابگرد بیدار شه. / خوابگرد، چشم‌هات رو باز کن. / خوابگرد، وقت قدم زدن توی خوابه؛ بیدار شو. | خوابگرد بخوابه. / خوابگرد، چشم‌ها رو ببند. / خوابگرد، برگرد به خواب. |
| `mafia` | مافیا بیدار شن. / اعضای مافیا، چشم‌ها رو باز کنید. / مافیا، نوبت شماست؛ بیدار شید. | مافیا بخوابن. / مافیا، چشم‌ها رو ببندید. / مافیا، برگردید سر جاتون و بخوابید. |
| `drLecter` | دکتر لکتر بیدار شه. / دکتر لکتر، چشم‌هات رو باز کن. / دکتر لکتر، مریض‌هات منتظرن؛ بیدار شو. | دکتر لکتر بخوابه. / دکتر لکتر، چشم‌ها رو ببند. / دکتر لکتر، برگرد به خواب. |
| `joker` | جوکر بیدار شه. / جوکر، چشم‌هات رو باز کن. / جوکر، وقت شیطنته؛ بیدار شو. | جوکر بخوابه. / جوکر، چشم‌ها رو ببند. / جوکر، برگرد به خواب. |
| `psychiatrist` | روانپزشک بیدار شه. / روانپزشک، چشم‌هات رو باز کن. / روانپزشک، مطب باز شد؛ بیدار شو. | روانپزشک بخوابه. / روانپزشک، چشم‌ها رو ببند. / روانپزشک، مطب تعطیل شد؛ بخواب. |
| `seller` | فروشنده بیدار شه. / فروشنده، چشم‌هات رو باز کن. / فروشنده، مغازه باز شد؛ بیدار شو. | فروشنده بخوابه. / فروشنده، چشم‌ها رو ببند. / فروشنده، کرکره رو بکش پایین و بخواب. |
| `doctor` | دکتر بیدار شه. / دکتر، چشم‌هات رو باز کن. / دکتر، کشیکت شروع شد؛ بیدار شو. | دکتر بخوابه. / دکتر، چشم‌ها رو ببند. / دکتر، کشیک تموم شد؛ بخواب. |
| `detective` | کارآگاه بیدار شه. / کارآگاه، چشم‌هات رو باز کن. / کارآگاه، پرونده‌ها منتظرن؛ بیدار شو. | کارآگاه بخوابه. / کارآگاه، چشم‌ها رو ببند. / کارآگاه، پرونده رو ببند و بخواب. |
| `professional` | حرفه‌ای بیدار شه. / حرفه‌ای، چشم‌هات رو باز کن. / حرفه‌ای، نوبت توئه؛ بیدار شو. | حرفه‌ای بخوابه. / حرفه‌ای، چشم‌ها رو ببند. / حرفه‌ای، برگرد به خواب. |
| `dieHard` | جان‌سخت بیدار شه. / جان‌سخت، چشم‌هات رو باز کن. / جان‌سخت، نوبت توئه؛ بیدار شو. | جان‌سخت بخوابه. / جان‌سخت، چشم‌ها رو ببند. / جان‌سخت، برگرد به خواب. |
| `godfather` | پدرخوانده بیدار شه. / پدرخوانده، چشم‌هات رو باز کن. / پدرخوانده، نوبت توئه؛ بیدار شو. | پدرخوانده بخوابه. / پدرخوانده، چشم‌ها رو ببند. / پدرخوانده، برگرد به خواب. |
| `bodyguard` | محافظ بیدار شه. / محافظ، چشم‌هات رو باز کن. / محافظ، نوبت توئه؛ بیدار شو. | محافظ بخوابه. / محافظ، چشم‌ها رو ببند. / محافظ، برگرد به خواب. |
| `mayor` | شهردار بیدار شه. / شهردار، چشم‌هات رو باز کن. / شهردار، جلسهٔ شورا شروع شد؛ بیدار شو. | شهردار بخوابه. / شهردار، چشم‌ها رو ببند. / شهردار، جلسه تموم شد؛ بخواب. |

### content/glossary.json
| id | term_fa | definition_fa |
|---|---|---|
| `god` | خدا | گردانندهٔ بازی که همه‌چیز رو می‌دونه، شب‌ها نقش‌ها رو صدا می‌زنه و صبح‌ها خبرها رو اعلام می‌کنه. |
| `citizens` | شهروندان | همهٔ نقش‌هایی که مافیا نیستن؛ وقتی می‌برن که هیچ مافیایی زنده نمونه. |
| `mafia` | مافیا | تیمی که همدیگه رو می‌شناسن و شب‌ها با هم بیدار می‌شن؛ وقتی می‌برن که تعدادشون با شهروندهای زنده برابر بشه یا ازشون بیشتر. |
| `introNight` | شب معارفه | شب قبل از روز اول که مافیا همدیگه رو می‌بینن و هیچ‌کس شلیک یا کاری نمی‌کنه. |
| `night` | شب | همه چشم‌ها رو می‌بندن و خدا نقش‌ها رو یکی‌یکی صدا می‌زنه؛ کارهای شب همه با هم حساب می‌شن و نتیجه‌شون صبح اعلام می‌شه. |
| `day` | روز | همه بیدارن، حرف می‌زنن، چالش می‌دن و رأی می‌دن، و شاید یک نفر از بازی بیرون بره. |
| `longTurn` | نوبت اصلی | هر بازیکن زنده روزی یک بار به ترتیب صندلی‌ها حرف می‌زنه؛ پیش‌فرض ۶۰ ثانیه. |
| `challenge` | چالش | صاحب نوبت اصلی می‌تونه به یک نفر وقت کوتاهی بده؛ هر کس توی هر دور فقط یک چالش می‌گیره و توی دفاع چالشی نیست. |
| `defense` | دفاع | کسی که به دفاع می‌ره، قبل از رأی‌گیری خروج فرصت داره از خودش دفاع کنه. |
| `accusationVote` | رأی‌گیری دفاع | هر کس به هر چند نفر بخواد رأی می‌ده؛ با رأی دست‌کم نصف زنده‌ها، گرد به بالا، به دفاع می‌ری. |
| `eliminationVote` | رأی‌گیری خروج | رأی‌گیری بین کسایی که توی دفاع‌اند؛ با یک متهم، رأی دست‌کم نصف رأی‌دهنده‌ها بیرونش می‌کنه و با چند متهم، بیشترین رأی. |
| `middaySleep` | خواب نیم‌روز | وقتی دو نفر یا بیشتر توی دفاع‌اند، بعد از دفاع‌ها همه چند لحظه چشم‌ها رو می‌بندن. |
| `deathLottery` | قرعهٔ مرگ | اگه بیشترین رأی‌ها مساوی بشه، متهم‌های مساوی کارت برمی‌دارن و کسی که کارت قرمز برداره بیرون می‌ره. |
| `inquiry` | استعلام | اعلام نقش همهٔ بیرون‌رفته‌ها، بدون اسم و به ترتیب ثابت. |
| `lastMoveCard` | کارت حرکت آخر | کسی که روز بیرون می‌ره یک کارت می‌کشه که یک حرکت آخر بهش می‌ده؛ کسی که شب می‌میره کارت نمی‌کشه. |
| `silenced` | ساکت | بازیکنی که یک روز حرف نمی‌زنه: نوبت اصلی و چالش نداره و دفاعش در سکوت می‌گذره، ولی رأی می‌ده. |
| `shield` | سپر | یک بار جلوی مرگ رو می‌گیره و بعد می‌شکنه: سپر جان‌سخت در برابر شلیک مافیا، سپر محافظ در برابر شلیک مستقیم حرفه‌ای. |

## Reported, not adapted
- rules.md R7 says the Doctor saves "from the mafia shot only", while R14 and the "Role data points" table say
  his save also stops a Final Shot. The content follows R14 and the table; R7's wording should say "only from
  shots of the mafia kind (mafia shot, Final Shot)".
- ux-spec UX14 asks for one sentence per narrator line, but its own sample «صبح بخیر! دیشب کسی جایی نرفت. عجیبه، نه؟»
  is three; `deaths.none` keeps the joke in one sentence.
- Architecture lists four `roles.json` fields; the implementation plan adds `card_fa` (additive; amend the sketch).
- Implementation plan D8 and T8 still say terminal lines are Persian in `_fa` keys; since S1's human check they
  are English (user decision). D8 should be amended.

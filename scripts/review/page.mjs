// Writes build/review/index.html (S21): one self-contained page with inline CSS, JS and data, opened from disk.
// Reads <theme>/run.json of each recorded theme, content/review.json and the theme names of src/client/fa.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const OUT = path.resolve(process.env.REVIEW_OUT ?? 'build/review');
const review = JSON.parse(readFileSync('content/review.json', 'utf8'));
const fa = JSON.parse(readFileSync('src/client/fa.json', 'utf8'));

/** A label of content/review.json by its dotted key; a missing key stops the script. */
const L = (key) => {
  let node = review;
  for (const part of key.split('.')) node = node && typeof node === 'object' ? node[part] : undefined;
  if (typeof node !== 'string') {
    console.error(`review page: missing label ${key} in content/review.json`);
    process.exit(1);
  }
  return node;
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
const digits = (n) => Number(n).toLocaleString('fa-IR');
const dateOf = (ms) => new Date(ms).toLocaleDateString('fa-IR');

const themes = ['b', 'a', 'c'].filter((t) => existsSync(path.join(OUT, t, 'run.json')));
if (!themes.length) {
  console.error(`review page: no recorded theme in ${OUT}`);
  process.exit(1);
}
const runs = Object.fromEntries(themes.map((t) => [t, JSON.parse(readFileSync(path.join(OUT, t, 'run.json'), 'utf8'))]));
const startedAt = Math.min(...themes.map((t) => runs[t].startedAt));

const screenCaption = (run, id) => (id === 'god' ? L('screen.god_fa') : id === 'screen' ? L('screen.screen_fa') : fill(L('screen.phone_fa'), { name: run.players[id] }));

const stillsOf = (theme, run, stage, index) =>
  run.screens
    .map((s) => {
      const nn = String(index + 1).padStart(2, '0');
      const file = `${theme}/stills/${nn}-${stage.id}-${s.id}.jpg`;
      const cap = screenCaption(run, s.id);
      return `<figure class="still"><a href="${file}"><img loading="lazy" src="${file}" alt="${esc(cap)}"></a><figcaption>${esc(cap)}</figcaption></figure>`;
    })
    .join('');

const section = (theme) => {
  const run = runs[theme];
  const clips = run.screens
    .map((s) => `<figure class="clip" data-clip="${s.id}"><figcaption>${esc(screenCaption(run, s.id))}</figcaption><video data-screen="${s.id}" src="${theme}/${s.video}" preload="metadata" playsinline muted controls></video></figure>`)
    .join('');
  const stages = run.stages
    .map(
      (stage, i) => `<li class="stage" data-stage="${stage.id}" id="${theme}-${stage.id}">
  <div class="stage-head"><span class="num">${digits(i + 1)}</span><h3>${esc(L(`stages.${stage.id}.label_fa`))}</h3></div>
  <p class="hint">${esc(L(`stages.${stage.id}.hint_fa`))}</p>
  <div class="stills">${stillsOf(theme, run, stage, i)}</div>
  <div class="tools">
    <button type="button" class="btn" data-from-here>${esc(L('fromHere_fa'))}</button>
    <label class="ok"><input type="checkbox" data-ok> <span>${esc(L('ok_fa'))}</span></label>
  </div>
  <textarea data-note rows="2" placeholder="${esc(L('notePlaceholder_fa'))}"></textarea>
</li>`,
    )
    .join('\n');
  return `<section class="theme" data-theme-section="${theme}">
  <h2>${esc(fill(L('theme_fa'), { theme: fa.theme[theme] }))}</h2>
  <p class="help">${esc(L('videoHelp_fa'))}</p>
  <div class="clips">${clips}</div>
  <div class="bar"><button type="button" class="btn" data-play-all>${esc(L('playAll_fa'))}</button> <button type="button" class="btn" data-pause-all>${esc(L('pauseAll_fa'))}</button></div>
  <ol class="stages">${stages}</ol>
</section>`;
};

const data = {
  key: `mafia-review:${startedAt}`,
  date: dateOf(startedAt),
  strings: {
    progress: L('progress_fa'),
    exportTitle: L('exportTitle_fa'),
    ok: L('exportOk_fa'),
    note: L('exportNote_fa'),
    empty: L('exportEmpty_fa'),
    copied: L('copied_fa'),
    copy: L('copy_fa'),
    theme: L('theme_fa'),
  },
  themes: Object.fromEntries(
    themes.map((t) => [
      t,
      {
        name: fa.theme[t],
        stages: runs[t].stages.map((s) => ({ id: s.id, atMs: s.atMs, label: L(`stages.${s.id}.label_fa`) })),
        screens: runs[t].screens.map((s) => ({ id: s.id, startMs: s.startMs })),
      },
    ]),
  ),
};
const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const css = `
@font-face { font-family: Vazirmatn; src: url("fonts/Vazirmatn.woff2") format("woff2"); font-display: swap; }
:root { color-scheme: dark; --bg: #14161f; --panel: #1e2230; --line: #343a52; --ink: #f2ecdc; --dim: #b4b0c4; --gold: #dcbb67; --teal: #36c2b7; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font-family: Vazirmatn, system-ui, sans-serif; line-height: 1.8; }
header, main, .export { max-inline-size: 1180px; margin-inline: auto; padding: 16px; }
h1 { color: var(--gold); margin: 8px 0; }
h2 { color: var(--teal); border-block-end: 2px solid var(--line); padding-block-end: 6px; margin-block-start: 40px; }
h3 { margin: 0; font-size: 1.1rem; }
.lead { color: var(--dim); margin: 4px 0; }
.warn { color: #f3a542; }
#progress { position: sticky; inset-block-start: 0; background: var(--bg); padding: 6px 0; margin: 0; z-index: 2; color: var(--gold); }
.clips { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-start; }
.clip { margin: 0; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 8px; }
.clip figcaption, .still figcaption { font-size: .85rem; color: var(--dim); text-align: center; }
.clip[data-clip="god"], .clip[data-clip="phone-1"], .clip[data-clip="phone-2"] { inline-size: 200px; }
.clip[data-clip="screen"] { inline-size: min(100%, 520px); }
video { inline-size: 100%; block-size: auto; border-radius: 8px; background: #000; }
.bar { margin: 12px 0; display: flex; gap: 8px; }
.btn { font: inherit; color: var(--bg); background: var(--gold); border: 0; border-radius: 10px; padding: 6px 14px; cursor: pointer; }
.stages { list-style: none; padding: 0; margin: 0; display: grid; gap: 16px; }
.stage { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px; }
.stage-head { display: flex; gap: 10px; align-items: center; }
.num { background: var(--teal); color: var(--bg); border-radius: 999px; min-inline-size: 2rem; text-align: center; font-weight: 700; }
.hint { color: var(--dim); margin: 4px 0 8px; }
.stills { display: flex; flex-wrap: wrap; gap: 10px; }
.still { margin: 0; inline-size: 150px; }
.still:last-child { inline-size: 260px; }
.still img { inline-size: 100%; block-size: auto; border-radius: 8px; border: 1px solid var(--line); display: block; }
.tools { display: flex; gap: 14px; align-items: center; margin: 10px 0 6px; }
.ok { cursor: pointer; }
.ok input { inline-size: 1.2rem; block-size: 1.2rem; vertical-align: middle; accent-color: var(--teal); }
textarea { inline-size: 100%; font: inherit; color: var(--ink); background: var(--bg); border: 1px solid var(--line); border-radius: 8px; padding: 8px; }
.stage:has([data-ok]:checked) { border-color: var(--teal); }
.export textarea { min-block-size: 220px; }
`;

const script = `
(function () {
  var D = JSON.parse(document.getElementById('data').textContent);
  var store = null;
  try { store = window.localStorage; store.setItem(D.key + ':probe', '1'); store.removeItem(D.key + ':probe'); } catch (e) { store = null; }
  if (!store) document.getElementById('nostorage').hidden = false;
  var state = {};
  try { state = store ? JSON.parse(store.getItem(D.key) || '{}') : {}; } catch (e) { state = {}; }
  var fa = function (n) { return Number(n).toLocaleString('fa-IR'); };
  var fill = function (s, v) { return s.replace(/\\{(\\w+)\\}/g, function (_, k) { return v[k] == null ? '' : String(v[k]); }); };
  var save = function () { if (store) { try { store.setItem(D.key, JSON.stringify(state)); } catch (e) { /* full */ } } };
  var cell = function (theme, id) { var k = theme + '/' + id; if (!state[k]) state[k] = { ok: false, note: '' }; return state[k]; };
  var progress = function () {
    var done = 0, total = 0;
    Object.keys(D.themes).forEach(function (t) { D.themes[t].stages.forEach(function (s) { total++; if (cell(t, s.id).ok) done++; }); });
    document.getElementById('progress').textContent = fill(D.strings.progress, { done: fa(done), total: fa(total) });
  };
  document.querySelectorAll('[data-theme-section]').forEach(function (sec) {
    var theme = sec.getAttribute('data-theme-section');
    var videos = Array.prototype.slice.call(sec.querySelectorAll('video'));
    sec.querySelectorAll('[data-stage]').forEach(function (li) {
      var id = li.getAttribute('data-stage');
      var c = cell(theme, id);
      var ok = li.querySelector('[data-ok]'), note = li.querySelector('[data-note]');
      ok.checked = c.ok; note.value = c.note;
      ok.addEventListener('change', function () { cell(theme, id).ok = ok.checked; save(); progress(); });
      note.addEventListener('input', function () { cell(theme, id).note = note.value; save(); });
      li.querySelector('[data-from-here]').addEventListener('click', function () {
        var stage = D.themes[theme].stages.filter(function (s) { return s.id === id; })[0];
        videos.forEach(function (v, i) {
          var start = D.themes[theme].screens[i].startMs;
          v.muted = true;
          v.currentTime = Math.max(0, (stage.atMs - start) / 1000 - 1.5);
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        });
      });
    });
    sec.querySelector('[data-play-all]').addEventListener('click', function () {
      videos.forEach(function (v) { v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); });
    });
    sec.querySelector('[data-pause-all]').addEventListener('click', function () { videos.forEach(function (v) { v.pause(); }); });
  });
  progress();
  var box = document.querySelector('[data-export-text]');
  var build = function () {
    var out = [fill(D.strings.exportTitle, { date: new Date().toLocaleDateString('fa-IR') }), ''];
    var any = false;
    Object.keys(D.themes).forEach(function (t) {
      var lines = [];
      D.themes[t].stages.forEach(function (s) {
        var c = cell(t, s.id), parts = [];
        if (c.ok) parts.push(D.strings.ok);
        if (c.note && c.note.trim()) parts.push(fill(D.strings.note, { note: c.note.trim() }));
        if (parts.length) lines.push(s.label + ': ' + parts.join(' · '));
      });
      if (lines.length) { any = true; out.push(fill(D.strings.theme, { theme: D.themes[t].name })); out = out.concat(lines); out.push(''); }
    });
    if (!any) out.push(D.strings.empty);
    return out.join('\\n');
  };
  document.querySelector('[data-export]').addEventListener('click', function () {
    var text = build();
    box.value = text;
    try {
      var url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      var a = document.createElement('a'); a.href = url; a.download = 'review-notes.txt';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } catch (e) { /* the textarea still holds the text */ }
  });
  var copy = document.querySelector('[data-copy]');
  copy.addEventListener('click', function () {
    box.select();
    try { document.execCommand('copy'); copy.textContent = D.strings.copied; setTimeout(function () { copy.textContent = D.strings.copy; }, 1500); } catch (e) { /* manual copy */ }
  });
})();
`;

const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(L('title_fa'))}</title>
<style>${css}</style>
</head>
<body>
<header>
  <h1>${esc(L('title_fa'))}</h1>
  <p class="lead">${esc(fill(L('intro_fa'), { date: dateOf(startedAt) }))}</p>
  <p class="lead">${esc(L('howto_fa'))}</p>
  <p class="lead">${esc(L('limits_fa'))}</p>
  <p class="warn" id="nostorage" hidden>${esc(L('noStorage_fa'))}</p>
  <p id="progress"></p>
</header>
<main>
${themes.map(section).join('\n')}
</main>
<section class="export">
  <h2>${esc(L('export_fa'))}</h2>
  <p class="lead">${esc(L('exportHint_fa'))}</p>
  <p><button type="button" class="btn" data-export>${esc(L('export_fa'))}</button> <button type="button" class="btn" data-copy>${esc(L('copy_fa'))}</button></p>
  <textarea data-export-text readonly rows="12"></textarea>
</section>
<script type="application/json" id="data">${json}</script>
<script>${script}</script>
</body>
</html>
`;
writeFileSync(path.join(OUT, 'index.html'), html);
console.log(`review page: ${path.join(OUT, 'index.html')} (${themes.join(', ')})`);

const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('pip:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('pip:' + k, JSON.stringify(v)); } catch {} } };
// everything remembered about this player. dt holds when each draft was last changed.
const KEYS = { done: {}, drafts: {}, dt: {}, stats: {}, review: {}, days: {}, earned: {}, best: 0, name: '', place: 0 };
const S = Object.fromEntries(Object.entries(KEYS).map(([k, d]) => [k, store.get(k, d)]));
let saved = () => {}; // set by extras.js to copy progress elsewhere
const save = (...ks) => { ks.forEach(k => store.set(k, S[k])); window.claude?.hot?.snapshot(() => ({ S })); saved(); };
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const web = !window.claude && top === self; // the hosted website or a store app, not the copy inside Claude
let cur = null, running = false, py = false, pyFailed = false, hinted = 0;
const flat = GAMES.flatMap(g => g.levels.map((l, i) => ({ g, l, i, id: g.id + '-' + (i + 1), key: g.id + '-' + (i + 1) })));
// The route through the lessons: the basics, then every game's beginner levels, then intermediate, then advanced.
const core = TIERS.flatMap((_, k) => flat.filter(x => x.g.core && x.l.tier === k)), CORE = GAMES.filter(g => g.core), basics = flat.filter(x => x.g.basics), path = [...basics, ...core];
// Anyone who has solved a game level or been placed higher by the quiz can skip the basics.
const nextUp = () => { const past = S.place || core.some(x => S.done[x.id]), open = (past ? core : path).filter(x => !S.done[x.id]); return open.find(x => x.g.basics || x.l.tier >= S.place) || open[0]; };

// ---- home ----
const BASICS_ART = `<svg viewBox="0 0 640 340" font-family="JetBrains Mono,monospace" font-weight="700" role="img" aria-label="Pip saying hello"><rect width="640" height="340" fill="#ff7ac0"/><path d="M0 270C160 236 420 300 640 258V340H0Z" fill="#6d3fa0"/><g fill="none" stroke-linecap="round">${body('M40 300C150 330 150 230 230 236S300 306 380 292 400 196 440 190', 48)}</g><g transform="translate(456 186) rotate(-6) scale(1.5)">${HEAD}</g><rect x="60" y="48" width="330" height="104" rx="20" fill="#1d1233"/><path d="M340 148l62 26-22-52Z" fill="#1d1233"/><text x="92" y="111" font-size="31" fill="#fbf3e2">print(<tspan fill="#ffc56b">"Hello!"</tspan>)</text></svg>`;
$('heroart').innerHTML = `<rect width="1200" height="430" fill="var(--top)"/><circle cx="850" cy="235" r="150" fill="#f0433a"/><path d="M0 250C140 190 260 196 380 250ZM1000 250C1060 214 1140 206 1200 212V250Z" fill="#c9562e"/><rect y="250" width="1200" height="110" fill="#6d3fa0"/><path d="M730 268h240M760 288h180M790 308h120M820 328h60" stroke="#ff8a5c" stroke-width="9" stroke-linecap="round"/><path d="M0 342C260 310 520 356 760 336S1080 322 1200 340V430H0Z" fill="#ffe3a1"/><path d="M0 398C300 372 640 420 1200 384V430H0Z" fill="#f6cc74"/>
<path d="M0 18Q600 170 1200 18" stroke="var(--wire)" stroke-width="5" fill="none"/>${[...Array(11)].map((_, i) => { const t = (i + .5) / 11, x = 1200 * t, y = 18 + 304 * t * (1 - t); return `<g transform="translate(${x} ${y})"><path d="M0 0V12" stroke="var(--wire)" stroke-width="4"/><path d="M-11 10H11V17H-11ZM-11 57H11V64H-11Z" fill="var(--wire)"/><rect x="-27" y="16" width="54" height="42" rx="20" fill="${['#f0433a', '#2f6fed', '#ff7ac0', '#fff4dc'][i % 4]}"/><path d="M12 17C22 28 22 46 12 57 32 56 32 18 12 17Z" fill="#00000026"/></g>`; }).join('')}
<path d="M250 392C380 372 700 400 810 384" stroke="#d9a548" stroke-width="22" fill="none" stroke-linecap="round" opacity=".6"/>
<g fill="none" stroke-linecap="round">${body('M300 380C380 390 400 250 480 250S560 384 640 384 690 220 750 214', 62)}</g><g transform="translate(766 204) rotate(-8) scale(1.8)">${HEAD}</g>${fruitArt(0, 400, 392, 1.5)}${fruitArt(1, 548, 396, 1.4)}${fruitArt(2, 800, 388, 1.5)}`;
function home() {
  const next = nextUp(), begun = Object.keys(S.done).length || S.place;
  $('start').textContent = !begun ? 'Start the first level' : next ? 'Continue: ' + next.l.t : 'Play again'; $('start').href = '#' + (next || path[0]).id;
  $('find').hidden = !!begun;
  $('games').innerHTML = basics.slice(0, 1).map(({ g }) => `<section class="game"><div class="pic" id="pic-basics">${BASICS_ART}</div><div><h2>${g.title}</h2><p>${g.blurb} <b>${g.skill}.</b></p><div class="dots">${links(g)}</div></div></section>`).join('') + CORE.map(g => `<section class="game"><div class="pic" id="pic-${g.id}"></div><div><h2>${g.title}</h2><p>${g.blurb} <b>${g.skill}.</b></p>${dots(g)}</div></section>`).join('');
  CORE.forEach((g, i) => STAGES[g.id]($('pic-' + g.id), g.levels[[3, 0, 2][i]].cases[0]));
  // show the lanterns lit on the front page
  const row = CORE[2].levels[2].cases[0], show = STAGES.lights($('pic-lights'), row); row.row.forEach((col, i) => show({ k: 'light', i, col, ok: true }));
  document.querySelectorAll('.pic svg').forEach(s => s.setAttribute('preserveAspectRatio', s.closest('#pic-trail') ? 'xMidYMin slice' : 'xMidYMid slice'));
  homeExtras();
}
// Each difficulty folds away until the player reaches it. Tapping its name opens it at any time.
const dots = g => {
  const left = TIERS.map((_, k) => g.levels.filter((l, i) => l.tier === k && !S.done[g.id + '-' + (i + 1)]).length), now = left.findIndex((n, k) => n && k >= S.place);
  return TIERS.map((t, k) => { const all = g.levels.filter(l => l.tier === k).length; return `<details class="tier" ${k === now ? 'open' : ''}><summary><b>${t}</b><span>${all - left[k]} of ${all}</span></summary><div class="dots">${links(g, k)}</div></details>`; }).join('');
};
const nav = x => {
  const { g, l } = x, own = flat.some(f => f.id === x.id) && !x.review && !l.free;
  $('bartitle').textContent = !own ? (x.review ? 'Smart review' : g.title) : g.title + (g.core || g.id === 'bugs' ? ' · ' + TIERS[l.tier] : ''); $('dots').innerHTML = own ? links(g, l.tier) : ''; $('dots').hidden = !own;
  const on = $('dots').querySelector('[aria-current]'); if (on) $('dots').scrollLeft = on.offsetLeft - $('dots').clientWidth / 2 + on.offsetWidth / 2;
};
// shows a value the way Python would write it
const py2 = v => Array.isArray(v) ? '[' + v.map(py2).join(', ') + ']' : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => py2(k) + ': ' + py2(x)).join(', ') + '}' : typeof v === 'string' ? '"' + v + '"' : v === true ? 'True' : v === false ? 'False' : String(v);
const worldOf = x => x.l.world || x.g.id;
const label = (l, i) => l.cases[i].who || (worldOf(cur) === 'trail' ? 'Path ' : 'Round ') + (i + 1);
function given(l) {
  const has = l.tier > 0 && l.cases.some(c => c.vars); $('given').hidden = !has; if (!has) return;
  $('given').innerHTML = '<summary>Values your code is given</summary>' + l.cases.map((c, i) => `<p>${l.cases.length > 1 ? label(l, i) : ''}</p><pre>${esc(Object.entries(c.vars).map(([k, v]) => k + ' = ' + py2(v)).join('\n'))}</pre>`).join('');
}
const links = (g, tier) => g.levels.map((l, i) => { if (l.tier !== tier) return ''; const id = g.id + '-' + (i + 1); return `<a href="#${id}" class="${S.done[id] ? 'done' : ''}" ${cur && cur.id === id ? 'aria-current="page"' : ''} aria-label="Level ${i + 1}: ${l.t}${S.done[id] ? ', done' : ''}">${i + 1}</a>`; }).join('');

// ---- editor ----
const code = $('code');
const KW = /^(for|while|if|elif|else|def|in|return|and|or|not|while|break|True|False|None|import)$/;
const hilite = src => src.replace(/(#.*)|([fF]?(["'])(?:\\.|(?!\3)[^\\\n])*\3?)|(\b\d+\b)|(\b[A-Za-z_]\w*\b)|([\s\S])/g, (m, c, s, q, n, w) => c ? `<span class="c">${esc(m)}</span>` : s ? `<span class="s">${esc(m)}</span>` : n ? `<span class="n">${m}</span>` : w && KW.test(w) ? `<span class="k">${m}</span>` : esc(m));
function paint() {
  // one block per line, so a long line can wrap and still have a single number beside it
  $('hl').innerHTML = code.value.split('\n').map(l => `<div class="ln">${hilite(l) || '<br>'}</div>`).join('');
}
function mark(line, bad) { const l = $('hl').children; for (const x of l) x.classList.remove('on', 'bad'); if (line && l[line - 1]) l[line - 1].classList.add(bad ? 'bad' : 'on'); }
// keeps the line being typed clear of the bars at the top and bottom
function follow() {
  if (document.activeElement !== code) return; const l = $('hl').children[code.value.slice(0, code.selectionStart).split('\n').length - 1]; if (!l) return;
  const r = l.getBoundingClientRect(), dock = $('dock').getBoundingClientRect(), floor = getComputedStyle($('dock')).position === 'fixed' ? dock.top : innerHeight, top = $('goal').getBoundingClientRect().bottom;
  if (r.bottom > floor - 8) scrollBy(0, r.bottom - floor + 8); else if (r.top < top && getComputedStyle($('goal')).position === 'sticky') scrollBy(0, r.top - top - 8);
}
function insert(t) { code.focus(); if (!document.execCommand('insertText', false, t)) { code.setRangeText(t, code.selectionStart, code.selectionEnd, 'end'); changed(); } }
function changed() {
  // phones swap in curly quotes, long dashes, and a full stop for two spaces: undo all three
  const fix = code.value.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '--').replace(/^( *)\. /gm, '$1  ').replace(/\t/g, '    ').replace(/\u00a0/g, ' ');
  if (fix !== code.value) { const p = code.selectionStart + fix.length - code.value.length; code.value = fix; code.setSelectionRange(p, p); }
  S.drafts[cur.key] = code.value; S.dt[cur.key] = Date.now(); save('drafts', 'dt'); closeWatch(); mark(0); paint(); follow();
}
code.addEventListener('input', changed);
if (window.visualViewport) visualViewport.addEventListener('resize', () => setTimeout(follow, 60));
let tabOut = false;
code.addEventListener('keydown', e => {
  const a = code.selectionStart, b = code.selectionEnd, before = code.value.slice(code.value.lastIndexOf('\n', a - 1) + 1, a);
  if (e.key === 'Escape') { tabOut = true; return; }
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (!running) run(); }
  else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); insert('\n' + before.match(/^ */)[0] + (/:\s*$/.test(before) ? '    ' : '')); }
  else if (e.key === 'Tab' && !e.shiftKey && !tabOut) { e.preventDefault(); insert('    '); }
  else if (e.key === 'Backspace' && a === b && /^( {4})+$/.test(before)) { e.preventDefault(); code.setSelectionRange(a - 4, a); if (!document.execCommand('delete')) { code.setRangeText('', a - 4, a, 'end'); changed(); } }
  tabOut = false;
});
$('keys').addEventListener('pointerdown', e => e.preventDefault()); // keep the keyboard as it is
$('keys').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'kout') {
    const v = code.value, a = code.selectionStart, s = v.lastIndexOf('\n', a - 1) + 1, n = Math.min(4, v.slice(s).match(/^ */)[0].length);
    if (n) { code.setRangeText('', s, s + n, 'preserve'); changed(); } return;
  }
  let t = b.dataset.t; const v = code.value, a = code.selectionStart, s = v.lastIndexOf('\n', a - 1) + 1, line = v.slice(s, a);
  // whole commands go on a line of their own, matching the indent above
  if (b.dataset.line && line.trim()) {
    const e2 = v.indexOf('\n', a), end = e2 < 0 ? v.length : e2; code.setSelectionRange(end, end);
    const l = v.slice(s, end); t = '\n' + l.match(/^ */)[0] + (/:\s*$/.test(l) ? '    ' : '') + t;
  }
  insert(t);
});

// ---- play ----
function open(x) {
  runId++; running = false; typed = null; cur = x; hinted = 0; const { g, l, i } = x, world = worldOf(x);
  $('ttl').textContent = l.t; $('teach').innerHTML = l.teach; $('goal').innerHTML = l.goal; $('goal').hidden = !l.goal; nav(x); given(l);
  // later steps of a project carry on from the player's own code
  offerUndo(null);
  const prev = g.coll && i > 0 && g.id + '-' + i, mine = prev && S.done[prev] && S.drafts[prev];
  code.value = S.drafts[x.key] ?? (mine || l.start); code.setSelectionRange(code.value.length, code.value.length);
  $('keys').innerHTML = l.tools.map(t => `<button data-t="${esc(t)}" ${/^[A-Za-z].*[:)]$/.test(t) || / \+?= /.test(t) ? 'data-line="1"' : ''}>${esc(t)}</button>`).join('') + `<button data-t="    ">Indent</button><button id="kout">Outdent</button>` + ['(', ')', ':', '"', '='].map(t => `<button data-t="${esc(t)}">${esc(t)}</button>`).join('');
  $('msg').hidden = $('help').hidden = $('watch').hidden = true; $('hint').textContent = 'Hint'; $('hint').hidden = !l.hint; $('cap').textContent = ''; mark(0); paint(); button(); last = null;
  $('stage').className = g.con ? 'con' : '';
  if (g.con) $('stage').innerHTML = `<pre id="conout" aria-live="polite">${l.free ? 'Press Run to start your program.' : 'Press Run to try it. Then I’ll check it with a few examples.'}</pre><form id="conin" hidden><input id="conval" aria-label="Type your answer" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><button>Enter</button></form>`;
  else STAGES[world]($('stage'), l.cases[0]);
  $('keys').scrollLeft = 0; openExtras(x);
}
let last = null, typed = null; // the latest run, and what to do when the player answers input()
function button() {
  $('run').disabled = !py && !pyFailed; $('step').disabled = !py; $('run').textContent = py ? (running ? 'Stop' : 'Run') : pyFailed ? 'Try again' : 'Loading Python…';
  // once a level is solved, Next is the main thing to do
  $('run').classList.toggle('alt', !running && !$('msg').hidden && $('msg').className === 'win');
}
const NOPY = '<strong>Python didn’t load.</strong> Check your connection, then try again.';
function pyReady(ok) {
  py = ok; pyFailed = !ok; button();
  if (!ok && cur) say('bad', `<p>${NOPY}</p>`); if (ok && cur && $('msg').textContent.startsWith('Python didn’t load')) $('msg').hidden = true;
  dispatchEvent(new Event('pystate'));
}
function retryPy() { pyFailed = false; button(); $('msg').hidden = true; loadPy(); }
function say(cls, html) { const m = $('msg'); m.className = cls; m.innerHTML = html; m.hidden = false; button(); }
function toStage() { const t = $('stage').getBoundingClientRect().top; if (t < 0 || t > innerHeight * .5) $('stage').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); }
function stop() { runId++; running = false; if (typed) { typed(null); typed = null; } if ($('conin')) $('conin').hidden = true; mark(0); $('cap').textContent = 'Stopped.'; button(); }
async function run() {
  if (pyFailed) return retryPy();
  if (!py) return;
  if (running) return stop();
  $('undo').hidden = true;
  const id = ++runId, { g, l } = cur, src = code.value, lines = src.split('\n');
  code.blur(); closeWatch(); running = true; button(); $('msg').hidden = true; button(); $('cap').textContent = ''; mark(0); toStage();
  if (g.con) return runCon(id, src);
  const world = worldOf(cur), r = runLevel(world, l, src);
  for (let i = 0; i < r.runs.length; i++) {
    const play = STAGES[world]($('stage'), l.cases[i]), many = l.cases.length > 1 ? label(l, i) + '. ' : '';
    pace = Math.min(1, Math.max(.4, 24 / r.runs[i].ev.length)); $('cap').textContent = many; await wait(i || many ? 450 : 200); if (id !== runId) return;
    for (const e of r.runs[i].ev) { mark(e.line); $('cap').innerHTML = `${many}Line ${e.line}: <code>${esc((lines[e.line - 1] || '').trim())}</code>`; await play(e, id); if (id !== runId) return; }
    await play({ k: 'mood', ok: !r.runs[i].bad }, id); if (id !== runId) return;
  }
  // step through the round that failed, or the first one
  const k = r.bad && r.runs[r.runs.length - 1].bad ? r.runs.length - 1 : 0;
  last = { src, trace: r.runs[k].trace, ev: r.runs[k].ev, out: [r.runs[k].out], c: l.cases[k], name: l.cases.length > 1 ? label(l, k) : '' };
  finish(r.bad, r.runs.map(x => x.out).join(''));
}
// Console programs run for real first, with the player typing. Then the level's own examples check them.
async function runCon(id, src) {
  const { l } = cur, out = $('conout'), form = $('conin'), val = $('conval'); out.textContent = '';
  const put = s => { if (id === runId) { out.textContent += s; out.scrollTop = out.scrollHeight; } };
  const ask = p => new Promise(res => {
    put(p); form.hidden = false; val.value = ''; val.focus(); typed = res;
    form.onsubmit = e => { e.preventDefault(); const v = val.value; form.hidden = true; typed = null; put(v + '\n'); res(v); };
  });
  const r = await runConsole(src, ask, put, () => id === runId);
  if (id !== runId) return;
  form.hidden = true; last = { src, trace: r.trace, ev: [], out: r.parts, con: true, name: '' };
  if (l.share && S.done[cur.id] && !r.bad) { running = false; button(); mark(0); $('cap').textContent = 'Finished. You’ve solved this one, so it’s your game now and I’ve stopped checking it.'; return; }
  if (r.bad || l.free) { if (r.bad) return finish(r.bad, ''); running = false; button(); $('cap').textContent = 'Finished.'; return; }
  $('cap').textContent = 'Checking…'; const bad = await checkConsole(l, src); if (id === runId) finish(bad, '');
}
function finish(bad, out) {
  mark(0); $('cap').textContent = ''; running = false; button(); last.bad = bad;
  const { g, l } = cur, printed = out ? `<pre id="out">Printed:\n${esc(out)}</pre>` : '', st = S.stats[cur.id] ||= { f: 0, h: 0 };
  if (bad) {
    st.f++; save('stats'); if (bad.line) mark(bad.line, true);
    say('bad', `<p>${bad.line ? `<strong>Line ${bad.line}.</strong> ` : ''}${bad.msg}</p>${bad.raw ? `<details><summary>What Python said</summary><code>${esc(bad.raw)}</code></details>` : ''}${printed}`);
  } else {
    const route = path.includes(cur) ? path : flat, n = cur.next ? cur.next() : route[route.indexOf(cur) + 1], end = !n || n.g !== g, up = route === path && n && n.l.tier > l.tier, first = !Object.keys(S.done).length;
    const note = solved(cur, st); S.done[cur.id] = 1; save('done', 'stats'); nav(cur);
    const more = !end || route === path ? n : null;
    say('win', `<p><strong>Solved.</strong> ${note || (up && !g.basics ? `That’s every ${TIERS[l.tier].toLowerCase()} level finished. The ${TIERS[n.l.tier].toLowerCase()} ones give you less help.` : end ? (g.core ? `That’s ${n ? `the ${TIERS[l.tier].toLowerCase()} part of ` : ''}${g.title} finished.` : `That’s ${g.title} finished.`) + (g.basics ? ' You can already write a small program.' : '') : 'Your code did exactly what was asked.')}${l.share ? ' It’s your game now, so change whatever you like.' : ''}</p>${first ? keepNote() : ''}${printed}<button id="next">${more ? (end ? `Next: ${more.g.title}, ${more.l.t}` : 'Next: ' + more.l.t) : 'Back to ' + nameOf(parentOf(here())).toLowerCase()}</button>`);
    $('next').onclick = () => go(more ? more.id : parentOf(here()));
  }
  $('msg').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' });
}
$('run').onclick = run;
$('hint').onclick = () => {
  const h = $('help'), l = cur.l, all = [].concat(l.hint); hinted = Math.min(all.length + 1, hinted + 1); h.hidden = false;
  const answer = hinted > all.length;
  if (answer) { (S.stats[cur.id] ||= { f: 0, h: 0 }).h = 1; save('stats'); }
  h.innerHTML = all.slice(0, hinted).map(t => `<p>${t}</p>`).join('') + (answer ? `<pre>${esc(l.sol)}</pre><button id="use">Put this in my code</button>` : '');
  $('hint').textContent = hinted < all.length ? 'Next hint' : 'Show answer';
  h.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' });
  if (answer) $('use').onclick = () => { replaceCode(l.sol, 'The answer replaced your code.'); h.hidden = true; };
};
$('reset').onclick = () => { const was = code.value; delete S.drafts[cur.key]; S.dt[cur.key] = Date.now(); save('drafts', 'dt'); open(cur); if (was !== code.value) offerUndo(was, 'Your code was cleared.'); };
// Whenever a button replaces what's in the editor, the old code stays one tap away until the player leaves the level.
// The message steps aside after a while or when the code runs, and Undo moves to the menu.
let undoCode = null, undoTimer = 0;
function offerUndo(was, why) { undoCode = was; $('undo').hidden = $('undo2').hidden = was === null; clearTimeout(undoTimer); if (was !== null) { $('undowhy').textContent = why; undoTimer = setTimeout(() => { $('undo').hidden = true; }, 10000); } }
function replaceCode(text, why) { const was = code.value; if (was === text) return; code.value = text; changed(); offerUndo(was, why); }
$('undobtn').onclick = $('undo2').onclick = () => { const back = undoCode; if (running) stop(); offerUndo(null); code.value = back; changed(); code.setSelectionRange(back.length, back.length); };

// ---- watch it run ----
let at = 0;
function closeWatch() { if ($('watch').hidden) return; $('watch').hidden = true; mark(0); }
async function watch() {
  if (running) return;
  if (!last || last.src !== code.value) { if (cur.g.con) { await run(); if (!last || running) return; } else {
    const r = runLevel(worldOf(cur), cur.l, code.value), k = r.bad && r.runs[r.runs.length - 1].bad ? r.runs.length - 1 : 0;
    last = { src: code.value, trace: r.runs[k].trace, ev: r.runs[k].ev, out: [r.runs[k].out], c: cur.l.cases[k], name: cur.l.cases.length > 1 ? label(cur.l, k) : '', bad: r.bad }; } }
  if (last.trace.length < 2) return finish(last.bad || { line: null, msg: 'There’s nothing to step through yet. Write a line of code first.' }, '');
  runId++; $('msg').hidden = true; $('watch').hidden = false; $('wrange').max = last.trace.length - 1; $('wname').textContent = last.name; toStage(); showStep(0);
}
function showStep(n) {
  at = Math.max(0, Math.min(last.trace.length - 1, n)); const t = last.trace[at], before = at ? new Map(last.trace[at - 1].vars) : new Map(), lines = last.src.split('\n');
  mark(t.line); $('wrange').value = at; $('wback').disabled = !at; $('wnext').disabled = at === last.trace.length - 1;
  $('wline').innerHTML = t.line ? `Step ${at + 1} of ${last.trace.length - 1}. Next, Python runs line ${t.line}: <code>${esc((lines[t.line - 1] || '').trim())}</code>` : 'The program has ended.' + (last.bad && last.bad.msg ? ' ' + last.bad.msg : '');
  $('wvars').innerHTML = t.vars.length ? t.vars.map(([k, v]) => `<div class="${at && before.get(k) !== v ? 'new' : ''}"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('') : '<p>No variables yet.</p>';
  $('wfn').hidden = !/^\s*def /m.test(last.src);
  if (last.con) $('conout').textContent = last.out.slice(0, t.outs).join('');
  else { const play = STAGES[worldOf(cur)]($('stage'), last.c); instant = true; for (const e of last.ev.slice(0, t.evs)) play(e, runId); instant = false; }
}
$('step').onclick = watch; $('wback').onclick = () => showStep(at - 1); $('wnext').onclick = () => showStep(at + 1); $('wrange').oninput = e => showStep(+e.target.value); $('wclose').onclick = closeWatch;

function route(h) {
  const x = special(h) || flat.find(f => f.id === h), page = !x && Object.hasOwn(PAGES, h) && PAGES[h];
  if (typed) stop();
  $('home').hidden = !!x || !!page; $('play').hidden = !x; $('page').hidden = !page;
  if (x) return open(x);
  runId++; running = false; cur = null; $('undo').hidden = true; if (page) page($('pagebody')); else home();
}

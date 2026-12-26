const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('pip:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('pip:' + k, JSON.stringify(v)); } catch {} } };
let done = store.get('done', {}), drafts = store.get('drafts', {}), cur = null, running = false, py = false, hinted = 0;
const flat = GAMES.flatMap(g => g.levels.map((l, i) => ({ g, l, i, id: g.id + '-' + (i + 1) })));

// ---- home ----
$('heroart').innerHTML = `<rect width="1200" height="430" fill="#ffc22e"/><circle cx="850" cy="235" r="150" fill="#f0433a"/><path d="M0 250C140 190 260 196 380 250ZM1000 250C1060 214 1140 206 1200 212V250Z" fill="#c9562e"/><rect y="250" width="1200" height="110" fill="#6d3fa0"/><path d="M730 268h240M760 288h180M790 308h120M820 328h60" stroke="#ff8a5c" stroke-width="9" stroke-linecap="round"/><path d="M0 342C260 310 520 356 760 336S1080 322 1200 340V430H0Z" fill="#ffe3a1"/><path d="M0 398C300 372 640 420 1200 384V430H0Z" fill="#f6cc74"/>
<path d="M0 18Q600 170 1200 18" stroke="#1d1233" stroke-width="5" fill="none"/>${[...Array(11)].map((_, i) => { const t = (i + .5) / 11, x = 1200 * t, y = 18 + 304 * t * (1 - t); return `<g transform="translate(${x} ${y})"><path d="M0 0V12" stroke="#1d1233" stroke-width="4"/><path d="M-11 10H11V17H-11ZM-11 57H11V64H-11Z" fill="#1d1233"/><rect x="-27" y="16" width="54" height="42" rx="20" fill="${['#f0433a', '#2f6fed', '#ff7ac0', '#fff4dc'][i % 4]}"/><path d="M12 17C22 28 22 46 12 57 32 56 32 18 12 17Z" fill="#00000026"/></g>`; }).join('')}
<path d="M250 392C380 372 700 400 810 384" stroke="#d9a548" stroke-width="22" fill="none" stroke-linecap="round" opacity=".6"/>
<g fill="none" stroke-linecap="round">${body('M300 380C380 390 400 250 480 250S560 384 640 384 690 220 750 214', 62)}</g><g transform="translate(766 204) rotate(-8) scale(1.8)">${HEAD}</g>${fruitArt(0, 400, 392, 1.5)}${fruitArt(1, 548, 396, 1.4)}${fruitArt(2, 800, 388, 1.5)}`;
function home() {
  const next = flat.find(x => !done[x.id]);
  $('start').textContent = !Object.keys(done).length ? 'Start the first level' : next ? 'Continue: ' + next.l.t : 'Play again'; $('start').href = '#' + (next || flat[0]).id;
  $('games').innerHTML = GAMES.map(g => `<section class="game"><div class="pic" id="pic-${g.id}"></div><div><h2>${g.title}</h2><p>${g.blurb} <b>${g.skill}.</b></p>${dots(g)}</div></section>`).join('');
  GAMES.forEach((g, i) => STAGES[g.id]($('pic-' + g.id), g.levels[[3, 0, 2][i]].cases[0]));
  // show the lanterns lit on the front page
  const row = GAMES[2].levels[2].cases[0], show = STAGES.lights($('pic-lights'), row); row.row.forEach((col, i) => show({ k: 'light', i, col, ok: true }));
}
const dots = g => TIERS.map((t, k) => `<h3>${t}</h3><div class="dots">${links(g, k)}</div>`).join('');
const nav = ({ g, l }) => { $('tier').textContent = TIERS[l.tier]; $('dots').innerHTML = links(g, l.tier); };
// shows a value the way Python would write it
const py2 = v => Array.isArray(v) ? '[' + v.map(py2).join(', ') + ']' : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => py2(k) + ': ' + py2(x)).join(', ') + '}' : typeof v === 'string' ? '"' + v + '"' : v === true ? 'True' : v === false ? 'False' : String(v);
const label = (l, i) => l.cases[i].who || (cur.g.id === 'trail' ? 'Path ' : 'Round ') + (i + 1);
function given(l) {
  const has = l.tier > 0 && l.cases.some(c => c.vars); $('given').hidden = !has; if (!has) return;
  $('given').innerHTML = '<summary>Values your code is given</summary>' + l.cases.map((c, i) => `<p>${l.cases.length > 1 ? label(l, i) : ''}</p><pre>${esc(Object.entries(c.vars).map(([k, v]) => k + ' = ' + py2(v)).join('\n'))}</pre>`).join('');
}
const links = (g, tier) => g.levels.map((l, i) => { if (l.tier !== tier) return ''; const id = g.id + '-' + (i + 1); return `<a href="#${id}" class="${done[id] ? 'done' : ''}" ${cur && cur.id === id ? 'aria-current="page"' : ''} aria-label="Level ${i + 1}: ${l.t}${done[id] ? ', done' : ''}">${i + 1}</a>`; }).join('');

// ---- editor ----
const code = $('code');
const KW = /^(for|while|if|elif|else|def|in|return|and|or|not|True|False|None|import)$/;
function paint() {
  const src = code.value;
  $('hl').innerHTML = src.replace(/(#.*)|([fF]?(["'])(?:\\.|(?!\3)[^\\\n])*\3?)|(\b\d+\b)|(\b[A-Za-z_]\w*\b)|([\s\S])/g, (m, c, s, q, n, w) => c ? `<span class="c">${esc(m)}</span>` : s ? `<span class="s">${esc(m)}</span>` : n ? `<span class="n">${m}</span>` : w && KW.test(w) ? `<span class="k">${m}</span>` : esc(m)) + '\n';
  $('nums').textContent = src.split('\n').map((_, i) => i + 1).join('\n');
}
function mark(line, bad) { const m = $('mark'); m.style.display = line ? 'block' : 'none'; m.className = bad ? 'bad' : ''; m.style.top = 12 + (line - 1) * 26 + 'px'; }
function insert(t) { code.focus(); if (!document.execCommand('insertText', false, t)) { code.setRangeText(t, code.selectionStart, code.selectionEnd, 'end'); changed(); } }
function changed() {
  // phones swap in curly quotes, long dashes, and a full stop for two spaces: undo all three
  const fix = code.value.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '--').replace(/^( *)\. /gm, '$1  ').replace(/\t/g, '    ').replace(/\u00a0/g, ' ');
  if (fix !== code.value) { const p = code.selectionStart + fix.length - code.value.length; code.value = fix; code.setSelectionRange(p, p); }
  drafts[cur.id] = code.value; store.set('drafts', drafts); mark(0); paint();
  window.claude?.hot?.snapshot(() => ({ drafts, done }));
}
code.addEventListener('input', changed);
let tabOut = false;
code.addEventListener('keydown', e => {
  const a = code.selectionStart, b = code.selectionEnd, before = code.value.slice(code.value.lastIndexOf('\n', a - 1) + 1, a);
  if (e.key === 'Escape') { tabOut = true; return; }
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(); }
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
  runId++; running = false; cur = x; hinted = 0; const { g, l, i } = x;
  $('ttl').textContent = l.t; $('teach').innerHTML = l.teach; $('goal').innerHTML = l.goal; nav(x); given(l);
  code.value = drafts[x.id] ?? l.start; code.setSelectionRange(code.value.length, code.value.length);
  $('keys').innerHTML = l.tools.map(t => `<button data-t="${esc(t)}" ${/^\w.*[:)]$/.test(t) ? 'data-line="1"' : ''}>${esc(t)}</button>`).join('') + `<button data-t="    ">Indent</button><button id="kout">Outdent</button>` + ['(', ')', ':', '"', '='].map(t => `<button data-t="${esc(t)}">${esc(t)}</button>`).join('');
  $('msg').hidden = $('help').hidden = true; $('hint').textContent = 'Hint'; $('cap').textContent = ''; mark(0); paint(); button();
  STAGES[g.id]($('stage'), l.cases[0]); scrollTo(0, 0);
}
function button() { $('run').disabled = !py; $('run').textContent = !py ? 'Loading Python…' : running ? 'Stop' : 'Run'; }
function pyReady(ok) { py = ok; button(); if (!ok) $('run').textContent = 'Python didn’t load. Refresh to retry'; }
function say(cls, html) { const m = $('msg'); m.className = cls; m.innerHTML = html; m.hidden = false; }
async function run() {
  if (!py) return;
  if (running) { runId++; running = false; mark(0); $('cap').textContent = 'Stopped.'; return button(); }
  const id = ++runId, { g, l } = cur, src = code.value, lines = src.split('\n');
  code.blur(); running = true; button(); $('msg').hidden = true; mark(0);
  const r = runLevel(g.id, l, src), box = $('stage'), top = box.getBoundingClientRect().top;
  if (top < 0 || top > innerHeight * .5) $('stage').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  for (let i = 0; i < r.runs.length; i++) {
    const play = STAGES[g.id]($('stage'), l.cases[i]), many = l.cases.length > 1 ? label(l, i) + '. ' : '';
    pace = Math.min(1, Math.max(.4, 24 / r.runs[i].ev.length)); $('cap').textContent = many; await wait(i || many ? 450 : 200); if (id !== runId) return;
    for (const e of r.runs[i].ev) { mark(e.line); $('cap').innerHTML = `${many}Line ${e.line}: <code>${esc((lines[e.line - 1] || '').trim())}</code>`; await play(e, id); if (id !== runId) return; }
    await play({ k: 'mood', ok: !r.runs[i].bad }, id); if (id !== runId) return;
  }
  mark(0); $('cap').textContent = ''; running = false; button();
  const out = r.runs.map(x => x.out).join(''), printed = out ? `<pre id="out">Printed:\n${esc(out)}</pre>` : '';
  if (r.bad) {
    if (r.bad.line) mark(r.bad.line, true);
    say('bad', `<p>${r.bad.line ? `<strong>Line ${r.bad.line}.</strong> ` : ''}${r.bad.msg}</p>${r.bad.raw ? `<details><summary>What Python said</summary><code>${esc(r.bad.raw)}</code></details>` : ''}${printed}`);
  } else {
    done[cur.id] = 1; store.set('done', done); nav(cur);
    const n = flat[flat.indexOf(cur) + 1], last = n && n.g !== g, up = n && !last && n.l.tier > l.tier;
    say('win', `<p><strong>Solved.</strong> ${last || !n ? `That’s ${g.title} finished. You’ve learned: ${g.skill.toLowerCase()}.` : up ? `That’s every ${TIERS[l.tier].toLowerCase()} level in ${g.title}. The ${TIERS[n.l.tier].toLowerCase()} ones give you less help.` : 'Your code did exactly what was asked.'}</p>${printed}<button id="next">${!n ? 'Back to all games' : last ? 'Next game: ' + n.g.title : 'Next: ' + n.l.t}</button>`);
    $('next').onclick = () => location.hash = n ? n.id : 'home';
  }
  $('msg').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' });
}
$('run').onclick = run;
$('hint').onclick = () => {
  const h = $('help'), l = cur.l, all = [].concat(l.hint); hinted = Math.min(all.length + 1, hinted + 1); h.hidden = false;
  const answer = hinted > all.length;
  h.innerHTML = all.slice(0, hinted).map(t => `<p>${t}</p>`).join('') + (answer ? `<pre>${esc(l.sol)}</pre><button id="use">Put this in my code</button>` : '');
  $('hint').textContent = hinted < all.length ? 'Next hint' : 'Show answer';
  if (answer) $('use').onclick = () => { code.value = l.sol; changed(); h.hidden = true; };
};
$('reset').onclick = () => { delete drafts[cur.id]; store.set('drafts', drafts); open(cur); };

function route() {
  const x = flat.find(f => '#' + f.id === location.hash);
  $('home').hidden = !!x; $('play').hidden = !x;
  if (x) open(x); else { runId++; running = false; cur = null; home(); scrollTo(0, 0); }
}
addEventListener('hashchange', route);
const boot = d => { if (d && d.drafts) { drafts = { ...drafts, ...d.drafts }; done = { ...done, ...d.done }; } route(); };
route(); window.claude?.hot?.ready?.(boot);

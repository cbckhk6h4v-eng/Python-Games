// Runs the player's Python with Skulpt and records what it did, so the page can replay it.
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const COLOURS = ['red', 'yellow', 'blue', 'pink'], FRUITS = ['mango', 'lime', 'berry'], SIZES = ['small', 'medium', 'large'];

function parseMap(map) {
  const s = { w: map[0].length, h: map.length, walls: new Set(), fruit: [], x: 0, y: 0, d: 0 };
  map.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === '#') s.walls.add(x + ',' + y);
    if (c === 'o') s.fruit.push(x + ',' + y);
    if (c === '>') { s.x = x; s.y = y; }
  }));
  return s;
}

// Each world returns the commands it offers and a check that runs at the end.
// A command is [argument names, function]. fail() stops the program with a message.
const WORLDS = {
  trail(c, emit, fail) {
    const s = parseMap(c.map), left = new Set(s.fruit);
    const clear = (t = 0) => { const v = DIRS[(s.d + t) % 4]; return !s.walls.has((s.x + v[0]) + ',' + (s.y + v[1])); };
    const turn = n => { s.d = (s.d + n + 4) % 4; emit({ k: 'turn', by: n }); };
    return {
      fns: {
        forward: [[], () => {
          if (!clear()) { emit({ k: 'bump' }); fail(left.size ? 'Pip hit a bush. Check which way Pip was facing, and how many steps you took.' : 'All eaten, but Pip carried on into a bush. That’s one step too many.'); }
          s.x += DIRS[s.d][0]; s.y += DIRS[s.d][1];
          emit({ k: 'move', x: s.x, y: s.y, eat: left.delete(s.x + ',' + s.y) });
        }],
        left: [[], () => turn(-1)], right: [[], () => turn(1)],
        path_clear: [[], () => { emit({ k: 'look' }); return clear(); }],
        path_right: [[], () => { emit({ k: 'look' }); return clear(1); }], path_left: [[], () => { emit({ k: 'look' }); return clear(3); }], fruit_left: [[], () => left.size > 0]
      },
      check: () => left.size ? `Your program finished with ${plural(left.size, 'fruit')} still to eat. What should Pip do next?`.replace('fruits', 'fruit') : null
    };
  },
  bar(c, emit, fail) {
    let ice = false, served = null, paid = null, said = null, size = null;
    const once = (v, w) => { if (v !== null) fail(`${c.who} has already been ${w}. Do it only once per customer.`); };
    return {
      fns: {
        serve: [['fruit', 'cups'], (f, n) => {
          once(served, 'served');
          if (!FRUITS.includes(f)) fail(`The bar has mango, lime and berry, but your code asked for <code>${esc(f)}</code>.`);
          if (!Number.isInteger(n) || n < 1 || n > 6) fail('The bar can serve from 1 to 6 cups, as a whole number.');
          served = [f, n]; emit({ k: 'serve', fruit: f, cups: n, ice });
        }],
        add_ice: [[], () => { if (served) fail('The juice was already served. Add the ice before <code>serve()</code>.'); ice = true; emit({ k: 'ice' }); }],
        charge: [['amount'], a => { once(paid, 'charged'); if (typeof a !== 'number') fail(a === null ? '<code>charge()</code> got nothing. If a function works out the amount, it needs a <code>return</code> line.' : '<code>charge()</code> needs a number.'); paid = a; emit({ k: 'charge', amount: a }); }],
        say: [['text'], t => { once(said, 'greeted'); said = String(t); emit({ k: 'say', text: said }); }],
        pour: [['size'], z => { once(size, 'served'); if (!SIZES.includes(z)) fail(`Cups come in <code>"small"</code>, <code>"medium"</code> and <code>"large"</code>, not <code>${esc(z)}</code>.`); size = z; emit({ k: 'pour', size: z }); }]
      },
      check() {
        const v = c.vars || {};
        if (c.serve) {
          if (!served) return `${c.who} is still waiting. Nothing was served.`;
          if (served[0] !== c.serve[0]) return `${c.who} wanted ${c.serve[0]} but got ${served[0]}.`;
          if (served[1] !== c.serve[1]) return `${c.who} wanted ${plural(c.serve[1], 'cup')} but got ${served[1]}.`;
          if ('ice' in c && ice !== c.ice) return c.why ? `Wrong for ${c.who}: ${c.why}.` : c.ice ? `It’s ${v.temp} degrees, which is above 25, so ${c.who} needed ice.` : `It’s ${v.temp} degrees, which isn’t above 25, so ${c.who} didn’t want ice.`;
        }
        if ('charge' in c) {
          if (paid === null) return `${c.who} is waiting for the bill. Use <code>charge()</code>.`;
          if (paid !== c.charge) return c.why ? `${c.who}’s bill should be ${c.charge} (${c.why}). Your code charged ${esc(paid)}.` : `${c.who} had ${v.cups} cups at ${v.price} coins each, which is ${c.charge}. Your code charged ${paid}.`;
        }
        if (c.say && said !== c.say) return said === null ? `Pip didn’t say anything to ${c.who}.` : `Pip should say “${c.say}” but said “${esc(said)}”.`;
        if (c.pour && size !== c.pour) return size ? `${c.who}’s thirst is ${v.thirst}, so that should be a ${c.pour}, not a ${size}.` : `${c.who}’s thirst is ${v.thirst}. Nothing was poured.`;
        return null;
      }
    };
  },
  lights(c, emit, fail) {
    let n = 0;
    return {
      fns: { light: [['colour'], col => {
        if (col === 'broken') fail('Your code tried to light a broken lantern. Skip those.');
        if (!COLOURS.includes(col)) fail(`There’s no ${typeof col === 'string' ? '<code>"' + esc(col) + '"</code>' : 'such'} lantern. The colours are red, yellow, blue and pink, in quotes and small letters.`);
        const want = c.row[n]; emit({ k: 'light', i: n, col, ok: want === col });
        if (!want) fail(`There are only ${c.row.length} lanterns, and your code tried to light one more.`);
        if (want !== col) fail(`Lantern ${n + 1} should be ${want}, but your code lit it ${col}.`);
        n++;
      }] },
      check: () => n < c.row.length ? `${n} of ${c.row.length} lanterns lit. Next should be ${c.row[n]}.` : null
    };
  }
};

const bare = src => src.replace(/(["'])(?:\\.|(?!\1)[^\\\n])*\1|#.*/g, m => m[0] === '#' ? '' : '""');

// Finds the typing mistake behind a syntax error. Returns [line, advice] or null.
// Python can't stop before the mistake, so anything after the line it gave up on (at) is ignored.
function findSlip(lines, clean, indent, at) {
  const hits = [], see = (i, m) => hits.push([i + 1, m]);
  // An unfinished quote hides the rest of its line, so cut there before counting brackets.
  const text = clean.map(l => l.replace(/""/g, '  ').replace(/["'].*$/, m => ' '.repeat(m.length)));
  // Follow brackets through the whole program: a list may run over many lines.
  const open = [], depth = []; let extra = null;
  text.forEach((l, i) => { depth[i] = open.length; for (const ch of l) { if ('([{'.includes(ch)) open.push([i, ch]); else if (')]}'.includes(ch)) { const o = open[open.length - 1]; if (o && '([{'.indexOf(o[1]) === ')]}'.indexOf(ch)) open.pop(); else if (extra === null) extra = [i, ch, o]; } } });
  const net = l => (l.match(/[([{]/g) || []).length - (l.match(/[)\]}]/g) || []).length, carriesOn = l => /[([{,]\s*$/.test(l) && /^[^([{]*[([{]\s*$/.test(l);
  const quote = clean.findIndex(l => /["']/.test(l.replace(/""/g, '')));
  if (quote >= 0) see(quote, 'A quote mark is missing. Text needs one at the start and one at the end.');
  else if (open.length || extra) {
    // Prefer a line that opens a bracket and doesn't look like the start of a long list.
    const from = open.length ? open[0][0] : extra[2] ? extra[2][0] : 0, to = extra ? extra[0] : lines.length - 1; let i = -1;
    for (let k = from; k <= to; k++) if (net(text[k]) > 0 && !carriesOn(text[k])) { i = k; break; }
    if (i >= 0) see(i, 'An opening bracket is never closed.');
    else if (extra && !extra[2]) see(extra[0], 'There’s a closing bracket with no opening one.');
    else if (extra) see(extra[0], `This line closes with <code>${extra[1]}</code>, but the bracket still open is <code>${extra[2][1]}</code>, from line ${extra[2][0] + 1}.`);
    else see(open[open.length - 1][0], 'An opening bracket is never closed.');
  }
  clean.forEach((l, i) => {
    const s = l.trim(), first = (s.match(/^\w+/) || [''])[0]; if (!s || depth[i]) return; // inside a long list, these words can't start a block
    if (/^(for|while|if|elif|else|def)$/.test(first)) {
      const next = clean.findIndex((x, j) => j > i && x.trim());
      if (/^(if|elif|while)\b[^=!<>]*[^=!<>]=[^=<>]/.test(s)) see(i, 'To compare two values use <code>==</code>. A single <code>=</code> stores a value.');
      else if (net(text[i]) <= 0 && !/:\s*$/.test(s) && !/:\s*\S/.test(s.replace(/\[[^\]]*\]|\{[^}]*\}/g, ''))) see(i, `A line that starts with <code>${first}</code> must end with a colon <code>:</code>.`);
      else if (/:$/.test(s) && (next < 0 || clean[next].search(/\S/) <= l.search(/\S/))) see(next < 0 ? i : next, `The line after <code>${first}</code> needs to be indented by four spaces. Tap the Indent key.`);
    } else if (/^(For|While|If|Elif|Else|Def)$/.test(first)) see(i, `Python cares about capital letters. Write <code>${first.toLowerCase()}</code>.`);
  });
  const first = lines.findIndex(x => x.trim());
  if (first >= 0 && /^\s/.test(lines[first])) see(first, 'This line has spaces in front of it. Move it back to the left edge.');
  const best = hits.filter(h => !at || h[0] <= at).sort((a, b) => a[0] - b[0])[0];
  return best || (indent ? [at, 'The spaces at the start of this line don’t match the lines around it. Lines in the same block need the same indent.'] : null);
}

// Turns Python's own error into advice a beginner can act on.
function explain(e, src, names) {
  const type = e.tp$name || 'Error', raw = e.args && e.args.v[0] ? String(Sk.ffi.remapToJs(e.args.v[0])) : String(e);
  const lines = src.split('\n'), clean = bare(src).split('\n');
  let line = (e.traceback && e.traceback[0] && e.traceback[0].lineno) || null, msg;
  if (/Syntax|Indentation|Token/.test(type)) {
    const at = line && Math.min(line, lines.length), hit = findSlip(lines, clean, /indent/i.test(raw), at);
    return { line: hit ? hit[0] : at, msg: hit ? hit[1] : 'Python can’t read this line. Look for a missing bracket, quote or comma, or an extra space at the start.', raw: type + ': ' + raw };
  }
  let m;
  if ((m = raw.match(/name '(\w+)' is not defined/)) || (type === 'UnboundLocalError' && (m = raw.match(/'(\w+)'/)))) {
    const w = m[1].replace(/_\$rw\$$/, ''), known = [...names, 'range', 'print', 'len', 'True', 'False', ...(bare(src).match(/\b\w+(?=\s*=[^=])/g) || [])];
    const near = known.filter(k => k !== w).map(k => [k, dist(k.toLowerCase(), w.toLowerCase())]).sort((a, b) => a[1] - b[1])[0];
    msg = `Python doesn’t know the name <code>${esc(w)}</code>.` + (near && near[1] <= Math.max(1, w.length / 3) ? ` Did you mean <code>${near[0]}</code>?` : ' Check the spelling. If it’s meant to be text, put it in quotes.');
  } else if (type === 'TimeLimitError') msg = 'This program never stops. Check that something inside the loop changes, so it can end.';
  else if (/NoneType/.test(raw)) msg = 'A function gave nothing back. Check that it has a <code>return</code> line.';
  else if (/concatenate|unsupported operand|not supported between/.test(raw) && /=\s*input\s*\(/.test(bare(src))) msg = '<code>input()</code> always gives back text, even when someone types a number. Wrap it to turn it into a number: <code>int(input(…))</code>.';
  else if (/concatenate|unsupported operand/.test(raw)) msg = 'You can’t mix text and numbers in a sum. To put a number in text, use <code>f"… {number}"</code>.';
  else if (type === 'KeyError') msg = `The dictionary has no key <code>${esc(raw)}</code>. Check the spelling, and whether you meant a variable rather than text in quotes.`;
  else if (type === 'IndexError') msg = 'That position isn’t in the list. Counting starts at 0, so the last position is one less than the length.';
  else if (type === 'ImportError' || type === 'ModuleNotFoundError') msg = 'In the games everything is already loaded, so you don’t need <code>import</code>. In projects and Free play you can import random, math, time and string.';
  else if (type === 'ValueError' && /int|float/.test(raw)) msg = 'Python couldn’t turn that text into a number. <code>int()</code> and <code>float()</code> need digits, such as <code>"12"</code>.';
  else if (type === 'ZeroDivisionError') msg = 'Dividing by zero isn’t possible. Check the number you’re dividing by.';
  else if (/interpreted as an integer/.test(raw)) msg = 'Python needs a whole number here, but got something else. If it’s text, wrap it in <code>int()</code>.';
  else if (/not callable/.test(raw)) msg = 'You put brackets after something that isn’t a command.';
  else msg = esc(raw.replace(/ on line \d+$/, '')) + '.';
  return { line, msg, raw: type + ': ' + raw };
}
function dist(a, b) {
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; }
  return p[b.length];
}

const SHARED = [...new Set(Object.values(GAMES.flatMap(g => g.levels.flatMap(l => l.cases.flatMap(c => Object.keys(c.vars || {}))))))];
// Records where Python is and what every variable holds, for "Watch it run".
function snap(trace, line, evs, out, given = {}) {
  if (trace.length > 400) return;
  const vars = Object.entries(given).map(([k, v]) => [k, pyRepr(Sk.ffi.remapToPy(v))]), g = Sk.globals || {};
  if (trace.length || line === null) for (const k of Object.keys(g)) {
    const v = g[k]; if (/^__/.test(k) || !v || v instanceof Sk.builtin.func || v instanceof Sk.builtin.module) continue;
    const n = k.replace(/_\$rw\$$/, ''), i = vars.findIndex(x => x[0] === n), e = [n, pyRepr(v)]; i < 0 ? vars.push(e) : vars[i] = e;
  }
  trace.push({ line, evs, outs: out.length, vars });
}
function pyRepr(v) { try { const s = Sk.ffi.remapToJs(Sk.builtin.repr(v)); return s.length > 80 ? s.slice(0, 79) + '…' : s; } catch { return '…'; } }
// Skulpt adds commands that Python doesn't have, some of which reach the web page. A shared
// game is someone else's code, so those are removed before anything runs.
function lockdown() {
  if (Sk.locked) return; Sk.locked = true;
  for (const k of ['jseval', 'jsmillis', 'execfile', 'file', 'open', 'reload', '__import__']) delete Sk.builtins[k];
  // names with a $ are Skulpt's own insides, never Python
  for (const k of ['getattr', 'setattr', 'hasattr', 'delattr']) {
    const f = Sk.builtins[k]; if (!f) continue;
    Sk.builtins[k] = new Sk.builtin.func((...a) => { if (a[1] instanceof Sk.builtin.str && String(a[1].v).includes('$')) throw new Sk.builtin.AttributeError('no such attribute'); return Sk.misceval.callsimArray(f, a); });
  }
}
const MODULES = ['random', 'math', 'time', 'string'];
const readLib = f => { const m = f.match(/^src\/(?:builtin|lib)\/([\w/]+?)(?:\/__init__)?\.(?:js|py)$/), files = Sk.builtinFiles && Sk.builtinFiles.files; if (m && (MODULES.includes(m[1]) || m[1] === 'sys') && files && files[f]) return files[f]; throw new Error('No module: ' + f); };
// Runs a small snippet and returns what it prints.
function plain(src) {
  lockdown();
  const out = []; Sk.configure({ output: s => out.push(s), read: readLib, __future__: Sk.python3, execLimit: 1000 });
  Sk.importMainWithBody('<stdin>', false, src, false); return out.join('').trimEnd();
}
// While a program is being checked, randint gives a number the checker chose, so results are repeatable.
let dice = null;
const FIXED = ';{const o=$builtinmodule;$builtinmodule=function(n){const m=o(n);m.randint=new Sk.builtin.func((a,b)=>Sk.ffi.remapToPy(dice(Sk.ffi.remapToJs(a),Sk.ffi.remapToJs(b))));return m}}';
// Runs a console program. ask(prompt) returns a promise for what the person types; put(text) prints.
async function runConsole(src, ask, put, live = () => true, pick) {
  lockdown();
  const out = [], trace = []; let stop = null, line = 0;
  const show = s => { out.push(s); if (out.length > 1500) { stop = { line, msg: 'That printed over 700 lines, so I stopped it. Check that your loop can end.' }; throw new Error('halt'); } put(s); };
  for (const w of Object.values(WORLDS)) for (const k of Object.keys(w({ map: ['>'], row: [] }, () => {}, () => {}).fns)) delete Sk.builtins[k];
  SHARED.forEach(k => delete Sk.builtins[k]);
  Sk.configure({ output: show, read: f => { const t = readLib(f); return pick && /lib\/random(\/__init__)?\.js$/.test(f) ? t + FIXED : t; }, __future__: Sk.python3, execLimit: 4000, inputfunTakesPrompt: true, debugging: true,
    inputfun: async p => { p = p === undefined || p === null ? '' : String(typeof p === 'object' ? Sk.ffi.remapToJs(p) : p); out.push(p); const a = await ask(p); if (a === null) { stop = { quit: true, line, msg: 'Your program is still asking for input when it should have finished.' }; throw new Error('halt'); } out.push(a + '\n'); Sk.execStart = Date.now(); return a; },
    breakpoints: (f, l) => { if (!live()) { stop = { quit: true }; throw new Error('halt'); } if (f === '<stdin>.py' || f === '<stdin>') { line = l; snap(trace, l, 0, out); } return false; } });
  let bad = null;
  try { await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, src, true)); }
  catch (e) { bad = stop || explain(e.tp$name ? e : { tp$name: 'Error', toString: () => String(e) }, src, ['input', 'print', 'int', 'float', 'str', 'len', 'random']); }
  snap(trace, null, 0, out);
  return { out: out.join(''), parts: out, bad, trace };
}
// Runs a console level's examples. Each case has the answers to type (in) and a test.
// The test gets: everything printed, how many answers were used, what was printed after the last answer,
// and what was printed after each answer in turn.
async function checkConsole(level, src) {
  for (const c of level.cases) {
    let n = 0, sofar = ''; const said = [''], info = {};
    const next = typeof c.in === 'function' ? c.in : k => k < c.in.length ? c.in[k] : null;
    dice = (lo, hi) => { if (!('lo' in info)) Object.assign(info, { lo, hi, secret: c.pick ? c.pick(lo, hi) : lo }); return Math.min(hi, Math.max(lo, info.secret)); };
    const r = await runConsole(src, async p => { sofar += p; info.vars = Sk.globals; const a = next(n, p, info); if (a !== null) { n++; said.push(''); } return a; }, s => { sofar += s; said[said.length - 1] += s; }, () => true, true);
    const tried = Array.isArray(c.in) && c.in.length ? ` I tested it by typing: ${c.in.map(x => x === '' ? '(Enter)' : esc(x)).join(', ')}.` : '';
    const m = r.bad && r.bad.quit && c.stuck ? c.stuck : null;
    if (r.bad) return { line: r.bad.quit ? null : r.bad.line, msg: m || r.bad.msg + tried, raw: r.bad.raw };
    const t = c.test(sofar, n, said[said.length - 1], said.slice(1), info); if (t) return { line: null, msg: t };
  }
  for (const [re, msg] of level.need ? (Array.isArray(level.need[0]) ? level.need : [level.need]) : []) if (!re.test(bare(src))) return { line: null, msg };
  return null;
}
function runCase(game, c, src) {
  lockdown();
  const ev = [], out = [], trace = []; let line = 0, stop = null, looks = 0;
  const halt = m => { stop = { line, msg: m }; throw new Error('halt'); };
  const world = WORLDS[game](c, e => {
    if (e.k === 'look') { if (++looks > 400) halt('This program never stops. Check that something inside the loop changes, so it can end.'); return; }
    ev.push({ ...e, line });
    if (ev.length > 120) halt('Pip has made 120 moves and is still going. Check your loop, because something needs to make it end.');
  }, halt);
  for (const w of Object.values(WORLDS)) for (const k of Object.keys(w({ map: ['>'], row: [] }, () => {}, () => {}).fns)) delete Sk.builtins[k];
  SHARED.forEach(k => delete Sk.builtins[k]);
  for (const [k, [args, f]] of Object.entries(world.fns)) Sk.builtins[k] = new Sk.builtin.func((...a) => {
    if (stop) throw new Error('halt');
    if (a.length !== args.length) halt(args.length ? `<code>${k}()</code> needs ${plural(args.length, 'value')} in its brackets: ${args.join(' and ')}.` : `<code>${k}()</code> takes nothing in its brackets. To do it again, write it on another line or use a loop.`);
    const r = f(...a.map(v => Sk.ffi.remapToJs(v)));
    return typeof r === 'boolean' ? Sk.ffi.remapToPy(r) : Sk.builtin.none.none$;
  });
  for (const [k, v] of Object.entries(c.vars || {})) Sk.builtins[k] = Sk.ffi.remapToPy(v);
  Sk.configure({ output: s => { if (out.length < 200) out.push(s); }, read: f => { throw new Error('No module: ' + f); }, __future__: Sk.python3, execLimit: 1200, debugging: true, breakpoints: (f, l) => { line = l; snap(trace, l, ev.length, out, c.vars); return false; } });
  let bad = null;
  try { Sk.importMainWithBody('<stdin>', false, src, true); }
  catch (e) { if (!stop) bad = explain(e, src, [...Object.keys(world.fns), ...Object.keys(c.vars || {})]); }
  if (stop) bad = stop;
  if (!bad) {
    const m = world.check();
    if (m) {
      const i = src.split('\n').findIndex(l => Object.keys(world.fns).includes(l.trim()));
      bad = i >= 0 ? { line: i + 1, msg: `<code>${src.split('\n')[i].trim()}</code> needs brackets after it, <code>()</code>, or Python won’t run it.` } : { line: null, msg: m };
    }
  }
  snap(trace, null, ev.length, out, c.vars);
  return { ev, out: out.join(''), bad, trace };
}
function runLevel(game, level, src) {
  const runs = [];
  if (level.max && bare(src).split('\n').filter(x => x.trim()).length > level.max) { const r = runCase(game, level.cases[0], src); return { runs: [r], bad: r.bad || { line: null, msg: `It works. Now get it down to ${level.max} lines or fewer. Blank lines and comments don’t count.` } }; }
  for (const c of level.cases) { const r = runCase(game, c, src); runs.push(r); if (r.bad) return { runs, bad: r.bad }; }
  if (level.need && !level.need[0].test(bare(src))) return { runs, bad: { line: null, msg: level.need[1] } };
  return { runs, bad: null };
}

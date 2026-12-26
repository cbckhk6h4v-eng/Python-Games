// Checks the marking: wrong programs are refused, sensible variations are accepted, typing mistakes
// are blamed on the right line, and shared code can't reach the web page.
const fs = require('fs'), vm = require('vm'), path = require('path'); global.window = global;
const D = path.join(__dirname, '..') + '/', load = f => vm.runInThisContext(fs.readFileSync(D + f, 'utf8'));
load('vendor/skulpt.min.js'); load('vendor/skulpt-stdlib.js');
vm.runInThisContext(['levels', 'levels-more', 'levels-basics', 'levels-extra', 'engine'].map(f => fs.readFileSync(D + f + '.js', 'utf8')).join('\n') + ';Object.assign(globalThis,{GAMES,runConsole,checkConsole,plain})');
let fails = 0; const bad = (...m) => { fails++; console.log('FAIL', ...m); };
const lv = id => { const [g, n] = id.split('-'); return GAMES.find(x => x.id === g).levels[n - 1]; };
const sol = id => lv(id).sol, strong = sol('password-2');
const REFUSE = {
  'basics-2': ['print(5)', 'print("5")'], 'basics-3': ['lucky_number = 7\nprint("lucky_number")', 'print(7)'], 'basics-4': ['print(30)', 'score = 30\nprint(score)'], 'basics-5': ['print("Hello Sam")', 'name = input("? ")\nprint("Hello name")'],
  'split-3': [sol('split-3').replace('while', 'if')],
  'budget-2': [sol('budget-1') + '\nincome = int(input("? "))\nprint(f"Left over: {income - total}")\nprint(f"Over budget by {total - income}")', sol('budget-2').replace('>=', '>')],
  'budget-3': [sol('budget-3').replace('if spending[name] > most:', 'if True:'), sol('budget-3') + '\nfor n in spending:\n    print(n)'],
  'password-1': ['password = input("? ")\nif len(password) < 8:\n    print("Weak")\nprint("OK")', sol('password-1').replace('< 8', '< 7')],
  'password-2': [strong.replace('else:\n    print', 'print').replace(/ +print\("Weak"\)/, 'print("Weak")'), strong.replace('and has_digit', 'or has_digit'), 'p = input("? ")\nprint("Weak")\nprint("Strong")'],
  'guess-1': ['import random\nsecret = random.randint(1, 10)\nguess = int(input("? "))\nprint("Yes!")'], 'guess-2': [sol('guess-2').replace('while', 'if')], 'guess-3': [sol('guess-3').replace('guess < secret', 'guess > secret')], 'guess-4': [sol('guess-4').replace('tries = 1', 'tries = 0')],
  'quizzer-1': ['a = input("? ")\nprint("Right!")\nprint("Wrong")'], 'quizzer-3': ['for i in range(4):\n    input("Question? ")\nprint("Score")', sol('quizzer-3').replace('score += 1', 'pass'), sol('quizzer-3').replace('"mars"', '"Mars"')]
};
const ACCEPT = {
  'basics-1': ['print("a")\nprint("b")\nprint("c")'], 'basics-2': ['print(2+3)', 'x = 2 + 3\nprint(x)'], 'basics-4': ['score = 10\nscore += 5\nscore *= 2\nprint(score)', 'score = 10\nscore = score + 5\nscore = score + score\nprint(score)'], 'basics-5': ['name = input("What is your name? ")\nprint(f"Hello {name}")', 'name = input("Name? ")\nprint("Hello " + name + "!")'], 'basics-6': ['age = input("How old? ")\nage = int(age)\nprint("Next year:", age + 1)'],
  'budget-1': ['spending = {"rent": 600, "food": 240, "fun": 90}\nprint(sum(spending.values()))'], 'guess-4': [100, 1000].map(n => sol('guess-4').replace('10)', n + ')')).concat(sol('guess-4').replace('Got it! {tries} guesses', 'Well done, that took {tries}')),
  'quizzer-3': [sol('quizzer-3').replace('"paris"],', '"paris"],\n    ["Largest ocean? ", "pacific"],')]
};
(async () => {
  for (const [id, list] of Object.entries(REFUSE)) for (const s of list) if (!await checkConsole(lv(id), s)) bad('accepted a wrong answer', id, JSON.stringify(s));
  for (const [id, list] of Object.entries(ACCEPT)) for (const s of list) { const r = await checkConsole(lv(id), s); if (r) bad('refused a right answer', id, JSON.stringify(s), r.msg); }
  // a real game must stay random after the checker has fixed the dice
  const seen = new Set(); for (let i = 0; i < 12; i++) seen.add((await runConsole('import random\nprint(random.randint(1, 1000))', async () => '', () => {})).out); if (seen.size < 6) bad('randint is stuck', [...seen]);
  // break one line of every answer and see which line gets the blame
  let n = 0, off = 0; const missed = {};
  for (const g of GAMES) for (const [k, l] of g.levels.entries()) { const L = l.sol.split('\n'); for (let i = 0; i < L.length; i++) for (const [what, f] of Object.entries({
    colon: s => /^\s*(for|while|if|elif|else|def)\b.*:$/.test(s) && s.slice(0, -1), 'closing bracket': s => /\)[^)]*$/.test(s) && s.replace(/\)([^)]*)$/, '$1'), 'opening bracket': s => /\(/.test(s) && s.replace('(', ''),
    'closing square bracket': s => /\]/.test(s) && s.replace(/\]([^\]]*)$/, '$1'), quote: s => /"/.test(s) && s.replace(/"([^"]*)$/, '$1'), indent: s => /^ {4}/.test(s) && /:$/.test(L[i - 1] || '') && L[i - 1].search(/\S/) < s.search(/\S/) && L[i - 1].match(/^ */)[0] + s.trim()
  })) {
    const m = f(L[i]); if (!m) continue; const src = [...L.slice(0, i), m, ...L.slice(i + 1)].join('\n');
    const r = await runConsole(src, async () => null, () => {}); if (!r.bad || !/Syntax|Indent|Token/.test(r.bad.raw || '')) continue; n++;
    const kind = { colon: /colon/, 'closing bracket': /bracket/, 'opening bracket': /bracket/, 'closing square bracket': /bracket/, quote: /quote/, indent: /indent/ }[what];
    if (r.bad.line === i + 1 && !kind.test(r.bad.msg)) { off++; (missed[what + ' (wrong advice)'] ||= []).push(`${g.id}-${k + 1} line ${i + 1}: ${m.trim()} → ${r.bad.msg.slice(0, 70)}`); }
    if (r.bad.line !== i + 1) { off++; (missed[what] ||= []).push(`${g.id}-${k + 1} line ${i + 1} blamed ${r.bad.line}: ${m.trim()} → ${r.bad.msg.slice(0, 60)}`); }
  } }
  console.log(`${n} typing mistakes, ${off} blamed on the wrong line or given the wrong advice`); for (const [w, a] of Object.entries(missed)) console.log(w, a.length, a.slice(0, 6)); if (off > n * .02) bad('too many wrong lines');
  // shared code must not reach the page
  global.document = { getElementById() { bad('reached the page'); return {}; } };
  for (const s of ['print(jseval("1+1"))', 'jsmillis()', 'print(open("x"))', 'print(getattr("a", "tp$name"))', 'setattr(print, "tp$call", 1)', 'execfile("x")', '__import__("document")']) if (!(await runConsole(s, async () => '', () => {})).bad) bad('not blocked', s);
  console.log(fails ? 'FAILED' : 'All good'); process.exit(fails ? 1 : 0);
})();

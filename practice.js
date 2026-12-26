// Puzzles made on the fly: the daily challenge, predict-the-output rounds and the starting quiz.
function rng(seed) { let a = (seed + 1) * 0x9E3779B1 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const tools = r => ({ int: (a, b) => a + Math.floor(r() * (b - a + 1)), pick: a => a[Math.floor(r() * a.length)], mix: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; } });
const LONG = { F: 'forward()', R: 'right()', L: 'left()' };

// turns moves such as "FFR" into a map, or null if the path touches itself
function drawPath(moves) {
  let x = 0, y = 0, d = 0; const at = [[0, 0]], turns = new Set();
  [...moves].forEach((m, i) => { if (m === 'F') { x += DIRS[d][0]; y += DIRS[d][1]; at.push([x, y]); if (moves[i + 1] !== 'F') turns.add(x + ',' + y); } else d = (d + (m === 'R' ? 1 : 3)) % 4; });
  const keys = at.map(String); if (new Set(keys).size < keys.length) return null;
  const xs = at.map(p => p[0]), ys = at.map(p => p[1]), ax = Math.min(...xs) - 1, ay = Math.min(...ys) - 1, w = Math.max(...xs) - ax + 2, h = Math.max(...ys) - ay + 2;
  if (w > 11 || h > 11) return null;
  return [...Array(h)].map((_, r) => [...Array(w)].map((_, c) => { const k = (c + ax) + ',' + (r + ay); return k === '0,0' ? '>' : turns.has(k) ? 'o' : keys.includes(k) ? '.' : '#'; }).join(''));
}
const DAILY = [
  function path(q) { // a short pattern, repeated
    for (let n = 0; n < 200; n++) {
      const a = q.int(1, 3), b = q.int(1, 2), t = q.pick(['R', 'L']), u = t === 'R' ? 'L' : 'R', k = q.int(3, 4);
      const motif = 'F'.repeat(a) + t + 'F'.repeat(b) + (q.int(0, 2) ? u : t), map = drawPath(motif.repeat(k).replace(/[RL]$/, ''));
      if (map) return { world: 'trail', t: 'The repeating path', goal: `Eat all the fruit in ${motif.length + 1} lines or fewer.`, max: motif.length + 1, sol: `for i in range(${k}):\n` + [...motif].map(m => '    ' + LONG[m]).join('\n'), tools: ['for i in range(3):', ...Object.values(LONG)], hint: 'Find the moves that take Pip to the same position further along the path. Loop those.', cases: [{ map }] };
    }
  },
  function offer(q) { // a pricing rule
    const min = q.int(3, 5), off = q.int(2, 4), fee = q.int(1, 3), names = ['Ana', 'Ben', 'Cleo', 'Dev'], set = q.mix([min, min - 1, min + q.int(1, 3), 1]);
    return { world: 'bar', t: 'Today’s offer', goal: `Buy ${min} cups or more and get ${off} coins off. Buy fewer and pay a ${fee}-coin cup fee instead. Charge the right total.`, sol: `total = price * cups\nif cups >= ${min}:\n    total = total - ${off}\nelse:\n    total = total + ${fee}\ncharge(total)`, tools: ['price', 'cups', `if cups >= ${min}:`, 'else:', 'charge(total)'], hint: 'Work out <code>price * cups</code> first. Then adjust it in an <code>if</code> and <code>else</code>, and charge once at the end.',
      cases: set.map((cups, i) => { const price = q.int(3, 6), ok = cups >= min; return { who: names[i], want: [`${cups} cup${cups > 1 ? 's' : ''}, at`, `${price} coins each`], vars: { price, cups }, charge: price * cups + (ok ? -off : fee), why: `${price} × ${cups} ${ok ? `minus ${off}` : `plus ${fee}`}` }; }) };
  },
  function lamps(q) { // a repeated colour pattern
    const [a, b, c] = q.mix(COLOURS), motif = q.pick([[a, b, b], [a, b, c], [a, a, b], [a, b]]), k = motif.length === 2 ? q.int(3, 4) : 3;
    return { world: 'lights', t: 'Lantern pattern', goal: `Light the pattern in ${motif.length + 1} lines or fewer.`, max: motif.length + 1, row: 1, sol: `for i in range(${k}):\n` + motif.map(m => `    light("${m}")`).join('\n'), tools: ['for i in range(3):', ...new Set(motif.map(m => `light("${m}")`))], hint: 'Read the letters on the lanterns. How long is the part that repeats?', cases: [{ row: Array(k).fill(motif).flat() }] };
  },
  function sorted(q) { // act on some items
    const skip = q.pick(COLOURS), rest = COLOURS.filter(c => c !== skip), make = () => { const keep = [...Array(q.int(3, 5))].map(() => q.pick(rest)); return q.mix([...keep, skip, skip]); };
    return { world: 'lights', t: 'Not that one', goal: `Light every colour in <code>delivery</code> except ${skip}, in order.`, sol: `for item in delivery:\n    if item != "${skip}":\n        light(item)`, tools: ['for item in delivery:', `if item != "${skip}":`, 'light(item)'], hint: 'Loop over <code>delivery</code> and use <code>!=</code> to leave one colour out.', cases: [1, 2].map(() => { const d = make(); return { vars: { delivery: d }, row: d.filter(c => c !== skip) }; }) };
  },
  function tally(q) { // add up part of a list
    const over = q.int(3, 5), names = ['Ana', 'Ben', 'Cleo'];
    return { world: 'bar', t: 'Only the big ones', goal: `<code>prices</code> lists what each customer had. Anything at ${over} coins or less is free today. Charge for the rest.`, sol: `total = 0\nfor p in prices:\n    if p > ${over}:\n        total = total + p\ncharge(total)`, tools: ['total = 0', 'for p in prices:', `if p > ${over}:`, 'total = total + p', 'charge(total)'], hint: 'Keep a running total, and put an <code>if</code> around the line that adds to it.',
      cases: names.map(who => { const prices = q.mix([over, over + 1, ...[...Array(q.int(1, 3))].map(() => q.int(1, 9))]), big = prices.filter(p => p > over); return { who, want: [`I had ${prices.length}`, 'things'], vars: { prices }, charge: big.reduce((a, b) => a + b, 0), why: big.join(' + ') }; }) };
  }
];
function daily(day) { const q = tools(rng(day)), l = DAILY[day % DAILY.length](q); return { teach: 'One new puzzle every day, the same for everyone. Nothing here is new, so use what you know.', start: '', tier: 1, daily: true, ...l }; }

// Each template makes a snippet, some tempting wrong answers and a reason. Python works out the right answer.
const PREDICT = [
  q => { const a = q.int(2, 9), b = q.int(2, 9); return { code: `a = ${a}\nb = ${b}\na = b\nprint(a)`, wrong: [a, a + b, 'b'], why: '<code>a = b</code> copies the value of <code>b</code> into <code>a</code>, replacing what was there.' }; },
  q => { const a = q.int(2, 5), b = q.int(2, 5), c = q.int(2, 4); return { code: `print(${a} + ${b} * ${c})`, wrong: [(a + b) * c, a + b + c, `${a} + ${b * c}`], why: 'Multiplication happens before addition, as in maths.' }; },
  q => { const a = q.int(2, 9), b = q.int(1, 9); return { code: `print("${a}" + "${b}")`, wrong: [a + b, `${a} ${b}`, `${a} + ${b}`], why: 'Both are text because of the quotes, so <code>+</code> joins them instead of adding.' }; },
  q => { const n = q.int(3, 5); return { code: `for i in range(${n}):\n    print(i)`, wrong: [[...Array(n)].map((_, i) => i + 1).join('\n'), [...Array(n + 1).keys()].join('\n'), n], why: `<code>range(${n})</code> starts at 0 and stops before ${n}.` }; },
  q => { const w = q.pick(['mango', 'lemon', 'peach']); return { code: `box = ["fig", "${w}", "lime"]\nprint(box[1])`, wrong: ['fig', 'lime', '1'], why: 'Positions start at 0, so position 1 is the second item.' }; },
  q => { const n = q.int(1, 3) * 10; return { code: `x = ${n}\nif x > ${n}:\n    print("big")\nelse:\n    print("small")`, wrong: ['big', 'big\nsmall', n], why: `${n} isn’t more than ${n}. It would need <code>>=</code> to count.` }; },
  q => { const n = q.int(3, 4), s = q.int(2, 4); return { code: `total = 0\nfor i in range(${n}):\n    total = total + ${s}\nprint(total)`, wrong: [s, n * s + s, n + s], why: `The loop adds ${s} each time, and it runs ${n} times.` }; },
  q => { const a = q.int(11, 29), b = q.int(3, 5); return { code: `print(${a} % ${b})`, wrong: [...new Set([Math.floor(a / b), a % b + 1, b])], why: `<code>%</code> is the remainder. ${b} goes into ${a} ${Math.floor(a / b)} times, with ${a % b} left over.` }; },
  q => { const w = q.pick(['Sam', 'Zoe', 'Kai']); return { code: `name = "${w}"\nprint("Hi {name}")`, wrong: [`Hi ${w}`, 'Hi name', `Hi "${w}"`], why: 'There’s no <code>f</code> before the quotes, so the curly brackets are printed as they are.' }; },
  q => { const a = q.int(1, 4), b = q.int(5, 8), c = q.int(9, 12); return { code: `n = [${a}, ${b}, ${c}]\nn.append(${a})\nprint(len(n))`, wrong: [3, a, a + 3 === 4 ? 5 : a + 3], why: '<code>append</code> adds one item to the end, and <code>len</code> counts the items.' }; },
  q => { const a = q.int(2, 4), b = q.int(2, 3); return { code: `count = 0\nfor i in range(${a}):\n    for j in range(${b}):\n        count += 1\nprint(count)`, wrong: [a + b, a, a * b + 1], why: `The inner loop runs ${b} times for each of the ${a} outer rounds.` }; },
  q => { const n = q.int(2, 6); return { code: `def double(n):\n    return n * 2\n\nprint(double(double(${n})))`, wrong: [n * 2, n * 6, n * n * 2 === n * 4 ? n * 3 : n * n * 2], why: `The inner call gives ${n * 2}, and doubling that gives ${n * 4}.` }; },
  q => { const n = q.int(2, 6); return { code: `def add(n):\n    n + 1\n\nprint(add(${n}))`, wrong: [n + 1, n, 'add'], why: 'The function has no <code>return</code>, so it gives back <code>None</code>.' }; },
  q => { const [a, b, c, d] = q.mix([1, 2, 3, 4, 5, 6]); return { code: `n = [${a}, ${b}, ${c}, ${d}]\nprint(n[1:3])`, wrong: [`[${a}, ${b}, ${c}]`, `[${b}, ${c}, ${d}]`, `[${a}, ${b}]`], why: 'A slice starts at the first position and stops before the second, so you get positions 1 and 2.' }; },
  q => { const p = q.int(3, 8), k = q.int(2, 4); return { code: `menu = {"tea": ${p}, "cake": ${p + 2}}\nmenu["tea"] += ${k}\nprint(menu["tea"])`, wrong: [p, p + 2 + k, k], why: '<code>+=</code> adds to the value already stored under that key.' }; },
  q => { const n = q.int(5, 9); return { code: `n = ${n}\nwhile n > 3:\n    n = n - 2\nprint(n)`, wrong: [3 - (n % 2 ? 1 : 0), 0, n % 2 ? 1 : 4], why: 'It keeps taking away 2 until <code>n</code> is no longer more than 3.' }; }
];
function predictRound(i, q) { // early rounds use the simpler templates
  for (let k = 0; k < 50; k++) {
    const lo = Math.min(PREDICT.length - 5, Math.floor(i * 1.3)), p = PREDICT[q.int(lo, lo + 4)](q), ans = plain(p.code), opts = [...new Set(p.wrong.map(String))].filter(w => w !== ans).slice(0, 3);
    if (opts.length >= 2) return { ...p, ans, opts: q.mix([ans, ...opts]) };
  }
}
const QUIZ = [
  { ask: 'What does this print?', code: 'print("Hello")', opts: ['Hello', '"Hello"', 'print'], a: 0 },
  { ask: 'What is x at the end?', code: 'x = 5\nx = x + 2', opts: ['5', '7', 'x + 2'], a: 1 },
  { ask: 'How many times does this print “Hi”?', code: 'for i in range(4):\n    if i > 1:\n        print("Hi")', opts: ['4', '3', '2'], a: 2 },
  { ask: 'What does this print?', code: 'def add(a, b):\n    return a + b\n\nprint(add(2, 3) * 2)', opts: ['10', '5', '8'], a: 0 },
  { ask: 'What does this print?', code: 'ages = {"Sam": 31, "Zoe": 28}\nprint(ages["Zoe"] - 8)', opts: ['23', '20', 'an error'], a: 1 },
  { ask: 'What does this print?', code: 'n = [3, 1, 2]\nout = []\nfor x in n:\n    out = [x] + out\nprint(out)', opts: ['[3, 1, 2]', '[1, 2, 3]', '[2, 1, 3]'], a: 2 }
];
const place = right => right[0] && right[1] ? (right[2] && right[3] ? (right[4] && right[5] ? 2 : 1) : right[2] || right[3] ? 1 : 0) : 0;

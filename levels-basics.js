// Python basics: six tiny console levels that come before the games.
// The test arguments are explained above checkConsole in engine.js.
const nums = t => (String(t).match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
GAMES.unshift({ id: 'basics', title: 'Python basics', con: true, basics: true, skill: 'Printing, text, numbers, variables and questions', blurb: 'Six tiny levels, a minute or two each. Start here if you’ve never written code.', levels: [
  { t: 'Say something', teach: '<code>print()</code> shows whatever you put in its brackets. Text needs quote marks around it, so Python knows it’s words and not instructions.',
    goal: 'Press Run to see what this does. Then add a second <code>print</code> line with a message of your own.', start: 'print("Hello!")\n', tools: ['print("")'],
    hint: 'Copy the first line onto line 2 and change the words between the quotes. Each <code>print</code> goes on its own line.', sol: 'print("Hello!")\nprint("I am learning Python")',
    cases: [{ in: [], test: o => o.split('\n').filter(x => x.trim()).length > 1 ? null : 'That printed one line. Add another <code>print</code> line below it.' }] },
  { t: 'Text or number?', teach: 'With quotes, <code>"2"</code> is text. Without them, <code>2</code> is a number. A plus sign joins text together, but it adds numbers.',
    goal: 'This prints 23. Change it so Python adds the numbers and prints 5.', start: 'print("2" + "3")\n', tools: ['2 + 3'],
    hint: 'Take the quote marks away from both numbers, and leave the brackets and the plus sign.', sol: 'print(2 + 3)', need: [/\d\s*\+\s*\d/, 'It prints 5. Now let Python do the adding, with a plus sign between 2 and 3.'],
    cases: [{ in: [], test: o => o.trim() === '5' ? null : `It should print 5, but it printed ${esc(o.trim() || 'nothing')}.` }] },
  { t: 'Give it a name', teach: 'A variable is a name for a value, so you can use it again. The name goes on the left of the <code>=</code> and the value on the right. Use small letters and an underscore instead of a space, as in <code>first_name</code>.',
    goal: 'Make a variable called <code>lucky_number</code> that stores 7. Then print it.', start: 'city = "Paris"\nprint(city)\n', tools: ['lucky_number', '= 7', 'print(lucky_number)'],
    hint: 'Follow the same pattern as <code>city</code>. A number doesn’t need quotes. When you print a variable, its name doesn’t have quotes either.', sol: 'city = "Paris"\nprint(city)\nlucky_number = 7\nprint(lucky_number)',
    need: [[/^\s*lucky_number\s*=/m, 'Store the 7 in a variable first: <code>lucky_number = 7</code>.'], [/print\s*\([^)]*lucky_number/, 'Print the variable by its name, without quotes: <code>print(lucky_number)</code>.']],
    cases: [{ in: [], test: o => /lucky_number/.test(o) ? 'That printed the words “lucky_number”. Take the quotes off to print the value stored in it.' : nums(o).includes(7) ? null : 'It should print 7 somewhere.' }] },
  { t: 'Change a value', teach: 'A variable can change. <code>score = score + 5</code> works out the right side first, then stores the answer back in <code>score</code>. Anything after a <code>#</code> is a comment: a note for people, which Python ignores.',
    goal: 'Replace the comment on line 3 with a line that doubles the score, so it prints 30.', start: 'score = 10\nscore = score + 5\n# double the score here\nprint(score)\n', tools: ['score = score * 2'],
    hint: 'Doubling means multiplying by 2, and multiply is <code>*</code> in Python. Use the same shape as line 2.', sol: 'score = 10\nscore = score + 5\nscore = score * 2\nprint(score)', need: [/score\s*(=\s*(score\s*[*+]|2\s*\*)[^\n]*|[*+]=)[^\n]*\n[\s\S]*score\s*(=\s*(score\s*[*+]|2\s*\*)|[*+]=)/, 'It prints 30. Now get there by changing <code>score</code> twice: add 5, then double it.'],
    cases: [{ in: [], test: o => { const n = nums(o); return n[n.length - 1] === 30 ? null : `The last number should be 30, but it was ${n.length ? n[n.length - 1] : 'missing'}.`; } }] },
  { t: 'Ask a question', teach: '<code>input()</code> asks a question and waits for an answer. Store the answer in a variable to use it later. You can print several things at once, with commas between them.',
    goal: 'Say hello to the person by name, such as “Hello Sam”.', start: 'name = input("What is your name? ")\nprint("Hello")\n', tools: ['print("Hello", name)', 'name'],
    hint: 'Put a comma after <code>"Hello"</code>, then the variable <code>name</code> without quotes.', sol: 'name = input("What is your name? ")\nprint("Hello", name)',
    cases: ['Sam', 'Priya'].map(who => ({ in: [who], test: (o, n, end) => n < 1 ? 'Keep the question on line 1, so the program can ask for a name.' : end.includes(who) ? null : /name/i.test(end) ? 'That printed the word “name”. Take it out of the quotes to print what’s stored in it.' : `When I typed ${who}, it should have said hello to ${who}.` })) },
  { t: 'Turn text into a number', teach: '<code>input()</code> always gives you text, even if someone types 30. To do sums with it, turn it into a whole number with <code>int()</code>.',
    goal: 'Run this and read the error. Then fix it, so it prints the person’s age next year.', start: 'age = input("How old are you? ")\nprint(age + 1)\n', tools: ['int(', 'int(input("How old are you? "))', ')'],
    hint: 'Wrap the whole <code>input(…)</code> on line 1 in <code>int(…)</code>. You’ll finish that line with two closing brackets.', sol: 'age = int(input("How old are you? "))\nprint(age + 1)',
    cases: [30, 9, 64].map(a => ({ in: [String(a)], test: (o, n, end) => n < 1 ? 'Keep the question, so the program can ask for an age.' : nums(end).includes(a + 1) ? null : `When I typed ${a}, it should have printed ${a + 1}.` })) }
] });

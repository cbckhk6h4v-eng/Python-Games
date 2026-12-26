# Pip’s Python games

Learn Python by playing. Players write real Python to steer a snake, run a juice bar and light lanterns, then fix bugs, build small projects and make their own game.

It’s a plain website: no build step, no server and no tracking. Python runs in the browser with [Skulpt](https://skulpt.org). It can be installed on a phone or laptop and works offline.

## Changing it

- Lessons are in `levels-basics.js`, `levels.js`, `levels-more.js` and `levels-extra.js`. Daily puzzles and prediction rounds are in `practice.js`.
- `engine.js` runs the player’s code and explains errors. `stages.js` draws the games. `app.js` and `extras.js` are the screens.
- After any change, run `node tests/levels.js` (every level can be solved) and `node tests/marking.js` (wrong answers are refused and errors blame the right line), then `node tools/stamp.js` so installed copies pick up the update.

Skulpt, Rubik and JetBrains Mono are included in `vendor/` with their licences.

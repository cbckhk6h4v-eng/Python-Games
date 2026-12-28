# Pip’s Python games

Learn Python by playing. Players write real Python to steer a snake, run a juice bar and light lanterns, then fix bugs, build small projects and make their own game.

It’s a plain website with no server and no tracking, and the same files go inside the iPhone and Android apps. Python runs in the browser with [Skulpt](https://skulpt.org). It can be installed on a phone or laptop and works offline.

## Changing it

- Lessons are in `levels-basics.js`, `levels.js`, `levels-more.js` and `levels-extra.js`. Daily puzzles and prediction rounds are in `practice.js`.
- `engine.js` runs the player’s code and explains errors. `stages.js` draws the games. `app.js` and `extras.js` are the screens. `shell.js` handles navigation and everything that differs between iPhone and Android.
- After any change, run `node tests/levels.js` (every level can be solved) and `node tests/marking.js` (wrong answers are refused and errors blame the right line), and `node tests/screens.js` (every screen on both platforms, needs Playwright), then `node tools/stamp.js` so installed copies pick up the update.

## The iPhone and Android apps

`npm install`, then `npm run sync` copies the website into `ios/` and `android/` with [Capacitor](https://capacitorjs.com). Open `ios/App/App.xcodeproj` in Xcode or `android/` in Android Studio to run, sign and submit them. The website itself needs none of this. `tools/icons.js` draws the store icons.

Every pull request builds both apps and saves pictures of them from an emulator and a simulator.

How it should look and behave is in [STYLE-GUIDE.md](STYLE-GUIDE.md). What to check on real phones is in [TEST-CHECKLIST.md](TEST-CHECKLIST.md).

Skulpt, Rubik and JetBrains Mono are included in `vendor/` with their licences.

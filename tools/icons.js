// Draws the store and launcher icons from the same artwork as icons/icon-512.png. Needs Playwright.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'stages.js'), 'utf8'), HEAD = src.match(/const HEAD = `([\s\S]*?)`;/)[1], body = eval(src.match(/const body = ([^\n]*);/)[1]);
const pip = `<circle cx="300" cy="180" r="140" fill="#fff4dc"/><g fill="none" stroke-linecap="round">${body('M140 418H318A68 68 0 0 0 318 282H190A64 64 0 0 1 190 154H300', 84)}</g><g transform="translate(306 154) scale(2.5)">${HEAD}</g>`;
const art = (size, scale, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">${bg}<g transform="translate(256 256) scale(${scale}) translate(-262 -250)">${pip}</g></svg>`;
const sq = '<rect width="512" height="512" fill="#ffc22e"/>', round = '<circle cx="256" cy="256" r="256" fill="#ffc22e"/>';
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const save = async (file, size, scale, bg) => { await p.setViewportSize({ width: size, height: size }); await p.setContent(`<style>*{margin:0}svg{display:block}</style>${art(size, scale, bg)}`); fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); await p.screenshot({ path: path.join(root, file), omitBackground: !bg || bg === round }); };
  await save('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', 1024, 1, sq);
  for (const n of ['', '-1', '-2']) await save(`ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732${n}.png`, 2732, .16, sq);
  await save('store/play-icon-512.png', 512, 1, sq);
  const res = 'android/app/src/main/res/mipmap-';
  for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) { await save(`${res}${d}/ic_launcher.png`, 48 * k, .95, sq); await save(`${res}${d}/ic_launcher_round.png`, 48 * k, .72, round); await save(`${res}${d}/ic_launcher_foreground.png`, 108 * k, .56, ''); }
  await b.close();
})();

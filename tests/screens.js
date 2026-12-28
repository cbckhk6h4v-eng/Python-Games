// Opens the real app in Chromium as an iPhone and an Android phone and checks navigation, states, text scaling, touch targets and contrast.
// Needs Playwright: npx playwright install chromium, then node tests/screens.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/json' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); r.end(e ? '' : d); }); });
let bad = 0; const ok = (name, pass, more = '') => { if (!pass) bad++; if (!pass || process.argv.includes('-v')) console.log(pass ? 'ok  ' : 'FAIL', name, pass ? '' : more); };

// runs in the page: text contrast, control size, sideways overflow and one main heading
function inspect(tap) {
  const C = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgba = c => { C.clearRect(0, 0, 1, 1); C.fillStyle = c; C.fillRect(0, 0, 1, 1); const d = C.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = c => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const under = e => { const s = []; for (; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3]) s.push(c); if (c[3] > .99) break; } return s.reverse().reduce((o, c) => o.map((v, i) => v * (1 - c[3]) + c[i] * c[3]), [255, 255, 255]); };
  const out = [], seen = e => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden'; };
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg') || e.id === 'code' || !seen(e)) continue; const s = getComputedStyle(e);
    if (+s.opacity && !e.closest(':disabled') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) {
      const a = lum(rgba(s.color)), b = lum(under(e)), r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), z = parseFloat(s.fontSize);
      if (r < (z >= 24 || z >= 18.66 && s.fontWeight >= 700 ? 3 : 4.5)) out.push(`contrast ${r.toFixed(2)} "${e.textContent.trim().slice(0, 30)}"`);
    }
    if (e.matches('a, button, summary, input, textarea') && !e.closest('#pagebody > p:not(:has(button))')) { const r = e.getBoundingClientRect(); if (r.width < tap - .5 || r.height < tap - .5) out.push(`small ${Math.round(r.width)}x${Math.round(r.height)} "${(e.id || e.textContent).trim().slice(0, 30)}"`); }
  }
  if (document.documentElement.scrollWidth > innerWidth) out.push('sideways scroll ' + document.documentElement.scrollWidth);
  if (document.querySelectorAll('main:not([hidden]) h1').length !== 1) out.push('main headings ' + document.querySelectorAll('main:not([hidden]) h1').length);
  return out;
}
const SCREENS = ['home', 'practice', 'skills', 'bugs', 'projects', 'builds', 'predict', 'find', 'progress', 'privacy', 'install', 'daily', 'free-1', 'basics-1', 'trail-6', 'bar-7', 'lights-12', 'split-1'];

(async () => {
  await new Promise(r => server.listen(0, r)); const URL_ = `http://localhost:${server.address().port}/`, b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const make = async (o = {}, q = '', hash = '', before) => { const c = await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce', ...o }), p = await c.newPage(); p.on('pageerror', e => ok('no page errors', false, e.stack)); if (before) await before(p); await p.goto(URL_ + q + hash, { waitUntil: 'domcontentloaded' }); return p; };
  const ready = p => p.waitForFunction('py'), at = p => p.evaluate(() => location.hash), pause = p => p.waitForTimeout(120);

  await Promise.all([
    // every screen, both platforms, both themes, small and large
    ...[['ios', 'light', 320, 568], ['ios', 'dark', 440, 956], ['android', 'light', 360, 640], ['android', 'dark', 412, 915]].map(async ([os, colorScheme, width, height]) => {
      const p = await make({ colorScheme, viewport: { width, height } }, '?os=' + os); await ready(p);
      for (const s of SCREENS) { await p.evaluate(x => go(x), s); await p.waitForFunction(x => here() === x, s); await pause(p); const r = await p.evaluate(inspect, os === 'ios' ? 44 : 48); ok(`${os} ${width} ${colorScheme} ${s}`, !r.length, r.join('; ')); }
      // twice the text size
      for (const s of ['home', 'practice', 'skills', 'trail-6', 'find', 'progress']) { await p.evaluate(x => { root.style.fontSize = '32px'; go(x); }, s); await p.waitForFunction(x => here() === x, s); await pause(p); const r = (await p.evaluate(inspect, 44)).filter(x => /sideways/.test(x)); ok(`${os} ${width} large text ${s}`, !r.length, r.join('; ')); }
      await p.context().close();
    }),
    // navigation: Back always goes up, wherever it's pressed
    (async () => {
      const p = await make({}, '?os=android'); await ready(p);
      await p.evaluate(() => scrollTo(0, 700)); await p.evaluate(() => go('trail-1')); await p.evaluate(() => go('trail-2')); await p.goBack(); await pause(p);
      ok('back from a second level goes to Learn', await at(p) === '#home', await at(p)); ok('scroll position returns', Math.abs(await p.evaluate(() => scrollY) - 700) < 3, String(await p.evaluate(() => scrollY)));
      await p.click('#tabs a[href="#practice"]'); await p.click('.tiles a[href="#bugs"]'); await p.click('.rows a'); await pause(p); ok('path to a bug level', (await p.evaluate(() => trail.join())) === 'home,practice,bugs,bugs-1');
      ok('back button is named', await p.getAttribute('#back', 'aria-label') === 'Back to Fix the bug'); ok('heading has focus', await p.evaluate(() => document.activeElement.id === 'ttl')); ok('page is titled', /^.+ · Pip’s/.test(await p.title()));
      await p.click('#back'); await pause(p); ok('bar back', await at(p) === '#bugs', await at(p)); await p.click('#tabs a[href="#skills"]'); await p.waitForFunction(() => here() === 'skills'); ok('switching tabs clears the path', (await p.evaluate(() => trail.join())) === 'home,skills');
      ok('system back from a tab', await p.evaluate(() => pipBack())); await pause(p); ok('  goes to Learn', await at(p) === '#home', await at(p)); ok('system back on Learn leaves the app', !await p.evaluate(() => pipBack()));
      await p.evaluate(() => { location.hash = 'lights-2'; }); await pause(p); ok('typed address opens', await p.evaluate(() => here() === 'lights-2')); await p.click('#more'); ok('system back closes the menu first', await p.evaluate(() => pipBack() && !$('menu').open && here() === 'lights-2'));
      const d = await make({}, '?os=ios', '#bugs-2'); await ready(d); ok('deep link gets a way back', (await d.evaluate(() => trail.join())) === 'home,practice,bugs,bugs-2'); await d.reload({ waitUntil: 'domcontentloaded' }); ok('reload keeps it', (await d.evaluate(() => trail.join())) === 'home,practice,bugs,bugs-2');
      await d.evaluate(() => go('nonsense')); await pause(d); ok('unknown address is safe', !await d.evaluate(() => $('home').hidden && $('page').hidden && $('play').hidden));
    })(),
    // running, hints, undo, winning
    (async () => {
      const p = await make({}, '?os=ios', '#trail-1'); await ready(p);
      const fits = await p.evaluate(() => $('dock').getBoundingClientRect().bottom <= innerHeight && $('goal').getBoundingClientRect().top > 0 && $('code').getBoundingClientRect().top < $('dock').getBoundingClientRect().top - 60); ok('goal, code and Run share the first screen', fits);
      await p.fill('#code', 'forwrd()'); await p.click('#run'); await p.waitForSelector('#msg.bad:not([hidden])'); ok('error line is marked', await p.locator('.ln.bad').count() === 1);
      await p.click('#more'); await p.click('#reset'); await pause(p); ok('Start over offers Undo', await p.isVisible('#undobtn')); await p.click('#undobtn'); ok('Undo restores the code', await p.inputValue('#code') === 'forwrd()');
      while (!await p.isVisible('#use')) await p.click('#hint'); await p.click('#use'); await p.click('#run'); await p.waitForSelector('#msg.win:not([hidden])', { timeout: 20000 }); ok('Run steps back once solved', await p.evaluate(() => $('run').classList.contains('alt'))); await p.click('#next'); await pause(p); ok('Next', await at(p) === '#trail-2', await at(p));
      // the see-through text box must wrap exactly like the coloured text beneath it
      for (const [w, f] of [[320, 17], [393, 17], [393, 34], [844, 16]]) { await p.setViewportSize({ width: w, height: 800 }); const d = await p.evaluate(f => { root.style.fontSize = f + 'px'; code.value = 'total = 0\nprint("Each person pays", round(total / people, 2), "pounds, tip included")   \n    x = [1, 2, 3]\n\nprint(aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa)\n'; paint(); const h = $('hl').offsetHeight; code.style.height = '0'; const t = code.scrollHeight; code.style.height = ''; return [h, t]; }, f); ok(`editor layers line up at ${w} wide, ${f}px`, Math.abs(d[0] - d[1]) < 2 || d[0] > d[1] && d[0] === await p.evaluate(() => 8 * parseFloat(getComputedStyle(root).fontSize) + 20), d.join(' vs ')); }
    })(),
    // Python failing to load, then recovering
    (async () => {
      let block = true; const p = await make({}, '?os=ios', '#trail-1', q => q.route('**/vendor/skulpt*', r => block ? r.abort() : r.continue()));
      await p.waitForSelector('#msg.bad:not([hidden])'); ok('failure explains itself', /didn’t load/.test(await p.textContent('#msg')) && await p.textContent('#run') === 'Try again' && await p.isEnabled('#run'));
      await p.evaluate(() => go('predict')); await p.waitForSelector('#pyagain'); block = false; await p.click('#pyagain'); await p.waitForSelector('.opts button'); ok('Try again recovers', true);
      await p.evaluate(() => go('progress')); await pause(p); ok('empty code can’t be added', await p.isDisabled('#pload')); await p.fill('#pin', 'zzz'); await p.click('#pload'); ok('wrong code is marked', await p.getAttribute('#pin', 'aria-invalid') === 'true');
    })(),
    // inside the store apps
    (async () => {
      const p = await make({}, '?os=ios', '', q => q.addInitScript(() => { window.calls = []; window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', nativePromise: async (...a) => { calls.push(a); return { uri: 'file:///x.png' }; } }; })); await ready(p);
      await p.evaluate(() => { basics.concat(core).forEach(x => { S.done[x.id] = 1; }); go('home'); }); ok('no install advice in the store app', !/install|Safari|browser/i.test(await p.evaluate(() => $('home').innerText)), await p.evaluate(() => $('foot').innerText));
      await p.evaluate(() => { const x = flat.find(f => f.l.share); go(x.id); }); await p.click('#more'); await p.click('#share'); ok('shared games open on the website', await p.evaluate(() => calls[0][0] === 'Share' && calls[0][2].url.startsWith(SITE + '#play-')));
      await p.evaluate(() => go('skills')); await pause(p); ok('no install link', !await p.locator('#pagebody a[href="#install"]').count()); await p.click('[data-k="0"]'); await p.click('#csave'); await p.waitForFunction(() => calls.length === 3); ok('certificate uses the share sheet', await p.evaluate(() => calls[1][0] === 'Filesystem' && calls[1][2].data.length > 1000 && calls[2][2].files[0] === 'file:///x.png'));
    })(),
  ]);
  await b.close(); server.close(); console.log(bad ? bad + ' failed' : 'All screen checks passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

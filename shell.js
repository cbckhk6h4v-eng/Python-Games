// What makes the app feel at home on each phone: platform detection, navigation, menus, messages, sharing and system insets.
// iPhone and Android share every screen. style differences hang off <html data-os="ios|android|web"> in index.html.

const native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const SITE = 'https://cbckhk6h4v-eng.github.io/Python-Games/'; // where links shared from the store apps open
const root = document.documentElement;
const os = (() => {
  const asked = new URLSearchParams(location.search).get('os'); if (/^(ios|android|web)$/.test(asked || '')) return asked; // for previewing the other platform
  if (native) return window.Capacitor.getPlatform();
  const ua = navigator.userAgent; return /Android/.test(ua) ? 'android' : /iP(hone|ad|od)/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? 'ios' : 'web';
})();
root.dataset.os = os;
// iOS sizes text and reports its safe areas through CSS. The Android app passes both on here; Chrome on Android handles its own.
window.pipInsets = () => window.PipAndroid.insets().split(',').forEach((v, i) => root.style.setProperty('--safe-area-inset-' + ['top', 'right', 'bottom', 'left'][i], v + 'px'));
if (window.PipAndroid) { root.style.fontSize = 16 * window.PipAndroid.fontScale() + 'px'; window.pipInsets(); }

// ---- navigation ----
// trail is the list of screens from Learn down to this one, and it always matches the browser's history.
// That way the back button, the system Back button and the swipe gestures all do the same thing.
const TABS = { home: 'Learn', practice: 'Practice', skills: 'Progress' };
const isTab = h => Object.hasOwn(TABS, h), isLevel = h => !isTab(h) && !Object.hasOwn(PAGES, h);
function parentOf(h) {
  if (h === 'home') return null;
  if (isTab(h) || h === 'find' || h.startsWith('play-')) return 'home';
  if (['progress', 'install', 'privacy'].includes(h)) return 'skills';
  const x = flat.find(f => f.id === h); if (!x || x.l.free) return 'practice'; // the practice pages, daily, review and free play
  return x.g.id === 'bugs' ? 'bugs' : x.g.coll || 'home';
}
const known = h => isTab(h) || Object.hasOwn(PAGES, h) || !!special(h) || flat.some(f => f.id === h);
const canon = h => { const t = [known(h) ? h : 'home']; for (let p; (p = parentOf(t[0]));) t.unshift(p); return t; };
let trail = ['home'], pending = null, shown = null;
const here = () => trail[trail.length - 1], scrolls = {};
const write = how => { try { history[how]({ trail }, '', '#' + here()); } catch {} };
function go(h) {
  if (h === here()) return render('none');
  const i = trail.lastIndexOf(h); if (i >= 0) return history.go(i - trail.length + 1);
  const from = here();
  if (isTab(h) && !isTab(from)) { pending = h; return history.go(1 - trail.length); }
  if (isLevel(from) && isLevel(h) || from === 'find' || isTab(from) && from !== 'home' && isTab(h)) { trail = [...trail.slice(0, -1), h]; write('replaceState'); }
  else { trail = [...trail, h]; write('pushState'); }
  render(isTab(h) ? 'tab' : 'in');
}
const back = () => trail.length > 1 ? history.back() : false;
// The Android app calls this for the system Back button. It answers whether there was anything to go back to.
window.pipBack = () => { const d = document.querySelector('dialog[open]'); if (d) { d.close(); return true; } return trail.length > 1 ? (history.back(), true) : false; };
addEventListener('popstate', e => {
  const n = trail.length;
  if (e.state && e.state.trail) trail = e.state.trail; else { const h = location.hash.slice(1) || 'home'; trail = [...trail, known(h) ? h : 'home']; write('replaceState'); }
  if (pending) { const p = pending; pending = null; if (p !== here()) return go(p); }
  render(e.hasUAVisualTransition ? 'none' : trail.length < n ? 'out' : 'in');
});
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); go(a.getAttribute('href').slice(1) || 'home');
});
function render(dir) {
  if (shown) scrolls[shown] = scrollY;
  const key = trail.join('/'), first = !shown; shown = key;
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  const draw = () => {
    route(here()); frame(); scrollTo(0, dir === 'out' ? scrolls[key] || 0 : 0);
    if (!first) { const h = document.querySelector('main:not([hidden]) h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } // tells VoiceOver and TalkBack that the screen changed
  };
  if (first || dir === 'none' || calm || !document.startViewTransition) return draw();
  root.dataset.go = dir; document.startViewTransition(draw).finished.catch(() => {}).then(() => { delete root.dataset.go; });
}
// Draws the bar at the top and the tabs at the bottom for the current screen.
let seen = null;
function frame() {
  const h = here(), main = document.querySelector('main:not([hidden])'), h1 = main.querySelector('h1'), up = trail[trail.length - 2], level = !!cur;
  const tab = isTab(h) ? h : canon(h).find(t => t !== 'home' && isTab(t)) || 'home', tabs = isTab(h) || Object.hasOwn(PAGES, h) && ['bugs', 'projects', 'builds'].includes(h);
  $('bar').hidden = h === 'home'; $('back').hidden = isTab(h); $('more').hidden = !level;
  if (up) $('back').setAttribute('aria-label', 'Back to ' + nameOf(up));
  $('tabs').hidden = !tabs; $('tabs').querySelectorAll('a').forEach(a => a.getAttribute('href') === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.title = (h === 'home' ? '' : h1.textContent + ' · ') + 'Pip’s Python games';
  if (!level) $('bartitle').textContent = h1.textContent;
  // the title moves into the bar once the large one has scrolled away
  if (seen) seen.disconnect(); $('bar').classList.toggle('titled', level);
  if (!level && h !== 'home') { seen = new IntersectionObserver(([x]) => $('bar').classList.toggle('titled', !x.isIntersecting), { rootMargin: `-${$('bar').offsetHeight}px 0px 0px` }); seen.observe(h1); }
}
const nameOf = h => { if (isTab(h)) return TABS[h]; const x = flat.find(f => f.id === h); return x ? x.l.t : { bugs: 'Fix the bug', projects: 'Real-life projects', builds: 'Build your own game', daily: 'Daily challenge', review: 'Smart review', predict: 'Predict the output' }[h] || 'the last screen'; };
function start() {
  history.scrollRestoration = 'manual';
  if (history.state && history.state.trail) trail = history.state.trail;
  else { const all = canon(location.hash.slice(1) || 'home'); trail = all.slice(0, 1); write('replaceState'); for (const h of all.slice(1)) { trail = [...trail, h]; write('pushState'); } }
  render('none');
}

// ---- menus and short messages ----
function openMenu() { const m = $('menu'); m.showModal(); m.onclick = e => { if (e.target === m || e.target.closest('button')) m.close(); }; }
let toastTimer = 0;
function toast(text) { const t = $('toast'); t.textContent = text; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3000); }

// ---- sharing ----
const sheet = native || !!navigator.share && matchMedia('(pointer: coarse)').matches; // whether this device has its own share sheet
async function shareLink(url, title) {
  if (!sheet) return copy(url);
  try { native ? await window.Capacitor.nativePromise('Share', 'share', { title, url }) : await navigator.share({ title, url }); } catch {} // closing the sheet also lands here
}
async function sharePicture(blob, name) {
  if (native) {
    try {
      const data = await new Promise((yes, no) => { const r = new FileReader(); r.onload = () => yes(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
      const { uri } = await window.Capacitor.nativePromise('Filesystem', 'writeFile', { path: name, data, directory: 'CACHE' });
      await window.Capacitor.nativePromise('Share', 'share', { files: [uri] });
    } catch (e) { if (!/cancel/i.test(e && e.message || '')) toast('Couldn’t share the picture. Try a screenshot.'); }
    return;
  }
  const f = new File([blob], name, { type: blob.type });
  if (sheet && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch {} return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---- layout that depends on the device ----
// Keeps the bottom controls above the on-screen keyboard.
if (window.visualViewport) { const v = visualViewport, fit = () => { const kb = v.scale > 1.05 ? 0 : Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)); root.style.setProperty('--kb', kb + 'px'); root.classList.toggle('kb', kb > 120); }; v.addEventListener('resize', fit); v.addEventListener('scroll', fit); }
// Android shows a ripple where a control was touched. iPhone dims it, which index.html does on its own.
if (os === 'android') document.addEventListener('pointerdown', e => {
  const b = e.target.closest('button, .go, .dots a, .rows a, .tiles a, .skill, #tabs a, summary'); if (!b || b.disabled) return;
  const r = b.getBoundingClientRect(), s = document.createElement('span'), d = 2 * Math.hypot(r.width, r.height);
  s.className = 'rip'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`; b.append(s); setTimeout(() => s.remove(), 450);
});

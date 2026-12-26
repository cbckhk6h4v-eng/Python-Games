// Draws each game as SVG and replays the recorded events.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INKS = { red: '#f0433a', yellow: '#ffd23f', blue: '#3f8cff', pink: '#ff7ac0' };
const JUICE = { mango: '#ff9d1e', lime: '#9ed23a', berry: '#c2376f' };
let instant = false; // true while redrawing a past step, when nothing should animate
let pace = 1; // below 1 speeds up long replays
let runId = 0; // goes up whenever a replay is cancelled
const wait = ms => instant ? Promise.resolve() : new Promise(r => setTimeout(r, ms * pace));
function tween(ms, f, id) {
  if (instant) { f(1); return Promise.resolve(); }
  ms *= pace;
  return new Promise(r => {
    if (calm) { f(1); return setTimeout(r, ms / 2); }
    const t0 = performance.now();
    (function go(t) { if (id !== runId) return r(); const k = Math.max(0, Math.min(1, (t - t0) / ms)); f(k * k * (3 - 2 * k)); k < 1 ? requestAnimationFrame(go) : r(); })(t0);
  });
}
// Pip's head, facing right, centred on 0,0
const HEAD = `<path d="M30 2h14l7-5M44 2l7 5" stroke="#f0433a" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M-22-17C-4-25 34-19 34 0S-4 25-22 17Z" fill="#2f6fed"/><path d="M-22 17C-4 25 34 19 34 0 26 11 0 15-22 9Z" fill="#1d4bb5"/>
<path d="M-16-12C-6-16 4-16 8-13L-2-6-16-5Z" fill="#ffd23f"/><circle cx="12" cy="-10" r="6.5" fill="#fff"/><circle cx="14" cy="-10" r="3.4" fill="#1d1233"/><circle cx="12" cy="11" r="6.5" fill="#fff"/><circle cx="14" cy="11" r="3.4" fill="#1d1233"/>`;
const body = (d, w, id = '') => `<path ${id && `id="${id}1"`} d="${d}" stroke="#1d4bb5" stroke-width="${w}"/><path ${id && `id="${id}2"`} d="${d}" stroke="#2f6fed" stroke-width="${w * .78}"/><path ${id && `id="${id}3"`} d="${d}" stroke="#ffd23f" stroke-width="${w * .42}" stroke-dasharray="${w * .3} ${w * .75}" stroke-linecap="butt"/>`;
const fruitArt = (k, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` + [
  `<path d="M-13 5C-15-10 2-17 11-9 19 0 10 16-2 15-9 15-13 11-13 5Z" fill="#ff9d1e"/><path d="M-13 5C-13 11-9 15-2 15 8 16 16 5 14-4 10 7-2 11-13 5Z" fill="#ee6a2c"/><path d="M8-11C9-18 16-20 21-18 19-12 14-9 8-11Z" fill="#2f9e55"/>`,
  `<circle r="14" fill="#9ed23a"/><path d="M-13 5A14 14 0 0 0 14 0C8 9-4 11-13 5Z" fill="#6fae22"/><circle cx="-4" cy="-6" r="3" fill="#d9f58c"/><path d="M4-13C8-20 15-20 18-17 15-12 9-10 4-13Z" fill="#2f9e55"/>`,
  `<circle cx="-7" cy="5" r="9" fill="#c2376f"/><circle cx="8" cy="6" r="9" fill="#a0275a"/><circle cx="1" cy="-6" r="9" fill="#dc4c86"/><path d="M0-13C2-20 10-21 14-18 11-12 5-11 0-13Z" fill="#2f9e55"/>`][k] + '</g>';

const STAGES = {
  trail(el, c) {
    const m = parseMap(c.map), S = 60, P = ([x, y]) => [(x + .5) * S, (y + .5) * S];
    // trim wide borders so the squares stay large on a phone
    const xs = [], ys = []; c.map.forEach((r, y) => [...r].forEach((ch, x) => ch !== '#' && (xs.push(x), ys.push(y))));
    const x0 = Math.min(...xs) - .62, y0 = Math.min(...ys) - .8, w = Math.max(...xs) + 1.62 - x0, h = Math.max(...ys) + 1.8 - y0;
    let sand = '', bush = '', fr = '', n = 0;
    for (let y = -1; y <= m.h; y++) for (let x = -1; x <= m.w; x++) {
      const k = x + ',' + y, [cx, cy] = P([x, y]), inside = m.walls.has(k) || x < 0 || y < 0 || x >= m.w || y >= m.h;
      if (!inside) sand += `<rect x="${cx - 31}" y="${cy - 31}" width="62" height="62" rx="9" fill="${(x + y) % 2 ? '#f9dc9c' : '#f3cf85'}"/>`;
      else { const v = (x * 7 + y * 13 + 40) % 3; bush += `<g transform="translate(${cx} ${cy}) rotate(${v * 40})"><circle r="24" fill="#0f5c4a"/><path d="M0-25C10-14 10-4 0 2-10-4-10-14 0-25ZM22 12C8 16 0 10-1 0 10-2 20 2 22 12ZM-22 12C-20 2-10-2 1 0 0 10-8 16-22 12Z" fill="${v ? '#1c7f63' : '#27946f'}"/></g>`; }
    }
    m.fruit.forEach(k => { const [cx, cy] = P(k.split(',').map(Number)); fr += `<g id="f${k.replace(',', '_')}">${fruitArt(n++ % 3, cx, cy)}</g>`; });
    el.innerHTML = `<svg viewBox="${x0 * S} ${y0 * S} ${w * S} ${h * S}" style="background:#0b4a3d" role="img" aria-label="Pip on a sandy path between bushes">${bush}${sand}${fr}<g fill="none" stroke-linejoin="round" stroke-linecap="round">${body('M0 0', 30, 'b')}</g><g id="hd">${HEAD}</g></svg>`;
    const $ = i => el.querySelector('#' + i), hd = $('hd'), bs = [1, 2, 3].map(i => $('b' + i));
    let pts = [P([m.x - .75, m.y]), P([m.x, m.y])], len = 45, ang = 0;
    const draw = () => {
      let left = len, out = [pts[pts.length - 1]];
      for (let i = pts.length - 1; i > 0 && left > 0; i--) { const [ax, ay] = pts[i], [bx, by] = pts[i - 1], d = Math.hypot(ax - bx, ay - by) || .001, t = Math.min(1, left / d); out.push([ax + (bx - ax) * t, ay + (by - ay) * t]); left -= d; }
      const d = 'M' + out.reverse().map(p => p.join(' ')).join('L'); bs.forEach(b => b.setAttribute('d', d));
      const p = pts[pts.length - 1]; hd.setAttribute('transform', `translate(${p}) rotate(${ang}) scale(.82)`);
    };
    draw();
    return async (e, id) => {
      const p = pts[pts.length - 1];
      if (e.k === 'turn') { const a = ang; await tween(230, k => { ang = a + e.by * 90 * k; draw(); }, id); }
      if (e.k === 'move') {
        const q = P([e.x, e.y]), l = len; pts.push(p.slice());
        await tween(270, k => { pts[pts.length - 1] = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; if (e.eat) len = l + 16 * k; draw(); }, id);
        if (e.eat && id === runId) $('f' + e.x + '_' + e.y).remove();
      }
      if (e.k === 'bump') { const r = ang * Math.PI / 180; pts.push(p.slice()); await tween(380, k => { const b = Math.sin(k * Math.PI) * 16; pts[pts.length - 1] = [p[0] + Math.cos(r) * b, p[1] + Math.sin(r) * b]; draw(); }, id); }
    };
  },

  bar(el, c) {
    const v = c.vars || {}, looks = { Ana: ['#8d4f2f', '#2a1520', '#f0433a'], Ben: ['#f0bd94', '#a34a1e', '#0e8f8a'], Cleo: ['#5d3423', '#120b12', '#ffd23f'], Dev: ['#b9794b', '#1d1233', '#ff7ac0'] }[c.who];
    const ask = c.want ? [].concat(c.want) : 'price' in v ? [`${v.cups} cups, at`, `${v.price} coins each`] : 'temp' in v ? ['A lime juice,', `it’s ${v.temp} degrees`] : 'thirst' in v ? ['My thirst is', `${v.thirst} out of 10`] : ['Hello!', `I’m ${c.who}`];
    const st = { cups: [], ice: false, say: '', paid: null, mood: '' };
    const bub = (x, y, w, lines, tail) => `<g><rect x="${x}" y="${y}" width="${w}" height="${lines.length * 25 + 20}" rx="14" fill="#fff"/><path d="${tail}" fill="#fff"/>${lines.map((l, i) => `<text x="${x + w / 2}" y="${y + 29 + i * 25}" text-anchor="middle" font-size="20" font-weight="700" fill="#1d1233">${esc(l)}</text>`).join('')}</g>`;
    const cup = (x, f, s, ice) => `<g transform="translate(${x} 268) scale(${s})"><ellipse cx="2" cy="1" rx="19" ry="4" fill="#00000038"/><path d="M-19-58H19L14 0H-14Z" fill="#ffffffb0"/><path d="M-17.500-42H17.500L14 0H-14Z" fill="${f}"/><path d="M4-42H17.500L14 0H5Z" fill="#00000020"/>${ice ? '<rect x="-12" y="-49" width="13" height="13" rx="3" fill="#e6f7ff" transform="rotate(-12 -6 -42)"/><rect x="1" y="-46" width="13" height="13" rx="3" fill="#cfeeff" transform="rotate(14 7 -40)"/>' : ''}<path d="M4-44L12-80" stroke="#f0433a" stroke-width="5" stroke-linecap="round"/></g>`;
    const draw = () => {
      const n = st.cups.length;
      el.innerHTML = `<svg viewBox="0 0 640 340" font-family="Rubik,sans-serif" role="img" aria-label="${c.who} at the juice bar">
      <rect width="640" height="340" fill="#ff8a5c"/><circle cx="330" cy="150" r="74" fill="#ffe08a"/><rect y="168" width="640" height="110" fill="#6d3fa0"/><path d="M270 178h120M285 192h90M300 206h60" stroke="#ffb37a" stroke-width="5" stroke-linecap="round"/>
      <g fill="none" stroke-linecap="round">${body('M52 300C40 230 130 250 122 176', 46)}</g><g transform="translate(126 158) rotate(-14) scale(1.25)">${HEAD}</g>
      <g transform="translate(520 40) scale(.87)"><path d="M-62 300C-62 226-40 206 0 206S62 226 62 300Z" fill="${looks[2]}"/><path d="M20 209C50 216 62 240 62 300H34C40 260 34 230 20 209Z" fill="#00000022"/><rect x="-13" y="176" width="26" height="40" rx="12" fill="${looks[0]}"/><path d="M-13 196C-4 206 6 206 13 196V204C6 214-6 214-13 204Z" fill="#00000030"/><ellipse cy="150" rx="36" ry="42" fill="${looks[0]}"/><path d="M-39 152C-46 92 46 92 39 152 34 128 12 122-4 126-22 128-34 134-39 152Z" fill="${looks[1]}"/><circle cx="-14" cy="152" r="4" fill="#1d1233"/><circle cx="12" cy="152" r="4" fill="#1d1233"/><path d="${st.mood === 'bad' ? 'M-11 176Q0 167 11 176' : st.mood === 'ok' ? 'M-13 168Q0 186 13 168' : 'M-9 171Q0 176 9 171'}" stroke="#1d1233" stroke-width="4" fill="none" stroke-linecap="round"/></g>
      <rect y="262" width="640" height="78" fill="#7a3b22"/><rect y="262" width="640" height="16" fill="#b4602f"/><path d="M0 306H640M160 278V340M400 278V340" stroke="#5c2a18" stroke-width="3"/>
      ${st.cups.map((s, i) => cup(320 + (i - (n - 1) / 2) * 46, s.f, s.s, s.ice)).join('')}
      ${!n && st.ice ? '<g transform="translate(320 244)"><rect x="-18" y="-4" width="20" height="20" rx="4" fill="#e6f7ff"/><rect x="4" y="0" width="18" height="18" rx="4" fill="#cfeeff"/></g>' : ''}
      ${st.paid !== null ? `<g transform="translate(320 226)"><rect x="-68" y="-32" width="136" height="60" rx="10" fill="#1d1233"/><text y="8" text-anchor="middle" font-size="25" font-weight="700" fill="#ffd23f">${esc(String(st.paid).slice(0, 7))} coins</text></g>` : ''}
      ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M${i * 80} 0h80v34a40 24 0 0 1-80 0Z" fill="${i % 2 ? '#fff4dc' : '#f0433a'}"/>`).join('')}
      ${bub(406, 48, 214, ask, `M512 ${48 + ask.length * 25 + 18}h22l-12 13Z`)}${st.say ? bub(150, 66, 236, [st.say.length > 20 ? st.say.slice(0, 19) + '…' : st.say], 'M176 108h24l-22 16Z') : ''}</svg>`;
    };
    draw();
    return async (e, id) => {
      if (e.k === 'serve') for (let i = 0, fast = instant; i < e.cups && id === runId; i++) { st.cups.push({ f: JUICE[e.fruit], s: 1, ice: e.ice }); draw(); if (!fast) await wait(190); }
      if (e.k === 'pour') st.cups = [{ f: JUICE.mango, s: { small: .75, medium: 1.1, large: 1.5 }[e.size] }];
      if (e.k === 'ice') st.ice = true;
      if (e.k === 'charge') st.paid = e.amount;
      if (e.k === 'say') st.say = e.text || ' ';
      if (e.k === 'mood') st.mood = e.ok ? 'ok' : 'bad';
      if (id === runId) draw(); await wait(e.k === 'mood' ? 650 : 480);
    };
  },

  lights(el, c) {
    const n = c.row.length, two = n > 5, rows = two ? [Math.ceil(n / 2), Math.floor(n / 2)] : [n], pos = [];
    rows.forEach((k, r) => { for (let i = 0; i < k; i++) { const t = (i + .5) / k, x = 30 + 580 * t; pos.push([x, (two ? 26 + r * 118 : 62) + 4 * (two ? 26 : 50) * t * (1 - t)]); } });
    const lamp = ([x, y], i, col, ok) => `<g id="l${i}" transform="translate(${x} ${y})">${col ? `<circle cy="34" r="50" fill="${INKS[col]}" opacity=".22"/>` : ''}<path d="M0 0V12" stroke="#120a24" stroke-width="3"/><path d="M-10 10H10V16H-10ZM-10 54H10V60H-10Z" fill="${col ? '#ffe9b8' : '#120a24'}"/><rect x="-24" y="15" width="48" height="40" rx="19" fill="${col ? INKS[col] : '#43306b'}" ${col ? '' : `stroke="${INKS[c.row[i]]}" stroke-width="3" stroke-dasharray="5 5"`}/>${col ? '<path d="M-8 18C-14 28-14 42-8 52M8 18C14 28 14 42 8 52" stroke="#00000030" stroke-width="3" fill="none"/><ellipse cy="35" rx="6" ry="11" fill="#fff" opacity=".75"/>' : `<text y="41" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${c.row[i][0].toUpperCase()}</text>`}${ok === false ? '<path d="M-12 23L12 47M12 23L-12 47" stroke="#1d1233" stroke-width="7" stroke-linecap="round"/>' : ''}</g>`;
    el.innerHTML = `<svg viewBox="0 0 640 340" font-family="Rubik,sans-serif" role="img" aria-label="${n} lanterns: ${c.row.join(', ')}"><rect width="640" height="340" fill="#2b1a50"/><circle cx="560" cy="52" r="26" fill="#ffe9b8"/><circle cx="550" cy="46" r="24" fill="#2b1a50"/>
    ${[[60, 30], [150, 18], [250, 44], [390, 20], [470, 60], [30, 120], [610, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.500" fill="#ffe9b8"/>`).join('')}
    <path d="M0 262C90 224 170 250 250 238S430 210 640 250V340H0Z" fill="#43246f"/><rect y="286" width="640" height="54" fill="#160d2c"/>
    ${[[60, '#f0433a'], [470, '#ff9d1e']].map(([x, f]) => `<g transform="translate(${x} 0)"><rect x="8" y="268" width="94" height="34" fill="#5a3283"/><path d="M0 268L14 246H96L110 268Z" fill="${f}"/><path d="M24 268L32 246H50L46 268ZM68 268L64 246H82L90 268Z" fill="#fff4dc"/></g>`).join('')}
    <g fill="none" stroke-linecap="round">${body('M210 322C270 292 300 340 360 316', 26)}</g><g transform="translate(366 312) rotate(-28) scale(.72)">${HEAD}</g>
    ${rows.map((k, r) => { const y = two ? 26 + r * 118 : 62, s = two ? 26 : 50; return `<path d="M0 ${y - 6}Q320 ${y + s * 2 + 4} 640 ${y - 6}" stroke="#120a24" stroke-width="4" fill="none"/>`; }).join('')}<g id="ls">${pos.map((p, i) => lamp(p, i)).join('')}</g></svg>`;
    return async e => { if (e.k === 'light') { const g = el.querySelector('#l' + e.i); if (g) g.outerHTML = lamp(pos[e.i], e.i, e.col, e.ok); await wait(330); } };
  }
};

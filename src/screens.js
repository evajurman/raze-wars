// Title and character select. Both are live scenes drawn by the same View as the fight: each one hands it a small pretend sim.
import * as T from 'three';
import { GLYPH, wordW, spots, letter, build, off, streaks, hexRing } from './logo.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { POSES } from './figure.js'; import { MID, N } from './sim.js'; import { NAMES, look, figureOf, hex } from './looks.js'; import { pads, input, key as cue, face as btn } from './input.js'; import { ROSTER, RATES } from './roster.js';
const V = (x, y, z) => new T.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DEG = Math.PI / 180, S16 = 6, BEAT = 24;
const el = document.getElementById('scr'), FONT = '700 176px Bahnschrift,Barlow,"Roboto Condensed","Arial Narrow",sans-serif';
const wide = (fov, v, base = 1.72) => 2 * Math.atan(Math.tan(fov * DEG / 2) * Math.max(1, base / v.cam.aspect)) / DEG; // narrow windows see the same width, not a cropped one
const towers = list => new Map(list.map(([x, z, h], i) => ['s' + i, { id:'s' + i, x, z, h, cells:new Uint8Array(N * N * h).fill(1), ver:1 }]));
const stage = o => ({ stage:1, t:0, stop:0, ev:[], f:[], shots:[], chunks:[], craters:[], fin:null, towers:new Map(), groundH:() => 0, cellAt:() => null, blocked:() => null, phase:'stage', ...o });
const body = (i, c, alt, o = {}) => ({ i, c, alt, x:0, y:0, z:0, vx:0, vy:0, vz:0, fx:1, fz:0, state:'pose', f:0, ground:true, en:100, ...o });
class Screen {
  constructor(g) { this.g = g; this.v = g.view; }
  show() { el.hidden = false; el.className = this.name; document.body.classList.add('screen'); this.v.event({ k:'reset' }, this.sim); this.v.trails.forEach(t => t.pts = []); }
  hide() { el.hidden = true; document.body.classList.remove('screen'); this.v.fig.forEach(f => { delete f.target; delete f.orient; f.root.scale.setScalar(f.sz); }); }
  pose(f, P, k = .3) { this.v.fig[figureOf(f)].target = () => [typeof P === 'string' ? POSES[f.c][P] : P, k]; }
  emit(k, o) { this.sim.ev.push({ k, ...o }); }
  tick() { this.sim.t++; this.sim.ev = []; if (this.sim.stop > 0) this.sim.stop--; else { for (const f of this.sim.f) f.f++; this.step(); } }
}
// ---- TITLE. Eight tower-letters slam down on the beat, then someone is thrown through the last one, for as long as you watch.
const LAND = 12, FIRST = 24, SMASH = FIRST + LAND * 10, LOOP = BEAT * 24, CLOSE = SMASH + BEAT * 20, HOLES = [0, 1.4, 2.6, 3.6, 4.5, 5.1];
export class Title extends Screen {
  constructor(g) {
    super(g); this.name = 'title'; const v = this.v, L = (c, w) => { const m = new LineMaterial({ color:c, linewidth:w, fog:false, resolution:v.res }); (v.extra ??= []).push(m); return m; }, hot = new T.Color(0xffa63d).multiplyScalar(1.7);
    const mats = { front:new T.MeshBasicMaterial({ color:0xd5dee4, ...off, fog:false }), side:new T.MeshLambertMaterial({ color:0x123a5e, emissive:0x081a2c, ...off, flatShading:true, fog:false }), inner:new T.MeshBasicMaterial({ color:0x7a2b08, ...off, fog:false }), thin:L(0x8ea6b6, 1.1), mid:L(0x9fd4f5, 1.8), hot:L(hot, 2.8) };
    this.mats = mats; this.root = new T.Group(); this.root.visible = false; v.sc.add(this.root); const gap = 1.1, w = wordW('RAZE', gap), sx = w / wordW('WARS', gap), eX = w / 2 - GLYPH.E[0]; this.C = V(eX + 6.2, 19.6, 0); this.B = V(eX + 13.8, 17, 13);
    this.letters = []; for (const [word, y, s, o] of [['WARS', 0, sx, 0], ['RAZE', 13.2, 1, 4]]) { const X = spots(word, gap), x0 = -wordW(word, gap) / 2 * s; [...word].forEach((c, n) => { const x = x0 + X[n] * s; const m = new T.Group(); m.position.set(x, y, 0); m.scale.x = s; if (o + n < 7) m.add(build(letter(c, { cell:1, nz:4, dz:1 }), mats)); this.root.add(m); this.letters.push({ m, y, cx:x + GLYPH[c][0] * s / 2 }); }); }
    const jag = (a, b, k) => Math.sin(a * 12.9 + b * 78.2 + k * 3.7) * .8; this.E = HOLES.map(r => { const q = build(letter('E', { cell:1, nz:4, dz:1, has:(a, b, k) => !r || Math.hypot((a - 9.2) * .92, b - 6.4) + jag(a, b, k) > r - (3 - k) * .25 }), mats); q.visible = false; this.letters[7].m.add(q); return q; });
    this.rings = [[6.6, .3, hot, 2.4, .3, 1], [9.5, .26, new T.Color(0xffa63d), 7, .8, 4]].map(([r, th, c, x, y, z]) => { const m = hexRing(r, th, c); m.position.set(this.C.x + x, this.C.y + y, z); m.rotation.y = 1.15; this.root.add(m); return m; });
    const list = []; let s = 21; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = -6; i <= 7; i++) for (let k = 1; k < 5; k++) list.push([i * 24 + 6, -24 - k * 24, 5 + Math.floor(rnd() * 9)]);
    this.sim = stage({ towers:towers(list), fog:.0068, bloom:[.42, .5, .85], at:[16, 2], cam:q => { const t = this.sim.t / 60, a = Math.sin(t * .23) * 1.6, z = this.k < SMASH ? (1 - Math.min(1, this.k / SMASH)) * 5 : 0; q.cp.set(-12 + a, 4.2 + Math.sin(t * .31) * .5, 51 + z); q.ct.set(6, 12.6, 0); q.cf = wide(38, q); q.roll = -.05; const w = q.wire > 0; if (w !== this.inv) { this.inv = w; this.mats.front.color.set(w ? 0x000000 : 0xd5dee4); this.mats.side.color.set(w ? 0 : 0x123a5e); this.mats.side.emissive.set(w ? 0 : 0x081a2c); this.mats.thin.color.set(w ? 0x33383c : 0x8ea6b6); this.mats.mid.color.set(w ? 0xffffff : 0x9fd4f5); } } });
    this.items = ['FIGHT', 'PRACTICE', 'CONTROLS', 'SETTINGS'];
  }
  enter(from = 'start') { // an opening can hand over with enter('smash'): the letters are already standing and the hit is one beat away
    this.k = from === 'smash' ? SMASH - BEAT : from === 'menu' ? SMASH - BEAT : 0; this.open = from === 'menu'; this.on = 0; this.who = 1; this.sim.t = 0; this.sim.slow = 1; this.sim.f = [body(0, 1, 0, { y:-300 }), body(1, 0, 1, { y:-300 })]; this.root.visible = true; this.hole = -1; this.show(); this.v.wire = 0; this.html(); this.place();
    this.g.music.sides = [1, 0]; this.g.music.heat = .3; this.g.music.lead = .2; this.g.music.quiet = false;
  }
  hide() { super.hide(); this.root.visible = false; if (this.str) { this.root.remove(this.str); this.str.geometry.dispose(); this.str.material.dispose(); this.str = null; } }
  html() { el.innerHTML = this.open ? `<nav>${this.items.map((t, i) => `<button data-i="${i}" class="${i === this.on ? 'on' : ''}">${t}</button>`).join('')}</nav>` : `<p class="any">PRESS ANY KEY</p>`; el.onclick = e => { const b = e.target.closest('button'); this.g.music.unlock(); if (b) { this.on = +b.dataset.i; this.go(); } else if (!this.open) this.start(); }; el.onpointerover = e => { const b = e.target.closest('button'); if (b && this.on !== +b.dataset.i) { this.on = +b.dataset.i; this.mark(); } }; }
  mark() { el.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === this.on)); }
  start() { this.open = true; if (this.k < SMASH) { this.k = SMASH - 1; this.sim.t += (BEAT - 1 - this.sim.t % BEAT + BEAT) % BEAT; } this.html(); }
  go() { const n = this.on; if (n < 2) this.g.select(n ? 3 : null); else this.g.panel.show(n === 2 ? 'controls' : 'settings'); }
  move(d) { this.on = (this.on + d + 4) % 4; this.mark(); this.g.music.blip(); }
  key(c) { if (!this.open) return this.start(); if (['KeyW', 'ArrowUp'].includes(c)) this.move(-1); if (['KeyS', 'ArrowDown'].includes(c)) this.move(1); if (['KeyJ', 'Enter', 'Space', 'NumpadEnter'].includes(c)) this.go(); }
  pad(k) { if (k === 'start') k = 'ok'; if (!this.open) return this.start(); if (k === 'u') this.move(-1); if (k === 'd') this.move(1); if (k === 'ok') this.go(); }
  crack(n) { if (n === this.hole) return; this.hole = n; this.E.forEach((q, i) => q.visible = i === n); }
  place() { // where everything is at time k
    const k = this.k; this.letters.forEach((l, i) => { const at = FIRST + LAND * i, u = clamp((k - at + 11) / 11, 0, 1), sq = k >= at && k < at + 8 ? 1 - .08 * Math.cos((k - at) / 8 * Math.PI / 2) : 1; l.m.visible = k > at - 11; l.m.position.y = l.y + (1 - u * u) * 46; l.m.scale.y = sq; });
    if (k < SMASH) this.crack(0); const live = k >= SMASH && k < CLOSE + 20, f = this.sim.f[0], j = k - SMASH; this.rings.forEach((r, i) => { r.visible = live; r.scale.setScalar(Math.min(1, .2 + (j - i * 2) / 9) * (1 + Math.max(0, j) * .0002) * (1 + (1 - this.sim.t % BEAT / BEAT) ** 3 * .03)); r.material.opacity = clamp((CLOSE - k) / 20, 0, 1); }); if (this.str) { this.str.visible = live && j > 2; const q = clamp((CLOSE - k) / 16, 0, 1); this.str.material.opacity = q * (.85 + .15 * Math.sin(this.sim.t * .9)); }
    if (k >= SMASH - 6 && k < CLOSE + 40) { const p = V(), C = this.C, B = this.B; if (k < SMASH) p.set(C.x - 16, C.y + 2, -40).lerp(C, (k - SMASH + 6) / 6); else { p.copy(C).lerp(B, 1 - Math.exp(-j / 5)); p.x += j * .0032; p.y += Math.sin(j * .02) * .18 - .1; const o = k - CLOSE; if (o > 0) { p.x += o * o * .09; p.y += o * o * .03; p.z += o * o * .05; } } f.x = p.x; f.y = p.y - 2.85 * this.v.fig[figureOf(f)].sz / 2.15; f.z = p.z; f.spin = Math.min(1, j / 14); } else f.y = -300;
  }
  smash() { // the hit itself
    const { C, B, v } = this, c = this.who; this.who = (c + 5) % 12; /* a different one each time, all twelve before anyone repeats */ const f = this.sim.f[0] = body(0, c, 0, { ground:false }), g = v.fig[c], q = new T.Quaternion(), e = new T.Euler(); g.root.scale.setScalar(g.sz * 1.95); g.orient = () => { const j = this.k - SMASH; e.set(.1 + Math.sin(j * .011) * .12, Math.PI + .45, -.2 + Math.max(0, 1 - j / 16) * 2.2 + j * .0004, 'YXZ'); g.q.copy(q.setFromEuler(e)); }; this.pose(f, 'hurled', .5); f.vx = 1.2;
    this.crack(5); this.sim.slow = 1; const glow = look(f).glow, S = []; for (let i = 0; i < 44; i++) { const a = R(0, 6.28), r = R(.6, 4), y = Math.sin(a) * r, z = Math.cos(a) * r; S.push({ a:[B.x - 1, B.y + y, B.z + z - 1], b:[C.x + R(-3, 2), C.y + y * .9, z * .8], c:i % 3 ? glow : 0xffa63d }); } if (this.str) { this.root.remove(this.str); this.str.geometry.dispose(); this.str.material.dispose(); } this.str = streaks(S, v.res); this.root.add(this.str);
    for (let i = 0; i < 190; i++) { const t = R(0, 1), a = R(0, 6.28), r = (2.2 + t * 7) * R(.55, 1), p = [C.x + 1 + t * 17, C.y + Math.sin(a) * r + t, Math.cos(a) * r - 2 + t * 16]; if (Math.hypot(p[0] - B.x, p[1] - B.y) < 6.6 && p[2] > 1) continue; v.chunk(C.x + R(-1, 3), C.y + R(-3, 3), R(-2, 2), 0, 0, 0, R(.5, 2) * (1.15 - t * .4), 300); const d = v.d[(v.dn - 1) % v.nD]; d.vx = (p[0] - d.x) / 9; d.vy = (p[1] - d.y) / 9 + .08; d.vz = (p[2] - d.z) / 9; d.white = i % 3 === 0; }
    this.emit('smash', { x:C.x, y:C.y, z:2, dx:.8, dy:0, dz:.6, n:1, by:0, on:0 }); v.sparks(C.x, C.y, 3, 90, 1.6, glow, [.8, .1, .6], 30); this.sim.stop = 9; this.g.music.lead = .2; this.g.music.sides = [c, (c + 1) % 4];
  }
  step() {
    const k = ++this.k; if (this.sim.stop) return; this.letters.forEach((l, i) => { if (k === FIRST + LAND * i) { const y = l.y; this.emit('crash', { cells:[[l.cx - 3, y + .5, 2], [l.cx + 3, y + .5, 2], [l.cx, y + .5, 2]], x:l.cx, y, z:2, vx:0, vz:.15 }); this.heavy = true; } });
    if (k === SMASH) this.smash(); const j = k - SMASH; if (j === 200) this.k += 9; /* makes up for the freeze, so every smash lands on the beat */ if (j > 9 && k < CLOSE) this.sim.slow = Math.max(.02, this.sim.slow * .8); if (k >= CLOSE) { this.sim.slow = Math.min(1, this.sim.slow + .08); const n = k - CLOSE - BEAT; if (n >= 0 && n % S16 === 0 && n / S16 < 6) { this.crack(5 - n / S16); this.v.ring(this.C.x, this.C.y, 3, 8 - n / S16, 0xffa63d, null, 16); this.v.sparks(this.C.x, this.C.y, 3, 18, .6, 0xffa63d); } }
    if (k === SMASH + LOOP - 1) { this.k = SMASH - 1; this.v.fig.forEach(f => { delete f.orient; delete f.target; f.root.scale.setScalar(f.sz); }); } this.place();
  }
  tick() { super.tick(); const e = this.sim.ev.some(q => q.k === 'crash'); this.after = e; }
}
// ---- VICTORY. The winner's name goes up in tower letters, the loser goes through the last one, and the winner lands on top.
const BIG = 1.75, HOLE = { T:[4.6, 4, 3.6], O:[9.4, 10.6, 3.7], R:[5, 7.6, 3.3], K:[9, 8.4, 4], B:[9.2, 6.4, 3.5] }, SIDE = [9.2, 6.4, 5.1]; // where the loser goes through each last letter: [x, y, radius]. Placed so the letter can still be read afterwards
export class Victory extends Screen {
  constructor(g) {
    super(g); this.name = 'victory'; const v = this.v, L = w => { const m = new LineMaterial({ color:0xffffff, linewidth:w, fog:false, resolution:v.res }); (v.extra ??= []).push(m); return m; };
    this.mats = { front:new T.MeshBasicMaterial({ ...off, fog:false }), side:new T.MeshLambertMaterial({ ...off, flatShading:true, fog:false }), inner:new T.MeshBasicMaterial({ color:0x7a2b08, ...off, fog:false }), thin:L(1.1), mid:L(1.8), hot:L(2.8) }; this.mats.hot.color.set(0xffa63d).multiplyScalar(1.7);
    this.root = new T.Group(); this.root.visible = false; v.sc.add(this.root); this.halo = hexRing(11, .26, 0xffa63d); this.root.add(this.halo); this.items = ['REMATCH', 'CHARACTER SELECT', 'TITLE SCREEN'];
    this.sim = stage({ towers:towers([[-46, -40, 9], [-20, -56, 12], [6, -46, 8], [34, -52, 13], [58, -40, 9], [-66, -60, 14]]), fog:.0068, bloom:[.42, .5, .85], at:[10, 4], cam:q => { const t = this.sim.t / 60, z = (1 - Math.min(1, this.k / this.W)) ** 2 * 7; q.cp.set(-13 + Math.sin(t * .23) * 1.8, 4.4 + Math.sin(t * .31) * .4, 45 + z); q.ct.set(2.6, 13.4 - (1.3 - this.sy) * 9, 0); q.cf = wide(41, q); q.roll = -.045; if (q.wire > 0 !== !!this.inv) this.paint(q.wire > 0); } });
  }
  paint(w) { this.inv = w; const c = look(this.win), m = this.mats, C = (x, k = 1) => new T.Color(x).multiplyScalar(k); m.front.color.copy(w ? C(0) : C(c.body)); { const f = m.front.color, l = f.r * .21 + f.g * .72 + f.b * .07; if (l > .54) f.multiplyScalar(.54 / l); } /* pale fighters would glow like lamps */  m.side.color.copy(w ? C(0) : C(c.dark, .75)); m.side.emissive.copy(w ? C(0) : C(c.dark, .3)); m.thin.color.copy(w ? C(0x33383c) : C(c.dark, 1.25)); m.mid.color.copy(w ? C(0xffffff) : C(c.edge)); }
  enter({ sim, by }) {
    this.done = { wins:[...sim.wins], f:sim.f.map(f => ({ c:f.c, alt:f.alt })) }; const a = this.done.f[by], b = this.done.f[1 - by], v = this.v, name = NAMES[a.c], n = name.length, gap = 1.1, W = wordW(name, gap), sx = this.sx = Math.min(1.3, 42.5 / W), sy = this.sy = Math.min(1.3, sx * 1.4); this.by = by; this.k = 0; this.on = 0; this.open = false; this.sim.t = 0; this.sim.stop = 0; this.sim.slow = 1; this.inv = null;
    this.win = body(0, a.c, a.alt, { y:-300, ground:true }); this.lose = body(1, b.c, b.alt, { y:-300, ground:false }); this.sim.f = [this.win, this.lose]; this.paint(false); this.S = Math.ceil((18 + 12 * n) / BEAT) * BEAT; this.W = this.S + BEAT - 9;
    const X = spots(name, gap); const jag = (p, q, k) => Math.sin(p * 12.9 + q * 78.2 + k * 3.7) * .8, tee = name.at(-1) === 'T', hole = HOLE[name.at(-1)] ?? SIDE; this.letters = [...name].map((c, i) => { const m = new T.Group(), x = (X[i] - W / 2) * sx; m.position.x = x; m.scale.set(sx, sy, 1.2); const w0 = build(letter(c, { cell:1, nz:4, dz:1 }), this.mats); m.add(w0); const l = { m, whole:w0, cx:x + GLYPH[c][0] / 2 * sx, x0:x }; if (i === n - 1) { l.broken = build(letter(c, { cell:1, nz:4, dz:1, has:(p, q, k) => Math.hypot((p - hole[0]) * .95, q - hole[1]) + jag(p, q, k) > hole[2] - (3 - k) * .22 }), this.mats); l.broken.visible = false; m.add(l.broken); } this.root.add(m); return l; });
    const last = this.letters[n - 1], st = ROSTER[a.c].stand; this.hit = V(last.x0 + hole[0] * sx, hole[1] * sy, 2); this.out = V(this.hit.x + (tee ? 3.6 : 3.4), Math.max(this.hit.y + 2.6, 10), 9); this.top = V(this.letters[st[0]].x0 + st[1] * sx, 12 * sy, .3); this.halo.position.set(this.top.x, this.top.y + 6, -2); this.halo.visible = false;
    for (const [f, s] of [[this.win, this.big(this.win)], [this.lose, 1.5]]) { const g = v.fig[figureOf(f)]; g.root.scale.setScalar(g.sz * s); } this.win.fx = Math.cos(72 * DEG); this.win.fz = Math.sin(72 * DEG); { const g = v.fig[figureOf(this.lose)], q = new T.Quaternion(), e = new T.Euler(); g.orient = () => { const j = this.k - this.S; e.set(.1 + Math.sin(j * .011) * .12, Math.PI + .9, -.35 + Math.max(0, 1 - j / 16) * 2 + Math.sin(j * .007) * .1, 'YXZ'); g.q.copy(q.setFromEuler(e)); }; } this.pose(this.lose, 'hurled', .5); this.pose(this.win, 'heavyh', .6);
    this.root.visible = true; this.show(); v.wire = 0; el.innerHTML = ''; el.onclick = null; el.onpointerover = null; this.place(); const m = this.g.music; m.sides = [a.c, b.c]; m.lead = 0; m.heat = .7; m.quiet = false; m.queue = [];
  }
  hide() { super.hide(); this.root.visible = false; for (const l of this.letters ?? []) { this.root.remove(l.m); l.m.traverse(o => o.geometry?.dispose()); } this.letters = []; }
  big(f) { return BIG * Math.min(1, 2.36 / this.v.fig[figureOf(f)].sz); } // the giants shrink a little to stay in the picture
  foot(f) { return this.v.fig[figureOf(f)].sz * (1.32 * this.big(f) - 2.85 / 2.15); } // from the soles up to where the body is placed
  place() {
    const k = this.k, f = this.win, o = this.lose; this.letters.forEach((l, i) => { const at = 18 + 12 * i, u = clamp((k - at + 11) / 11, 0, 1); l.m.visible = k > at - 11; l.m.position.y = (1 - u * u) * 46; l.m.scale.y = this.sy * (k >= at && k < at + 8 ? 1 - .08 * Math.cos((k - at) / 8 * Math.PI / 2) : 1); });
    const j = k - this.S; if (j > -6) { const p = V(), H = this.hit; if (j < 0) p.set(H.x - 14, H.y + 2, -40).lerp(H, (j + 6) / 6); else { p.copy(H).lerp(this.out, 1 - Math.exp(-j / 5)); p.x += Math.sin(j * .004) * .8; p.y += Math.sin(j * .017) * .25; } o.x = p.x; o.y = p.y - 2.85 * this.v.fig[figureOf(o)].sz / 2.15; o.z = p.z; }
    const w = this.W - k; if (w < 14) { f.x = this.top.x; f.z = this.top.z; f.y = this.top.y + this.foot(f) + Math.max(0, w) * 4; f.vy = w > 0 ? -2 : 0; } this.halo.visible = k >= this.W; this.halo.scale.setScalar(Math.min(1, .2 + (k - this.W) / 9) * (1 + (1 - this.sim.t % BEAT / BEAT) ** 3 * .04));
  }
  step() {
    const k = ++this.k, v = this.v, n = this.letters.length; this.letters.forEach((l, i) => { if (k === 18 + 12 * i) this.emit('crash', { cells:[[l.cx - 3, .5, 3], [l.cx + 3, .5, 3], [l.cx, .5, 3]], x:l.cx, y:0, z:3, vx:0, vz:.15 }); });
    if (k === this.S) { const l = this.letters[n - 1], H = this.hit, c = look(this.lose).glow; l.whole.visible = false; l.broken.visible = true; for (let i = 0; i < 120; i++) { const t = R(0, 1), a = R(0, 6.28), r = 1.5 + t * 6; v.chunk(H.x + R(-2, 2), H.y + R(-2.5, 2.5), R(-1, 2), (t * 7 + Math.cos(a) * r * .4) / 9, (Math.sin(a) * r * .8) / 9 + .08, (t * 12) / 9, R(.4, 1.8), 320); } this.emit('smash', { x:H.x, y:H.y, z:3, dx:.6, dy:0, dz:.8, n:1, by:0, on:1 }); v.sparks(H.x, H.y, 4, 80, 1.5, c, [.6, .1, .8], 30); this.sim.stop = 9; }
    if (k > this.S + 9) this.sim.slow = Math.max(.02, this.sim.slow * .8);
    if (k === this.W) { this.v.shake = 14; const p = this.top, c = look(this.win).glow; this.win.f = 0; this.pose(this.win, 'heavyh', .9); v.ring(p.x, p.y + .3, p.z, 16, c, [0, 1, 0], 30); v.ring(p.x, p.y + .5, p.z, 9, 0xffffff, [0, 1, 0], 22); v.sparks(p.x, p.y + 1, p.z, 90, 1.5, c, [0, .5, 0], 32); this.emit('land', { x:p.x, y:p.y, z:p.z, by:0 }); this.g.music.queue.push({ c:this.win.c, n:4, big:1 }, { c:this.win.c, n:7, big:1 }); }
    if (k === this.W + 9) { const f = this.win, P = POSES[f.c].launchh, l = structuredClone(P); v.fig[figureOf(f)].target = () => { const w = Math.sin(this.sim.t / 48 * Math.PI * 2) * .035; for (const j of ['p', 'c', 'h', 'hR', 'hL']) l[j][1] = P[j][1] + w * (j === 'p' ? .5 : 1.2); return [l, .3]; }; v.ring(f.x, this.top.y + 7, 1, 13, look(f).glow, null, 26); }
    if (k === this.W + 12) this.html(); if (k === this.W + 24) { this.open = true; el.querySelector('nav').hidden = false; } this.place();
  }
  html() { const { wins, f } = this.done, g = this.g, two = g.p2 === 'human', tag = two ? ['P1', 'P2'] : ['YOU', 'RIVAL'], pip = (n, r) => [0, 1].map(i => `<s class="${(r ? 1 - i : i) < n ? 'on' : ''}"></s>`).join('');
    el.innerHTML = `<h2>WINS</h2><div class="score"><span class="tag">${tag[0]}</span>${NAMES[f[0].c]}${pip(wins[0])}<i></i>${pip(wins[1], 1)}${NAMES[f[1].c]}<span class="tag r">${tag[1]}</span></div>` ; const nav = el.appendChild(document.createElement('nav')); nav.hidden = !this.open; nav.innerHTML = this.items.map((t, i) => `<button data-i="${i}" class="${i === this.on ? 'on' : ''}">${t}</button>`).join('');
    el.onclick = e => { const b = e.target.closest('button'); g.music.unlock(); if (b) { this.on = +b.dataset.i; this.go(); } }; el.onpointerover = e => { const b = e.target.closest('button'); if (b && this.on !== +b.dataset.i) { this.on = +b.dataset.i; this.mark(); } }; }
  mark() { el.querySelectorAll('nav button').forEach((b, i) => b.classList.toggle('on', i === this.on)); }
  move(d) { if (!this.open) return; this.on = (this.on + d + 3) % 3; this.mark(); this.g.music.blip(); }
  go() { if (!this.open || this.k < this.W + 40) return; const g = this.g; if (this.on === 0) { g.fresh(); g.paused = false; } else if (this.on === 1) g.select(g.p2 === 'human' ? 4 : g.level); else g.title('menu'); } // the short wait keeps a mashed J from skipping the moment
  key(c) { if (['KeyW', 'ArrowUp'].includes(c)) this.move(-1); if (['KeyS', 'ArrowDown'].includes(c)) this.move(1); if (['KeyJ', 'Enter', 'Space', 'Comma', 'NumpadEnter'].includes(c)) this.go(); }
  pad(k) { if (k === 'u') this.move(-1); if (k === 'd') this.move(1); if (k === 'ok' || k === 'start') this.go(); }
}
// ---- CHARACTER SELECT. Every pick slams into its own crater and throws the last one out of it.
const OPP = ['CPU Easy', 'CPU Normal', 'CPU Hard', 'Practice', 'Player 2'], ROW = 6, YAW = [28, 146];
export class Select extends Screen {
  constructor(g) {
    super(g); this.name = 'select'; this.X = [-6.3, 6.1]; const pits = [0, 1].map(() => ({ x:0, z:0, r:0, d:0 }));
    this.words = new T.Scene(); this.sim = stage({ calm:1, over:this.words, craters:pits, towers:towers([[-15, -34, 8], [10, -44, 11], [34, -30, 7], [-40, -28, 10], [-4, -60, 13]]), at:[0, 0], groundH:(x, z) => { let h = 0; for (const c of pits) if (c.r > 0) { const d = Math.hypot(x - c.x, z - c.z) / c.r; if (d < 1) h -= c.d * (1 - d * d); } return h; },
      cam:q => { const t = this.sim.t / 60, z = this.clash ? Math.min(1, this.clash / 20) : 0; q.cp.set(Math.sin(t * .4) * .35, 5.2 + Math.sin(t * .27) * .15 - z * 2, 19.2 - z * 4); q.ct.set(0, 1.3 - clamp((1.6 - q.cam.aspect) / .45, 0, 1), 0); q.cf = wide(36, q, 1.7); q.roll = 0; this.names(q); } });
    this.plates = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map:t, transparent:true, fog:false, depthWrite:false })); m.visible = false; m.renderOrder = 1; this.words.add(m); return { c, t, m, pop:0 }; });
  }
  enter(mode) {
    const g = this.g; this.mode = mode ?? (g.p2 === 'human' ? 4 : g.p2 === 'dummy' ? g.level : g.level); this.lock = [false, false]; this.clash = 0; this.sim.calm = 1; this.pick = [...g.chars]; this.alt = [...g.alts]; this.fix(1); this.sim.t = 0; this.sim.stop = 0; this.outs = []; this.sim.craters.forEach(c => c.r = 0);
    this.side = [0, 1].map(i => ({ cur:null, next:null, at:0 })); this.sim.f = [0, 1].map(i => body(i, this.pick[i], this.alt[i], { y:-300 })); this.faces ??= []; for (const f of this.sim.f) this.photo(figureOf(f)); this.show(); this.plates.forEach(p => p.m.visible = false); this.drop(0, 12); this.drop(1, 36); this.html(); g.music.sides = [...this.pick]; g.music.heat = .4; g.music.lead = .5; g.music.quiet = false;
  }
  hide() { super.hide(); this.plates.forEach(p => p.m.visible = false); }
  get two() { return this.mode === 4; }
  fix(i) { if (this.pick[0] === this.pick[1] && this.alt[0] === this.alt[1]) this.alt[i] ^= 1; } // two of the same fighter never share a colour
  drop(i, wait = 9) { const s = this.side[i], t = this.sim.t; if (!s.next || s.at - t < 4) s.at = Math.ceil((t + wait) / S16) * S16; s.next = body(i, this.pick[i], this.alt[i], { x:this.X[i], y:60, z:i ? 1.4 : 0, fx:Math.cos(YAW[i] * DEG), fz:Math.sin(YAW[i] * DEG), ground:false }); }
  land(i) {
    const s = this.side[i], n = s.next, old = s.cur, pit = this.sim.craters[i], [r, d] = ROSTER[n.c].pit; s.next = null; s.cur = n; n.f = 0; n.ground = true; n.y = 0; n.vy = 0; Object.assign(pit, { x:n.x, z:n.z, r:.1, R:r, d, k:0 }); this.outs = this.outs.filter(o => figureOf(o) !== figureOf(n));
    if (old && figureOf(old) !== figureOf(n)) { const q = i ? 1 : -1; Object.assign(old, { state:'hurled', f:0, ground:false, vx:q * .62, vy:.95, vz:-.75, y:1 }); delete this.v.fig[figureOf(old)].target; this.outs.push(old); }
    this.pose(n, 'heavyh', .9); this.emit('crater', { x:n.x, y:0, z:n.z, r:r * .8, n:34, by:i, on:i }); this.sim.stop = 4; this.paint(i); this.html();
  }
  step() {
    const t = this.sim.t; this.side.forEach((s, i) => {
      const n = s.next; if (n) { const u = s.at - t; if (u <= 0) this.land(i); else { n.y = Math.min(60, u * 4.2); n.vy = -2; this.pose(n, 'heavyh', .6); } }
      const c = s.cur, p = this.sim.craters[i]; if (p.R) { p.k = Math.min(1, p.k + .14); p.r = p.R * (1 - (1 - p.k) ** 3); } if (c && !this.clash) { c.x = this.X[i]; p.x = c.x; c.y = this.sim.groundH(c.x, c.z) + .1; if (c.f === 9) this.rest(i); }
    });
    for (const o of this.outs) { o.x += o.vx; o.y += o.vy; o.z += o.vz; o.vy -= .035; } this.outs = this.outs.filter(o => o.f < 60 && o.z > -80);
    if (this.clash) this.rush(); else this.develop(); this.arrange();
  }
  rest(i) { const f = this.side[i].cur, { pose, win } = ROSTER[f.c], P = POSES[f.c][this.lock[i] ? win : pose] ?? POSES[f.c].idle, l = structuredClone(P); this.v.fig[figureOf(f)].target = () => { const w = Math.sin(this.sim.t / 48 * Math.PI * 2) * .035; for (const j of ['p', 'c', 'h', 'hR', 'hL']) l[j][1] = P[j][1] + w * (j === 'p' ? .5 : 1.2); return [l, this.lock[i] ? .4 : .22]; }; }
  arrange() { // fighter 0 and 1 first (effects look them up by side), then whoever is falling in or flying out
    const l = this.side.map((s, i) => s.cur ?? s.next ?? body(i, 0, 0, { y:-300 })), seen = new Set(l.map(figureOf)); for (const e of [...this.side.map((s, i) => s.cur && s.next), ...this.outs]) if (e && !seen.has(figureOf(e))) { seen.add(figureOf(e)); l.push(e); } this.sim.f = l;
  }
  rush() { const k = ++this.clash; this.side.forEach((s, i) => { const c = s.cur, q = i ? -1 : 1; if (k === 2) { c.fx = q; c.fz = 0; c.state = 'dash'; delete this.v.fig[figureOf(c)].target; c.ground = false; } if (k > 8 && k <= 20) { c.vx = q * 1.2; const u = ((k - 8) / 12) ** 2; c.x = this.X[i] + (q * -1.5 - this.X[i]) * u; c.z *= .85; c.y = .8; } });
    if (k === 20) { this.emit('heavy', { x:0, y:MID + 1, z:0, dx:0, dy:0, dz:1, pow:3, by:0, on:1 }); this.sim.calm = 0; this.v.flash(this.sim, 14); this.sim.stop = 10; } if (k === 28) this.g.begin(this.pick, this.alt, this.mode); }
  // ---- picking
  active() { return this.two ? null : this.lock[0] ? 1 : 0; }
  who(player) { return this.two ? player : this.active(); }
  turn(p, d) { const i = this.who(p); if (this.lock[i] || this.clash) return; this.set(i, d === ROW ? (this.pick[i] + ROW) % NAMES.length : Math.floor(this.pick[i] / ROW) * ROW + (this.pick[i] + d + ROW) % ROW); } // d is one step along the row, or ROW for the other row
  set(i, c) { if (c === this.pick[i]) return; this.pick[i] = c; this.alt[i] = 0; this.fix(i); this.g.music.sides = [...this.pick]; this.g.music.lead = i ? .75 : .25; this.drop(i); this.html(); }
  shade(p) { const i = this.who(p); if (this.lock[i] || this.clash) return; this.alt[i] ^= 1; this.fix(1 - i) ; if (this.side[1 - i].cur && this.side[1 - i].cur.alt !== this.alt[1 - i]) this.drop(1 - i, 15); this.drop(i); this.html(); }
  ok(p) { if (this.clash) return; const i = this.who(p); if (this.lock[0] && this.lock[1]) return this.fight(); if (this.lock[i]) return; this.lock[i] = true; const f = this.side[i].cur; if (f && !this.side[i].next) { this.rest(i); this.v.ring(f.x, 2.5, f.z, 9, look(f).glow, null, 24); this.v.ring(f.x, .5, f.z, 14, 0xffffff, [0, 1, 0], 28); this.v.sparks(f.x, 3, f.z, 40, .9, look(f).glow); this.v.shake = 6; } this.g.music.queue.push({ c:this.pick[i], n:4, big:1 }); this.html(); }
  back(p) { if (this.clash) return; const i = this.two ? p : this.lock[1] ? 1 : 0; if (this.lock[i]) { this.lock[i] = false; if (this.side[i].cur) this.rest(i); this.html(); } else this.g.title('menu'); }
  opp(d) { if (this.clash) return; this.to((this.mode + d + 5) % 5); }
  to(m) { this.mode = m; this.lock[1] = false; if (this.side[1].cur) this.rest(1); this.g.music.blip(); this.html(); }
  fight() { if (this.side.some(s => s.next || !s.cur)) return; this.clash = 1; el.classList.add('clash'); }
  key(c) { const p1 = { KeyA:() => this.turn(0, -1), KeyD:() => this.turn(0, 1), KeyW:() => this.turn(0, ROW), KeyS:() => this.turn(0, ROW), KeyQ:() => this.opp(-1), KeyE:() => this.opp(1), KeyJ:() => this.ok(0), Enter:() => this.ok(0), Space:() => this.ok(0), KeyK:() => this.shade(0), KeyL:() => this.back(0), Escape:() => this.back(0) }, q = this.two ? 1 : 0, p2 = { ArrowLeft:() => this.turn(q, -1), ArrowRight:() => this.turn(q, 1), ArrowUp:() => this.turn(q, ROW), ArrowDown:() => this.turn(q, ROW), Comma:() => this.ok(q), Period:() => this.shade(q), Slash:() => this.back(q) }; (p1[c] ?? p2[c])?.(); }
  pad(k, n) { const p = this.two && pads() < 2 ? 1 : Math.min(1, n); ({ l:() => this.turn(p, -1), r:() => this.turn(p, 1), u:() => this.turn(p, ROW), d:() => this.turn(p, ROW), lb:() => this.opp(-1), rb:() => this.opp(1), ok:() => this.ok(p), start:() => this.ok(p), no:() => this.back(p), top:() => this.shade(p), alt:() => this.shade(p) })[k]?.(); }
  redraw() { if (!this.clash) this.html(); }
  // ---- drawing
  paint(i) { const p = this.plates[i], x = p.c.getContext('2d'), s = NAMES[this.pick[i]]; x.clearRect(0, 0, 1024, 256); x.font = FONT; try { x.fontStretch = 'condensed'; x.letterSpacing = '-3px'; } catch {} x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.textAlign = i ? 'right' : 'left'; x.fillText(s, i ? 1020 : 4, 200); p.t.needsUpdate = true; p.pop = 1; p.m.visible = true; }
  at(q) { const m = this.mx ??= new T.Matrix4(); m.lookAt(q.cp, q.ct, V(0, 1, 0)); return (this.rot ??= new T.Quaternion()).setFromRotationMatrix(m); }
  names(q) { const D = 24, h = 2 * D * Math.tan(q.cf * DEG / 2), w = h * q.cam.aspect, u = Math.min(w / 1600, h / 900); this.X = [-6.3, 6.1].map(x => x * clamp(q.cam.aspect / 1.78, .92, 1.2)); this.plates.forEach((p, i) => { p.pop *= .8; const s = 1 + p.pop * .25, W = 1024 * u * s, H = 256 * u * s; p.m.scale.set(W, H, 1); p.m.position.set((i ? 1 : -1) * (w / 2 - 36 * u - W / 2), h / 2 - 72 * u - 128 * u, -D).applyQuaternion(this.at(q)).add(q.cp); p.m.quaternion.copy(this.rot); if (this.clash > 2) p.m.visible = false; }); }
  // the roster photos. 24 looks are too many to build at once, so the two on stage are taken first and the rest follow a few per frame; until then a tile shows its fighter's colour
  develop() { if (this.shot) return; const t0 = performance.now(), all = NAMES.length * 2; let n = 0; while (n < all && this.faces[n]) n++; if (n === all) return void (this.shot = true); do this.photo(n++); while (n < all && performance.now() - t0 < 5); }
  photo(n) {
    if (this.faces[n]) return; const v = this.v, g = v.fig[n], r = v.r, all = NAMES.length, c = n % all, f = body(0, c, n >= all ? 1 : 0, { fx:Math.cos(58 * DEG), fz:Math.sin(58 * DEG) }), had = g.target, turn = g.orient, was = structuredClone(g.pose), size = g.root.scale.x, [fov, dx, dy] = ROSTER[c].face, kids = v.sc.children, keep = kids.map(o => o.visible), bg = v.sc.background, cam = this.lens ??= new T.PerspectiveCamera(22, 176 / 114, .1, 100);
    kids.forEach(o => { if (!o.isLight) o.visible = false; }); r.setRenderTarget(null); delete g.orient; g.target = () => [POSES[c].idle, 1]; g.root.scale.setScalar(g.sz); for (let i = 0; i < 30; i++) g.tick(f, this.sim); g.draw(f, this.sim, false);
    const h = g.joint('h'), px = r.getPixelRatio(), W = Math.min(704, r.domElement.width), H = Math.min(456, r.domElement.height), q = document.createElement('canvas'); cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(h.x, h.y, h.z + 9); cam.lookAt(h.x + dx, h.y - dy, h.z); v.sc.background = new T.Color(look(f).dark).multiplyScalar(.75);
    r.setViewport(0, 0, W / px, H / px); r.render(v.sc, cam); q.width = 352; q.height = 228; q.getContext('2d').drawImage(r.domElement, 0, r.domElement.height - H, W, H, 0, 0, 352, 228); this.faces[n] = q.toDataURL('image/jpeg', .9); r.setViewport(0, 0, r.domElement.width / px, r.domElement.height / px);
    if (had) g.target = had; else delete g.target; if (turn) g.orient = turn; g.pose = was; g.root.scale.setScalar(size); g.root.visible = false; v.sc.background = bg; kids.forEach((o, i) => { if (i < keep.length) o.visible = keep[i]; }); el.querySelectorAll(`[data-f="${n}"]`).forEach(e => e.style.backgroundImage = `url(${this.faces[n]})`);
  }
  tile(c, alt) { const n = c + NAMES.length * alt, k = look({ c, alt }); return `data-f="${n}" style="background-color:${hex(k.dark)};background-image:${this.faces[n] ? `url(${this.faces[n]})` : `linear-gradient(115deg,${hex(k.dark)} 45%,${hex(k.body)})`}"`; }
  html() {
    const { pick, alt, lock, two, mode } = this, tag = two ? ['P1', 'P2'] : ['YOU', mode === 3 ? 'PARTNER' : 'RIVAL'], a = this.active(), col = i => hex(look({ c:pick[i], alt:alt[i] }).glow), both = lock[0] && lock[1], dev = i => two && i ? (pads() ? 'pad' : 'keys2') : two && pads() < 2 ? 'keys' : input.device, K = (k, i = 0) => dev(i) === 'keys2' ? `<kbd>${{ OK:',', K:'.', COLOUR:'.', A:'←', D:'→', W:'↑', S:'↓', BACK:'/' }[k] ?? k}</kbd>` : cue(k, dev(i)), bar = (v, i) => `<i style="--c:${col(i)}" class="${i ? '' : 'l'}">${(i ? [1, 2, 3, 4, 5] : [5, 4, 3, 2, 1]).map(n => `<u class="${n <= v ? 'on' : ''}"></u>`).join('')}</i>`, turnOf = i => !lock[i] && (two || a === i), cap = (t, i) => t.replace(/((?:hold|tap) )?\bK\b/gi, (m, h) => `<span class="nb">${h ?? ''}${K('K', i)}</span>`), flip = (k, n) => dev(0) === 'pad' || two && pads() ? `<kbd>${btn(n)}</kbd>` : `<kbd>${k}</kbd>`, four = i => ['W', 'A', 'S', 'D'].map(k => K(k, i)).join('');
    el.innerHTML = [0, 1].map(i => `<span class="tag s${i} ${turnOf(i) ? 'now' : ''}">${tag[i]}${lock[i] ? ' READY' : ''}</span><div class="mv m${i}">${ROSTER[pick[i]].moves.map(([h, t]) => `<span>${cap(h, i)}</span><span>${cap(t, i)}</span>`).join('')}</div>`).join('')
      + `<div class="mid">${both ? `<button class="go" data-a="go">FIGHT ${K('OK')}</button>` : two ? [0, 1].map(i => `<button class="go ${i ? 'r' : ''}" data-a="ok" data-i="${i}">${lock[i] ? 'READY' : `${tag[i]} LOCK IN ${K('OK', i)}`}</button>`).join('') : `<button class="go ${a ? 'r' : ''}" data-a="ok" data-i="0">${a ? `LOCK IN ${tag[1]}` : 'LOCK IN'} ${K('OK')}</button>`}</div>`
      + `<div class="vs">${RATES.map(([k, t]) => bar(ROSTER[pick[0]].rate[k], 0) + `<b>${t}</b>` + bar(ROSTER[pick[1]].rate[k], 1)).join('')}</div>`
      + `<div class="ros">${NAMES.map((n, c) => { const on = [0, 1].filter(i => pick[i] === c), w = on.length ? alt[on.length > 1 ? 0 : on[0]] : 0; return `<button data-c="${c}" class="${on.map(i => 'o' + i).join(' ')}" ${this.tile(c, w)}>${on.length > 1 ? `<em ${this.tile(c, alt[1])}></em>` : ''}${on.map(i => `<span class="tag t${i}">${tag[i]}</span>`).join('')}<b>${n}</b></button>`; }).join('')}</div>`
      + `<footer><div class="opp">${flip('Q', 4)}${OPP.map((o, i) => `<button data-a="opp" data-i="${i}" class="${i === mode ? 'on' : ''}">${o}</button>`).join('')}${flip('E', 5)}</div><div class="keys"><span>${four(0)}${two ? '<s></s>' + four(1) : ''} fighter</span><span>${K('COLOUR')}${two ? '<s></s>' + K('COLOUR', 1) : ''} colour</span><span>${K('BACK')} back</span></div></footer>`;
    el.onpointerover = null; el.onclick = e => { const b = e.target.closest('button'); if (!b) return; this.g.music.unlock(); const d = b.dataset; if (d.c != null) { const i = two ? (lock[0] ? 1 : 0) : a; if (i != null && !lock[i] && !this.clash) pick[i] === +d.c ? this.ok(i) : this.set(i, +d.c); } else if (d.a === 'opp') this.to(+d.i); else if (d.a === 'go') this.fight(); else this.ok(+d.i); };
  }
}

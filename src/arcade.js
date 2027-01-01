// Arcade mode: a run of fights that gets harder, and the three screens only it uses. The title, the fights and the last victory screen are shared with everything else.
import * as T from 'three';
import { GLYPH, wordW, spots, letter, build, off, hexRing } from './logo.js'; import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { Screen, body, stage, towers, wide, clamp, V, R, el, DEG, BEAT } from './screens.js';
import { POSES } from './figure.js'; import { N, MID, PITCH, RADIUS } from './sim.js'; import { NAMES, look, figureOf, hex } from './looks.js'; import { input, key as cue, face as btn } from './input.js'; import { ROSTER, RATES } from './roster.js'; import { TIERS, coat, plan, shuffled, clock } from './run.js';
const press = (l, c) => l.includes(c), OK = ['KeyJ', 'Enter', 'Space', 'NumpadEnter', 'Comma'], UP = ['KeyW', 'ArrowUp'], DOWN = ['KeyS', 'ArrowDown'], LEFT = ['KeyA', 'ArrowLeft', 'KeyQ'], RIGHT = ['KeyD', 'ArrowRight', 'KeyE'];
// ---- FIRST HIT: pick a fighter by watching them throw your first opponent through a building.
const HIT = 12, HOLD = 14, SPOT = { you:[-.6, 10.4, 0], foe:[8.3, 10.7, 1.5], wall:[11.5, -11, 10] };
export class First extends Screen {
  constructor(g) {
    super(g); this.name = 'first'; this.sim = stage({ towers:towers([[...SPOT.wall], [-7, -30, 9], [32, -34, 9], [8, -48, 14], [-30, -52, 12], [52, -56, 15]]), at:[4, 0], cam:q => { const t = this.sim.t / 60, a = q.cam.aspect, z = Math.max(0, this.go ?? 0) / 30; q.cp.set(1.5 + Math.sin(t * .35) * .5, 11.2 + Math.sin(t * .27) * .3, 18.5 - z * 5); q.ct.set(.2 - Math.max(0, 1.6 - a) * 3, 13, 0); q.cf = wide(42, q); q.roll = .07; } });
  }
  enter() { const g = this.g; this.pick = g.run?.c ?? g.chars[0]; this.alt = (g.run?.alt ?? g.alts[0]) % 2; this.tier = g.run?.tier ?? this.tier ?? Math.min(2, g.level); this.order = shuffled(); this.go = null; this.sim.t = 0; this.sim.stop = 0; this.sim.slow = 1; this.sim.f = []; this.show(); this.v.wire = 0; g.music.heat = .4; g.music.lead = .3; g.music.quiet = false; this.html(); this.play(); }
  get foe() { return this.order.find(c => c !== this.pick); }
  play() { // wind the scene back and hit them again, on the beat
    const s = this.sim, w = s.towers.get('s0'); for (const f of s.f) delete this.v.fig[figureOf(f)].target; w.cells.fill(1); w.ver++; s.slow = 1; s.stop = 0; const wait = (6 - (s.t + HIT) % 6) % 6; this.k = -wait; this.v.d.forEach(d => d.life = 0); this.v.sp.forEach(q => q.t = 0); if (this.spark) this.spark.t = 1; this.spark = null;
    const a = body(0, this.pick, this.alt, { ground:false, fx:Math.cos(-14 * DEG), fz:-Math.sin(-14 * DEG), state:'dash' }), o = body(1, this.foe, coat(this.foe, this.pick, this.alt), { ground:false, fx:Math.cos(172 * DEG), fz:Math.sin(172 * DEG), state:'pose' }); s.f = [a, o]; this.pose(o, 'fall', 1); this.g.music.sides = [this.pick, this.foe]; this.place();
  }
  place() { const k = this.k, [a, o] = this.sim.f, Y = SPOT.you, F = SPOT.foe, u = clamp(k / HIT, 0, 1), sz = f => this.v.fig[figureOf(f)].sz / 2.15; a.x = Y[0] - (1 - u) * 26; a.y = Y[1] + (1 - u) * 1.5 - (sz(a) - 1) * 2.6; a.z = Y[2] + (1 - u) * 9; const j = clamp((k - HIT) / HOLD, 0, 1), e = 1 - (1 - j) ** 3; o.x = 5.4 + (F[0] - 5.4) * e; o.y = F[1] - (1 - e) * .5 - (sz(o) - 1) * 2.6; o.z = F[2] * e; if (this.go > 0) { const g = this.go; o.x += g * g * .03; o.y += g * .25; o.z -= g * g * .05; a.x += g * .3; } }
  step() {
    const k = ++this.k, s = this.sim, v = this.v, [a, o] = s.f; if (k === HIT - 5) { a.state = 'pose'; this.pose(a, 'smashw', .7); }
    if (k === HIT) { const c = look(a).glow, w = s.towers.get('s0'), H = [5.1, 13.6, 1.6]; a.f = 0; this.pose(a, 'smashh', .95); o.state = 'hurled'; o.f = 0; o.vx = 1.8; o.vy = .35; o.vz = .3; delete v.fig[figureOf(o)].target; this.pose(o, 'hurled', .5);
      for (let j = 0; j < w.h; j++) for (let q = 0; q < N; q++) for (let i = 0; i < N; i++) if (Math.hypot((i - 1.5) * 2.5 + 2, (j + .5) * 2.5 - 14) <= 4.2 + (i * 7 + j * 3 + q * 5) % 4 * .35) w.cells[(j * N + q) * N + i] = 0; w.ver++;
      for (let i = 0; i < 95; i++) { const u = Math.random(), b = R(0, 6.28), r = 3.6 + u * 7, p = [10.2 + Math.cos(b) * r * .75, 13.5 + Math.sin(b) * r * .8, -5 + u * 9]; v.chunk(10, 13.5, -8, 0, 0, 0, R(.5, 1.9), 320); const d = v.d[(v.dn - 1) % v.nD]; d.vx = (p[0] - 10) / 13; d.vy = (p[1] - 13.5) / 13 + .1; d.vz = (p[2] + 8) / 13; if (p[0] < 7.5 && p[2] > -3) d.life = 0; } // nothing in front of the one you are choosing
      this.emit('heavy', { x:H[0], y:H[1], z:H[2], dx:.9, dy:.1, dz:.2, pow:3, by:0, on:1 }); v.sparks(...H, 110, 1.5, c, [.5, .1, .2], 70); v.star(...H, 2.6); this.spark = v.stars[(v.sn - 1) % 10]; s.stop = 6; }
    if (this.spark && k >= HIT && this.go == null) { const b = (1 - s.t % BEAT / BEAT) ** 3; this.spark.t = 7; this.spark.m.visible = true; this.spark.r = 2.1 + b * .5; } // the moment of contact stays lit
    if (k > HIT + 7 && this.go == null) s.slow = Math.max(.02, s.slow * .8);
    if (this.go != null) { s.slow = 1; if (++this.go === 2) { const w = s.towers.get('s0'), cells = []; w.cells.forEach((q, n) => { if (q) cells.push([w.x + (n % N - 1.5) * 2.5, (Math.floor(n / N / N) + .5) * 2.5, w.z + (Math.floor(n / N) % N - 1.5) * 2.5]); }); w.cells.fill(0); w.ver++; this.emit('crash', { cells, x:w.x, y:12, z:w.z, vx:.1, vz:-.3 }); v.flash(s, 12); } if (this.go === 34) return this.g.arcade(plan(this.pick, this.alt, this.tier, this.order)); }
    this.place();
  }
  html() {
    const c = this.pick, l = look({ c, alt:this.alt }), K = k => cue(k, input.device), cap = t => t.replace(/((?:hold|tap) )?\bK\b/gi, (m, h) => `<span class="nb">${h ?? ''}${K('K')}</span>`), pad = input.device === 'pad', flip = (k, n) => `<kbd>${pad ? btn(n) : k}</kbd>`, foe = this.foe, ok = this.go == null;
    el.innerHTML = `<div class="shade"></div><div class="list">${NAMES.map((n, i) => i === c ? `<div class="me"><button class="band" data-a="ok" style="background:${hex(l.glow)}">${n}</button><div class="info"><div class="mvs">${ROSTER[c].moves.map(([h, t]) => `<span>${cap(h)}</span><span>${cap(t)}</span>`).join('')}</div><div class="rts" style="--c:${hex(l.glow)}">${RATES.map(([k, t]) => `<b>${t}</b><i>${[1, 2, 3, 4, 5].map(n => `<u class="${n <= ROSTER[c].rate[k] ? 'on' : ''}"></u>`).join('')}</i>`).join('')}</div></div></div>` : `<button data-c="${i}" style="color:${hex(look({ c:i }).glow)}">${n}${i === foe ? '<span class="tag r">FIRST UP</span>' : ''}</button>`).join('')}</div>`
      + `<footer><div class="opp">${flip('A', 4)}${TIERS.map((t, i) => `<button data-t="${i}" class="${i === this.tier ? 'on' : ''}">${t.name}</button>`).join('')}${flip('D', 5)}</div><div class="keys"><span>${K('W')}${K('S')} fighter</span><span>${K('K')} colour</span><span>${K('BACK')} back</span><button class="go" data-a="ok">${K('OK')} LOCK IN</button></div></footer>`; el.classList.toggle('gone', !ok);
    el.onpointerover = null; el.onclick = e => { const b = e.target.closest('button'); this.g.music.unlock(); if (!b) return; const d = b.dataset; if (d.c != null) this.to(+d.c); else if (d.t != null) this.level(+d.t - this.tier); else this.lock(); };
  }
  redraw() { this.html(); }
  to(c) { if (this.go != null) return; c = (c + NAMES.length) % NAMES.length; if (c === this.pick) return; this.pick = c; this.alt = 0; this.g.music.blip(); this.html(); this.play(); }
  level(d) { const t = this.tier + d; if (!d || t < 0 || t > 2 || this.go != null) return; this.tier = t; this.g.music.blip(); this.html(); }
  shade() { if (this.go != null) return; this.alt ^= 1; this.html(); this.play(); }
  lock() { if (this.go != null) return; if (this.k < HIT) this.k = HIT - 1; this.go = this.k < HIT + 6 ? -6 : 0; this.g.music.queue.push({ c:this.pick, n:4, big:1 }, { c:this.pick, n:7, big:1 }); this.html(); }
  quit() { if (this.go == null) this.g.title('menu'); }
  key(c) { if (press(UP, c)) this.to(this.pick - 1); else if (press(DOWN, c)) this.to(this.pick + 1); else if (press(LEFT, c)) this.level(-1); else if (press(RIGHT, c)) this.level(1); else if (c === 'KeyK' || c === 'Period') this.shade(); else if (c === 'KeyL' || c === 'Escape' || c === 'Slash') this.quit(); else if (press(OK, c)) this.lock(); }
  pad(k) { ({ u:() => this.to(this.pick - 1), d:() => this.to(this.pick + 1), l:() => this.level(-1), r:() => this.level(1), lb:() => this.level(-1), rb:() => this.level(1), ok:() => this.lock(), start:() => this.lock(), no:() => this.quit(), top:() => this.shade(), alt:() => this.shade() })[k]?.(); }
}
// ---- AFTERMATH: the city you just wrecked, seen from above, with what you did to it counted up. Shown after every win but the last.
export class Aftermath extends Screen {
  constructor(g) { super(g); this.name = 'after'; this.root = new T.Group(); this.root.visible = false; this.v.sc.add(this.root); this.hexes = [[11, .22], [21, .3]].map(([r, t]) => { const m = hexRing(r, t, 0xffa63d); m.rotation.x = -Math.PI / 2; this.root.add(m); return m; }); }
  enter({ sim, tally }) {
    const g = this.g, run = g.run, [w, o] = sim.f, out = sim.out?.kind === 'earth' ? sim.out : null, gone = !!sim.out; this.k = 0; this.end = false; this.tally = tally;
    let cx = out ? out.x : gone ? w.x : o.x, cz = out ? out.z : gone ? w.z : o.z; { const r = Math.hypot(cx, cz), m = RADIUS - 20; if (r > m) { cx *= m / r; cz *= m / r; } } if (!out && [...sim.towers.values()].some(t => Math.hypot(t.x - cx, t.z - cz) < 11 && t.cells.some(Boolean))) { const s = v => Math.max(-3, Math.min(3, Math.round(v / PITCH))) * PITCH; cx = s(cx); cz = s(cz); } // the middle of the picture has to be open ground
    this.at = [cx, cz]; if (!out) { if (sim.craters.length > 15) sim.craters.shift(); this.pit = { x:cx, z:cz, r:.1, d:2.4 }; sim.craters.push(this.pit); } else this.pit = null;
    this.sim = stage({ towers:sim.towers, craters:sim.craters, groundH:(x, z) => sim.groundH(x, z), cellAt:(...a) => sim.cellAt(...a), blocked:(...a) => sim.blocked(...a), out:out && { ...out, end:1 }, at:[cx, cz], cam:q => this.cam(q) });
    let best = 1e9; const a0 = Math.atan2(cz, cx) + .5; for (let i = 0; i < 24; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .262; let c = Math.ceil(i / 2) * .15; for (const [x, y] of [[0, 1], [0, 7], [-5, 1], [-5, 7], [-10, 1], [-10, 8], [-15, 2], [5, 2]]) if (sim.blocked(cx + Math.cos(a) * 20, 18, cz + Math.sin(a) * 20, cx - Math.sin(a) * x, y, cz + Math.cos(a) * x)) c += 2; if (sim.cellAt(cx + Math.cos(a) * 20, 18, cz + Math.sin(a) * 20)) c += 9; if (c < best) { best = c; this.a = a; } }
    const A = this.a, side = (s, d) => [cx - Math.sin(A) * s + Math.cos(A) * d, cz + Math.cos(A) * s + Math.sin(A) * d], [x, z] = side(out ? -7 : 0, out ? 1 : 0), [lx, lz] = side(-6, 2); this.win = body(0, w.c, w.alt, { x, z, y:60, fx:Math.cos(A + .35), fz:Math.sin(A + .35), ground:false }); this.pose(this.win, 'heavyh', .6); this.gone = gone; this.sim.f = [this.win]; this.sim.f.push(gone ? body(1, o.c, o.alt, { x:lx, z:lz, y:-300 }) : body(1, o.c, o.alt, { x:lx, z:lz, y:0, state:'down', fx:Math.cos(A + 2.6), fz:Math.sin(A + 2.6) }));
    this.last = body(1, o.c, o.alt); this.next = run.stops[run.n + 1]; this.stats = [['Towers dropped', tally.fell], ['Walls punched through', tally.through], ['Longest combo', tally.combo], ['Biggest combo', Math.round(tally.dmg), ' damage'], ['Time', tally.frames, 't']]; this.FACE = [...new Set(run.stops.filter(s => !s.shadow).map(figureOf))];
    this.hexes.forEach(m => { m.position.set(x, 1.5, z); m.visible = false; }); this.hexes[0].material.color.set(look(w).glow); this.root.visible = true; this.show(); this.v.wire = 0; el.innerHTML = ''; el.onclick = () => { this.g.music.unlock(); this.go(); }; el.onpointerover = null; const m = g.music; m.sides = [w.c, o.c]; m.lead = 0; m.heat = .5; m.quiet = false; m.queue = [];
  }
  hide() { super.hide(); this.root.visible = false; }
  cam(q) { const t = this.sim.t / 60, A = this.a + Math.sin(t * .18) * .05, [x, z] = this.at, u = (1 - Math.min(1, this.k / BEAT)) ** 2, wide1 = Math.max(1, 1.5 / q.cam.aspect), off = 7.5 * Math.min(1, q.cam.aspect / 1.6); q.cp.set(x + Math.cos(A) * 19 * wide1, 17 * wide1 + u * 16, z + Math.sin(A) * 19 * wide1); q.ct.set(x - Math.sin(A) * off, 3.4, z + Math.cos(A) * off); q.cf = 54; q.roll = 0; }
  step() {
    const k = ++this.k, f = this.win, v = this.v, g = this.sim.groundH(f.x, f.z), foot = .1; if (!this.gone) this.sim.f[1].y = this.sim.groundH(this.sim.f[1].x, this.sim.f[1].z);
    if (k < BEAT) { f.y = g + (BEAT - k) * 4; f.vy = -2; } else { f.y = g + foot; f.vy = 0; f.ground = true; }
    if (k === BEAT) { const c = look(f).glow; f.f = 0; this.pose(f, 'heavyh', .9); if (this.pit) this.emit('crater', { x:f.x, y:0, z:f.z, r:9, n:26, by:0, on:1 }); else { this.emit('land', { x:f.x, y:0, z:f.z, by:0 }); v.ring(f.x, .6, f.z, 16, c, [0, 1, 0], 30); v.shake = 14; } this.g.music.queue.push({ c:f.c, n:4, big:1 }); this.sim.stop = 5; this.html(); }
    if (this.pit && k >= BEAT) this.pit.r = 15 * (1 - (1 - Math.min(1, (k - BEAT) / 12)) ** 3) + .1;
    if (k === BEAT + 12) { const P = POSES[f.c].launchh, l = structuredClone(P); v.fig[figureOf(f)].target = () => { const w = Math.sin(this.sim.t / 48 * Math.PI * 2) * .035; for (const j of ['p', 'c', 'h', 'hR', 'hL']) l[j][1] = P[j][1] + w * (j === 'p' ? .5 : 1.2); return [l, .3]; }; }
    this.hexes.forEach((m, i) => { m.visible = k > BEAT + 4; const b = (1 - this.sim.t % BEAT / BEAT) ** 3; m.scale.setScalar(Math.min(1, .2 + (k - BEAT - i * 4) / 12) * (1 + b * .03)); m.material.opacity = .5 + b * .3; });
    if (!this.end && k > BEAT) this.count(); if (k > BEAT && k % 4 === 0) { const c = this.FACE.find(c => !this.faces[c]); if (c != null) this.photo(c); }
  }
  at2(i) { return BEAT * 2 + i * 12; } // one line every half beat
  count() { const k = this.k, rows = el.querySelectorAll('.st>div'); this.stats.forEach(([, n, unit], i) => { const u = clamp((k - this.at2(i) + 10) / 10, 0, 1), d = rows[i]; if (!d || u <= 0) return; d.hidden = false; d.firstChild.textContent = unit === 't' ? clock(n * u) : Math.round(n * u) + (unit ?? ''); if (k === this.at2(i)) { d.classList.add('hit'); this.g.music.queue.push({ c:this.win.c, n:i }); } }); if (k >= this.at2(4) + 12) this.done(); }
  done() { this.end = true; this.endK = this.k; el.querySelectorAll('.st>div').forEach((d, i) => { const [, n, unit] = this.stats[i]; d.hidden = false; d.firstChild.textContent = unit === 't' ? clock(n) : n + (unit ?? ''); }); const b = el.querySelector('nav'); if (b) b.hidden = false; }
  html() {
    const g = this.g, run = g.run, n = NAMES[this.win.c], nx = this.next; el.innerHTML = `<div class="shade"></div><h1 style="--n:${n.length}">${n}</h1><p class="wins" style="color:${hex(look(this.win).glow)}">WINS</p><div class="st">${this.stats.map(([t]) => `<div hidden><b></b><span>${t}</span></div>`).join('')}</div>`
      + `<div class="ladder">${run.stops.map((s, i) => `<div class="${i <= run.n ? 'beat' : i === run.n + 1 ? 'next' : ''}" ${s.shadow ? 'style="background:#0d0b12"' : this.tile(s.c, s.alt)}>${i === run.n + 1 ? '<span class="tag r">NEXT</span>' : ''}<b>${s.shadow ? '?' : NAMES[s.c]}</b></div>`).join('')}</div><nav ${this.end ? '' : 'hidden'}><button class="on">NEXT MATCH</button></nav>`; if (this.end) this.done(); }
  go() { if (this.k < BEAT * 2) return; if (!this.end) return this.done(); if (this.k < this.endK + 8) return; this.g.nextStop(); } // the first press finishes the counting, the second moves on
  key(c) { if (press(OK, c)) this.go(); }
  pad(k) { if (k === 'ok' || k === 'start') this.go(); }
}
// ---- GAME OVER: the letters come down around you, and then the power goes.
const FIRST = 18, LAND = 12, DARK = FIRST + LAND * 8 + BEAT;
export class GameOver extends Screen {
  constructor(g) {
    super(g); this.name = 'over'; const v = this.v, L = w => { const m = new LineMaterial({ color:0xffffff, linewidth:w, fog:false, resolution:v.res }); (v.extra ??= []).push(m); return m; }; this.m = { front:new T.MeshBasicMaterial({ ...off, fog:false }), side:new T.MeshLambertMaterial({ ...off, flatShading:true, fog:false }), inner:new T.MeshBasicMaterial({ color:0x7a2b08, ...off, fog:false }), thin:L(1.1), mid:L(1.8), hot:L(2.8) }; this.root = new T.Group(); this.root.visible = false; v.sc.add(this.root);
    const gap = 1.1, W = wordW('GAME', gap), so = W / wordW('OVER', gap); this.letters = []; for (const [word, y, s] of [['GAME', 13.2, 1], ['OVER', 0, so]]) { const X = spots(word, gap); [...word].forEach((c, i) => { const m = new T.Group(), x = (X[i] - W / 2 / s) * s; m.position.set(x, y, 0); m.scale.x = s; m.add(build(letter(c, { cell:1, nz:4, dz:1 }), this.m)); this.root.add(m); this.letters.push({ m, y, cx:x + GLYPH[c][0] * s / 2 }); }); } this.top = this.letters[3];
    const list = []; let s = 77; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = -6; i <= 7; i++) for (let k = 1; k < 5; k++) list.push([i * 24 + 6, -24 - k * 24, 5 + Math.floor(rnd() * 9)]);
    this.items = ['CONTINUE', 'CHARACTER SELECT', 'TITLE SCREEN']; this.sim = stage({ calm:1, towers:towers(list), craters:[{ x:-2, z:12, r:8, d:1.3 }], fog:.0068, at:[-2, 12], bloom:[.42, .5, .85], groundH:(x, z) => { const d = Math.hypot(x + 2, z - 12) / 8; return d < 1 ? -1.3 * (1 - d * d) : 0; }, cam:q => { const t = this.sim.t / 60, u = clamp((this.k - DARK) / 90, 0, 1), e = u * u * (3 - 2 * u); q.cp.set(-9 + Math.sin(t * .2) * 1.2 + e * 2, 5.2 + e, 62 - e * 5); q.ct.set(5 - e, 14.6, 0); q.cf = wide(38, q); q.roll = .05 * (1 - e); } });
  }
  paint(k) { // k: how much power is left, 0 to 1
    const c = look(this.rival), C = (x, q) => new T.Color(x).multiplyScalar(q), m = this.m; m.front.color.copy(C(0xd5dee4, .1 + k * .55)); m.side.color.copy(C(c.dark, .25 + k * .8)); m.side.emissive.copy(C(c.dark, k * .3)); m.thin.color.copy(C(c.edge, .05 + k * .45)); m.mid.color.copy(C(c.glow, .22 + k * .9)); m.hot.color.copy(C(0xffa63d, k)); }
  enter({ sim }) {
    const [a, b] = sim.f, v = this.v; this.k = 0; this.on = 0; this.open = false; this.back = null; this.me = body(0, a.c, a.alt, { x:-2, z:12, y:0, state:'down', fx:Math.cos(2.5), fz:Math.sin(2.5) }); this.rival = body(1, b.c, b.alt, { y:-300, fx:Math.cos(72 * DEG), fz:Math.sin(72 * DEG) }); this.sim.f = [this.me, this.rival]; this.sim.t = 0; this.sim.stop = 0; this.pose(this.rival, 'heavyh', .6); this.paint(1); this.root.visible = true; this.show(); v.wire = 0; el.innerHTML = ''; el.onclick = null; el.onpointerover = null; const m = this.g.music; m.sides = [b.c, a.c]; m.lead = 0; m.heat = .45; m.quiet = false; m.queue = []; this.place();
  }
  hide() { super.hide(); this.root.visible = false; }
  place() { const k = this.k; this.letters.forEach((l, i) => { const at = FIRST + LAND * i, u = clamp((k - at + 11) / 11, 0, 1); l.m.visible = k > at - 11; l.m.position.y = l.y + (1 - u * u) * 46; l.m.scale.y = k >= at && k < at + 8 ? 1 - .08 * Math.cos((k - at) / 8 * Math.PI / 2) : 1; }); this.me.y = this.sim.groundH(this.me.x, this.me.z); const f = this.rival, w = DARK - BEAT + 12 - k; if (w < 12) { f.x = this.top.cx; f.z = .3; f.y = 25.2 + this.v.fig[figureOf(f)].sz * (1.32 - 2.85 / 2.15) + Math.max(0, w) * 4; f.vy = w > 0 ? -2 : 0; } }
  step() {
    const k = ++this.k, v = this.v; this.letters.forEach((l, i) => { if (k === FIRST + LAND * i) { const y = l.y; this.emit('crash', { cells:[[l.cx - 3, y + .5, 2], [l.cx + 3, y + .5, 2], [l.cx, y + .5, 2]], x:l.cx, y, z:2, vx:0, vz:.15 }); } });
    if (k === DARK - 12) { const f = this.rival; f.f = 0; this.pose(f, 'heavyh', .9); this.emit('land', { x:f.x, y:f.y, z:f.z, by:1 }); v.ring(f.x, 25.4, 0, 12, look(f).glow, [0, 1, 0], 26); v.shake = 10; this.g.music.queue.push({ c:f.c, n:4, big:1 }); } if (k === DARK - 2) this.pose(this.rival, 'launchh', .3);
    if (k === DARK) { this.g.music.quiet = true; this.g.music.heat = 0; this.emit('power', { x:0, y:12, z:0 }); }
    if (k >= DARK && this.back == null) { const u = k - DARK, flick = u < 30 ? [.25, .8, .1, .55, .05][Math.floor(u / 6)] : 0; this.paint(flick); } if (k === DARK + 30) { this.html(); this.open = true; }
    if (this.back != null) { const u = ++this.back; if (u === 1) { this.me.state = 'pose'; this.me.f = 0; this.pose(this.me, 'launchh', .25); const f = this.me, c = look(f).glow; v.ring(f.x, 1, f.z, 16, c, [0, 1, 0], 30); v.ring(f.x, 3, f.z, 10, 0xffffff, null, 24); v.sparks(f.x, 2, f.z, 80, 1.3, c, [0, .7, 0], 32); v.shake = 10; this.g.music.quiet = false; this.g.music.heat = .6; this.g.music.queue.push({ c:f.c, n:2, big:1 }, { c:f.c, n:5, big:1 }); } this.paint(clamp(u / 10, 0, 1)); if (u === 40) { const g = this.g; g.run.retries++; return g.stop(); } }
    this.place();
  }
  html() { const run = this.g.run; el.innerHTML = `<p class="where">Match ${run.n + 1} of ${run.stops.length}<i></i>${TIERS[run.tier].name}</p><nav>${this.items.map((t, i) => `<button data-i="${i}" class="${i === this.on ? 'on' : ''}">${t}</button>`).join('')}</nav>`; el.onclick = e => { const b = e.target.closest('button'); this.g.music.unlock(); if (b) { this.on = +b.dataset.i; this.go(); } }; el.onpointerover = e => { const b = e.target.closest('button'); if (b && this.on !== +b.dataset.i) { this.on = +b.dataset.i; this.mark(); } }; }
  mark() { el.querySelectorAll('nav button').forEach((b, i) => b.classList.toggle('on', i === this.on)); }
  move(d) { if (!this.open || this.back != null) return; this.on = (this.on + d + 3) % 3; this.mark(); this.g.music.blip(); }
  go() { if (!this.open || this.back != null || this.k < DARK + 48) return; if (this.on === 0) { this.back = 0; el.innerHTML = ''; } else if (this.on === 1) this.g.arcadeSelect(); else this.g.title('menu'); }
  key(c) { if (press(UP, c)) this.move(-1); if (press(DOWN, c)) this.move(1); if (press(OK, c)) this.go(); }
  pad(k) { if (k === 'u') this.move(-1); if (k === 'd') this.move(1); if (k === 'ok' || k === 'start') this.go(); }
}

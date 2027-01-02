// The cameras of exhibition mode, where nobody is playing and the picture is yours. view.js asks sim.cam first: a rig answers with its own camera, or with false for the usual one.
//   DIRECTOR   picks its own shots and cuts on the beat       FIGHT   what a player would see
//   ORBIT      circles the two of them, you turn and zoom     FREE    fly anywhere
// Works while the fight is paused (P) too. A scripted camera is the same hook with a function instead: see opening.js
import { MID } from './sim.js'; import { input, key } from './input.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), BEAT = 24, TAU = Math.PI * 2, wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI, EDGE = 92;
export const MODES = [['director', 'Director'], ['fight', 'Fight'], ['orbit', 'Orbit'], ['free', 'Free']];
const HELP = { orbit:[['Drag', 'turn'], ['Wheel', 'zoom']], free:[['W A S D', 'move'], ['Q E', 'down, up'], ['Drag', 'look'], ['Shift', 'faster'], ['Wheel', 'zoom']] }, HELP_PAD = { orbit:[['RS', 'turn'], ['LS', 'zoom']], free:[['LS', 'move'], ['RS', 'look'], ['LT RT', 'down, up']] };
// What the director can choose from. Each gives where the camera stands, for a turn `a` around the two of them, how far apart they are, and how long the shot has run
const SHOTS = {
  side:{ fov:46, near:0, far:60, at:(m, a, d, t) => [a + Math.PI / 2 + t * .0012, 15 + d * .72 - t * .008, 2.5] },
  low:{ fov:56, near:0, far:34, roll:.06, at:(m, a, d, t) => [a + 1.1 + t * .002, 13 + d * .66, Math.max(-6, 1.6 - m.y)] },
  high:{ fov:44, near:10, far:999, at:(m, a, d, t) => [a + 1.9 + t * .002, 21 + d * .55, 20 + d * .25 - t * .02] },
  round:{ fov:48, near:0, far:44, at:(m, a, d, t) => [a + .6 + t * .007, 17 + d * .62, 6] },
  behind:{ fov:54, near:8, far:60, at:(m, a, d) => [a + Math.PI - .42, 10 + d * .62, 4.5] },
};
export class Rig {
  constructor(g) {
    this.g = g; this.v = g.view; this.mode = 'director'; this.on = false; this.hud = false; this.held = new Set(); this.el = document.getElementById('cam'); const mine = e => this.on && !e.target.closest?.('button,input,select,#menu,#dbg,#mix,#seats');
    addEventListener('keydown', e => { if (this.on && !e.ctrlKey && !e.metaKey && !e.altKey) this.held.add(e.code); }); addEventListener('keyup', e => this.held.delete(e.code)); addEventListener('blur', () => { this.held.clear(); this.drag = null; });
    addEventListener('pointerdown', e => { if (mine(e)) { this.drag = [e.clientX, e.clientY]; this.g.music.unlock(); } }); addEventListener('pointerup', () => this.drag = null); addEventListener('pointercancel', () => this.drag = null);
    addEventListener('pointermove', e => { if (!this.drag || !this.on || this.busy) return; const [x, y] = this.drag, dx = e.clientX - x, dy = e.clientY - y; if (!this.yours) { if (Math.hypot(dx, dy) < 5) return; this.set('orbit'); } this.drag = [e.clientX, e.clientY]; this.turn(dx * .005, dy * .004); });
    addEventListener('wheel', e => { if (!mine(e) || this.busy) return; if (!this.yours) this.set('orbit'); this.zoom(Math.exp(Math.sign(e.deltaY) * .09)); }, { passive:true });
  }
  get yours() { return this.mode === 'orbit' || this.mode === 'free'; }
  get busy() { return this.g.panel.open || !!this.g.screen; }
  start(sim) { this.on = true; this.shot = null; this.held.clear(); sim.cam = v => this.cam(v, sim); this.dress(); this.tell(); }
  stop() { if (!this.on) return; this.on = false; this.drag = null; this.v.still = false; this.v.roll = 0; this.dress(); this.el.hidden = true; }
  dress() { const c = document.body.classList; c.toggle('show', this.on && !this.hud); c.toggle('mine', this.on && this.yours); }
  tell() { // which camera this is and how to work it, for a few seconds
    const pad = input.device === 'pad', k = t => `<kbd>${t}</kbd>`, rows = (pad ? HELP_PAD : HELP)[this.mode] ?? [], top = pad ? `${key('COLOUR')}<b>${MODES.find(m => m[0] === this.mode)[1]} camera</b>` : MODES.map(([m, t], i) => `<button data-m="${m}" class="${m === this.mode ? 'on' : ''}">${i + 1} ${t}</button>`).join('');
    this.el.innerHTML = `<div>${top}</div><p>${rows.map(([a, b]) => `<span>${k(a)} ${b}</span>`).join('')}<span>${pad ? key('H') : k('H')} ${this.hud ? 'hide' : 'show'} health bars</span>${pad ? '' : `<span>${k('P')} pause</span><span>${k('Esc')} menu</span>`}</p>`; this.el.onclick = e => { const b = e.target.closest('button'); if (b) { b.blur(); this.set(b.dataset.m); } };
    this.el.hidden = false; this.el.classList.remove('gone'); clearTimeout(this.gone); this.gone = setTimeout(() => this.el.classList.add('gone'), 4500);
  }
  set(mode) { if (mode !== this.mode && !this.yours) this.take(); this.mode = mode; this.shot = null; this.v.roll = 0; this.v.cut = true; this.dress(); this.tell(); }
  next() { const i = MODES.findIndex(m => m[0] === this.mode); this.set(MODES[(i + 1) % MODES.length][0]); this.g.music.blip(); }
  bars() { this.hud = !this.hud; this.dress(); this.tell(); }
  key(c) { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(c); if (i >= 0) this.set(MODES[i][0]); else if (c === 'KeyC') this.next(); else if (c === 'KeyH') this.bars(); else return /^(Key[WASDQE]|Arrow|Space|Shift)/.test(c); return true; } // true: that one was for the camera
  pad(k) { if (k === 'top') this.next(); if (k === 'view') this.bars(); }
  // ---- by hand
  take() { // start from wherever the picture is now, so nothing jumps
    const { cp, ct } = this.v, x = ct.x - cp.x, y = ct.y - cp.y, z = ct.z - cp.z, l = Math.hypot(x, y, z) || 1; this.pos = [cp.x, cp.y, cp.z]; this.yaw = Math.atan2(z, x); this.pitch = clamp(Math.asin(clamp(y / l, -1, 1)), -1.5, 1.5); this.fov = 50; this.dist = clamp(l, 11, 110);
  }
  turn(x, y) { this.yaw = wrap(this.yaw + x * (this.mode === 'free' ? .7 : 1)); this.pitch = clamp(this.pitch - y * (this.mode === 'free' ? .7 : 1), -1.5, this.mode === 'free' ? 1.5 : .5); }
  zoom(k) { if (this.mode === 'free') this.fov = clamp(this.fov * k, 15, 90); else this.dist = clamp(this.dist * k, 8, 130); }
  sticks() { const g = [...navigator.getGamepads?.() ?? []].find(q => q?.connected && q.axes.length >= 4 && (q.axes.some(a => Math.abs(a) > .2) || q.buttons[6]?.value > .1 || q.buttons[7]?.value > .1)), d = v => Math.abs(v ?? 0) < .15 ? 0 : v; return g ? { lx:d(g.axes[0]), ly:d(g.axes[1]), rx:d(g.axes[2]), ry:d(g.axes[3]), up:(g.buttons[7]?.value ?? 0) - (g.buttons[6]?.value ?? 0) } : null; }
  hand(dt) { // held keys and sticks
    if (this.busy) return; const h = c => this.held.has(c) ? 1 : 0, s = this.sticks(); if (s && !this.yours && (s.rx || s.ry)) this.set('orbit'); if (!this.yours) return; this.turn((h('ArrowRight') - h('ArrowLeft') + (s?.rx ?? 0)) * dt * 2, (h('ArrowDown') - h('ArrowUp') + (s?.ry ?? 0)) * dt * 1.6);
    const go = h('KeyW') - h('KeyS') - (s?.ly ?? 0), side = h('KeyD') - h('KeyA') + (s?.lx ?? 0), up = h('KeyE') + h('Space') - h('KeyQ') + (s?.up ?? 0); if (this.mode === 'orbit') { if (go) this.zoom(Math.exp(-go * dt * 1.4)); if (side) this.yaw = wrap(this.yaw - side * dt * 1.6); if (up) this.pitch = clamp(this.pitch - up * dt, -1.5, .5); return; }
    const sp = (h('ShiftLeft') || h('ShiftRight') ? 90 : 34) * dt, c = Math.cos(this.pitch), y = this.yaw, want = [(Math.cos(y) * c * go - Math.sin(y) * side) * sp, (Math.sin(this.pitch) * go + up) * sp, (Math.sin(y) * c * go + Math.cos(y) * side) * sp]; this.vel = (this.vel ?? [0, 0, 0]).map((v, i) => v + (want[i] - v) * Math.min(1, dt * 9)); this.pos = this.pos.map((v, i) => v + this.vel[i]);
  }
  cam(v, sim) {
    const now = performance.now(), dt = Math.min(.05, (now - (this.at ?? now)) / 1000); this.at = now; this.hand(dt); v.still = this.mode !== 'fight'; if (this.mode === 'fight') return false; const [a, b] = sim.f, m = { x:(a.x + b.x) / 2, y:(a.y + b.y) / 2 + MID, z:(a.z + b.z) / 2 };
    if (this.mode === 'director') { if (sim.phase === 'intro' || sim.fin || v.finT > 0 || sim.out) { this.shot = null; v.still = false; return false; } return this.direct(v, sim, a, b, m); } // the game's own shots for the opening, the supers and the ring outs
    v.airy = 1; v.roll = 0; v.cf = this.fov; const c = Math.cos(this.pitch), D = [Math.cos(this.yaw) * c, Math.sin(this.pitch), Math.sin(this.yaw) * c];
    if (this.mode === 'orbit') { v.ct.lerp(m, v.cut ? 1 : 1 - Math.exp(-dt * 7)); v.cut = false; v.cp.set(v.ct.x - D[0] * this.dist, v.ct.y - D[1] * this.dist, v.ct.z - D[2] * this.dist); v.cp.y = Math.max(v.cp.y, sim.groundH(v.cp.x, v.cp.z) + 1.2); this.pos = [v.cp.x, v.cp.y, v.cp.z]; return; }
    v.cut = false; const P = this.pos, r = Math.hypot(P[0], P[2]), k = Math.min(1, 220 / (r || 1)); P[0] *= k; P[2] *= k; P[1] = clamp(P[1], sim.groundH(P[0], P[2]) + 1.2, 220); v.cp.set(...P); v.ct.set(P[0] + D[0] * 20, P[1] + D[1] * 20, P[2] + D[2] * 20); this.dist = 24;
  }
  // ---- the director
  spot(sim, q, m, d, t) { const [a, r, h] = SHOTS[q.k].at(m, q.a, d, t), R = r * q.near, e = a + q.flip; let x = m.x + Math.cos(e) * R, z = m.z + Math.sin(e) * R; const l = Math.hypot(x, z), c = Math.min(1, EDGE / (l || 1)); x *= c; z *= c; return { x, y:Math.max(sim.groundH(x, z) + 1.5, m.y + h), z }; }
  hidden(sim, p, l) { let n = 0; for (const f of l) if (sim.blocked(p.x, p.y, p.z, f.x, f.y + MID, f.z)) n++; return n; }
  direct(v, sim, a, b, m) {
    const d = Math.hypot(a.x - b.x, (a.y - b.y) * 1.9, a.z - b.z), t = sim.t, line = Math.atan2(b.z - a.z, b.x - a.x), q = this.shot; if (q && t < q.t0) this.shot = null; // the clock started again
    const close = [a, b].some(f => f.combo > 1), age = q ? t - q.t0 : 1e9, lost = q ? this.hidden(sim, v.cp, [a, b]) : 0; if (q && t !== q.seen) { q.seen = t; q.lost = lost ? (q.lost ?? 0) + lost : Math.max(0, (q.lost ?? 0) - 1); }
    const over = !this.shot || t % BEAT === 0 && (age >= q.n || age >= BEAT * 2 && q.lost > 24 || age >= BEAT * 2 && d > SHOTS[q.k].far * 1.25) || q.lost > 50 && t % 6 === 0 && age > BEAT;
    if (over && !(this.shot && sim.stop)) { let best = null, low = 1e9; for (const k in SHOTS) for (const flip of [0, Math.PI]) { const s = { k, a:line, flip, near:close ? .82 : 1, t0:t }, c = this.spot(sim, s, m, d, 0), cost = this.hidden(sim, c, [a, b]) * 5 + (sim.cellAt(c.x, c.y, c.z) ? 6 : 0) + (k === q?.k ? 4 : 0) + (d < SHOTS[k].near || d > SHOTS[k].far ? 5 : 0) + (q && Math.hypot(c.x - v.cp.x, c.y - v.cp.y, c.z - v.cp.z) < 9 ? 3 : 0) + Math.random() * 4; if (cost < low) { low = cost; best = s; } } best.n = BEAT * (close ? 4 : 6 + 2 * Math.floor(Math.random() * 3)); this.shot = best; v.cut = true; }
    const s = this.shot, turn = wrap(line - s.a), same = Math.abs(turn) > Math.PI / 2 ? wrap(turn + Math.PI) : turn; s.a += same * .012; /* they swap sides all the time: the camera follows the line between them, not who is at which end */ const p = this.spot(sim, s, m, d, t - s.t0), S = SHOTS[s.k], k = v.cut ? 1 : .11; v.cut = false; v.airy = 1; v.cp.lerp(p, k); v.ct.lerp(m, k === 1 ? 1 : .16); v.cf += (S.fov - v.cf) * k; v.roll += ((S.roll ?? 0) * (s.flip ? -1 : 1) - v.roll) * k;
  }
}

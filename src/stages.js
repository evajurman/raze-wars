// The arcade bonus stages: target break, the monolith and the city race. Each is a fight with nobody in it.
// The opponent is a ghost: never drawn, never hurt, standing on whatever you should be aiming at. Everything a fighter can do already aims at their opponent, so it all works here.
import { Sim, C, N, PITCH, RADIUS, MID } from './sim.js'; import { FEEL as F } from './tune.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = Math.hypot, L = 4, S = 8, turn = e => Math.atan2(Math.sin(e), Math.cos(e)), hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + 3.1) * 43758.5453; return s - Math.floor(s); };
// name, what to do, and seconds on the clock for each difficulty (the monolith has no clock, it fights back)
export const STAGES = {
  targets:{ name:'TARGET BREAK', hint:'Break all ten', time:[50, 36, 26] },
  race:{ name:'CITY RACE', hint:'Jump the barricades. Clocks give you more time', time:[20, 12, 8] },
  boss:{ name:'MONOLITH', hint:'Break the glowing points', gap:[42, 30, 27] },
};
const SEED = { targets:31, race:5, boss:12 }, ROWS = 50; export const GATE = ROWS * PITCH, GROUND = 1, HOP = 2, HIGH = 4; // seconds from a clock on the street, on a barricade, and up on a roof
export const BLOCK = 8; // half the width of the monolith
class Stage extends Sim {
  constructor(o) { super({ ...o, seed:SEED[o.kind], p2:'human', level:1, tense:o.tense && o.kind === 'boss' }); this.label = STAGES[o.kind].name; }
  nextRound() { super.nextRound(); const [a, b] = this.f; Object.assign(b, { ghost:1, c:11, alt:a.c === 11 ? 1 - a.alt % 2 : 0, inv:99, hp:1000 }); this.things = []; this.cur = null; this.endT = 0; this.pace = this.kind === 'race' ? this.st(a).run ** -.4 : 1; /* slow fighters get longer clocks, so everyone runs the same race */ this.clock = Math.round(STAGES[this.kind].time?.[this.tier] * this.pace) * 60 || null; this.setup(); }
  foeOf() { return this.f[1]; }
  get me() { return this.f[0]; }
  // ---- the ghost takes every blow and passes it on to whatever it stands for
  set(f, s) { if (!f.ghost) super.set(f, s); }
  hurl(v, ...a) { if (!v.ghost) super.hurl(v, ...a); }
  update(f) { if (!f.ghost) super.update(f); }
  spread() {} superKills() { return false; } dropDamage() { return 0; } crack() { return false; }
  damage(a, v, d, en, kind, tag) { if (v.ghost) { if (v.inv || this.phase !== 'fight' || !this.cur) return; a.en = Math.min(100, a.en + (en ?? 6)); this.blow(d * (this.st(a)[kind] ?? 1) * F.damage, a); } else if (this.kind === 'boss') super.damage(a, v, d * [.45, .62, .76][this.tier], en, kind, tag); }
  strike(a, v, m, opt = {}) { if (!v.ghost) return super.strike(a, v, m, opt); if (v.inv || this.phase !== 'fight') return null; if (a.state !== 'super') return super.strike(a, v, m, opt); const q = { x:v.x, y:v.y + MID, z:v.z }; this.emit('heavy', { ...q, dx:0, dy:-1, dz:0, pow:3, by:0, on:1 }); this.slam(18, v, 1); this.damage(a, v, 420, 0, 'env'); a.vy = .9; a.ground = false; a.inv = 30; return 'block'; } // a super lands as one enormous hit
  aimAt(list, far = 999) { // stand the ghost on the thing you are nearest to and pointing at; it only moves on when another is clearly better
    const a = this.me, g = this.f[1], s = this.stick(a); let best = null, bs = 1e9; for (const q of list) { const dx = q.x - a.x, dz = q.z - a.z, d = len(dx, q.y - a.y - MID, dz), fl = len(dx, dz) || 1, off = s && fl > 3 ? 1 - (dx * s[0] + dz * s[1]) / fl : .6, w = d + off * 20 - (q === this.cur ? 9 : 0); if (d < far && w < bs) { bs = w; best = q; } }
    this.cur = best; g.inv = best ? 0 : 99; if (best) { g.x = best.x; g.y = best.y - MID; g.z = best.z; } g.state = 'free'; g.vx = g.vy = g.vz = g.stun = 0; if (['reel', 'swing'].includes(a.state)) super.set(a, 'free');
  }
  finish(won) { if (this.phase !== 'fight') return; this.phase = won ? 'clear' : 'over'; this.endT = 0; this.f[1].inv = 99; this.emit(won ? 'clear' : 'timeup', { x:this.me.x, y:this.me.y + MID, z:this.me.z, by:0 }); }
  face(f, o) { if (o || !this.things.length || this.cur) super.face(f, o ?? this.foe(f)); }
  tick(inputs = []) {
    const q = inputs[0]; if (this.kind === 'race' && q) inputs = [{ ...q, b:(q.b ?? 0) & S | (q.world || q.x || q.y ? (q.b ?? 0) & L : 0) }]; super.tick([inputs[0], null]); if (this.phase === 'clear' || this.phase === 'over') { this.endT++; this.pt = 0; }
    if (this.stop > 0) return; if (this.phase === 'fight' && this.clock != null) { this.clock--; if (this.clock <= 0) { this.clock = 0; this.finish(false); } else if (this.clock <= 300 && this.clock % 60 === 0) this.emit('tick', { n:this.clock / 60 }); } this.play();
  }
}
// ---- TARGET BREAK: ten of them round the arena, in the same places every time
class Targets extends Stage {
  setup() {
    const a = this.me, top = (i, k) => this.towers.get(i + ',' + k).h * C, at = (i, k) => [(i + .5) * PITCH, (k + .5) * PITCH]; Object.assign(a, { x:0, z:24, y:0 }); const roof = (i, k, up = 4) => { const [x, z] = at(i, k); return { x, y:top(i, k) + up, z }; }, core = (i, k, y) => { const [x, z] = at(i, k); return { x, y:Math.min(y, top(i, k) - 4), z }; };
    this.things = [{ x:0, y:4, z:0 }, core(0, 0, 9), roof(-1, -1), { x:-24, y:5, z:-24 }, { x:-48, y:16, z:0, orbit:10 }, core(-2, -2, 12), roof(1, -2, 5), { x:48, y:5, z:-24, orbit:12 }, { x:24, y:26, z:24 }, core(1, 1, 14)].map((q, i) => ({ ...q, id:i, ox:q.x, oz:q.z })); this.total = 10; this.left = 10; this.yaw = Math.PI / 2; this.play();
  }
  play() { for (const q of this.things) if (q.orbit) { const u = this.t * .028 + q.id; q.x = q.ox + Math.cos(u) * q.orbit * (q.id % 2 ? 1 : 0); q.z = q.oz + Math.sin(u) * q.orbit; } this.aimAt(this.things); this.dig(); }
  dig() { // swinging at a target behind a wall smashes the way open
    const a = this.me, q = this.cur; if (!q || ['free', 'dash', 'shield', 'hurled', 'down', 'hit'].includes(a.state) || a.t0 === this.dug) return; const x = a.x - q.x, y = a.y + MID - q.y, z = a.z - q.z, d = len(x, y, z); if (d > 21 || !this.blocked(a.x, a.y + MID, a.z, q.x, q.y, q.z)) return; this.dug = a.t0; for (let i = 0; i <= 1; i += 3.5 / d) this.carve(q.x + x * i, q.y + y * i, q.z + z * i, 4.1, -x / d * .4, .1, -z / d * .4); this.emit('punchwall', { x:a.x - x / d * 3, y:a.y + MID, z:a.z - z / d * 3 }); }
  blow() { const q = this.cur; this.cur = null; this.f[1].inv = 99; this.things = this.things.filter(e => e !== q); this.left = this.things.length; this.emit('target', { x:q.x, y:q.y, z:q.z, n:this.total - this.left, left:this.left, by:0 }); this.freeze(5); if (!this.left) this.finish(true); }
  camera(a) { const q = this.cur; if (!q || this.phase === 'intro') return; const dx = a.x - q.x, dz = a.z - q.z; if (len(dx, dz) > 6) this.yaw += clamp(turn(Math.atan2(dz, dx) - this.yaw) * .06, -.035, .035); }
  frame(V) { const a = this.me, q = this.cur, d = q ? len(q.x - a.x, q.z - a.z) || 1 : 1, k = q ? Math.min(12, d * .35) / d : 0, t = V(a.x + (q ? (q.x - a.x) * k : 0), a.y + MID + 2 + (q ? clamp((q.y - a.y) * .3, -4, 7) : 0), a.z + (q ? (q.z - a.z) * k : 0)); return { p:V(a.x + Math.cos(this.yaw) * 29, a.y + 15, a.z + Math.sin(this.yaw) * 29), t, fov:52, k:.12 }; }
}
// ---- THE MONOLITH: as tall as it is healthy. Every point you break drives it further into the ground, until the crystal on top is in reach
const TALL = 64, WAVES = [{ hp:165, y:[13, 9, 12], sink:8 }, { hp:190, y:[12, 14, 9], sink:16 }], CORE = 380, FACES = [[1, 0], [0, 1], [-1, 0], [0, -1]];
class Boss extends Stage {
  setup() {
    for (const [id, t] of this.towers) if (len(t.x, t.z) < 30) this.towers.delete(id); Object.assign(this.me, { x:0, z:46, y:0 }); this.yaw = Math.PI / 2; this.mono = { id:'mono', x:0, z:0, h:1, cells:new Uint8Array(1), ver:1, weak:-1, grace:1e9 }; this.top = this.goal = TALL; this.wave = -1; this.guns = []; this.beam = null; this.total = WAVES.reduce((s, w) => s + w.hp * 3, 0) + CORE; this.health = this.total; this.next();
  }
  next() { // a new ring of guns opens, and three new points light up on different sides
    this.wave++; const w = WAVES[this.wave], r0 = Math.floor(hash(this.wave, 7) * 4); this.guns.forEach(g => g.out = 0); if (!w) { this.beam = null; this.things = [{ id:99, core:1, hp:CORE, max:CORE, x:0, z:0, y:0 }]; this.emit('core', { x:0, y:this.top + 3, z:0 }); return; }
    this.things = w.y.map((y, i) => { const [nx, nz] = FACES[(r0 + i + (i === 2 ? 1 : 0)) % 4], o = (hash(i, this.wave) - .5) * 7; return { id:this.wave * 10 + i, nx, nz, hp:w.hp, max:w.hp, up:this.goal - y, x:nx * (BLOCK + 2.2) + (nx ? 0 : o), z:nz * (BLOCK + 2.2) + (nz ? 0 : o), y }; });
    for (const [nx, nz] of FACES) for (const [y, o] of this.wave ? [[11, 4], [20, -4], [26, 2]] : [[17, 0], [25, 3]]) this.guns.push({ nx, nz, up:this.goal - y, x:nx * BLOCK + (nx ? 0 : o), z:nz * BLOCK + (nz ? 0 : o), k:0, out:1, wave:this.wave });
  }
  blow(d) { const q = this.cur, b = this.me; d = Math.min(d, q.hp); q.hp -= d; this.health -= d; b.sync = Math.min(100, b.sync + d * .16); if (d >= 5) this.emit('dmg', { by:0, on:1, d, x:q.x, y:q.y, z:q.z }); q.hot = 1; if (q.hp > .5) return; this.health -= q.hp; this.things = this.things.filter(e => e !== q); this.cur = null; this.f[1].inv = 99;
    if (q.core) { this.top = this.goal; this.emit('monoend', { x:0, y:this.top, z:0, by:0 }); this.guns = []; this.shots = []; this.me.inv = 400; this.freeze(30); this.finish(true); return; }
    this.goal -= 4; this.emit('pointdown', { x:q.x, y:q.y, z:q.z, n:3 - this.things.length, by:0 }); this.freeze(18); if (!this.things.length) { this.goal -= WAVES[this.wave].sink; this.quake = 90; this.emit('quake', { x:0, y:0, z:0 }); } }
  // the block itself is solid
  cellAt(x, y, z) { return this.mono && Math.abs(x) < BLOCK && Math.abs(z) < BLOCK && y < this.top && y > -3 ? this.mono : super.cellAt(x, y, z); }
  touch(t, ...a) { return t === this.mono ? false : super.touch(t, ...a); }
  clear(f) { const x = Math.abs(f.x), z = Math.abs(f.z), e = BLOCK + 1.15; if (x < e && z < e && f.y < this.top - .4) { if (f.y > this.top - 2.5) { f.y = this.top; f.vy = Math.max(0, f.vy); } else if (x > z) f.x = Math.sign(f.x || 1) * e; else f.z = Math.sign(f.z || 1) * e; } else if (x > e + 1 || z > e + 1) super.clear(f); }
  fly(f, o) { super.fly(f, o); const e = BLOCK + 1.2; if (Math.abs(f.x) < e && Math.abs(f.z) < e && f.y < this.top) { if (Math.abs(f.x) > Math.abs(f.z)) { f.x = Math.sign(f.x || 1) * e; f.vx *= -.4; } else { f.z = Math.sign(f.z || 1) * e; f.vz *= -.4; } } }
  play() {
    if (this.phase === 'clear') { const r = (this.endT - 62) * 1.05; for (const t of this.towers.values()) if (!t.done && len(t.x, t.z) < r) { t.done = 1; if (t.h > 3 && t.cells[N * N * 2]) { t.weak = 1; this.topple(t, t.x, t.z, 3); } } return; } // the shock wave reaches the city
    const a = this.me, live = this.phase === 'fight', d = this.top - this.goal; if (d > .01) { this.top -= Math.min(d, this.quake > 0 ? .22 : .3); if (this.quake > 0 && this.t % 6 === 0) this.emit('rumble', { x:0, y:0, z:0 }); } if (this.quake > 0 && d < .05) { this.quake = 0; if (live) this.next(); }
    for (const q of this.things) { q.y = q.core ? this.top + 3.4 : this.top - q.up; if (q.hot) q.hot = Math.max(0, q.hot - .08); } for (const g of this.guns) { g.k += ((g.out ? 1 : 0) - g.k) * .08; g.y = this.top - g.up; } this.guns = this.guns.filter(g => g.out || g.k > .03); this.aimAt(this.quake > 0 ? [] : this.things); this.f[1].hp = Math.max(0, this.health / this.total * 1000); if (!live) return;
    const gap = STAGES.boss.gap[this.tier] * (this.wave > 1 ? 1.6 : 1) | 0; if (!(this.quake > 0) && this.t % 6 === 0 && Math.floor(this.t / gap) !== this.fired) { this.fired = Math.floor(this.t / gap); const q = this.wave > 1 && this.things[0], l = q ? [{ x:q.x, y:q.y, z:q.z, nx:a.x / (len(a.x, a.z) || 1), nz:a.z / (len(a.x, a.z) || 1) }] : this.guns.filter(g => g.k > .8 && g.y > 3 && a.x * g.nx + a.z * g.nz > BLOCK - 1); /* at the end the crystal fires for itself */ if (l.length) { const g = l[this.fired % l.length], x = g.x + g.nx * 3.4, z = g.z + g.nz * 3.4, dx = a.x + a.vx * 8 - x, dy = a.y + MID - g.y, dz = a.z + a.vz * 8 - z, m = len(dx, dy, dz) || 1, v = .95 + this.tier * .12; g.hot = 1; this.shots.push({ id:this.t * 2 + 1, by:1, x, y:g.y, z, vx:dx / m * v, vy:dy / m * v, vz:dz / m * v, life:110, turn:.012 }); this.emit('gun', { x, y:g.y, z, dx:dx / m, dy:dy / m, dz:dz / m }); } }
    for (const g of this.guns) if (g.hot) g.hot = Math.max(0, g.hot - .06); this.sweep2(a);
  }
  sweep2(a) { // the second ring also swings a beam round at knee height. Jump it, shield it or dash out of range
    if (this.wave !== 1 || this.quake > 0) { this.beam = null; return; } if (!this.beam) { this.beam = { a:Math.atan2(a.z, a.x) + Math.PI * .9, t:0, dir:this.spun = -(this.spun ?? 1), go:0 }; this.emit('beamwarn', { x:0, y:3, z:0 }); } const b = this.beam; b.t++; const v = .017 + this.tier * .003; if (b.t === 60) this.emit('beamon', { x:0, y:3, z:0 }); if (b.t < 60) return; if (b.go > Math.PI * 2) { if (b.t > b.end) this.beam = null; return; } b.a += v * b.dir; b.go += v; b.end = b.t + 150;
    const c = Math.cos(b.a), s = Math.sin(b.a), al = a.x * c + a.z * s, off = a.x * -s + a.z * c; if (al > BLOCK && al < 62 && Math.abs(off) < 2 && a.y < 3.4 && !a.inv && a.state !== 'down' && a.state !== 'hurled') { if (a.state === 'shield') { a.en -= 30; a.inv = 30; this.emit('block', { x:a.x, y:a.y + MID, z:a.z }); if (a.en <= 0) { a.en = 0; this.set(a, 'stagger'); a.stun = 50; } } else { this.damage(this.f[1], a, 90, 0, 'env'); if (this.phase === 'fight' || this.phase === 'ko') { this.hurl(a, c, .35, s, 1.5); this.emit('heavy', { x:a.x, y:a.y + MID, z:a.z, dx:c, dy:.3, dz:s, pow:1.5, by:1, on:0 }); this.slam(14, a, 1); } } }
    if (b.t % 8 === 0) for (const t of this.towers.values()) { const q = t.x * c + t.z * s, w = t.x * -s + t.z * c; if (q > 0 && q < 60 && Math.abs(w) < 5.5 && t.weak < 0 && t.h > 3 && t.cells[N * N * 2]) { t.weak = 1; this.topple(t, t.x, t.z, 4); break; } } }
  camera(a) { if (this.phase === 'intro') return; if (len(a.x, a.z) > 4) this.yaw += clamp(turn(Math.atan2(a.z, a.x) - this.yaw) * .09, -.05, .05); }
  frame(V) { const a = this.me, c = Math.cos(this.yaw), s = Math.sin(this.yaw); if (this.phase === 'clear') return { p:V(c * 74, 26, s * 74), t:V(0, 12, 0), fov:54, k:.07 }; const up = this.quake > 0 ? 12 : this.wave > 1 ? 7 : 8, r = len(a.x, a.z); return { p:V(a.x + c * 23, a.y + 11, a.z + s * 23), t:V(a.x * .45, a.y * .6 + up, a.z * .45), fov:60 + clamp(20 - r, 0, 12), k:.14 }; }
}
// ---- THE RACE: one long street. Buildings come down across it, and clocks are worth going out of your way for
class Race extends Stage {
  freeze(n) { if (n >= 12) super.freeze(6); } // no stutter while buildings fall all around you: only your own crash is felt
  get R() { return 1e6; } get far() { return 1; }
  setup() { this.towers.clear(); Object.assign(this.me, { x:0, z:0, y:0, fx:1, fz:0 }); this.yaw = Math.PI; this.row = -3; this.got = 0; this.fall = new Map(); while (this.row < 9) this.build(this.row++); this.things = this.clocks(); this.total = this.things.length; this.play(); }
  tall(i, k) { if (k === -3 || k === 2) return 9 + Math.floor(hash(i, k) * 7); if (i < 1 || i >= ROWS - 1 || hash(i, k, 1) < .14) return 0; return 2 + Math.floor(hash(i, k) * 7); }
  solid(i, k) { return k === -3 || k === 2 || hash(i, k, 2) > .5 || this.tall(i, k) < 4; } // the other half come down
  build(i) { for (let k = -3; k < 3; k++) { const h = this.tall(i, k); if (!h) continue; const id = i + ',' + k; this.towers.set(id, { id, x:(i + .5) * PITCH, z:(k + .5) * PITCH, h, cells:new Uint8Array(N * N * h).fill(1), ver:1, weak:-1, grace:0 }); if (!this.solid(i, k)) this.fall.set(id, 34 + hash(i, k, 3) * 34); } for (let m = -2; m < 3; m++) { const h = this.heap(i, m); if (h) this.towers.set('b' + i + ',' + m, { id:'b' + i + ',' + m, x:(i + .5) * PITCH, z:m * PITCH, h, cells:new Uint8Array(N * N * h).fill(1), ver:1, weak:-1, grace:0 }); } }
  heap(i, m) { return i < 2 || i >= ROWS - 1 ? 0 : i % 3 === 2 || hash(i, m, 6) < .3 ? 1 + Math.floor(hash(i, m, 7) * 2.6) : 0; } // what is left of a building, right across the street. Every third block all the streets are shut, so you have to get off the ground
  towerAt(x, z) { const i = Math.floor(x / PITCH), m = Math.round(z / PITCH); return Math.abs(z - m * PITCH) <= 5 && this.towers.get('b' + i + ',' + m) || super.towerAt(x, z); }
  worthOf(s) { return Math.round(s * this.pace * 2) / 2; }
  clocks() { // one in six waits on a side street. The rest are on top of the barricades, or up on the roofs
    const l = [], add = (x, y, z, s, high) => l.push({ id:l.length, x, y, z, s:this.worthOf(s), ...(high ? { high:1 } : {}) });
    for (let i = 2; i < ROWS - 2; i++) { if (i % 9 === 4) add(i * PITCH, 3.2, hash(i, 5) < .5 ? -24 : 24, GROUND); if (i % 3 === 2) { const m = Math.floor(hash(i, 8) * 3) - 1; add((i + .5) * PITCH, this.heap(i, m) * C + 6, m * PITCH, HOP); }
      if (i % 3 === 0) { const ks = [-2, -1, 0, 1].filter(k => this.solid(i, k) && this.tall(i, k) >= 3).sort((p, q) => hash(i, p, 9) - hash(i, q, 9)); if (ks.length) add((i + .5) * PITCH, this.tall(i, ks[0]) * C + 3.6, (ks[0] + .5) * PITCH, HIGH, 1); } } return l; }
  play() {
    const a = this.me, g = this.f[1]; g.x = a.x + 400; g.y = a.y; g.z = a.z; g.inv = 99; g.hp = 1000; a.hp = 1000; a.en = Math.max(a.en, 40); a.z = clamp(a.z, -48, 48); if (a.x < -20) a.x = -20;
    while (this.row * PITCH < a.x + 230 && this.row < ROWS + 9) this.build(this.row++); for (const [id, t] of this.towers) if (t.x < a.x - 90) { this.towers.delete(id); this.fall.delete(id); } if (this.craters.length > 10) this.craters.shift();
    if (this.phase !== 'fight') return; for (const [id, at] of this.fall) { const t = this.towers.get(id); if (!t || t.x - a.x > at) continue; this.fall.delete(id); if (t.x < a.x + 6) continue; const k = Math.floor(t.z / PITCH), r = hash(t.x, t.z, 4), side = k === -2 ? 1 : k === 1 ? -1 : r < .5 ? 1 : -1; t.weak = 1 + (r > .7 ? 1 : 0); this.topple(t, r > .8 ? -1 : 0, r > .8 ? 0 : side, 6); } // across a street, or back at you
    for (const q of this.things) if (len(q.x - a.x, (q.y - a.y - MID) * .8, q.z - a.z) < 4.6) { this.clock += q.s * 60; this.got++; q.gone = 1; this.emit('clock', { x:q.x, y:q.y, z:q.z, s:q.s, n:this.got, by:0 }); } this.things = this.things.filter(q => !q.gone); if (a.x >= GATE) this.finish(true);
  }
  blow() {} camera() {}
  frame(V) { const a = this.me; return { p:V(a.x - 25, Math.max(a.y * .85 + 14, 12), a.z * .92), t:V(a.x + 18, a.y * .8 + 3, a.z * .96), fov:60, k:.16 }; }
}
export const makeStage = o => new { targets:Targets, race:Race, boss:Boss }[o.kind](o);

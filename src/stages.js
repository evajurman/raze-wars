// The arcade bonus stages: target break, the monolith and the city race. Each is a fight with nobody in it.
// The opponent is a ghost: never drawn, never hurt, standing on whatever you should be aiming at. Everything a fighter can do already aims at their opponent, so it all works here.
import { sin, cos, atan2, hypot, pow } from './math.js';
import { Sim, C, N, PITCH, RADIUS, MID } from './sim.js'; import { FEEL as F } from './tune.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = hypot, L = 4, S = 8, turn = e => atan2(sin(e), cos(e)), hash = (a, b, c = 0) => { const s = sin(a * 127.1 + b * 311.7 + c * 74.7 + 3.1) * 43758.5453; return s - Math.floor(s); };
// name, what to do, and seconds on the clock for each difficulty (the monolith has no clock, it fights back)
export const STAGES = {
  targets:{ name:'TARGET BREAK', hint:'Break all ten', time:[50, 36, 26] },
  race:{ name:'CITY RACE', hint:'Jump the barricades. Clocks give you more time', time:[20, 11, 6] },
  boss:{ name:'MONOLITH', hint:'Break the crystals, then the tower', gap:[42, 30, 27], open:[14, 11, 9], rest:[70, 40, 26], warn:[66, 54, 46] },
};
const SEED = { targets:31, race:5, boss:12 }, ROWS = 50; export const GATE = ROWS * PITCH, GROUND = 1, HOP = 2, HIGH = 4; // seconds from a clock on the street, on a barricade, and up on a roof
class Stage extends Sim {
  constructor(o) { super({ ...o, seed:SEED[o.kind], p2:'human', level:1, tense:o.kind === 'boss' }); this.label = STAGES[o.kind].name; }
  nextRound() { super.nextRound(); const [a, b] = this.f; Object.assign(b, { ghost:1, c:11, alt:a.c === 11 ? 1 - a.alt % 2 : 0, inv:99, hp:1000 }); this.things = []; this.cur = null; this.endT = 0; this.pace = this.kind === 'race' ? pow(this.st(a).run, -.4) : 1; /* slow fighters get longer clocks, so everyone runs the same race */ this.clock = Math.round(STAGES[this.kind].time?.[this.tier] * this.pace) * 60 || null; this.setup(); }
  foeOf() { return this.f[1]; }
  get me() { return this.f[0]; }
  // ---- the ghost takes every blow and passes it on to whatever it stands for
  set(f, s) { if (!f.ghost) super.set(f, s); }
  hurl(v, ...a) { if (!v.ghost) super.hurl(v, ...a); }
  update(f) { if (!f.ghost) super.update(f); }
  spread() {} superKills() { return false; } dropDamage() { return 0; } crack() { return false; }
  damage(a, v, d, en, kind, tag) { if (v.ghost) { if (v.inv || this.phase !== 'fight' || !this.cur) return; a.en = Math.min(100, a.en + (en ?? 6)); this.blow(d * (this.st(a)[kind] ?? 1) * F.damage, a); } else if (this.kind === 'boss') super.damage(a, v, d * [.45, .68, .9][this.tier], en, kind, tag); }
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
  play() { for (const q of this.things) if (q.orbit) { const u = this.t * .028 + q.id; q.x = q.ox + cos(u) * q.orbit * (q.id % 2 ? 1 : 0); q.z = q.oz + sin(u) * q.orbit; } this.aimAt(this.things); this.dig(); }
  dig() { // swinging at a target behind a wall smashes the way open
    const a = this.me, q = this.cur; if (!q || ['free', 'dash', 'shield', 'hurled', 'down', 'hit'].includes(a.state) || a.t0 === this.dug) return; const x = a.x - q.x, y = a.y + MID - q.y, z = a.z - q.z, d = len(x, y, z); if (d > 21 || !this.blocked(a.x, a.y + MID, a.z, q.x, q.y, q.z)) return; this.dug = a.t0; for (let i = 0; i <= 1; i += 3.5 / d) this.carve(q.x + x * i, q.y + y * i, q.z + z * i, 4.1, -x / d * .4, .1, -z / d * .4); this.emit('punchwall', { x:a.x - x / d * 3, y:a.y + MID, z:a.z - z / d * 3 }); }
  blow() { const q = this.cur; this.cur = null; this.f[1].inv = 99; this.things = this.things.filter(e => e !== q); this.left = this.things.length; this.emit('target', { x:q.x, y:q.y, z:q.z, n:this.total - this.left, left:this.left, by:0 }); this.freeze(5); if (!this.left) this.finish(true); }
  camera(a) { const q = this.cur; if (!q || this.phase === 'intro') return; const dx = a.x - q.x, dz = a.z - q.z; if (len(dx, dz) > 6) this.yaw += clamp(turn(atan2(dz, dx) - this.yaw) * .06, -.035, .035); }
  frame(V) { const a = this.me, q = this.cur, d = q ? len(q.x - a.x, q.z - a.z) || 1 : 1, k = q ? Math.min(12, d * .35) / d : 0, t = V(a.x + (q ? (q.x - a.x) * k : 0), a.y + MID + 2 + (q ? clamp((q.y - a.y) * .3, -4, 7) : 0), a.z + (q ? (q.z - a.z) * k : 0)); return { p:V(a.x + cos(this.yaw) * 29, a.y + 15, a.z + sin(this.yaw) * 29), t, fov:52, k:.12 }; }
}
// ---- THE WARM UP: targets for as long as you like, while you wait for somebody to join your room. Break one and another turns up somewhere else
class Warm extends Targets {
  constructor(o) { super(o); this.label = 'WARM UP'; }
  setup() { this.warm = 1; this.hits = 0; super.setup(); this.clock = null; }
  spot() { // over a street, not on top of you or another target
    const a = this.me, n = this.hits; let p; for (let i = 0; i < 24; i++) { const s = (Math.floor(hash(n, i, 1) * 5) - 2) * PITCH, u = hash(n, i, 2) * 100 - 50, [x, z] = hash(n, i, 3) < .5 ? [s, u] : [u, s]; p = { x, y:4 + hash(n, i, 4) * hash(n, i, 5) * 16, z }; if (len(x, z) < 58 && len(x - a.x, z - a.z) > 16 && this.things.every(q => len(x - q.x, z - q.z) > 13)) break; } return p; }
  blow() { const q = this.cur; this.cur = null; this.f[1].inv = 99; this.things = this.things.filter(e => e !== q); this.hits++; const p = this.spot(); this.things.push({ ...p, id:9 + this.hits, ox:p.x, oz:p.z, ...(this.hits % 4 ? {} : { orbit:8 }) }); this.emit('target', { x:q.x, y:q.y, z:q.z, n:(this.hits - 1) % 10 + 1, left:this.left, by:0 }); this.freeze(5); }
}
// ---- THE MONOLITH: taller than the dome. Crystals standing around it feed its shield. Break them all and the bottom floor can be smashed like any building, for a while; smash enough of it and everything above comes down a floor
export const BLOCK = 7.5, FLOOR = 15, M = 6, LAY = 6; // half its width, the height of a floor, and the floor in cells
const TALL = 120, LOW = 14, CORE = 380, WAVES = [{ hp:85, floor:430, at:[[24, 0, 4], [-24, 24, 4], [0, -24, 4]] }, { hp:95, floor:540, at:[[24, 24, 4], [-24, 24, 11], [-24, -24, 4], [24, -24, 11]] }], FACES = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const RING = [[48, 0], [48, 48], [0, 48], [-48, 48], [-48, 0], [-48, -48], [0, -48], [48, -48]], LOCK = 16; // the last stage's turrets, over the crossroads. The aim line stops following you this many frames before the shot
class Boss extends Stage {
  setup() {
    for (const [id, t] of this.towers) if (len(t.x, t.z) < 30) this.towers.delete(id); Object.assign(this.me, { x:0, z:46, y:0 }); this.yaw = Math.PI / 2; this.mono = { id:'mono', x:0, z:0, h:1, cells:new Uint8Array(1), ver:1, weak:-1, grace:1e9 };
    this.top = TALL; this.base = FLOOR; this.floor = null; this.wave = -1; this.guns = []; this.turrets = []; this.aims = []; this.beam = null; this.total = WAVES.reduce((s, w) => s + w.hp * w.at.length + w.floor, 0) + CORE; this.health = this.total; this.next();
  }
  next() { // the next floor: new crystals, new guns, and the shield is back
    this.wave++; const w = WAVES[this.wave]; if (!w) { this.mode = 'core'; this.floor = null; this.things = [{ id:99, core:1, hp:CORE, max:CORE, x:0, z:0, y:0 }]; this.turrets = RING.map(([x, z], id) => ({ id, x, z, y:2, k:0 })); this.aims = []; this.rest = 50; this.emit('core', { x:0, y:this.top + 3, z:0 }); return; }
    this.floor = { cells:new Uint8Array(M * M * LAY).fill(1), ver:this.wave * 1000 + 1, hp:w.floor, max:w.floor, left:M * M * LAY }; this.raise(w.at.map((_, i) => i), 1);
    this.guns = []; for (const [nx, nz] of FACES) for (const [y, o] of this.wave ? [[19, 3.5], [26, -3.5]] : [[20, 0]]) this.guns.push({ nx, nz, y0:y, x:nx * BLOCK + (nx ? 0 : o), z:nz * BLOCK + (nz ? 0 : o), k:0, out:1, wave:this.wave });
  }
  raise(list, k) { const w = WAVES[this.wave]; this.mode = 'shield'; this.left = 0; this.things = list.map(i => { const [x, z, y] = w.at[i]; return { id:this.wave * 10 + i, i, x, y, z, hp:w.hp * k, max:w.hp * k, crystal:1 }; }); }
  blow(d) {
    const q = this.cur, b = this.me, was = q.hp; d = Math.min(d, q.hp); q.hp -= d; b.sync = Math.min(100, b.sync + d * .16); if (!q.extra) this.health -= d; if (d >= 5) this.emit('dmg', { by:0, on:1, d, x:q.x, y:q.y, z:q.z }); q.hot = 1; if (q.floor) { this.floor.hp = q.hp; this.bite(q, d); } if (q.hp > .5) return; if (!q.extra) this.health -= q.hp;
    if (q.core) { this.things = []; this.cur = null; this.emit('monoend', { x:0, y:this.top, z:0, by:0 }); this.guns = []; this.aims = []; this.shots = []; b.inv = 400; this.freeze(30); this.finish(true); return; }
    if (q.floor) return this.collapse(); this.things = this.things.filter(e => e !== q); this.cur = null; this.f[1].inv = 99; this.emit('pointdown', { x:q.x, y:q.y, z:q.z, n:3 - this.things.length, by:0 }); this.freeze(12);
    if (!this.things.length) { this.mode = 'open'; this.left = STAGES.boss.open[this.tier] * 60; this.beam = null; this.things = [{ id:50 + this.wave, floor:1, hp:this.floor.hp, max:this.floor.max, x:0, y:0, z:0 }]; this.emit('shieldoff', { x:0, y:FLOOR / 2, z:0 }); }
  }
  // ---- the bottom floor is made of the same cells as every other building
  cell(i, j, k) { return (j * M + k) * M + i; }
  spot(n) { const i = n % M, k = Math.floor(n / M) % M, j = Math.floor(n / M / M); return [(i + .5 - M / 2) * C, this.base - FLOOR + (j + .5) * C, (k + .5 - M / 2) * C]; }
  bite(q, d) { // the harder the hit, the more comes off, starting where it landed
    const F = this.floor, want = Math.round(M * M * LAY * .68 * (1 - Math.max(0, F.hp) / F.max)), gone = M * M * LAY - F.left, n = Math.min(F.left, want - gone); if (n < 1) return; const l = []; for (let c = 0; c < F.cells.length; c++) if (F.cells[c]) { const [x, y, z] = this.spot(c); l.push([len(x - q.x, (y - q.y) * .8, z - q.z) + hash(c, F.ver) * 1.4, c, x, y, z]); } l.sort((a, b) => a[0] - b[0]);
    const cut = l.slice(0, n); for (const e of cut) F.cells[e[1]] = 0; F.left -= n; F.ver++; const a = this.me, m = len(a.x - q.x, a.z - q.z) || 1; this.emit('cells', { cells:cut.map(e => e.slice(2)), vx:(a.x - q.x) / m * .35, vy:.1, vz:(a.z - q.z) / m * .35 }); this.emit('punchwall', { x:q.x, y:q.y, z:q.z });
  }
  aimFloor(q) { // whatever is still standing and nearest to you
    const a = this.me; let b = null, bd = 1e9; for (let c = 0; c < this.floor.cells.length; c++) if (this.floor.cells[c]) { const [x, y, z] = this.spot(c), d = len(x - a.x, (y - a.y - MID) * 1.6, z - a.z); if (d < bd) { bd = d; b = [x, y, z]; } } if (b) [q.x, q.y, q.z] = b;
  }
  collapse() { // what is left of the floor bursts, and the rest of it drops
    const F = this.floor, l = []; for (let c = 0; c < F.cells.length; c++) if (F.cells[c]) l.push(this.spot(c)); this.emit('cells', { cells:l, vx:0, vy:.3, vz:0 }); this.emit('floorgone', { x:0, y:FLOOR / 2, z:0, n:this.wave }); this.floor = null; this.mode = 'fall'; this.things = []; this.cur = null; this.f[1].inv = 99; this.left = 0; this.beam = null; this.guns.forEach(g => g.out = 0); this.shots = []; this.fallV = 0; this.sank = 0; this.hangs = 16; this.push(); this.freeze(24);
  }
  push() { const a = this.me, e = BLOCK + 2.5; if (Math.abs(a.x) > e || Math.abs(a.z) > e || a.y > this.base + 2 || ['hurled', 'down'].includes(a.state)) return; const m = len(a.x, a.z) || 1, x = a.x / m || 0, z = a.z / m || (a.x ? 0 : 1); this.hurl(a, x, .45, z, 1.5); a.inv = 40; } // thrown clear before it lands
  drop() {
    if (this.hangs-- > 0) return; if (this.base > 0) { this.fallV = Math.min(1.5, this.fallV + .055); const d = Math.min(this.base, this.fallV); this.base -= d; this.top -= d; this.push(); if (this.base > 0) return; this.emit('quake', { x:0, y:0, z:0, n:this.wave }); this.crater(0, 0, 17, 1.2); this.freeze(16); this.shock = 4; for (const t of this.towers.values()) if (t.weak >= 0 && len(t.x, t.z) < 52) this.topple(t, t.x, t.z, 6); if (this.wave < WAVES.length - 1) { this.base = FLOOR; this.next(); } return; }
    if (this.top > LOW) { this.sank = Math.min(1.25, this.sank + .016); this.top = Math.max(LOW, this.top - this.sank); if (this.t % 6 === 0) this.emit('rumble', { x:0, y:0, z:0 }); if (this.top > LOW) return; } this.emit('quake', { x:0, y:0, z:0, n:2 }); this.next(); // the last time, it does not stop: straight down through the street until only the tip is left
  }
  get quake() { return this.mode === 'fall' && !(this.hangs > 0) ? 1 : 0; }
  cellAt(x, y, z) {
    if (!this.mono || Math.abs(x) >= BLOCK || Math.abs(z) >= BLOCK || y >= this.top || y < -3) return super.cellAt(x, y, z); if (y >= this.base) return this.mono; if (!this.floor) return null; if (this.mode === 'shield') return this.mono; // nobody gets in through the holes while the shield is up
    return this.floor.cells[this.cell(Math.floor(x / C + M / 2), Math.min(LAY - 1, Math.max(0, Math.floor(y / C))), Math.floor(z / C + M / 2))] ? this.mono : null;
  }
  shotTick(s) { // with the shield down, a shot counts wherever on the floor it lands
    const q = this.cur; if (s.by || !q?.floor || s.wait > 0 || s.gone || this.phase !== 'fight') return super.shotTick(s); const v = len(s.vx, s.vy, s.vz) || 1, r = 1 + (s.r ?? .5); for (let u = 0; u <= v + r; u += .8) { const x = s.x + s.vx / v * u, y = s.y + s.vy / v * u, z = s.z + s.vz / v * u; if (y >= this.base || this.cellAt(x, y, z) !== this.mono) continue; const a = this.me; [q.x, q.y, q.z] = [x, y, z]; s.gone = true; if (s.kind === 'hook') this.set(a, 'recoil'); this.damage(a, this.f[1], s.dmg || 22, s.kind === 'bolt' ? 0 : 6, 'shot'); this.emit(s.kind === 'blast' ? 'boom' : 'fizz', { x, y, z, by:0, r:s.r ?? .5 }); return false; } return super.shotTick(s); }
  touch(t, ...a) { return t === this.mono ? false : super.touch(t, ...a); }
  clear(f) { // nobody is ever left standing inside it
    const x = Math.abs(f.x), z = Math.abs(f.z), e = BLOCK + 1.15; if (x > e + 1 || z > e + 1) return super.clear(f); if (this.boxHit(f.x, f.y + .1, f.z, 1, 5) !== this.mono) return; if (f.y > this.top - 2.5) { f.y = this.top; f.vy = Math.max(0, f.vy); } else if (x > z) f.x = Math.sign(f.x || 1) * e; else f.z = Math.sign(f.z || 1) * e; }
  fly(f, o) { super.fly(f, o); const e = BLOCK + 1.2; if (Math.abs(f.x) < e && Math.abs(f.z) < e && this.boxHit(f.x, f.y + .1, f.z, 1, 5) === this.mono) { if (Math.abs(f.x) > Math.abs(f.z)) { f.x = Math.sign(f.x || 1) * e; f.vx *= -.4; } else { f.z = Math.sign(f.z || 1) * e; f.vz *= -.4; } } }
  play() {
    if (this.phase === 'clear') { const r = (this.endT - 62) * 1.05; for (const t of this.towers.values()) if (!t.done && len(t.x, t.z) < r) { t.done = 1; if (t.h > 3 && t.cells[N * N * 2]) { t.weak = 1; this.topple(t, t.x, t.z, 3); } } return; } // the shock wave reaches the city
    const a = this.me, live = this.phase === 'fight'; if (live && this.mode === 'fall') this.drop();
    for (const q of this.things) { if (q.core) q.y = this.top + 3.4; if (q.floor) this.aimFloor(q); if (q.hot) q.hot = Math.max(0, q.hot - .08); } for (const g of this.guns) { g.k += ((g.out ? 1 : 0) - g.k) * .08; g.y = g.y0 - (this.floor ? 0 : FLOOR - this.base); if (g.hot) g.hot = Math.max(0, g.hot - .06); } this.guns = this.guns.filter(g => g.out || g.k > .03);
    this.aimAt(this.things); this.f[1].hp = Math.max(0, this.health / this.total * 1000); if (!live) return;
    if (this.mode === 'open' && --this.left <= 0) { const n = WAVES[this.wave].at.length, k = this.t % n; this.raise([k, (k + (n > 3 ? 2 : 1)) % n], .6); for (const q of this.things) q.extra = 1; this.cur = null; this.push(); this.emit('shieldon', { x:0, y:FLOOR / 2, z:0 }); } // too slow: two of the crystals grow back, a little weaker. The damage you did stays done
    this.shoot(a); this.sweep2(a); this.snipe(a);
  }
  toCore() { this.wave = WAVES.length - 1; this.base = 0; this.top = LOW; this.floor = null; this.guns = []; this.shots = []; this.beam = null; this.health = CORE; this.next(); } // straight to the last stage, for the debugger and the checks
  snipe(a) { // the last stage: the crystal itself is helpless, and turrets round the edge fire in at you. Each draws a line to you first, and the line stops moving just before the shot, so keep moving or block it
    if (this.mode !== 'core') return; const S = STAGES.boss, W = S.warn[this.tier]; for (const g of this.turrets) { g.k += (1 - g.k) * .05; g.y = 2 + g.k * 20; if (g.hot) g.hot = Math.max(0, g.hot - .05); }
    this.aims = this.aims.filter(q => { const g = q.g; q.t++; if (q.t <= W - LOCK) { q.x = a.x; q.y = a.y + MID; q.z = a.z; if (q.t === W - LOCK) this.emit('aimlock', { x:g.x, y:g.y, z:g.z }); } if (q.t < W) return true;
      const dx = q.x - g.x, dy = q.y - g.y, dz = q.z - g.z, m = len(dx, dy, dz) || 1, v = 1.9 + this.tier * .2, u = 3.4 / m; g.hot = 1; this.shots.push({ id:this.t * 16 + g.id, by:1, x:g.x + dx * u, y:g.y + dy * u, z:g.z + dz * u, vx:dx / m * v, vy:dy / m * v, vz:dz / m * v, life:90, turn:0, kind:'blast', r:.9, dmg:110, hurl:0 }); this.emit('gun', { x:g.x + dx * u, y:g.y + dy * u, z:g.z + dz * u, dx:dx / m, dy:dy / m, dz:dz / m }); return false; });
    if (this.aims.length || this.shots.some(s => s.by) || a.inv || ['down', 'hurled', 'super'].includes(a.state) || --this.rest > 0) return; // one volley at a time, and never at somebody who is getting up
    const c = cos(this.yaw), s = sin(this.yaw), l = this.turrets.filter(g => { const dx = g.x - a.x, dz = g.z - a.z, u = (dx * c + dz * s) / (len(dx, dz) || 1); return g !== this.last && u < .35 && u > -.95 && !this.blocked(g.x, g.y, g.z, a.x, a.y + MID, a.z); }); if (!l.length) return; // never from behind the camera, never hidden behind the crystal, never through a wall
    const n = (this.tier ? 2 : 1) + (this.health < CORE / 2 ? 1 : 0); for (let i = 0; i < n && l.length; i++) { const g = l.splice(Math.floor(hash(this.t, i, 8) * l.length), 1)[0]; this.last = g; this.aims.push({ g, t:-i * 14, x:a.x, y:a.y + MID, z:a.z }); this.emit('aim', { x:g.x, y:g.y, z:g.z }); } this.rest = S.rest[this.tier];
  }
  shoot(a) {
    const gap = STAGES.boss.gap[this.tier] * (this.mode === 'open' ? 2.4 : 1) | 0; if (this.mode === 'fall' || this.mode === 'core' || this.t % 6 !== 0 || Math.floor(this.t / gap) === this.fired) return; this.fired = Math.floor(this.t / gap); const l = this.guns.filter(g => g.k > .8 && a.x * g.nx + a.z * g.nz > BLOCK - 1); if (!l.length) return;
    const g = l[this.fired % l.length], x = g.x + g.nx * 3.4, z = g.z + g.nz * 3.4, dx = a.x + a.vx * 8 - x, dy = a.y + MID - g.y, dz = a.z + a.vz * 8 - z, m = len(dx, dy, dz) || 1, v = .95 + this.tier * .12; g.hot = 1; this.shots.push({ id:this.t * 2 + 1, by:1, x, y:g.y, z, vx:dx / m * v, vy:dy / m * v, vz:dz / m * v, life:110, turn:.012 }); this.emit('gun', { x, y:g.y, z, dx:dx / m, dy:dy / m, dz:dz / m });
  }
  sweep2(a) { // while its shield is up, the second floor also swings a beam round at knee height. Jump it, shield it or dash out of range
    if (this.wave !== 1 || this.mode !== 'shield') { this.beam = null; return; } if (!this.beam) { this.beam = { a:atan2(a.z, a.x) + Math.PI * .9, t:0, dir:this.spun = -(this.spun ?? 1), go:0 }; this.emit('beamwarn', { x:0, y:3, z:0 }); } const b = this.beam; b.t++; const v = .017 + this.tier * .003; if (b.t === 60) this.emit('beamon', { x:0, y:3, z:0 }); if (b.t < 60) return; if (b.go > Math.PI * 2) { if (b.t > b.end) this.beam = null; return; } b.a += v * b.dir; b.go += v; b.end = b.t + 150;
    const c = cos(b.a), s = sin(b.a), al = a.x * c + a.z * s, off = a.x * -s + a.z * c; if (al > BLOCK && al < 62 && Math.abs(off) < 2 && a.y < 3.4 && !a.inv && a.state !== 'down' && a.state !== 'hurled') { if (a.state === 'shield') { a.en -= 30; a.inv = 30; this.emit('block', { x:a.x, y:a.y + MID, z:a.z }); if (a.en <= 0) { a.en = 0; this.set(a, 'stagger'); a.stun = 50; } } else { this.damage(this.f[1], a, 90, 0, 'env'); if (this.phase === 'fight' || this.phase === 'ko') { this.hurl(a, c, .35, s, 1.5); this.emit('heavy', { x:a.x, y:a.y + MID, z:a.z, dx:c, dy:.3, dz:s, pow:1.5, by:1, on:0 }); this.slam(14, a, 1); } } }
    if (b.t % 8 === 0) for (const t of this.towers.values()) { const q = t.x * c + t.z * s, w = t.x * -s + t.z * c; if (q > 0 && q < 60 && Math.abs(w) < 5.5 && t.weak < 0 && t.h > 3 && t.cells[N * N * 2]) { t.weak = 1; this.topple(t, t.x, t.z, 4); break; } } }
  camera(a) { // behind you, or outside the crystal you are going for, always looking in at the monolith
    if (this.phase === 'intro') return; const q = this.cur?.crystal ? this.cur : null, near = q && len(a.x - q.x, a.z - q.z) < 26, x = near ? q.x + (a.x - q.x) * .3 : a.x, z = near ? q.z + (a.z - q.z) * .3 : a.z; if (len(x, z) > 4) this.yaw += clamp(turn(atan2(z, x) - this.yaw) * .09, -.05, .05); }
  frame(V) {
    const a = this.me, c = cos(this.yaw), s = sin(this.yaw); if (this.phase === 'clear') return { p:V(c * 74, 26, s * 74), t:V(0, 12, 0), fov:54, k:.07 }; if (this.mode === 'fall') { const u = this.wave > 0 ? 1 : .4; return { p:V(a.x * .5 + c * (46 + u * 20), 13 + u * 8, a.z * .5 + s * (46 + u * 20)), t:V(a.x * .2, 10 + Math.min(18, this.top * .16), a.z * .2), fov:62, k:.08 }; }
    const up = this.mode === 'core' ? 7 : this.mode === 'open' ? 4 : 8, r = len(a.x, a.z), k = this.mode === 'open' ? .7 : .45; return { p:V(a.x + c * 23, a.y + 11, a.z + s * 23), t:V(a.x * k, a.y * .6 + up, a.z * k), fov:60 + clamp(20 - r, 0, 12), k:.14 };
  }
}
// ---- THE RACE: one long street. Missiles come in from both sides and bring the buildings down across it, and clocks are worth going out of your way for
const FLIGHT = 42; // frames a missile takes to reach its building
class Race extends Stage {
  freeze(n) { if (n >= 12) super.freeze(6); } // no stutter while buildings fall all around you: only your own crash is felt
  get R() { return 1e6; } get far() { return 1; }
  setup() { this.towers.clear(); Object.assign(this.me, { x:0, z:0, y:0, fx:1, fz:0 }); this.yaw = Math.PI; this.row = -3; this.got = 0; this.fall = new Map(); this.rockets = []; while (this.row < 9) this.build(this.row++); this.things = this.clocks(); this.total = this.things.length; this.play(); }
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
    this.rocketTick(); if (this.phase !== 'fight') return; for (const [id, at] of this.fall) { const t = this.towers.get(id); if (!t || t.x - a.x - Math.max(0, a.vx) * FLIGHT > at) continue; this.fall.delete(id); if (t.x < a.x + 6) continue; const k = Math.floor(t.z / PITCH), r = hash(t.x, t.z, 4), side = k === -2 ? 1 : k === 1 ? -1 : r < .5 ? 1 : -1; this.launch(t, side, 1 + (r > .7 ? 1 : 0)); } // fired early enough to land when you are as close as it wants
    for (const q of this.things) if (len(q.x - a.x, (q.y - a.y - MID) * .8, q.z - a.z) < 4.6) { this.clock += q.s * 60; this.got++; q.gone = 1; this.emit('clock', { x:q.x, y:q.y, z:q.z, s:q.s, n:this.got, by:0 }); } this.things = this.things.filter(q => !q.gone); if (a.x >= GATE) this.finish(true);
  }
  launch(t, side, weak) { const x = t.x - PITCH / 2, y = (weak + .5) * C, z = t.z - side * 5; this.rockets.push({ id:t.id, side, weak, n:0, a:[x, 46, t.z - side * 72], b:[x, 30, z - side * 3], c:[t.x, y, z], x, y:46, z:t.z - side * 72, vx:0, vy:0, vz:side }); this.emit('rocket', { x, y:46, z:t.z - side * 72, side }); } // side: which way it flies, and which way the building falls. It comes in over the rooftops, above the cross street, and dives into the wall at the end
  rocketTick() {
    this.rockets = this.rockets.filter(q => { const u = 1 - Math.sqrt(Math.max(0, 1 - ++q.n / FLIGHT)), at = i => q.a[i] * (1 - u) * (1 - u) + 2 * q.b[i] * u * (1 - u) + q.c[i] * u * u, p = [at(0), at(1), at(2)]; q.vx = p[0] - q.x; q.vy = p[1] - q.y; q.vz = p[2] - q.z; [q.x, q.y, q.z] = p; if (q.n < FLIGHT) return true;
      this.emit('rockethit', { x:q.x, y:q.y, z:q.z, side:q.side }); const t = this.towers.get(q.id); if (t && t.cells.slice((q.weak + 1) * N * N).some(Boolean)) { t.weak = q.weak; this.topple(t, 0, q.side, 3); } return false; });
  }
  blow() {} camera() {}
  frame(V) { const a = this.me; return { p:V(a.x - 25, Math.max(a.y * .85 + 14, 12), a.z * .92), t:V(a.x + 18, a.y * .8 + 3, a.z * .96), fov:60, k:.16 }; }
}
export const makeStage = o => o.warm ? new Warm({ ...o, kind:'targets' }) : new { targets:Targets, race:Race, boss:Boss }[o.kind](o);

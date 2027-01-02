// What TIMBER, SLAB, FANG and RAIL do that nobody else can. Mixed into Sim like weapons.js, with the same rules: no Math.random, no browser sin and cos, and everything that lasts lives on the sim, so online play can rewind it.
//   SLAB    f.slab pieces of rubble circle him. They come from any building that breaks nearby. Tap K throws a few, hold K sends all of them out
//   TIMBER  sim.notches marks buildings. They stand until the held axe calls them down, one a beat
//   FANG    f.wolf is 1 while the energy lasts (2 during the air special, which costs nothing)
//   RAIL    f.rush, 0 to 100, is speed, and speed is damage. A blocked hit takes all of it
import { sin, cos, atan2, hypot } from './math.js';
import { S16, BEAT, STATS, DARK } from './tune.js';
import { N, C, RADIUS, MID, K, L, S } from './sim.js';
const TIMBER = 6, SLAB = 11, FANG = 5, RAIL = 9; // as in weapons.js, which loads after this file
const len = hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const PILE = 12, GATHER = 28, CELLS = 9, novaR = n => 9 + n; // most rubble carried, how near a building has to break, how many cells make a piece, how far a blast reaches
export const NOTCHES = 4;
export const WOLF = { need:35, drain:.34, feed:.7, hurt:1.35, spent:34, early:14 }; // energy to turn, lost each frame, share of the usual energy per hit, damage taken, how long the change back leaves you open when it runs out and when you choose it
const PACK = { run:1.45, dash:1.25, jump:1.18, punch:1.22, shot:1.22, light:1.1, rec:.75, regen:0 }, mix = (s, k) => ({ ...s, ...Object.fromEntries(Object.entries(k).map(([q, v]) => [q, s[q] * v])), dashes:s.dashes + (k === PACK ? 1 : 0) });
const wolves = [STATS, DARK].map(s => mix(s[FANG], PACK)), rushes = [STATS, DARK].map(s => Array.from({ length:11 }, (_, i) => mix(s[RAIL], { run:.85 + i * .085, punch:.78 + i * .05, shot:.78 + i * .05 })));
const s0 = { s:6, a:4, r:11, reach:20, cap:2.6 };
export const BITE = { l1:{ ...s0, dmg:20, stun:46, next:'l2' }, l2:{ ...s0, dmg:20, stun:46, next:'l3' }, l3:{ ...s0, dmg:25, stun:52, next:'heavy' }, heavy:{ ...s0, s:12, r:18, dmg:54, hurl:2.3, aim:1 } }; // a wolf's J
export const Specials = {
  stOf(f, dark) { return f.wolf ? wolves[dark ? 1 : 0] : f.c === RAIL ? rushes[dark ? 1 : 0][['super', 'flurry', 'clash'].includes(f.state) ? 5 : Math.round(clamp(f.rush, 0, 100) / 10)] : null; }, // a super is worth the same at any speed
  specialTick() {
    for (const f of this.f) if (!f.ghost) this.refused(f);
    for (const f of this.f) { if (f.ghost) continue; if (f.c === SLAB) this.pile(f); else if (f.c === FANG) this.wolfTick(f); else if (f.c === RAIL) this.rushTick(f); }
    if (this.notches?.length) this.notchTick();
  },
  // ---- SLAB
  pile(f) {
    if (['hurled', 'swung', 'reeled'].includes(f.state) && f.lost !== f.t0) { f.lost = f.t0; if (f.slab > 1) { f.slab -= f.slab >> 1; this.emit('boom', { x:f.x, y:f.y + MID, z:f.z, by:f.i }); } } // sent flying, he drops half of it
    if (f.state === 'nova' && f.cut || f.state === 'airfin') return; // what a blast breaks does not come straight back
    for (const e of this.ev) if (e.k === 'cells' || e.k === 'crash') for (const [x, y, z] of e.cells) if (len(x - f.x, z - f.z) < GATHER && Math.abs(y - f.y) < GATHER) f.dust++;
    const was = f.slab; while (f.dust >= CELLS && f.slab < PILE) { f.dust -= CELLS; f.slab++; } if (f.slab >= PILE) f.dust = 0; if (f.slab > was) this.emit('rubble', { by:f.i, x:f.x, y:f.y + MID, z:f.z, n:f.slab - was });
  },
  lob(f, o, m) { // a handful, straight at them. It falls apart a short way out
    const n = Math.min(m.lob, f.slab), dx = o.x + o.vx * 5 - f.x, dy = o.y - f.y, dz = o.z + o.vz * 5 - f.z, d = len(dx, dy, dz) || 1, near = d < 36, v = near ? [dx / d, dy / d, dz / d] : [f.fx, 0, f.fz], grp = this.t * 40 + f.i * 20; f.slab -= n;
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * .17, c = cos(a), q = sin(a), x = v[0] * c - v[2] * q, z = v[2] * c + v[0] * q; this.shots.push({ id:grp + i, grp, by:f.i, kind:'rubble', r:1.2, dmg:m.dmg * (.5 + n * .13), hurl:m.hurl ?? 0, stun:m.stun || 54, dir:m.hurl ? this.stick(f) && [this.stick(f)[0], .08, this.stick(f)[1]] : null, x:f.x + x * 2.2, y:f.y + MID + .4, z:f.z + z * 2.2, vx:x * 1.9, vy:v[1] * 1.9, vz:z * 1.9, life:13, turn:.02 }); }
    this.emit('lob', { by:f.i, x:f.x + v[0] * 2, y:f.y + MID, z:f.z + v[2] * 2, dx:v[0], dy:v[1], dz:v[2], n });
  },
  // ---- TIMBER
  markable(f, x, z, reach) { // the nearest tower to a spot that is not marked yet. Of two about as near, the one closer to the other fighter
    let best = null, bd = 1e9; const o = this.foe(f); for (const t of this.towers.values()) { if (t.h < 2 || this.notches?.some(q => q.id === t.id) || !t.cells.slice(N * N).some(Boolean)) continue; const d = len(Math.max(0, Math.abs(t.x - x) - N * C / 2), Math.max(0, Math.abs(t.z - z) - N * C / 2)), s = d + len(t.x - o.x, t.z - o.z) * .12; if (d < reach && s < bd) { bd = s; best = t; } } return best;
  },
  chopMark(f) { const o = this.foe(f), hit = len(o.x - f.x, o.y - f.y, o.z - f.z) < 10 && !o.ghost; this.notch(f, hit && this.markable(f, o.x, o.z, 16) || this.markable(f, f.x, f.z, 12)); }, // next to them if the axe reaches them, next to you if not
  notch(f, t) { // a tower he has marked stands whatever else happens to it, unless nothing is left underneath
    if (!t) return; const l = this.notches ??= [], top = t.cells.length / N / N; if (l.some(q => q.id === t.id)) return; let j = clamp(Math.floor((f.y + 2.5) / C), 0, top - 2); while (j > 0 && !t.cells.slice((j + 1) * N * N).some(Boolean)) j--; if (!t.cells.slice((j + 1) * N * N).some(Boolean)) return;
    const mine = l.filter(q => q.by === f.i && q.at == null); if (mine.length >= NOTCHES) { const old = mine[0]; l.splice(l.indexOf(old), 1); const w = this.towers.get(old.id); if (w) w.grace = this.t; } l.push({ id:t.id, by:f.i, j, x:t.x, z:t.z, at:null, t:this.t }); t.grace = 1e9; this.emit('notch', { by:f.i, x:t.x, y:(j + .5) * C, z:t.z, n:Math.min(NOTCHES, mine.length + 1) });
  },
  callDown(f) { // all of them, nearest first, one a beat. True if there was anything to call
    const mine = (this.notches ?? []).filter(q => q.by === f.i && q.at == null).sort((a, b) => len(a.x - f.x, a.z - f.z) - len(b.x - f.x, b.z - f.z) || (a.id < b.id ? -1 : 1)); mine.forEach((q, i) => { q.at = this.t + 2 + i * BEAT; q.dir = this.stick(f); }); if (mine.length) this.emit('timber', { by:f.i, x:f.x, y:f.y + .4, z:f.z, n:mine.length }); return mine.length > 0;
  },
  notchTick() {
    this.notches = this.notches.filter(q => { const t = this.towers.get(q.id); if (!t || !t.cells.slice((q.j + 1) * N * N).some(Boolean)) { if (t) t.grace = Math.min(t.grace, this.t); return false; } if (q.at == null || this.t < q.at) return true;
      const o = this.f[1 - q.by], n = this.chunks.length, d = q.dir ?? [o.x + o.vx * 20 - t.x, o.z + o.vz * 20 - t.z]; t.weak = q.j; this.topple(t, d[0], d[1], 0); if (this.chunks.length > n) Object.assign(this.chunks.at(-1), { by:q.by, av:.016 }); return false; }); // it goes toward where they are now, and faster than one that falls by itself
  },
  // ---- FANG
  flow(f, mid, k) { // hands and feet in any order. Three, then a finish that depends on what the three were
    if (!['l1', 'l2', 'l3', 'k1', 'k2'].includes(mid)) return null; const q = (f.seq ?? '') + k, n = q.length; if (n < 4) return [q, k === 'J' ? ['l1', 'l2', 'l3'][n - 1] : n === 2 ? 'k2' : 'k1'];
    return [q, q === 'KKKK' ? 'kd' : q === 'JKJK' ? 'ku' : q === 'KJKJ' ? 'palm' : k === 'K' ? 'kf' : 'heavy'];
  },
  turn(f) { this.set(f, 'howl'); f.cut = 0; this.face(f); },
  unwolf(f, early) { f.wolf = 0; this.set(f, 'turnback'); f.stun = early ? WOLF.early : WOLF.spent; this.emit('unwolf', { by:f.i, x:f.x, y:f.y + MID, z:f.z, early:early ? 1 : 0 }); },
  wolfTick(f) {
    if (f.wolf === 2 && f.state !== 'airfin' && (f.state !== 'recoil' || f.f > 8)) f.wolf = 0; if (f.wolf !== 1 || this.phase !== 'fight' || ['super', 'flurry'].includes(this.foe(f).state) || ['super', 'flurry', 'clash', 'maul', 'howl', 'airfin'].includes(f.state)) return;
    f.en = Math.max(0, f.en - WOLF.drain); if (f.en > 0) return; if (['hit', 'hurled', 'down', 'stagger', 'reeled', 'swung'].includes(f.state)) { f.wolf = 0; this.emit('unwolf', { by:f.i, x:f.x, y:f.y + MID, z:f.z, early:0 }); } else if (!(f.state === 'atk' && !f.done && f.f < f.m.s + f.m.a) && f.state !== 'pounce') this.unwolf(f);
  },
  // ---- RAIL
  rushTick(f) {
    if (this.phase !== 'fight' && !this.encore) return; const sp = len(f.vx, f.vz), high = f.y > 4 && (f.ground || f.state === 'grind'), edge = len(f.x, f.z) > RADIUS - 9 && sp > .25; let d = 0;
    if (['free', 'dash', 'grind', 'chase'].includes(f.state)) { d = sp > .2 ? sp * .62 : -.7; if (f.state === 'free' && f.going) { const dot = sp > .2 ? (f.vx * f.going[0] + f.vz * f.going[1]) / sp : 1; if (dot < .9) d -= (1 - dot) * 6; } if (d > 0 && (high || edge)) d *= 2.2; } // hard turns cost speed, rooftops and the edge of the dome give it
    else if (f.state === 'hurled' || f.state === 'swung') { if (f.lost !== f.t0) { f.lost = f.t0; f.rush *= .5; } } else if (f.state === 'hit' || f.state === 'down') d = -.5; else if (f.state === 'shield') d = -.25;
    f.going = sp > .2 ? [f.vx / sp, f.vz / sp] : null; f.rush = clamp(f.rush + d, 0, 100); if (this.kind === 'race') f.rush = 20; /* in the race everyone gets the same street */
  },
  roof(x, z) { const t = this.towerAt(x, z), g = this.groundH(x, z); if (!t) return g; const i = Math.floor((x - t.x) / C + N / 2), k = Math.floor((z - t.z) / C + N / 2); if (i < 0 || k < 0 || i >= N || k >= N) return g; for (let j = t.cells.length / N / N - 1; j >= 0; j--) if (t.cells[(j * N + k) * N + i]) return (j + 1) * C; return g; },
  // ---- the held moves, one frame at a time. Returns the gravity to use
  special(f, o, s, steer, g, { D, up, out, quit }) {
    switch (f.state) {
      case 'nova': { // SLAB: wind it up, then everything he carries goes out at once, in every direction
        if (!f.cut) { this.face(f); steer(.4); f.charge = Math.min(40, f.charge + 1); if (f.charge === 40 && !f.lock) { f.lock = 1; this.emit('lock', { by:f.i, n:8 }); } if (!f.let) { if (quit()) return g; if (!(up && f.f > 11) && f.f < 110) return g * .4; f.let = f.f; this.emit('wind', { by:f.i, x:f.x, y:f.y + MID, z:f.z }); } if (f.f < f.let + 9) return g * .4; /* let go: a short swing, then it leaves */
          f.cut = 1; f.n = f.slab; f.slab = 0; f.r = 2.5; f.f = 0; f.a0 = atan2(f.fz, f.fx); f.hit1 = 0; f.R = novaR(f.n) * (.75 + f.charge / 160); this.emit('nova', { by:f.i, x:f.x, y:f.y + MID, z:f.z, r:f.R, n:f.n }); this.freeze(3); }
        f.vx *= .7; f.vz *= .7; f.vy = Math.max(f.vy, -.05); f.r += 1.7; for (let i = 0; i < f.n; i++) { const a = f.a0 + i / f.n * Math.PI * 2, c = cos(a), q = sin(a), x = f.x + c * f.r, z = f.z + q * f.r; if (this.cellAt(x, f.y + MID, z)) { this.carve(x, f.y + MID, z, 2.9, c * .8, .15, q * .8); const t = this.towerAt(x, z); if (t) t.grace = Math.max(t.grace, this.t + 14); } }
        for (const q of this.shots) if (q.by !== f.i && len(q.x - f.x, q.y - f.y - MID, q.z - f.z) < f.r + 1) { q.gone = true; this.emit('fizz', { x:q.x, y:q.y, z:q.z, by:f.i }); }
        const dx = o.x - f.x, dz = o.z - f.z, d = len(dx, dz) || 1; if (!f.hit1 && d < f.r + 2 && d < f.R + 1.5 && Math.abs(o.y - f.y) < 10) { const u = d > .3 ? [dx / d, dz / d] : [f.fx, f.fz], r = this.strikeFrom(f, o, { x:o.x - u[0] * 2, y:o.y, z:o.z - u[1] * 2, fx:u[0], fz:u[1] }, { dmg:20 + f.n * 2.6, hurl:1.5 + f.n * .1, kind:'shot', tag:'RUBBLE' }); if (r) f.hit1 = 1; if (r === 'block') { this.set(f, 'stagger'); f.stun = this.st(o).stag; return 0; } }
        if (f.r >= f.R) { out('recoil'); f.big = true; } return g * .3; }
      case 'howl': { f.vx *= .8; f.vz *= .8; f.vy *= .9; if (!f.cut && quit()) return g; if (f.f >= 14 && !f.cut) { f.cut = 1; f.wolf = 1; f.inv = 10; this.emit('howl', { by:f.i, x:f.x, y:f.y + MID, z:f.z }); this.freeze(6); } if (f.f > 22) { out(); f.buf = {}; } return g * .3; }
      case 'turnback': f.vx *= .88; f.vz *= .88; if (f.f >= f.stun) out(); return g;
      case 'pounce': { // FANG as a wolf: crouch, leap, and if it lands the jaws close
        if (this.chord(f, f.f <= 5)) return 0; if (f.f < 6) { this.face(f); f.vx *= .6; f.vz *= .6; f.vy *= .6; return 0; } const dx = o.x + o.vx * 4 - f.x, dy = o.y - f.y, dz = o.z + o.vz * 4 - f.z, d = len(dx, dy, dz) || 1;
        if (f.f === 6) { f.dir = [dx / d, clamp(dy / d, -.9, .9), dz / d]; f.ground = false; this.emit('dash', { by:f.i, x:f.x, y:f.y + MID, z:f.z, dx:dx / d, dy:dy / d, dz:dz / d }); } else if (f.f < 14) for (const [i, e] of [dx / d, dy / d, dz / d].entries()) f.dir[i] += (e - f.dir[i]) * .12;
        const v = 1.95, h = len(f.dir[0], f.dir[2]) || 1; f.fx = f.dir[0] / h; f.fz = f.dir[2] / h; f.vx = f.dir[0] * v; f.vz = f.dir[2] * v; f.vy = f.dir[1] * v + (f.f < 11 ? .22 : -.12);
        if (D < 4.8) { const r = this.strike(f, o, { dmg:22, stun:80, kind:'shot', tag:'POUNCE' }); if (r === 'hit' && o.state === 'hit' && !o.ghost) { out('maul'); o.through = []; f.vx = f.vy = f.vz = 0; return 0; } if (r === 'hit') { out('recoil'); return 0; } if (r) return 0; }
        if (f.f > 24 || f.ground && f.f > 9) { f.vx *= .3; f.vz *= .3; out('recoil'); } return 0; }
      case 'maul': { // held in the jaws: shaken, and dragged wherever you point, through whatever is there
        if (o.state !== 'hit') { out(); return g; } const w = s ?? [f.fx, f.fz]; f.fx += (w[0] - f.fx) * .14; f.fz += (w[1] - f.fz) * .14; const h = len(f.fx, f.fz) || 1; f.fx /= h; f.fz /= h; const v = f.f < 5 ? 0 : 1.1, R = len(f.x + f.fx * 6, f.z + f.fz * 6) > RADIUS - 3; f.vx = R ? 0 : f.fx * v; f.vz = R ? 0 : f.fz * v; f.vy = 0;
        const q = sin(f.f * 1.05) * 1.1; this.plough(f, o, f.x + f.vx + f.fx * 3.1 - f.fz * q, Math.max(this.groundH(o.x, o.z), f.y + .5), f.z + f.vz + f.fz * 3.1 + f.fx * q, f.fx, f.fz); o.stun = o.f + 30; o.vx = o.vy = o.vz = 0;
        if (f.f % 6 === 0 && f.f < 30) { this.damage(f, o, 7, 4, 'shot', 'MAUL'); this.emit('light', { x:o.x, y:o.y + MID, z:o.z, by:f.i, on:o.i, n:o.combo }); if (!this.hot) return 0; }
        if (f.f >= 28 && this.t % S16 === 0) { this.strike(f, o, { dmg:36, hurl:2.3, breaks:1, kind:'shot', tag:'MAUL' }, { force:1 }); out('recoil'); f.big = true; } return 0; }
      case 'grind': { // RAIL: lays a rail of light and rides it, along the street, up a wall, over the roofs and round the dome
        if (this.chord(f, f.f <= 5)) return 0;
        const k = f.rush / 100, r = len(f.x, f.z); if (s) { f.dir[0] += (s[0] - f.dir[0]) * .11; f.dir[1] += (s[1] - f.dir[1]) * .11; } if (r > RADIUS - 5) { const nx = f.x / r, nz = f.z / r, n = f.dir[0] * nx + f.dir[1] * nz; if (n > 0) { f.dir[0] -= n * nx; f.dir[1] -= n * nz; } } let h = len(f.dir[0], f.dir[1]); if (h < .05) { f.dir = [-f.fz, f.fx]; h = 1; } f.dir[0] /= h; f.dir[1] /= h; [f.fx, f.fz] = f.dir;
        const v = .85 + .95 * k, wall = this.boxHit(f.x + f.fx * 2.4, f.y + .3, f.z + f.fz * 2.4); f.ground = false; f.climb = wall ? 1 : 0; if (wall) { f.vx = f.fx * .1; f.vz = f.fz * .1; f.vy = 1.5 + k * .6; } else { f.vx = f.fx * v; f.vz = f.fz * v; f.vy = clamp((Math.max(this.roof(f.x, f.z), this.roof(f.x + f.fx * 2, f.z + f.fz * 2)) + .35 - f.y) * .3, -.75, .6); }
        f.en -= .52; f.rush = Math.min(100, f.rush + .5); if (f.cd > 0) f.cd--;
        if (!f.cd && D < 4.2) { const big = k > .55, was = f.rush, q = this.strike(f, o, { dmg:17 + 27 * k, stun:52, kind:'shot', tag:'GRIND', ...(big ? { hurl:1.3 + k } : {}) }); if (q === 'hit') { f.cd = 20; f.rush = big ? was * .7 : was; if (big) { out(); f.vy = .6; f.vx *= .4; f.vz *= .4; f.jumps = 1; return g; } } else if (q) return 0; }
        if (f.buf[S]) { f.buf[S] = 0; out(); f.vy = .9 + k * .25; f.jumps = 1; f.dashes = this.st(f).dashes; this.emit('jump', { x:f.x, y:f.y, z:f.z, by:f.i }); return g; } if (quit()) return g; if (up && f.f > 8 || f.en <= 0) { f.en = Math.max(0, f.en); out(); f.vy = Math.max(f.vy, .42); f.jumps = 1; } return 0; }
    } return g;
  },
};

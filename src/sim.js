// The whole fight, with no rendering, no Math.random and none of the browser's own sin and cos (see math.js): same seed + same inputs = same fight. That is what makes replays work.
import { sin, cos, atan2, hypot, pow } from './math.js';
import { SUPER, FEEL as F, MOVES, HELD, STATS, DARK, S16 } from './tune.js';
import { think, pace } from './cpu.js'; import { WEAPON, WIELD, Weapons, melee } from './weapons.js'; import { SHOWS } from './shows.js'; import { BITE, WOLF } from './specials.js';
export const C = 2.5, PITCH = 24, N = 4, RADIUS = 80, MID = 2.9; // cell size, tower spacing, cells per side, barrier, foot to centre
export const J = 1, K = 2, L = 4, S = 8;
const TAG = { launch:'LAUNCH', counter:'COUNTER', smash:'SMASH', redirect:'CHASE' }; // things that count as variety in a combo
const STRING = { l1:1, l2:1, l3:1, launch:1, counter:1, k1:1, k2:1, b1:1, kh:1, ku:1 }; // presses made during these queue up in order, so a string works at any tapping speed
const len = hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Sim {
  constructor({ seed = 1, p2 = 'cpu', chars = [0, 1], alts = [0, chars[0] === chars[1] ? 1 : 0], train = false, level = 1, partner = 'stand', shadow = false, tense = true, kind = null, tier = 1, levels = null } = {}) { this.demo = p2 === 'demo'; /* nobody plays: the computer does both, each at its own level */ this.levels = levels; this.kind = kind; this.tier = tier; this.shadow = shadow; this.tense = tense; this.train = train; this.alts = alts; this.level = level; this.partner = partner; this.seed = seed; this.chars = chars; this.p2 = p2; this.t = 0; this.well = [1000, 1000]; /* practice: how far each side heals */ this.wins = [0, 0]; this.round = 0; this.rs = seed * 2654435761 >>> 0 || 1; this.nextRound(); }
  rnd() { let t = this.rs += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  nextRound() {
    this.round++; this.ev = [{ k:'reset' }]; this.stop = 0; this.yaw = Math.PI / 2; this.cine = false; this.cineT = 0; this.shots = []; this.notches = []; this.echoes = []; this.fans = []; this.fin = null; this.out = null; this.chunks = []; this.craters = []; this.cracks = []; this.ring = null; this.encore = 0; this.phase = 'intro'; this.pt = 0; { const B = 24, n = this.train ? 0 : this.round > 1 ? B : B * 2, lead = (B - this.t % B) % B + (this.round > 1 || this.train ? B : B * 2); this.open = { lead, n, end:lead + n * 3 }; } /* a look at the city, then THREE, TWO, ONE on the beat. Later rounds count twice as fast, practice not at all */ this.timing = [];
    this.towers = new Map();
    for (let i = -4; i < 4; i++) for (let k = -4; k < 4; k++) { const x = (i + .5) * PITCH, z = (k + .5) * PITCH; if (len(x, z) > RADIUS - 9) continue; const h = 5 + Math.floor(this.rnd() * 9); this.towers.set(i + ',' + k, { id:i + ',' + k, x, z, h, cells:new Uint8Array(N * N * h).fill(1), ver:1, weak:-1, grace:0 }); }
    this.f = [0, 1].map(i => this.fighter(i)); if (this.train) for (const f of this.f) f.hp = this.well[f.i];
  }
  fighter(i) { return { i, c:this.chars[i], alt:this.alts[i], lock:0, look:null, armor:0, slab:0, dust:0, wolf:0, seq:'', rush:20, ask:0, need:0, vary:[], ctr:0, stored:0, q:[], str:null, x:i ? 12 : -12, y:0, z:0, vx:0, vy:0, vz:0, fx:i ? -1 : 1, fz:0, state:'free', f:0, ground:true, hp:1000, en:100, sync:0, jumps:1, dashes:2, inv:0, combo:0, comboDmg:0, chases:0, slips:0, slip:0, way:null, spun:0, launched:false, mid:null, m:null, done:0, stun:0, hitT:[], charge:0, aim:null, held:0, buf:{}, tap:{}, air:0, guardT:-99, fresh:true, t0:0, smashing:false, quake:false, through:[], raw:[0, 0], basis:null, ai:{ t:0 }, ...(this.levels && { lv:this.levels[i] }) }; }
  foe(f) { return this.f[1 - f.i]; }
  get R() { return RADIUS; } // how far out you can go
  st(f) { const dark = this.shadow && f.i; return f.wolf || f.c === 9 ? this.stOf(f, dark) : dark ? DARK[f.c] : STATS[f.c]; }
  emit(k, o) { this.ev.push({ k, ...o }); }
  // ---- city
  towerAt(x, z) { return this.towers.get(Math.floor(x / PITCH) + ',' + Math.floor(z / PITCH)); }
  cellAt(x, y, z) { const t = this.towerAt(x, z); if (!t) return null; const i = Math.floor((x - t.x) / C + N / 2), k = Math.floor((z - t.z) / C + N / 2), j = Math.floor(y / C); return i >= 0 && k >= 0 && i < N && k < N && j >= 0 && j < t.h && t.cells[(j * N + k) * N + i] ? t : null; }
  boxHit(x, y, z, r = 1.1, h = 5.4) { for (const dx of [-r, r]) for (const dz of [-r, r]) for (let q = 0; q <= 3; q++) { const t = this.cellAt(x + dx, y + .02 + h * q / 3, z + dz); if (t) return t; } return null; }
  groundH(x, z) { let h = 0; for (const c of this.craters) { const d = len(x - c.x, z - c.z) / c.r; if (d < 1) h -= c.d * (1 - d * d); else if (d < 1.4) h += c.d * .3 * sin((d - 1) / .4 * Math.PI); } return Math.max(-5.5, h); }
  blocked(ax, ay, az, bx, by, bz) { const n = Math.ceil(len(bx - ax, by - ay, bz - az) / 1.2); for (let i = 1; i < n; i++) { const t = this.cellAt(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, az + (bz - az) * i / n); if (t) return t; } return null; }
  carve(x, y, z, r, vx = 0, vy = 0, vz = 0) { // remove cells in a sphere
    const t = this.towerAt(x, z); if (!t) return 0; const out = [];
    for (let j = Math.max(0, Math.floor((y - r) / C)); j <= Math.min(t.h - 1, Math.floor((y + r) / C)); j++) for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const q = (j * N + k) * N + i; if (!t.cells[q]) continue; const cx = t.x + (i + .5 - N / 2) * C, cy = (j + .5) * C, cz = t.z + (k + .5 - N / 2) * C; if (len(cx - x, cy - y, cz - z) < r) { t.cells[q] = 0; out.push([cx, cy, cz]); } }
    if (out.length) { t.ver++; this.emit('cells', { cells:out, vx, vy, vz }); this.weigh(t, vx, vz); } return out.length;
  }
  clear(f) { // whoever ends up inside a wall knocks out exactly the cells they overlap, so nobody is ever stuck
    const out = [], hit = new Set(); for (let t, n = 0; n < 40 && (t = this.boxHit(f.x, f.y + .1, f.z, 1, 5)); n++) for (const dx of [-1, 1]) for (const dz of [-1, 1]) for (let q = 0; q <= 3; q++) { const x = f.x + dx, y = f.y + .12 + 5 * q / 3, z = f.z + dz; t = this.cellAt(x, y, z); if (!t) continue; const i = Math.floor((x - t.x) / C + N / 2), k = Math.floor((z - t.z) / C + N / 2), j = Math.floor(y / C); t.cells[(j * N + k) * N + i] = 0; hit.add(t); out.push([t.x + (i + .5 - N / 2) * C, (j + .5) * C, t.z + (k + .5 - N / 2) * C]); }
    if (out.length) this.emit('cells', { cells:out, vx:f.vx, vy:0, vz:f.vz }); for (const t of hit) { t.ver++; this.weigh(t, f.vx, f.vz); }
  }
  weigh(t, vx, vz) { // find the weakest layer; only a tower with almost nothing left under it falls by itself
    const was = t.weak; t.weak = -1; let worst = N * N * .7; for (let j = 0; j < t.h - 1; j++) { let n = 0, up = 0; for (let q = 0; q < N * N; q++) { n += t.cells[j * N * N + q]; up += t.cells[(j + 1) * N * N + q]; } if (n < worst && up) { worst = n; t.weak = j; } }
    if (t.weak >= 0 && worst < 2) this.topple(t, vx, vz, 14); else if (t.weak >= 0 && was < 0) t.grace = Math.max(t.grace, this.t + 26);
  }
  touch(t, dx, dz) { if (t && t.weak >= 0 && this.t > t.grace) { this.topple(t, dx, dz); return true; } return false; }
  topple(t, dx, dz, delay = 0) { // everything above the weak layer shears off and falls
    const w = t.weak, cells = [], lost = []; const ax = Math.abs(dx) >= Math.abs(dz), ux = ax ? Math.sign(dx) || 1 : 0, uz = ax ? 0 : Math.sign(dz) || 1; let top = 0;
    for (let q = w * N * N; q < t.cells.length; q++) if (t.cells[q]) { const j = Math.floor(q / N / N), k = Math.floor(q / N) % N, i = q % N; t.cells[q] = 0; if (j === w) lost.push([t.x + (i + .5 - N / 2) * C, (j + .5) * C, t.z + (k + .5 - N / 2) * C]); else { cells.push([i, j - w - 1, k]); top = Math.max(top, j - w); } }
    t.ver++; t.weak = -1; t.grace = 0; if (lost.length) this.emit('cells', { cells:lost, vx:ux * .3, vy:0, vz:uz * .3 }); if (!cells.length) return;
    this.chunks.push({ id:t.id + ':' + this.t, tower:t.id, x:t.x, z:t.z, px:t.x + ux * N * C / 2, py:(w + 1) * C, pz:t.z + uz * N * C / 2, ux, uz, cells, H:top * C, ang:0, av:.004, vy:0, hit:[], delay }); this.emit('topple', { x:t.x, y:(w + 1) * C, z:t.z, ux, uz });
  }
  crater(x, z, r, d) { d = clamp(4.5 + this.groundH(x, z), .3, d); this.craters.push({ x, z, r, d }); if (this.craters.length > 16) this.craters.shift(); this.emit('crater', { on:this.f?.find(f => len(f.x - x, f.z - z) < 1)?.i, x, y:this.groundH(x, z), z, r }); }
  flatten(c, f, d) { if (c.by === f.i) return; c.hit.push(f.i); this.damage(this.foe(f), f, d, 6, 'env', c.by != null ? 'TIMBER' : f.combo ? 'TOWER' : null); /* a tower TIMBER called down never lands on TIMBER */ this.hurl(f, c.ux * .5, -1, c.uz * .5, 1.7); this.emit('heavy', { x:f.x, y:f.y + MID, z:f.z, by:1 - f.i, on:f.i, pow:1 }); this.freeze(12); }
  chunkTick(c) {
    if (c.delay-- > 0) return true; c.av += .0007 + c.ang * .0016; c.ang = Math.min(2.6, c.ang + c.av); if (c.ang > .75) { c.vy -= .022; c.py += c.vy; c.px += c.ux * .1; c.pz += c.uz * .1; }
    const s = sin(c.ang), o = cos(c.ang), at = (a, u) => [c.px + c.ux * (a * o + u * s), c.py - a * s + u * o, c.pz + c.uz * (a * o + u * s)];
    for (const f of this.f) { if (c.hit.includes(f.i) || f.inv || f.state === 'down' || c.ang < .15) continue; const rx = f.x - c.px, ry = f.y + MID - c.py, rz = f.z - c.pz, al = rx * c.ux + rz * c.uz, sd = Math.abs(rx * c.uz) + Math.abs(rz * c.ux), a = al * o - ry * s, u = al * s + ry * o; if (sd < 6 && a > -9.5 && a < 1.6 && u > -1 && u < c.H + .5) this.flatten(c, f, 80); }
    const tip = at(-1, c.H * .92), mid = at(-5, c.H * .5); let end = tip[1] < 1 || mid[1] < 2.5 || c.py < -4;
    for (const p of [tip, at(-1, c.H * .6)]) { const t = this.cellAt(...p); if (t && t.id !== c.tower) { this.carve(p[0], p[1], p[2], 4.2, c.ux * .5, -.2, c.uz * .5); if (t.grace < 1e8) t.grace = 0; end = true; } }
    if (!end) return true;
    for (const f of this.f) { const rx = f.x - c.px, rz = f.z - c.pz, al = rx * c.ux + rz * c.uz; if (!c.hit.includes(f.i) && !f.inv && f.state !== 'down' && f.y < mid[1] && al > 0 && al < c.H * s + 1 && Math.abs(rx * c.uz) + Math.abs(rz * c.ux) < 6) this.flatten(c, f, 60); } // it broke up on a neighbour: the rubble still comes down
    const pts = c.cells.map(([i, j, k]) => { const X = (i + .5 - N / 2) * C, Z = (k + .5 - N / 2) * C, al = X * c.ux + Z * c.uz - N * C / 2, sx = c.ux ? 0 : X, sz = c.uz ? 0 : Z, p = at(al, (j + .5) * C); return [p[0] + sx, Math.max(1, p[1]), p[2] + sz]; });
    this.emit('crash', { cells:pts, x:mid[0], y:Math.max(0, mid[1]), z:mid[2], vx:c.ux * .5, vz:c.uz * .5 }); this.freeze(5);
    return false;
  }
  // ---- timing: freezes always end on a sixteenth, which pulls the fight back onto the beat
  freeze(n) { n = Math.round(n); while ((this.t + n) % S16) n++; this.stop = Math.max(this.stop, n); }
  tension(v, big = 1) { // 0 to 1: how close the one being hit is to losing. Hits on someone healthy are never tense, whoever throws them. Full strength only in a round that could settle the match
    if (!this.tense || this.train || this.fin || this.phase === 'intro') return 0; const k = clamp((F.tenseFrom - v.hp) / (F.tenseFrom - F.tenseFull), 0, 1); if (this.phase === 'ko' && this.pt > 1 && !big) return 0; /* hits after the knockout keep their rhythm */ return Math.max(...this.wins) >= (this.phase === 'ko' ? 2 : 1) ? k : k * .6;
  }
  slam(n, v, big = 0) { // the freeze on a hit. Near the end it holds longer, and everything but the hit goes quiet
    const k = this.tension(v, big); this.freeze(n * (1 + k * (big ? F.tenseHeavy : F.tenseLight)) + (n < 1 ? k * 6 : 0)); if (k > .08) this.emit('hush', { x:v.x, y:v.y + MID, z:v.z, on:v.i, much:k, n:this.stop, big });
  }
  // ---- damage
  damage(a, v, d, en = 6, kind = 'env', tag = null) { // kind: punch, shot or env. tag: each different one in a combo is worth more
    if (!v.combo) { v.comboDmg = 0; v.wear = 0; v.vary = []; a.chases = 0; a.slips = 0; a.launched = false; } v.combo++; v.wear += kind === 'shot' && d < 15 ? .45 : 1; if (tag && this.spice(a, v, tag)) d += F.spiceDmg * v.vary.length;
    const T = this.st(a), n = v.vary.length, k = this.worth(v.wear, n); d *= this.phase === 'ko' ? 0 : k * F.damage * (kind === 'env' ? (T.punch + T.shot) / 2 : T[kind]); if (v.wolf === 1) d *= WOLF.hurt; if (a.wolf === 1) en *= WOLF.feed; v.hp = Math.max(v.floor ? 1 : 0, v.hp - d); v.comboDmg += d; if (d >= 8 && d < 999) this.emit('dmg', { by:a.i, on:v.i, d, x:v.x, y:v.y + MID, z:v.z }); a.en = Math.min(100, a.en + en); a.sync = Math.min(100, a.sync + d * F.syncGive); v.sync = Math.min(100, v.sync + d * F.syncTake); if (v.hp <= 0 && this.phase === 'fight') { this.phase = 'ko'; this.pt = 0; this.winner = a.i; this.wins[a.i]++; this.encore = this.kind || this.fin || a.hp <= 0 ? 0 : F.flourish; this.emit('ko', { x:v.x, y:v.y + MID, z:v.z, on:v.i }); } }
  spice(a, v, tag) { if (v.vary.includes(tag)) return false; v.vary.push(tag); this.emit('spice', { by:a.i, on:v.i, tag, n:v.vary.length, x:v.x, y:v.y + MID, z:v.z }); return true; } // a new ingredient in the combo
  // ---- after the knockout: the winner can keep the combo going for a moment and choose how they leave
  get hot() { return this.phase === 'fight' || this.encore > 0; }
  encoreTick() {
    const o = this.f[1 - this.winner], f = this.f[this.winner]; if (this.out || o.hp > 0 || o.state === 'down') { this.encore = 0; return; } if (o.combo !== this.encoreN) { this.encoreN = o.combo; this.encoreT = 90; } if (--this.encore > 0 && (--this.encoreT > 0 || f.state === 'airfin' || f.state === 'swing')) { this.pt = Math.min(this.pt, 20); if (o.state === 'hit') o.stun = Math.max(o.stun, o.f + 2); return; }
    this.encore = 0;
    if (o.state === 'hit') o.stun = o.f; } // time is up: they drop

  worth(wear, n) { return Math.max(.3, pow(F.comboScale, Math.max(0, wear - 1 - n * 2))) * (1 + F.variety * Math.max(0, n - 1)); } // what one more hit counts for, after `wear` hits and n different ingredients
  superSt(f, o) { const T = this.st(f.c === 9 ? { ...f, state:'super' } : f), k = o.wolf === 1 ? WOLF.hurt : 1; return k === 1 ? T : { ...T, punch:T.punch * k, shot:T.shot * k }; } // RAIL's super does not care about speed, and a wolf takes more
  lastBlow(f, wear, vary) { const T = this.superSt(f, this.foe(f)), n = vary.length, c = vary.includes('CRATER') ? n : n + 1; return F.damage * (SUPER.last * T.punch * this.worth(wear + 1, n) + (F.craterDmg + (c > n ? F.spiceDmg * c : 0)) * (T.punch + T.shot) / 2 * this.worth(wear + 2, c)); }
  dropDamage(f, o) { // how much of their health a drop would take right now, for the mark on their bar
    const T = this.superSt(f, o), vary = o.combo ? o.vary : [], n = vary.length; let w = o.combo ? o.wear : 0, d = SUPER.open * T.punch * this.worth(++w, n); for (let i = 0; i < SUPER.hits; i++) d += SUPER.hit * (T.punch + T.shot) / 2 * this.worth(++w, n); return d * F.damage + this.lastBlow(f, w, vary); }
  superKills(f, o) { // would a super that lands right now end the round? The bar uses this to announce it
    const T = this.superSt(f, o), vary = o.combo ? o.vary : [], n = vary.length; let w = o.combo ? o.wear : 0, d = SUPER.open * T.punch * this.worth(++w, n); for (let i = 0; i < SUPER.hits; i++) d += SUPER.hit * (T.punch + T.shot) / 2 * this.worth(++w, n); return o.hp - d * F.damage <= this.lastBlow(f, w, vary);
  }
  hurl(v, dx, dy, dz, sp) { sp *= this.st(v).light; const d = len(dx, dy, dz) || 1; this.set(v, 'hurled'); Object.assign(v, { vx:dx / d * sp, vy:dy / d * sp, vz:dz / d * sp, ground:false, through:[], quake:false, smashing:false }); }
  set(f, s) { f.state = s; f.f = 0; f.t0 = this.t; if (s !== 'atk') { f.m = f.mid = null; f.q = []; } f.big = false; f.look = null; f.armor = 0; f.slip = 0; }
  face(f, o = this.foe(f)) { const dx = o.x - f.x, dz = o.z - f.z, d = len(dx, dz); if (d > .5) { f.fx = dx / d; f.fz = dz / d; } }
  parries(v) { return v.state === 'dash' && v.parry && v.f <= F.parry && this.phase === 'fight'; }
  parry(a, v, at) { // the start of a dash toward them knocks one hit away: they reel, you keep moving and can act at once
    v.parry = 0; const k = .55, go = [v.vx * k, v.vz * k]; this.set(v, 'free'); [v.vx, v.vz] = go; v.inv = 8; v.en = Math.min(100, v.en + 8); if (a) { this.set(a, 'stagger'); a.stun = F.parryStag; a.vx = -a.fx * .3; a.vz = -a.fz * .3; a.vy = 0; } this.emit('parry', { ...at, by:v.i === 0 ? 1 : 0, on:v.i }); this.freeze(8); return 'block';
  }
  bounce(a, v, extra = 0) { // punching a shield always hurts your rhythm, and every fighter's shield answers in its own way
    const c = [0, 1, 2, 3, 3, 5, 1, 3, 8, 3, 10, 1][v.c]; if (v.c === 7) this.leaveEcho(v); if (v.c === 6) this.notch(v, this.markable(v, v.x, v.z, 24)); if (v.c === 9) v.rush = Math.min(100, v.rush + 30); if (a.c === 9) a.rush = 0; v.ctr = this.t + F.counterTime + extra; v.f = Math.max(v.f, 9); this.set(a, 'stagger'); a.stun = this.st(v).stag + extra; const push = c === 2 ? .12 : c === 10 ? -.35 : c === 1 ? .75 : .45; a.vx = -a.fx * push; a.vz = -a.fz * push; a.vy = c === 1 ? .12 : 0;
    if (c === 0) v.stored = Math.min(3, v.stored + 1); if (c === 8) { v.y += 5; v.vy = .15; v.ground = false; v.vx = v.vz = 0; } if (c === 3) { const x = a.x - a.fx * 3.4, z = a.z - a.fz * 3.4; if (!this.boxHit(x, a.y, z) && len(x, z) < RADIUS - 3) { v.x = x; v.z = z; v.y = Math.max(a.y, this.groundH(x, z)); v.vx = v.vz = 0; a.vx = a.fx * .3; a.vz = a.fz * .3; } }
    this.emit('bounce', { x:a.x, y:a.y + MID, z:a.z, by:v.i, on:a.i, c, n:v.stored });
  }
  counter(f, o) { // J after a blocked punch
    f.ctr = 0; f.buf = {}; f.inv = 10; this.face(f); this.emit('counter', { x:f.x, y:f.y + MID, z:f.z, by:f.i, on:o.i }); if (f.c === 2 && o.state === 'stagger' && len(o.x - f.x, o.y - f.y, o.z - f.z) < 9) { this.damage(f, o, 8, 6, 'punch', 'COUNTER'); if (this.phase === 'fight') this.grab(f, o); return; }
    f.launched = false; this.start(f, 'counter');
  }
  strike(a, v, m, opt = {}) { // one melee hit; returns 'hit', 'block' or null
    if (v.inv || v.state === 'down' || !this.hot && !opt.force) return null; const at = { x:(a.x + v.x * 2) / 3, y:(a.y + v.y * 2) / 3 + MID, z:(a.z + v.z * 2) / 3, by:a.i, on:v.i };
    if (!m.breaks && this.parries(v)) return this.parry(a, v, at);
    if (v.state === 'shield' && (!m.breaks || a.state !== 'super' && v.f <= 8 && v.fresh)) { // the big moves go through a held shield, but never through a perfectly timed one
      if (v.f <= 8 && v.fresh) { v.en = Math.min(100, v.en + 20); this.emit('perfect', at); this.bounce(a, v, 14); this.freeze(12); return 'block'; }
      v.en -= m.dmg * .5; v.vx = a.fx * .25; v.vz = a.fz * .25; this.emit('block', at); this.freeze(4); if (v.en <= 0) { v.en = 0; this.set(v, 'stagger'); v.stun = 60; this.emit('crush', at); } else this.bounce(a, v); return 'block';
    }
    if (v.armor > 0 && !m.hurl && !opt.force && this.phase === 'fight') { v.armor--; this.damage(a, v, m.dmg * .6, 6, m.kind ?? 'punch'); this.emit('block', at); this.freeze(5); if (this.phase === 'fight') return 'hit'; }
    const big = !!m.hurl; this.damage(a, v, m.dmg * (opt.mul ?? 1), 6, m.kind ?? 'punch', m.tag ?? TAG[a.state === 'atk' ? a.mid : ''] ?? null); if (a.mid === 'counter') a.launched = true; this.timing.push({ t:this.t, off:(this.t + 3) % S16 - 3 }); if (this.timing.length > 24) this.timing.shift();
    if (big) { if (a.c === 9 && a.mid) a.rush *= .75; const d = this.aim(a, v); this.hurl(v, ...d, m.hurl * (opt.mul ?? 1) * (this.phase === 'ko' ? 1.35 : 1)); const c = [v.x, v.y + MID, v.z], tw = this.blocked(...c, c[0] + d[0] * 44, c[1] + d[1] * 44, c[2] + d[2] * 44); v.smashing = !!tw || d[1] < -.6; this.emit('heavy', { ...at, dx:d[0], dy:d[1], dz:d[2], pow:m.hurl * (opt.mul ?? 1) }); this.slam(F.heavyStop, v, 1); }
    else { this.set(v, 'hit'); v.stun = Math.max(20, m.stun - Math.max(0, v.combo - 5) * 3); const push = m.pull ? -m.pull : .1; v.vx = a.fx * push; v.vz = a.fz * push; v.vy = m.lift ?? (m.pull ? .12 : .02); v.ground = false; this.emit('light', { ...at, n:v.combo, lift:m.lift }); const quick = this.st(a).quick && (a.mid === 'l1' || a.mid === 'l2'); if (!quick || this.tension(v) > .5) this.slam(quick ? 0 : F.lightStop - 1, v); }
    return 'hit';
  }
  aim(a, v) { // finishers go where you hold; hold nothing in the air and they go straight down
    if (a.aim) return a.aim; const s = this.stick(a); if (s) return [s[0], .06, s[1]]; if (a.m?.down) return [a.fx * .12, -1, a.fz * .12]; const alt = v.y - this.groundH(v.x, v.z); return alt > 4.5 && !a.ground ? [a.fx * .12, -1, a.fz * .12] : [a.fx, .1, a.fz];
  }
  // ---- input
  stick(f) { if (f.world) return f.world; if (!f.raw[0] && !f.raw[1]) return null; const y = f.basis ?? this.yaw, c = cos(y), s = sin(y), dx = s * f.raw[0] - c * f.raw[1], dz = -c * f.raw[0] - s * f.raw[1], d = len(dx, dz); return [dx / d, dz / d]; }
  read(f, inp) {
    const raw = [inp?.x ?? 0, inp?.y ?? 0], b = inp?.b ?? 0; f.world = inp?.world ?? null;
    if (raw[0] !== f.raw[0] || raw[1] !== f.raw[1] || !raw[0] && !raw[1]) f.basis = this.cine ? this.cineYaw() : this.yaw; // a held direction keeps its meaning through a camera cut...
    else if (!this.cine) { const e = f.basis - this.yaw, d = atan2(sin(e), cos(e)); f.basis = this.yaw + d - clamp(d, -.03, .03); } // ...and eases back to the camera afterwards
    f.raw = raw; const pr = b & ~f.held; if (pr & L) f.way = this.stick(f); /* a flick during a freeze still counts */ f.held = b; for (const k of [J, K, L, S]) { if (pr & k) { f.buf[k] = 10; f.tap[k] = this.t; if (k !== L && f.state === 'atk' && STRING[f.mid] && f.q.length < 6) f.q.push(k); } else if (f.buf[k] > 0 && !this.stop) f.buf[k]--; } if (pr & (K | L) && this.near(f, K, L) && this.phase === 'fight' && !this.fin) { f.ask = this.t; f.need = ['hit', 'hurled', 'reeled'].includes(f.state) ? 60 : 40; }
  }
  cineYaw() { const [a, b] = this.f, dx = a.x - b.x, dz = a.z - b.z; return len(dx, dz) > 2 ? atan2(dz, dx) : atan2(-a.fz, -a.fx); }
  turned(f) { const [a, b] = f.world ?? f.raw, [c, d] = f.rawWas ?? [0, 0], m = len(a, b), n = len(c, d); return !n || !m || (a * c + b * d) / m / n < .7; } // a fresh direction, not the one you were already holding
  take(f, k) { if (f.buf[k] > 0) { f.buf[k] = 0; return true; } return false; }
  has(f, ...k) { return k.every(b => f.held & b); }
  near(f, ...k) { return k.every(b => f.held & b || f.buf[b] > 4 || this.t - (f.tap[b] ?? -99) <= 5); } // fingers rarely land on the same frame
  chord(f, fresh = true) { // simultaneous buttons, checked first and allowed to override a just-started single-button action
    if (!fresh) return false; const clear = () => { f.buf = {}; f.tap = {}; };
    const last = Math.max(...[J, K, L].map(k => f.tap[k] ?? -99)), all = [J, K, L].every(k => f.held & k || f.buf[k] > 0 || this.t - (f.tap[k] ?? -99) <= 12), kept = [J, K, L].every(k => f.buf[k] > 0); // with a full bar the three presses have a fifth of a second to arrive, in any order
    if (all && f.sync >= 100 && this.phase === 'fight' && (kept || last > this.t - 12)) { clear(); f.sync = 0; this.set(f, 'super'); f.lock = 0; this.face(f); f.inv = 40; this.emit('super', { x:f.x, y:f.y + MID, z:f.z, by:f.i, final:!!f.final }); this.freeze(30); return true; }
    if (f.sync >= 100 && this.near(f, K, L) && (f.buf[K] || f.buf[L]) && this.t - last < 8) return true; // two of the three are down: wait for J before settling for a burst
    if (this.near(f, K, L) && (f.buf[K] || f.buf[L]) && f.en >= 40) { clear(); f.en -= 40; this.burst(f); return true; }
    if (this.near(f, J, K) && Math.abs((f.tap[J] ?? -99) - (f.tap[K] ?? 99)) <= 4 && !this.has(f, L) && (f.buf[J] || f.buf[K] || f.state === 'atk' || f.state === 'shoot' || f.state === 'poise')) { clear(); this.set(f, 'charge'); f.charge = 0; this.face(f); this.emit('charge', { by:f.i }); return true; }
    return false;
  }
  refused(f) { // K + L was pressed and nothing came of it: say why. On a full super bar, wait and see whether J is on its way
    if (!f.ask) return; const low = f.en < f.need, o = this.foe(f); if (f.state === 'super' || f.state === 'charge' || f.state === 'dash' || this.phase !== 'fight') { f.ask = 0; return; } if (this.t - f.ask < (low && f.sync < 100 ? 2 : 13)) return;
    f.ask = 0; this.emit('noburst', { by:f.i, need:f.need, why:low ? 'low' : ['flurry', 'super'].includes(o.state) ? 'super' : ['hit', 'hurled', 'reeled', 'swung', 'stagger', 'down', 'flurry'].includes(f.state) ? 'held' : 'busy' });
  }
  burst(f) { f.ask = 0; this.set(f, 'free'); f.inv = 24; f.combo = 0; f.vx = f.vy = f.vz = 0; const o = this.foe(f), dx = o.x - f.x, dy = o.y - f.y, dz = o.z - f.z; for (const s of this.shots) if (s.by !== f.i && len(s.x - f.x, s.y - f.y - MID, s.z - f.z) < 18) { if (s.kind === 'hook') { s.gone = true; continue; } s.by = f.i; s.vx *= -1.2; s.vy *= -1.2; s.vz *= -1.2; s.life = 90; } if (len(dx, dy, dz) < 13 && !o.inv && o.state !== 'super') { this.damage(f, o, 20); this.hurl(o, dx, dy + 2, dz, 1.1); } this.carve(f.x, f.y + MID, f.z, 5.5); this.emit('burst', { x:f.x, y:f.y + MID, z:f.z, by:f.i }); this.freeze(8); }
  mv(f, id) { return f.wolf && BITE[id] || (WEAPON[f.c]?.[id] ?? MOVES[id]); }
  follow(f, o, mid, k) { // the next step of a string: J carries on, Space launches, K after the third hit (or a launch) fires the big shot
    if (k === S && !f.launched) { f.buf[S] = 0; f.launched = true; this.start(f, 'launch'); return true; }
    if (f.wolf && k === K) { if (mid === 'launch') { this.airfin(f, o); return true; } f.buf[K] = 0; f.str = null; f.q = []; o.stun = o.f + 60; this.set(f, 'pounce'); this.face(f); this.emit('weapon', { by:f.i, id:'fin' }); return true; }
    if (f.c === 5 && !f.wolf && (k === J || k === K)) { const q = this.flow(f, mid, k === J ? 'J' : 'K'); if (q) { const end = q[0].length > 3; f.buf[k] = 0; if (end && k === K) { o.stun = o.f + 60; this.emit('weapon', { by:f.i, id:'fin' }); } if (q[1] === 'ku') f.launched = true; this.start(f, q[1]); f.seq = q[0]; return true; } }
    if (k === K && melee(f.c)) { const to = { k1:'k2', k2:'kf', b1:'b2', l3:'kf', launch:'air', ku:'air', counter:'kf', kh:'k2' }[mid]; if (!to) return false; if (to === 'air') { this.airfin(f, o); return true; } f.buf[K] = 0; if (to === 'kf') { f.str = null; f.q = []; o.stun = o.f + 60; this.emit('weapon', { by:f.i, id:'fin' }); } this.start(f, f.slab > 0 ? to === 'kf' || to === 'b2' ? 'b2' : 'b1' : to === 'b2' ? 'kf' : to); return true; }
    if (k === K && (mid === 'l3' || mid === 'launch' || mid === 'counter')) { f.buf = {}; f.str = null; this.set(f, 'finshot'); this.face(f); o.stun = o.f + 60; this.emit('charge', { by:f.i, fin:1 }); return true; }
    if (k === J && this.mv(f, mid).next) { this.start(f, this.mv(f, mid).next); return true; } return false;
  }
  start(f, id, mul = 1) { f.str = null; f.seq = id === 'l1' ? 'J' : id === 'k1' ? 'K' : ''; if (!STRING[id]) f.q = []; this.set(f, 'atk'); f.mid = id; f.m = this.mv(f, id); f.swept = 0; f.moreK = f.moreK > 1 ? 1 : 0; f.armor = f.m.armor ?? 0; f.f = (this.t + f.m.s) % S16; if (f.f > 2) f.f -= S16; if (['l1', 'k1'].includes(id) && f.m.s <= 6 && !['hit', 'hurled', 'stagger'].includes(this.foe(f).state) && !this.foe(f).ghost && len(this.foe(f).x - f.x, this.foe(f).y - f.y, this.foe(f).z - f.z) > (f.m.range ?? 4.6) + F.lungeFrom) f.f -= F.lunge; if (f.m.hot) this.emit('tell', { by:f.i, x:f.x, y:f.y + MID, z:f.z, n:f.m.s - f.f }); if (!f.ground) f.air++; /* startup stretches or shrinks up to 3 frames so contact is on a sixteenth */ f.done = 0; f.mul = mul; f.buf[J] = 0; this.face(f); this.emit('swing', { by:f.i, id }); }
  magnet(f, frames, reach, cap, gap = 2.6) { const o = this.foe(f), dx = o.x - f.x, dy = o.y - f.y, dz = o.z - f.z, d = len(dx, dy, dz); if (d > reach + 3) { f.vx = f.fx * .5; f.vz = f.fz * .5; if (f.air < 3) f.vy *= .8; return; } const k = Math.min(cap, Math.max(0, d - gap) / Math.max(1, frames)) / (d || 1); f.vx = dx * k; f.vy = dy * k; f.vz = dz * k; if (f.vy > .05) f.ground = false; }
  dash(f, d) { const gap = this.t - (f.dashT ?? -99); f.dashT = this.t; this.set(f, 'dash'); if (!f.ground) f.dashes--; const o = this.foe(f), dx = o.x - f.x, dy = o.y - f.y, dz = o.z - f.z, m = len(dx, dy, dz) || 1, to = (dx * d[0] + dz * d[1]) / (len(dx, dz) || 1); let v = [d[0], f.ground ? 0 : .05, d[1]]; if (to > .75 && !(f.ground && dy < 2)) v = [dx / m, dy / m, dz / m]; const sp = F.dash * this.st(f).dash; f.vx = v[0] * sp; f.vy = v[1] * sp; f.vz = v[2] * sp; f.parry = gap > F.parryGap && (to > .6 || len(dx, dz) < 1.5) ? 1 : 0; if (v[1] > .1) f.ground = false; f.fx = d[0]; f.fz = d[1]; this.emit('dash', { by:f.i, x:f.x, y:f.y + MID, z:f.z, dx:v[0], dy:v[1], dz:v[2] }); }
  cancel(f, o, left = null) { // left: frames still to go in a special, when it is one. L + direction once a hit has landed: dash out of the rest of the swing, once a combo, and launch them again if you like. The more of the swing it skips, the more it costs
    const m = f.m, s = this.stick(f) ?? f.way; if (!(f.buf[L] > 0) || !s || m?.hurl || f.slips || !o.combo || o.state !== 'hit' && o.state !== 'swung' || !this.hot || Math.abs((f.tap[K] ?? -99) - (f.tap[L] ?? 99)) <= 4 || f.nag === f.tap[L]) return false;
    if (m && f.q.length && (['l3', 'k2', 'b1'].includes(f.mid) || f.seq.length > 2)) return false; // the finisher is already on its way, and this press is for chasing it
    const skip = left ?? Math.max(0, Math.ceil(m.s + m.a + m.r * this.st(f).rec - f.f) + 1), cost = F.cancelCost + F.cancelRate * skip; if (f.en < cost) { f.nag = f.tap[L]; this.emit('noburst', { by:f.i, need:Math.ceil(cost), why:'cancel' }); return false; }
    const n = f.dashes; if (left != null && f.state !== 'recoil') { this.set(o, 'hit'); o.stun = 44; o.vx = o.vy = o.vz = 0; } f.en -= cost; f.slips = 1; f.ask = 0; f.launched = false; f.air = 0; f.buf = {}; this.spice(f, o, 'CANCEL'); this.emit('cancel', { by:f.i, on:o.i, skip, cost }); this.dash(f, s); f.dashes = n; f.parry = 0; f.slip = 1; return true;
  }
  unwind(f, o) { // the same press after the last blow of a special skips what is left of the recovery: straight into the chase if they are flying, a dash if they are still being hit. Too little energy, and it waits like any other press
    const left = 10 - f.f, skip = F.cancelRate * left; if (!(f.buf[L] > 0) || f.slips || !o.combo || Math.abs((f.tap[K] ?? -99) - (f.tap[L] ?? 99)) <= 4) return false;
    if (o.state !== 'hurled') return f.en >= F.cancelCost + skip && this.cancel(f, o, left); if (!(this.stick(f) ?? f.way) || f.en < F.chaseCost + skip || !this.pursue(f, o, true)) return false;
    f.en -= skip; f.slips = 1; f.ask = 0; f.launched = false; this.spice(f, o, 'CANCEL'); this.emit('cancel', { by:f.i, on:o.i, skip:left, cost:F.chaseCost + skip, chase:1 }); return true;
  }
  dashEnd(f) { const hold = f.held & L && (f.tap[L] ?? 0) <= f.t0 && f.en > 5 && !f.wolf; this.set(f, hold ? 'shield' : 'free'); if (hold) { f.buf[L] = 0; f.fresh = false; } } // keep holding L and the dash ends in a shield
  jump(f) {
    const s = this.stick(f);
    const T = this.st(f); if (f.ground) { f.vy = F.jump * T.jump; f.ground = false; this.emit('jump', { x:f.x, y:f.y, z:f.z, by:f.i }); return true; }
    for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) { const t = this.boxHit(f.x + dx * 1.3, f.y, f.z + dz * 1.3); if (t) { f.vx = -dx * F.kickOut + (s ? s[0] * .25 : 0); f.vz = -dz * F.kickOut + (s ? s[1] * .25 : 0); f.vy = F.jump * .95; f.jumps = 1; f.dashes = T.dashes; this.emit('kick', { x:f.x + dx, y:f.y + 1, z:f.z + dz, dx, dz, by:f.i }); this.touch(t, dx, dz); return true; } }
    if (f.jumps > 0) { f.jumps--; f.vy = F.jump * .88 * T.jump; if (s) { f.vx = s[0] * F.run; f.vz = s[1] * F.run; } this.emit('jump', { x:f.x, y:f.y, z:f.z, by:f.i, air:1 }); return true; }
    return false;
  }
  pursue(f, o, now = false) {
    if (f.buf[L] > 0 && (now || this.stick(f) && o.f >= 4) && o.state === 'hurled' && o.combo && f.chases < 2 && f.en >= F.chaseCost && this.phase === 'fight') { f.buf[L] = 0; // dash after someone who is flying and you catch them; the direction you hold is where they go next
      f.en -= F.chaseCost; f.chases++; this.set(f, 'chase'); f.from = [f.x, f.y, f.z]; f.inv = 18; this.emit('chase', { by:f.i, x:f.x, y:f.y + MID, z:f.z }); return true; } return false;
  }
  act(f) { // everything you can do from neutral
    const o = this.foe(f); if (this.chord(f, f.buf[J] || f.buf[K] || f.buf[L])) return true;
    if (f.str && this.t <= f.str.until && o.state === 'hit') for (const k of [K, S, J]) if (f.buf[k] && this.follow(f, o, f.str.mid, k)) return true; // a slow tap still continues the string
    if (this.pursue(f, o)) return true;
    if (f.buf[L] > 0 && this.stick(f) && o.state === 'hurled' && o.combo && o.f < 4 && f.chases < 2 && f.en >= F.chaseCost) return false; // too early to chase: hold the press
    if (this.take(f, J)) { this.start(f, 'l1'); return true; }
    if (f.wolf && this.take(f, K)) { this.set(f, 'pounce'); this.face(f); this.emit('weapon', { by:f.i, id:'tap' }); return true; }
    if (f.buf[K] && melee(f.c)) { this.poise(f); return true; }
    if (f.buf[K] && f.en >= 6) { f.buf[K] = 0; this.set(f, 'shoot'); f.n = 0; this.face(f); return true; }
    if (f.buf[L] > 0) { const s = this.stick(f); if (s && (f.ground || f.dashes > 0)) { f.buf[L] = 0; this.dash(f, s); return true; } if (!s && f.wolf) { f.buf[L] = 0; this.unwolf(f, 1); return true; } if (!s) { f.buf[L] = 0; this.set(f, 'shield'); f.fresh = this.t - f.guardT > 30; /* mashing shield does not keep the perfect window open */ return true; } }
    if (f.buf[S] > 0 && this.jump(f)) { f.buf[S] = 0; if (f.state !== 'free') this.set(f, 'free'); return true; }
    return false;
  }
  // ---- per-fighter update
  update(f) {
    const o = this.foe(f), s = this.stick(f), T = this.st(f); f.f++; if (f.inv) f.inv--; if (f.state !== 'shield' && !f.wolf) f.en = Math.min(100, f.en + F.energyRegen * T.regen); let g = F.gravity; if (this.phase === 'ko' && f.hp <= 0 && f.state === 'free') this.set(f, 'down');
    const slick = f.c === 9 && f.state === 'free', steer = (k = 1) => { const a = (f.ground ? slick ? F.accel * .55 : F.accel : F.airAccel) * k; if (s) { f.vx += clamp(s[0] * F.run * T.run - f.vx, -a, a); f.vz += clamp(s[1] * F.run * T.run - f.vz, -a, a); } else if (f.ground) { f.vx *= slick ? .965 : .75; f.vz *= slick ? .965 : .75; } else { f.vx *= .985; f.vz *= .985; } };
    switch (f.state) {
      case 'free': f.floor = 0; if (f.c === 10 && f.vy < 0) g *= .4; /* DIRGE drifts down */ if (f.buf[J] && this.t <= f.ctr && o.state === 'stagger') { this.counter(f, o); break; } if (!f.combo || f.f > 4) f.combo = 0; steer(); if (f.ground && s) { f.fx = s[0]; f.fz = s[1]; } else this.face(f); if (!f.ground && f.vy > 0 && !(f.held & S)) g *= 1.6; if (f.wolf && s && this.boxHit(f.x + s[0] * 1.7, f.y + .3, f.z + s[1] * 1.7)) { f.vy = Math.max(f.vy, .62); f.ground = false; f.jumps = 1; } /* a wolf runs straight up a wall */ this.act(f); break;
      case 'dash': g = 0; if (this.chord(f, f.f <= 5)) break; if (f.slip) { const up = o.y - f.y; f.vy = f.ground && up < 1 ? 0 : clamp(up * .3, -1.2, 1.2); if (f.vy > .05) f.ground = false; if (f.f > 4 && (f.buf[J] || f.buf[K] || f.buf[S]) && this.act(f)) break; if (f.f >= F.cancelFrames) { f.vx *= .3; f.vy *= .3; f.vz *= .3; this.set(f, 'free'); } break; } /* a cancel stays level with them and can go straight past */ if (len(o.x - f.x, o.y - f.y, o.z - f.z) < 3.2 && f.f > 3) { f.vx *= .3; f.vy *= .3; f.vz *= .3; if (!this.parries(f)) { this.dashEnd(f); break; } } if (f.f > 4 && (f.buf[J] || f.buf[K] || f.buf[S]) && this.act(f)) break; if (f.f >= F.dashFrames) { f.vx *= .45; f.vy *= .35; f.vz *= .45; this.dashEnd(f); } break;
      case 'shield': this.face(f); if (f.buf[J] && this.t <= f.ctr && !this.near(f, J, K)) { this.counter(f, o); break; } f.guardT = this.t; { const k = f.f < 12 ? .93 : .8; f.vx *= k; f.vz *= k; } g *= .35; f.en -= F.shieldDrain; if (this.chord(f, f.f <= 6)) break; if (f.en <= 0) { f.en = 0; this.set(f, 'stagger'); f.stun = 50; break; } if (s && f.f > 3 && this.turned(f) && (f.ground || f.dashes > 0)) { this.dash(f, s); break; } if (!(f.held & L) && f.f > 6) this.set(f, 'free'); break;
      case 'shoot': this.face(f); steer(.5); g *= .4; if (this.chord(f, f.f <= 5)) break; if (f.c === 2) { if (f.f >= 6 && !(f.held & K)) { f.charge = 0; this.release(f, o); this.set(f, 'hook'); } else if (f.f >= 12) { this.set(f, 'aimshot'); f.charge = f.lock = 0; this.emit('charge', { by:f.i, shot:1 }); } break; }
        if (f.f === 6 && f.c === 0 && f.stored) { f.charge = 14 + f.stored * 8; const e = f.en; f.stored = 0; this.release(f, o); f.en = e; this.set(f, 'recoil'); break; }
        if (f.f === 6) { f.en -= 6; const dx = o.x - f.x, dy = o.y - f.y, dz = o.z - f.z, d = len(dx, dy, dz) || 1, v = 1.45; this.shots.push({ id:this.t * 2 + f.i, by:f.i, x:f.x + f.fx * 2.5, y:f.y + MID + 1, z:f.z + f.fz * 2.5, vx:dx / d * v, vy:dy / d * v, vz:dz / d * v, life:80 }); this.emit('shot', { by:f.i, x:f.x + f.fx * 3, y:f.y + MID + 1, z:f.z + f.fz * 3 }); f.vx -= f.fx * .06; f.vz -= f.fz * .06; }
        if (f.f >= 12) { if (f.held & K && this.t - (f.tap[K] ?? 0) >= 12 && f.en >= 6) { f.buf[K] = 0; this.set(f, f.c === 3 ? 'rapid' : 'aimshot'); f.charge = f.lock = 0; this.emit('charge', { by:f.i, shot:1 }); } else if (f.buf[K] && f.en >= 6 && f.n < 3) { f.buf[K] = 0; f.n++; f.f = 0; } else if (f.f >= 18) this.set(f, 'free'); else if ((f.buf[J] || f.buf[L] || f.buf[S])) this.act(f); } break;
      case 'aimshot': { // K held
        const h = HELD[f.c]; this.face(f); steer(.4); if (f.f < 60) { g *= .3; f.vy *= .94; } if (this.chord(f, f.buf[J] || f.buf[L])) break; if (f.buf[L] || f.buf[S]) { if (this.act(f)) break; } f.charge = Math.min(h.full, f.charge + 1);
        if (h.kind === 'missiles' && this.t % h.per === 0 && f.lock < h.max && f.en >= h.cost) { f.en -= h.cost; f.lock++; this.emit('lock', { by:f.i, n:f.lock }); } if (h.kind !== 'missiles' && f.charge === h.full && !f.lock) { f.lock = 1; this.emit('lock', { by:f.i, n:8 }); }
        if ((!(f.held & K) || f.f > 150) && h.kind === 'hook' && f.charge >= h.full) { const c = f.charge; this.tell(f, 3, 'grab'); f.charge = c; f.look = 'shoot'; break; } if (!(f.held & K) || f.f > 150) { this.release(f, o); this.set(f, h.kind === 'hook' ? 'hook' : 'recoil'); } break; }
      case 'finshot': g = 0; this.face(f); f.vx *= .7; f.vz *= .7; f.vy *= .7; if (f.f < 6) { o.stun = o.f + 40; f.lock = f.c === 1 ? Math.ceil(f.f * 2) : 0; f.charge = f.f * 8; } if (f.f === 6 && f.c === 2) { this.grab(f, o); f.spun = 1; break; } if (f.f === 6) { this.release(f, o, HELD[f.c].fin); this.set(f, 'recoil'); f.big = true; } break;
      case 'rapid': { const h = HELD[3]; this.face(f); steer(.9); g *= f.f < 90 ? .45 : 1; if (this.chord(f, f.buf[J] || f.buf[L])) break; if ((f.buf[J] || f.buf[L] || f.buf[S]) && this.act(f)) break; if (!(f.held & K) || f.en < h.cost) { this.set(f, 'free'); break; }
        if (f.f % h.every === 0) { f.en -= h.cost; f.lock ^= 1; const sd = f.lock ? 1 : -1, a = f.f * 2.4, x = f.x + f.fx * 2.2 - f.fz * .9 * sd, y = f.y + MID + .9, z = f.z + f.fz * 2.2 + f.fx * .9 * sd, dx = o.x - x + cos(a) * 1.3, dy = o.y + MID - y + sin(a) * 1.3, dz = o.z - z + sin(a * 1.7) * 1.3, d = len(dx, dy, dz) || 1; this.shots.push({ id:this.t * 40 + f.i * 20, by:f.i, kind:'bolt', r:.3, dmg:h.dmg, x, y, z, vx:dx / d * h.speed, vy:dy / d * h.speed, vz:dz / d * h.speed, life:46, turn:.02 }); this.emit('shot', { by:f.i, x, y, z, rapid:1 }); } break; }
      case 'hook': g *= .25; this.face(f); f.vx *= .85; f.vz *= .85; f.vy *= .9; if (!this.shots.some(q => q.kind === 'hook' && q.by === f.i)) this.set(f, 'recoil'); break; // line is out
      case 'reel': { g = 0; f.vx *= .7; f.vz *= .7; f.vy *= .7; this.face(f); if (o.state !== 'reeled') { this.set(f, 'free'); break; } // drag them in, through anything in between
        const dx = f.x + f.fx * 2.8 - o.x, dy = f.y + .6 - o.y, dz = f.z + f.fz * 2.8 - o.z, d = len(dx, dy, dz), v = HELD[2].reel; if (d > v + .4 && f.f < 60) { const n = 2; for (let q = 1; q <= n; q++) this.plough(f, o, o.x + dx / d * v / n, o.y + dy / d * v / n, o.z + dz / d * v / n, dx / d, dz / d); o.vx = dx / d * v; o.vy = dy / d * v; o.vz = dz / d * v; break; }
        o.vx = o.vy = o.vz = 0; if (f.grip) { this.grab(f, o); break; } this.set(o, 'hit'); o.stun = 44; this.set(f, 'free'); f.str = { mid:'l1', until:this.t + 26 }; this.emit('light', { x:o.x, y:o.y + MID, z:o.z, by:f.i, on:o.i, n:o.combo }); this.freeze(5); break; }
      case 'swing': { g = 0; f.vx = f.vy = f.vz = 0; if (o.state !== 'swung') { this.set(f, 'free'); break; } if (f.spun && f.f > 5 && this.cancel(f, o, Math.max(0, HELD[2].spin - f.f) + 10)) break; /* only as a finisher: a grab out of nowhere always throws */ const h = HELD[2], a = f.a0 + f.f * .42, R = Math.min(7.5, 3 + f.f * .22); f.fx = cos(a); f.fz = sin(a); const x = f.x + f.fx * R, z = f.z + f.fz * R; this.plough(f, o, x, Math.max(this.groundH(x, z), f.y + .8), z, -f.fz, f.fx); o.vx = -f.fz; o.vy = 0; o.vz = f.fx;
        if (f.f >= h.spin && this.t % S16 === 0) { o.state = 'hit'; if (!s && f.ground) this.face(f); this.strike(f, o, { dmg:h.throwDmg, hurl:h.hurl, breaks:1, tag:'THROW' }, { force:1 }); this.set(f, 'recoil'); f.big = true; } break; }
      case 'reeled': g = 0; if (o.state !== 'reel') { this.set(f, 'hit'); f.stun = 12; break; } this.breakOut(f, 60); return;
      case 'swung': if (o.state !== 'swing') { this.set(f, 'hit'); f.stun = 12; } return;
      case 'zip': { g = 0; const dx = f.to[0] - f.x, dy = f.to[1] - f.y - MID, dz = f.to[2] - f.z, d = len(dx, dy, dz) || 1, was = f.px; f.px = d; if (d < 3.4 || f.f > 45 || f.f > 4 && was - d < .3 || f.buf[J] || f.buf[S]) { const t = f.f > 4 && d < 6 && this.towers.get(f.to[3]); this.set(f, 'free'); f.jumps = 1; f.dashes = T.dashes; f.vx *= .4; f.vz *= .4; f.vy = Math.max(f.vy * .4, .35); if (t) this.touch(t, dx, dz); this.act(f); break; } const v = Math.min(2.2, .8 + f.f * .2); f.vx = dx / d * v; f.vy = dy / d * v; f.vz = dz / d * v; f.ground = false; this.face(f, { x:f.to[0], z:f.to[2] }); break; }
      case 'recoil': g *= .3; f.vx *= .92; f.vz *= .92; f.vy *= .9; if (f.big && f.f < 10 && this.unwind(f, o)) break; if (f.f >= 10 && (f.buf[J] || f.buf[L] || f.buf[S]) && this.act(f)) break; if (f.f >= 18) this.set(f, 'free'); break;
      case 'charge': g *= .1; f.vx *= .85; f.vz *= .85; f.vy *= .85; this.face(f); f.charge = Math.min(48, f.charge + 1); if (this.near(f, J, K, L) && this.chord(f)) break; if (!this.has(f, J, K) && f.f > 6 || f.f > 84) this.start(f, 'smash', 1 + f.charge / 48 * .7); break;
      case 'chase': { g = 0; const k = f.f / 12, sp = len(o.vx, o.vy, o.vz) || 1, q = 3.2; let tx = o.x + o.vx / sp * q, tz = o.z + o.vz / sp * q; const far = Math.max(1, len(tx, tz) / (RADIUS - 3)), ty = o.y + Math.max(0, o.vy / sp * q) + 1; tx /= far; tz /= far; f.x = f.from[0] + (tx - f.from[0]) * k; f.z = f.from[2] + (tz - f.from[2]) * k; f.y = Math.max(this.groundH(f.x, f.z), f.from[1] + (ty - f.from[1]) * k); f.vx = f.vy = f.vz = 0; f.ground = false; if (f.f >= 12) { if (this.phase === 'fight' && (o.state === 'hurled' || o.state === 'hit')) { o.vx = o.vy = o.vz = 0; o.state = 'hit'; o.stun = o.f + 20; this.start(f, 'redirect'); } else this.set(f, 'free'); } return; }
      case 'atk': g = this.attack(f, o); break;
      case 'tell': case 'poise': case 'spin': case 'raise': case 'reapw': case 'reap': case 'fling': case 'airfin': case 'vanish': case 'plant': case 'soar': case 'lance': case 'rip': case 'nova': case 'howl': case 'turnback': case 'pounce': case 'maul': case 'grind': g = this.wield(f, o, s, steer, g); break;
      case 'clash': g = 0; f.vx = f.vy = f.vz = 0; f.inv = 9; if (f.i === 0) this.clashTick(); return;
      case 'super': { g = 0; this.face(f); if (o.state === 'super' && len(o.x - f.x, o.y - f.y, o.z - f.z) < 7) { this.clash(f, o); return; } const cant = o.state !== 'super' && o.inv || o.state === 'down', gap = len(o.x - f.x, o.y - f.y, o.z - f.z); f.inv = Math.max(f.inv, 6); if (cant && gap < 9 && f.f > 1 && (f.lock = (f.lock || 0) + 1) < 80) f.f--; // it tracks them however they move, and hovers over someone it cannot hit yet
        if (f.f < 40) { this.magnet(f, 3, 160, 3.6, cant ? 7 : 2.6); f.x += f.vx; f.z += f.vz; f.y = Math.max(this.groundH(f.x, f.z), f.y + f.vy); f.ground = false; const [hx, hy, hz] = [f.vx, f.vy, f.vz]; for (let q = 0; q < 6; q++) { const t = this.boxHit(f.x, f.y + .1, f.z); if (!t) break; t.grace = this.t + 26; if (!this.carve(f.x, f.y + MID + [0, 2, -2, 0, 3, -3][q], f.z, 3.8 + q * .5, hx, hy, hz)) break; } f.vx = f.vy = f.vz = 0; // straight through anything in the way
        if (len(o.x - f.x, o.y - f.y, o.z - f.z) < 4.2) { o.floor = 1; const r = this.strike(f, o, { dmg:SUPER.open, stun:90, breaks:!(o.state === 'shield' && o.f <= 8 && o.fresh && this.t - (o.tap[L] ?? -99) <= 9) }); if (r !== 'hit') o.floor = 0; if (r === 'hit') { this.set(f, 'flurry'); f.inv = 90; } else if (r === 'block' && f.state === 'super') this.set(f, 'free'); } } else { f.sync = 50; this.set(f, 'free'); } break; } // half the bar back if it never lands
      case 'flurry': { g = 0; f.vx = f.vy = f.vz = 0; if (melee(f.c)) { f.look = ['k1h', 'k2h', 'l3h', 'k1h', 'heavyh', 'k2h', 'l2h', 'k1h', 'k2h', 'kfw', 'kfw'][Math.floor(f.f / 6)] ?? 'kfh'; f.snap = .8; } o.state = 'hit'; o.stun = o.f + 40; o.vx = o.vz = 0; o.vy = f.f < 40 ? .3 : 0; if (f.f % 6 === 0) { const n = f.f / 6; if (n < 9) { const a = n * 2.4, y = [1, 3, -1][n % 3]; f.x = o.x + cos(a) * 3; f.z = o.z + sin(a) * 3; f.y = Math.max(this.groundH(f.x, f.z), o.y + y); this.face(f); this.damage(f, o, SUPER.hit, 6, 'env'); this.emit('light', { x:o.x, y:o.y + MID, z:o.z, by:f.i, on:o.i, n:n + 3, flurry:1 }); } else if (n === 11 && (this.train || o.hp <= this.lastBlow(f, o.wear, o.vary))) { this.finale(f, o); } else if (n === 11) { o.floor = 0; f.x = o.x - f.fx * 2.4; f.z = o.z - f.fz * 2.4; f.y = o.y + 3; f.aim = [f.fx * .15, -1, f.fz * .15]; this.strike(f, o, { dmg:SUPER.last, hurl:3.4 }, { force:1 }); f.aim = null; o.quake = true; this.set(f, 'free'); f.vy = .3; } } break; }
      case 'hit': g = 0; f.vx *= .93; f.vz *= .93; f.vy *= .95; if (this.breakOut(f, 60)) break; if (f.f >= f.stun) { const up = f.held & L && !s && f.en > 5 && !f.wolf; this.set(f, up ? 'shield' : 'free'); if (up) { f.fresh = false; f.buf[L] = 0; } } break;
      case 'stagger': f.vx *= .9; f.vz *= .9; if (f.f >= f.stun) this.set(f, 'free'); break;
      case 'down': f.vx *= .8; f.vz *= .8; if (f.f >= 40 && (this.phase !== 'ko' || f.hp > 0)) { this.set(f, 'free'); f.inv = 20; f.vy = .4; f.ground = false; } break;
      case 'hurled': if (this.out?.on === f.i) { this.leave(f); return; } if (this.breakOut(f, 60)) break; this.fly(f, o); return;
    }
    if (f.state === 'airfin') { const r = len(f.x, f.z), k = Math.min(1, (this.R - 2) / (r || 1)); f.x *= k; f.z *= k; f.y = Math.max(this.groundH(f.x, f.z), f.y); f.vx = f.vy = f.vz = 0; return; }
    f.rawWas = f.world ?? f.raw; if (!f.ground) f.vy = Math.max(f.state === 'lance' ? -3 : -F.fallMax, f.vy - g); this.move(f);
  }
  grab(f, o) { this.set(f, 'swing'); f.spun = 0; f.a0 = atan2(f.fz, f.fx); f.grip = 0; this.set(o, 'swung'); o.through = []; o.ground = false; this.emit('grab', { x:o.x, y:o.y + MID, z:o.z, by:f.i, on:o.i }); this.freeze(5); }
  plough(f, o, x, y, z, dx, dz) { // move a held body, breaking whatever it is dragged through
    const r = len(x, z), k = Math.min(1, (RADIUS - 1.6) / (r || 1)); o.x = x * k; o.z = z * k; o.y = Math.max(this.groundH(o.x, o.z), y); const t = this.boxHit(o.x, o.y, o.z, 1.4);
    if (t) { if (!o.through.includes(t.id)) { o.through.push(t.id); this.damage(f, o, 18, 6, 'env', 'WALL'); this.emit('smash', { on:o.i, x:o.x, y:o.y + MID, z:o.z, dx, dy:0, dz, sp:1, n:o.through.length }); this.freeze(4); } this.carve(o.x, o.y + MID, o.z, 3.1, dx * .8, 0, dz * .8); t.grace = this.t + 26; }
  }
  release(f, o, fin) { // fire whatever has been charged
    const h = HELD[f.c], dx = o.x - f.x, dy = o.y - f.y, dz = o.z - f.z, d = len(dx, dy, dz) || 1, D = [dx / d, dy / d, dz / d], at = { by:f.i, x:f.x + D[0] * 2.8, y:f.y + MID + .6 + D[1] * 2, z:f.z + D[2] * 2.8 }, id = this.t * 40 + f.i * 20, s = this.stick(f), dir = fin && s ? [s[0], .08, s[1]] : null;
    if (h.kind === 'hook') { // toward them, or up along the stick if you hold away: hooks grab fighters and buildings alike
      const k = f.charge >= h.full ? 1 : 0, away = s && s[0] * D[0] + s[1] * D[2] < .25 * len(D[0], D[2]), T = Math.min(14, d / h.speed) * .85, ax = dx + o.vx * T, ay = dy + clamp(o.vy, -.4, .4) * T * .5, az = dz + o.vz * T, al = len(ax, ay, az) || 1, v = away ? [s[0] * .8, .6, s[1] * .8] : [ax / al, ay / al, az / al]; /* it leads them, so running sideways is not enough: change direction, jump or shield */ f.en = Math.max(0, f.en - h.cost[k]); f.grip = k; this.shots.push({ ...at, x:f.x + v[0] * 2.4, y:f.y + MID + .6 + v[1] * 2, z:f.z + v[2] * 2.4, id, kind:'hook', r:k ? .9 : .5, dmg:h.dmg[k], grip:k, vx:v[0] * h.speed, vy:v[1] * h.speed, vz:v[2] * h.speed, life:Math.round(h.range[k] / h.speed), turn:away ? 0 : .05 }); this.emit('hook', { ...at, grip:k }); return; }
    if (h.kind === 'rapid') { const n = fin.count; for (let i = 0; i < n; i++) { const sd = i & 1 ? 1 : -1; this.shots.push({ ...at, x:at.x - D[2] * sd * 1.3 - D[0] * 2, z:at.z + D[0] * sd * 1.3 - D[2] * 2, y:at.y + sin(i * 2.4) * .8, id:id + i, kind:'missile', bolt:1, r:.35, grp:id, last:fin.hurl, dmg:fin.dmg, dir, vx:-D[0] * .02, vy:.02, vz:-D[2] * .02, life:130, wait:2 + i * 3, turn:.9, top:2 }); } this.emit('salvo', { ...at, n:4 }); return; }
    if (h.kind === 'blast') { const k = f.charge / h.full, m = a => a[0] + (a[1] - a[0]) * k; if (!fin) f.en = Math.max(0, f.en - m(h.cost)); const r = fin ? fin.size : m(h.size); this.shots.push({ ...at, id, kind:'blast', r, dmg:fin ? fin.dmg : m(h.dmg), hurl:fin ? fin.hurl : k > .45 ? m(h.hurl) : 0, dir, vx:D[0] * h.speed, vy:D[1] * h.speed, vz:D[2] * h.speed, life:90, pierce:fin ? 3 : k > .45 ? 2 : 0, seen:[], turn:.015 }); this.emit('blast', { ...at, r, dx:D[0], dy:D[1], dz:D[2] }); f.vx -= D[0] * .25 * (1 + k); f.vz -= D[2] * .25 * (1 + k); this.freeze(fin ? 5 : 2); return; }
    const n = fin ? fin.count : Math.max(1, f.lock), side = [-D[2], D[0]]; for (let i = 0; i < n; i++) { const a = n > 1 ? (i / (n - 1) - .5) * 2.7 : 0, up = cos(a) * .75 + .15, out = sin(a) * .95; this.shots.push({ ...at, y:at.y + 1, id:id + i, kind:'missile', r:.5, grp:id, last:fin ? fin.hurl : n >= 6 ? 1.6 : 0, dmg:fin ? fin.dmg : h.dmg, dir, vx:(side[0] * out + D[0] * .3) * (fin ? 1.5 : 1) - (fin ? D[0] * .5 : 0), vy:up * (fin ? 1.4 : 1), vz:(side[1] * out + D[2] * .3) * (fin ? 1.5 : 1) - (fin ? D[2] * .5 : 0), life:130, wait:fin ? 10 + i * 3 : 7 + (i % 4) * 2, turn:h.turn, top:h.speed }); } f.lock = 0; this.emit('salvo', { ...at, n }); this.freeze(2);
  }
  shotHit(s, o) { // a charged shot connects
    const a = this.f[s.by], v = len(s.vx, s.vy, s.vz) || 1, at = { x:s.x, y:s.y, z:s.z, by:s.by, on:o.i }; if (s.kind === 'rubble') { for (const q of this.shots) if (q !== s && q.grp === s.grp) q.spent = 1; if (a.state === 'atk' && a.m.lob) { a.done = a.f; a.landed = 'hit'; } } /* one handful, one hit, and the string goes on from it */ const alone = s.grp == null || !this.shots.some(q => q !== s && q.grp === s.grp && !q.gone); s.gone = true; if (!this.hot) return; this.damage(a, o, s.dmg, s.bolt ? 1 : 6, 'shot', s.kind === 'rubble' ? 'RUBBLE' : s.kind === 'blast' && s.dmg < 40 ? null : 'SHOT');
    const pow = this.phase === 'ko' && !this.encore ? Math.max(2, s.hurl ?? 0) : s.kind === 'blast' || s.kind === 'rubble' ? s.hurl : alone && o.combo > 3 ? s.last : 0; if (!pow) { this.set(o, 'hit'); o.stun = s.stun ?? (s.kind === 'blast' ? 26 : 24); o.vx = s.vx / v * .12; o.vz = s.vz / v * .12; o.vy = .03; o.ground = false; this.emit('light', { ...at, n:o.combo, missile:s.kind === 'missile' ? 1 : 0, shot:s.kind === 'missile' ? 1 : 0 }); if (s.kind === 'blast' || s.kind === 'rubble') this.freeze(5); return; }
    const d = s.dir ?? (s.kind === 'missile' ? (() => { const dx = o.x - a.x, dz = o.z - a.z, m = len(dx, dz) || 1; return [dx / m, .08, dz / m]; })() : [s.vx / v, clamp(s.vy / v, s.vy / v < -.5 ? -1 : .04, .3), s.vz / v]); this.hurl(o, ...d, pow * (this.phase === 'ko' ? 1.3 : 1)); const c = [o.x, o.y + MID, o.z]; o.smashing = !!this.blocked(...c, c[0] + d[0] * 44, c[1] + d[1] * 44, c[2] + d[2] * 44); this.emit('heavy', { ...at, dx:d[0], dy:d[1], dz:d[2], pow, blast:s.kind === 'blast' ? s.r : 0 }); this.slam(F.heavyStop, o, 1);
  }
  breakOut(f, cost) { if (this.near(f, K, L) && this.foe(f).state !== 'flurry' && !f.quake && f.en >= cost && this.phase === 'fight') { f.en -= cost; f.buf = {}; f.tap = {}; this.burst(f); return true; } return false; }
  attack(f, o) {
    const m = f.m; if (this.t - f.t0 <= 6 && !f.done && f.mid !== 'smash' && f.mid !== 'redirect' && this.chord(f)) return 0;
    if ((m.range || m.lob) && !m.hurl) { if (f.buf[K] >= 10) f.moreK = Math.min(2, f.moreK + 1); if (f.moreK && f.done && f.landed === 'hit') f.buf[K] = 2; } // a press during a slow swing is remembered
    if (f.f < m.s) { if (m.lock && f.f >= m.s - m.lock) { f.vx *= .5; f.vz *= .5; f.vy *= .5; return 0; } this.face(f); this.magnet(f, m.s - f.f - (m.lock ?? 0), m.reach, m.cap, m.range ? Math.max(2.6, m.range * .62) : 2.6); return 0; }
    if (m.range && !f.swept) { f.swept = 1; this.sweep(f, m); } if (m.lob && !f.swept) { f.swept = 1; this.lob(f, o, m); }
    if (!f.done && f.f < m.s + m.a) {
      const d = len(o.x - f.x, o.y - f.y, o.z - f.z); if (d < (m.range ?? 4.6)) { const r = this.strike(f, o, m, { mul:f.mul }); if (r) { f.done = f.f; if (f.state !== 'atk') return 0; f.vx *= .1; f.vz *= .1; f.vy = m.lift ?? 0; if (m.lift) f.ground = false; f.landed = r; if (m.hurl) this.carve(f.x + f.fx * 2, f.y + MID, f.z + f.fz * 2, 2.6, f.fx, 0, f.fz); return 0; } }
      if (f.f === m.s + 1 && !m.range && !m.lob) { // fists break whatever is in front, or whatever is between you and them
        const v = d < 18 && d > 1 ? [(o.x - f.x) / d, (o.y - f.y) / d, (o.z - f.z) / d] : [f.fx, 0, f.fz]; const wide = Math.abs(v[1]) > .6 ? [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2], [1.2, 1.2], [1.2, -1.2], [-1.2, 1.2], [-1.2, -1.2]] : [[0, 0]]; out: for (const q of [2, 3.2, 4.4, 5.6]) for (const [ex, ez] of wide) { const px = f.x + v[0] * q + ex, py = f.y + MID + v[1] * q, pz = f.z + v[2] * q + ez, t = q > 4.4 && wide.length < 2 ? null : this.cellAt(px, py, pz); if (!t) continue; if (!this.touch(t, f.fx, f.fz)) { this.carve(px, py, pz, m.hurl ? 4 : 2.3, v[0] * .4, .1, v[2] * .4); this.emit('punchwall', { x:px, y:py, z:pz }); } break out; } }
    }
    if (f.done && f.landed === 'hit' && this.cancel(f, o)) return 0;
    if (f.buf[L] > 0 && (!f.done || m.hurl) && this.pursue(f, o)) return 0; // a stray punch at someone already flying never costs you the chase
    f.vx *= .8; f.vz *= .8; if (m.lift && f.done) f.vy *= .95; else if (f.done || f.air < 3) f.vy *= .8; // swinging at nothing only holds you up twice
    if (f.done && f.landed === 'hit') {
      if (m.hurl) { if (f.f > f.done + 7 && this.act(f)) return 0; }
      else if (this.t % S16 === 1) {
        if (f.buf[J] && f.buf[K] && this.chord(f)) return 0; const q = f.q, mid = f.mid; if (mid === 'l3' && q.includes(K)) { q.splice(q.indexOf(K), 1); this.follow(f, o, mid, K); return 0; }
        while (q.length) { const k = q[0]; if (k === K && mid !== 'launch' && !(melee(f.c) && (f.c === 5 || ['k1', 'k2', 'b1', 'kh', 'counter'].includes(mid)))) { const n = q.findIndex(e => e !== K); if (n < 0) break; q.splice(n, 1).forEach(e => q.unshift(e)); continue; } q.shift(); if (this.follow(f, o, mid, k)) return 0; }
      }
    }
    if (f.f >= m.s + m.a + m.r * this.st(f).rec) { const mid = f.mid; f.str = f.done && f.landed === 'hit' && STRING[mid] ? { mid, until:this.t + 20 } : null; this.set(f, 'free'); } return f.done ? 0 : F.gravity * (f.air < 3 ? .6 : 1);
  }
  // ---- break the same bit of dome or floor often enough and whoever you broke it with goes through it, however much health they have left
  crack(kind, x, y, z, f) { // true when it gives way. Cracks last until the end of the round, like the rest of the city
    const sky = kind === 'sky', near = sky ? F.domeNear : F.floorNear; let q = this.cracks.find(c => c.kind === kind && len(c.x - x, sky ? c.y - y : 0, c.z - z) < near); if (!q) this.cracks.push(q = { id:this.cracks.length + 1, kind, x, y, z, n:0 }); q.n++; const left = (sky ? F.domeHits : F.floorHits) - q.n; this.emit('crack', { ...q, left, on:f.i, by:1 - f.i }); return left <= 0;
  }
  ringOut(f, kind) { const o = this.foe(f); this.ring = kind; f.hp = 0; f.floor = 0; this.phase = 'ko'; this.pt = 0; this.winner = o.i; this.wins[o.i]++; this.emit('ko', { x:f.x, y:f.y + MID, z:f.z, on:f.i, ring:kind }); }
  // ---- how a round ends when the last hit sends them flying: down through the floor, or out through the dome
  eject(f) { const h = len(f.vx, f.vz), o = this.foe(f), dx = h > .2 ? f.vx / h : o.fx, dz = h > .2 ? f.vz / h : o.fz; this.out = { kind:'sky', on:f.i, by:o.i, t:0, dx, dz, hit:null }; f.vx = dx * 2.5; f.vz = dz * 2.5; f.vy = .9; f.through = []; f.inv = 0; this.emit('eject', { x:f.x, y:f.y + MID, z:f.z, dx, dy:.3, dz, on:f.i, by:o.i }); }
  bury(f) {
    const o = this.foe(f), dx = o.x - f.x, dz = o.z - f.z, d = len(dx, dz), a = d > .5 ? [dx / d, dz / d] : [-o.fx, -o.fz]; this.out = { kind:'earth', on:f.i, by:o.i, t:0, x:f.x, z:f.z, y:this.groundH(f.x, f.z), r:0, open:0 }; f.vx = f.vy = f.vz = 0; f.ground = false; f.quake = false; f.inv = 0;
    if (d < 11) { this.set(o, 'free'); o.vx = a[0] * .5; o.vz = a[1] * .5; o.vy = .6; o.ground = false; o.jumps = 0; } // the winner hops clear
  }
  leave(f) { // drives the loser once they are on their way out
    const q = this.out, o = this.foe(f); q.t++; if (q.kind === 'earth') {
      const d = len(o.x - q.x, o.z - q.z), m = q.R + 2.5; if (q.open && o.y < q.y + 3 && d < m) { const k = Math.min(.45, m - d) / (d || 1); o.x += (o.x - q.x || .01) * k; o.z += (o.z - q.z) * k; }
      if (q.t === 10) { q.open = 1; q.R = 3.6; f.vy = -.25; this.emit('cave', { x:q.x, y:q.y, z:q.z, r:q.R, on:f.i }); this.freeze(5); return; } if (!q.open) return; q.r = Math.min(q.R, q.r + 1.1);
      f.vy = Math.max(-2.4, f.vy - .05); f.y += f.vy; if (f.y < q.y - 74 && !f.gone) { f.gone = true; q.end = q.t; this.emit('gone', { x:q.x, y:q.y, z:q.z, deep:1, on:f.i, by:o.i }); } }
    else {
      const n = 3; if (!f.gone) for (let i = 0; i < n; i++) { f.x += f.vx / n; f.y += f.vy / n; f.z += f.vz / n; const cy = f.y + MID; if (q.hit) continue;
        const t = this.cellAt(f.x, cy, f.z) || this.cellAt(f.x + q.dx * 2.2, cy, f.z + q.dz * 2.2); if (t) { if (!f.through.includes(t.id)) { f.through.push(t.id); this.emit('smash', { on:f.i, x:f.x, y:cy, z:f.z, dx:q.dx, dy:.2, dz:q.dz, sp:2.5, n:f.through.length }); this.freeze(3); if (t.weak >= 0) this.topple(t, f.vx, f.vz, 10); } this.carve(f.x + q.dx, cy, f.z + q.dz, 4, f.vx, f.vy, f.vz); }
        if (len(f.x, cy / .95, f.z) >= RADIUS) { q.hit = [f.x, cy, f.z]; q.hitT = q.t; f.vx = q.dx * 2.9; f.vz = q.dz * 2.9; f.vy = 1.25; this.emit('shatter', { x:f.x, y:cy, z:f.z, dx:q.dx, dz:q.dz, on:f.i, by:o.i }); this.freeze(16); break; } }
      if (q.hit && q.t === q.hitT + 48) { f.gone = true; q.end = q.t; this.emit('gone', { x:f.x, y:f.y + MID, z:f.z, on:f.i, by:o.i }); } }
  }
  fly(f, o) { // hurled: smash through anything in the way
    const sp0 = len(f.vx, f.vy, f.vz); if (this.phase === 'ko' && f.hp <= 0) { if (f.vy > sp0 * -.5) return this.eject(f); f.vy = Math.min(f.vy, -1.5); } if (f.y > 60 && f.vy > 0) f.vy = 0; if (f.f > 22 && f.en >= 15 && (f.buf[S] || f.buf[L]) && (!f.smashing || f.f > 40) && this.phase === 'fight') { f.en -= 15; f.buf = {}; this.set(f, 'free'); f.vx *= .3; f.vy = .4; f.vz *= .3; f.inv = 14; f.jumps = 1; this.emit('tech', { x:f.x, y:f.y + MID, z:f.z }); return; }
    const n = Math.ceil(sp0 / 1.2);
    for (let q = 0; q < n; q++) {
      f.x += f.vx / n; f.y += f.vy / n; f.z += f.vz / n; const cy = f.y + MID, sp = len(f.vx, f.vy, f.vz), t = this.towerAt(f.x, f.z);
      if (t) { let near = this.cellAt(f.x, cy, f.z); const u = 2.3 / (sp || 1); near ||= this.cellAt(f.x + f.vx * u, cy + f.vy * u, f.z + f.vz * u);
        if (near) {
          if (!f.through.includes(t.id)) {
            if (sp < F.splatSpeed) { this.carve(f.x + f.vx * u, cy, f.z + f.vz * u, 2.6, f.vx, 0, f.vz); this.emit('splat', { x:f.x, y:cy, z:f.z }); this.set(f, 'hit'); f.stun = 26; f.vx *= -.15; f.vz *= -.15; f.vy = 0; this.touch(t, f.vx, f.vz); return; }
            f.through.push(t.id); const had = t.weak >= 0 && this.t > t.grace; this.damage(o, f, F.towerDmg, 6, 'env', 'WALL'); this.emit('smash', { on:f.i, x:f.x, y:cy, z:f.z, dx:f.vx / sp, dy:f.vy / sp, dz:f.vz / sp, sp, n:f.through.length }); this.slam(F.smashStop, f, 1); f.vx *= F.towerDrag; f.vy *= Math.abs(f.vy) > .8 ? .95 : F.towerDrag; f.vz *= F.towerDrag;
            if (had) { this.carve(f.x, cy, f.z, F.hurlRadius, f.vx, f.vy, f.vz); if (t.weak >= 0) this.topple(t, f.vx, f.vz, 6); }
          }
          this.carve(f.x + f.vx * u * .5, cy + f.vy * u * .5, f.z + f.vz * u * .5, F.hurlRadius, f.vx, f.vy, f.vz); t.grace = this.t + 26;
        } }
      const gh = this.groundH(f.x, f.z); if (f.y <= gh) { f.y = gh;
        if (f.vy < -.55) { const big = f.quake; const p = Math.abs(f.vy); this.damage(o, f, F.craterDmg, 6, 'env', 'CRATER'); this.crater(f.x, f.z, (big ? 15 : 6.5) + p * 1.6, (big ? 3.6 : 1.7) + p * .35); const through = this.phase === 'fight' && this.crack('earth', f.x, f.y, f.z, f); this.slam(big ? 24 : 12, f, 1); if (big) for (const t of this.towers.values()) if (len(t.x - f.x, t.z - f.z) < 30) { for (let a = 0; a < 3; a++) this.carve(t.x + (this.rnd() - .5) * 8, C * (1.5 + a), t.z + (this.rnd() - .5) * 8, 3.4, t.x - f.x, 1, t.z - f.z); if (t.weak >= 0) this.topple(t, t.x - f.x, t.z - f.z, 8 + this.rnd() * 20 | 0); } f.quake = false; if (through) this.ringOut(f, 'earth'); if (this.phase === 'ko' && f.hp <= 0) { this.craters.at(-1).r += 5; f.y = this.groundH(f.x, f.z); return this.bury(f); } this.set(f, 'down'); f.y = this.groundH(f.x, f.z); f.ground = true; f.vx = f.vy = f.vz = 0; return; }
        f.vy = Math.abs(f.vy) * .25; f.vx *= .96; f.vz *= .96; if (f.f % 3 === 0) this.emit('skid', { x:f.x, y:gh, z:f.z }); }
      const r = len(f.x, f.z); if (r > this.R - 1.5) { const nx = f.x / r, nz = f.z / r, d = f.vx * nx + f.vz * nz; f.x = nx * (RADIUS - 1.6); f.z = nz * (RADIUS - 1.6); if (d > .4) { this.damage(o, f, 20); this.emit('barrier', { x:f.x, y:cy, z:f.z, hard:1 }); const through = this.phase === 'fight' && f.broke !== f.t0 && this.crack('sky', f.x, cy, f.z, f); f.broke = f.t0; if (through) { this.ringOut(f, 'sky'); f.vx = nx * 2; f.vz = nz * 2; this.eject(f); this.freeze(20); return; } this.slam(8, f, 1); f.vx = (f.vx - 2 * d * nx) * .55; f.vz = (f.vz - 2 * d * nz) * .55; f.through = []; } }
    }
    f.vx *= F.hurlDrag; f.vz *= F.hurlDrag; if (f.vy > 0) f.vy *= .975; if (f.vy > -1) f.vy -= .008; if (len(f.vx, f.vy, f.vz) < .5) { this.set(f, 'free'); f.ground = f.y <= this.groundH(f.x, f.z) + .01; }
  }
  move(f) { // walking, jumping and standing on things
    const n = Math.max(1, Math.ceil(len(f.vx, f.vy, f.vz) / 1.1)); let t; this.clear(f); if (f.y > 60 && f.vy > 0) f.vy = 0;
    for (let q = 0; q < n; q++) {
      f.x += f.vx / n; if (t = this.boxHit(f.x, f.y + .1, f.z)) { f.x -= f.vx / n; if (Math.abs(f.vx) > .5) this.touch(t, f.vx, 0); f.vx = 0; } f.z += f.vz / n; if (t = this.boxHit(f.x, f.y + .1, f.z)) { f.z -= f.vz / n; if (Math.abs(f.vz) > .5) this.touch(t, 0, f.vz); f.vz = 0; }
      if (f.ground) continue; f.y += f.vy / n; const gh = this.groundH(f.x, f.z);
      if (f.y <= gh) { f.y = gh; this.land(f); } else if (this.boxHit(f.x, f.y, f.z)) { if (f.vy < 0) { f.y = Math.ceil(f.y / C - .001) * C; this.land(f); } else { f.y -= f.vy / n; f.vy = 0; } }
    }
    if (f.ground) { const gh = this.groundH(f.x, f.z); if (f.y - gh < .7) f.y = gh; else if (!this.boxHit(f.x, f.y - .3, f.z)) f.ground = false; }
    const r = len(f.x, f.z); if (r > this.R - 2) { f.x *= (this.R - 2) / r; f.z *= (this.R - 2) / r; if (this.t % 12 === 0) this.emit('barrier', { x:f.x, y:f.y + MID, z:f.z }); }
  }
  land(f) { if (f.vy < -.3) this.emit('land', { x:f.x, y:f.y, z:f.z }); f.vy = 0; f.ground = true; f.jumps = 1; f.dashes = this.st(f).dashes; f.air = 0; }
  shotTick(s) {
    const o = this.f[1 - s.by], dx = o.x - s.x, dy = o.y + MID - s.y, dz = o.z - s.z, d = len(dx, dy, dz) || 1, v = len(s.vx, s.vy, s.vz); if (s.gone) return false; if (s.kind === 'missile') { if (s.wait > 0) { s.wait--; s.vx *= .93; s.vy *= .93; s.vz *= .93; } else { const t = s.turn * (1 + (130 - s.life) * .02), sp = Math.min(s.top, v + .07); s.vx += dx / d * t; s.vy += dy / d * t; s.vz += dz / d * t; const k = sp / (len(s.vx, s.vy, s.vz) || 1); s.vx *= k; s.vy *= k; s.vz *= k; } } else if (d > 8 && dx * s.vx + dy * s.vy + dz * s.vz > 0) { const w = s.turn ?? .035; s.vx += dx / d * w; s.vy += dy / d * w; s.vz += dz / d * w; const k = v / len(s.vx, s.vy, s.vz); s.vx *= k; s.vy *= k; s.vz *= k; }
    for (let q = 0; q < 2; q++) { if (s.kind === 'hook' && (this.f[s.by].state !== 'hook' || len(s.x, s.z) > RADIUS - 1)) return false; s.x += s.vx / 2; s.y += s.vy / 2; s.z += s.vz / 2; const t = this.cellAt(s.x, s.y, s.z); if (t && s.kind === 'hook') { const a = this.f[s.by]; this.set(a, 'zip'); a.to = [s.x, s.y, s.z, t.id]; a.px = 1e3; this.emit('latch', { x:s.x, y:s.y, z:s.z, by:s.by }); return false; } if (t && s.pierce > 0) { if (!s.seen.includes(t.id)) { s.seen.push(t.id); this.emit('boom', { x:s.x, y:s.y, z:s.z, by:s.by, r:s.r }); if (this.touch(t, s.vx, s.vz)) s.pierce--; } this.carve(s.x, s.y, s.z, s.r + 1.3, s.vx * .6, .1, s.vz * .6); t.grace = this.t + 26; if (s.seen.length > s.pierce) { s.pierce = 0; } } else if (t) { if (!this.touch(t, s.vx, s.vz)) this.carve(s.x, s.y, s.z, 1.7, s.vx * .3, .1, s.vz * .3); this.emit('fizz', { x:s.x, y:s.y, z:s.z, by:s.by }); return false; }
      if (!(s.wait > 0) && !s.spent && !o.inv && o.state !== 'down' && len(o.x - s.x, o.y + MID - s.y, o.z - s.z) < 2.2 + (s.r ?? .5)) {
        if (this.parries(o) && !s.grip) { const at = { x:s.x, y:s.y, z:s.z }; if (s.kind === 'hook') { this.parry(this.f[s.by], o, at); return false; } this.parry(null, o, at); s.by = o.i; s.vx *= -1.3; s.vy *= -1.3; s.vz *= -1.3; s.life = 90; s.dir = null; if (s.grp != null) s.grp += .5; return true; }
        if (s.kind === 'hook') { const a = this.f[s.by]; if (this.phase !== 'fight' || ['flurry', 'super', 'swing', 'reel'].includes(o.state)) return false; if (o.state === 'shield' && !s.grip) { if (o.f <= 8 && o.fresh) { this.set(a, 'stagger'); a.stun = 36; o.en = Math.min(100, o.en + 20); this.emit('perfect', { x:s.x, y:s.y, z:s.z, by:s.by, on:o.i }); this.freeze(8); return false; } o.en -= 14; this.emit('block', { x:s.x, y:s.y, z:s.z }); return false; } this.damage(a, o, s.dmg); if (!this.hot) return false; this.set(a, 'reel'); a.grip = s.grip; this.set(o, 'reeled'); o.through = []; o.ground = false; this.emit('latch', { x:s.x, y:s.y, z:s.z, by:s.by, on:o.i }); this.freeze(4); return false; }
        if (o.state === 'shield') { if (o.f <= 8 && o.fresh) { s.by = o.i; s.vx *= -1.3; s.vy *= -1.3; s.vz *= -1.3; s.life = 90; s.dir = null; if (s.grp != null) s.grp += .5; this.emit('perfect', { x:s.x, y:s.y, z:s.z, by:1 - o.i, on:o.i }); return true; } o.en -= s.kind === 'blast' ? 10 + s.r * 9 : s.kind === 'bolt' ? 1.6 : s.kind ? 4 : 7; s.gone = true; this.emit('block', { x:s.x, y:s.y, z:s.z }); if (o.en <= 0) { o.en = 0; this.set(o, 'stagger'); o.stun = 60; this.emit('crush', { x:s.x, y:s.y, z:s.z }); } return false; } if (s.kind === 'bolt') { if (this.hot) { this.damage(this.f[s.by], o, s.dmg, 0, 'shot'); if (o.state !== 'hurled' && o.state !== 'hit') { this.set(o, 'hit'); o.stun = 8; o.vx = s.vx * .03; o.vz = s.vz * .03; o.vy = 0; } } this.emit('light', { x:s.x, y:s.y, z:s.z, by:s.by, on:o.i, n:o.combo % 6, shot:1, bolt:1 }); return false; } if (s.kind) { this.shotHit(s, o); return false; }
        if (this.phase === 'fight') { this.damage(this.f[s.by], o, 22, 6, 'shot'); if (o.state !== 'hurled' && o.state !== 'hit') { this.set(o, 'hit'); o.stun = Math.max(5, 19 - (o.pelt ?? 0) * 3); o.vx = s.vx * .12; o.vz = s.vz * .12; o.vy = 0; } if (o.state === 'hit' && o.combo < 5) { o.pelt = this.t - (o.peltT ?? -99) > 45 ? 1 : o.pelt + 1; o.peltT = this.t; if (o.pelt >= 4) { o.pelt = 0; o.stun = o.f + 4; o.inv = 34; o.vx = s.vx * .75; o.vz = s.vz * .75; this.emit('tech', { x:o.x, y:o.y + MID, z:o.z, on:o.i }); } } } /* four tapped shots in a row and they slip out: walking up and tapping is not a lock */ this.emit('light', { x:s.x, y:s.y, z:s.z, by:s.by, on:o.i, n:o.combo, shot:1 }); return false; } }
    return --s.life > 0 && s.y > this.groundH(s.x, s.z) && len(s.x, s.z) < RADIUS;
  }
  // ---- finale: a super that ends the round plays out over two bars, a different way for each fighter
  clash(f, o) { // two drops meet: neither wins. They trade blows on the beat, then the whole block goes up
    const s = this.f[0]; this.cl = { t:0, n:0, x:(f.x + o.x) / 2, y:Math.max(f.y, o.y), z:(f.z + o.z) / 2, a:atan2(s.z - (f.z + o.z) / 2, s.x - (f.x + o.x) / 2) }; for (const q of this.f) { this.set(q, 'clash'); q.combo = 0; } this.emit('clash', { x:this.cl.x, y:this.cl.y + MID, z:this.cl.z, by:o.i }); this.freeze(12);
  }
  clashTick() {
    const q = this.cl, at = [0, 12, 24, 36, 48, 54, 60, 66]; if (at.includes(q.t)) { const n = q.n++, w = ['l1h', 'l2h', 'heavyh', 'l3h']; q.a += n ? 1.9 : 0; q.y += n ? 1.6 : 0; this.f.forEach((f, i) => { f.look = w[(n + i * 2) % 4]; f.snap = .7; }); this.emit('clashhit', { x:q.x, y:q.y + MID, z:q.z, n, by:n & 1 }); this.carve(q.x, q.y + MID, q.z, 6); this.freeze(n === 7 ? 10 : 2); }
    const r = 1.9 + Math.max(0, sin((q.t % 12) / 12 * Math.PI)) * (q.t < 48 ? 1.6 : .5); this.f.forEach((f, i) => { const s = i ? -1 : 1; f.x = q.x + cos(q.a) * r * s; f.z = q.z + sin(q.a) * r * s; const R = len(f.x, f.z); if (R > RADIUS - 2) { f.x *= (RADIUS - 2) / R; f.z *= (RADIUS - 2) / R; } f.y = Math.max(this.groundH(f.x, f.z), q.y); f.ground = false; f.fx = -cos(q.a) * s; f.fz = -sin(q.a) * s; });
    if (++q.t < 78) return; this.emit('clashend', { x:q.x, y:q.y + MID, z:q.z }); this.cl = null; for (const t of this.towers.values()) { const dx = t.x - q.x, dz = t.z - q.z, d = len(dx, dz) || 1; if (d > 26) continue; for (const e of [.7, 1, 1.3]) this.carve(q.x + dx * e, q.y + MID, q.z + dz * e, 7, dx / d, .3, dz / d); if (t.h > 2 && t.cells.slice(N * N).some(Boolean)) { t.weak = Math.max(0, Math.min(t.h - 2, Math.floor((q.y + MID) / C))); this.topple(t, dx / d, dz / d, 0); } }
    if (q.y < 26) this.crater(q.x, q.z, 13, 2.4); this.f.forEach((f, i) => { const s = i ? -1 : 1; this.set(f, 'free'); f.inv = 40; f.vx = cos(q.a) * s * 1.15; f.vz = sin(q.a) * s * 1.15; f.vy = .75; f.ground = false; f.jumps = 1; f.dashes = 2; f.buf = {}; }); this.freeze(16);
  }
  finale(f, o) {
    const r = len(o.x, o.z), k = Math.min(1, 54 / (r || 1)), gx = o.x * k, gz = o.z * k; let best = null, bs = -1e9;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = gx + cos(a) * (f.c ? 24 : 31), z = gz + sin(a) * (f.c ? 24 : 31); let s = len(x, z) > RADIUS - 5 ? -50 : 0; if (this.boxHit(x, 20, z, 2.5)) s -= 12; if (this.blocked(x, 22, z, gx, 2, gz)) s += 6; s -= Math.abs(cos(a) * f.fx + sin(a) * f.fz + 1) * .5; if (s > bs) { bs = s; best = [x, f.c ? 21 : 17, z]; } } // prefer firing through a building
    this.shots = []; o.floor = 1; this.fin = { by:f.i, on:o.i, c:f.c, t:0, g:[gx, gz], a:best, f0:[f.x, f.y, f.z], o0:[o.x, o.y, o.z], hp:o.hp, m:[], len:0, tow:[], hits:0, ang:0 }; { const s = SHOWS[f.c]?.place?.(this, this.fin, f, o); if (s) this.fin.a = s; } f.inv = o.inv = 9; this.set(f, 'super'); this.set(o, 'hurled'); this.emit('finstart', { by:f.i, on:o.i, x:o.x, y:o.y + MID, z:o.z });
  }
  finaleTick() {
    const n = this.fin, T = n.t++, f = this.f[n.by], o = this.f[n.on], [gx, gz] = n.g, [ax, ay, az] = n.a, gy = this.groundH(gx, gz), ease = u => u * u * (3 - 2 * u); f.f++; o.f++; f.inv = o.inv = 9; f.ground = false;
    const hit = big => { n.hits++; o.combo++; const d = n.hp / 18; o.hp = Math.max(1, o.hp - d); o.comboDmg += d; this.emit('light', { x:o.x, y:o.y + 1.5, z:o.z, by:f.i, on:o.i, n:Math.min(10, n.hits >> 1), fin:1 }); };
    const bore = (x, y, z, R) => { const t = this.towerAt(x, z); if (this.carve(x, y, z, R, (gx - ax) * .02, -.3, (gz - az) * .02) && t && !n.tow.includes(t.id)) { n.tow.push(t.id); this.emit('smash', { on:o.i, by:f.i, x, y, z, dx:(gx - ax) / 32, dy:-.6, dz:(gz - az) / 32, sp:1, n:n.tow.length, fin:1 }); } };
    if (T <= 18) { // they hit the ground, you take your place in the air
      const u = T / 18, v = ease(u); o.x = n.o0[0] + (gx - n.o0[0]) * v; o.z = n.o0[2] + (gz - n.o0[2]) * v; o.y = n.o0[1] + (gy - n.o0[1]) * u * u; o.vx = o.vz = 0; o.vy = -1; const p = n.c === 2 ? [gx, gy + 7, gz] : n.a; f.x = n.f0[0] + (p[0] - n.f0[0]) * v; f.y = n.f0[1] + (p[1] - n.f0[1]) * v; f.z = n.f0[2] + (p[2] - n.f0[2]) * v; this.face(f); if (this.boxHit(f.x, f.y, f.z, 1.6)) this.carve(f.x, f.y + MID, f.z, 4.4); if (this.boxHit(o.x, o.y, o.z, 1.6)) this.carve(o.x, o.y + MID, o.z, 4.4, 0, -.3, 0);
      if (T === 18) { this.crater(gx, gz, 8, 1.8); n.cr = this.craters.at(-1); this.set(o, 'down'); this.set(f, n.c === 3 ? 'rapid' : n.c > 3 ? 'finale' : 'aimshot'); f.charge = f.lock = 0; f.vx = f.vy = f.vz = 0; for (let y = 1; y < 12; y += 3) this.carve(gx, y, gz, 6, 0, .4, 0); this.emit('fincharge', { by:f.i, x:f.x, y:f.y + MID, z:f.z }); } return;
    }
    if (n.c !== 2) o.y = this.groundH(gx, gz); const end = T >= 156 && this.t % 24 === 0;
    if (n.c > 3) { // one of the melee fighters: src/shows.js
      if (!end) SHOWS[n.c].tick(this, n, f, o, T, { hit, bore, ease, gx, gy, gz, G:[gx, gy, gz], clamp, len, N, C, MID, RADIUS, pose:(p, snap = .5) => { f.look = p; f.snap = snap; }, foePose:(p, snap = .5) => { o.look = p; o.snap = snap; }, fx:(id, q = {}) => this.emit('finfx', { by:f.i, on:o.i, c:n.c, id, x:f.x, y:f.y + MID, z:f.z, ...q }) }); for (const q of [f, o]) { const g = this.groundH(q.x, q.z); if (q.y < g) q.y = g; } }
    else if (T < 66) { // the wind-up
      f.charge = Math.min(48, T - 18); if (n.c === 1 && this.t % 3 === 0) f.lock = Math.min(16, f.lock + 1); if (n.c !== 2) f.y = ay + sin(T * .12) * .3; if (T % 12 === 0) this.emit('lock', { by:f.i, n:(T - 18) / 6, fin:1 });
      if (n.c === 2 && T === 42) { this.set(f, 'swing'); this.set(o, 'swung'); this.emit('latch', { x:o.x, y:o.y + 2, z:o.z, by:f.i, on:o.i }); } if (T === 65) this.emit('finfire', { by:f.i, on:o.i, x:f.x, y:f.y + MID, z:f.z }); 
    }
    if (n.c === 2 && T >= 42 && !end) { // PURPLE: round and round, wider and faster, through everything
      if (T < 150) { const u = Math.min(1, (T - 42) / 70); n.ang += .1 + u * .13; const R = 3 + u * 19, y = 3 + sin(u * Math.PI) * 9 + sin(n.ang * .5) * 2 * u, x = gx + cos(n.ang) * R, z = gz + sin(n.ang) * R, k = Math.min(1, (RADIUS - 3) / len(x, z)); f.fx = cos(n.ang); f.fz = sin(n.ang); o.vx = -f.fz; o.vz = f.fx; o.vy = 0; o.x = x * k; o.z = z * k; o.y = gy + y; f.y = gy + 7 + u * 4; if (T > 66) { bore(o.x, o.y + MID, o.z, 3.4); if (T % 12 === 0) hit(); } n.last = [o.x, o.y, o.z]; }
      else { const u = Math.min(1, (T - 150) / 6), up = sin(Math.min(1, u) * Math.PI) * 10; this.set(o, 'hurled'); o.vx = o.vz = 0; o.vy = -2; o.x = n.last[0] + (gx - n.last[0]) * u; o.z = n.last[2] + (gz - n.last[2]) * u; o.y = n.last[1] + (gy + 14 - n.last[1]) * u + up * .3; f.state = 'atk'; f.m = MOVES.heavy; f.mid = 'heavy'; f.f = u < 1 ? 4 : 13; f.done = u < 1 ? 0 : 1; }
    }
    if (T >= 66 && !end && n.c < 4) {
      if (n.c === 0) { // GOLD: one enormous beam, down through the city
        if (f.state !== 'recoil') this.set(f, 'recoil'); f.f = 2; n.len = Math.min(1, n.len + .125); const dx = gx - ax, dy = gy - ay, dz = gz - az; for (let q = .12; q < n.len; q += .1) bore(ax + dx * q, ay + MID + (dy - MID) * q, az + dz * q, 3.2); f.x = ax + sin(this.t * 1.9) * .1; if (n.cr && n.len >= 1) { n.cr.r = Math.min(15, n.cr.r + .09); n.cr.d = Math.min(3.6, n.cr.d + .02); } if (n.len >= 1 && this.t % 6 === 0) hit();
      } else if (n.c === 1) { // RED: everything it has
        if (f.state !== 'recoil') this.set(f, 'recoil'); f.f = 4 + T % 6; if (T < 140) for (let q = 0; q < 2; q++) { const a = this.rnd() * 6.283, s = .5 + this.rnd() * .5, dx = (gx - ax) / 24, dz = (gz - az) / 24; n.m.push({ x:ax, y:ay + MID + 1.5, z:az, vx:cos(a) * s * .9 - dx * .25, vy:.55 + this.rnd() * .75, vz:sin(a) * s * .9 - dz * .25, w:9 + this.rnd() * 10 | 0, tx:gx + (this.rnd() - .5) * 11, tz:gz + (this.rnd() - .5) * 11 }); }
      } else if (n.c === 3) { // GREEN: everywhere at once
        const i = Math.floor((T - 66) / 12), a = i * 2.4 + 1, last = T >= 150; if (last) { const u = Math.min(1, (T - 150) / 6); f.x = gx; f.z = gz + .5; f.y = gy + 30 - u * 6; if (f.state !== 'dive') { f.state = 'atk'; f.m = MOVES.heavy; f.mid = 'heavy'; f.done = 0; f.f = 4; } } else { if (n.i !== i) { n.i = i; f.x = gx + cos(a) * 13; f.z = gz + sin(a) * 13; const r = len(f.x, f.z); if (r > RADIUS - 3) { f.x *= (RADIUS - 3) / r; f.z *= (RADIUS - 3) / r; } f.y = gy + 5 + i * 37 % 11; this.set(f, 'rapid'); this.face(f); if (this.boxHit(f.x, f.y, f.z, 1.5)) this.carve(f.x, f.y + MID, f.z, 4); bore((f.x + gx) / 2, f.y / 2 + 2, (f.z + gz) / 2, 3); this.emit('dash', { by:f.i, x:f.x, y:f.y + MID, z:f.z }); }
          for (const sd of [-1, 1]) { const x = f.x - f.fz * .9 * sd + f.fx * 2, y = f.y + MID + .8, z = f.z + f.fx * .9 * sd + f.fz * 2, tx = gx + (this.rnd() - .5) * 5, ty = gy + this.rnd() * 2, tz = gz + (this.rnd() - .5) * 5, d = len(tx - x, ty - y, tz - z), v = 1.9; if ((T + (sd > 0)) % 2) n.m.push({ x, y, z, vx:(tx - x) / d * v, vy:(ty - y) / d * v, vz:(tz - z) / d * v, w:-1, tx, tz, bolt:1 }); } if (T % 6 === 0) { hit(); this.emit('shot', { by:f.i, x:f.x + f.fx * 2, y:f.y + MID, z:f.z + f.fz * 2, rapid:1 }); } }
      }
    }
    n.m = n.m.filter(q => { if (q.w > 0) { q.w--; q.vx *= .95; q.vy *= .95; q.vz *= .95; } else if (!q.bolt) { const dx = q.tx - q.x, dy = gy - q.y, dz = q.tz - q.z, d = len(dx, dy, dz) || 1, v = Math.min(2.1, len(q.vx, q.vy, q.vz) + .11); q.vx += dx / d * .32; q.vy += dy / d * .32; q.vz += dz / d * .32; const k = v / (len(q.vx, q.vy, q.vz) || 1); q.vx *= k; q.vy *= k; q.vz *= k; }
      q.x += q.vx; q.y += q.vy; q.z += q.vz; const wall = !q.bolt && this.cellAt(q.x, q.y, q.z); if (wall) this.carve(q.x, q.y, q.z, 2.4, q.vx * .3, .2, q.vz * .3); if (q.y > this.groundH(q.x, q.z) + .4 && !wall) return true; if (!q.bolt) { n.boom = (n.boom ?? 0) + 1; this.emit('finboom', { x:q.x, y:q.y, z:q.z, by:f.i, loud:n.boom % 3 === 0 }); if (n.cr) { n.cr.r = Math.min(15, n.cr.r + .16); n.cr.d = Math.min(3.4, n.cr.d + .035); } if (n.boom % 3 === 0) hit(); } return false; });
    if (end) { // the last blow, on a beat
      this.fin = null; f.wolf = 0; o.floor = 0; o.inv = f.inv = 0; o.x = gx; o.z = gz; this.set(o, 'down'); this.crater(gx, gz, 21, 4.4); o.y = this.groundH(gx, gz); o.ground = true; o.vx = o.vy = o.vz = 0; if (n.c > 1) { f.x = gx - (f.fx || 1) * 3; f.z = gz; f.y = o.y + 7; } f.done = 0; this.set(f, 'free'); f.vx = f.vz = 0; f.vy = .25; f.dashes = 2; f.jumps = 1;
      for (const t of this.towers.values()) if (len(t.x - gx, t.z - gz) < 36) { for (let a = 0; a < 4; a++) this.carve(t.x + (this.rnd() - .5) * 8, C * (1.5 + a), t.z + (this.rnd() - .5) * 8, 3.6, t.x - gx, 1, t.z - gz); if (t.weak >= 0) this.topple(t, t.x - gx, t.z - gz, 6 + this.rnd() * 26 | 0); }
      this.emit('finend', { x:gx, y:o.y + 2, z:gz, by:f.i, on:o.i }); if (this.train) o.hp = 400; else { o.hp = 1; this.damage(f, o, 9999); } this.freeze(24);
    }
  }
  // ---- one frame
  tick(inputs = []) {
    this.ev = []; this.t++; const [a, b] = this.f, live = this.phase === 'fight', enc = this.phase === 'ko' && this.encore > 0 && !this.stop; if (enc) this.encoreTick(); const play = live || this.phase === 'ko' && this.encore > 0, mine = i => play && (live || this.winner === i); this.pt++; if (this.out) this.pt = this.out.end ? 120 + this.out.t - this.out.end : 60; // the round waits until they are gone
    const walk = this.phase === 'intro', legs = q => q && { ...q, b:(q.b ?? 0) & S }; if (walk) { const q = this.open, c = (this.pt - q.lead) / q.n; if (this.pt >= q.end) { this.phase = 'fight'; this.emit('fight'); } else if (c >= 0 && c % 1 === 0) this.emit('count', { n:3 - c }); } // before the bell you can run and jump, nothing else
    this.read(a, mine(0) ? inputs[0] ?? (this.demo ? think(this, a) : null) : walk ? this.demo ? pace(this, a) : legs(inputs[0]) : null); this.read(b, mine(1) ? inputs[1] ?? (this.p2 !== 'human' ? think(this, b) : null) : walk ? this.p2 === 'human' ? legs(inputs[1]) : pace(this, b) : null);
    if (this.stop > 0) { this.stop--; return; }
    if (this.phase === 'ko' && this.pt > 230) { if (Math.max(...this.wins) >= 2) { this.wins = [0, 0]; this.round = 0; } this.nextRound(); return; }
    if (this.fin) { this.finaleTick(); this.chunks = this.chunks.filter(c => this.chunkTick(c)); return; }
    this.update(a); this.update(b); this.spread(a, b); this.shots = this.shots.filter(s => this.shotTick(s)); this.chunks = this.chunks.filter(c => this.chunkTick(c)); this.weaponTick();
    if (live) for (const f of this.f) if (!f.combo && (f.i ? this.p2 === 'dummy' : this.train)) f.hp = Math.min(this.well[f.i], f.hp + 10);
    if (this.train && live && this.partner === 'guard') b.en = 100; if (this.train && live) { a.en = 100; a.sync = Math.min(100, a.sync + .25); if (b.state === 'free' && b.ground && b.f > 50 && len(b.x - a.x, b.z - a.z) > 22) { let x = clamp(Math.round(a.x / PITCH) * PITCH, -48, 48); const z = clamp(Math.round(a.z / PITCH) * PITCH, -48, 48); if (len(x - a.x, z - a.z) < 5) x += x > a.x ? 5 : -5; Object.assign(b, { x, z, y:this.groundH(x, z), f:0, inv:20, vx:0, vz:0 }); this.emit('tech', { x, y:b.y + MID, z }); } } // practice partner comes back to you
    for (const f of this.f) if (f.combo && ['free', 'dash', 'shield', 'shoot', 'rapid', 'hook', 'zip', 'reel', 'swing', 'aimshot', 'finshot', 'recoil', 'atk', 'charge', ...WIELD].includes(f.state)) { this.emit('comboEnd', { on:f.i, n:f.combo, d:f.comboDmg }); f.combo = 0; }
    for (const f of this.f) { const on = f.sync >= 100 && live && (this.train || this.superKills(f, this.foe(f))); if (on && !f.final && this.t - (f.finalT ?? -999) > 240) this.emit('final', { x:f.x, y:f.y + MID, z:f.z, by:f.i }); if (on) f.finalT = this.t; f.final = on; }
    this.camera(a, b);
  }
  spread(a, b) { if (a.slip || b.slip || Math.abs(a.y - b.y) > 5 || ['clash', 'flurry', 'chase', 'super', 'hurled', 'reel', 'swing', 'zip'].some(q => q === a.state || q === b.state)) return; const dx = b.x - a.x, dz = b.z - a.z, d = len(dx, dz) || .01, m = 2.2 - d; if (m > 0) { const push = (f, k) => { f.x += dx * k; f.z += dz * k; if (this.boxHit(f.x, f.y + .1, f.z)) { f.x -= dx * k; f.z -= dz * k; } }; push(a, -m / d / 2); push(b, m / d / 2); } }
  camera(a, b) { // lives in the sim because directions are read relative to it
    const dx = b.x - a.x, dz = b.z - a.z; if (len(dx, dz) > 4) { let e = atan2(dz, dx) - (this.yaw - Math.PI / 2); e = ((e + Math.PI / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2; const dead = .6, ex = Math.abs(e) > dead ? e - Math.sign(e) * dead : 0; this.yaw += clamp(ex * .035, -.03, .03); }
    const combo = b.combo >= 2 && b.state === 'hit' && ['atk', 'flurry', 'super', 'finshot'].includes(a.state) || a.state === 'spin' || a.state === 'airfin' || a.state === 'recoil' && a.big && b.state === 'hit' || a.state === 'reel' && a.f > 3, after = b.state === 'hurled' && !b.smashing && b.combo >= 2 && b.f < 26, want = combo || after || a.state === 'chase' || a.state === 'super' || a.state === 'clash'; if (want) this.cineT = 16; else if (this.cineT > 0) this.cineT--; if (b.state === 'hurled' && b.smashing && a.state !== 'chase') this.cineT = 0; this.cine = this.cineT > 0;
  }
  hash() { let h = 0; const m = v => { h = Math.imul(h ^ Math.round(v * 1000), 16777619) >>> 0; }; for (const f of this.f) [f.x, f.y, f.z, f.hp, f.en].forEach(m); for (const t of this.towers.values()) m(t.ver); return h; }
}
Object.assign(Sim.prototype, Weapons);

import { sin, cos, hypot, pow } from './math.js';
import { WIELD, WEAPON } from './weapons.js'; import { FEEL } from './tune.js'; import { novaR, NOTCHES, WOLF } from './specials.js';
// A sparring partner. Uses only sim.rnd(), so replays stay exact.
const J = 1, K = 2, L = 4, S = 8;
// guard: chance to block a punch it sees coming, plus wary for every time you opened it up the same way. counter: answers a blocked punch. react: frames before it does.
// perfect: times a shield against a move that flashes. parry: dashes into a hit it sees coming.
// cont: keeps a combo going. lift, kfin, chase: spends the fancy ingredients. cancel: dashes out of the end of a string, or a special, to start again. crack: breaks a shield instead of punching it. busy: how often it starts something.
export const LEVELS = [
  { name:'EASY', guard:.0, wary:.012, counter:.2, react:20, cont:.4, lift:.2, kfin:.1, chase:.04, cancel:.04, crack:.15, busy:.42, perfect:0, parry:.05, dodge:0 },
  { name:'NORMAL', guard:.05, wary:.07, counter:.5, react:16, cont:.64, lift:.45, kfin:.3, chase:.3, cancel:.25, crack:.5, busy:1, perfect:.2, parry:.26, dodge:.35 },
  { name:'HARD', guard:.4, wary:.12, counter:.97, react:7, cont:.94, lift:.75, kfin:.5, chase:.85, cancel:.6, crack:.9, busy:1.35, perfect:.45, parry:.6, dodge:.85 },
];
const mixed = new Map(); // a level between two of the above: 1.5 is halfway from NORMAL to HARD. Arcade mode climbs in small steps
const skill = l => { l = Math.max(0, Math.min(2, l)); if (LEVELS[l]) return LEVELS[l]; let q = mixed.get(l); if (!q) { const a = LEVELS[Math.floor(l)], b = LEVELS[Math.ceil(l)], u = l % 1; mixed.set(l, q = Object.fromEntries(Object.keys(a).map(k => [k, k === 'name' ? a[k] : a[k] + (b[k] - a[k]) * u]))); } return q; };
function partner(sim, me) { // practice: stands there, holds a shield when you attack, or throws punches for you to block
  const o = sim.foe(me), d = hypot(o.x - me.x, o.y - me.y, o.z - me.z); if (sim.partner === 'guard') return { b:d < 18 && o.state !== 'charge' || me.state === 'shield' && me.f < 30 ? L : 0 };
  if (sim.partner === 'punch') { const n = sim.t % 150; return me.state === 'atk' ? { b:sim.t % 12 < 6 ? J : 0 } : d > 9 ? { b:0, world:[(o.x - me.x) / d, (o.z - me.z) / d] } : { b:n < 4 ? J : 0 }; } return null;
}
const CLOSE = [0, 0, 0, 0, 24, 9, 9, 7, 12, 10, 11, 8]; // how near each melee fighter likes to start a swing
function wield(sim, me, o, d, to) { // letting go of a held weapon move at a sensible moment
  const a = me.ai, V = skill(me.lv ?? sim.level ?? 1), out = sim.boxHit; switch (me.state) {
    case 'poise': return { b:a.big ? K : 0, world:to }; case 'spin': return { b:me.f < 26 + (a.hold ?? 20) * 1.6 && d < 20 ? K : 0, world:to };
    case 'nova': return { b:me.f < 14 || d > novaR(me.slab) - 1 && me.f < 40 + (a.hold ?? 20) ? K : 0, world:to }; case 'grind': return { b:me.en > 4 && me.f < 40 + (a.hold ?? 20) * 2 ? K : 0, world:to }; case 'maul': return { b:0, world:wallward(sim, o) }; case 'howl': case 'pounce': return { b:0, world:to }; case 'raise': return { b:me.f < 12 || d > 9 && me.f < 70 ? K : 0, world:to }; case 'reapw': { const R = 8 + Math.min(1, me.charge / 40) * 14; return { b:me.f < 8 || d > R - 6 && me.f < 60 ? K : 0, world:to }; } case 'vanish': return { b:me.lock < 1 + (a.hold ?? 20) / 14 ? K : 0 };
    case 'plant': return { b:me.f < 6 + (a.hold ?? 20) * .6 ? K : 0 }; case 'soar': return { b:me.f > 14 && sim.t % 8 < 4 ? K : 0, world:to }; default: return { b:0 }; }
}
export function pace(sim, me) { // before the bell: circles you, keeping its distance
  if (sim.p2 === 'dummy' || sim.pt < sim.open.lead) return null; const o = sim.foe(me), dx = o.x - me.x, dz = o.z - me.z, d = hypot(dx, dz) || 1, turn = (sim.seed + sim.round) % 2 ? 1 : -1, in_ = d > 26 ? .5 : d < 18 ? -.9 : 0; return { b:0, world:[dx / d * in_ - dz / d * turn, dz / d * in_ + dx / d * turn] };
}
export function think(sim, me) { const q = decide(sim, me); if (me.wolf && q.b & L && !q.world && me.state !== 'hit') q.b &= ~L; return q; } // a wolf has no shield, and L on its own would turn it back
function decide(sim, me) {
  const o = sim.foe(me), a = me.ai, dx = o.x - me.x, dy = o.y - me.y, dz = o.z - me.z, flat = hypot(dx, dz) || 1, d = hypot(flat, dy), to = [dx / flat, dz / flat], r = () => sim.rnd(); let b = 0, dir = null;
  const pulse = (k, n = 12) => sim.t % n < n / 2 ? k : 0;
  if (sim.p2 === 'dummy') return partner(sim, me); const V = skill(me.lv ?? sim.level ?? 1);
  if (me.combo && !a.was) a.wary = Math.min(5, (a.wary ?? 0) + 1); a.was = me.combo; // the more often you open it up the same way, the more it guards
  if (me.state === 'hit' && ['shoot', 'rapid', 'fling', 'free'].includes(o.state) && me.combo < 5 && d > 5) { if (a.hurt !== me.t0) { a.hurt = me.t0; a.cover = r() < V.dodge; } if (a.cover) { a.guard = 16; return { b:L }; } }
  if (me.state === 'hit' || me.state === 'hurled') { if (me.en >= 60 && me.combo > 4 && r() < .025) b = K | L; else if (me.state === 'hurled' && me.f > 30 && r() < .08) b = S; return { b }; }
  if (me.slip) { a.after = 12; return { b:me.f > 3 ? pulse(J, 6) : 0 }; } if (a.after > 0) { a.after--; if (me.state === 'free' && o.state === 'hit') return { b:pulse(J, 6) }; } // out of a cancel and straight back in
  const special = me.state === 'airfin' || me.state === 'swing' && me.spun, late = me.state === 'recoil' && me.big && me.f < 10; if (!me.slips && o.combo > 1 && me.wolf !== 1 && (special || late || me.state === 'atk' && me.done && me.landed === 'hit' && o.state === 'hit' && (['l3', 'k2', 'b1'].includes(me.mid) || me.seq.length > 2))) { // worth a dash cancel? It makes up its mind once for each swing, and keeps something back to burst with
    if (a.cutFor !== me.t0) { a.cutFor = me.t0; const go = r() < V.cancel * (special ? .8 : 1), q = r(); a.cutAt = go && me.en >= (late ? 35 : special ? 62 : 70) ? special ? 12 + Math.floor(r() * 24) : 0 : -1; a.cutTo = late && o.state === 'hurled' ? wallward(sim, o) ?? to : q < .4 ? to : q < .7 ? [-to[1], to[0]] : [to[1], -to[0]]; } // past them, or to one side
    if (a.cutAt >= 0 && me.f >= a.cutAt && !me.q.length) return { b:pulse(L, 6), world:a.cutTo };
  }
  if (me.c > 3 && WIELD.includes(me.state)) return wield(sim, me, o, d, to);
  if (me.state === 'atk') { if (me.done && me.landed === 'hit') { if (a.seen !== o.combo) { a.seen = o.combo; a.cont = r() < V.cont; a.kfin = r() < V.kfin; a.up = r() < V.lift; } if (!a.cont) return { b:0 }; a.fin ??= [cos(r() * 6.28), sin(r() * 6.28)]; if (me.wolf || me.c === 5 && me.mid !== 'launch' && me.mid !== 'ku') return { b:!me.launched && a.up && me.mid === 'l2' ? pulse(S, 6) : pulse(a.kfin ? K : J, 6), world:wallward(sim, o) }; if (me.c > 3 && (me.mid === 'k1' || me.mid === 'k2' || me.mid === 'b1' || me.mid === 'kh')) return { b:pulse(a.kfin || me.mid === 'k1' ? K : a.up ? S : J, 6), world:wallward(sim, o) }; if (a.kfin && (me.mid === 'l3' || me.mid === 'launch' || me.mid === 'ku' || me.mid === 'counter')) return { b:pulse(K, 6), world:a.t % 2 ? wallward(sim, o) : null }; b = me.mid === 'l2' && !me.launched && a.up ? pulse(S) : pulse(J); dir = me.mid === 'l3' || me.mid === 'heavy' ? (a.t % 3 ? wallward(sim, o) ?? a.fin : null) : null; } else a.fin = null; return { b, world:dir }; }
  if (me.state === 'aimshot') return { b:me.charge < (a.hold ?? 30) + 6 && d > 9 ? K : 0, world:[-to[1] * (a.turn ?? 1), to[0] * (a.turn ?? 1)] };
  if (['hook', 'reel', 'reeled', 'swung', 'zip', 'tell'].includes(me.state)) return { b:0 }; if (me.state === 'swing') return { b:0, world:wallward(sim, o) };
  if (me.state === 'rapid') return { b:me.f < (a.hold ?? 30) * 1.6 && d > 7 ? K : 0, world:[-to[1] * (a.turn ?? 1), to[0] * (a.turn ?? 1)] };
  if (me.state === 'finshot' || me.state === 'recoil') return { b:0 };
  if (me.state === 'charge') return { b:me.charge < (a.hold ?? 24) ? J | K : 0, world:wallward(sim, o) };
  if (o.state === 'hurled' && o.combo && me.chases < 2 && a.chase !== o.through) { a.chase = o.through; if (r() < V.chase) a.go = 12; } if (a.go > 0) { a.go--; return { b:pulse(L, 6), world:wallward(sim, o) ?? to }; }
  if (me.ctr >= sim.t && (me.state === 'shield' || me.state === 'free')) { if (a.seenCtr !== me.ctr) { a.seenCtr = me.ctr; a.answer = r() < V.counter ? sim.t + V.react : 1e9; } if (sim.t >= a.answer) return { b:L | pulse(J, 6) }; a.wary = Math.max(0, (a.wary ?? 0) - .004); return { b:L }; }
  if (me.state === 'shield') { if (o.state === 'stagger') { a.plan = 'hit'; a.t = 24; return { b:0 }; } if (a.guard-- > 0) return { b:L }; a.t = 0; if (a.plan === 'guard') a.plan = 'side'; return { b:0 }; }
  if (--a.t <= 0 || a.plan == null) { a.t = (14 + r() * 30) / V.busy | 0; const q = r(); a.plan = o.inv || o.state === 'down' ? 'back' : me.sync >= 100 && d < 34 && q < (me.final ? .7 : .35) ? 'super' : own(sim, me, o, d, V) ? a.own : d < 13 ? (me.c > 3 && r() < .37 * V.busy ? r() < .62 || me.c === 5 || me.c === 11 && !me.slab ? 'swing' : 'big' : q < .36 * V.busy ? 'hit' : q < .36 * V.busy + .1 ? 'charge' : q < .64 ? 'side' : q < .84 ? 'back' : 'guard') : d < 34 ? (q < .22 ? 'near' : q < .36 ? 'dash' : q < .58 ? me.c === 4 ? 'swing' : me.c > 3 ? me.c !== 11 && me.c !== 5 && me.c !== 6 && r() < .55 || me.c === 11 && !me.slab && r() < .45 * Math.min(1, pow(V.busy, 2)) ? 'big' : 'dash' : 'shoot' : q < .74 ? 'jump' : 'side') : (q < .4 ? 'near' : q < .65 ? 'dash' : q < .85 ? 'jump' : me.c > 3 ? me.c === 11 && !me.slab && r() < V.busy ? 'big' : 'near' : 'shoot'); a.turn = r() < .5 ? 1 : -1; a.hold = 12 + r() * 36; a.guard = 20 + r() * 20; }
  const left = o.state === 'tell' ? o.tellN - o.f + (o.go === 'reap' ? 5 : 2) : o.state === 'atk' && o.m?.hot && !o.done ? o.m.s - o.f : 0; // frames until a move that flashed arrives: step aside late, or time a shield
  if (left > 0 && d < 40) { if (a.big1 !== o.t0 && o.f >= V.react) { a.big1 = o.t0; const q = r(); a.ans = q < V.perfect && o.go !== 'grab' ? 1 : q < V.perfect + V.dodge * .6 ? 2 : 0; } if (a.big1 === o.t0) { if (a.ans === 1 && left <= 6) { a.ans = 0; a.guard = 9; return { b:L }; } if (a.ans === 2 && left <= 7) { a.ans = 0; a.slip = 5; } } }
  if (V.parry && o.state === 'atk' && !o.done && !o.m?.breaks && a.par !== o.t0 && o.m.s - o.f <= 6 && d < (o.m.range ?? 4.6) + 12) { a.par = o.t0; if (r() < V.parry) a.parAt = sim.t + Math.max(0, o.m.s - o.f - 4); }
  if (a.parAt && sim.t >= a.parAt) { const ok = sim.t - a.parAt < 3 && me.state === 'free' && sim.t - (me.dashT ?? -99) > FEEL.parryGap; a.parAt = 0; if (ok) return { b:L, world:to }; }
  if (o.state === 'hit' && me.state === 'free' && d < 14 && a.follow !== o.t0 && o.stun - o.f > 14) { a.follow = o.t0; if (r() < (me.c === 2 ? Math.max(.85, V.cont) : V.cont)) { a.plan = 'hit'; a.t = 22; } } // they are reeling right in front of you (a hook, a reap): follow up
  const slow = o.state === 'atk' && /^[kb]/.test(o.mid) && WEAPON[o.c]?.[o.mid]?.s >= 12; // a big weapon is easier to see coming than a fist
  if ((o.state === 'atk' && !o.done && o.f === 2 && r() < V.guard + V.wary * (a.wary ?? 0) + (slow ? V.dodge * .35 : 0) || o.state === 'dash' && o.f === 3 && r() < V.guard * 2) && d < 14) { a.guard = 24; return { b:L }; }
  if ((o.state === 'shield' || o.state === 'stagger') && d < 14 && a.saw !== o.t0) { a.saw = o.t0; if (o.state === 'shield' && r() < V.crack) { a.plan = me.c === 2 && r() < .35 ? 'grab' : me.c === 10 && r() < .6 ? 'big' : 'charge'; a.t = 30; a.hold = 14; } }
  if (V.dodge && ['raise', 'reapw', 'nova', 'howl', 'grind', 'spin', 'plant', 'aimshot'].includes(o.state) && a.fear !== o.t0 && o.f > 8 && d < 24) { a.fear = o.t0; const q = r(); if (q < V.dodge) { a.plan = q < V.dodge * .45 && d < 14 && o.state !== 'raise' || o.state === 'howl' ? 'hit' : o.state === 'grind' || o.state === 'raise' ? 'side' : 'back'; a.t = 26; a.slip = 5; } } // someone is winding up something big: get out of the way, or stop them
  if (V.dodge) { const e = sim.echoes?.find(q => q.by !== me.i && q.t < 8); if (e && a.shot !== e) { a.shot = e; if (r() < V.dodge) a.guard = 12; if (a.guard > 0) return { b:L }; }
    for (const list of [sim.shots, sim.fans ?? []]) for (const q of list) { if (q.by === me.i || q.wait > 0) continue; const x = me.x - q.x, y = me.y + 2.9 - q.y, z = me.z - q.z, far = hypot(x, y, z), v = hypot(q.vx, q.vy, q.vz) || 1; if (far > 26 || far / v > 13 || (x * q.vx + y * q.vy + z * q.vz) / far / v < .7) continue; const id = q.grp ?? q.id ?? q.h + '' + (q.back ? 1 : 0); if (a.shot === id) continue; a.shot = id; if (!q.grip && r() < V.parry * .6) a.parAt = sim.t + Math.max(0, Math.round(far / v) - 5); else if (r() < V.dodge) { if (q.kind === 'hook' && q.grip || r() < .3 && me.dashes > 0) a.slip = 5; else a.guard = Math.max(a.guard ?? 0, 14); } } // sees a shot coming: blocks it, or steps out of the way
    if (a.slip > 0) { a.slip--; return { b:a.slip === 4 || a.slip === 3 ? L : 0, world:[-to[1] * a.turn || 1, to[0] * a.turn] }; } if (a.guard > 0 && a.plan !== 'guard' && (sim.shots.length || sim.fans?.length) && me.state === 'free' && me.en > 15) { a.guard--; return { b:L }; } }
  const side = [-to[1] * a.turn, to[0] * a.turn], wall = sim.boxHit(me.x + to[0] * 2.5, me.y, me.z + to[1] * 2.5);
  switch (a.plan) {
    case 'super': b = J | K | L; break;
    case 'swing': a.big = 0; b = d < (me.slab ? 22 : me.wolf ? 20 : CLOSE[me.c]) + 1 ? pulse(K) : 0; dir = to; break;
    case 'mark': { const t = unmarked(sim, me); if (!t || t.d > 30) { a.t = 0; break; } a.big = 0; dir = [(t.t.x - me.x) / t.r, (t.t.z - me.z) / t.r]; b = t.d < 4 ? pulse(K) : 0; if (t.d >= 4) return { b, world:dir }; break; }
    case 'roll': dir = [to[0] * .5 - to[1] * a.turn * .85, to[1] * .5 + to[0] * a.turn * .85]; if (hypot(me.x, me.z) > 62) dir = to; if (me.rush > 70) a.t = 0; break;
    case 'big': a.big = 1; b = K; dir = to; break;
    case 'hit': b = pulse(J); dir = to; break;
    case 'charge': b = J | K; break;
    case 'guard': b = L; break;
    case 'grab': b = K; break;
    case 'shoot': if (me.c === 2 && me.state === 'free' && sim.blocked(me.x, me.y + 3, me.z, o.x, o.y + 3, o.z)) { dir = to; break; } b = a.hold > 28 && d > 12 ? K : pulse(K, me.c === 2 ? 40 : 12); dir = side; break;
    case 'dash': dir = to; b = pulse(L, 24); if (d < 13) a.t = 0; break;
    case 'jump': dir = to; b = pulse(S, 40); break;
    case 'side': dir = side; break;
    case 'back': dir = [-to[0], -to[1]]; b = pulse(L, 40) && sim.t % 40 < 8 ? L : 0; break;
    default: dir = to;
  }
  if ((wall || dy > 6 && flat < 30) && dir) b |= pulse(S, 30);
  return { b, world:dir };
}
// what the last four do when nothing more urgent is going on. Leaves the plan in a.own
function own(sim, me, o, d, V) { const a = me.ai; a.own = null; if (![5, 6, 9, 11].includes(me.c)) return null; const q = sim.rnd() / Math.min(1.2, .4 + V.busy * .6);
  if (me.c === 5) a.own = q > V.busy ? null : me.wolf ? q < .5 && d < 24 ? 'swing' : q < .9 ? d < 12 ? 'hit' : 'dash' : 'side' : me.en > WOLF.need + 35 && d > 9 && q < Math.min(.5, V.busy * .4) ? 'big' : null;
  else if (me.c === 6) { const n = (sim.notches ?? []).filter(t => t.by === me.i && t.at == null).length; a.own = q > V.busy ? null : n && q < n * .12 * V.busy && d > 9 ? 'big' : n < NOTCHES && d > 14 && q < .55 && unmarked(sim, me)?.d < 24 ? 'mark' : null; }
  else if (me.c === 9) a.own = d > 11 && d < 44 && me.en > 35 && sim.rnd() < .34 ? 'big' : me.rush < 45 && d > 12 && q < .5 ? 'roll' : me.rush > 50 && q < .6 && d < 40 ? me.en > 40 && q < .25 ? 'big' : d < 12 ? q < .4 ? 'hit' : 'swing' : 'dash' : null;
  else if (me.c === 11 && me.slab) a.own = me.slab > 4 && d < novaR(me.slab) - 1 && q < .35 ? 'big' : d > 7 && d < 23 && q < .45 ? 'swing' : d < 34 && d > 22 && q < .5 ? 'near' : null;
  return a.own; }
function unmarked(sim, me) { let best = null; for (const t of sim.towers.values()) { if (sim.notches?.some(q => q.id === t.id) || t.h < 3) continue; const dx = Math.abs(t.x - me.x), dz = Math.abs(t.z - me.z), d = hypot(Math.max(0, dx - 5), Math.max(0, dz - 5)); if (!best || d < best.d) best = { t, d, r:hypot(dx, dz) || 1 }; } return best; }
function wallward(sim, o) { if ((sim.level ?? 1) >= 1) for (const c of sim.cracks) if (c.kind === 'sky' && c.n >= FEEL.domeHits - 1) { const dx = c.x - o.x, dz = c.z - o.z, d = hypot(dx, dz); if (d < 42 && d > .5) return [dx / d, dz / d]; } // a dome about to break is worth more than any building
  let best = null, bd = 40; for (const t of sim.towers.values()) { const dx = t.x - o.x, dz = t.z - o.z, d = hypot(dx, dz); if (d > 5 && d < bd && t.h * 2.5 > o.y + 4) { bd = d; best = [dx / d, dz / d]; } } return best; }

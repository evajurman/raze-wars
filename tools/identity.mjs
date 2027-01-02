// node tools/identity.mjs [level] [rounds]  - does each fighter play like nobody else? Measures how they move, where they hit from and what does the damage, then lists who is most alike.
// OWN is the share of damage from moves only they have. Everything else (punches, smash, chase, walls, craters, a plain weapon swing) anybody could have done.
import { NAMES } from '../src/looks.js'; import { fight, spread, level, LEVEL, table } from './lab.mjs';
const N = NAMES.length, lv = level(process.argv[2] ?? 1), want = +process.argv[3] || 5, jobs = []; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (a !== b) for (let g = 0; g < want; g++) jobs.push([a, b, 900 + g * 131 + a * 17 + b * 5]);
const COMMON = new Set(['punch', 'env', 'weapon', 'SWING', 'WALL', 'CRATER', 'TOWER', 'LAUNCH', 'COUNTER', 'SMASH', 'CHASE']);
const out = await spread(import.meta.url, jobs, ([a, b, seed]) => {
  const dmg = {}, hit = []; let speed = 0, far = 0, air = 0, still = 0, wpn = 0, falls = 0, n = 0, hooked = false;
  fight(a, b, seed, lv, s => { const [f, o] = s.f; if (!hooked) { hooked = true; const real = s.damage; s.damage = function (at, v, d, en, kind, tag) { const hp = v.hp; real.call(this, at, v, d, en, kind, tag); if (at.i) return; const k = tag ?? (kind === 'shot' ? 'weapon' : kind ?? 'env'); dmg[k] = (dmg[k] ?? 0) + hp - v.hp; if (kind !== 'env') hit.push(Math.hypot(f.x - o.x, f.y - o.y, f.z - o.z)); }; }
    if (s.phase !== 'fight' || s.stop) return; n++; const v = Math.hypot(f.vx, f.vz); speed += v; still += v < .08; far += Math.hypot(f.x - o.x, f.z - o.z); air += !f.ground; wpn += !['free', 'dash', 'atk', 'shield', 'hit', 'hurled', 'down', 'stagger', 'charge', 'recoil', 'chase'].includes(f.state); falls += s.ev.filter(e => e.k === 'topple').length; });
  const sum = Object.values(dmg).reduce((x, y) => x + y, 0) || 1, own = Object.entries(dmg).reduce((t, [k, v]) => t + (COMMON.has(k) ? 0 : v), 0) / sum; return { v:[speed / n, far / n, air / n, still / n, wpn / n, falls, hit.length, hit.reduce((x, y) => x + y, 0) / (hit.length || 1), own, (dmg.punch ?? 0) / sum] };
});
if (out) {
  const COL = ['speed', 'apart', 'in air', 'still', 'special', 'towers', 'hits', 'hit from', 'OWN', 'punches'], PCT = new Set([2, 3, 4, 8, 9]), M = NAMES.map((_, c) => { const r = out.filter((_, i) => jobs[i][0] === c); return COL.map((_, k) => r.reduce((t, q) => t + q.v[k], 0) / r.length); });
  console.log(`${LEVEL[lv].toUpperCase()}, ${jobs.length} rounds\n`); table([['', ...COL], ...M.map((r, c) => [NAMES[c], ...r.map((v, k) => PCT.has(k) ? Math.round(v * 100) + '%' : v.toFixed(k ? 1 : 2))])]);
  const sd = COL.map((_, k) => { const m = M.reduce((t, r) => t + r[k], 0) / N; return [m, Math.sqrt(M.reduce((t, r) => t + (r[k] - m) ** 2, 0) / N) || 1]; }), Z = M.map(r => r.map((v, k) => (v - sd[k][0]) / sd[k][1])), D = (a, b) => Math.sqrt(Z[a].reduce((t, v, k) => t + (v - Z[b][k]) ** 2, 0) / COL.length);
  console.log('\nNearest neighbour (0 is the same fighter; higher is more their own)'); table(NAMES.map((n, a) => { const l = NAMES.map((m, b) => [m, D(a, b), b]).filter(q => q[2] !== a).sort((x, y) => x[1] - y[1]); return [n, l[0][1].toFixed(2), l.slice(0, 3).map(q => `${q[0]} ${q[1].toFixed(2)}`).join(', ')]; }));
}

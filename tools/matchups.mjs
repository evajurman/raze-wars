// node tools/matchups.mjs [rounds] [level or all]  - every fighter against every other, CPU against CPU. Reads as: row beats column this often, in percent.
// The CPU is not a person, and how well it defends changes who wins, so look at more than one level.
// A problem is a fighter outside the arena, a broken number, or someone stuck in one state for 7 seconds. Watch one with: node tools/trace.mjs <a> <b> <seed> <level>
import { RADIUS } from '../src/sim.js'; import { NAMES } from '../src/looks.js'; import { fight, spread, level, LEVEL } from './lab.mjs';
const want = +process.argv[2] || 40, pick = process.argv[3] ?? 'all', levels = pick === 'all' ? [0, 1, 2] : [level(pick)], jobs = [];
for (const lv of levels) for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let g = 0; g < want; g++) jobs.push([lv, g & 1 ? b : a, g & 1 ? a : b, 1 + g * 977 + a * 31 + b * 7]);
const out = await spread(import.meta.url, jobs, ([lv, a, b, seed]) => {
  const stuck = [0, 0], low = [0, 0], was = ['', '']; let bad = null; const { s, n, won } = fight(a, b, seed, lv, s => s.f.forEach((f, i) => { if (bad) return; low[i] = f.y < s.groundH(f.x, f.z) - 1 ? low[i] + 1 : 0; if (!Number.isFinite(f.x + f.y + f.z + f.hp)) bad = 'a broken number'; else if (!s.ring && (Math.hypot(f.x, f.z) > RADIUS + 1 || f.y > 75 || low[i] > 30)) bad = 'outside the arena'; stuck[i] = f.state === was[i] && f.state !== 'free' && !s.stop ? stuck[i] + 1 : 0; was[i] = f.state; if (stuck[i] > 420) bad = 'stuck in ' + f.state; if (bad) bad = `${NAMES[f.c]} ${bad} at frame ${s.t} (${f.state})`; })); return { won:won ? b : a, n, bad, ring:!!s.ring };
});
if (out) for (const lv of levels) {
  const M = NAMES.map(() => NAMES.map(() => 0)); let len = 0, ring = 0, k = 0; const bad = []; jobs.forEach(([l, a, b, seed], i) => { if (l !== lv) return; const r = out[i]; M[r.won][r.won === a ? b : a]++; len += r.n; ring += r.ring; k++; if (r.bad) bad.push(`  ${r.bad}   node tools/trace.mjs ${NAMES[a]} ${NAMES[b]} ${seed} ${lv}`); });
  console.log(`\n${LEVEL[lv].toUpperCase()}, ${want} rounds a pair. A round lasts ${(len / k / 60).toFixed(0)}s, ${(ring / k * 100).toFixed(0)}% end in a ring out`); console.log(' '.repeat(8) + NAMES.map(n => n.slice(0, 3).padStart(4)).join('') + '   wins  beats at 60%+');
  M.forEach((r, i) => console.log(NAMES[i].padEnd(8) + r.map((v, j) => (i === j ? '.' : String(Math.round(v / want * 100))).padStart(4)).join('') + `   ${String(Math.round(r.reduce((x, y) => x + y) / 11 / want * 100)).padStart(3)}%  ${r.filter((v, j) => j !== i && v / want >= .6).length}`)); console.log(bad.length ? `${bad.length} problems:\n${bad.slice(0, 12).join('\n')}` : 'no problems');
}

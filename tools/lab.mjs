// What the other tools share: an empty arena for testing one move, and a way to run many fights at once.
import { fork } from 'node:child_process'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
import { Sim } from '../src/sim.js'; import { think, LEVELS } from '../src/cpu.js'; import { NAMES } from '../src/looks.js';
export const J = 1, K = 2, L = 4, S = 8, LEVEL = ['Easy', 'Normal', 'Hard'];
export const who = v => { const i = NAMES.findIndex(n => n === String(v).toUpperCase()); return i >= 0 ? i : Number.isInteger(+v) && +v >= 0 && +v < 12 ? +v : null; }; // a name or a number
export const level = v => { const i = LEVELS.findIndex(l => l.name === String(v).toUpperCase()); return i >= 0 ? i : +v; };
export const arena = (a, b, gap, { shift = 0, prep } = {}) => { // two fighters, no buildings, past the bell. shift: where in the beat it starts
  const s = new Sim({ seed:3, chars:[a, b], p2:'human' }); while (s.phase !== 'fight') s.tick([null, null]); for (let i = 0; i < 40 + shift; i++) s.tick([null, null]); for (const t of s.towers.values()) t.cells.fill(0);
  for (const [i, x] of [[0, -gap / 2], [1, gap / 2]]) Object.assign(s.f[i], { x, y:0, z:0, ground:true, vx:0, vz:0, en:100 }); s.f.forEach(f => s.face(f)); prep?.(s); return s;
};
export const fight = (a, b, seed, lv, each) => { const s = new Sim({ seed, chars:[a, b], level:lv, p2:'human' }); let n = 0; while (s.phase !== 'ko' && n++ < 14400) { s.tick(s.phase === 'fight' ? [think(s, s.f[0]), think(s, s.f[1])] : [null, null]); each?.(s, n); } return { s, n, won:s.f[0].hp > s.f[1].hp ? 0 : 1 }; };
// runs work(job) for every job over all the cores. Call it from a tool's own file with import.meta.url
export const spread = async (url, jobs, work) => {
  if (process.send) { process.once('message', list => process.send(list.map(([i, j]) => [i, work(j)]), () => process.disconnect())); return null; } // one message, and hang up only once it has gone
  const P = Math.max(1, Math.min(os.cpus().length - 1, 12)), out = Array(jobs.length); await Promise.all(Array.from({ length:P }, (_, p) => new Promise((ok, no) => { const c = fork(fileURLToPath(url), process.argv.slice(2)); c.send(jobs.map((j, i) => [i, j]).filter(([i]) => i % P === p)); c.on('message', l => { for (const [i, r] of l) out[i] = r; }); c.on('exit', e => e ? no(new Error('a worker stopped')) : ok()); }))); return out;
};
export const table = rows => { const w = rows[0].map((_, i) => Math.max(...rows.map(r => String(r[i] ?? '').length))); for (const r of rows) console.log(r.map((v, i) => i && /^[\d.%-]+$/.test(String(v)) ? String(v).padStart(w[i]) : String(v ?? '').padEnd(w[i])).join('  ')); };

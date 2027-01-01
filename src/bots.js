// Test players for the bonus stages. Not clever: they show that a stage can be cleared (or that a lazy way through it cannot). Each takes the sim and returns what to press. Used by the checks, the tools and autoplay in the debugger.
const J = 1, K = 2, L = 4, S = 8, len = Math.hypot, lane = z => Math.round(z / 24) * 24;
const ahead = (s, w, r = 3) => s.boxHit(s.me.x + w[0] * r, s.me.y, s.me.z + w[1] * r);
// race: hold forward and hammer the dash button
export const mash = s => ({ x:0, y:0, b:s.t % 4 < 2 ? L : 0, world:[1, (lane(s.me.z) - s.me.z) * .1] });
// race: dash, and jump when something is in the way, but never leave the middle street
export const straight = s => { const a = s.me, w = [1, (lane(a.z) - a.z) * .15]; return { x:0, y:0, b:(s.t % 14 < 3 ? L : 0) | (ahead(s, [1, 0], 5) && s.t % 16 < 11 ? S : 0), world:w }; };
// race: goes for clocks, up and across
export const runner = s => {
  const a = s.me, q = s.things.filter(t => t.x > a.x + 2 && t.x < a.x + 70 && Math.abs(t.z - a.z) < (t.x - a.x) * .9 + 8).sort((p, o) => p.x - p.s * 7 - o.x + o.s * 7)[0]; if (!q) return straight(s);
  const dx = q.x - a.x, dz = q.z - a.z, d = len(dx, dz) || 1, up = q.y - a.y - 2.9, w = [dx / d, dz / d], wall = ahead(s, w, 4.5); return { x:0, y:0, b:(s.t % 14 < 3 && d > 12 ? L : 0) | ((wall || up > 2 && d < 34) && s.t % 18 < 13 ? S : 0), world:w };
};
// target break: walk up to it and press one button
export const breaker = b => s => { const a = s.f[0], g = s.f[1], dx = g.x - a.x, dy = g.y - a.y, dz = g.z - a.z, f = len(dx, dz) || 1, near = len(f, dy) < 18; return { x:0, y:0, b:(near ? s.t % 10 < 5 ? b : 0 : s.t % 46 < 4 ? L : 0) | ((dy > 4 || s.boxHit(a.x + dx / f * 2.5, a.y, a.z + dz / f * 2.5)) && s.t % 22 < 12 ? S : 0), world:f > 2 ? [dx / f, dz / f] : null }; };
// monolith: walks up to whatever can be hit and punches it. It sees about half the shots coming, and jumps two beams in three
export const razer = seed => { let n = 0, block = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; return s => {
  n++; const a = s.f[0], g = s.f[1], q = s.cur, dx = g.x - a.x, dy = g.y - a.y, dz = g.z - a.z, d = len(dx, dz) || 1; let b = 0, w = [a.x / 40 - .3, a.z / 40];
  const inc = s.shots.find(h => h.by === 1 && !h.seenBy && len(h.x - a.x, h.y - a.y - 3, h.z - a.z) < 16); if (inc) { inc.seenBy = 1; if (rnd() < .45) block = 14; }
  const m = s.beam; if (m && m.t > 55 && m.go < 6.28) { const u = m.a - Math.atan2(a.z, a.x), e = Math.atan2(Math.sin(u), Math.cos(u)) * -m.dir; if (e > 0 && e < .45) { if (!m.rolled) { m.rolled = 1; m.ok = rnd() < .65; } if (m.ok) b |= S; } else m.rolled = 0; }
  if (block > 0) { block--; return { x:0, y:0, b:b | L }; }
  if (q) { w = around(a, g); const r = len(dx, dz); if (r > 10 && s.boxHit(a.x + w[0] * 3, a.y, a.z + w[1] * 3) && n % 18 < 13) b |= S; if (r > 10 && n % 40 < 4) b |= L; if (d < 13) { if (dy > 3.5 && n % 16 < 5) b |= S; else if (d < 10 && n % 10 < 5) b |= J; } else if (q.core && r < 22 && n % 20 < 12) b |= S; if (a.sync >= 100 && d < 18 && rnd() < .03) b = 7; }
  return { x:0, y:0, b, world:w }; }; };
// the way to something, going round the monolith when it is in between
export const around = (a, g) => { const dx = g.x - a.x, dz = g.z - a.z, m = len(dx, dz) || 1, near = Math.max(0, Math.min(m, -(a.x * dx + a.z * dz) / m)), px = a.x + dx / m * near, pz = a.z + dz / m * near; if (near < m - 9 && len(px, pz) < 13 && a.y < 14) { const r = len(a.x, a.z) || 1, side = Math.sign(a.x * dz - a.z * dx) || 1, out = r < 14 ? .6 : 0; return [-a.z / r * side + a.x / r * out, a.x / r * side + a.z / r * out]; } return [dx / m, dz / m]; };
// plays a stage to its end and says how it went
export const attempt = (s, bot) => { let n = 0, low = 1e9, hit = null; while (s.phase === 'intro') s.tick([null]); while (s.phase === 'fight' && n++ < 20000) { s.tick([bot(s)]); low = Math.min(low, s.clock ?? 0); } return { won:s.phase === 'clear', secs:n / 60, low:low / 60, left:(s.clock ?? 0) / 60, s }; };

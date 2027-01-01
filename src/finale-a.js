// The round-ending supers of TEMPO, SEVER, TIMBER and ECHO. See shows.js for the contract.
// Clock: B counts sim frames like T, but keeps running through the short freezes a falling tower causes, so it never leaves the music. Beats: 18 42 66 90 114 138 162. Sixteenths: every 6.
import { fanMesh } from './cast-a.js';
const len = Math.hypot, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, TAU = Math.PI * 2;
const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); }, ramp = (B, a, b) => clamp((B - a) / (b - a)), glide = (B, a, b) => ease(ramp(B, a, b)), over = u => { u = clamp(u) - 1; return 1 + u * u * (2.7 * u + 1.7); };
const N = 4, C = 2.5, EDGE = 78, MEM = new WeakMap(), mem = n => { let m = MEM.get(n); if (!m) MEM.set(n, m = {}); return m; }; // MEM is for the view only: nothing in it reaches the fight
const beat = (sim, n) => sim.t - (n.b0 ?? sim.t - n.t);
// start of every tick: B, and on(x) which is true exactly once, when B reaches x. last is the frame before the common last blow
const clock = (sim, n, T) => { n.b0 ??= sim.t - T; const B = sim.t - n.b0, p = n.pb ?? B - 1; n.pb = B; return { B, on:(...l) => l.some(x => p < x && B >= x), last:T >= 155 && sim.t % 24 === 23 }; };
const stand = (f, x, y, z, fx, fz, ground = true) => { f.vx = x - f.x; f.vy = y - f.y; f.vz = z - f.z; f.x = x; f.y = y; f.z = z; const l = len(fx, fz) || 1; f.fx = fx / l; f.fz = fz / l; f.ground = ground; };
const inside = (x, z) => { const r = len(x, z), k = r > EDGE ? EDGE / r : 1; return [x * k, z * k]; };
// ---- the clearest straight line through the city that passes over the victim: they are staged along it, so cameras on it see both. Returns a direction from the victim toward the winner
function aisle(sim, n, f, front, back) {
  const [gx, gz] = n.g; let best = [1, 0], bs = -1e9;
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, dx = Math.cos(a), dz = Math.sin(a); let s = dx * (f.x - gx) + dz * (f.z - gz) > 0 ? .8 : 0; for (let r = 4; r <= front; r += 2.5) { const x = gx + dx * r, z = gz + dz * r; if (len(x, z) > EDGE + 4) s -= 1.5; else if (sim.cellAt(x, 3, z)) s -= r < 16 ? 3 : 1.6; } for (let r = 4; r <= back; r += 2.5) { const x = gx - dx * r, z = gz - dz * r; if (len(x, z) > EDGE + 4) s -= .8; else if (sim.cellAt(x, 3, z)) s -= 1; } if (s > bs) { bs = s; best = [dx, dz]; } }
  return best;
}
const near = (sim, n, R, min = 3) => [...sim.towers.values()].filter(t => len(t.x - n.g[0], t.z - n.g[1]) < R && t.h >= min && t.cells.reduce((a, b) => a + b, 0) > 10);
// ---- real slices. The fight only knows cubes, so a sliced building is taken out of it (hush) and drawn by the view as pieces cut by true planes. settle() gives back the cubes below every cut and lets the rest fly as rubble
const keep = (t, j0) => ({ id:t.id, x:t.x, z:t.z, h:t.h, j0, cells:Uint8Array.from(t.cells) });
const hush = (sim, b) => { const t = sim.towers.get(b.id); if (!t) return; for (let q = b.j0 * N * N; q < t.cells.length; q++) t.cells[q] = 0; t.ver++; t.weak = -1; };
const spot = (b, i, j, k) => [b.x + (i + .5 - N / 2) * C, (j + .5) * C, b.z + (k + .5 - N / 2) * C];
const cellsOf = b => { const l = []; for (let j = b.j0; j < b.h; j++) for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) if (b.cells[(j * N + k) * N + i]) l.push([i, j, k]); return l; };
function settle(sim, blocks, planes, move = (p => p), most = 420) {
  const rub = []; for (const b of blocks) { const t = sim.towers.get(b.id); for (const [i, j, k] of cellsOf(b)) { const p = spot(b, i, j, k); if (t && planes(b).every(([a, d]) => a[0] * p[0] + a[1] * p[1] + a[2] * p[2] < d - .9)) t.cells[(j * N + k) * N + i] = 1; else rub.push(move(p, b)); } if (t) { t.ver++; t.weak = -1; } }
  const st = Math.max(1, rub.length / most), out = []; for (let i = 0; i < rub.length; i += st) out.push(rub[i | 0]); if (out.length) sim.emit('cells', { cells:out, vx:0, vy:.1, vz:0 });
}
// ---- the view side of it: geometry clipping
const DIR = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]], dt = (a, p) => a[0] * p[0] + a[1] * p[1] + a[2] * p[2], lerp3 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], unit = a => { const l = len(...a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function skin(b) { // faces and edges of a building made of cells, the same rules as the city itself
  const has = (i, j, k) => i >= 0 && k >= 0 && i < N && k < N && j >= b.j0 && j < b.h && b.cells[(j * N + k) * N + i] === 1, o = { wall:[], inner:[], thin:[], mid:[], hot:[] }, seen = new Set(), at = c => [b.x + (c[0] - N / 2) * C, c[1] * C, b.z + (c[2] - N / 2) * C], cells = cellsOf(b);
  for (const [i, j, k] of cells) for (const D of DIR) { const q = [i + D[0], j + D[1], k + D[2]]; if (has(...q)) continue; const broken = q[0] >= 0 && q[0] < N && q[1] >= 0 && q[1] < b.h && q[2] >= 0 && q[2] < N, ax = D.findIndex(Boolean), u = (ax + 1) % 3, w = (ax + 2) % 3, c0 = [i, j, k]; if (D[ax] > 0) c0[ax]++; const cs = [[0,0],[1,0],[1,1],[0,1]].map(([a, c]) => { const e = [...c0]; e[u] += a; e[w] += c; return e; });
    (broken ? o.inner : o.wall).push(cs.map(at)); for (let e = 0; e < 4; e++) { const a = cs[e], c = cs[(e + 1) % 4], M = a.map((v, d) => (v + c[d]) / 2), key = M.join() + (broken ? 'h' : ''); if (seen.has(key)) continue; seen.add(key); const rim = [0, 1, 2].filter(d => M[d] === 0 || M[d] === [N, b.h, N][d]).length > 1; (broken ? o.hot : rim ? o.mid : o.thin).push([at(a), at(c)]); } }
  return { ...o, has, cells, b };
}
const trim = (poly, [a, d], L) => { const r = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], u = dt(a, p.p) - d, v = dt(a, q.p) - d; if (u <= 1e-6) r.push(p); if (u <= 1e-6 ? v > 1e-6 : v < -1e-6) r.push({ p:lerp3(p.p, q.p, u / (u - v)), e:u <= 1e-6 ? L : p.e }); }); return r; }; // keeps the side a.p <= d and remembers which cut made each edge
function face(s, [a, d], rest, tri, edge) { // the cut surface where a plane goes through the building, cell by cell
  const X = unit(cross(a, Math.abs(a[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), Z = cross(X, a), r = (Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2])) * C / 2;
  for (const [i, j, k] of s.cells) { const c = spot(s.b, i, j, k), g = dt(a, c) - d; if (Math.abs(g) >= r) continue; let near = rest; if (rest.length) { near = []; let gone = false; for (const h of rest) { const q = h[0], v = dt(q, c) - h[1], R = (Math.abs(q[0]) + Math.abs(q[1]) + Math.abs(q[2])) * C / 2; if (v >= R) { gone = true; break; } if (v > -R) near.push(h); } if (gone) continue; } const m = c.map((v, n) => v - a[n] * g); let poly = [[-3,-3],[3,-3],[3,3],[-3,3]].map(([u, v]) => ({ p:m.map((q, n) => q + X[n] * u + Z[n] * v), e:-1 }));
    DIR.forEach((D, n) => { if (poly.length) poly = trim(poly, [D, dt(D, c) + C / 2], n); }); for (const h of near) if (poly.length) poly = trim(poly, h, 9); if (poly.length < 3) continue;
    if (tri) for (let n = 1; n < poly.length - 1; n++) tri.push(...poly[0].p, ...poly[n].p, ...poly[n + 1].p); poly.forEach((p, n) => { if (p.e >= 0 && p.e < 6) { const D = DIR[p.e]; if (s.has(i + D[0], j + D[1], k + D[2])) return; } const q = poly[(n + 1) % poly.length].p; edge.push(...p.p, ...q); }); }
}
function piece(s, half, o = { wall:[], inner:[], thin:[], mid:[], hot:[] }) { // the part of a building on the kept side of every plane in `half`
  for (const k of ['wall', 'inner']) for (const q of s[k]) { let cut = false, gone = false; for (const [a, d] of half) { let i = 0; for (const v of q) if (dt(a, v) - d > 1e-6) i++; if (i === q.length) { gone = true; break; } if (i) cut = true; } if (gone) continue; if (!cut) { const [a, b, c, d] = q; o[k].push(...a, ...b, ...c, ...a, ...c, ...d); continue; } let p = q.map(v => ({ p:v, e:0 })); for (const h of half) if (p.length) p = trim(p, h, 0); for (let i = 1; i < p.length - 1; i++) o[k].push(...p[0].p, ...p[i].p, ...p[i + 1].p); }
  for (const k of ['thin', 'mid', 'hot']) out: for (const [A, B] of s[k]) { let a = A, b = B; for (const [n, d] of half) { const u = dt(n, a) - d, v = dt(n, b) - d; if (u > -1e-6 && v > -1e-6) continue out; if (u > 0) a = lerp3(a, b, u / (u - v)); else if (v > 0) b = lerp3(b, a, v / (v - u)); } o[k].push(...a, ...b); }
  half.forEach((h, i) => face(s, h, half.filter((_, j) => j !== i), o.inner, o.hot)); return o;
}
const neg = ([a, d]) => [a.map(v => -v), -d], KEYS = ['wall', 'inner', 'thin', 'mid', 'hot'];
// Whole city against a list of planes. Pieces that lie on the same sides of every plane move together, so they share one mesh: that keeps it at a few dozen draw calls. A generator, so it can be built a few milliseconds at a time before it is needed
function* carveCity(blocks, planes) {
  const sets = new Map(); for (const b of blocks) { const s = skin(b), r = N * C / 2, lo = b.j0 * C, hi = b.h * C, side = ([a, d]) => { let mi = 1e9, ma = -1e9; for (const x of [-r, r]) for (const z of [-r, r]) for (const y of [lo, hi]) { const g = a[0] * (b.x + x) + a[1] * y + a[2] * (b.z + z) - d; mi = Math.min(mi, g); ma = Math.max(ma, g); } return mi > -.05 ? 1 : ma < .05 ? 0 : 2; };
    let parts = [{ half:[], key:'' }]; for (const P of planes) { const w = side(P); parts = parts.flatMap(q => w < 2 ? [{ half:q.half, key:q.key + w }] : [{ half:[...q.half, P], key:q.key + 0 }, { half:[...q.half, neg(P)], key:q.key + 1 }]); }
    for (const q of parts) { let o = sets.get(q.key); if (!o) sets.set(q.key, o = { wall:[], inner:[], thin:[], mid:[], hot:[] }); piece(s, q.half, o); yield; } }
  for (const [k, o] of sets) if (!o.wall.length && !o.inner.length) sets.delete(k); return sets;
}
const work = (m, make, now) => { m.gen ??= make(); const t0 = performance.now(); while (!m.done && (now || performance.now() - t0 < 2)) { const r = m.gen.next(); if (r.done) { m.done = r.value ?? 1; } } return m.done; };
const wipe = (view, g) => { while (g.children.length) view.free(g.children[0]); };
// ---- small visual tools
const light = (k, col, o = 1) => new k.T3.MeshBasicMaterial({ color:col, transparent:true, opacity:o, blending:2, depthWrite:false, side:2, fog:false });
const show = (m, col, o) => { m.material.color.set(col); m.material.opacity = o; m.visible = o > .004; };
const fat = (view, k, pts, col, width) => { const S = k.fig.m.pelvis.children[0], g = new S.geometry.constructor(), m = new view.mMid.constructor({ color:col, linewidth:width, fog:false, transparent:true, blending:2, depthWrite:false, resolution:view.res }); g.setPositions(pts); const l = new S.constructor(g, m); l.frustumCulled = false; return l; };
const bar = (k, m, a, b, r) => { const d = b.clone().sub(a), l = d.length() || .01; m.position.copy(a).add(b).multiplyScalar(.5); m.scale.set(r, l, r); m.quaternion.setFromUnitVectors(k.V(0, 1, 0), d.divideScalar(l)); };
const beam = (k, col) => { const m = new k.T3.Mesh(new k.T3.CylinderGeometry(1, 1, 1, 6, 1, true), light(k, col)); m.frustumCulled = false; return m; };
// a camera seat: takes the first of a few places with a clear view and stays there until the next cut
const solid = (n, x, y, z) => n.b?.id === undefined && (n.b ?? []).some?.(b => Math.abs(x - b.x) < 6.2 && Math.abs(z - b.z) < 6.2 && y < b.h * C + 3), veiled = (n, p, q) => { for (let i = 1; i < 24; i++) if (solid(n, p.x + (q.x - p.x) * i / 24, p.y + (q.y - p.y) * i / 24, p.z + (q.z - p.z) * i / 24)) return true; return false; }; // buildings a finale has taken over
const seat = (sim, n, id, spots, looks) => { const m = mem(n); m.seat ??= {}; if (m.seat[id] == null) { let b = 1e9; spots.forEach((p, i) => { let c = i * .3; if (sim.cellAt(p.x, p.y, p.z) || solid(n, p.x, p.y, p.z)) c += 6; if (len(p.x, p.z) > 90) c += 4; for (const q of looks) if (sim.blocked(p.x, p.y, p.z, q.x, q.y, q.z) || veiled(n, p, q)) c += 1.5; if (c < b) { b = c; m.seat[id] = i; } }); } return m.seat[id]; };
const flat = (v, d, q, y) => v.clone().addScaledVector(d, q).setY(v.y + y);

// ================================================================ TEMPO: she dances, the fans multiply, the city goes up in slices, and all of it falls when they snap shut
const FANS = 16, fanCount = B => B < 42 ? 0 : B < 54 ? 1 : B < 60 ? 2 : B < 66 ? 4 : B < 78 ? 8 : FANS;
const stageR = B => B < 78 ? mix(9, 15, glide(B, 42, 78)) : B < 114 ? mix(15, 27, glide(B, 78, 102)) : mix(27, 4.6, glide(B, 114, 132)), stageY = B => B < 78 ? 2.6 : B < 114 ? 3 + 13 * glide(B, 80, 114) : mix(16, 9, glide(B, 114, 130));
const discs = b => Array.from(Array(Math.min(4, Math.max(2, Math.round((b.h - 1) / 2.4)))).keys(), (_, i) => i).map((_, i, l) => { const q = i * 2.3 + b.x, a = unit([Math.sin(q) * .16, 1, Math.cos(q) * .16]), y = C * (1.6 + (b.h - 1.6) * i / l.length); return [a, a[0] * b.x + a[1] * y + a[2] * b.z]; });
const tempoMove = (b, i, B) => { const t = B - b.at; if (t < 0) return null; const u = 1 - Math.exp(-t / 16), up = (1.1 + i * 1.5) * u, dir = i * 2.4 + b.x, fall = Math.max(0, B - 157); return { y:up + (i + 1) * .35 * Math.sin(t * .09 + i) * u - fall * fall * .16, x:Math.cos(dir) * 1.7 * u, z:Math.sin(dir) * 1.7 * u, r:(i % 2 ? 1 : -1) * (.16 + .1 * i) * u + (B < 156 ? t * .006 * (i % 2 ? 1 : -1) : 0) }; };
const TEMPO = {
  place(sim, n, f) { const d = n.d = aisle(sim, n, f, 32, 14); return [n.g[0] + d[0] * 10, 0, n.g[1] + d[1] * 10]; },
  tick(sim, n, f, o, T, k) {
    const { B, on, last } = clock(sim, n, T), { gx, gz } = k, [dx, dz] = n.d, gy = sim.groundH(gx, gz); f.fansOut = B < 42 ? 0 : B < 54 ? 1 : B < 150 ? 3 : 0;
    if (!n.b) n.b = near(sim, n, 40).map(t => ({ ...keep(t, 1), a:(Math.atan2(t.z - gz, t.x - gx) + TAU) % TAU, d:len(t.x - gx, t.z - gz) })).sort((a, b) => a.d - b.d).slice(0, 9).sort((a, b) => a.a - b.a).map((b, i, l) => ({ ...b, at:84 + Math.floor(i * 6 / l.length) * 6 }));
    if (B < 66) { // a bow in the spotlight, then one fan after the other
      stand(f, n.a[0], sim.groundH(n.a[0], n.a[2]), n.a[2], -dx, -dz); k.pose(B < 34 ? 'ready' : B < 42 ? 'fling1w' : B < 48 ? 'fling1h' : B < 54 ? 'fling2w' : B < 60 ? 'fling2h' : 'launchw', .35); k.foePose(B < 48 ? 'down' : 'stagger', .12);
      if (on(24)) k.fx('spot'); if (on(42, 54)) { k.fx('throw'); k.hit(); } if (on(60)) k.fx('split', { n:4 });
    } else if (B < 138) { // up onto the point of the storm, turning faster and faster
      const u = ramp(B, 66, 132), v = glide(B, 66, 80); n.ang = (n.ang ?? Math.atan2(-dz, -dx)) + .16 + u * .56; stand(f, mix(n.a[0], gx, v), mix(0, gy + 13 + u * 2.5, v) + Math.sin(v * Math.PI) * 4, mix(n.a[2], gz, v), Math.cos(n.ang), Math.sin(n.ang), false); f.vx = f.vz = 0; f.vy = .05; k.pose(B < 74 ? 'rise' : 'spin', .3);
      const h = glide(B, 78, 114); o.y = gy + h * 7.2 + Math.sin(B * .12) * .3 * h; k.foePose(B < 78 ? 'stagger' : 'hurled', .12); const q = Math.max(0, B - 80) * .07 * h; o.fx = Math.cos(q + 1); o.fz = Math.sin(q + 1);
      if (on(66, 78)) { k.fx('split', { n:B < 72 ? 8 : 16 }); k.hit(); } for (const b of n.b) if (on(b.at)) { hush(sim, b); b.cut = 1; k.fx('slice', { x:b.x, y:Math.min(b.h * C, 12), z:b.z }); if (!n.ht || n.ht !== b.at) { n.ht = b.at; k.hit(); } }
      if (on(120, 123, 126, 129, 132, 135)) { if (B % 6 === 0) k.hit(); k.fx('close', { x:gx, y:o.y + 3, z:gz }); } if (on(114)) k.fx('gather', { x:gx, y:o.y + 3, z:gz });
    } else { // she steps out of it and lands facing you, on one point. The fans come home, and close
      const v = glide(B, 138, 150), px = gx + dx * 13, pz = gz + dz * 13; stand(f, mix(gx, px, v), mix(gy + 15.5, sim.groundH(px, pz), v * v) + Math.sin(v * Math.PI) * 2, mix(gz, pz, v), dx, dz, B >= 149); k.pose(B < 146 ? 'fall' : B < 156 ? 'curtain' : 'curtainh', B < 156 ? .3 : .9); const fall = Math.max(0, B - 157); o.y = Math.max(gy, gy + 7.2 + (B < 156 ? Math.sin(B * .12) * .3 : 0) - fall * fall * .3); k.foePose('hurled', .2);
      if (on(138, 144)) k.hit(); if (on(150)) k.fx('catch'); if (on(156)) { k.fx('snap'); k.hit(); }
    }
    if (last) settle(sim, n.b.filter(b => b.cut), discs, (p, b) => { const i = discs(b).filter(([a, d]) => dt(a, p) > d).length, m = i ? tempoMove(b, i, B) : null; return m ? [p[0] + m.x, Math.max(1, p[1] + m.y), p[2] + m.z] : p; });
  },
  cam(view, sim, n, k) {
    const { V, G, A, h, s, up } = k, B = beat(sim, n);
    if (B < 66) { const u = ramp(B, 18, 66), S = V(n.a[0], 0, n.a[2]), c = [1, -1].map(q => flat(G, h, 7.5 - u * 2, .5).addScaledVector(s, q * (5 - u * 1.5))), q = seat(sim, n, 't1', c, [S.clone().setY(4)]); return { id:'t1', p:c[q], t:flat(S, h, 1, 4.4 - u * .5), fov:52, roll:q ? -.07 : .07 }; }
    if (B < 90) { const u = ramp(B, 66, 90), c = [1, -1].map(q => flat(G, h, -13, 5 + u * 4).addScaledVector(s, q * 27)), q = seat(sim, n, 't2', c, [G, up(G, 11)]); return { id:'t2', p:c[q], t:up(G, 7), fov:56, roll:q ? .08 : -.08 }; }
    if (B < 114) { const u = ramp(B, 90, 114); return { id:'t3', p:flat(G, h, -4, 58 - u * 12), t:up(G, 4), fov:58, roll:u * .7 }; }
    if (B < 138) { const u = ramp(B, 114, 138), c = [[-20, 13], [-20, -13], [20, 12], [20, -12], [-11, 7], [-11, -7], [11, 6], [11, -6]].map(([a, b]) => flat(G, h, a * (1 - u * .2), 1.2).addScaledVector(s, b)), q = seat(sim, n, 't4', c, [up(G, 5), up(G, 12)]); return { id:'t4', p:c[q], t:up(G, 9.5), fov:60, roll:q % 2 ? -.1 : .1 }; }
    const u = ramp(B, 138, 162); return { id:'t5', p:flat(G, h, -24.5 + u * 1.5, 1.4).addScaledVector(s, 3.4), t:flat(G, h, -8, 6.2 - u * .6).addScaledVector(s, -1.2), fov:58, roll:.04 };
  },
  draw(view, sim, n, k, wire) {
    if (!n.b) return; const { T3, V, G, col, f, o } = k, B = beat(sim, n), m = mem(n), ang = m.ang = (B - 42) * .06 + Math.max(0, B - 66) ** 1.5 * .006, gl = wire ? 0xffffff : col.glow;
    if (B < 70 || B > 146) { const c = k.prop('spot', () => { const g = new T3.ConeGeometry(1, 1, 24, 1, true); g.translate(0, -.5, 0); const q = new T3.Mesh(g, light(k, 0xffffff)); q.renderOrder = 4; return q; }), d = k.prop('pool', () => { const q = new T3.Mesh(new T3.CircleGeometry(1, 40), light(k, 0xffffff)); q.rotation.x = -Math.PI / 2; return q; }), a = B < 70 ? glide(B, 22, 27) * (1 - glide(B, 62, 70)) : glide(B, 148, 151), y = sim.groundH(f.x, f.z); c.position.set(f.x + 5, 42, f.z + 3); c.quaternion.setFromUnitVectors(V(0, -1, 0), V(-5, -42, -3).normalize()); c.scale.set(5.4, 42.6, 5.4); d.position.set(f.x, y + .22, f.z); d.scale.setScalar(5.2); show(c, col.edge, a * .06); show(d, col.edge, a * .22); }
    const count = fanCount(B), R = stageR(B), Y = G.y - 1.2 + stageY(B);
    if (count && B < 151) { const ring = k.prop('fans', () => { return new T3.Group(); });
      if (!ring.children.length) for (let i = 0; i < FANS; i++) { const q = new T3.Group(), src = fanMesh(T3, col); q.add(src); q.scale.setScalar(2); src.rotation.x = -Math.PI / 2; ring.add(q); }
      const home = glide(B, 138, 150); ring.children.forEach((q, i) => { q.visible = i < count; if (!q.visible) return; const since = B < 42 ? 0 : B - (i < 1 ? 42 : i < 2 ? 54 : i < 4 ? 60 : i < 8 ? 66 : 78), par = i < 2 ? i : i < 4 ? i - 2 : i < 8 ? i - 4 : i - 8, slot = j => j * TAU * .3125, a = ang + mix(slot(par), slot(i), i < 2 ? 1 : glide(since, 0, 14)), out = i < 2 ? glide(since, 0, 12) : 1; const wave = Math.sin(a * 3 + B * .05) * (B > 84 ? 1.6 : .7), x = G.x + Math.cos(a) * R, z = G.z + Math.sin(a) * R, y = Y + wave; q.position.set(mix(n.a[0], x, out), mix(4.5, y, out), mix(n.a[2], z, out)); if (home) q.position.lerp(V(f.x, f.y + 4, f.z), home); q.scale.setScalar(mix(2, B > 84 && B < 120 ? 2.9 : 2.1, .8) * (home ? 1 - home * .55 : 1)); q.rotation.set(.25 * Math.sin(a), -a + B * .5 * (i % 2 ? 1 : -1), .3 * Math.cos(a)); });
      for (let i = 0; i < 3; i++) { const q = k.prop('hoop' + i, () => { const r = new T3.Mesh(new T3.RingGeometry(.955 - i * .03, 1 - i * .03, 72), light(k, 0xffffff)); r.rotation.x = -Math.PI / 2; return r; }); q.position.set(G.x, Y + (i - 1) * .5, G.z); q.scale.setScalar(R); q.rotation.y = Math.sin(B * .1 + i) * .05; show(q, i === 1 ? 0xffffff : gl, (.12 + .3 * ramp(B, 60, 114)) * (1 - home) * (i === 1 ? .8 : 1)); } }
    if (B > 100 && B < 158) { const q = k.prop('column', () => { const g = new T3.CylinderGeometry(1, .82, 1, 12, 1, true); g.translate(0, .5, 0); return new T3.Mesh(g, light(k, 0xffffff)); }), a = glide(B, 114, 130) * (1 - glide(B, 154, 158)); q.position.copy(G).setY(G.y - 1); q.scale.set(4.6, 40, 4.6); q.rotation.y = B * .2; show(q, gl, a * .16); }
    // buildings: pieces are made a little at a time before their cue
    m.sets ??= n.b.map(() => null); const city = k.prop('city', () => new T3.Group()); if (city.userData.n !== n) { wipe(view, city); city.userData.n = n; } const t0 = performance.now();
    n.b.forEach((b, i) => { if (m.sets[i] || !(b.cut || B > 26 && performance.now() - t0 < 2)) return; const P = discs(b), s = skin(b); m.sets[i] = [...P, null].map((p, j) => { const g = new T3.Group(), q = view.block(piece(s, [...(j ? [neg(P[j - 1])] : []), ...(p ? [p] : [])].map(([a, d]) => [a, d - dt(a, [b.x, 0, b.z])]).length ? [...(j ? [neg(P[j - 1])] : []), ...(p ? [p] : [])] : [])); q.position.set(-b.x, 0, -b.z); g.add(q); g.position.set(b.x, 0, b.z); g.visible = false; city.add(g); return g; }); });
    n.b.forEach((b, i) => m.sets[i]?.forEach((g, j) => { g.visible = !!b.cut; const q = j ? tempoMove(b, j, B) : null; if (q) { g.position.set(b.x + q.x, q.y, b.z + q.z); g.rotation.y = q.r; } }));
  },
  event(view, e, sim, { R }) {
    const c = view.who(sim, e.by).glow, r = (...a) => view.ring(...a), { x, y, z } = e;
    switch (e.id) { case 'spot': r(x, .4, z, 9, 0xffffff, [0, 1, 0], 26); break;
      case 'throw': r(x, y, z, 9, c, null, 20); view.star(x, y + 2.6, z, 1.2); view.sparks(x, y, z, 26, .9, c); view.shake = 7; break;
      case 'split': r(e.x, e.y, e.z, 9 + e.n * .7, c, [0, 1, 0], 24); r(e.x, e.y, e.z, 5 + e.n * .4, 0xffffff, [0, 1, 0], 18); view.sparks(x, y, z, 20 + e.n * 3, 1.2, c, null, 24); view.shake = 6; break;
      case 'slice': r(x, y, z, 15, c, [.1, 1, .1], 26); r(x, y + 5, z, 12, 0xffffff, [-.1, 1, .1], 20); for (let i = 0; i < 26; i++) { const a = R(0, 6.28); view.sparks(x + Math.cos(a) * 6, y + R(-6, 8), z + Math.sin(a) * 6, 1, .8, i % 2 ? 0xffa63d : c, [-Math.sin(a), .2, Math.cos(a)], 24); } for (let i = 0; i < 9; i++) view.chunk(x + R(-5, 5), y + R(-5, 8), z + R(-5, 5), R(-.2, .2), R(.1, .5), R(-.2, .2), R(.4, 1.3), 110); view.shake = Math.max(view.shake, 9); break;
      case 'gather': r(x, y, z, 34, c, [0, 1, 0], 24); r(x, y, z, 24, 0xffffff, [0, 1, 0], 20); break;
      case 'close': view.star(x + R(-2, 2), y + R(-2, 2), z + R(-2, 2), 2.2); r(x, y + R(-3, 3), z, 8, c, [R(-.4, .4), 1, R(-.4, .4)], 14); view.sparks(x, y, z, 18, 1.4, c, null, 18); view.shake = Math.max(view.shake, 10); break;
      case 'catch': r(x, y, z, 8, c, null, 16); break; case 'snap': r(x, y, z, 14, 0xffffff, null, 14); r(x, .4, z, 22, c, [0, 1, 0], 20); view.sparks(x, y + 2, z, 40, 1.2, 0xffffff); view.shake = 12; break; }
  },
  sound(m, e, t, X) {
    const hz = v => 440 * 2 ** ((v - 69) / 12);
    switch (e.id) { case 'spot': m.osc(t, 'square', 180, 60, .05, .4, X, 1600); m.hiss(t, 'highpass', 5000, .25, .06, X); break; case 'throw': m.hiss(t, 'bandpass', 2600, .22, .5, X); m.osc(t, 'triangle', 700, 1700, .16, .16, X); break;
      case 'split': for (let i = 0; i < 4; i++) m.bell(t + i * .05, 76 + [0, 3, 7, 12][i] + (e.n > 6 ? 12 : 0), .4, .07, X); m.hiss(t, 'bandpass', 3400, .3, .25, X); break; case 'slice': m.hiss(t, 'highpass', 3600, .16, .5, X); m.osc(t, 'sawtooth', hz(88), hz(76), .18, .1, X, 6000); m.osc(t, 'sine', 120, 40, .3, .5, X); break;
      case 'gather': m.hiss(t, 'bandpass', 700, .9, .6, X); m.osc(t, 'sawtooth', 90, 760, .95, .12, X, 3000); break; case 'close': m.hiss(t, 'bandpass', 4200, .06, .4, X); break; case 'catch': m.hiss(t, 'bandpass', 2000, .1, .4, X); break;
      case 'snap': m.hiss(t, 'highpass', 2400, .05, 1, X); m.osc(t, 'square', 1500, 190, .06, .5, X, 6000); m.osc(t + .045, 'square', 1200, 160, .05, .35, X, 5000); break; }
  },
};

// ================================================================ SEVER: a slow walk, one draw, nothing. He puts the sword away on the beat, and then the whole district finds out
const CUTS = 7, cutAt = i => 96 + i * 6;
function severPlanes(n) { const [dx, dz] = n.d, [gx, gz] = n.g, sx = -dz, sz = dx, P = (a, b, y, up, sl) => { const q = unit([dx * a + sx * b, up, dz * a + sz * b]), p = [gx, y, gz]; return [q, dt(q, p), sl]; }; // tilt along the street, tilt across it, height over the victim
  return [P(.08, .3, 9, 1), P(-.1, -.42, 13, 1), P(.35, .06, 17, 1), P(-.06, .62, 6, 1), P(.2, -.16, 21.5, 1), P(.25, 1, 20, .42), P(-.3, -1, 24, .36)]; }
const slideOf = ([a], i, B) => { const t = Math.max(0, B - 138 - i * 1.2) / 24, s = Math.pow(t, 1.7) * (a[1] > .7 ? 8.5 : 6.5), q = a[1] > .7 ? unit([a[1] * a[0], a[1] * a[1] - 1, a[1] * a[2]]) : [a[0] * .55, -.32, a[2] * .55]; return q.map(v => v * s); };
const SEVER = {
  place(sim, n, f) { n.d = aisle(sim, n, f, 26, 30); return [n.g[0] + n.d[0] * 16, 0, n.g[1] + n.d[1] * 16]; },
  tick(sim, n, f, o, T, k) {
    const { B, on, last } = clock(sim, n, T), { gx, gz } = k, [dx, dz] = n.d, gy = sim.groundH(gx, gz), at = (r, side = 0) => [gx + dx * r - dz * side, gz + dz * r + dx * side];
    if (!n.b) { n.b = near(sim, n, 96).map(t => keep(t, 0)); n.pl = severPlanes(n); }
    if (B < 64) { const r = 16 - (B - 18) * .235, [x, z] = at(r, 0); stand(f, x, sim.groundH(x, z), z, -dx, -dz); k.pose(['walk1', 'walk2', 'walk3', 'walk4'][Math.floor((B - 18) / 6) % 4], .2); if (on(24, 36, 48, 60)) k.fx('step', { y:f.y }); }
    else { const [x, z] = at(B < 66 ? 5.2 : -9.5 - .7 * (1 - Math.exp(-(B - 66) / 5)), 0); if (on(66)) { f.x = x; f.z = z; k.fx('draw', { x:gx, y:gy + 2.9, z:gz, dx, dz }); k.hit(); } stand(f, x, sim.groundH(x, z), z, -dx, -dz); n.ribbon = B >= 66 && B < 74 ? 1 : 0; k.pose(B < 66 ? 'sheathe' : B < 78 ? 'draw' : B < 90 ? 'sheath1' : 'rest', B < 66 ? .7 : B < 70 ? 1 : B < 78 ? .2 : B < 90 ? .16 : .55); }
    // the victim gets up, takes the cut, and cannot work out what happened
    k.foePose(B < 40 ? 'down' : B < 66 ? 'stagger' : B < 96 ? 'idle' : B < 138 ? 'hit' : 'hurled', B < 66 ? .1 : .16); o.ground = true; if (B >= 40) { o.fx = dx; o.fz = dz; if (B > 74 && B < 96) { o.fx = dx + -dz * Math.sin((B - 74) * .3) * .8; o.fz = dz + dx * Math.sin((B - 74) * .3) * .8; } } o.vx = o.vz = 0;
    if (on(90)) { k.fx('click'); } for (let i = 0; i < CUTS; i++) if (on(cutAt(i))) { k.fx('line', { n:i, x:gx, y:gy + 3, z:gz }); k.hit(); }
    if (on(138)) { for (const b of n.b) { hush(sim, b); b.cut = 1; } k.fx('open', { x:gx, y:gy + 4, z:gz }); } if (on(138, 144, 150, 156)) k.hit(); if (B > 138) o.y = gy + Math.sin(ramp(B, 138, 168) * Math.PI) * 5;
    if (last) settle(sim, n.b, () => n.pl, p => { const q = [...p]; n.pl.forEach((P, i) => { if (dt(P[0], p) > P[1]) slideOf(P, i, B).forEach((v, a) => q[a] += v); }); q[1] = Math.max(1, q[1]); return q; }, 460);
  },
  cam(view, sim, n, k) {
    const { V, G, A, h, s, up } = k, B = beat(sim, n);
    if (B < 66) { const u = ramp(B, 18, 66), M = flat(G, h, -6 + u * 2.5, 2.9), c = [1, -1].map(q => M.clone().addScaledVector(s, q * (17 - u * 4)).setY(1.9)), q = seat(sim, n, 's1', c, [G, flat(G, h, -12, 3)]); return { id:'s1', p:c[q], t:M, fov:46, roll:0 }; }
    if (B < 96) { const u = ramp(B, 66, 96), c = [1, -1].map(q => flat(G, h, 26 - u * 2, .9).addScaledVector(s, q * (6.4 - u))), q = seat(sim, n, 's2', c, [A, G]); return { id:'s2', p:c[q], t:flat(G, h, 7, 3.4), fov:46, roll:0 }; }
    if (B < 138) { const u = ramp(B, 96, 138), c = [[31, 10, 6], [31, 10, -6], [33, 12, 0], [28, 24, 9]].map(([a, y, b]) => flat(G, h, a + u * 3, y + u * 3).addScaledVector(s, b)), q = seat(sim, n, 's3', c, [G, A]); return { id:'s3', p:c[q], t:up(G, 7), fov:62, roll:-.05 + u * .1 }; }
    if (B < 150) { const u = ramp(B, 138, 150), c = [[26, 34, 15], [26, 34, -15], [-22, 34, 15], [-22, 34, -15]].map(([a, y, b]) => flat(G, h, a, y - u * 4).addScaledVector(s, b)), q = seat(sim, n, 's4', c, [G, A]); return { id:'s4', p:c[q], t:up(G, 3), fov:62, roll:.08 }; }
    const u = ramp(B, 150, 162), c = [1, -1, .3].map(q => flat(G, h, 25 - u * 1.5, .7).addScaledVector(s, q * 4.4)), q = seat(sim, n, 's5', c, [A, G]); return { id:'s5', p:c[q], t:flat(G, h, 4, 7.4), fov:66, roll:0 }; // he has not even turned round
  },
  draw(view, sim, n, k, wire) {
    if (!n.b) return; const { T3, V, G, col } = k, B = beat(sim, n), m = mem(n), gl = wire ? 0xffffff : col.glow;
    const first = B - 66; if (first >= 0 && first < 26) { const q = k.prop('one', () => beam(k, 0xffffff)), a = V(...[n.d[0] * 60, 0, n.d[1] * 60]); bar(k, q, G.clone().add(a).setY(G.y + 2.2), G.clone().sub(a).setY(G.y + 1.6), .32 * (1 - first / 26) ** 2 + .015); show(q, 0xffffff, 1 - first / 28); }
    const city = k.prop('city', () => new T3.Group()), lines = k.prop('lines', () => new T3.Group()); if (city.userData.n !== n) { wipe(view, city); for (const q of [...lines.children]) { view.free(q); q.material.dispose(); } city.userData.n = n; }
    if (B > 24) work(m, function* () { const all = []; for (const b of n.b) { all.push(skin(b)); yield; } for (const [i, P] of n.pl.entries()) { const e = []; for (const s of all) { face(s, P, [], null, e); if (all.indexOf(s) % 6 === 5) yield; } m.edges ??= []; m.edges[i] = e; const l = fat(view, k, e.length ? e : [0,-9,0,0,-9,0], 0xffffff, 3); l.visible = false; lines.add(l); yield; } const sets = yield* carveCity(n.b, n.pl); m.groups = []; for (const [key, d] of sets) { const g = view.block(d); g.visible = false; city.add(g); m.groups.push([key, g]); yield; } }, B >= 138);
    lines.children.forEach((l, i) => { const t = B - cutAt(i); l.visible = t >= 0 && B < 146; if (!l.visible) return; l.material.resolution.copy(view.res); const p = B < 138 ? 1 : 1 - (B - 138) / 8; l.material.color.set(t < 4 ? 0xffffff : gl); l.material.linewidth = t < 8 ? 7 - t * .5 : 3; l.material.opacity = p; if (B < 138) l.position.set(0, 0, 0); });
    n.pl.forEach((P, i) => { const t = B - cutAt(i); if (t < 0 || t > 40) return; const w = k.prop('sheet' + i, () => new T3.Mesh(new T3.PlaneGeometry(1, 1), light(k, 0xffffff))), z = V(...P[0]); w.position.copy(G).addScaledVector(z, P[1] - z.dot(G)); w.quaternion.setFromUnitVectors(V(0, 0, 1), z); w.scale.set(170, 170, 1); show(w, gl, t < 10 ? .13 * (1 - t / 10) : 0); });
    if (B >= 138) for (const [key, g] of m.groups ?? []) { g.visible = true; const d = [0, 0, 0]; n.pl.forEach((P, i) => { if (key[i] === '1') slideOf(P, i, B).forEach((v, a) => d[a] += v); }); g.position.set(...d); }
  },
  event(view, e, sim, { R }) {
    const c = view.who(sim, e.by).glow, { x, y, z } = e;
    switch (e.id) { case 'step': view.ring(x, y + .25, z, 4.5, c, [0, 1, 0], 22); break; case 'draw': view.star(x, y, z, 4.2); view.sparks(x, y, z, 30, 1.6, 0xffffff, [-e.dx * 1.4, 0, -e.dz * 1.4], 18); view.shake = 5; break;
      case 'click': view.ring(x, y, z, 6, 0xffffff, null, 16); view.ring(x, y - 2.6, z, 60, c, [0, 1, 0], 48); break;
      case 'line': view.sparks(x, y, z, 16, 1.4, c, null, 16); view.shake = 3 + e.n; break;
      case 'open': view.shake = 22; view.ring(x, y, z, 70, 0xffffff, [0, 1, 0], 34); view.ring(x, y, z, 46, c, [0, 1, 0], 30); for (const t of sim.fin.b) for (let i = 0; i < 3; i++) view.sparks(t.x + R(-5, 5), R(4, t.h * 2.5), t.z + R(-5, 5), 3, .7, i ? 0xffa63d : c, null, 30); break; }
  },
  sound(m, e, t, X) {
    switch (e.id) { case 'step': m.hiss(t, 'lowpass', 420, .07, .35, X); m.osc(t, 'sine', 90, 50, .09, .3, X); break; case 'draw': m.hiss(t, 'highpass', 5200, .5, .55, X); m.osc(t, 'sine', 2600, 3900, .5, .12, X); m.osc(t, 'sine', 5230, 5200, 1.3, .05, X); break;
      case 'click': m.osc(t, 'square', 2300, 900, .025, .5, X, 7000); m.osc(t + .03, 'square', 1500, 420, .04, .45, X, 5000); m.bell(t, 98, 1.4, .1, X); break; case 'line': m.osc(t, 'sine', 3000 + e.n * 260, 2900 + e.n * 260, .35, .12, X); m.hiss(t, 'highpass', 6000, .09, .4, X); break;
      case 'open': m.hiss(t, 'lowpass', 500, 1.1, .9, X); m.osc(t, 'sine', 80, 26, 1, .8, X); for (const f of [2093, 2637, 3136]) m.osc(t, 'sine', f, f * .98, .9, .05, X); break; }
  },
};

// ================================================================ TIMBER: three strokes, the tallest building in reach comes down, he catches it, and uses it
const CHOPS = [42, 66, 90], LAND = 161;
function trunk(n, B) { // where the building is: base centre, angle along the line to the victim (0 lying back over his shoulder, 90 upright, 180 pointing at them), and its turn about its own length
  const b = n.b, [ux, uz] = n.u, L = (b.h - b.j0) * C, y0 = b.j0 * C, rad = Math.PI / 180, wob = CHOPS.reduce((s, c) => s + (B >= c && B < c + 20 ? Math.sin((B - c) * 1.1) * Math.exp(-(B - c) / 6) * 1.6 : 0), 0), tip = B >= 90 ? 0 : (B >= 42) * 1.1 + (B >= 66) * 1.8;
  const P = timberAt(n, B), hand = P.y + 6.9, on = (th, g) => { const c = Math.cos(th), s = Math.sin(th), up = 5 * Math.abs(c), low = th > Math.PI / 2 ? 0 : 0; return { x:P.x - ux * c * -g - ux * low, y:hand + up - s * g, z:P.z - uz * c * -g, th }; };
  if (B < 102) { const th = (90 - tip - wob) * rad; if (B < 90) return { x:b.x, y:y0, z:b.z, th, yaw:0, L }; const v = ramp(B, 90, 102) ** 2, E = on(20 * rad, L * .36), t = mix(90, 20, v) * rad; return { x:mix(b.x, E.x, v), y:mix(y0, E.y, v), z:mix(b.z, E.z, v), th:t, yaw:v, L }; }
  const lift = glide(B, 110, 134), back = glide(B, 138, 149), go = ramp(B, 149, LAND) ** 2.1, end = 180 + Math.atan2(hand - n.gy - .6, n.reach) / rad; let th = 20 + lift * 72 - back * 17; th = mix(th, end, go) + (B < 110 ? Math.sin((B - 102) * .9) * Math.exp(-(B - 102) / 4) * 4 : 0);
  return { ...on(th * rad, L * .36 * (1 - lift)), yaw:1, L };
}
function timberAt(n, B) { const b = n.b, [ux, uz] = n.u, hop = glide(B, 112, 126), step = glide(B, 149, LAND) * n.lunge, x = mix(n.a[0], b.x, hop) + ux * step, z = mix(n.a[2], b.z, hop) + uz * step; return { x, z, y:mix(n.ay, b.j0 * C, hop) + Math.sin(hop * Math.PI) * 1.2 - glide(B, 154, LAND) * (n.lunge > 4 ? b.j0 * C : 0) }; }
const trunkPoint = (n, q, r, w = 0) => { const [ux, uz] = n.u, c = Math.cos(q.th), s = Math.sin(q.th); return [q.x - ux * (c * r + s * w), q.y + s * r - c * w, q.z - uz * (c * r + s * w)]; }; // r along it, w out of its top side
const TIMBER = {
  place(sim, n, f) {
    const [gx, gz] = n.g; let best = null, bs = -1e9; for (const t of near(sim, n, 46, 5)) { const d = len(t.x - gx, t.z - gz), full = t.cells.reduce((a, b) => a + b, 0) / t.cells.length; if (d < 13) continue; const s = t.h * 1.6 * full - Math.abs(d - 23) * .5 - (full < .8 ? 8 : 0); if (s > bs) { bs = s; best = t; } }
    let b; if (best) { b = keep(best, 1); for (let q = N * N; q < 2 * N * N; q++) b.cells[q] = 1; } else { const r = len(gx, gz) || 1, x = gx - gx / r * 24 + (r < 1.1 ? 24 : 0), z = gz - gz / r * 24; b = { id:'', x, z, h:11, j0:1, cells:new Uint8Array(N * N * 11).fill(1), grown:1 }; } // nothing left standing: one more comes up out of the ground for him
    const d = len(gx - b.x, gz - b.z), u = n.u = [(gx - b.x) / d, (gz - b.z) / d], r = 5 / Math.max(Math.abs(u[0]), Math.abs(u[1])) + 3.4; n.b = b; n.dist = d; const L = (b.h - 1) * C; n.lunge = Math.max(0, d - L * .72); n.reach = d - n.lunge; n.gy = 0; n.ay = 0; return [b.x - u[0] * r, 0, b.z - u[1] * r];
  },
  tick(sim, n, f, o, T, k) {
    const { B, on, last } = clock(sim, n, T), { gx, gz } = k, [ux, uz] = n.u, gy = n.gy = sim.groundH(gx, gz), b = n.b; if (!n.set) { n.set = 1; n.ay = sim.groundH(n.a[0], n.a[2]); hush(sim, b); }
    const P = timberAt(n, B); stand(f, P.x, P.y, P.z, ux, uz, B < 110 || B > 125); f.vx = f.vz = 0; n.ribbon = CHOPS.some(c => B >= c - 4 && B < c + 6) ? 1 : 0;
    f.bare = B >= 98 ? 1 : 0; if (B < 98) { const c = CHOPS.findIndex(c => B < c + 9), at = CHOPS[c] ?? 90; k.pose(B < at - 3 ? 'raise' : 'chop', B < at - 3 ? .2 : .75); } else k.pose(B < 112 ? 'heft1' : B < 138 ? 'heft2' : B < 151 ? 'heftw' : 'hefth', B < 112 ? .5 : B < 151 ? .18 : .4);
    const hop = CHOPS.concat(102).reduce((s, c) => s + (B >= c && B < c + 16 ? Math.sin((B - c) / 16 * Math.PI) * 3.4 : 0), 0); o.y = gy + hop; o.fx = -ux; o.fz = -uz; o.ground = hop <= 0; k.foePose(hop > 0 ? 'hurled' : B < 96 ? 'down' : 'stagger', hop > 0 ? .4 : .14); // every stroke bounces them off the floor. Then they look up
    if (on(...CHOPS)) { const e = trunkPoint(n, { ...trunk(n, 0), th:Math.PI / 2 }, 1, 5); k.fx('chop', { n:CHOPS.findLastIndex(c => B >= c), x:e[0], y:3.6, z:e[2], ux, uz }); k.hit(); }
    if (on(48, 72, 96)) k.hit(); if (on(102)) { k.fx('catch', { x:f.x, y:f.y, z:f.z }); k.hit(); n.ay = sim.groundH(n.a[0], n.a[2]); const q = trunk(n, 102); for (let r = 10; r < q.L; r += 5) k.bore(...trunkPoint(n, q, r), 5.4); }
    if (on(126)) k.fx('stump', { x:f.x, y:f.y, z:f.z }); if (on(132, 138, 144, 150)) { k.hit(); k.fx('rain', { x:gx, y:gy + 1, z:gz }); } if (on(138)) k.fx('top', { x:f.x, y:f.y + 7, z:f.z }); if (on(150)) k.fx('swing', { x:f.x, y:f.y + 7, z:f.z });
    if (B > 153) { const q = trunk(n, B); for (let r = 8; r < q.L + 2; r += 4) { const p = trunkPoint(n, q, r); if (p[1] < 34) k.bore(...p, 5.6); } }
    if (last) { const q = trunk(n, B), l = cellsOf(b).map(([i, j, m]) => trunkPoint(n, q, (j - b.j0 + .5) * C, (i - 1.5) * C).map((v, a) => a === 1 ? Math.max(1, v) : v + (a ? ux : -uz) * (m - 1.5) * C)); for (let i = 0; i < l.length; i += 170) sim.emit('cells', { cells:l.slice(i, i + 170), vx:ux * .3, vy:.3, vz:uz * .3 }); }
  },
  cam(view, sim, n, k) {
    const { V, G, s, up } = k, B = beat(sim, n), u3 = V(n.u[0], 0, n.u[1]), sd = V(-n.u[1], 0, n.u[0]), F = V(n.a[0], 0, n.a[2]), TW = V(n.b.x, 0, n.b.z), H = n.b.h * C;
    if (B < 54) { const u = ramp(B, 18, 54), c = [1, -1].map(q => flat(F, u3, -5.5, 1.1).addScaledVector(sd, q * (11 - u * 1.5))), q = seat(sim, n, 'm1', c, [F.clone().setY(4)]); return { id:'m1', p:c[q], t:flat(F, u3, 4, 6.5), fov:66, roll:q ? .13 : -.13 }; }
    if (B < 90) { const u = ramp(B, 54, 90), M = F.clone().lerp(G, .42), c = [1, -1].map(q => M.clone().addScaledVector(sd, q * (28 - u * 2)).setY(2.6)), q = seat(sim, n, 'm2', c, [F.clone().setY(4), G, TW.clone().setY(10)]); return { id:'m2', p:c[q], t:M.setY(7), fov:62, roll:q ? -.05 : .05 }; }
    if (B < 138) { const u = ramp(B, 90, 138), M = F.clone().lerp(TW, .4 + u * .4), c = [1, -1].map(q => M.clone().addScaledVector(sd, q * (22 + u * 11)).addScaledVector(u3, 9).setY(2.4 + u * 2)), q = seat(sim, n, 'm3', c, [F.clone().setY(5), TW.clone().setY(9), TW.clone().setY(20)]); return { id:'m3', p:c[q], t:M.setY(6.5 + u * 9.5), fov:62, roll:0 }; }
    if (B < 150) { const u = ramp(B, 138, 150), c = [1, -1].map(q => flat(G, u3, 11, 1).addScaledVector(sd, q * 6)), q = seat(sim, n, 'm4', c, [G, up(TW, 9)]); return { id:'m4', p:c[q], t:G.clone().lerp(TW, .5).setY(15 - u), fov:72, roll:q ? .1 : -.1 }; }
    const u = ramp(B, 150, 162), M = TW.clone().lerp(G, .5), was = mem(n).seat?.m3 ? -1 : 1, c = [was, -was].map(q => M.clone().addScaledVector(sd, q * (39 - u * 5)).setY(3.5)), q = seat(sim, n, 'm5', c, [F.clone().setY(5), G, M.clone().setY(18)]); return { id:'m5', p:c[q], t:M.setY(14 - u * 4), fov:62, roll:-.08 * u };
  },
  draw(view, sim, n, k, wire) {
    if (!n.set) return; const { T3, V, G } = k, B = beat(sim, n), m = mem(n), g = k.prop('trunk', () => new T3.Group()), b = n.b, q = trunk(n, B), u3 = V(n.u[0], 0, n.u[1]), sd = V(n.u[1], 0, -n.u[0]);
    if (g.userData.n !== n) { wipe(view, g); g.userData.n = n; const s = skin({ ...b, x:0, z:0, cells:b.cells }), d = view.block(piece(s, [])); d.position.y = -b.j0 * C; const w = new T3.Group(); w.add(d); g.add(w); if (!g.userData.mats) { const a = view.mMid.clone(), c = view.mThin.clone(); a.linewidth = 2.4; a.fog = c.fog = false; g.userData.mats = [a, c]; } for (const q of d.children) if (q.material === view.mMid) q.material = g.userData.mats[0]; else if (q.material === view.mThin) q.material = g.userData.mats[1]; }
    { const [a, c] = g.userData.mats, u = glide(B, 90, 132); a.resolution.copy(view.res); a.color.copy(view.mMid.color).lerp(new T3.Color(wire ? 0xffffff : k.col.glow), u); c.color.copy(view.mThin.color).lerp(new T3.Color(wire ? 0xffffff : k.col.dark), u); } // it warms up in his hands, so the eye never loses it
    if (B > 150) { const w = k.prop('sweep', () => { const g = new T3.BufferGeometry(), ix = []; for (let i = 0; i < 20; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(126), 3)); g.setAttribute('color', new T3.BufferAttribute(new Float32Array(126), 3)); const m = new T3.Mesh(g, light(k, 0xffffff)); m.material.vertexColors = true; m.frustumCulled = false; return m; }), P = w.geometry.attributes.position, K = w.geometry.attributes.color, c = new T3.Color(wire ? 0xffffff : k.col.glow); for (let i = 0; i <= 20; i++) { const b2 = mix(149, Math.min(B, LAND), i / 20), t = trunk(n, b2), a = (i / 20) ** 1.6 * .6; P.setXYZ(i * 2, ...trunkPoint(n, t, t.L * .35)); P.setXYZ(i * 2 + 1, ...trunkPoint(n, t, t.L)); K.setXYZ(i * 2, c.r * a * .1, c.g * a * .1, c.b * a * .1); K.setXYZ(i * 2 + 1, c.r * a, c.g * a, c.b * a); } P.needsUpdate = K.needsUpdate = true; }
    const ax = V(...trunkPoint(n, q, 1)).sub(V(q.x, q.y, q.z)).normalize(), near4 = (() => { const a = Math.atan2(-n.u[1], n.u[0]), st = Math.PI / 2; return a - Math.round(a / st) * st; })(); g.position.set(q.x, q.y + (b.grown ? -30 * (1 - glide(B, 18, 40)) : 0), q.z); g.quaternion.setFromAxisAngle(sd.negate(), 0); g.quaternion.setFromUnitVectors(V(0, 1, 0), ax); if (ax.y < -.999) g.quaternion.identity(); 
    { // upright it keeps the grid of the city; as it goes over it turns until one face lies flat on his hands
      const X = u3.clone().multiplyScalar(Math.sin(q.th)).add(V(0, Math.cos(q.th), 0)), Z = V().crossVectors(X, ax), M = new T3.Matrix4().makeBasis(X, ax, Z); g.quaternion.setFromRotationMatrix(M); g.children[0].rotation.y = Math.atan2(n.u[1], n.u[0]) + near4 * q.yaw; }
    if (B >= 98) { const a = k.prop('axe', () => { const h = new T3.Group(); h.add(k.fig.wp[0].m[0].clone()); return h; }), c = a.children[0]; if (m.axe !== n) { m.axe = n; const F = V(n.a[0], b.j0 * C - .3, n.a[2]).addScaledVector(u3, 0), y = u3.clone().multiplyScalar(.93).add(V(0, -.38, 0)).normalize(), x = V(0, -1, 0).addScaledVector(y, y.y).normalize(), z = V().crossVectors(x, y); c.visible = true; c.position.set(0, 0, 0); c.quaternion.setFromRotationMatrix(new T3.Matrix4().makeBasis(x, y, z)); a.scale.setScalar(k.fig.sz); a.position.copy(F).setY(5.6).addScaledVector(y, -.6); } }
  },
  event(view, e, sim, { R }) {
    const c = view.who(sim, e.by).glow, { x, y, z } = e;
    switch (e.id) { case 'chop': view.star(x, y, z, 2 + e.n * .5); view.ring(x, y, z, 12 + e.n * 5, 0xffa63d, [e.ux, .3, e.uz], 24); view.ring(x, .5, z, 30 + e.n * 14, c, [0, 1, 0], 30); view.sparks(x, y, z, 50, 1.5, 0xffa63d, [-e.ux * .8, .4, -e.uz * .8], 26); for (let i = 0; i < 8 + e.n * 3; i++) view.chunk(x + R(-2, 2), y + R(-2, 2), z + R(-2, 2), -e.ux * R(.1, .9) + R(-.3, .3), R(.2, .9), -e.uz * R(.1, .9) + R(-.3, .3), R(.3, 1), 90); view.shake = 14 + e.n * 5; break;
      case 'catch': view.ring(x, y + .4, z, 34, 0xffffff, [0, 1, 0], 26); view.ring(x, y + .4, z, 22, c, [0, 1, 0], 22); view.sparks(x, y + .6, z, 60, 1.5, 0xffa63d, [0, .2, 0], 26); for (let i = 0; i < 26; i++) { const a = R(0, 6.28); view.chunk(x + Math.cos(a) * 3, y + .6, z + Math.sin(a) * 3, Math.cos(a) * .5, R(.2, .7), Math.sin(a) * .5, R(.4, 1.6), 110); } view.shake = 26; break;
      case 'stump': view.ring(x, y + .3, z, 14, c, [0, 1, 0], 18); view.shake = 9; break; case 'top': view.ring(x, y, z, 26, 0xffffff, [0, 1, 0], 24); view.star(x, y, z, 4); view.shake = 9; break;
      case 'rain': for (let i = 0; i < 9; i++) view.chunk(x + R(-6, 6), y + R(12, 26), z + R(-6, 6), 0, -.7, 0, R(.5, 1.8), 90); view.sparks(x, y + 1, z, 16, .9, 0xffa63d, [0, .5, 0], 18); view.shake = Math.max(view.shake, 7); break; case 'swing': view.ring(x, y, z, 20, c, null, 20); view.shake = 12; break; }
  },
  sound(m, e, t, X) {
    switch (e.id) { case 'chop': m.osc(t, 'triangle', 190 - e.n * 25, 38, .28, 1, X); m.hiss(t, 'bandpass', 900, .13, .9, X); m.osc(t, 'square', 1250, 300, .05, .4, X, 3800); break; case 'catch': m.osc(t, 'sine', 95, 24, .9, 1, X); m.hiss(t, 'lowpass', 520, .7, .9, X); for (let i = 0; i < 4; i++) m.osc(t + .1 + i * .13, 'sawtooth', 70 + i * 9, 52, .1, .16, X, 700); break;
      case 'stump': m.osc(t, 'sine', 80, 40, .2, .7, X); break; case 'top': m.brass(t, 45, .7, .1, X); break; case 'rain': m.hiss(t, 'lowpass', 900, .16, .4, X); break; case 'swing': m.hiss(t, 'bandpass', 260, .5, 1, X); m.osc(t, 'sawtooth', 160, 40, .5, .3, X, 700); break; }
  },
};

// ================================================================ ECHO: one more of him every sixteenth, until they stand in a ring. Each crosses to the other side through the victim, and the crossings draw a star
const RING = 12, HOP = 5, RAD = 12.5, JUMPS = [66, 78, 90, 96, 102, 108, 114, 117, 120, 123, 126, 129, 132], slotA = (n, i) => n.a0 + i * TAU / RING, born = i => i === 0 ? 0 : 36 + i * 3 + (i > 5 ? 0 : 0); // body j crosses at JUMPS[j] from place j*HOP to (j+1)*HOP: twelve crossings close a twelve-pointed star
const spotE = (n, i, r = RAD) => { const a = slotA(n, ((i % RING) + RING) % RING); return inside(n.g[0] + Math.cos(a) * r, n.g[1] + Math.sin(a) * r); };
const WAIT = ['idle', 'ready', 'vanish'], blade = (n, i) => { const [ax, az] = spotE(n, i * HOP), [bx, bz] = spotE(n, (i + 1) * HOP), q = unit([-(bz - az), (i % 2 ? .55 : -.4), bx - ax]); return [q, dt(q, [(ax + bx) / 2, 4, (az + bz) / 2])]; };
const ECHO_CUTS = [0, 3, 6, 9, 5];
const ECHO = {
  place(sim, n, f) { n.d = aisle(sim, n, f, 24, 20); n.a0 = Math.atan2(n.d[1], n.d[0]); const [x, z] = spotE(n, 0); return [x, 0, z]; },
  tick(sim, n, f, o, T, k) {
    const { B, on, last } = clock(sim, n, T), { gx, gz } = k, gy = sim.groundH(gx, gz); if (!n.b) { n.b = near(sim, n, 42).map(t => keep(t, 0)); n.pl = ECHO_CUTS.map(i => blade(n, i)); for (let i = 0; i < RING; i++) { const [x, z] = spotE(n, i); if (sim.boxHit(x, 0, z, 1.2)) sim.carve(x, 3, z, 4.6); } for (const e of sim.ev) if (e.k === 'cells') e.cells = e.cells.filter((_, i) => i % 5 === 0); }
    const j = JUMPS.findLastIndex(b => B >= b), i = clamp(j + 1, 0, RING);
    if (B < 138) { const [x, z] = spotE(n, 0), look = [gx - x, gz - z]; for (let q = 1; q < RING; q++) if (on(42 + (q - 1) * 6 / 2)) { const [a, c] = spotE(n, q * HOP); if (q % 2) k.fx('copy', { x:a, y:sim.groundH(a, c), z:c, n:q }); }
      // the real one is whoever is crossing right now
      if (j < 0) { stand(f, x, sim.groundH(x, z), z, ...look); k.pose(B < 42 ? 'ready' : 'idle', .25); } else { const [a, c] = spotE(n, j * HOP), [p, q] = spotE(n, (j + 1) * HOP), gap = (JUMPS[j + 1] ?? 138) - JUMPS[j], v = clamp((B - JUMPS[j]) / Math.min(5, gap)), e = 1 - (1 - v) ** 2, x = mix(a, p, e), z = mix(c, q, e); stand(f, x, sim.groundH(x, z) + Math.sin(v * Math.PI) * 1.4, z, v < 1 ? p - a : gx - p, v < 1 ? q - c : gz - q, v >= 1); k.pose(v < 1 ? j % 2 ? 'k2h' : 'k1h' : 'idle', v < 1 ? .95 : .3); }
      n.ribbon = j >= 0 && B - JUMPS[j] < 6 ? 1 : 0; if (j >= 0 && on(JUMPS[j])) { const [a, c] = spotE(n, j * HOP), [p, q] = spotE(n, (j + 1) * HOP); k.fx('cross', { n:j, x:gx, y:gy + 3, z:gz, ax:a, az:c, bx:p, bz:q }); if (B % 6 === 0) k.hit(); }
      const jolt = j < 0 ? 0 : Math.exp(-(B - JUMPS[j]) / 5); o.y = gy + (j < 0 ? 0 : 1.2 + jolt * .8 + ramp(B, 108, 138) * 3); o.fx = Math.cos(j * 2.6 + n.a0); o.fz = Math.sin(j * 2.6 + n.a0); o.ground = j < 0; k.foePose(j < 0 ? B < 44 ? 'down' : 'stagger' : j % 2 ? 'hit' : 'hurled', j < 0 ? .12 : .4); if (B > 44 && j < 0) { const a = n.a0 + Math.sin((B - 44) * .22) * 1.6; o.fx = Math.cos(a); o.fz = Math.sin(a); } // turning to look at each new one
    } else { // all of them at once, up into one body, and down
      const u = glide(B, 138, 150), v = ramp(B, 153, 162) ** 2; if (on(138)) { for (const b of n.b) { hush(sim, b); b.cut = 1; } k.fx('merge', { x:gx, y:gy + 20, z:gz }); } if (on(138, 144)) k.hit(); if (on(150)) { k.fx('one', { x:gx, y:gy + 21, z:gz }); k.hit(); }
      stand(f, gx, gy + 18 + u * 2 - v * 14, gz, Math.cos(n.a0 + Math.PI), Math.sin(n.a0 + Math.PI), false); f.vx = f.vz = 0; f.vy = B < 153 ? .1 : -1.4; k.pose(B < 153 ? 'heavyw' : 'heavyh', B < 153 ? .3 : .6); n.ribbon = B > 152 ? 1 : 0; o.y = gy + 5 * (1 - glide(B, 138, 146)); k.foePose(B < 146 ? 'hurled' : 'down', .25);
    }
    if (last) settle(sim, n.b, () => n.pl, p => { const q = [...p]; n.pl.forEach((P, i) => { if (dt(P[0], p) > P[1]) ECHO.slip(P, i, B).forEach((v, a) => q[a] += v); }); q[1] = Math.max(1, q[1]); return q; });
  },
  slip:([a], i, B) => { const s = Math.pow(Math.max(0, B - 138 - i) / 24, 1.5) * 5; return [a[0] * s * .8, -.45 * s, a[2] * s * .8]; },
  cam(view, sim, n, k) {
    const { V, G, up } = k, B = beat(sim, n), d = V(n.d[0], 0, n.d[1]), s = V(-n.d[1], 0, n.d[0]);
    if (B < 66) { const u = glide(B, 24, 66), c = [1, -1, 3, -3].map(q => { const a = n.a0 + Math.PI + q * TAU / RING / 2, r = 16.5 + u * 4; return G.clone().add(V(Math.cos(a) * r, 1.4 + u * 4.6, Math.sin(a) * r)); }), q = seat(sim, n, 'e1', c, [G, flat(G, d, RAD, 2)]); return { id:'c1', p:c[q], t:flat(G, d, 4 - u * 4, 2.6), fov:54 + u * 6, roll:q ? -.08 : .08 }; }
    if (B < 102) { const i = B < 90 ? 0 : 1, u = ramp(B, i ? 90 : 66, i ? 102 : 90), a = n.a0 + (i ? 3.7 : .55) + u * .5, r = i ? 21 : 20, c = [0, 1.1, -1.1].map(q => G.clone().add(V(Math.cos(a + q) * r, i ? 10 : 5, Math.sin(a + q) * r))), q = seat(sim, n, 'e2' + i, c, [G, up(G, 3)]); return { id:'c2' + i, p:c[q], t:up(G, i ? 1.5 : 2.6), fov:58, roll:i ? -.12 : .12 }; }
    if (B < 138) { const u = ramp(B, 102, 138); return { id:'c3', p:G.clone().add(V(0, 37 - u * 5, 0)).addScaledVector(d, -.5), t:up(G, 0), fov:56, roll:u * u * 1.2 }; }
    const u = ramp(B, 138, 162), c = [1, -1].map(q => flat(G, d, -13, .7).addScaledVector(s, q * (9 - u * 2))), q = seat(sim, n, 'e4', c, [up(G, 3), up(G, 18)]); return { id:'c4', p:c[q], t:up(G, 13 - u * 6), fov:72, roll:q ? .14 : -.14 };
  },
  // a pose baked into one mesh and one set of lines, so a whole crowd costs less than a single real body
  bake(view, k, pose) {
    const { T3 } = k, F = new k.fig.constructor(new T3.Group(), 7, view.res, k.f.alt), f = { i:9, c:7, x:0, y:0, z:0, vx:0, vy:0, vz:0, fx:1, fz:0, state:'finale', f:20, ground:true, en:100, look:pose, snap:1 }, s = { t:0, stop:0, f:[] }; for (let i = 0; i < 40; i++) { s.t++; f.f++; F.tick(f, s); } F.draw(f, s, false); F.root.updateMatrixWorld(true);
    const pos = [], ed = [], v = new T3.Vector3(); for (const m of F.root.children) { if (!m.isMesh || !m.visible || !m.geometry.attributes.position) continue; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z); } const l = m.children[0]?.geometry.attributes; if (l) for (let i = 0; i < l.instanceStart.count; i++) for (const q of [l.instanceStart, l.instanceEnd]) { v.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld); ed.push(v.x, v.y, v.z); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); F.root.traverse(o => o.geometry?.dispose()); return { g, ed };
  },
  draw(view, sim, n, k, wire) {
    if (!n.b) return; const { T3, V, G, col, f } = k, B = beat(sim, n), m = mem(n), gl = wire ? 0xffffff : col.glow;
    const crowd = k.prop('crowd', () => { const g = new T3.Group(), base = ['idle', 'ready', 'k1h', 'heavyw'].map(p => ECHO.bake(view, k, p)), lm = fat(view, k, [0,0,0,0,1,0], col.edge, 1.3), fill = new T3.MeshLambertMaterial({ color:col.body, emissive:col.dark, emissiveIntensity:.5, flatShading:true, side:2, transparent:true, opacity:.5, fog:false, polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:1 }), lines = base.map(b => { const q = new lm.geometry.constructor(); q.setPositions(b.ed); return q; }); g.userData = { fill, lm:lm.material }; for (let i = 0; i < RING; i++) { const h = new T3.Group(); base.forEach((b, j) => { const o = new T3.Group(), l = new lm.constructor(lines[j], lm.material); l.frustumCulled = false; const s = new T3.Mesh(b.g, fill); s.frustumCulled = false; o.add(s, l); h.add(o); }); g.add(h); } return g; });
    crowd.userData.lm.resolution.copy(view.res); crowd.userData.lm.color.set(wire ? 0xffffff : col.edge).multiplyScalar(wire ? 1 : .72 - .52 * glide(B, 138, 147)); crowd.userData.fill.visible = !wire;
    const j = JUMPS.findLastIndex(b => B >= b), up = glide(B, 138, 149); crowd.children.forEach((h, i) => { // copy i waits at place i*HOP until the crossing reaches it; afterwards the real body's place is left to the one who just arrived
      const bt = i ? 42 + (i - 1) * 3 : 1e9, on = i ? B >= bt : j >= 0; h.visible = on && B < 151 && !(j >= 0 && B < 138 && ((j + 1) % RING === i)); if (!h.visible) return; let [x, z] = spotE(n, i * HOP), y = sim.groundH(x, z), a = Math.atan2(-(G.z - z), G.x - x), born = clamp((B - bt) / 6), sc = i ? over(born) : 1, pose = (i + (B < 66 ? 0 : (B / 12 | 0))) % 2;
      if (B < 138) { const passed = j >= 0 && B > 102; if (passed && (i + (B / 3 | 0)) % 4 === 0) pose = 2; } else { pose = up > .15 ? 3 : 2; const r = 1 - up, t = a + up * 2.2; x = G.x - Math.cos(a) * RAD * r * Math.cos(up * 2) + Math.sin(a) * RAD * r * Math.sin(up * 2); z = G.z + Math.sin(a) * RAD * r * Math.cos(up * 2) + Math.cos(a) * RAD * r * Math.sin(up * 2); y += up * up * (20 - y); a = t; }
      h.position.set(x, y, z); h.rotation.y = a; h.scale.set(sc, sc, sc); h.children.forEach((o, q) => o.visible = q === pose); });
    crowd.userData.fill.opacity = B < 138 ? .55 : .55 * (1 - up * .7);
    for (let i = 0; i < RING; i++) { const t = B - JUMPS[i]; if (t < 0 || B > 160) continue; const q = k.prop('ray' + i, () => beam(k, 0xffffff)), [ax, az] = spotE(n, i * HOP), [bx, bz] = spotE(n, (i + 1) * HOP), run = 1 - (1 - clamp(t / 4)) ** 2, a = V(ax, G.y + 1.8 + (i % 3) * .5, az), b = V(bx, G.y + 2.6 - (i % 3) * .5, bz), pull = glide(B, 140, 152); a.lerp(V(G.x, G.y, G.z), pull); b.lerp(V(G.x, G.y, G.z), pull); const D = b.clone().sub(a).multiplyScalar(B >= 114 && B < 140 ? .06 * Math.min(6, B - 114) : 0); bar(k, q, a.clone().sub(D), a.clone().lerp(b, run).add(D), t < 8 ? .34 - t * .028 : .11); show(q, t < 5 ? 0xffffff : gl, (t < 5 ? 1 : .85) * (1 - pull)); }
    if (B > 24 && B < 156) { const q = k.prop('floor', () => { const r = new T3.Mesh(new T3.RingGeometry(.985, 1, RING * 6), light(k, 0xffffff)); r.rotation.x = -Math.PI / 2; return r; }); q.position.set(G.x, G.y - .4 + 1, G.z); q.scale.setScalar(RAD + 2.4); show(q, gl, .7 * glide(B, 42, 78) * (1 - glide(B, 138, 150))); }
    if (B > 148) { const q = k.prop('fall', () => { const g = new T3.CylinderGeometry(.1, 1, 1, 12, 1, true); g.translate(0, -.5, 0); return new T3.Mesh(g, light(k, 0xffffff)); }); q.position.set(G.x, G.y + 26, G.z); q.scale.set(4.5, 27, 4.5); show(q, gl, glide(B, 150, 154) * .2); }
    const city = k.prop('city', () => new T3.Group()); if (city.userData.n !== n) { wipe(view, city); city.userData.n = n; }
    if (B > 66) work(m, function* () { const sets = yield* carveCity(n.b, n.pl); m.groups = []; for (const [key, d] of sets) { const g = view.block(d); g.visible = false; city.add(g); m.groups.push([key, g]); yield; } }, B >= 138);
    if (B >= 138) for (const [key, g] of m.groups) { g.visible = true; const d = [0, 0, 0]; n.pl.forEach((P, i) => { if (key[i] === '1') ECHO.slip(P, i, B).forEach((v, a) => d[a] += v); }); g.position.set(...d); }
  },
  event(view, e, sim, { R }) {
    const c = view.who(sim, e.by).glow, { x, y, z } = e;
    switch (e.id) { case 'copy': view.ring(x, y + .4, z, 5, c, [0, 1, 0], 16); view.ring(x, y + 3, z, 4, 0xffffff, null, 12); view.sparks(x, y + 2.5, z, 8, .5, c, [0, .5, 0], 16); break;
      case 'cross': view.star(x + R(-1, 1), y + R(-.6, 1.4), z + R(-1, 1), 2.2 + e.n * .08); view.sparks(x, y, z, 16, 1.3, c, [(e.bx - e.ax) * .04, .1, (e.bz - e.az) * .04], 18); view.ring(e.ax, y - 1.5, e.az, 4, c, [e.bx - e.ax, 0, e.bz - e.az], 12); if (e.n % 3 === 0) view.ring(x, y, z, 14, c, [0, 1, 0], 20); view.shake = Math.max(view.shake, 5 + e.n * .5); break;
      case 'merge': view.ring(x, y - 18, z, 40, c, [0, 1, 0], 26); view.ring(x, y - 18, z, 28, 0xffffff, [0, 1, 0], 22); view.shake = 18; for (const t of sim.fin.b) view.sparks(t.x + R(-5, 5), R(4, t.h * 2.5), t.z + R(-5, 5), 8, .8, 0xffa63d, null, 28); break;
      case 'one': view.star(x, y + 3, z, 4); view.ring(x, y + 3, z, 18, c, null, 20); view.ring(x, y + 3, z, 30, 0xffffff, null, 24); view.sparks(x, y + 3, z, 70, 1.6, c, null, 26); view.shake = 14; break; }
  },
  sound(m, e, t, X) {
    const hz = v => 440 * 2 ** ((v - 69) / 12);
    switch (e.id) { case 'copy': m.osc(t, 'square', hz(64 + e.n * 2), hz(76 + e.n * 2), .07, .12, X, 4000); m.hiss(t, 'highpass', 5000, .08, .2, X); break; case 'cross': m.hiss(t, 'highpass', 4200, .07, .5, X); m.osc(t, 'sawtooth', hz(84 + e.n), hz(72 + e.n), .09, .16, X, 7000); break;
      case 'merge': m.hiss(t, 'bandpass', 900, .5, .7, X); m.osc(t, 'sawtooth', 120, 1500, .48, .14, X, 4000); break; case 'one': for (const v of [52, 59, 64, 71]) m.osc(t, 'sawtooth', hz(v), hz(v), .45, .1, X, 5000); m.osc(t, 'sine', 140, 40, .3, .7, X); break; }
  },
};
export const SHOWS_A = { 4:TEMPO, 5:SEVER, 6:TIMBER, 7:ECHO };

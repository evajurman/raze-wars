// The round-ending supers of VAULT, WRECK, DIRGE and SLAB. See shows.js for the contract.
// B counts sim frames like T but keeps running through short freezes, so it never leaves the music. Beats: 18 42 66 90 114 138 162. Sixteenths: every 6. n.E is the frame of the last blow.
import { Matrix4, Vector3, Quaternion } from '../vendor/three/three.module.js'; // by path, so the fight also runs in node

const len = Math.hypot, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, TAU = Math.PI * 2, N = 4, C = 2.5, EDGE = 77;
const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); }, ramp = (B, a, b) => clamp((B - a) / (b - a)), glide = (B, a, b) => ease(ramp(B, a, b)), beatOf = (sim, n) => sim.t - (n.b0 ?? sim.t - n.t);
const MEM = new WeakMap(), mem = n => { let m = MEM.get(n); if (!m) MEM.set(n, m = {}); return m; }; // for the view only, never read by the fight
const clock = (sim, n, T) => { n.b0 ??= sim.t - T; const B = sim.t - n.b0, p = n.pb ?? B - 1; n.pb = B; if (B < 139 || n.E == null) { let j = Math.max(0, 156 - T); while ((sim.t + j) % 24) j++; n.E = B + j; } return { B, on:(...l) => l.some(x => p < x && B >= x), last:T >= 155 && sim.t % 24 === 23 }; };
const stand = (f, x, y, z, fx, fz, ground = false) => { f.vx = x - f.x; f.vy = y - f.y; f.vz = z - f.z; f.x = x; f.y = y; f.z = z; const l = len(fx, fz) || 1; f.fx = fx / l; f.fz = fz / l; f.ground = ground; };
const whole = (t, min = 3) => t.h >= min && t.cells.reduce((a, b) => a + b, 0) > 12;
const near = (sim, x, z, R, min) => [...sim.towers.values()].filter(t => whole(t, min) && len(t.x - x, t.z - z) < R).sort((a, b) => len(a.x - x, a.z - z) - len(b.x - x, b.z - z));
const keep = (t, j0 = 0, j1 = t.h) => { const h = j1 - j0; return { id:t.id, x:t.x, z:t.z, h, j0, cells:t.cells.slice(j0 * N * N, j1 * N * N) }; }; // a copy of some floors
const hush = (sim, t, j0 = 0) => { for (let q = j0 * N * N; q < t.cells.length; q++) t.cells[q] = 0; t.ver++; t.weak = -1; };
const inward = n => { const [x, z] = n.g, r = len(x, z); return r > 6 ? [-x / r, -z / r] : [1, 0]; }; // from the victim toward the middle of the arena: always room there
const rubble = (sim, pts, most = 300, v = [0, .1, 0]) => { const st = Math.max(1, pts.length / most), out = []; for (let i = 0; i < pts.length; i += st) { const p = pts[i | 0]; out.push([p[0], Math.max(1, p[1]), p[2]]); } if (out.length) sim.emit('cells', { cells:out, vx:v[0], vy:v[1], vz:v[2] }); };
const cellsOf = (b, only = () => true) => { const l = []; for (let j = 0; j < b.h; j++) for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) if (b.cells[(j * N + k) * N + i] && only(i, j, k)) l.push([(i + .5 - N / 2) * C, (j + .5) * C, (k + .5 - N / 2) * C]); return l; };
const settle = (sim, b, M, only, most, v) => { const p = new Vector3(); rubble(sim, cellsOf(b, only).map(c => p.fromArray(c).applyMatrix4(M).toArray()), most, v); };
// ---- view tools
const DIR = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]], KEYS = ['wall', 'inner', 'thin', 'mid', 'hot'], empty = () => ({ wall:[], inner:[], thin:[], mid:[], hot:[] });
function skin(n, h, m, has, all = has) { // faces and edges of a block of cells, by the same rules as the city. Centred on x and z, standing on 0
  const o = empty(), seen = new Set(); for (let j = 0; j < h; j++) for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) if (has(i, j, k)) for (const D of DIR) {
    const q = [i + D[0], j + D[1], k + D[2]], into = q[0] >= 0 && q[0] < n && q[1] >= 0 && q[1] < h && q[2] >= 0 && q[2] < m; if (into && has(...q)) continue; const joint = into && all(...q), broken = !joint && (into || D[1] < 0), ax = D.findIndex(Boolean), u = (ax + 1) % 3, w = (ax + 2) % 3, c0 = [i, j, k]; if (D[ax] > 0) c0[ax]++;
    const cs = [[0,0],[1,0],[1,1],[0,1]].map(([a, b]) => { const c = [...c0]; c[u] += a; c[w] += b; return c; }), P = cs.map(c => [(c[0] - n / 2) * C, c[1] * C, (c[2] - m / 2) * C]); for (const t of [0,1,2,0,2,3]) (broken ? o.inner : o.wall).push(...P[t]);
    for (let e = 0; e < 4; e++) { const M = cs[e].map((v, d) => (v + cs[(e + 1) % 4][d]) / 2), key = M.join() + broken; if (seen.has(key)) continue; seen.add(key); const rim = [0, 1, 2].filter(d => M[d] === 0 || M[d] === [n, h, m][d]).length > 1; (broken ? o.hot : rim && !joint ? o.mid : o.thin).push(...P[e], ...P[(e + 1) % 4]); } }
  return o;
}
const skinOf = (b, only = () => true) => skin(N, b.h, N, (i, j, k) => b.cells[(j * N + k) * N + i] && only(i, j, k));
const pour = (dst, src, M) => { const p = new Vector3(); for (const k of KEYS) for (let i = 0; i < src[k].length; i += 3) { p.set(src[k][i], src[k][i + 1], src[k][i + 2]).applyMatrix4(M); dst[k].push(p.x, p.y, p.z); } return dst; };
const fixed = g => { g.traverse(o => { o.frustumCulled = false; }); return g; };
const kept = (view, n, g, make) => { if (g.userData.n !== n) { while (g.children.length) view.free(g.children[0]); g.userData.n = n; make(g); fixed(g); } return g; }; // a prop made from this very city: made again for every finale
const glow = (k, col = 0xffffff, o = 1) => new k.T3.MeshBasicMaterial({ color:col, transparent:true, opacity:o, blending:2, depthWrite:false, side:2, fog:false }), lit = (m, col, o) => { m.material.color.set(col); m.material.opacity = o; m.visible = o > .004; return m; };
const pose = (g, M) => { M.decompose(g.position, g.quaternion, g.scale); return g; }, Y = new Vector3(0, 1, 0);
const at = (x, y, z, q = new Quaternion(), s = 1) => new Matrix4().compose(new Vector3(x, y, z), q, new Vector3(s, s, s)), turn = (x, y, z, a) => new Quaternion().setFromAxisAngle(new Vector3(x, y, z).normalize(), a);
const flat = (v, d, q, y) => v.clone().addScaledVector(d, q).add(new Vector3(0, y, 0));
// the clearest seat round a point: 24 directions, nearest to `a0` wins a tie. Chosen once per shot
const seat = (sim, n, id, c, d, y, looks, a0, allow = Math.PI, wide = 0) => { const S = mem(n).seat ??= {}; if (S[id] == null) { let b = 1e9; for (let i = 0; i < 24; i++) { let da = ((i + 1) >> 1) * (i & 1 ? 1 : -1) * TAU / 24, a = a0 + da; if (Math.abs(da) > allow) continue; const x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; let s = Math.abs(da) * .5; if (sim.cellAt(x, y, z)) s += 9; if (len(x, z) > 90) s += 3; for (const q of looks) if (sim.blocked(x, y, z, q.x, q.y, q.z)) s += 2; if (wide) for (const w of [-wide, wide]) for (const h of [4, 16]) if (sim.blocked(x, y, z, c.x - Math.sin(a) * w, h, c.z + Math.cos(a) * w)) s += 1.2; if (s < b) { b = s; S[id] = a; } } } return S[id]; };
const round = (c, a, d, y) => new Vector3(c.x + Math.cos(a) * d, y, c.z + Math.sin(a) * d);
const wipe = view => { const c = view.cp; for (const d of view.d) if (d.life > 1 && len(d.x - c.x, d.y - c.y, d.z - c.z) < 7 + d.sx) d.life = 1; }; // rubble never lands on the lens
const note = v => 440 * 2 ** ((v - 69) / 12);

// ================================================================ VAULT: pins them in the lobby of a tower, goes up over it to the roof of the world, and comes back down through every floor
const vaultH = n => .95 * Math.sqrt(Math.max(400, 6400 - n.g[0] ** 2 - n.g[1] ** 2)) - 7.2;
const vaultY = (n, B, gy) => { const top = vaultH(n), roof = n.b.h * C; if (B < 114) return top; if (B < 122) return mix(top, roof + 2, ramp(B, 114, 122) ** 1.6); return mix(roof + 2, gy + .6, ramp(B, 122, 138) ** 1.15); };
const halfM = (n, q, B) => { const t = Math.max(0, B - 137), a = Math.min(1.25, .045 * Math.min(t, 6) + .00125 * t * t), ax = n.ax, r = N * C / 2; // each half tips over its own outer foot
  const piv = ax ? [0, 0, q * r] : [q * r, 0, 0]; return at(n.g[0], 0, n.g[1]).multiply(at(piv[0], 0, piv[2])).multiply(new Matrix4().makeRotationFromQuaternion(ax ? turn(1, 0, 0, q * a) : turn(0, 0, 1, -q * a))).multiply(at(-piv[0], 0, -piv[2])); };
const halfOnly = (n, q) => (i, j, k) => ((n.ax ? k : i) >= N / 2) === q > 0;
const lobby = (n, i, j, k) => j < 3 && (j < 2 || (i > 0 && i < 3) || (k > 0 && k < 3)) ? (i === 0 || i === 3) && (k === 0 || k === 3) : true; // the ground floors are pillars, so you can see in
const VAULT = {
  place(sim, n, f) {
    const l = near(sim, n.g[0], n.g[1], 44, 6).filter(t => len(t.x, t.z) < 60), t = l.sort((a, b) => b.h - len(b.x - n.g[0], b.z - n.g[1]) * .12 - a.h + len(a.x - n.g[0], a.z - n.g[1]) * .12)[0];
    if (t) { n.g = [t.x, t.z]; n.b = keep(t); hush(sim, t); } else n.b = { h:9, j0:0, cells:new Uint8Array(N * N * 9).fill(1) }; for (let j = 0; j < 3; j++) for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) if (!lobby(n, i, j, k)) n.b.cells[(j * N + k) * N + i] = 0;
    const dx = f.x - n.g[0], dz = f.z - n.g[1], X = Math.abs(dx) > Math.abs(dz); n.d = X ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1]; n.ax = X ? 1 : 0; return [n.g[0] + n.d[0] * 12, 0, n.g[1] + n.d[1] * 12]; // he comes in by the street; the tower opens to his left and right
  },
  tick(sim, n, f, o, T, k) {
    const { B, on, last } = clock(sim, n, T), { gx, gz } = k, [dx, dz] = n.d, gy = sim.groundH(gx, gz), P = r => [gx + dx * r, gz + dz * r]; o.x = gx; o.z = gz; o.y = gy; o.fx = dx; o.fz = dz; o.vx = o.vy = o.vz = 0; n.ribbon = B > 34 && B < 48 || B > 112 && B < 140 ? 1 : 0;
    if (B < 48) { const u = glide(B, 36, 42), [x, z] = P(mix(12.5, 6.4, u)); stand(f, x, sim.groundH(x, z), z, -dx, -dz, true); k.pose(B < 37 ? 'charge' : 'kfh', B < 37 ? .25 : .7); k.foePose(B < 26 ? 'down' : B < 42 ? 'stagger' : 'hit', .2); if (on(24, 30)) k.fx('coil'); if (on(42)) { k.hit(); k.fx('pin', { x:gx + dx * 2, y:gy + 2.9, z:gz + dz * 2, dx:-dx, dz:-dz }); } }
    else if (B < 84) { // over the top of the spear, up past the roof
      const u = ramp(B, 54, 82), r = mix(6.4, 9.5, glide(B, 50, 62)), [x, z] = P(B < 66 ? r : mix(9.5, 0, glide(B, 72, 84))), g = sim.groundH(x, z); stand(f, x, mix(g, vaultH(n), u * u * (1.9 - .9 * u)), z, -dx, -dz); k.pose(B < 55 ? 'plant' : B < 64 ? 'soar' : 'rise', B < 55 ? .5 : .35); k.foePose(B < 60 ? 'hit' : 'down', .14); if (on(48)) k.hit(); if (on(54)) { k.fx('up', { y:gy + 2 }); k.hit(); } if (on(66, 72, 78)) k.fx('past');
    } else if (B < 114) { stand(f, gx, vaultH(n) + Math.sin(B * .13) * .15 + (B > 108 ? (B - 108) * .12 : 0), gz, -dx, -dz); k.pose('hang', B < 90 ? .5 : .3); k.foePose('down'); if (on(84, 90)) { k.fx('roof', { y:f.y + 7.6 }); if (B > 86) k.hit(); } if (on(96, 102, 108)) k.fx('wind', { n:(B - 90) / 6 }); }
    else { const y = Math.max(gy + .6, vaultY(n, B, gy)); stand(f, gx + dx * .4, y, gz + dz * .4, -dx, -dz); if (B < 139) f.vy = -2; k.pose(B < 144 ? 'drop' : B < n.E - 6 ? 'plant' : 'launchh', B < 118 ? .7 : .3); k.foePose(B < 126 ? 'stagger' : 'down', .2); if (on(114)) k.fx('dive');
      for (let i = 0; i < 6; i++) if (on(123 + i * 3)) { k.hit(); k.fx('floor', { x:gx, y:y + 2, z:gz, n:i }); settle(sim, n.b, at(gx, 0, gz), (a, j, c) => (a === 1 || a === 2) && (c === 1 || c === 2) && Math.abs((j + .5) * C - y) < 2.6, 10, [0, .5, 0]); }
      if (on(138)) { k.hit(); k.fx('split', { x:gx, y:gy + 1, z:gz }); if (n.cr) { n.cr.r = 11; n.cr.d = 2.6; } } if (on(144, 150)) k.hit(); }
    if (last) for (const q of [-1, 1]) settle(sim, n.b, halfM(n, q, B), halfOnly(n, q), 150, [n.ax ? 0 : q * .35, .1, n.ax ? q * .35 : 0]);
  },
  cam(view, sim, n, k) {
    const { V, G, A, f } = k, B = beatOf(sim, n), D = V(n.d[0], 0, n.d[1]), S = V(-n.d[1], 0, n.d[0]), a0 = Math.atan2(n.d[1], n.d[0]), roof = n.b.h * C;
    if (B < 54) { const u = ramp(B, 18, 54); return { id:'v1', p:G.clone().addScaledVector(D, 14.5 - u * 1.5).addScaledVector(S, 15 - u * 3).setY(1.7), t:flat(G, D, 6.2, 3), fov:56, roll:-.09 }; }
    if (B < 84) { const a = seat(sim, n, 'v2', G, 27, 2, [G.clone().setY(roof), G.clone().addScaledVector(D, 9).setY(20)], a0 + .5, 1.2), u = ramp(B, 54, 84); return { id:'v2', p:round(G, a, 27 + u * 4, 2.2), t:V(mix(G.x, f.x, .8), mix(9, 34, u * u * (3 - 2 * u)), mix(G.z, f.z, .8)), fov:66, roll:.1 }; }
    if (B < 114) { const u = ramp(B, 84, 114); return { id:'v3', p:A.clone().addScaledVector(D, 8.5 - u * 2.5).addScaledVector(S, -7).add(V(0, 7.4 - u * 1.2, 0)), t:A.clone().add(V(0, -3.2 + u * 1.2, 0)), fov:58, roll:.16 - u * .1 }; } // the whole city hangs below
    const far = clamp(roof * 1.25 + 8, 34, 50), a = seat(sim, n, 'v4', G, far, 9, [G.clone().setY(roof - 1), G.clone().setY(roof * .5), G.clone().setY(3)], a0 + .42, Math.PI, 9), u = ramp(B, 138, 162);
    if (B < 138) return { id:'v4', p:round(G, a, far, 7), t:V(G.x, roof * .5 + 5, G.z), fov:58, roll:-.05 }; return { id:'v5', p:round(G, seat(sim, n, 'v5', G, 26, 3, [G.clone().setY(4), G.clone().setY(12)], a0 + .3, 1, 9), 25 - u * 6, 2.4 + u), t:V(G.x, 8.5 - u * 3, G.z), fov:62, roll:.06 };
  },
  draw(view, sim, n, k, wire) {
    wipe(view); if (!n.b) return; const { T3, G, V, col, f } = k, B = beatOf(sim, n), gl = wire ? 0xffffff : col.glow;
    for (const q of [-1, 1]) { const g = kept(view, n, k.prop('half' + q, () => new T3.Group()), g => g.add(view.block(skin(N, n.b.h, N, (i, j, c) => n.b.cells[(j * N + c) * N + i] && halfOnly(n, q)(i, j, c))))); pose(g, halfM(n, q, B)); g.visible = B >= 124; }
    if (B < 124) kept(view, n, k.prop('tower', () => new T3.Group()), g => g.add(view.block(skinOf(n.b)))).position.set(G.x, 0, G.z);
    const roof = n.b.h * C, y = f.y + 1, seam = k.prop('seam', () => { const m = new T3.Mesh(new T3.PlaneGeometry(1, 1), glow(k)); m.renderOrder = 3; return m; }), top = roof + .3, bot = Math.max(G.y - 1, Math.min(top, y)); { const a = B < 122 ? 0 : B < 138 ? .4 : .5 * (1 - glide(B, 139, 152)); seam.position.set(G.x, (top + bot) / 2, G.z); seam.scale.set(N * C + .3, Math.max(.1, top - bot), 1); seam.rotation.y = n.ax ? 0 : Math.PI / 2; lit(seam, gl, a * .6); }
    { const m = k.prop('shaft', () => { const g = new T3.CylinderGeometry(1, 1, 1, 6, 1, true); g.translate(0, .5, 0); return new T3.Mesh(g, glow(k)); }), c = k.prop('core', () => { const g = new T3.CylinderGeometry(1, 1, 1, 6, 1, true); g.translate(0, .5, 0); return new T3.Mesh(g, glow(k)); }), a = B < 114 ? 0 : 1 - glide(B, 146, 160), w = (B < 138 ? 1 + ramp(B, 114, 138) * .4 : 2 - 1.5 * ramp(B, 138, 156)) * (1 + Math.sin(B * 1.9) * .08), b = B < 138 ? y - 6 : G.y - 1; for (const [q, r, o, cc] of [[m, 1.7, .34, gl], [c, .55, .9, 0xffffff]]) { q.position.set(f.x, b, f.z); q.scale.set(r * w, Math.max(.1, vaultH(n) + 7 - b), r * w); q.rotation.y = B * .1; lit(q, cc, a * o); } }
    if (B >= 114 && B < 139) for (let i = 0; i < 3; i++) { const q = k.prop('nose' + i, () => { const g = new T3.ConeGeometry(1, 1, 6 - i, 1, true); g.translate(0, -.5, 0); g.rotateX(Math.PI); return new T3.Mesh(g, glow(k)); }), s = 1 + i * .75; q.position.set(f.x, y - 7.6 + i * .8, f.z); q.scale.set(1.9 * s, 11 + i * 7, 1.9 * s); q.rotation.y = B * (.3 - i * .25); lit(q, i ? gl : 0xffffff, [.5, .32, .16][i]); }
    if (B > 88 && B < 116) { const q = k.prop('gather', () => new T3.Mesh(new T3.OctahedronGeometry(1, 0), glow(k))), t = k.fig.weaponAt(0, 3.1), u = ramp(B, 90, 114); q.position.copy(t); q.scale.set(.4 + u * .9, 1 + u * 2.6, .4 + u * .9); q.rotation.y = B * .2; lit(q, u > .7 && B % 4 < 2 ? 0xffffff : gl, .35 + u * .5); }
  },
  event(view, e, sim, { R }) {
    const c = view.who(sim, e.by).glow, { x, y, z } = e, r = (...a) => view.ring(...a);
    switch (e.id) { case 'coil': r(x, .5, z, 6, c, [0, 1, 0], 16); view.sparks(x, y - 2, z, 10, .5, c); break;
      case 'pin': r(x, y, z, 13, c, [e.dx, 0, e.dz], 22); r(x, y, z, 8, 0xffffff, [e.dx, 0, e.dz], 16); view.star(x, y, z, 3.4); view.sparks(x, y, z, 50, 1.3, c, [e.dx, .1, e.dz], 24); view.shake = 13; break;
      case 'up': r(x, y - 1, z, 15, 0xffffff, [0, 1, 0], 26); r(x, y, z, 9, c, [0, 1, 0], 20); view.sparks(x, y, z, 40, 1.2, c, [0, 1.4, 0], 26); view.shake = 10; break; case 'past': r(x, y - 2, z, 8, c, [0, 1, 0], 22); break;
      case 'roof': view.bm.uniforms.hit.value.set(x, y, z); view.bm.uniforms.k.value = 1; r(x, y, z, 16, 0xffffff, [0, 1, 0], 26); r(x, y, z, 9, c, [0, 1, 0], 20); view.sparks(x, y, z, 40, 1, 0xbfe6ff, [0, -.6, 0], 26); view.shake = 9; break;
      case 'wind': r(x, y - 5, z, 11 - e.n * 2, c, [0, 1, 0], 18); view.shake = 3 + e.n * 2; break;
      case 'dive': r(x, y + 4, z, 30, 0xffffff, [0, 1, 0], 28); r(x, y + 2, z, 20, c, [0, 1, 0], 24); view.sparks(x, y, z, 60, 1.6, c, [0, 1, 0], 26); view.bm.uniforms.hit.value.set(x, y + 6, z); view.bm.uniforms.k.value = 1; view.shake = 14; break;
      case 'floor': r(x, y, z, 11 + e.n, e.n % 2 ? 0xffffff : c, [0, 1, 0], 20); for (let i = 0; i < 26; i++) { const a = R(0, TAU); view.sparks(x + Math.cos(a) * 5, y, z + Math.sin(a) * 5, 1, .7, i % 3 ? c : 0xffa63d, [Math.cos(a) * 1.5, .3, Math.sin(a) * 1.5], 20); } view.shake = Math.max(view.shake, 8 + e.n); break;
      case 'split': r(x, y, z, 44, c, [0, 1, 0], 34); r(x, y + 1, z, 28, 0xffffff, [0, 1, 0], 26); view.star(x, y + 2, z, 7); view.sparks(x, y + 2, z, 110, 2.2, c, [0, .7, 0], 34); view.shake = 24; break; }
  },
  sound(m, e, t, X) {
    switch (e.id) { case 'coil': m.osc(t, 'triangle', 120, 300, .14, .2, X); break; case 'pin': m.hiss(t, 'highpass', 2800, .1, .7, X); m.osc(t, 'sine', 140, 36, .4, .8, X); break; case 'up': m.osc(t, 'sine', 140, 900, .5, .22, X); m.hiss(t, 'bandpass', 900, .5, .5, X); break; case 'past': m.hiss(t, 'bandpass', 1700, .12, .3, X); break;
      case 'roof': for (const c of [0, 7, 12, 19]) m.bell(t + c * .012, 76 + c, 1.1, .1, m.echo); break; case 'wind': m.osc(t, 'sawtooth', note(50 + e.n * 5), note(52 + e.n * 5), .18, .14, X, 3000); m.bell(t, 70 + e.n * 5, .4, .1, X); break;
      case 'dive': m.osc(t, 'sawtooth', 1900, 110, .42, .24, X, 6000); m.hiss(t, 'bandpass', 2400, .45, .7, X); break; case 'floor': m.hiss(t, 'lowpass', 2200, .12, .7, X); m.osc(t, 'square', note(76 - e.n * 3), note(64 - e.n * 3), .07, .14, X, 4000); break;
      case 'split': m.hiss(t, 'lowpass', 1200, 1.1, 1, X); m.osc(t, 'sine', 120, 22, 1.1, 1, X); for (const c of [0, 7, 12, 16, 19]) m.bell(t + c * .01, 64 + c, 1.4, .1, m.echo); break; }
  },
};

// ================================================================ WRECK: swings the ball until half the district is stuck to it, the victim included, and then puts it down
const wreckU = B => ramp(B, 66, 114), wreckBall = B => B < 42 ? 1.8 : B < 66 ? mix(1.8, 3.4, ramp(B, 42, 66)) : mix(3.4, 8.8, wreckU(B)), wreckR = B => B < 42 ? 5.4 : B < 66 ? mix(5.4, 12, glide(B, 42, 66)) : mix(12, 27, Math.sin(wreckU(B) * Math.PI / 2));
const wreckAt = (n, B, gy) => { // the middle of the ball in the world, and which way it lies from him
  const [gx, gz] = n.g, [dx, dz] = n.d, w = Math.atan2(-dz, -dx) + (B - 66) * TAU / 24, x0 = gx + dx * 12, z0 = gz + dz * 12, R = wreckR(Math.min(B, 114)), rad = wreckBall(B), y = B < 66 ? mix(4.6, 4, ramp(B, 18, 66)) : mix(4, 9.5, wreckU(B)) + Math.sin(w * 2) * .6;
  if (B < 114) return { x:x0 + Math.cos(w) * R, y:gy + y, z:z0 + Math.sin(w) * R, w, rad }; // the last turn climbs, and stops dead above the crater
  const u = glide(B, 114, 134), v = Math.atan2(-dz, -dx) + u * TAU, q = mix(27, 12, u), up = mix(9.5, 22, u) + Math.sin(u * Math.PI) * 6, fall = ramp(B, n.E - 11, n.E) ** 2.2; return { x:x0 + Math.cos(v) * q, y:gy + mix(up + Math.sin(B * .15) * .4, rad * .8, fall), z:z0 + Math.sin(v) * q, w:v, rad };
};
const WRECK = {
  place(sim, n) { n.d = inward(n); return [n.g[0] + n.d[0] * 12, 0, n.g[1] + n.d[1] * 12]; },
  tick(sim, n, f, o, T, k) {
    const { B, on } = clock(sim, n, T), { gx, gz } = k, [dx, dz] = n.d, gy = sim.groundH(gx, gz), x0 = gx + dx * 12, z0 = gz + dz * 12, b = wreckAt(n, B, 0), face = B < 114 ? b.w + .5 : Math.atan2(-dz, -dx) + .5 * (1 - glide(B, 114, 124));
    if (B < 20) for (let y = 2; y < 9; y += 3) sim.carve(x0, y, z0, 5.2); stand(f, x0, sim.groundH(x0, z0), z0, Math.cos(face), Math.sin(face), true); f.vx = f.vy = f.vz = 0; { const r = len(b.x - f.x, b.z - f.z), a = Math.atan2(b.z - f.z, b.x - f.x) - Math.atan2(f.fz, f.fx); f.ball = { a, r:r / 2.3, h:(b.y - f.y - 3.05) / 2.3 }; }
    k.pose(B < 116 ? 'windup' : B < n.E - 13 ? 'kfw' : 'kfh', B < 116 ? .3 : .25); if (on(18, 30, 42, 54)) k.fx('whirl', { n:B });
    if (B >= 40 && B < 120) for (const t of near(sim, b.x, b.z, b.rad + 7, 1)) { n.got = (n.got ?? 0) + 1; const c = keep(t, 0); settle(sim, c, at(t.x, 0, t.z), (i, j) => j > 0 || (i + t.h) % 3, 26, [-Math.sin(b.w) * .5, .25, Math.cos(b.w) * .5]); hush(sim, t, 1); for (let q = 0; q < N * N; q++) if ((q * 7 + t.h) % 5 < 3) t.cells[q] = 0; sim.emit('smash', { on:o.i, by:f.i, x:b.x, y:b.y, z:b.z, dx:-Math.sin(b.w), dy:0, dz:Math.cos(b.w), sp:1, n:Math.min(5, n.got), fin:1 }); }
    if (B < 66) { k.foePose(B < 30 ? 'down' : B < 60 ? 'stagger' : 'hit', .16); o.fx = dx; o.fz = dz; if (on(66 - 3)) k.fx('scoop', { x:gx, y:gy + 3, z:gz }); }
    else if (B < 124) { const q = b.rad * .72; if (on(66)) { k.hit(); k.fx('scoop', { x:gx, y:gy + 3, z:gz }); } stand(o, b.x + Math.cos(b.w) * q * .5, b.y + q - .6, b.z + Math.sin(b.w) * q * .5, -Math.sin(b.w), Math.cos(b.w)); o.vx = -Math.sin(b.w) * .5; o.vz = Math.cos(b.w) * .5; o.vy = 0; k.foePose('hurled', .4); if (on(72, 78, 84, 90, 96, 102, 108, 114)) { k.hit(); k.fx('grow', { x:b.x, y:b.y, z:b.z, r:b.rad }); } } // stuck fast, and along for the ride
    else { n.o1 ??= [o.x, o.y, o.z]; const u = ramp(B, 124, 138); o.x = mix(n.o1[0], gx, u); o.z = mix(n.o1[2], gz, u); o.y = Math.max(gy, mix(n.o1[1], gy, u * u)); o.vx = o.vz = 0; o.vy = u < 1 ? -1 : 0; o.fx = dx; o.fz = dz; k.foePose(u < 1 ? 'hurled' : B < 144 ? 'down' : 'stagger', u < 1 ? .3 : .16); if (on(138)) { k.hit(); k.fx('thud', { x:gx, y:gy, z:gz }); } if (on(144)) k.hit(); if (on(n.E - 12)) k.fx('let', { x:b.x, y:b.y, z:b.z }); }
    if (on(114)) k.fx('haul', { x:b.x, y:b.y, z:b.z });
  },
  cam(view, sim, n, k) {
    const { V, G, A } = k, B = beatOf(sim, n), D = V(n.d[0], 0, n.d[1]), S = V(-n.d[1], 0, n.d[0]), a0 = Math.atan2(n.d[1], n.d[0]);
    if (B < 42) { const u = ramp(B, 18, 42); return { id:'w1', p:A.clone().addScaledVector(D, -9.5 - u).addScaledVector(S, 7).setY(1.6), t:A.clone().add(V(0, 1.6, 0)), fov:60, roll:-.12 }; }
    if (B < 66) { const u = ramp(B, 42, 66), a = seat(sim, n, 'w2', A, 24, 9, [A, G], a0 + 1.9); return { id:'w2', p:round(A, a + u * .2, 24, 8), t:A.clone().lerp(G, .4).setY(3.6), fov:56, roll:.08 }; }
    if (B < 114) { const u = wreckU(B); return { id:'w3', p:flat(A, D, 20 + u * 3, 30 + u * 13), t:flat(A, D, -1, 1), fov:60, roll:Math.sin(u * 3) * .1 }; }
    if (B < 138) { const u = ramp(B, 114, 138), a = seat(sim, n, 'w4', A, 40, 5, [A, G.clone().setY(24)], a0 + 1.5); return { id:'w4', p:round(A.clone().lerp(G, .5), a, 40, 5), t:A.clone().lerp(G, .5).setY(14 + u * 2), fov:68, roll:.05 }; }
    const u = ramp(B, 138, 162); return { id:'w5', p:G.clone().addScaledVector(D, -19 + u * 2).addScaledVector(S, 9).setY(1.4), t:G.clone().addScaledVector(D, 3).setY(15 - u * 4), fov:78, roll:-.1 };
  },
  draw(view, sim, n, k, wire) {
    wipe(view); const { T3, G, col, f } = k, B = beatOf(sim, n); if (B < 22 || !n.d) return;
    { const g = k.prop('heap', () => new T3.Group()), l = g.children.length; if (l < 7) { // seven layers of city, each made of a dozen or more pieces of building, each layer one mesh, one made per frame during the wind-up
      let s = 5 + l * 977; const R = (a, c) => a + (s = s * 16807 % 2147483647) / 2147483647 * (c - a), o = empty(), m = 9 + l * 4; for (let i = 0; i < m; i++) { const y = 1 - (i + .5) / m * 2, a = i * 2.4 + l * 1.3, q = Math.sqrt(1 - y * y), v = new Vector3(Math.cos(a) * q, y, Math.sin(a) * q), nx = l < 2 ? 1 : 1 + (R(0, 2) | 0), nz = l < 2 ? 1 : 1 + (R(0, 2) | 0), h = 1 + (R(0, 1.4 + l * .3) | 0), bite = R(0, 1) < .5, lean = new Vector3(R(-.4, .4), R(-.4, .4), R(-.4, .4)).add(v).normalize(); pour(o, skin(nx, h, nz, (x, j) => !(bite && h > 1 && j === h - 1 && x === 0)), at(...v.clone().multiplyScalar(1.1 + l * 1.05 - .7).toArray(), new Quaternion().setFromUnitVectors(Y, lean).multiply(turn(0, 1, 0, R(0, 3))), .68 + l * .06)); } const q = fixed(view.block(o)), ink = g.userData.ink ??= new view.mMid.constructor({ color:col.edge, linewidth:1.8, fog:true, resolution:view.res }); q.traverse(l => { if (l.material === view.mMid) l.material = ink; }); g.add(q); } g.userData.ink.resolution.copy(view.res); g.visible = false; } if (B < 42) return; const b = wreckAt(n, B, 0), g = k.prop('heap', () => new T3.Group());
    const L = B < 66 ? ramp(B, 44, 66) * 1.4 : 1.4 + wreckU(B) * 5.6; g.position.set(b.x, b.y, b.z); g.children.forEach((c, i) => { const u = clamp(L - i); c.visible = u > 0 && i > L - 4; c.scale.setScalar(.6 + .4 * ease(u)); }); g.rotation.set(Math.sin(b.w) * .6 + B * .02, -b.w * 1.0, 0); if (B > 134) g.rotation.set(1.1, -b.w + (B - 134) * .012, 0);
    { const m = k.prop('hum', () => new T3.Mesh(new T3.IcosahedronGeometry(1, 1), glow(k))); m.position.copy(g.position); m.rotation.copy(g.rotation); m.scale.setScalar(b.rad * .9); lit(m, wire ? 0xffffff : col.glow, .13 * ramp(B, 54, 78)); }
    if (B > 126) { const u = glide(B, 128, 140), q = k.prop('shade', () => { const m = new T3.Mesh(new T3.RingGeometry(.93, 1, 40), glow(k)); m.rotation.x = -Math.PI / 2; return m; }), fall = ramp(B, n.E - 11, n.E); q.position.set(G.x, .5, G.z); q.scale.setScalar(mix(20, 8.8, Math.max(u * .6, fall))); lit(q, B % 12 < 4 ? 0xffffff : 0xffa63d, u * .8); }
    const t = k.prop('wake', () => { const p = [], c = []; for (let i = 0; i < 40; i++) for (const [q, r] of [[i, 0], [i, 1], [i + 1, 1], [i, 0], [i + 1, 1], [i + 1, 0]]) { const a = -q / 40 * 2.4, h = r ? 1 : -1; p.push(Math.cos(a), h, Math.sin(a)); const v = (1 - q / 40) ** 1.6 * .5; c.push(v, v, v); } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); const m = new T3.Mesh(g, new T3.MeshBasicMaterial({ vertexColors:true, transparent:true, blending:2, depthWrite:false, side:2, fog:false })); m.frustumCulled = false; return m; }); if (B < 116) { const r = wreckR(B); t.position.set(f.x, b.y, f.z); t.scale.set(r, b.rad * .75, r); t.rotation.y = -b.w; lit(t, wire ? 0xffffff : col.glow, .7 * ramp(B, 42, 60) * (1 - ramp(B, 110, 116))); } else t.visible = false;
  },
  event(view, e, sim, { R }) {
    const c = view.who(sim, e.by).glow, { x, y, z } = e, r = (...a) => view.ring(...a);
    switch (e.id) { case 'whirl': r(x, .6, z, 8 + e.n * .15, c, [0, 1, 0], 20); view.shake = Math.max(view.shake, 3); break; case 'scoop': r(x, y, z, 13, 0xffffff, null, 20); view.star(x, y, z, 3.6); view.sparks(x, y, z, 40, 1.3, 0xffa63d, null, 24); view.shake = 12; break;
      case 'grow': r(x, y, z, e.r * 2.1, 0xffa63d, null, 18); for (let i = 0; i < 6; i++) view.chunk(x + R(-1, 1) * e.r, y + R(-1, 1) * e.r, z + R(-1, 1) * e.r, R(-.4, .4), R(.1, .6), R(-.4, .4), R(.5, 1.8), 110); view.shake = Math.max(view.shake, 6 + e.r * .7); break;
      case 'haul': r(x, y, z, 30, c, null, 26); view.sparks(x, y, z, 60, 1.4, c, [0, 1, 0], 30); view.shake = 12; break; case 'thud': r(x, .6, z, 14, 0xffb347, [0, 1, 0], 22); view.shake = 9; break; case 'let': r(x, y, z, 26, 0xffffff, [0, 1, 0], 20); view.shake = 8; break; }
  },
  sound(m, e, t, X) {
    switch (e.id) { case 'whirl': m.hiss(t, 'bandpass', 420 + e.n * 6, .3, .5, X); m.osc(t, 'sawtooth', 70, 130 + e.n, .3, .14, X, 900); break; case 'scoop': m.osc(t, 'sine', 170, 30, .4, .9, X); m.hiss(t, 'lowpass', 1600, .2, .7, X); break;
      case 'grow': m.hiss(t, 'lowpass', 1500 - e.r * 90, .3, .8, X); m.osc(t, 'sine', 150 - e.r * 9, 30, .3, .8, X); m.osc(t, 'square', 210, 96, .1, .12, X, 1200); break; case 'haul': m.osc(t, 'sawtooth', 50, 300, .9, .2, X, 1300); for (let i = 0; i < 9; i++) m.hiss(t + i * .08, 'bandpass', 2400 + i * 130, .035, .3, X); break;
      case 'thud': m.osc(t, 'sine', 90, 30, .3, .8, X); break; case 'let': m.osc(t, 'sine', 900, 120, .34, .22, X); m.hiss(t, 'lowpass', 600, .3, .5, X); break; }
  },
};

// ================================================================ DIRGE: the lights go out, and something very small swings something very large once round the clock
const GROW = [1, 2.2, 3.6, 5.2, 6.6], dirgeG = B => { if (B < 42) return 1; const i = Math.min(3, Math.floor((B - 42) / 6)), u = clamp((B - 42 - i * 6) / 4), v = u - 1; return mix(GROW[i], GROW[i + 1], 1 + v * v * (2.7 * v + 1.7)); };
const HOVER = 9, FAR = 21, dirgePhi = (n, B) => Math.atan2(-n.d[1], -n.d[0]) - TAU * (B < 66 ? 0 : ramp(B, 66, 114) ** 1.12); // to the left, so the blade leads
const CUT = 5; // floors left standing
const DIRGE = {
  place(sim, n) { n.d = inward(n); return [n.g[0] + n.d[0] * FAR, 5, n.g[1] + n.d[1] * FAR]; },
  tick(sim, n, f, o, T, k) {
    const { B, on, last } = clock(sim, n, T), { gx, gz } = k, [dx, dz] = n.d, gy = sim.groundH(gx, gz), x = gx + dx * FAR, z = gz + dz * FAR, phi = dirgePhi(n, B); if (B < 20) for (let y = 3; y < 20; y += 3) sim.carve(x, y, z, 5.4);
    if (!n.b) n.b = [...sim.towers.values()].filter(t => t.h > CUT && whole(t) && len(t.x - x, t.z - z) < 62 && len(t.x - x, t.z - z) > 7).map(t => { const a = Math.atan2(t.z - z, t.x - x), q = ((Math.atan2(-dz, -dx) - .45 - a) % TAU + TAU) % TAU; return { id:t.id, x:t.x, z:t.z, s:Math.min(7, Math.floor(q / TAU * 8)) }; });
    stand(f, x, mix(1.5, HOVER, glide(B, 18, 44)) + (B > 114 ? glide(B, 114, 134) * -4 : 0), z, Math.cos(phi), Math.sin(phi)); f.vx = f.vy = f.vz = 0; k.pose(B < 40 ? 'idle' : B < 62 ? 'launchh' : B < 66 ? 'reapw' : B < 116 ? 'reaph' : B < n.E - 9 ? 'launchh' : 'kfh', B < 62 ? .3 : B < 116 ? .4 : .16);
    if (on(42)) k.fx('dark', { x:gx, y:gy, z:gz }); if (on(42, 48, 54, 60)) k.fx('grow', { n:(B - 42) / 6 | 0 }); if (on(66)) k.fx('sweep');
    for (let i = 0; i < 8; i++) if (on(72 + i * 6)) { const l = n.b.filter(b => b.s === i); let p = null; for (const b of l) { const t = sim.towers.get(b.id); if (!t) continue; b.b = keep(t, CUT); hush(sim, t, CUT); b.cut = 1; if (!p || len(b.x - gx, b.z - gz) < len(p.x - gx, p.z - gz)) p = b; } k.hit(); k.fx('chime', { x:p?.x ?? f.x + f.fx * 26, y:CUT * C, z:p?.z ?? f.z + f.fz * 26, tx:gx, ty:gy + 2.5, tz:gz, n:i, all:l.map(b => [b.x, b.z]) }); }
    const cy = 5 + 2 + 4.0 * 2.46 * 2.72; // the hollow of the crescent when it stands over the crater
    if (B < 116) { k.foePose(B < 42 ? 'down' : B < 66 ? 'stagger' : B % 24 < 12 ? 'hit' : 'stagger', .15); o.fx = Math.cos(phi + 2.6); o.fz = Math.sin(phi + 2.6); if (B < 66) { o.fx = dx; o.fz = dz; } }
    else { const u = glide(B, 117, 136), w = ramp(B, n.E - 9, n.E) ** 1.8; o.y = Math.max(gy, mix(mix(gy, cy, u) + Math.sin(B * .12) * .3 * u, gy, w)); o.vx = o.vz = 0; o.vy = u < 1 ? .6 : -.1; o.fx = dx; o.fz = dz; k.foePose(w > 0 ? 'hurled' : u < .2 ? 'stagger' : 'reeled', .16); if (on(118)) k.fx('hook', { x:gx, y:gy + 3, z:gz }); if (on(120, 138, 144)) k.hit(); if (on(138)) k.fx('moon', { x:gx, y:o.y + 2.9, z:gz }); if (on(n.E - 9)) k.fx('fall', { x:gx, y:o.y + 3, z:gz }); }
    if (last) rubble(sim, n.b.filter(b => b.cut).flatMap(b => cellsOf(b.b, (i, j) => j < 2).map(c => [b.x + c[0], CUT * C + c[1], b.z + c[2]])), 260);
  },
  cam(view, sim, n, k) {
    const { V, G, A, f } = k, B = beatOf(sim, n), D = V(n.d[0], 0, n.d[1]), S = V(-n.d[1], 0, n.d[0]), a0 = Math.atan2(n.d[1], n.d[0]);
    if (B < 42) { const u = ramp(B, 18, 42); return { id:'d1', p:A.clone().addScaledVector(D, -7.5 + u * 1.2).addScaledVector(S, 4.5).add(V(0, -1.6, 0)), t:A.clone().add(V(0, .7, 0)), fov:50, roll:.08 }; }
    if (B < 66) { const u = ramp(B, 42, 66), a = seat(sim, n, 'd2', A, 34, 23, [A, V(f.x, 34, f.z), A.clone().addScaledVector(D, -12).setY(28)], a0 - 1.57, .8); return { id:'d2', p:round(A, a, 27 + u * 13, 20 + u * 4), t:A.clone().addScaledVector(D, -4 - u * 8).setY(13 + u * 8), fov:62, roll:-.06 }; }
    if (B < 90) { const u = ramp(B, 66, 90); return { id:'d3', p:A.clone().addScaledVector(D, 34 - u * 4).addScaledVector(S, -14 + u * 6).setY(33 + u * 5), t:A.clone().addScaledVector(D, -8).setY(7), fov:66, roll:.1 }; }
    if (B < 116) { const u = ramp(B, 90, 116); return { id:'d4', p:V(f.x, 70 - u * 6, f.z).addScaledVector(D, 1), t:V(f.x, 0, f.z), fov:68, roll:.3 - u * .3 }; } // the clock face
    const M = G.clone().addScaledVector(D, 7), a = seat(sim, n, 'd5', M, 50, 6, [G.clone().setY(30), A, G.clone().setY(14)], a0 + 1.57, 1.2, 12), u = ramp(B, 116, 162); return { id:'d5', p:round(M, a, 50 - u * 5, 6), t:M.clone().setY(21), fov:60, roll:.05 };
  },
  draw(view, sim, n, k, wire) {
    wipe(view); if (!n.d) return; const { T3, G, V, col, f, o } = k, B = beatOf(sim, n), gl = wire ? 0xffffff : col.glow, x = f.x, z = f.z, dark = glide(B, 42, 50) * (1 - glide(B, n.E - 8, n.E - 1));
    // the lights go down: the city's own materials are dimmed while this frame is drawn and put back right after, so nothing can stay dark
    const lampOn = k.prop('lampA', () => { const m = new T3.Mesh(new T3.BufferGeometry().setFromPoints([V(0, -500, 0), V(0, -500, .01), V(.01, -500, 0)]), new T3.MeshBasicMaterial()); m.frustumCulled = false; m.renderOrder = -1e4; return m; }), lampOff = k.prop('lampB', () => { const m = new T3.Mesh(lampOn.geometry, new T3.MeshBasicMaterial({ transparent:true })); m.frustumCulled = false; m.renderOrder = 1e4; return m; });
    const L = [view.mMid.color, view.mThin.color, view.gm.uniforms.line.value, view.gm.uniforms.hot.value, view.bm.uniforms.c.value], put = q => L.forEach((c, i) => c.copy(q[i])); lampOn.onBeforeRender = () => { if (wire || !dark || L.was) return; L.was = L.map(c => c.clone()); L.forEach((c, i) => c.multiplyScalar(mix(1, [.34, .22, .3, .25, .5][i], dark))); }; lampOff.onAfterRender = () => { if (L.was) { put(L.was); L.was = null; } };
    // the dial
    const dial = k.prop('dial', () => { const g = new T3.Group(), flatM = (geo, name) => { geo.rotateX(-Math.PI / 2); const m = new T3.Mesh(geo, glow(k)); m.name = name; m.renderOrder = 2; g.add(m); return m; }; flatM(new T3.CircleGeometry(1, 72), 'fill'); flatM(new T3.RingGeometry(.985, 1, 96), 'rim'); flatM(new T3.RingGeometry(.80, .806, 96), 'in'); const p = []; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, h = i % 5 ? .003 : .011, r0 = i % 5 ? .94 : i % 15 ? .86 : .82, c = Math.cos(a), s = Math.sin(a), q = (r, w) => [c * r - s * w, s * r + c * w, 0]; p.push(...q(r0, -h), ...q(.972, -h), ...q(.972, h), ...q(r0, -h), ...q(.972, h), ...q(r0, h)); } const b = new T3.BufferGeometry(); b.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); flatM(b, 'marks'); return fixed(g); });
    { const r = mix(.1, 56, 1 - (1 - ramp(B, 42, 60)) ** 3), a = B < 42 ? 0 : 1 - glide(B, n.E - 6, n.E), pulse = 1 - (B - 18) % 24 / 24; dial.position.set(x, .5, z); dial.scale.setScalar(r); dial.rotation.y = -Math.atan2(n.d[1], n.d[0]); for (const m of dial.children) lit(m, m.name === 'in' ? 0xffffff : gl, a * { fill:.07 + pulse * .05, rim:.95, in:.35, marks:.55 + pulse * .4 }[m.name]); }
    // the scythe itself, grown round the one in his hands
    const g = dirgeG(B), fig = k.fig, big = k.prop('scythe', () => { const m = new T3.Mesh(fig.w.geometry, fig.body), l = fig.w.children[0], q = new l.constructor(l.geometry, fig.line); m.add(q); m.frustumCulled = q.frustumCulled = false; return m; }); fig.root.updateMatrixWorld(); if (g > 1.01) { fig.w.matrixWorld.decompose(big.position, big.quaternion, big.scale); big.scale.multiplyScalar(g); } else big.visible = false;
    const trail = k.prop('trail', () => { const p = [], c = []; for (let i = 0; i < 48; i++) for (const [q, r] of [[i, .3], [i, 1], [i + 1, 1], [i, .3], [i + 1, 1], [i + 1, .3]]) { const a = q / 48 * 2.1; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); const v = (1 - q / 48) ** 1.7 * (r > .5 ? .85 : .12); c.push(v, v, v); } const b = new T3.BufferGeometry(); b.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); b.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); return new T3.Mesh(b, new T3.MeshBasicMaterial({ vertexColors:true, transparent:true, blending:2, depthWrite:false, side:2, fog:false })); });
    if (B > 66 && B < 120) { trail.position.set(x, CUT * C - .1, z); trail.rotation.y = -(dirgePhi(n, B) - .62); trail.scale.setScalar(47); lit(trail, gl, ramp(B, 66, 74) * (1 - ramp(B, 112, 120)) * .8); } else trail.visible = false;
    { const m = k.prop('moon', () => new T3.Mesh(new T3.CircleGeometry(1, 48), glow(k))), u = glide(B, 124, 138) * (1 - ramp(B, n.E - 8, n.E - 3)); m.position.set(o.x, Math.max(o.y + 3, 24), o.z); m.quaternion.copy(view.cam.quaternion); m.scale.setScalar(13 + (1 - (B - 18) % 24 / 24) * 1.2); lit(m, gl, u * .13); }
    // everything above the cut, one mesh for each stroke of the clock
    if (n.b) for (let s = 0; s < 8; s++) { const l = n.b.filter(b => b.s === s && b.cut); if (!l.length) continue; const q = kept(view, n, k.prop('tops' + s, () => new T3.Group()), q => { const d = empty(); for (const b of l) pour(d, skinOf(b.b), at(b.x, CUT * C, b.z)); q.add(view.block(d)); }); q.position.set(...dirgeSlip(n, l[0], B)); q.visible = q.position.y > -50; }
  },
  event(view, e, sim, { R }) {
    const c = view.who(sim, e.by).glow, { x, y, z } = e, r = (...a) => view.ring(...a);
    switch (e.id) { case 'dark': r(x, .8, z, 60, c, [0, 1, 0], 34); r(x, .8, z, 40, 0xffffff, [0, 1, 0], 26); view.shake = 8; break; case 'grow': r(x, y, z, 9 + e.n * 5, e.n % 2 ? 0xffffff : c, null, 20); view.sparks(x, y + 2 + e.n * 5, z, 24, 1, c, [0, .8, 0], 24); view.shake = 5 + e.n * 2; break; case 'sweep': r(x, y, z, 50, c, [0, 1, 0], 34); view.shake = 10; break;
      case 'chime': for (const [a, b] of e.all.slice(0, 5)) { r(a, y, b, 12, c, [0, 1, 0], 20); for (let i = 0; i < 9; i++) view.sparks(a + R(-5, 5), y, b + R(-5, 5), 1, .8, i % 2 ? 0xffa63d : c, [R(-1, 1), .3, R(-1, 1)], 20); } view.slashes.push({ a:[x, y, z], b:[e.tx, e.ty, e.tz], t:20, n:20, c, r:.3 }); view.shake = Math.max(view.shake, 8); break;
      case 'hook': r(x, y, z, 14, 0xffffff, null, 20); view.star(x, y, z, 3.4); view.sparks(x, y, z, 40, 1.2, c, [0, 1.2, 0], 28); view.shake = 10; break; case 'moon': r(x, y, z, 26, c, null, 30); r(x, y, z, 17, 0xffffff, null, 24); view.star(x, y, z, 3); break; case 'fall': r(x, y, z, 22, 0xffffff, [0, 1, 0], 18); view.shake = 9; break; }
  },
  sound(m, e, t, X) {
    switch (e.id) { case 'dark': m.osc(t, 'sine', 210, 34, 1.1, .8, X); m.osc(t, 'sawtooth', 420, 40, .8, .14, X, 1400); break; case 'grow': m.osc(t, 'sawtooth', note(40 + e.n * 3), note(43 + e.n * 3), .2, .22, X, 1800); m.hiss(t, 'bandpass', 900 + e.n * 500, .18, .5, X); break; case 'sweep': m.hiss(t, 'bandpass', 320, 1.9, .8, X); m.osc(t, 'sawtooth', 46, 92, 1.9, .2, X, 700); break;
      case 'chime': for (const [c, v] of [[0, .22], [12, .12], [19, .07]]) m.bell(t, 52 + [0, 3, 7, 10, 12, 10, 7, 12][e.n] + c, 1.3, v, X); m.hiss(t, 'highpass', 3400, .1, .45, X); break; case 'hook': m.hiss(t, 'highpass', 2600, .14, .6, X); m.osc(t, 'sine', 110, 420, .7, .24, X); break; case 'moon': for (const c of [0, 3, 7, 12]) m.bell(t + c * .02, 76 + c, 1.4, .09, m.echo); break; case 'fall': m.osc(t, 'sine', 1300, 90, .16, .3, X); m.hiss(t, 'bandpass', 1800, .16, .6, X); break; }
  },
};
function dirgeSlip(n, b, B) { const t = Math.max(0, B - 72 - b.s * 6), a = Math.atan2(-n.d[1], -n.d[0]) - .45 - (b.s + .5) / 8 * TAU, u = 1 - Math.exp(-t / 14), fall = Math.max(0, B - 107 - b.s * .5); return [Math.sin(a) * 4.6 * u, .5 + 1.6 * u + Math.sin(t * .08 + b.s) * .4 * u - fall * fall * .14, -Math.cos(a) * 4.6 * u]; } // off along the stroke, hang there, and when the hand comes round they all drop out of sight through the dial

// ================================================================ SLAB: a round of applause with two buildings, two more on top, and down through all of it
const HB = 7, SEGS = [[0, 2], [2, 4], [4, 7]], slabTop = [HB * C, HB * C + 5 * C, HB * C + 9 * C], CLAPS = [66, 78, 90];
const slabGap = B => { let g = 17; for (const c of CLAPS) if (B >= c - 5) g = B < c ? mix(c === 66 ? 17 : 12, 5.05, ramp(B, c - 5, c) ** 2) : c === 90 ? 5.05 : mix(5.05, 12, glide(B, c + 1, c + 6)); return g; };
const slabM = (n, i, B) => { // where each of the four buildings is
  const b = n.b[i], [gx, gz] = n.g, [dx, dz] = n.d, sx = -dz, sz = dx, yaw = turn(0, 1, 0, -Math.atan2(sz, sx)), from = new Vector3(b.x, b.j0 * C, b.z), q0 = new Quaternion();
  if (i < 2) { const q = i ? 1 : -1, u = glide(B, b.at, b.at + 14), g = slabGap(B), low = B < 90 ? 3.4 : mix(3.4, 0, ramp(B, 91, 96) ** 2), to = new Vector3(gx + sx * g * q, low, gz + sz * g * q), tilt = B < 90 ? .3 * ramp(g, 5.05, 17) : 0, p = from.lerp(to, u); p.y += Math.sin(u * Math.PI) * 9 + ramp(B, b.at - 5, b.at) * .8 * (1 - u); const Q = q0.slerp(yaw, u).premultiply(turn(dx, 0, dz, q * tilt * u)); return at(p.x, p.y, p.z, Q); }
  const land = i === 2 ? 102 : 114, base = slabTop[i - 2], u = glide(B, land - 14, land - 5), v = ramp(B, land - 5, land) ** 2, p = from.lerp(new Vector3(gx, base + 9, gz), u); p.y += Math.sin(u * Math.PI) * 6; p.y = mix(p.y, base, v); return at(p.x, p.y, p.z, q0.slerp(yaw, u).multiply(turn(0, 1, 0, i === 2 ? .18 * u : -.22 * u)));
};
const slabFall = (n, B, gy) => { const top = slabTop[2], s = n.E - 24; return B < s ? top + Math.sin(ramp(B, s - 14, s) * Math.PI * .9) * 9 : mix(top + 2.6, gy + 1, ramp(B, s, n.E) ** 1.1); };
const SLAB = {
  place(sim, n) { n.d = inward(n); return [n.g[0] + n.d[0] * 7.4, 0, n.g[1] + n.d[1] * 7.4]; },
  tick(sim, n, f, o, T, k) {
    const { B, on } = clock(sim, n, T), { gx, gz } = k, [dx, dz] = n.d, sx = -dz, sz = dx, gy = sim.groundH(gx, gz), x0 = gx + dx * 7.4, z0 = gz + dz * 7.4; f.slab = 0;
    if (!n.b) { const l = near(sim, gx, gz, 70, 5), side = q => { const i = l.findIndex(t => ((t.x - gx) * sx + (t.z - gz) * sz) * q > 0); return l.splice(i < 0 ? 0 : i, 1)[0]; }, w = [side(-1), side(1), l.shift(), l.shift()]; n.b = w.map((t, i) => { const h = i < 2 ? HB : i === 2 ? 5 : 4, b = t ? { ...keep(t, 0, Math.min(t.h, h)), t:t.id } : { x:gx + dx * 40, z:gz + dz * 40, j0:0, cells:new Uint8Array(0) }; if (b.cells.length < h * N * N) { const c = new Uint8Array(h * N * N).fill(1); c.set(b.cells); b.cells = c; } b.h = h; b.at = [30, 42, 88, 100][i]; return b; }); for (const t of near(sim, gx, gz, 13, 1)) if (!n.b.some(b => b.t === t.id)) hush(sim, t); }
    n.b.forEach((b, i) => { if (on(b.at - 6)) { const t = sim.towers.get(b.t); if (t) { if (t.h > b.h) rubble(sim, cellsOf(keep(t, b.h)).map(c => [t.x + c[0], b.h * C + c[1], t.z + c[2]]), 5); hush(sim, t); } b.up = 1; k.fx('rip', { x:b.x, y:.6, z:b.z, n:i }); } });
    const hop = (a, b, h) => Math.sin(ramp(B, a, b) * Math.PI) * h; o.ground = true; o.fx = dx; o.fz = dz; o.x = gx; o.z = gz; o.y = gy; o.vx = o.vy = o.vz = 0;
    if (B < 92) { stand(f, x0, sim.groundH(x0, z0), z0, -dx, -dz, true); const c = CLAPS.some(c => B >= c - 3 && B < c + 3); k.pose(B < 24 ? 'idle' : B < 36 ? 'rip' : B < 46 ? 'launchw' : c ? 'claph' : 'clapw', c ? .75 : .3); k.foePose(B < 40 ? 'down' : B < 64 ? 'stagger' : c ? 'shield' : 'hit', c ? .7 : .2); if (on(...CLAPS)) { k.hit(); k.fx('clap', { x:gx, y:gy + 5, z:gz, sx, sz, n:B }); settle(sim, n.b[0], slabM(n, 0, B), (i, j) => i === 3 && j < 3, 4, [dx * .3, .4, dz * .3]); } if (on(96)) k.hit(); }
    else { // he rides each one down onto the pile
      const E = n.E, s = E - 24, u = glide(B, 92, 97), y = B < 102 ? mix(sim.groundH(x0, z0), slabTop[0] + 9 + 5 * C, u) + hop(92, 97, 4) : B < 108 ? slabTop[1] + hop(102, 109, 15) : 0, ride = i => slabM(n, i, B).elements[13] + n.b[i].h * C, Fy = B < 97 ? y : B < 102 ? ride(2) : B < 109 ? mix(slabTop[1], slabTop[2] + 9, glide(B, 102, 109)) + hop(102, 109, 5) : B < 115 ? ride(3) : slabFall(n, B, gy);
      stand(f, mix(x0, gx, u), Fy, mix(z0, gz, u), -dx, -dz, B >= 114 && B < s - 14); k.pose(B < 100 ? 'rise' : B < 104 ? 'heavyh' : B < 111 ? 'rise' : B < 118 ? 'heavyh' : B < s - 10 ? 'launchh' : B < s ? 'kfw' : 'kfh', .35); k.foePose('down', .2); o.ground = true;
      if (on(96)) k.fx('set', { x:gx, y:1, z:gz, n:0 }); if (on(102)) { k.hit(); k.fx('set', { x:gx, y:slabTop[0], z:gz, n:1 }); } if (on(114)) { k.hit(); k.fx('set', { x:gx, y:slabTop[1], z:gz, n:2 }); } if (on(s - 12)) k.fx('fist', { y:Fy + 6 });
      if (B >= s) { const q = f.y + 1.5; slabSegs(n).forEach(g => { if (!g.gone && q < g.y1 - 1.6) { g.gone = 1; for (const i of g.b) settle(sim, n.b[i], slabM(n, i, B), (a, j) => j >= g.j0 && j < g.j1, 44, [i < 2 ? sx * (i ? .5 : -.5) : dx * .3, .35, i < 2 ? sz * (i ? .5 : -.5) : dz * .3]); k.fx('floor', { x:gx, y:q, z:gz }); } }); if (on(s, s + 6, s + 12, s + 18)) k.hit(); } }
  },
  cam(view, sim, n, k) {
    const { V, G, A } = k, B = beatOf(sim, n), D = V(n.d[0], 0, n.d[1]), S = V(-n.d[1], 0, n.d[0]), a0 = Math.atan2(n.d[1], n.d[0]);
    if (B < 54) { const u = ramp(B, 18, 54); return { id:'s1', p:G.clone().addScaledVector(D, -11 - u * 3).addScaledVector(S, 3).setY(1.8), t:G.clone().addScaledVector(D, 5).setY(6 + u * 2.5), fov:66, roll:-.06 }; }
    if (B < 92) { const u = ramp(B, 54, 92), a = seat(sim, n, 's2', G, 27, 13, [G, A, G.clone().setY(16)], a0 + Math.PI, .55, 11); return { id:'s2', p:round(G, a, 29 - u * 4, 13), t:G.clone().setY(8), fov:62, roll:.05 }; }
    const s = n.E - 24; if (B < s) { const u = ramp(B, 92, s), a = seat(sim, n, 's3', G, 44, 8, [G.clone().setY(8), G.clone().setY(38), G.clone().setY(22)], a0 + 2.2, Math.PI, 14); if (B < s - 12) return { id:'s3', p:round(G, a + u * .15, 44, 6), t:G.clone().setY(16 + u * 9), fov:64, roll:-.06 }; return { id:'s4', p:A.clone().addScaledVector(D, -9).addScaledVector(S, -5).add(V(0, 7, 0)), t:A.clone().add(V(0, -.6, 0)), fov:58, roll:.18 }; } // from above him, the street a long way down
    const u = ramp(B, s, n.E), a = seat(sim, n, 's5', G, 34, 6, [G.clone().setY(6), G.clone().setY(34), G.clone().setY(18)], a0 + 2.6, Math.PI, 12); return { id:'s5', p:round(G, a, 36 - u * 6, 6 - u * 2), t:G.clone().setY(mix(28, 6, u)), fov:62, roll:.08 };
  },
  draw(view, sim, n, k, wire) {
    wipe(view); if (!n.b) return; const { T3, G, V, col, f } = k, B = beatOf(sim, n), gl = wire ? 0xffffff : col.glow; for (const [s, g] of slabSegs(n).entries()) for (const i of g.b) { const b = n.b[i]; if (!b.up || g.gone) continue; const m = kept(view, n, k.prop('seg' + s + '-' + i, () => new T3.Group()), m => m.add(view.block(skin(N, b.h, N, (a, j, c) => j >= g.j0 && j < g.j1 && b.cells[(j * N + c) * N + a], (a, j, c) => b.cells[(j * N + c) * N + a])))); pose(m, slabM(n, i, B)); }
    const s = n.E - 24; if (B > s - 12) { const u = B < s ? ramp(B, s - 12, s) : 1, y = f.y + (B < s ? 7.5 : 1), q = k.prop('fist', () => new T3.Mesh(new T3.OctahedronGeometry(1, 0), glow(k))); q.position.copy(B < s ? k.fig.joint('hR') : V(f.x, y, f.z)); q.scale.setScalar(.6 + u * 2 + Math.sin(B * 1.7) * .2); q.rotation.y = B * .2; lit(q, B % 4 < 2 ? 0xffffff : gl, .35 + u * .3); if (B >= s) { const c = k.prop('bore', () => { const g = new T3.CylinderGeometry(1, .55, 1, 6, 1, true); g.translate(0, .5, 0); return new T3.Mesh(g, glow(k)); }); c.position.set(f.x, y - 1, f.z); c.scale.set(3.4, 30, 3.4); c.rotation.y = B * .15; lit(c, gl, .3); } }
  },
  event(view, e, sim, { R }) {
    const c = view.who(sim, e.by).glow, { x, y, z } = e, r = (...a) => view.ring(...a);
    switch (e.id) { case 'rip': r(x, y, z, 17, 0xffb347, [0, 1, 0], 26); for (let i = 0; i < (e.n < 2 ? 26 : 8); i++) { const a = R(0, TAU); view.chunk(x + Math.cos(a) * 6, 1, z + Math.sin(a) * 6, Math.cos(a) * .2, R(.2, .9), Math.sin(a) * .2, R(.5, 1.8), 120); } view.sparks(x, 1, z, 40, 1, 0xffa63d, [0, 1, 0], 26); view.shake = 11; break;
      case 'clap': r(x, y, z, 26, 0xffffff, [e.sx, 0, e.sz], 24); r(x, y, z, 17, c, [e.sx, 0, e.sz], 20); r(x, .6, z, 22, 0xffb347, [0, 1, 0], 24); view.star(x, y, z, 4.4); for (let i = 0; i < 40; i++) { const a = R(0, TAU); view.sparks(x, y + R(-3, 8), z, 1, 1.5, i % 2 ? 0xffffff : c, [-e.sz * Math.cos(a), Math.sin(a), e.sx * Math.cos(a)], 24); } view.shake = 17; break;
      case 'set': r(x, y + .3, z, 24 - e.n * 3, 0xffb347, [0, 1, 0], 26); r(x, y + .3, z, 15, 0xffffff, [0, 1, 0], 20); for (let i = 0; i < 18; i++) { const a = R(0, TAU); view.chunk(x + Math.cos(a) * 8, y + .5, z + Math.sin(a) * 8, Math.cos(a) * .4, R(0, .4), Math.sin(a) * .4, R(.4, 1.3), 100); } view.shake = 15; break;
      case 'fist': r(x, y, z, 13, c, null, 18); view.shake = 6; break; case 'floor': r(x, y, z, 21, c, [0, 1, 0], 22); r(x, y, z, 13, 0xffffff, [0, 1, 0], 18); view.star(x, y, z, 3.6); view.sparks(x, y, z, 34, 1.7, 0xffa63d, null, 24); view.shake = Math.max(view.shake, 14); break; }
  },
  sound(m, e, t, X) {
    switch (e.id) { case 'rip': m.hiss(t, 'lowpass', 900, .5, .9, X); m.osc(t, 'sawtooth', 60, 190, .45, .24, X, 1100); break; case 'clap': for (const d of [0, .012, .026]) m.hiss(t + d, 'bandpass', 1300, .12, .8, X); m.osc(t, 'sine', 150, 28, .5, 1, X); break; case 'set': m.osc(t, 'sine', 120 + e.n * 16, 26, .55, 1, X); m.hiss(t, 'lowpass', 1000, .35, .9, X); break;
      case 'fist': m.osc(t, 'sawtooth', 80, 640, .2, .2, X, 2400); break; case 'floor': m.hiss(t, 'lowpass', 1700, .24, .9, X); m.osc(t, 'sine', 140, 30, .28, .9, X); break; }
  },
};
function slabSegs(n) { return n.segs ??= [{ b:[3], j0:2, j1:4, y1:slabTop[2] }, { b:[3], j0:0, j1:2, y1:slabTop[1] + 2 * C }, { b:[2], j0:2, j1:5, y1:slabTop[1] }, { b:[2], j0:0, j1:2, y1:slabTop[0] + 2 * C }, ...[2, 1, 0].map(i => ({ b:[0, 1], j0:SEGS[i][0], j1:SEGS[i][1], y1:SEGS[i][1] * C }))]; } // from the top down, a few floors each

export const SHOWS_B = { 8:VAULT, 9:WRECK, 10:DIRGE, 11:SLAB };

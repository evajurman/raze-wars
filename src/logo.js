// The RAZE WARS lettering: eight hand-cut letters built as breakable towers.
import * as T from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
// ---- logo alphabet: 12 units tall, hand cut, [advance width, outline, hole]
export const GLYPH = {
  R:[9.4, [[0,0],[0,12],[7,12],[9,10],[9,6.3],[7.3,4.7],[9.4,0],[6.1,0],[4.3,4.2],[3,4.2],[3,0]], [[3,6.7],[3,9.3],[5.4,9.3],[6,8.7],[6,7.3],[5.4,6.7]]],
  A:[10.4, [[0,0],[3.3,12],[7.1,12],[10.4,0],[7.2,0],[6.6,2.4],[3.8,2.4],[3.2,0]], [[4.4,4.9],[6,4.9],[5.2,8.3]]],
  Z:[9.2, [[0,12],[9.2,12],[9.2,9.2],[4.1,2.8],[9.2,2.8],[9.2,0],[0,0],[0,2.8],[5.1,9.2],[1.1,9.2]]],
  E:[8.4, [[0,0],[0,12],[8.4,12],[7.3,9.2],[3,9.2],[3,7.3],[7,7.3],[6.1,4.8],[3,4.8],[3,2.8],[7.3,2.8],[8.4,0]]],
  W:[13.4, [[0,12],[3.2,12],[4.4,4.9],[5.5,10],[7.9,10],[9,4.9],[10.2,12],[13.4,12],[11,0],[7.8,0],[6.7,4.9],[5.6,0],[2.4,0]]],
  S:[9, [[9,12],[2,12],[0,10],[0,6.7],[2,4.8],[6,4.8],[6,2.8],[0,2.8],[1.1,0],[7,0],[9,2],[9,5.5],[7,7.4],[3,7.4],[3,9.2],[7.9,9.2]]],
};
Object.assign(GLYPH, { // the rest of the fighters' names
  F:[8, [[0,0],[0,12],[8,12],[6.9,9.2],[3,9.2],[3,7.3],[6.8,7.3],[5.9,4.6],[3,4.6],[3,0]]],
  L:[7.6, [[0,0],[0,12],[3,12],[3,2.8],[7.6,2.8],[6.5,0]]],
  I:[3.2, [[0,0],[0,12],[3.2,12],[3.2,0]]],
  O:[9, [[0,2],[0,10],[2,12],[7,12],[9,10],[9,2],[7,0],[2,0]], [[3,3.4],[3.6,2.8],[5.4,2.8],[6,3.4],[6,8.6],[5.4,9.2],[3.6,9.2],[3,8.6]]],
  T:[9, [[0,12],[9,12],[9,9.2],[6.1,9.2],[6.1,0],[2.9,0],[2.9,9.2],[0,9.2]]],
  N:[9.8, [[0,0],[0,12],[3.1,12],[6.8,5.2],[6.8,12],[9.8,12],[9.8,0],[6.7,0],[3,6.8],[3,0]]],
  B:[9.2, [[0,0],[0,12],[7,12],[8.8,10.2],[8.8,7.6],[7.6,6.3],[9.2,4.8],[9.2,1.8],[7.4,0]], [[3,7.4],[3,9.4],[5.6,9.4],[6,9],[6,7.8],[5.6,7.4]], [[3,2.6],[3,4.8],[5.8,4.8],[6.3,4.3],[6.3,3.1],[5.8,2.6]]],
});
Object.assign(GLYPH, { // and the letters the melee fighters brought with them
  M:[12, [[0,0],[0,12],[3.2,12],[6,7.2],[8.8,12],[12,12],[12,0],[9,0],[9,6.8],[7,3.3],[5,3.3],[3,6.8],[3,0]]],
  P:[9, [[0,0],[0,12],[7,12],[9,10],[9,6.1],[7,4.1],[3,4.1],[3,0]], [[3,6.7],[3,9.3],[5.4,9.3],[6,8.7],[6,7.3],[5.4,6.7]]],
  C:[8.8, [[2,0],[0,2],[0,10],[2,12],[8.8,12],[7.7,9.2],[3.6,9.2],[3,8.6],[3,3.4],[3.6,2.8],[7.7,2.8],[8.8,0]]],
  H:[9.4, [[0,0],[0,12],[3,12],[3,7.4],[6.4,7.4],[6.4,12],[9.4,12],[9.4,0],[6.4,0],[6.4,4.7],[3,4.7],[3,0]]],
  V:[10.4, [[0,12],[3.3,12],[5.2,4.2],[7.1,12],[10.4,12],[7.1,0],[3.3,0]]],
  U:[9, [[0,12],[3,12],[3,3.4],[3.6,2.8],[5.4,2.8],[6,3.4],[6,12],[9,12],[9,2],[7,0],[2,0],[0,2]]],
  K:[9.6, [[0,0],[0,12],[3,12],[3,7.8],[4.1,7.8],[6.2,12],[9.5,12],[6.6,6.3],[9.6,0],[6.3,0],[4.2,4.8],[3,4.8],[3,0]]],
  D:[9.2, [[0,0],[0,12],[6.8,12],[9.2,9.6],[9.2,2.4],[6.8,0]], [[3,2.8],[3,9.2],[5.5,9.2],[6.2,8.5],[6.2,3.5],[5.5,2.8]]],
  G:[9.2, [[2,0],[0,2],[0,10],[2,12],[9.2,12],[8.1,9.2],[3.6,9.2],[3,8.6],[3,3.4],[3.6,2.8],[6.2,2.8],[6.2,4.5],[4.6,4.5],[5.5,7],[9.2,7],[9.2,2],[7.2,0]]],
});
const KERN = { WARS:[-2.4, .45, .45], FLARE:[0, -.9, 0, 0], VAULT:[-2.6, -.2, 0, -1.7], SLAB:[0, -.9, 0], SEVER:[0, -.4, -.4, 0], TEMPO:[-.3, 0, 0, 0], TIMBER:[-.2, 0, 0, 0, 0] }; // extra space after each letter: W and A lean the same way, so an even gap looks like a hole
export const spots = (w, gap = 1) => { let x = 0; return [...w].map((c, i) => { const at = x; x += GLYPH[c][0] + gap + (KERN[w]?.[i] ?? 0); return at; }); }; // where each letter starts
export const wordW = (w, gap = 1) => spots(w, gap).at(-1) + GLYPH[w.at(-1)][0];
const inPoly = (x, y, loops) => { let o = false; for (const l of loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [c, d] = l[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) o = !o; } return o; };
function clip(p, x0, y0, x1, y1) { for (const [a, b, s] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]) { const o = []; for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length], da = (A[a] - b) * s, db = (B[a] - b) * s; if (da >= 0) o.push(A); if (da * db < 0) { const t = da / (da - db); o.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } } p = o; if (!p.length) return p; } return p; }
// a letter as a breakable tower: cells cut to the outline. has(x,y,k) says whether a cell survives
export function letter(c, { cell = 1.2, nz = 3, dz = cell, has = () => true } = {}) {
  const loops = GLYPH[c].slice(1), w = GLYPH[c][0], out = { front:[], side:[], inner:[], thin:[], mid:[], hot:[] }, nx = Math.ceil(w / cell), ny = Math.ceil(12 / cell), D = nz * dz;
  const H = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz && has((i + .5) * cell, (j + .5) * cell, k);
  const v = l => l.map(([x, y]) => new T.Vector2(x, y)), o = v(loops[0]), hs = loops.slice(1).map(v); if (T.ShapeUtils.isClockWise(o)) o.reverse(); const all = [...o, ...hs.flat()], tris = T.ShapeUtils.triangulateShape(o, hs).map(t => t.map(i => [all[i].x, all[i].y]));
  const z = k => D / 2 - k * dz, quad = (l, a, b, z0, z1) => l.push(a[0], a[1], z0, b[0], b[1], z0, b[0], b[1], z1, a[0], a[1], z0, b[0], b[1], z1, a[0], a[1], z1);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x0 = i * cell, y0 = j * cell, x1 = x0 + cell, y1 = y0 + cell; const polys = tris.map(t => clip(t, x0, y0, x1, y1)).filter(p => p.length > 2); if (!polys.length) continue;
    for (let k = 0; k < nz; k++) if (H(i, j, k)) for (const [kk, zz] of [[k - 1, z(k)], [k + 1, z(k + 1)]]) if (!H(i, j, kk)) { const br = kk >= 0 && kk < nz, l = br ? out.inner : out.front; for (const p of polys) for (let q = 1; q < p.length - 1; q++) for (const a of [p[0], p[q], p[q + 1]]) l.push(a[0], a[1], zz); } }
  // cell borders
  const span = (A, B, fn) => { const ts = [0, 1]; for (const l of loops) for (let i = 0; i < l.length; i++) { const P = l[i], Q = l[(i + 1) % l.length], d1x = B[0] - A[0], d1y = B[1] - A[1], d2x = Q[0] - P[0], d2y = Q[1] - P[1], den = d1x * d2y - d1y * d2x; if (Math.abs(den) < 1e-9) continue; const t = ((P[0] - A[0]) * d2y - (P[1] - A[1]) * d2x) / den, u = ((P[0] - A[0]) * d1y - (P[1] - A[1]) * d1x) / den; if (t > 0 && t < 1 && u >= -1e-9 && u <= 1 + 1e-9) ts.push(t); }
    ts.sort((a, b) => a - b); for (let i = 0; i < ts.length - 1; i++) { if (ts[i + 1] - ts[i] < 1e-4) continue; const m = (ts[i] + ts[i + 1]) / 2, at = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], M = at(m); if (inPoly(M[0] + 1e-4, M[1] + 2e-4, loops)) fn(at(ts[i]), at(ts[i + 1])); } };
  const seg = (l, a, b, zz) => l.push(a[0], a[1], zz, b[0], b[1], zz), rib = (l, a, z0, z1) => l.push(a[0], a[1], z0, a[0], a[1], z1);
  const border = (A, B, c0, c1) => span(A, B, (a, b) => { for (let k = 0; k < nz; k++) { const p = H(...c0, k), q = H(...c1, k); if (p && q) { for (const [kk, zz] of [[k - 1, z(k)], [k + 1, z(k + 1)]]) { const e = !H(...c0, kk) || !H(...c1, kk); if (e) seg(kk >= 0 && kk < nz ? out.hot : out.thin, a, b, zz); } } else if (p || q) { quad(out.inner, a, b, z(k), z(k + 1)); seg(out.hot, a, b, z(k)); seg(out.hot, a, b, z(k + 1)); rib(out.hot, a, z(k), z(k + 1)); rib(out.hot, b, z(k), z(k + 1)); } } });
  for (let i = 1; i < nx; i++) for (let j = 0; j < ny; j++) border([i * cell, j * cell], [i * cell, (j + 1) * cell], [i - 1, j], [i, j]);
  for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) border([i * cell, j * cell], [(i + 1) * cell, j * cell], [i, j - 1], [i, j]);
  // outline walls
  for (const l of loops) for (let i = 0; i < l.length; i++) { const P = l[i], Q = l[(i + 1) % l.length], dx = Q[0] - P[0], dy = Q[1] - P[1], L = Math.hypot(dx, dy), ts = [0, 1]; for (const [d, p0] of [[dx, P[0]], [dy, P[1]]]) if (Math.abs(d) > 1e-6) for (let n = 0; n < 40; n++) { const t = (n * cell - p0) / d; if (t > 1e-4 && t < 1 - 1e-4) ts.push(t); } ts.sort((a, b) => a - b);
    let [nX, nY] = [-dy / L, dx / L]; if (!inPoly(P[0] + dx * .5 + nX * .01, P[1] + dy * .5 + nY * .01, loops)) { nX = -nX; nY = -nY; }
    for (let q = 0; q < ts.length - 1; q++) { const m = (ts[q] + ts[q + 1]) / 2, at = t => [P[0] + dx * t, P[1] + dy * t], M = at(m), a = at(ts[q]), b = at(ts[q + 1]), ci = Math.floor((M[0] + nX * .01) / cell), cj = Math.floor((M[1] + nY * .01) / cell);
      for (let k = 0; k < nz; k++) if (H(ci, cj, k)) { quad(out.side, a, b, z(k), z(k + 1)); for (const [kk, zz] of [[k - 1, z(k)], [k + 1, z(k + 1)]]) seg(kk < 0 || kk >= nz ? out.mid : H(ci, cj, kk) ? out.thin : out.hot, a, b, zz); if (q === 0) rib(out.mid, a, z(k), z(k + 1)); else rib(out.thin, a, z(k), z(k + 1)); if (q === ts.length - 2) rib(out.mid, b, z(k), z(k + 1)); } } }
  return out;
}
export const off = { side:2, polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:1 };
export function build(d, mats) { const g = new T.Group(); for (const k in d) { const p = d[k], m = mats[k]; if (!m || !p.length) continue; if (m.isLineMaterial) { const e = new LineSegmentsGeometry(); e.setPositions(p); const l = new LineSegments2(e, m); l.frustumCulled = false; g.add(l); } else { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.computeVertexNormals(); g.add(new T.Mesh(b, m)); } } return g; }

export function streaks(list, res) { const p = [], c = []; for (const s of list) { const k = new T.Color(s.c), e = k.clone().multiplyScalar(.05); p.push(...s.a, ...s.b); c.push(k.r, k.g, k.b, e.r, e.g, e.b); } const g = new LineSegmentsGeometry(); g.setPositions(p); g.setColors(c); const l = new LineSegments2(g, new LineMaterial({ vertexColors:true, linewidth:2.6, resolution:res, transparent:true, blending:2, depthWrite:false })); l.frustumCulled = false; l.renderOrder = -1; return l; }
export const hexRing = (r, th, color) => new T.Mesh(new T.RingGeometry(r - th, r, 6), new T.MeshBasicMaterial({ color, side:2, transparent:true, blending:2, depthWrite:false, fog:false }));

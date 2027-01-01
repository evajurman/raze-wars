// Cracks in the dome and the floor. Each hard landing in the same place makes them longer and hotter, so everyone can see where the next one goes through.
import * as T from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'; import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'; import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { RADIUS } from './sim.js'; import { FEEL as F } from './tune.js';
const V = (x, y, z) => new T.Vector3(x, y, z), hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const SKY = [[0x8fd4ff, 1, 9, 2], [0xcfeeff, 1.5, 15, 2.8], [0xffb347, 2, 23, 3.8]], EARTH = [[0xc86a24, 1, 7, 2], [0xff8a2a, 1.5, 10, 2.8], [0xffd080, 2, 14, 3.8]]; // colour, brightness, reach, line width for each stage
export class Cracks {
  constructor(view) { this.v = view; this.list = new Map(); }
  clear() { for (const q of this.list.values()) this.drop(q); this.list.clear(); }
  drop(q) { this.v.sc.remove(q.m); q.m.geometry.dispose(); q.mat.dispose(); this.v.extra = this.v.extra.filter(m => m !== q.mat); }
  build(c, sim) { // rays that zigzag outward, and on glass a web between them. The same seed every time, so a crack grows instead of changing shape
    const sky = c.kind === 'sky', all = sky ? SKY : EARTH, limit = sky ? F.domeHits : F.floorHits, st = all[Math.round((Math.min(c.n, limit - 1) - 1) / Math.max(1, limit - 2) * (all.length - 1))], [, , reach] = st, rays = sky ? 9 : 8, N = sky ? V(c.x, c.y / .9, c.z).normalize() : V(0, 1, 0), A = V(0, 1, 0).cross(N).lengthSq() < .01 ? V(1, 0, 0) : V(0, 1, 0).cross(N).normalize(), B = N.clone().cross(A).normalize(), O = V(c.x, c.y, c.z), p = [];
    const at = (a, r) => { const q = O.clone().addScaledVector(A, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r); if (sky) { q.y = Math.max(.25, q.y); const k = (RADIUS - .5) / Math.hypot(q.x, q.y / .95, q.z); q.multiplyScalar(k); } else q.y = sim.groundH(q.x, q.z) + .3; return q; }, seg = (a, b) => p.push(a.x, a.y, a.z, b.x, b.y, b.z), ring = [];
    for (let i = 0; i < rays; i++) { const s = c.id * 31 + i * 7, a0 = (i + hash(s) * .7) / rays * Math.PI * 2, L = reach * (.6 + hash(s + 1) * .7), steps = 6, pts = [at(a0, sky ? 0 : 1.2)]; for (let j = 1; j <= steps; j++) { const r = L * j / steps, a = a0 + (hash(s + j * 3) - .5) * .55 * (1 - j / steps * .5); pts.push(at(a, r)); seg(pts[j - 1], pts[j]); if (j > 1 && j < steps && hash(s + j * 5) > .45) { const d = a + (hash(s + j) > .5 ? 1 : -1) * .5; seg(pts[j], at(d, r + L * .22)); } } ring.push(pts); }
    if (sky) for (const j of c.n > 1 ? [1, 2, 4] : [1, 3]) for (let i = 0; i < rays; i++) if (hash(c.id + i * 3 + j) > .18) seg(ring[i][j], ring[(i + 1) % rays][j]);
    const g = new LineSegmentsGeometry(); g.setPositions(p); return [g, st];
  }
  hit(c, sim) { // called for every new blow to the same spot
    const old = this.list.get(c.id); if (old) this.drop(old); const [g, [col, k, , w]] = this.build(c, sim), mat = new LineMaterial({ color:0xffffff, linewidth:w, fog:false, transparent:true, resolution:this.v.res }), m = new LineSegments2(g, mat); m.frustumCulled = false; (this.v.extra ??= []).push(mat); this.v.sc.add(m); this.list.set(c.id, { c:{ ...c }, m, mat, col:new T.Color(col).multiplyScalar(k), hot:1 });
  }
  settle(sim) { for (const q of this.list.values()) if (q.c.kind === 'earth') { q.m.geometry.dispose(); q.m.geometry = this.build(q.c, sim)[0]; } } // the floor moved: lie back down on it
  tick(sim) {
    for (const q of this.list.values()) { const last = q.c.n >= (q.c.kind === 'sky' ? F.domeHits : F.floorHits) - 1, b = last ? (1 - sim.t % 24 / 24) ** 2 * .7 : 0; q.hot *= .93; q.mat.color.copy(q.col).multiplyScalar(.8 + b + q.hot * 1.6); q.m.visible = !sim.stage && !(sim.out && sim.out.hit && q.c.kind === 'sky' && q.c.n >= F.domeHits);
      if (last && sim.t % 8 === 0 && !sim.out) { const { x, y, z } = q.c, sky = q.c.kind === 'sky', r = Math.hypot(x, z) || 1; this.v.sparks(x + (Math.random() - .5) * 8, sky ? Math.max(1, y + (Math.random() - .5) * 8) : sim.groundH(x, z) + .5, z + (Math.random() - .5) * 8, 3, .35, q.col, sky ? [-x / r * .7, .1, -z / r * .7] : [0, 1, 0], 26); } }
  }
}

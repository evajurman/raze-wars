// The dark aura: jagged flames that climb off a shadow fighter. A black core in front, their own colour burning behind it.
import * as T from 'three';
const N = 46, hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
export class Aura {
  constructor(scene) { // two layers of the same flames: light behind, black in front
    this.l = [[2, 1], [1, 0]].map(([blending, lit]) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 9), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(N * 9), 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors:true, transparent:true, opacity:lit ? 1 : .82, blending, depthWrite:false, side:2, fog:false })); m.frustumCulled = false; m.visible = false; m.renderOrder = lit ? 0 : 1; scene.add(m); return { m, lit }; });
  }
  draw(f, fig, sim, cam) {
    for (const { m } of this.l) m.visible = !!f && f.y > -100; if (!f) return; const c = new T.Color(fig.col.aura), e = cam.matrixWorld.elements, rx = e[0], rz = e[2], sz = fig.root.scale.x, hot = f.state === 'charge' || f.final ? 1.5 : 1;
    for (const { m, lit } of this.l) { const P = m.geometry.attributes.position, K = m.geometry.attributes.color; for (let i = 0; i < N; i++) {
      const life = 20 + hash(i) * 22, t = sim.t * .9 + hash(i + 9) * 50, u = t % life / life, r = Math.floor(t / life) * 7 + i, a = hash(r + 1) * 6.28, q = (.3 + hash(r + 2) * .95) * sz * (1 - u * .5), x = f.x + Math.cos(a) * q - f.vx * u * 7, z = f.z + Math.sin(a) * q - f.vz * u * 7, y = f.y + (hash(r + 3) * 2.1 - .2) * sz + u * 2.3 * sz * hot - f.vy * u * 5, k = Math.sin(u * Math.PI), w = (lit ? .34 : .2) * sz * k, h = (.5 + hash(r + 4)) * (lit ? 1.15 : .75) * sz * k * hot, lean = (hash(r + 5) - .5) * .5 * sz;
      P.setXYZ(i * 3, x - rx * w, y, z - rz * w); P.setXYZ(i * 3 + 1, x + rx * w, y, z + rz * w); P.setXYZ(i * 3 + 2, x + rx * lean, y + h, z + rz * lean); for (let j = 0; j < 3; j++) { const b = lit ? j < 2 ? k * 1.1 : .12 : 0; K.setXYZ(i * 3 + j, c.r * b, c.g * b, c.b * b); } } P.needsUpdate = K.needsUpdate = true; }
  }
}

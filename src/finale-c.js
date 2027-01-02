// The round-ending supers of FANG and RAIL. See shows.js for the contract, and finale-b.js for the clock: B runs on the music, beats at 18 42 66 90 114 138 162, sixteenths every 6, n.E is the frame of the last blow.
import { sin, cos, atan2, hypot, pow } from './math.js';
import { clock, stand, inward, ramp, glide, mix, ease, beatOf, seat, round, flat, glow, lit, fixed, wipe } from './finale-b.js';
const len = hypot, TAU = Math.PI * 2, EDGE = 77, inside = (x, z) => { const r = len(x, z), k = r > EDGE ? EDGE / r : 1; return [x * k, z * k]; };
const swept = (p, B, f) => { for (let b = Math.max(p, B - 12) + 1; b <= B; b++) f(b); }; // every frame since the last one, so a freeze leaves no gaps
// ================================================================ FANG: a bow, a howl, and the moon comes up. Eight passes as the wolf, then out of the moon as FANG again with one heel
const PASS = 8, passAt = i => 66 + i * 6, RUN = 17, rim = (n, i) => atan2(n.d[1], n.d[0]) + i * (Math.PI + .72); // pass i comes from rim(i), goes through them at passAt(i), and ends at rim(i + 1)
const prowl = (n, B) => { // where the wolf is during the passes
  const q = (B - 63) / 6, i = Math.max(0, Math.min(PASS - 1, Math.floor(q))), u = Math.max(0, Math.min(1, q - i)), [gx, gz] = n.g, a = rim(n, u < .5 ? i : i + 1), r = Math.abs(u - .5) * 2 * RUN, [x, z] = inside(gx + cos(a) * r, gz + sin(a) * r), s = u < .5 ? -1 : 1; return { x, z, dx:cos(a) * s, dz:sin(a) * s, r };
};
const FANG = {
  place(sim, n) { n.d = inward(n); return [n.g[0] + n.d[0] * 11, 0, n.g[1] + n.d[1] * 11]; },
  tick(sim, n, f, o, T, k) {
    const was = n.pb ?? T - 1, { B, on } = clock(sim, n, T), { gx, gz } = k, [dx, dz] = n.d, gy = sim.groundH(gx, gz), x0 = n.a[0], z0 = n.a[2], end = n.E;
    f.wolf = B >= 42 && B < 132 ? 1 : 0; n.ribbon = B >= 62 && B < 114 || B > end - 9 ? 1 : 0; o.fx = dx; o.fz = dz; o.vx = o.vz = 0;
    if (B < 60) { stand(f, x0, sim.groundH(x0, z0), z0, -dx, -dz, true); k.pose(B < 22 ? 'idle' : B < 34 ? 'bow' : B < 42 ? 'palmw' : B < 56 ? 'howl' : 'charge', B < 42 ? .18 : .4); if (on(24)) k.fx('bow'); if (on(42)) k.fx('howl', { y:f.y + 4 }); k.foePose(B < 34 ? 'down' : 'stagger', .12); }
    else if (B < 111) {
      const p = B < 63 ? null : prowl(n, B); if (p) { swept(was, B, b => { if (b >= 63) { const q = prowl(n, b); k.bore(q.x, 2.6, q.z, 3.2); } }); stand(f, p.x, sim.groundH(p.x, p.z), p.z, p.dx, p.dz, p.r > 5); } else { const u = (B - 60) / 3; stand(f, mix(x0, gx + dx * RUN, u), 0, mix(z0, gz + dz * RUN, u), -dx, -dz, true); } k.pose(p && p.r < 7 ? 'l1h' : 'dash', .6);
      for (let i = 0; i < PASS; i++) if (on(passAt(i))) { k.hit(); k.fx('rip', { n:i, x:gx, y:gy + 3 + i * .45, z:gz, dx:p?.dx ?? 1, dz:p?.dz ?? 0 }); } const h = ramp(B, 66, 108); o.y = gy + h * 4; k.foePose(B % 12 < 6 ? 'hit' : 'hurled', .5); const a = B * .35; if (B > 66) { o.fx = cos(a); o.fz = sin(a); }
    } else { // up in front of the moon, and down again
      const p0 = prowl(n, 111), u = ramp(B, 111, 134), v = ease(u), fall = pow(ramp(B, end - 9, end), 1.7), top = 33 + sin(Math.min(1, ramp(B, 134, end - 9)) * Math.PI) * 1.2, x1 = gx + dx * 13, z1 = gz + dz * 13;
      stand(f, mix(mix(p0.x, x1, v), gx + dx * 2.4, fall), mix(mix(0, top, v), gy + 1.2, fall), mix(mix(p0.z, z1, v), gz + dz * 2.4, fall), -dx, -dz); if (B > end - 9) f.vx = f.vz = 0;
      k.pose(B < 132 ? 'pounce' : B < 142 ? 'rise' : B < end - 4 ? 'kdw' : 'kdh', B < end - 4 ? .25 : .8); o.y = Math.max(gy, gy + 4 - pow(ramp(B, 111, 122), 2) * 4); k.foePose(B < 122 ? 'hurled' : 'stagger', .14);
      if (on(114)) k.fx('leap', { x:p0.x, z:p0.z, y:1 }); if (on(132)) { k.fx('back'); } if (on(138, 144, 150)) { k.hit(); k.fx('bleed', { x:gx, y:gy + 3, z:gz }); } if (on(end - 9)) k.fx('drop');
    }
  },
  cam(view, sim, n, k) {
    const { V, G, A, f } = k, B = beatOf(sim, n), D = V(n.d[0], 0, n.d[1]), S = V(-n.d[1], 0, n.d[0]), a0 = atan2(n.d[1], n.d[0]), P = V(n.a[0], sim.groundH(n.a[0], n.a[2]), n.a[2]);
    if (B < 42) { const u = ramp(B, 18, 42); return { id:'f1', p:flat(P, D, -12 + u * 1.5, 2.2).addScaledVector(S, 4.5), t:flat(P, D, 0, 3), fov:48, roll:0 }; }
    if (B < 63) { const u = ramp(B, 42, 63); return { id:'f2', p:flat(P, D, -8.5 - u * 2, 1).addScaledVector(S, -3.4), t:flat(P, D, 0, 5 + u), fov:62, roll:-.06 }; }
    if (B < 111) { const u = ramp(B, 63, 111), a = seat(sim, n, 'f3', G, 25, 13, [G, V(G.x, 7, G.z)], a0 + 2); return { id:'f3', p:round(G, a + u * .5, 25 - u * 3, 13 + u * 4), t:V(G.x, G.y + 4, G.z), fov:60, roll:sin(u * 9) * .06 }; }
    const a = seat(sim, n, 'f4', G, 19, 1.6, [V(f.x, 30, f.z), G], a0 + Math.PI, 1), u = ramp(B, 111, 134), down = pow(ramp(B, n.E - 9, n.E), 1.7); return { id:'f4', p:round(G, a, 19, 1.6), t:V(mix(G.x, f.x, .7), mix(mix(8, f.y * .8, u), 6, down), mix(G.z, f.z, .7)), fov:mix(64, 52, u) + down * 14, roll:.05 };
  },
  draw(view, sim, n, k, wire) {
    wipe(view); const { T3, V, G, col, f } = k, B = beatOf(sim, n), c = view.cam; if (B < 30 || !n.d) return; const gl = wire ? 0xffffff : col.glow;
    { // the moon stands behind FANG wherever the camera goes
      const up = glide(B, 36, 64), m = k.prop('moon', () => { const g = new T3.Group(), disc = new T3.Mesh(new T3.CircleGeometry(1, 48), new T3.MeshBasicMaterial({ fog:false, depthWrite:false, transparent:true })), R = (a, b, o) => { const q = new T3.Mesh(new T3.RingGeometry(a, b, 48), glow(k)); q.userData.o = o; return q; }; g.add(disc, R(1, 1.03, .9), R(1.03, 1.22, .16), R(1.22, 1.6, .07)); for (const [x, y, r] of [[-.35, .3, .2], [.25, .45, .12], [.3, -.25, .26], [-.2, -.45, .14], [-.62, -.1, .1]]) { const q = new T3.Mesh(new T3.RingGeometry(r * .88, r, 7), glow(k)); q.position.set(x, y, .01); q.userData.o = .3; g.add(q); } g.traverse(q => { q.renderOrder = -2; }); return fixed(g); });
      const d = V(n.d[0], B < 66 ? .4 : .12, n.d[1]); if (B >= 111) d.set(f.x, Math.max(f.y, 24) + 3, f.z).sub(c.position); d.normalize(); m.position.copy(c.position).addScaledVector(d, 170); m.position.y -= (1 - up) * 90; m.scale.setScalar(B >= 111 ? 42 + ramp(B, 111, 150) * 12 : 40); m.quaternion.copy(c.quaternion);
      m.children[0].material.color.set(wire ? 0xffffff : col.glow).multiplyScalar(wire ? .8 : .2); m.children.slice(1).forEach(q => lit(q, wire ? 0xffffff : col.edge, q.userData.o)); }
    // three claw marks for every pass. They hang in the air and all burn again before the last blow
    for (let i = 0; i < PASS; i++) { const t = B - passAt(i), g = k.prop('claw' + i, () => { const g = new T3.Group(); for (let j = 0; j < 3; j++) { const s = new T3.BufferGeometry(); s.setAttribute('position', new T3.Float32BufferAttribute([-1,0,0, 0,.5,0, 1,0,0, -1,0,0, 1,0,0, 0,-.5,0], 3)); g.add(new T3.Mesh(s, glow(k))); } return fixed(g); }); g.visible = t >= 0 && B < n.E; if (!g.visible) continue;
      const a = rim(n, i + 1), flare = B > n.E - 9 ? 1 : .24, o = Math.max(flare, 1 - t / 14), L = Math.min(1, (t + 1) / 3) * 11; g.position.set(G.x, G.y + 3 + i * .45, G.z); g.rotation.set(0, -a, (i % 2 ? 1 : -1) * (.35 + i % 3 * .22), 'YXZ'); g.children.forEach((q, j) => { q.position.set((j - 1) * 1.2, (j - 1) * 1.7, 0); q.scale.set(L * (j === 1 ? 1 : .8), .75 * (.5 + o * .6), 1); lit(q, t < 4 ? 0xffffff : gl, o * .9); }); }
  },
  event(view, e, sim, { R }) {
    const c = view.who(sim, e.by).glow, { x, y, z } = e, r = (...a) => view.ring(...a);
    switch (e.id) { case 'bow': r(x, .4, z, 8, c, [0, 1, 0], 24); break; case 'howl': for (let i = 0; i < 6; i++) r(x, y + i * .8, z, 12 + i * 11, i % 2 ? 0xffffff : c, [0, 1, 0], 24 + i * 7); view.star(x, y, z, 4); view.sparks(x, y, z, 70, 1.5, c, [0, 1, 0], 30); view.shake = 16; break;
      case 'rip': r(x, y, z, 11, e.n % 2 ? 0xffffff : c, [e.dx, .4, e.dz], 16); view.star(x, y, z, 2.6); view.sparks(x, y, z, 34, 1.5, e.n % 2 ? c : 0xffffff, [e.dx * 1.2, .2, e.dz * 1.2], 20); view.shake = Math.max(view.shake, 8 + e.n * .7); break;
      case 'leap': r(x, .5, z, 20, c, [0, 1, 0], 24); for (let i = 0; i < 12; i++) view.chunk(x + R(-2, 2), 1, z + R(-2, 2), R(-.3, .3), R(.3, .8), R(-.3, .3), R(.4, 1.2), 100); view.shake = 12; break;
      case 'back': r(x, y, z, 16, 0xffffff, null, 22); r(x, y, z, 24, c, null, 28); view.star(x, y, z, 3.4); view.sparks(x, y, z, 60, 1.1, c, null, 34); break; case 'bleed': view.sparks(x, y, z, 30, 1.2, c, null, 20); r(x, y, z, 8, c, null, 14); view.shake = Math.max(view.shake, 5); break; case 'drop': r(x, y, z, 12, 0xffffff, [0, 1, 0], 14); break; }
  },
  sound(m, e, t, X) {
    const hz = v => 440 * pow(2, (v - 69) / 12);
    switch (e.id) { case 'bow': m.osc(t, 'sine', 120, 48, .5, .6, X); m.hiss(t, 'lowpass', 500, .1, .5, X); break; case 'howl': howl(m, t, 1.3, .34, X); howl(m, t + .12, 1.2, .14, m.echo); m.osc(t, 'sine', 90, 36, .7, .6, X); break;
      case 'rip': for (let i = 0; i < 3; i++) m.hiss(t + i * .018, 'bandpass', 2400 + i * 900, .09, .5, X); m.osc(t, 'sawtooth', hz(64 + [0, 3, 5, 7, 10, 12, 15, 19][e.n]), hz(52 + e.n), .16, .2, X, 5000); m.osc(t, 'sine', 150, 50, .14, .45, X); break;
      case 'leap': m.hiss(t, 'bandpass', 600, .8, .5, X); m.osc(t, 'triangle', 90, 620, .8, .2, X); break; case 'back': for (const [i, v] of [76, 83, 88].entries()) m.bell(t + i * .04, v, 1.2, .09, X); break; case 'bleed': m.hiss(t, 'highpass', 3600, .1, .3, X); break; case 'drop': m.hiss(t, 'bandpass', 1400, .2, .8, X); m.osc(t, 'sawtooth', 900, 90, .18, .2, X, 4000); break; }
  },
};
export const howl = (m, t, d, v, to) => { for (const [k, q] of [[1, 1], [2.01, .3], [3.02, .1]]) { m.osc(t, 'triangle', 260 * k, 620 * k, d * .36, v * q, to); m.osc(t + d * .2, 'sine', 610 * k, 560 * k, d * .6, v * q, to); m.osc(t + d * .62, 'sine', 560 * k, 330 * k, d * .5, v * q * .7, to); } };
// ================================================================ RAIL: a ring, a star, and a loop over the top. The line stays lit, so at the end you see what was being drawn
const R0 = 25, CROSS = 5, crossAt = i => 72 + i * 12, LAPS = 1.4;
function track(n, B) { // where RAIL is at any moment. y is the height over the street
  const [gx, gz] = n.g, a0 = atan2(n.d[1], n.d[0]), ring = a0 + LAPS * TAU; let a, r, y = 0;
  if (B < 68.5) { const u = ramp(B, 24, 68.5); a = a0 + LAPS * TAU * u * (.55 + .45 * u); r = mix(13, R0, glide(B, 24, 50)); }
  else if (B < 126) { const q = (B - 68.5) / 12, i = Math.min(CROSS - 1, Math.floor(q)), t = B - 68.5 - i * 12, b = ring + i * (Math.PI + TAU / 10); if (t < 7) { r = R0 * (1 - t / 3.5); a = b; if (r < 0) { r = -r; a += Math.PI; } } else { r = R0; a = b + Math.PI + TAU / 10 * Math.min(1, (t - 7) / 5); } }
  else { const w = Math.PI * (.52 * glide(B, 126, 146) + .06 * ramp(B, 146, n.E - 9) + .42 * pow(ramp(B, n.E - 9, n.E), 1.5)); a = ring + CROSS * (Math.PI + TAU / 10); r = R0 * (.5 + .5 * cos(w)); y = 36 * sin(w); }
  const [x, z] = inside(gx + cos(a) * r, gz + sin(a) * r); return { x, y, z, a };
}
const RAIL = {
  place(sim, n) { n.d = inward(n); return [n.g[0] + n.d[0] * 13, 0, n.g[1] + n.d[1] * 13]; },
  tick(sim, n, f, o, T, k) {
    const was = n.pb ?? T - 1, { B, on } = clock(sim, n, T), { gx, gz } = k, gy = sim.groundH(gx, gz), p = track(n, B), q = track(n, B - 1), up = p.y > .1, vx = p.x - q.x, vz = p.z - q.z, go = len(vx, vz) > .05;
    swept(was, B, b => { const s = track(n, b); if (s.y < 34) k.bore(s.x, s.y + 2.6, s.z, 3.3); }); stand(f, p.x, up ? p.y : sim.groundH(p.x, p.z), p.z, go ? vx : f.fx, go ? vz : f.fz, !up); n.ribbon = B > 66 && B < 126 || B > n.E - 9 ? 1 : 0;
    let hot = false; for (let i = 0; i < CROSS; i++) { if (Math.abs(B - crossAt(i)) < 4) hot = i + 1; if (on(crossAt(i))) { k.hit(); k.fx('cross', { n:i, x:gx, y:gy + 3, z:gz, dx:vx, dz:vz }); } if (on(crossAt(i) + 6)) k.hit(); }
    k.pose(B < 24 ? 'charge' : B < 66 ? B % 24 < 12 ? 'dash' : 'grind' : B < 126 ? hot ? ['k1h', 'l3h', 'k2h'][hot % 3] : 'grind' : B < n.E - 9 ? 'grind' : 'super', hot ? .7 : .25);
    if (on(24, 36, 48, 60)) k.fx('push', { n:B }); if (on(126)) k.fx('climb'); if (on(132, 138, 144)) k.hit(); if (on(n.E - 9)) k.fx('dive'); o.vx = o.vz = 0; o.y = gy;
    if (B < 66) { k.foePose(B < 30 ? 'down' : 'stagger', .12); o.fx = f.x - gx; o.fz = f.z - gz; } else { k.foePose(B < 126 ? hot ? 'hit' : 'stagger' : 'stagger', .3); if (hot) { const a = B * .3; o.fx = cos(a); o.fz = sin(a); } } { const l = len(o.fx, o.fz) || 1; o.fx /= l; o.fz /= l; }
  },
  cam(view, sim, n, k) {
    const { V, G } = k, B = beatOf(sim, n), at = (b, y) => { const p = track(n, b); return V(p.x, p.y + y, p.z); }, a0 = atan2(n.d[1], n.d[0]), e = track(n, 130).a, E = V(cos(e), 0, sin(e)), S = V(-sin(e), 0, cos(e));
    if (B < 36) { const u = ramp(B, 18, 36), a = seat(sim, n, 'r1', G, 9, 1.6, [at(20, 2)], a0 + 2.8, 1); return { id:'r1', p:round(G, a, 9, 1.6), t:at(B, 2.6), fov:54 - u * 4, roll:-.06 }; }
    if (B < 66) { const p = at(B - 7, 4.2).sub(G); p.multiplyScalar(1.12).add(G); return { id:'r2', p:V(p.x, 4.6, p.z), t:at(B + 5, 1.6), fov:76, roll:.16 }; } // right behind, leaning into the turn
    if (B < 90) { const u = ramp(B, 66, 90), a = seat(sim, n, 'r3', G, 15, 2, [G], track(n, 68).a + 1.4); return { id:'r3', p:round(G, a + u * .2, 15, 2), t:V(G.x, G.y + 3, G.z), fov:62, roll:.07 }; }
    if (B < 126) { const u = ramp(B, 90, 126); return { id:'r4', p:V(G.x - 5, 56 + u * 8, G.z), t:V(G.x, 0, G.z), fov:58, roll:u * .5 }; } // from above: the star
    if (B < n.E - 9) { const u = ramp(B, 126, 150), a = seat(sim, n, 'r5', G, 42, 7, [at(140, 0), at(130, 4)], e + 1.2, 1.2); return { id:'r5', p:round(G, a - u * .12, 42, 7), t:V(G.x, 15 + u * 3, G.z).addScaledVector(E, 9), fov:60, roll:-.05 }; }
    return { id:'r6', p:G.clone().addScaledVector(E, -11).addScaledVector(S, 7).setY(1.5), t:V(G.x, 14 - ramp(B, n.E - 9, n.E) * 8, G.z), fov:80, roll:.1 };
  },
  draw(view, sim, n, k, wire) {
    wipe(view); const { T3, col } = k, B = beatOf(sim, n); if (B < 25 || !n.d) return; const MAX = 420, m = k.prop('line', () => { const g = new T3.BufferGeometry(); for (const a of ['position', 'color']) g.setAttribute(a, new T3.BufferAttribute(new Float32Array(MAX * 36), 3)); const q = new T3.Mesh(g, new T3.MeshBasicMaterial({ vertexColors:true, transparent:true, blending:2, depthWrite:false, side:2, fog:false })); return fixed(q); });
    const P = m.geometry.attributes.position, K = m.geometry.attributes.color, c = new T3.Color(wire ? 0xffffff : col.glow), pts = []; for (let b = 24; b < B; b += .5) pts.push(b); pts.push(B); let o = 0; const n0 = [n.g[0], sim.groundH(...n.g), n.g[1]];
    const q = pts.map(b => { const p = track(n, b), h = p.y > .1 ? p.y : sim.groundH(p.x, p.z); return [p.x, h + .35, p.z]; }), burn = B > n.E - 12 ? ramp(B, n.E - 12, n.E) : 0; let sx = 0, sz = 0;
    for (let i = 0; i < q.length - 1 && i < MAX; i++) { const a = q[i], b = q[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = len(dx, dz); const ox = sx, oz = sz; if (l > .02) { sx = -dz / l; sz = dx / l; } const age = B - pts[i], v = (.34 + .5 * burn + Math.max(0, 1 - age / 16) * 1.1) * (pts[i] < 66 ? .75 : 1), jx = i ? ox : sx, jz = i ? oz : sz; // two thin lines, like a track
      for (const [s, t] of [[.45, .72], [-.72, -.45]]) for (const [p, w, x, z] of [[a, s, jx, jz], [a, t, jx, jz], [b, t, sx, sz], [a, s, jx, jz], [b, t, sx, sz], [b, s, sx, sz]]) { P.array[o] = p[0] + x * w; P.array[o + 1] = p[1]; P.array[o + 2] = p[2] + z * w; K.array[o] = c.r * v + burn * .4; K.array[o + 1] = c.g * v + burn * .4; K.array[o + 2] = c.b * v + burn * .4; o += 3; } }
    m.geometry.setDrawRange(0, o / 3); P.needsUpdate = K.needsUpdate = true;
    if (B > 126) { const s = k.prop('mark', () => { const q = new T3.Mesh(new T3.RingGeometry(.92, 1, 10), glow(k)); q.rotation.x = -Math.PI / 2; return q; }), u = ramp(B, 126, n.E); s.position.set(n0[0], .5, n0[2]); s.scale.setScalar(mix(25, 5, ease(u))); s.rotation.z = B * .03; lit(s, B % 12 < 4 ? 0xffffff : col.glow, .7); }
  },
  event(view, e, sim, { R }) {
    const c = view.who(sim, e.by).glow, { x, y, z } = e, r = (...a) => view.ring(...a);
    switch (e.id) { case 'push': r(x, .4, z, 6, c, [0, 1, 0], 18); view.sparks(x, .6, z, 24, 1, c, null, 22); view.shake = Math.max(view.shake, 3); break;
      case 'cross': view.star(x, y, z, 3.2); r(x, y, z, 10 + e.n * 2, e.n % 2 ? 0xffffff : c, null, 16); { const l = len(e.dx, e.dz) || 1; view.sparks(x, y, z, 46, 1.7, e.n % 2 ? c : 0xffffff, [e.dx / l * 1.6, .15, e.dz / l * 1.6], 22); } view.shake = Math.max(view.shake, 9 + e.n); break;
      case 'climb': r(x, 1, z, 14, c, [0, 1, 0], 22); view.sparks(x, 1, z, 40, 1.2, c, [0, 1.4, 0], 30); view.shake = 8; break; case 'dive': r(x, y, z, 14, 0xffffff, [0, 1, 0], 16); r(x, y - 6, z, 20, c, [0, 1, 0], 18); view.star(x, y, z, 2.4); break; }
  },
  sound(m, e, t, X) {
    const hz = v => 440 * pow(2, (v - 69) / 12);
    switch (e.id) { case 'push': m.hiss(t, 'bandpass', 3200 + e.n * 20, .2, .5, X); m.osc(t, 'sawtooth', hz(40 + (e.n - 24) / 6), hz(47 + (e.n - 24) / 6), .22, .14, X, 2200); break;
      case 'cross': { const v = 64 + [0, 3, 7, 10, 12][e.n]; m.osc(t, 'sawtooth', hz(v), hz(v), .3, .18, X, 6500); m.osc(t, 'square', hz(v + 12), hz(v + 12), .18, .08, X, 5000); m.hiss(t, 'highpass', 4200, .14, .55, X); m.osc(t, 'sine', 170, 44, .2, .5, X); break; }
      case 'climb': m.osc(t, 'sawtooth', hz(40), hz(76), .9, .16, X, 5200); m.hiss(t, 'bandpass', 1800, .9, .35, X); break; case 'dive': m.osc(t, 'sawtooth', hz(88), hz(40), .18, .2, X, 7000); m.hiss(t, 'highpass', 2200, .18, .7, X); break; }
  },
};
export const SHOWS_C = { 5:FANG, 9:RAIL };

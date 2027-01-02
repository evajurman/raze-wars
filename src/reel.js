// What the opening shows, in order: who, from which frame, for how many beats, and from where. No graphics in here, so the tests can check that every hit is still on the beat.
// Each part is a fight of its own that has already been running for `from` frames when we cut to it. The clock never stops between parts: every cut and every last hit is on a beat.
// Whoever wins a part is the one who gets beaten in the next. FANG beats FLARE at the end, and it is FLARE who comes through the title.
import { Sim, MID } from './sim.js';
const J = 1, K = 2, S = 8;
export const BEAT = 24, START = BEAT * 32, WARM = 26; // START: eight bars in, so a part can have begun before the clock does. WARM: how much of what happened before a cut is shown to the effects, so trails and poses are already there
const hold = (b, n, x = 0) => Array(n).fill({ x, y:0, b }), AIR = [...hold(J, 3), ...hold(0, 12), ...hold(S, 3), ...hold(0, 17), ...hold(K, 3, 1)], DROP = hold(7, 8);
const air = (c, v, seed, from, beats, cam) => ({ chars:[c, v], seed, from, beats, cam, keys:AIR, at:[[-3, 12, 12], [1.2, 12, 12]] }); // launched in the air over a street, with buildings on both sides
const last = (c, v, seed, from, beats, cam) => ({ chars:[c, v], seed, from, beats, cam, keys:DROP, at:[[-8, 0, 0], [8, 0, 0]], final:1 }); // joins a finishing super once its first drop is over, and leaves on the last blow. These have cameras of their own, in view.js and the finale files, used wherever `cam` gives nothing
// The cameras. u: 0 to 1 over the part. m: the middle of the two, a: who attacks, o: who gets hit
export const PARTS = [
  air(3, 7, 3, 30, 4, (u, m, a, o) => ({ p:[o.x - 8 + u * 9, o.y - 7 + u * 3, o.z + 15 - u * 3], t:[o.x * .6 + a.x * .4, Math.max(m.y, o.y - 1.5), o.z], fov:54, roll:-.1 + u * .08 })),
  air(10, 3, 4, 22, 4, (u, m, a) => ({ p:[a.x + 6 - u * 4, a.y + 23 - u * 7, a.z + 14], t:[a.x, a.y + MID, a.z], fov:50, roll:.16 - u * .2 })),
  air(9, 10, 4, 46, 4, (u, m, a, o) => ({ p:[o.x + 15 * Math.cos(2.2 - u * 1.5), o.y - 3 + u * 5, o.z + 15 * Math.sin(2.2 - u * 1.5)], t:[o.x, o.y + MID, o.z], fov:54, roll:.1 })),
  { ...air(2, 9, 2, 41, 5, (u, m, a, o) => u < .44 ? { p:[a.x - 9 + u * 6, a.y + 9 - u * 10, a.z + 13], t:[a.x, a.y + 2.5, a.z], fov:64, roll:-.1 } : { id:1, p:[o.x - 13, o.y + 6, o.z + 9], t:[o.x + 3, o.y + MID, o.z], fov:58, roll:.08 }), keys:[...AIR, ...hold(0, 150, 1)] }, // holding forward, so the throw goes level, through the buildings
  last(6, 2, 5, 168, 5),
  last(1, 6, 5, 168, 5, (u, m, a, o) => u < .1 || u > .6 ? null : { p:[a.x + (a.x - o.x) * .3 + 4 - u * 8, a.y + 10, a.z + (a.z - o.z) * .3 + 4], t:[o.x * .55 + a.x * .45, a.y * .5, o.z * .55 + a.z * .45], fov:66, roll:-.1 + u * .2 }), // over RIOT's shoulder while the first of them go out
  last(0, 1, 5, 168, 5, (u, m, a, o) => u < .6 ? null : { p:[o.x + (o.x - a.x) * .28 + (o.z - a.z) * .22, 2.5 + u * 2, o.z + (o.z - a.z) * .28 - (o.x - a.x) * .22], t:[o.x * .55 + a.x * .45, a.y * .45 + 2, o.z * .55 + a.z * .45], fov:60, roll:.12 }), // from the far end of the beam, looking back up it
  last(5, 0, 5, 144, 6),
];
export function begin(p, t) { // the fight behind a part, `from` frames in, at time t
  const s = new Sim({ seed:p.seed, p2:'dummy', chars:p.chars, train:!!p.final }); s.phase = 'fight'; s.t = t - p.from; s.f.forEach((f, i) => { [f.x, f.y, f.z] = p.at[i]; f.ground = !f.y; }); s.f.forEach(f => s.face(f)); s.yaw = Math.PI / 2; if (p.final) s.f[0].sync = 100; return s;
}

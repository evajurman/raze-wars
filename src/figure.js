// The two fighters: crystal-cut bodies built from convex hulls, posed by joint targets, with fixed-length limbs solved every frame.
import * as T from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LOOKS } from './looks.js';
import { melee } from './cast-a.js'; import { MELEE as CAST_B } from './cast-b.js';
// ---- poses. Everything is [forward, up, right] measured from the hips; the floor is at y = -1.32.
// p hips, c chest, h head, e/h elbow and fist, k/f knee and ankle (elbows and knees only say which way the joint bends).
// s and q are directions: where the right shoulder and right hip point. g is where the head looks, t is where the toes point.
const B = { p:[0,-.06,0], c:[.02,.58,0], h:[.1,1.14,0], g:[1,0,0], s:[-.5,0,.87], q:[-.3,0,.95], eR:[-.5,.3,.7], hR:[-.12,.12,.62], eL:[.35,.3,-.7], hL:[.82,.72,-.3], kR:[0,-.6,.5], fR:[-.5,-1.2,.34], kL:[.7,-.5,-.3], fL:[.42,-1.2,-.24], tR:[.9,0,.45], tL:[1,0,-.1] };
const WIDE = { p:[-.05,-.24,0], c:[.14,.36,0], h:[.44,.8,0], s:[-.45,0,.9], q:[-.35,0,.94], eR:[-.7,.1,1.2], hR:[-.34,-.26,1.0], eL:[.4,.2,-1.3], hL:[1.06,.06,-.72], kR:[0,-.6,.9], fR:[-.6,-1.2,.56], kL:[1,-.6,-.6], fL:[.56,-1.2,-.44], tR:[.85,0,.55], tL:[.9,0,-.4] };
const LOOM = { p:[-.04,-.2,0], c:[.1,.42,0], h:[.3,.94,0], s:[.3,.05,.95], q:[0,0,1], eR:[.3,-.1,1.5], hR:[1.0,.5,.86], eL:[-.5,.2,-1.3], hL:[-.02,-.02,-1.0], kR:[-.1,-.6,1.1], fR:[-.6,-1.2,.6], kL:[.9,-.5,-.9], fL:[.6,-1.2,-.56], tR:[.75,0,.65], tL:[.85,0,-.5] };
const DART = { p:[-.14,-.36,0], c:[.38,.16,0], h:[.86,.42,0], g:[1,.12,0], s:[-.35,0,.93], q:[-.3,0,.95], eR:[-.2,.8,.6], hR:[-.62,.3,.44], eL:[.5,.2,-.9], hL:[.72,-.42,-.36], kR:[0,-.7,.3], fR:[-1.06,-1.14,.24], kL:[1,-.3,-.25], fL:[.46,-1.2,-.18], tR:[.7,-.7,0], tL:[1,0,-.05] };
const P = {
  idle:{},
  rise:{ p:[0,0,0], c:[.1,.64,0], h:[.22,1.2,0], g:[.75,.65,0], s:[0,0,1], q:[.2,0,1], eR:[-.6,.7,.9], hR:[-.62,.02,.72], eL:[-.6,.7,-.9], hL:[-.5,-.02,-.76], kR:[1,.1,.25], fR:[.28,-.62,.24], kL:[.3,-.7,-.2], fL:[-.34,-1.28,-.2], tR:[.6,-.8,0], tL:[.05,-1,0] },
  fall:{ p:[0,0,0], c:[.14,.58,0], h:[.34,1.1,0], g:[.85,-.5,0], s:[-.2,0,.98], q:[.1,0,1], eR:[-.3,.8,1.1], hR:[-.1,1.45,.98], eL:[.1,.8,-1.1], hL:[.26,1.4,-1.02], kR:[1,-.1,.45], fR:[.2,-.74,.42], kL:[.5,-.6,-.45], fL:[-.52,-.92,-.42], tR:[.7,-.7,.1], tL:[.3,-.95,0] },
  dash:{ p:[0,0,0], c:[.55,.3,0], h:[1.02,.6,0], g:[1,.12,0], s:[-.1,0,1], q:[.1,0,1], eR:[.2,.6,1], hR:[-.36,.16,.74], eL:[.2,.6,-1], hL:[-.4,.1,-.74], kR:[.9,-.3,.25], fR:[-.06,-.72,.24], kL:[-.5,-.6,-.2], fL:[-1.26,-.3,-.2], tR:[.1,-1,0], tL:[-.9,-.4,0] },
  super:{ p:[0,0,0], c:[.55,.26,0], h:[.98,.6,0], g:[1,.05,0], s:[.8,0,.6], q:[.3,0,.95], eR:[1.2,.2,.5], hR:[1.8,.4,.14], eL:[.1,.7,-.9], hL:[-.4,.4,-.8], kR:[.9,-.3,.25], fR:[-.06,-.72,.24], kL:[-.5,-.6,-.2], fL:[-1.26,-.3,-.2], tR:[.1,-1,0], tL:[-.9,-.4,0] },
  shield:{ p:[-.12,-.34,0], c:[-.02,.24,0], h:[.1,.76,0], g:[1,-.15,0], s:[0,0,1], q:[-.2,0,.98], eR:[.5,-.2,.9], hR:[.56,.74,-.16], eL:[.5,-.2,-.9], hL:[.68,.66,.18], kR:[.3,-.7,.9], fR:[-.56,-1.2,.46], kL:[.9,-.6,-.6], fL:[.46,-1.2,-.42] },
  shoot:{ p:[-.04,-.1,0], c:[-.08,.54,0], h:[.04,1.1,0], g:[1,0,.05], s:[.86,.06,.5], q:[.5,0,.86], eR:[.7,.2,.6], hR:[1.4,.82,.14], eL:[-.7,.8,-.7], hL:[-.94,.1,-.46], kR:[.8,-.5,.3], fR:[.52,-1.2,.2], kL:[-.1,-.6,-.6], fL:[-.66,-1.2,-.34], tR:[1,0,.1], tL:[.7,0,-.7] },
  charge:{ p:[-.3,-.4,0], c:[-.26,.18,.02], h:[.1,.58,.02], g:[1,.1,0], s:[-.92,.12,.38], q:[-.6,0,.8], eR:[-.9,1,.8], hR:[-1.42,.34,.42], eL:[.4,-.1,-.8], hL:[.72,.56,-.22], kR:[-.2,-.7,1], fR:[-.94,-1.2,.42], kL:[.8,-.5,-.5], fL:[.52,-1.2,-.3], tR:[.6,0,.8] },
  smashh:{ p:[.34,-.3,0], c:[.8,.14,0], h:[1.12,.54,0], g:[1,0,0], s:[.96,.04,.26], q:[.4,0,.9], eR:[1.7,.1,.4], hR:[2.3,.4,0], eL:[.2,.9,-.8], hL:[-.24,.72,-.72], kR:[1.3,-.3,.4], fR:[1.0,-1.2,.3], kL:[-.3,-.5,-.3], fL:[-1.0,-1.08,-.3], tL:[.6,-.8,0] },
  l1w:{ p:[-.1,-.16,0], c:[-.14,.44,0], h:[.08,.98,0], s:[-.92,0,.4], q:[-.5,0,.86], eR:[-1,.7,.8], hR:[-.92,.42,.46], eL:[.4,.2,-.7], hL:[.8,.8,-.2] },
  l1h:{ p:[.16,-.16,0], c:[.4,.44,0], h:[.6,.98,0], s:[.94,0,.34], q:[.3,0,.95], eR:[1,.4,.5], hR:[1.8,.72,0], eL:[-.3,.1,-.8], hL:[.02,.6,-.5], kR:[-.1,-.7,.3], fR:[-.86,-1.12,.26], kL:[1,-.4,-.3], fL:[.72,-1.2,-.24], tR:[.65,-.75,0] },
  l2w:{ p:[0,-.4,0], c:[.18,.18,0], h:[.46,.64,.05], s:[.86,-.14,.5], q:[.4,0,.9], eL:[-.8,.4,-.9], hL:[-.52,-.24,-.62], eR:[.6,0,.7], hR:[.84,.62,.2], kR:[1,-.5,.4], fR:[.54,-1.2,.3], kL:[-.1,-.8,-.7], fL:[-.62,-1.2,-.36] },
  l2h:{ p:[.12,.0,0], c:[.24,.62,0], h:[.16,1.2,.04], g:[.9,.4,0], s:[-.9,-.2,.4], q:[-.4,0,.9], eL:[1.1,.4,-.3], hL:[.98,1.5,-.02], eR:[-.6,.6,.8], hR:[-.62,.02,.5], kR:[.8,-.5,.3], fR:[.5,-1.2,.24], kL:[-.1,-.7,-.3], fL:[-.56,-1.14,-.26], tL:[.6,-.8,0] },
  l3w:{ p:[0,-.04,0], c:[-.16,.56,0], h:[.04,1.08,0], s:[-.5,0,.86], q:[.3,.1,.95], eR:[-.3,.1,.9], hR:[.22,.62,.54], eL:[.3,.2,-.8], hL:[.5,.86,-.26], kR:[1,.6,.4], fR:[.14,-.24,.4], kL:[.4,-.6,-.2], fL:[-.1,-1.2,-.14], tR:[.4,-.9,0] },
  l3h:{ p:[.2,.04,0], c:[-.26,.44,-.04], h:[-.52,.9,-.04], g:[1,.05,0], s:[-.6,.1,.8], q:[.7,.1,.7], eR:[-.8,.4,1], hR:[-.92,-.1,.6], eL:[-.2,.9,-1], hL:[.24,.98,-.8], kR:[.9,.5,.1], fR:[1.62,.42,.04], kL:[.5,-.6,-.2], fL:[.0,-1.2,-.12], tR:[.45,.9,0], tL:[.6,0,-.8] },
  heavyw:{ p:[.12,.02,0], c:[-.1,.6,0], h:[.02,1.14,0], g:[.95,.1,0], s:[0,0,1], q:[0,0,1], eR:[.1,1.7,.7], hR:[-.72,1.46,.12], eL:[.1,1.7,-.7], hL:[-.72,1.46,-.12], kR:[.8,-.3,.3], fR:[-.06,-.82,.3], kL:[.4,-.8,-.3], fL:[-.62,-.8,-.28], tR:[.1,-1,0], tL:[-.5,-.86,0] },
  heavyh:{ p:[-.06,.06,0], c:[.5,.24,0], h:[.96,.36,0], g:[.8,-.6,0], s:[0,0,1], q:[0,0,1], eR:[1.3,-.2,.7], hR:[1.18,-.72,.12], eL:[1.3,-.2,-.7], hL:[1.18,-.72,-.12], kR:[.7,-.5,.35], fR:[.1,-1.16,.32], kL:[-.4,-.5,-.3], fL:[-1.2,-.52,-.3], tR:[.5,-.86,0], tL:[-.7,-.7,0] },
  launchw:{ p:[-.2,-.62,0], c:[.14,-.12,0], h:[.5,.24,0], g:[.9,.4,0], s:[-.5,-.2,.84], q:[-.6,0,.8], eR:[-.4,.1,1], hR:[-.16,-.9,.8], eL:[.8,0,-.8], hL:[.74,-.66,-.4], kR:[-.2,-.8,.8], fR:[-1.1,-1.2,.34], kL:[1,-.3,-.5], fL:[.3,-1.2,-.3], tR:[.7,-.4,.5] },
  launchh:{ p:[.06,.1,0], c:[-.36,.54,0], h:[-.66,.98,0], g:[.8,.6,0], s:[-.5,-.1,.86], q:[.4,.3,.86], eR:[-.9,.5,.9], hR:[-1.08,-.06,.66], eL:[-.6,.8,-1], hL:[-.66,.2,-1], kR:[.7,.7,.1], fR:[.62,1.32,.06], kL:[.4,-.6,-.2], fL:[-.1,-1.22,-.12], tR:[.1,1,0], tL:[.3,-.95,0] },
  hit:{ p:[.24,-.1,0], c:[-.06,.46,0], h:[-.42,.86,.06], g:[.35,.94,.1], s:[-.3,0,.95], q:[.1,0,1], eR:[.3,0,1], hR:[.56,.5,.9], eL:[.3,0,-1], hL:[.68,.34,-.86], kR:[1,-.4,.3], fR:[.62,-1.16,.32], kL:[.4,-.8,-.4], fL:[-.36,-1.2,-.34], tR:[.86,.5,0] },
  stagger:{ p:[-.02,-.28,0], c:[.18,.26,.05], h:[.5,.66,.12], g:[.75,-.65,.15], s:[.2,-.15,.97], q:[0,0,1], eR:[.1,-.2,.9], hR:[.56,-.7,.44], eL:[0,-.2,-.9], hL:[.3,-.74,-.56], kR:[.8,-.8,-.1], fR:[-.06,-1.2,.5], kL:[.8,-.8,.1], fL:[-.36,-1.2,-.44], tR:[.8,0,.6], tL:[.8,0,-.6] },
  hurled:{ p:[-.55,-.04,0], c:[-.3,.5,0], h:[.1,.92,.04], g:[.86,-.5,0], s:[-.15,0,.98], q:[.1,0,1], eR:[.3,.5,.9], hR:[.84,.86,.62], eL:[.4,1.1,-.8], hL:[.66,1.24,-.6], kR:[.2,.1,.3], fR:[.72,-.44,.36], kL:[-.1,-.4,-.3], fL:[.34,-1.04,-.36], tR:[.85,.5,0], tL:[.95,-.3,0] }, // bent around the blow, hips first, limbs trailing
  down:{ p:[.1,-1.12,0], c:[-.5,-1.08,0], h:[-1.06,-1.14,.08], g:[.1,.95,.3], s:[-.2,0,.98], q:[0,0,1], eR:[-1,-.8,1], hR:[-1.12,-1.2,1.2], eL:[-.4,-.9,-.9], hL:[-.02,-1.2,-1.06], kR:[.8,-.2,.35], fR:[.86,-1.2,.4], kL:[.8,-.9,-.5], fL:[1.36,-1.2,-.5], tR:[1,0,.2], tL:[.5,.6,-.6] },
};
Object.assign(P, { // grappling and rapid fire. In reeled and swung the attacker is straight ahead
  hook:{ p:[.12,-.16,0], c:[.26,.44,0], h:[.36,1,0], s:[.94,.02,.34], q:[.4,0,.9], eR:[1,.2,.5], hR:[1.8,.7,.06], eL:[-.4,.9,-1], hL:[-.72,.34,-.74], kR:[1,-.4,.4], fR:[.74,-1.2,.3], kL:[-.2,-.7,-.4], fL:[-.84,-1.14,-.32], tL:[.7,-.6,-.4] },
  reel:{ p:[-.36,-.36,0], c:[-.66,.18,0], h:[-.6,.74,0], g:[1,.1,0], s:[-.9,.14,.42], q:[-.4,0,.9], eR:[-1.7,.8,.9], hR:[-1.34,-.12,.66], eL:[0,-.2,-.9], hL:[.34,.42,-.24], kR:[.2,-.6,1], fR:[-.3,-1.2,.56], kL:[.7,-.3,-.5], fL:[.66,-1.2,-.36] },
  swing:{ p:[-.16,-.2,0], c:[-.36,.36,0], h:[-.46,.92,0], g:[1,.1,0], s:[.35,.04,.94], q:[.1,0,1], eR:[.4,.2,.8], hR:[.98,.62,.12], eL:[.3,.2,-.9], hL:[.66,.52,-.12], kR:[.6,-.5,.9], fR:[.4,-1.2,.46], kL:[.3,-.6,-.9], fL:[-.34,-1.2,-.5], tL:[.6,0,-.8] },
  zip:{ p:[0,0,0], c:[.6,.16,0], h:[1.02,.42,0], g:[1,.1,0], s:[.9,.12,.4], q:[.3,0,.95], eR:[1.4,.1,.5], hR:[2.1,.42,.06], eL:[.1,.4,-1], hL:[-.24,-.12,-.6], kR:[-.3,-.7,.2], fR:[-1.22,-.36,.14], kL:[.7,-.6,-.24], fL:[-.34,-.78,-.2], tR:[-.9,-.4,0], tL:[-.3,-.95,0] },
  reeled:{ p:[-.1,.04,0], c:[.44,.36,0], h:[.3,.9,.04], g:[.2,.98,.1], s:[-.1,0,1], q:[.1,0,1], eR:[0,.7,1.1], hR:[-.52,.9,.86], eL:[0,.4,-1.1], hL:[-.6,.44,-.9], kR:[-.2,-.7,.4], fR:[-1.2,-.52,.4], kL:[0,-.9,-.3], fL:[-.92,-1.0,-.3], tR:[-.8,-.6,0], tL:[-.5,-.86,0] },
  swung:{ p:[-.36,-.02,0], c:[.24,.18,0], h:[.62,.52,0], g:[.5,.85,0], s:[.1,.1,1], q:[.1,.2,1], eR:[.8,.1,.6], hR:[1.22,.5,.2], eL:[.8,-.1,-.6], hL:[1.08,.16,-.3], kR:[-.9,.3,.3], fR:[-1.66,.12,.4], kL:[-.8,-.5,-.3], fL:[-1.5,-.4,-.4], tR:[-.95,.3,0], tL:[-.9,-.4,0] },
  rapid:{ p:[-.02,-.26,0], c:[.1,.34,0], h:[.3,.86,0], s:[0,0,1], q:[0,0,1], eR:[.6,0,.7], hR:[1.1,.56,.2], eL:[.6,0,-.7], hL:[1.1,.56,-.2], kR:[.2,-.6,.7], fR:[-.6,-1.2,.42], kL:[1,-.4,-.5], fL:[.5,-1.2,-.34] },
});
P.chase = P.dash; P.smashw = P.charge; P.redirectw = P.heavyw; P.redirecth = P.heavyh;
// a fighter's own version of a shared pose
const OWN = [{}, {}, {
  dash:{ s:[.6,0,.8], eR:[.9,.1,1.1], hR:[1.42,.3,.5] }, // claw first
  run:{ lean:.3, drop:.02, rate:.24, stride:.72, twist:.25 }, rise:{ eR:[.4,1.2,1.1], hR:[.36,1.66,.7] }, fall:{ s:[.3,0,.95], eR:[.5,.4,1.3], hR:[1.1,.5,.9] },
}, {
  dash:{ c:[.62,.16,0], h:[1.12,.3,0], g:[1,.05,0], eR:[.2,.7,.7], hR:[-.42,.36,.42], eL:[.2,.7,-.7], hL:[-.42,.36,-.42], kR:[.9,-.4,.16], fR:[-.2,-.7,.14], fL:[-1.32,-.2,-.14] },
  run:{ lean:.6, drop:.16, rate:.4, stride:1.02, twist:.2 }, shield:{ s:[.5,0,.86], p:[-.16,-.44,0], c:[.04,.1,0], h:[.3,.54,0] },
}];
const POSES = [B, { ...B, ...WIDE }, { ...B, ...LOOM }, { ...B, ...DART }].map((base, i) => Object.fromEntries(Object.entries(P).map(([k, v]) => [k, { ...base, ...v, ...OWN[i][k] }])));
// ---- fighters 4 to 11 live in cast-a.js (4 to 7) and cast-b.js (8 to 11)
export { POSES };
// ---- shapes. Each piece is the convex hull of a few points, which always gives hard, closed, crystal facets.
const jit = n => (Math.abs(Math.sin(n * 91.7) * 4373.1) % 1 - .5) * 4e-4; // no four points exactly in a plane
function hull(pts, out, col, cols) {
  const p = pts.map((a, i) => new T.Vector3(a[0] + jit(i * 3 + 1), a[1] + jit(i * 3 + 2), a[2] + jit(i * 3 + 3))), n = p.length, u = new T.Vector3(), v = new T.Vector3(), w = new T.Vector3();
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
    u.subVectors(p[b], p[a]); v.subVectors(p[c], p[a]); u.cross(v); let pos = 0, neg = 0; for (let k = 0; k < n && !(pos && neg); k++) if (k !== a && k !== b && k !== c) { if (w.subVectors(p[k], p[a]).dot(u) > 0) pos = 1; else neg = 1; }
    if (pos && neg) continue; for (const q of pos ? [a, c, b] : [a, b, c]) { out.push(p[q].x, p[q].y, p[q].z); cols.push(col.r, col.g, col.b); }
  }
}
// five-sided slice of a limb: flat front, wide sides, sharp ridge at the back
const slice = (y, f, b, w, x = 0, z = 0) => [[x + f, y, z + w * .5], [x, y, z + w], [x - b, y, z], [x, y, z - w], [x + f, y, z - w * .5]];
const both = pts => pts.flatMap(([x, y, z]) => z ? [[x, y, z], [x, y, -z]] : [[x, y, z]]);
// ---- the two designs. Each bone is a list of [colour, points]; colour 0 body, 1 dark. Limb bones run along +y from the joint, with +x at the shin / front of the forearm.
function design(i) {
  if (i > 3) return CAST[i - 4].design(); // the melee fighters live in their own files
  if (!i) return { // lean duellist with a split coat
    run:'glide', cloth:[.55, 1.5, .15, .05], sw:.33, sy:.15, qw:.15, arm:[.5,.6], leg:[.7,.68],
    pelvis:[[1, both([[.13,.14,.14],[-.13,.14,.14],[.1,-.04,.2],[-.12,-.02,.2],[.05,-.24,.05],[-.06,-.24,.05]])], [0, both([[.2,.16,.1],[.15,.06,.22],[-.16,.06,.22],[-.2,.16,.12],[.19,.03,0],[-.2,.02,0]])]],
    abdomen:[[1, both([[.12,0,.12],[-.1,0,.12],[.13,1,.17],[-.13,1,.17],[.17,.6,0],[-.14,.5,0]])]],
    chest:[[0, both([[.2,-.1,0],[.1,-.2,.14],[-.13,-.2,.13],[.27,.08,.09],[.12,.2,.33],[-.12,.22,.33],[-.22,.1,.12],[.05,.3,.12],[-.12,.32,.12]])], [1, both([[.19,.26,0],[.31,.08,0],[.2,.1,.09],[.2,-.1,0],[0,.08,0]])], [0, both([[-.12,.26,.1],[-.06,.3,.2],[-.26,.56,.2],[-.16,.2,.18],[-.2,.24,.04]])]], // high split collar
    neck:[[1, [...slice(.2,.07,.08,.07), ...slice(1,.06,.07,.06)]]],
    head:[[0, both([[.1,-.2,.035],[.17,-.02,.06],[.12,.14,.07],[0,.2,.06],[-.02,-.1,.12],[-.02,.06,.14],[-.14,-.06,.09],[-.52,.26,0],[-.2,.24,.03]])], [1, both([[.235,.02,0],[.2,-.06,0],[.02,.115,.155],[.03,.02,.15],[0,.0,0]])]],
    upper:[[1, [...slice(-.04,.08,.08,.08), ...slice(.2,.1,.11,.1), ...slice(.54,.06,.06,.065)]], [0, [[.12,-.06,-.12],[.12,-.06,.12],[-.14,-.08,.12],[-.14,-.08,-.12],[0,.3,.13],[0,.3,-.13],[-.08,-.2,0],[-.36,-.04,0]]]],
    fore:[[0, [...slice(.0,.08,.12,.08), ...slice(.14,.11,.13,.13), ...slice(.46,.09,.07,.08)]], [0, [[-.3,-.2,0],[-.06,-.02,.09],[-.06,-.02,-.09],[-.12,.26,0],[.02,.1,0]]], [1, [...slice(.44,.06,.06,.06), ...slice(.52,.1,.1,.1), ...slice(.68,.1,.06,.09), ...slice(.74,.05,.03,.05)]]],
    thigh:[[1, [...slice(-.06,.12,.12,.12), ...slice(.2,.17,.15,.155), ...slice(.72,.1,.08,.09)]]],
    shin:[[0, [...slice(-.03,.13,.07,.09), ...slice(.2,.12,.18,.125), ...slice(.66,.06,.07,.06), [.2,-.13,0]]]],
    foot:[[1, both([[-.17,-.12,.05],[-.12,.06,.05],[.07,.07,.05],[.1,-.12,.1],[.4,-.12,0],[.2,-.02,.05]])]],
    tails:[ // coat: two long two-piece tails and two hip panels. at: anchor on the pelvis, rest: hanging direction, roll: how far the plate opens sideways
      { at:[-.15,.12,.12], rest:[-.62,-.74,.2], roll:.75, len:.8, lag:.3, geo:[[0, plate([[-.13,0],[.13,0],[.22,.62],[.08,.86],[-.16,.74]], .035)]], next:{ rest:[-.8,-.5,.34], roll:.95, len:1.0, lag:.17, geo:[[0, plate([[-.15,-.06],[.2,-.12],[.17,.38],[-.06,1.02],[-.17,.4]], .03)]] } },
      { at:[.02,.1,.2], rest:[-.3,-.92,.34], roll:1.5, len:.7, lag:.3, geo:[[1, plate([[-.12,0],[.14,0],[.1,.46],[-.14,.86],[-.2,.4]], .03)]] } ],
  };
  if (i === 2) { // towering grappler: claw arm, standing collar, two chain tails that curl up at the ends
    const claw = a => { const c = Math.cos(a), n = Math.sin(a), at = (y, u, t = 0) => [c * u - n * t, y, n * u + c * t]; return [0, [at(.5, .1, .1), at(.5, .1, -.1), at(.46, .27), at(.8, .47), at(.76, .3, .1), at(.76, .3, -.1), at(1.26, .17)]]; };
    const link = (w, l, c) => [[c, [[0,-.05,0],[w * .5,l * .4,0],[-w * .5,l * .4,0],[0,l * .34,w],[0,l * .34,-w],[0,l * 1.04,0]]]];
    return {
      sz:2.32, tor:1.06, run:'prowl', cloth:[1, .8, .06, .05], sw:.45, sy:.17, qw:.19, arm:[.54,.74], armL:[.52,.58], leg:[.7,.69],
      pelvis:[[1, both([[.15,.16,.18],[-.15,.16,.18],[.13,-.04,.25],[-.15,-.04,.25],[.06,-.27,.07],[-.08,-.27,.07]])], [0, both([[.23,.18,.05],[.27,.04,0],[.2,.06,.16],[.14,-.44,0],[.14,.16,.14]])]],
      abdomen:[[1, both([[.14,0,.15],[-.13,0,.15],[.16,1,.2],[-.15,1,.2],[.2,.6,0],[-.17,.5,0]])]],
      chest:[[0, both([[.22,-.14,0],[.1,-.24,.17],[-.16,-.22,.16],[.3,.08,.12],[.14,.2,.46],[-.16,.22,.44],[-.3,.14,.14],[.06,.34,.18],[-.16,.36,.18]])], [1, both([[.24,.28,0],[.35,.12,0],[.24,.14,.18],[.2,-.12,0],[0,.1,0]])], ...pair(0, [[.24,.16,.3],[.1,.24,.47],[-.24,.22,.4],[-.36,.92,.62],[-.02,.66,.52],[-.28,.3,.14],[-.4,.74,.24]])],
      neck:[[1, [...slice(.1,.1,.1,.1), ...slice(1,.08,.08,.09)]]],
      head:[[0, both([[.17,-.24,.03],[.23,.02,.02],[.17,.17,.07],[0,-.14,.12],[0,.12,.15],[-.18,-.04,.12],[.0,.3,.05],[-.2,.26,.08]])], [1, both([[.29,.05,0],[.03,.12,.18],[.05,.03,.17],[.23,-.2,0],[0,.0,0]])]],
      upper:[[1, [...slice(-.04,.11,.11,.11), ...slice(.22,.14,.14,.14), ...slice(.58,.09,.09,.1)]], [0, [[.17,-.1,-.14],[.17,-.1,.14],[-.18,-.1,.14],[-.18,-.1,-.14],[0,.3,.2],[0,.3,-.2],[0,-.2,0],[0,.02,.24],[0,.02,-.24]]]],
      foreR:[[1, [...slice(-.04,.14,.14,.14), ...slice(.12,.18,.18,.18)]], [0, [...slice(.06,.18,.24,.18), ...slice(.24,.28,.3,.28), ...slice(.5,.25,.24,.26), [-.4,.02,0]]], [1, [...slice(.44,.21,.2,.21), ...slice(.68,.15,.14,.15), [0,.82,0]]], claw(0), claw(2.2), claw(-2.2)],
      foreL:[[0, [...slice(-.02,.1,.14,.11), ...slice(.18,.14,.17,.15), ...slice(.44,.11,.1,.11)]], [1, [...slice(.42,.09,.08,.09), ...slice(.5,.13,.12,.13), ...slice(.68,.13,.08,.12), ...slice(.75,.07,.04,.07)]]],
      thigh:[[1, [...slice(-.08,.15,.15,.15), ...slice(.22,.2,.18,.19), ...slice(.72,.12,.1,.12)]]],
      shin:[[0, [...slice(-.03,.16,.08,.11), ...slice(.24,.13,.16,.14), [.22,-.12,0]]], [0, [...slice(.1,.1,.12,.1), ...slice(.64,.22,.26,.26), ...slice(.74,.16,.2,.2)]]], // flared boots
      foot:[[1, both([[-.2,-.12,.1],[-.14,.06,.08],[.12,.06,.09],[.14,-.12,.17],[.42,-.12,.07],[.3,0,.06]])]],
      spikes:[{ at:[-.2,-.04,.14], rest:[-.8,-.36,.42], roll:.7, len:.5, lag:.32, geo:link(.13, .5, 0), next:{ rest:[-.84,-.5,.2], roll:.7, len:.5, lag:.24, geo:link(.13, .5, 1), next:{ rest:[-1,-.1,.1], roll:.7, len:.5, lag:.18, geo:link(.13, .5, 0), next:{ rest:[-.7,.7,.1], roll:.7, len:.62, lag:.13, geo:[[0, [[0,-.05,0],[.07,.14,0],[-.07,.14,0],[0,.12,.2],[0,.12,-.2],[0,.72,0]]]] } } } }],
    };
  }
  if (i === 3) { // speedster: short body on very long legs, everything swept back
    const barrel = z => [1, [[.05,.4,z],[-.05,.4,z],[0,.4,z + .045],[0,.4,z - .045],[.045,.8,z],[-.045,.8,z],[0,.92,z + .035],[0,.92,z - .035]]];
    return {
      sz:1.98, tor:.84, run:'sprint', cloth:[.5, 1.6, .04, .08], sw:.25, sy:.13, qw:.12, arm:[.48,.54], leg:[.73,.73],
      pelvis:[[1, both([[.11,.12,.11],[-.11,.12,.11],[.09,-.04,.16],[-.1,-.04,.16],[.04,-.2,.04],[-.05,-.2,.04]])], ...pair(0, [[.12,.1,.1],[.06,.0,.19],[-.12,.08,.12],[-.34,-.02,.24],[-.06,-.14,.17]])],
      abdomen:[[1, both([[.09,0,.09],[-.08,0,.09],[.1,1,.12],[-.1,1,.12],[.13,.6,0],[-.11,.5,0]])]],
      chest:[[0, both([[.17,-.1,0],[.08,-.17,.1],[-.1,-.16,.1],[.24,.06,.05],[.09,.17,.25],[-.1,.17,.24],[-.18,.08,.08],[.03,.26,.08],[-.1,.27,.08]])], [1, both([[.16,.22,0],[.27,.07,0],[.17,.08,.07],[.16,-.09,0],[0,.06,0]])]],
      neck:[[1, [...slice(.15,.06,.06,.055), ...slice(1,.05,.06,.05)]]],
      head:[[0, both([[.12,-.15,.02],[.27,-.02,0],[.14,.1,.06],[-.02,.15,.05],[-.02,-.1,.1],[-.03,.05,.12],[-.18,.0,.06],[-.16,.1,.04]])], [1, both([[.25,.045,0],[.21,-.045,0],[-.02,.09,.13],[0,.01,.125],[0,.0,0]])], ...pair(0, [[.06,.08,.09],[.0,.0,.11],[-.06,.13,.05],[-.2,.03,.1],[-.86,.3,.2],[-.24,.16,.1]])], // two long swept blades
      upper:[[1, [...slice(-.04,.07,.07,.07), ...slice(.18,.085,.09,.085), ...slice(.5,.05,.05,.055)]], [0, [[.1,-.05,-.09],[.1,-.05,.09],[-.11,-.06,.09],[-.11,-.06,-.09],[0,.2,.1],[0,.2,-.1],[-.24,-.16,0]]]],
      fore:[[0, [...slice(-.02,.06,.08,.06), ...slice(.14,.09,.09,.09), ...slice(.42,.07,.06,.07)]], [0, [[-.05,.3,0],[-.03,.04,.045],[-.03,.04,-.045],[-.17,.1,0],[-.34,-.4,0]]], [1, [...slice(.4,.05,.05,.05), ...slice(.48,.08,.08,.05), ...slice(.62,.07,.05,.045)]], barrel(.1), barrel(-.1)],
      thigh:[[0, [...slice(-.06,.1,.1,.1), ...slice(.2,.14,.13,.125), ...slice(.75,.075,.06,.07)]]],
      shin:[[0, [...slice(-.03,.1,.05,.07), ...slice(.2,.08,.13,.09), ...slice(.71,.045,.05,.045), [.15,-.1,0]]], [1, [[-.06,.52,0],[-.04,.16,.04],[-.04,.16,-.04],[-.2,.26,0],[-.42,-.1,0]]]], // calf fins
      foot:[[1, both([[-.15,-.12,.03],[-.1,.05,.04],[.06,.05,.04],[.08,-.12,.07],[.36,-.12,0],[.18,-.04,.035]])]],
      spikes:[{ one:1, at:[-.16,.14,0], rest:[-.95,-.12,0], roll:.9, len:.8, lag:.3, geo:[[0, plate([[-.05,0],[.05,0],[.07,.5],[.0,.86],[-.06,.5]], .02)]], next:{ rest:[-.95,-.24,0], roll:1.1, len:1, lag:.15, geo:[[0, plate([[-.05,-.06],[.05,-.06],[.05,.4],[0,1.05],[-.04,.4]], .015)]] } }],
    };
  }
  return { // heavy bruiser with back spikes
    run:'pump', cloth:[1, .35, 0, 0], sw:.52, sy:.16, qw:.21, arm:[.54,.68], leg:[.66,.66],
    pelvis:[[1, both([[.17,.16,.2],[-.17,.16,.2],[.15,-.06,.28],[-.17,-.04,.28],[.08,-.28,.08],[-.1,-.28,.08]])], [0, both([[.25,.14,.12],[.29,.1,0],[.24,-.12,.09],[.16,-.36,0],[.18,.14,.16]])]],
    abdomen:[[1, both([[.18,0,.18],[-.15,0,.18],[.2,1,.28],[-.2,1,.28],[.24,.6,0],[-.2,.5,0]])]],
    chest:[[0, both([[.24,-.14,0],[.14,-.24,.22],[-.2,-.2,.2],[.34,.06,.16],[.18,.16,.52],[-.18,.2,.5],[-.36,.16,.18],[.1,.32,.26],[-.24,.42,.2]])], [1, both([[.26,.26,0],[.41,.05,0],[.3,.06,.13],[.2,-.2,0],[0,.05,0]])], [1, both([[.16,.22,.1],[.1,.42,.24],[-.2,.52,.24],[-.2,.3,.3],[.1,.26,.3]])]], // collar the head sinks into
    neck:[[1, [...slice(.1,.12,.12,.13), ...slice(1,.1,.1,.11)]]],
    head:[[0, both([[.2,-.2,.04],[.27,.02,0],[.16,.13,.09],[-.04,.17,.12],[-.2,.1,.12],[-.17,-.12,.12],[0,-.12,.17],[.02,.06,.19]])], [1, both([[.33,.0,0],[.29,-.075,0],[.06,.1,.215],[.07,.0,.205],[0,.0,0]])], [0, both([[.24,.06,0],[.1,.13,.05],[-.3,.36,0],[-.2,.08,.05]])]],
    upper:[[1, [...slice(-.04,.13,.13,.14), ...slice(.24,.16,.17,.16), ...slice(.58,.11,.11,.12)]]],
    fore:[[0, [...slice(-.02,.13,.17,.14), ...slice(.2,.18,.22,.21), ...slice(.5,.2,.17,.2)]], [1, [[-.44,-.22,0],[-.1,-.02,.13],[-.1,-.02,-.13],[-.2,.34,0],[.02,.1,0]]], [1, [...slice(.48,.14,.13,.14), ...slice(.56,.19,.17,.18), ...slice(.78,.19,.12,.18), ...slice(.88,.1,.06,.11)]]],
    thigh:[[1, [...slice(-.08,.17,.17,.17), ...slice(.2,.24,.2,.22), ...slice(.68,.14,.12,.14)]]],
    shin:[[0, [...slice(-.03,.19,.1,.14), ...slice(.22,.18,.22,.19), ...slice(.64,.12,.12,.13), [.28,-.14,0]]]],
    foot:[[1, both([[-.22,-.12,.09],[-.16,.08,.08],[.1,.1,.09],[.12,-.12,.17],[.4,-.12,.09],[.28,.02,.08]])]],
    pauldron:[[0, [[.24,-.06,-.12],[-.24,-.06,-.14],[.26,.0,.16],[-.28,.0,.16],[.16,.22,-.02],[-.2,.26,-.04],[.18,-.26,.24],[-.18,-.28,.24],[0,.14,.36],[0,-.1,.4]]], [1, [[.1,.12,.12],[-.14,.14,.1],[.0,.0,.28],[-.04,.24,.0],[-.1,.52,.36]]]],
    spikes:[
      { at:[-.24,.26,.2], rest:[-.78,.5,.5], roll:.5, len:1.15, lag:.35, geo:[[0, spike(.15, 1.15)]] },
      { at:[-.28,.0,.17], rest:[-.86,-.06,.62], roll:.5, len:.85, lag:.35, geo:[[1, spike(.13, .85)]] } ],
  };
}
function plate(o, th) { const cx = o.reduce((a, q) => a + q[0], 0) / o.length, cy = o.reduce((a, q) => a + q[1], 0) / o.length; return [...o.map(([z, y]) => [0, y, z]), [th, cy * .7, cx], [-th, cy * .7, cx]]; }
function spike(r, l) { return [[r,0,0],[-r * .8,0,0],[0,0,r],[0,0,-r],[r * 1.25,l * .3,0],[-r * .5,l * .28,r * .8],[-r * .5,l * .28,-r * .8],[-r * .5,l,0]]; }
const pair = (c, pts) => [[c, pts], [c, pts.map(([x, y, z]) => [x, y, -z])]];
const mirror = l => l.map(([c, p]) => [c, p.map(([x, y, z]) => [x, y, -z])]);
const CAST_A = melee({ slice, both, pair, plate }), CAST = [...CAST_A, ...CAST_B]; // each entry: base and own (poses), run, design(), and optionally live(pose, f, sim) for weapons that move by themselves
for (const { base, own, run, lift = 0, point } of CAST_A) { OWN.push({ run }); POSES.push(Object.fromEntries(Object.keys({ ...P, ...own }).map(k => { const o = own[k] ?? {}, q = structuredClone({ ...B, ...base, ...P[k], ...o }); if (P[k] && k !== 'down') { const grounded = ['fR', 'fL'].some(f => q[f][1] < -1); if (grounded) for (const j of ['p', 'c', 'h', 'eR', 'hR', 'eL', 'hL']) q[j][1] += lift; if (point) for (const S of ['R', 'L']) if (q['f' + S][1] < -1) { q['f' + S][1] += .3; q['t' + S] = [.18, -1, 0]; } } return [k, q]; }))); }
for (const { base, own, run } of CAST_B) { OWN.push({ run }); POSES.push(Object.fromEntries(Object.keys({ ...P, ...own }).map(k => [k, structuredClone({ ...B, ...base, ...P[k], ...own[k] })]))); }
const FIST = .06, SZ = 2.15, FLOOR = -1.3, V = () => new T.Vector3(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const X = V(), Y = V(), Z = V(), D = V(), K = V(), M = new T.Matrix4(), Q = new T.Quaternion(), QI = new T.Quaternion(), E = new T.Euler();
const SNAP = { shield:.55, hook:.7, reel:.55, swing:.5, reeled:.6, swung:.45 }, CARRIED = new Set(['hurled', 'reeled', 'swung', 'zip', 'dash', 'super', 'chase', 'down']);
const JOINTS = ['p','c','h','sR','sL','eR','eL','hR','hL','qR','qL','kR','kL','fR','fL'];
export class Figure {
  constructor(scene, i, res, alt = 0) {
    this.i = i; this.col = LOOKS[alt][i]; this.root = new T.Group(); this.air = structuredClone(POSES[i].idle); scene.add(this.root); this.P = POSES[i]; this.pose = structuredClone(this.P.idle); this.live = structuredClone(this.P.idle); this.flow = V(); this.q = new T.Quaternion(); this.lastT = -1;
    // one material: vertex colours carry body / dark, and the glow is tinted by them too
    this.body = new T.MeshLambertMaterial({ vertexColors:true, emissive:0xffffff, emissiveIntensity:.07, flatShading:true, side:2, polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:1, fog:false });
    this.body.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= mix(vColor.rgb, vec3(1.), clamp(emissive.r - 1., 0., 1.));'); };
    this.line = new LineMaterial({ color:this.col.edge, linewidth:1.1, fog:false, resolution:res });
    const cols = [new T.Color(this.col.body).multiplyScalar(CAST[i - 4]?.dim ?? (i ? .92 : .84)), new T.Color(this.col.dark).multiplyScalar(CAST[i - 4]?.dk ?? .5), new T.Color(this.col.edge).multiplyScalar(i > 7 ? 1.15 : .72), new T.Color(0x010102), new T.Color(CAST[i - 4]?.iron ?? 0x3a4048), new T.Color(this.col.glow).multiplyScalar(5)] /* kept under the bloom threshold in shade so facets survive the glow */, d = this.d = design(i); this.sz = d.sz ?? SZ; this.root.scale.setScalar(this.sz);
    const make = (list, deg = 27) => { const p = [], c = [], g = new T.BufferGeometry(), eg = new LineSegmentsGeometry(); for (const [k, pts] of list) hull(pts, p, cols[k], c); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const e = new T.EdgesGeometry(g, deg); eg.setPositions(e.attributes.position.array); e.dispose(); const m = new T.Mesh(g, this.body), l = new LineSegments2(eg, this.line); m.add(l); m.frustumCulled = l.frustumCulled = false; this.root.add(m); return m; };
    this.m = {}; for (const k of ['pelvis', 'abdomen', 'chest', 'neck', 'head']) this.m[k] = make(d[k]); for (const k of ['upper', 'fore', 'thigh', 'shin', 'foot', 'pauldron']) if (d[k] || d[k + 'R']) { this.m[k + 'R'] = make(d[k + 'R'] ?? d[k]); this.m[k + 'L'] = make(mirror(d[k + 'L'] ?? d[k])); }
    this.tails = []; const tail = (o, s, on, from) => { const t = { m:make(s > 0 ? o.geo : mirror(o.geo)), at:o.at && V().set(o.at[0], o.at[1], o.at[2] * s), rest:V().set(o.rest[0], o.rest[1], o.rest[2] * s).normalize(), roll:o.roll * s, len:o.len, lag:o.lag, on:this.m[on] ? on : on + (s > 0 ? 'R' : 'L'), from, s, d:V().set(0, -1, 0), tip:V(), fresh:true }; this.tails.push(t); if (o.next) tail(o.next, s, on, t); };
    for (const s of [1, -1]) { d.tails?.forEach(o => (s > 0 || !o.one) && tail(o, s, o.on ?? 'pelvis')); d.spikes?.forEach(o => (s > 0 || !o.one) && tail(o, s, 'chest')); }
    this.kit = CAST[i - 4]; this.two = Array.isArray(d.weapon) ? null : d.weapon; this.wp = this.two ? [] : (d.weapon ?? []).map(w => ({ ...w, m:Array.from({ length:w.fan?.n ?? 1 }, () => make(w.geo)), q:new T.Quaternion(), at:V(), dir:V() })); if (this.two) this.arm(this.two, make, res); // cast-a lists hand weapons, cast-b has one two-handed weapon
    this.J = Object.fromEntries(JOINTS.map(j => [j, V()])); this.solve();
    const ico = new T.IcosahedronGeometry(3.6, 1), ie = new LineSegmentsGeometry(); ie.setPositions(new T.EdgesGeometry(ico, 8).attributes.position.array); this.shield = new T.Mesh(ico, new T.MeshBasicMaterial({ color:this.col.glow, transparent:true, opacity:.1, depthWrite:false, blending:2, fog:false })); this.shieldL = new LineSegments2(ie, new LineMaterial({ color:this.col.glow, linewidth:1.4, transparent:true, opacity:.8, fog:false, resolution:res })); this.shield.add(this.shieldL); this.shield.visible = false; scene.add(this.shield);
  }
  // ---- which pose, and how hard to snap to it (1 = instantly)
  target(f, sim) {
    const P = this.P; if (f.state === 'aimshot') return [P.shoot, .4]; if (f.state === 'finshot') return [f.f < 5 ? P.charge : P.shoot, .55]; if (f.state === 'recoil') return [f.f < 12 ? P.smashh : P.fall, f.f < 4 ? .8 : .25];
    if (f.look && P[f.look]) return [P[f.look], f.snap ?? .45]; // weapon moves name their own pose
    if (f.state === 'rapid') return this.rapid(f, sim);
    if (f.state === 'atk') { const w = f.f < f.m.s - (f.m.range ? 4 : 0) && !f.done, /* a weapon starts round early, so the blade is there when the hit lands */ N = f.m.pose ?? (f.mid === 'counter' ? 'launch' : f.mid), L = f.m.looks; if (w) return [P[L?.[0] ?? N + 'w'] ?? P.l1w, .5]; if (f.f > f.m.s + f.m.a + f.m.r * .6) return [f.ground ? P.idle : P.fall, .2]; return [P[L?.[1] ?? N + 'h'] ?? P.l1h, .85]; }
    if (f.state === 'flurry') return [[P.l1h, P.l2h, P.l3h][Math.floor(f.f / 6) % 3], f.f % 6 < 2 ? .85 : .4];
    if (f.state !== 'idle' && P[f.state]) return [P[f.state], (f.state === 'hit' || f.state === 'hurled') && f.f < 3 ? .85 : SNAP[f.state] ?? .32];
    if (!f.ground) return [f.vy > .1 ? P.rise : P.fall, .24]; const sp = Math.hypot(f.vx, f.vz), l = this.live;
    if (sp > .08) return [this.runCycle(sim, sp), .5];
    const w = Math.sin(sim.t / 48 * Math.PI * 2) * .03, I = P.idle; for (const j in I) for (let n = 0; n < 3; n++) l[j][n] = I[j][n]; l.p[1] += w * .5; l.c[1] += w; l.h[1] += w * 1.2; l.hR[1] += w * 1.8; l.hL[1] += w * 1.8; return [l, .28];
  }
  runCycle(sim, sp) { // four gaits: glide with arms swept back, pump like a bruiser, prowl behind the claw, sprint almost flat to the ground
    const l = this.live, how = this.d.run, R = OWN[this.i].run ?? { lean:.4, drop:0, rate:.3, stride:.82, twist:how === 'pump' ? .4 : .2 }, a = sim.t * R.rate, k = Math.min(1, sp / .42), c = Math.cos(a), s = Math.sin(a), set = (j, x, y, z) => { l[j][0] = x; l[j][1] = y; l[j][2] = z; }, u = Math.abs(s) * .07 - R.drop;
    set('p', .04, -.12 + u, 0); set('c', .04 + R.lean * k, .46 + u - R.drop * .6, 0); set('h', .1 + (R.lean * 1.4 + .16) * k, .92 + u - R.drop * 1.2, 0); set('g', 1, 0, 0); set('s', -c * R.twist, 0, 1); set('q', c * .3, 0, 1);
    if (how === 'pump') { set('eR', -.3 - c * .4, .3, 1.1); set('hR', .5 - c * .7, .25 - c * .2, .7); set('eL', -.3 + c * .4, .3, -1.1); set('hL', .5 + c * .7, .25 + c * .2, -.7); }
    else if (how === 'prowl') { l.s[0] = .3 - c * .1; set('eR', .3, 0, 1.4); set('hR', 1.16 - c * .08, .42 + s * .06, .74); set('eL', -.5 + c * .3, .3, -1.2); set('hL', .1 + c * .5, .06, -.86); }
    else if (how === 'sprint') { set('eR', .1, .8, .7); set('hR', -.46 - c * .1, .42, .5); set('eL', .1, .8, -.7); set('hL', -.46 + c * .1, .42, -.5); }
    else { set('eR', -.1, .7, 1); set('hR', -.42 - c * .12, .12, .72); set('eL', -.1, .7, -1); set('hL', -.42 + c * .12, .12, -.72); }
    for (const [S, q, r, z] of [['R', c, s, .18], ['L', -c, -s, -.18]]) { const lift = Math.max(0, -r); set('k' + S, 1, -.3, z * 1.4); set('f' + S, q * R.stride - .1 - lift * .1, -1.2 + lift * .62, z); set('t' + S, 1 - lift * .5, r > 0 && q < -.2 ? -.8 : -lift * .8, 0); }
    return l;
  }
  rapid(f, sim) { // whatever the legs are doing, the wrists take turns firing; one shot every 3 frames
    const l = this.live, sp = Math.hypot(f.vx, f.vz), P = this.P; if (f.ground && sp > .08) this.runCycle(sim, sp); else for (const j in l) for (let n = 0; n < 3; n++) l[j][n] = P.rapid[j][n];
    const right = Math.floor(f.f / 3) % 2 === 0, tw = right ? .3 : -.3, [cx, cy] = l.c; l.s[0] = tw; l.s[1] = 0; l.s[2] = 1; l.g[0] = 1; l.g[1] = l.g[2] = 0;
    for (const [S, z, on] of [['R', 1, right], ['L', -1, !right]]) { const e = l['e' + S], h = l['h' + S]; e[0] = cx + .3; e[1] = cy - .5; e[2] = z * .8; h[0] = cx + (on ? 1.16 : .56); h[1] = cy + (on ? .2 : .34); h[2] = z * (on ? .16 : .3); } return [l, .75];
  }
  airLegs(t, f, sim) { // off the ground, any foot the pose plants on the floor hangs instead: tucked on the way up, trailing on the way down, kicked back by recoil
    if (f.ground || CARRIED.has(f.state)) return t; const a = this.air, up = clamp(f.vy / .6, -1, 1) * .5 + .5, kick = f.state === 'recoil' ? Math.max(0, 1 - f.f / 14) : 0, [px, py] = t.p, w = Math.sin(sim.t * .13) * .05, mix = (d, u) => d + (u - d) * up, set = (j, x, y, z) => { a[j][0] = x; a[j][1] = y; a[j][2] = z; }; let any = false;
    for (const S of ['R', 'L']) { const z = S === 'R' ? 1 : -1, foot = t['f' + S]; if (foot[1] > -1.05 || t['t' + S][1] < -.78) continue; if (!any) { any = true; for (const j in t) for (let n = 0; n < 3; n++) a[j][n] = t[j][n]; }
      if (foot[0] > t[S === 'R' ? 'fL' : 'fR'][0]) { set('k' + S, px + 1, py + mix(-.4, .15), z * .34); set('f' + S, px + mix(.3, .34) + kick * .2 + w, py + mix(-.98, -.6) + w, z * .24); set('t' + S, .55, -.83, 0); }
      else { set('k' + S, px + mix(-.1, .4), py - .8, z * .32); set('f' + S, px + mix(-.62, -.5) - kick * .5 - w, py + mix(-1.02, -.74) + kick * .4 - w, z * .24); set('t' + S, -.3 - kick * .5, -.95, 0); } }
    return any ? a : t;
  }
  orient(f, sim) {
    const sp = Math.hypot(f.vx, f.vy, f.vz) || 1, rise = clamp(f.vy / sp, -1, 1); let yaw = Math.atan2(-f.fz, f.fx), pitch = 0;
    if (f.state === 'hurled') { if (Math.hypot(f.vx, f.vz) >= .15) yaw = Math.atan2(f.vz, -f.vx); pitch = -Math.asin(rise); } else if (f.state === 'reeled' && Math.hypot(f.vx, f.vz) >= .15) { yaw = Math.atan2(-f.vz, f.vx); pitch = Math.asin(rise); } else if (f.state === 'swung' && sim.f) { const o = sim.f[1 - f.i], x = o.x - f.x, z = o.z - f.z; if (x || z) { yaw = Math.atan2(-z, x); pitch = Math.atan2(o.y - f.y, Math.hypot(x, z)); } } else if (f.state === 'zip' || f.state === 'dash' || f.state === 'super' || f.state === 'chase') pitch = Math.asin(rise); else if (f.state === 'atk' && f.f < f.m.s) pitch = clamp(f.vy * .4, -.7, .7);
    this.q.setFromEuler(E.set(0, yaw, pitch, 'YXZ'));
  }
  tick(f, sim) {
    let [goal, k] = this.target(f, sim); if (this.kit?.live) goal = this.kit.live(goal, f, sim, this) ?? goal; const t = this.airLegs(goal, f, sim); for (const j in this.pose) for (let n = 0; n < 3; n++) this.pose[j][n] += (t[j][n] - this.pose[j][n]) * k;
    D.set(-f.vx - f.fx * .1, -f.vy * .9, -f.vz - f.fz * .1); this.flow.lerp(D, .2); this.orient(f, sim); this.solve(); this.cloth(f, sim.t);
  }
  // ---- cloth: every plate and spike keeps a direction in the world and swings toward its rest pose plus the wind
  cloth(f, t) {
    for (const c of this.tails) {
      const wind = this.flow.length(), [stiff, blow, sag, sway] = this.d.cloth, on = this.m[c.on].quaternion; D.copy(c.rest).applyQuaternion(on).applyQuaternion(this.q); if (sway) { D.y -= sag; D.x += Math.sin(t * .11 + c.roll * 4 + c.len) * sway; D.z += Math.cos(t * .09 + c.roll * 3) * sway; } D.normalize().multiplyScalar(stiff).addScaledVector(this.flow, blow).normalize();
      if (c.fresh) { c.d.copy(D); c.fresh = false; } else c.d.lerp(D, Math.min(.6, c.lag + wind * .1)).normalize();
    }
  }
  // ---- turn joint targets into an actual body
  solve() {
    const p = this.pose, J = this.J, d = this.d, get = (v, a) => v.set(a[0], a[1], a[2]), m = this.m;
    get(J.p, p.p); get(J.c, p.c); get(J.h, p.h); if (d.drop) for (const j of 'pch') J[j].y -= d.drop; if (d.tor) { K.subVectors(J.h, J.c).multiplyScalar(d.tor); J.c.sub(J.p).multiplyScalar(d.tor).add(J.p); J.h.copy(J.c).add(K); }
    Y.subVectors(J.c, J.p).normalize(); Y.y += .25; get(Z, p.q); this.basis(m.pelvis, J.p, 'z'); J.qR.set(0, -.08, d.qw).applyQuaternion(m.pelvis.quaternion).add(J.p); J.qL.set(0, -.08, -d.qw).applyQuaternion(m.pelvis.quaternion).add(J.p);
    Y.subVectors(J.c, J.p).normalize(); K.subVectors(J.h, J.c).normalize(); Y.add(K); get(Z, p.s); this.basis(m.chest, J.c, 'z'); J.sR.set(0, d.sy, d.sw).applyQuaternion(m.chest.quaternion).add(J.c); J.sL.set(0, d.sy, -(d.swL ?? d.sw)).applyQuaternion(m.chest.quaternion).add(J.c);
    Y.subVectors(J.c, J.p); const l = Y.length(); get(Z, p.s); K.fromArray(p.q); Z.add(K); this.basis(m.abdomen, J.p, 'z'); m.abdomen.scale.y = l;
    Y.subVectors(J.h, J.c); const n = Y.length(); get(Z, p.s); this.basis(m.neck, J.c, 'z'); m.neck.scale.y = n;
    get(X, p.g); Y.subVectors(J.h, J.c).normalize(); Y.y += .3; this.basis(m.head, J.h, 'x');
    this.limb('R', 's', 'e', 'h', d.arm, 'upper', 'fore', -1); if (this.two) this.grip(); this.limb('L', 's', 'e', 'h', d.armL ?? d.arm, 'upper', 'fore', -1);
    for (const w of this.wp) { this.hold(w, p); if (w.S === 'R' && p.o[0]) for (let i = 0; i < 4; i++) { this.off = w.at.clone().addScaledVector(w.dir, p.o[0]).sub(K.set(0, FIST, 0).applyQuaternion(m.foreL.quaternion)); this.limb('L', 's', 'e', 'h', d.armL ?? d.arm, 'upper', 'fore', -1); this.off = null; } } // the off hand is solved to a point on the haft
    this.limb('R', 'q', 'k', 'f', d.leg, 'thigh', 'shin', 1); this.limb('L', 'q', 'k', 'f', d.leg, 'thigh', 'shin', 1);
    for (const S of ['R', 'L']) {
      get(X, p['t' + S]); Y.subVectors(J['k' + S], J['f' + S]).normalize(); K.set(1, 0, 0).applyQuaternion(m['shin' + S].quaternion); Y.addScaledVector(K, .35); this.basis(m['foot' + S], J['f' + S], 'x');
      if (d.pauldron) { const o = m['pauldron' + S], s = S === 'R' ? 1 : -1; Z.subVectors(J['e' + S], J['s' + S]).normalize(); K.set(0, 0, s).applyQuaternion(m.chest.quaternion); Z.multiplyScalar(.55).addScaledVector(K, 1).multiplyScalar(s); Y.set(0, 1, 0).applyQuaternion(m.chest.quaternion); this.basis(o, J['s' + S], 'zz'); }
    }
  }
  hold(w, p) { // the weapon sits in the fist, pointing along w with its edge toward v. Fans open their ribs around the pivot
    const S = w.S, L = S === 'L'; w.at.set(0, FIST, 0).applyQuaternion(this.m['fore' + S].quaternion).add(this.J['h' + S]); Y.fromArray(L ? p.wl : p.w).normalize(); w.dir.copy(Y); X.fromArray(L ? p.vl : p.v); Z.crossVectors(X, Y); this.basis(w.m[0], w.at, 'z'); w.q.copy(w.m[0].quaternion);
    if (w.fan) w.m.forEach((m, i) => { const a = (i - (w.fan.n - 1) / 2) * w.fan.step * p.o[L ? 2 : 1]; m.quaternion.copy(w.q).multiply(Q.setFromAxisAngle(K.set(0, 0, 1), a)); m.position.copy(w.at).addScaledVector(K.set(0, 0, 1).applyQuaternion(w.q), (i % 2 - .5) * .02); });
  }
  blades() { // every cutting edge in world space, [inner, outer], for the swing ribbons
    this.root.updateMatrixWorld(); if (this.two) { if (this.ball) { const c = this.ball.getWorldPosition(V()), r = this.two.ball * this.sz; return [[c.clone().add(K.set(0, -r, 0)), c.clone().add(K.set(0, r, 0))]]; } const e = this.two.edge ?? [[0, .6, 0], [0, 1.6, 0]]; return [e.map(q => V().fromArray(q).applyMatrix4(this.w.matrixWorld))]; }
    return this.wp.map(w => [w.base, w.tip].map(q => V().fromArray(Array.isArray(q) ? q : [0, q ?? 1, 0]).applyMatrix4(w.m[0].matrixWorld)));
  }
  // ---- weapons. The main hand carries it, the off hand is solved to a point on the haft (sliding toward the main hand if it cannot reach)
  arm(w, make, res) {
    this.w = make(w.geo); this.wl = [];
    if (w.chain) { const q = w.linkLen, b = .022, bar = (y0, y1, z0, z1) => [0, [[b,y0,z0],[-b,y0,z0],[b,y1,z1],[-b,y1,z1],[b,y0 + (z0 === z1 ? 0 : b * 2),z0 - (z0 === z1 ? Math.sign(z0) * b * 2 : 0)],[-b,y0 + (z0 === z1 ? 0 : b * 2),z0 - (z0 === z1 ? Math.sign(z0) * b * 2 : 0)],[b,y1 - (z0 === z1 ? 0 : -b * 2),z1 - (z0 === z1 ? Math.sign(z0) * b * 2 : 0)],[-b,y1 - (z0 === z1 ? 0 : -b * 2),z1 - (z0 === z1 ? Math.sign(z0) * b * 2 : 0)]]];
      const h = q * .66, g = .13, end = s => [0, [[b,s * h,-g * .5],[b,s * h,g * .5],[-b,s * h,-g * .5],[-b,s * h,g * .5],[b,s * (h - .06),-g * .4],[b,s * (h - .06),g * .4],[-b,s * (h - .06),-g * .4],[-b,s * (h - .06),g * .4],[b,s * (h - .07),-g],[b,s * (h - .07),g],[-b,s * (h - .07),-g],[-b,s * (h - .07),g]]], link = [bar(-h + .06, h - .06, g, g), bar(-h + .06, h - .06, -g, -g), end(1), end(-1)];
      this.links = Array.from({ length:40 }, () => make(link));
      const r = w.ball, f = (1 + Math.sqrt(5)) / 2, ico = [], sph = (v, k) => { const l = Math.hypot(...v); return v.map(a => a / l * r * k); }; for (const a of [-1, 1]) for (const c of [-f, f]) ico.push([0, a, c], [a, c, 0], [c, 0, a]);
      const core = [...ico.map(v => sph(v, 1))]; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { const d = Math.hypot(...ico[i].map((a, n) => a - ico[j][n])); if (d < 2.1) core.push(sph(ico[i].map((a, n) => a + ico[j][n]), .985)); }
      const list = [[4, core]]; for (let i = 0; i < 12; i++) { const at = (t, h, k) => { const c = Math.sqrt(1 - h * h) * r * k, a = (t + h * .9) / 12 * Math.PI * 2; return [Math.cos(a) * c, h * r * k, Math.sin(a) * c]; }; list.push([i % 2 ? 0 : 1, [at(i, -.15, 1.04), at(i + 1, -.15, 1.04), at(i, .15, 1.04), at(i + 1, .15, 1.04), at(i, -.15, .8), at(i + 1, .15, .8)]]); }
      list.push([0, [[.13,r * 1.02,.13],[-.13,r * 1.02,.13],[.13,r * 1.02,-.13],[-.13,r * 1.02,-.13],[.07,r * 1.28,.07],[-.07,r * 1.28,.07],[.07,r * 1.28,-.07],[-.07,r * 1.28,-.07]]]); this.ball = make(list, 9); }
    if (w.city) { const { n, h, c, y, has } = w.city, L = { wall:[], inner:[], mid:[], hot:[] }, seen = new Set(), DIRS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]; // the same rule the city uses: outside faces dark with blue lines, broken faces hot
      for (let j = 0; j < h; j++) for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (has(i, j, k)) for (const D of DIRS) { if (has(i + D[0], j + D[1], k + D[2])) continue; const q = [i + D[0], j + D[1], k + D[2]], broken = q.every((v, a) => v >= 0 && v < [n, h, n][a]) || q[1] < 0, ax = D.findIndex(Boolean), u = (ax + 1) % 3, v = (ax + 2) % 3, c0 = [i, j, k]; if (D[ax] > 0) c0[ax]++; const cs = [[0,0],[1,0],[1,1],[0,1]].map(([a, b]) => { const e = [...c0]; e[u] += a; e[v] += b; return e; }), P = cs.map(e => [(e[0] - n / 2) * c, y + e[1] * c, (e[2] - n / 2) * c]); for (const t of [0,1,2,0,2,3]) (broken ? L.inner : L.wall).push(...P[t]); for (let e = 0; e < 4; e++) { const key = cs[e].map((a, d) => a + cs[(e + 1) % 4][d]).join() + broken; if (seen.has(key)) continue; seen.add(key); (broken ? L.hot : L.mid).push(...P[e], ...P[(e + 1) % 4]); } }
      for (const [k, col] of [['wall', 0x0b1424], ['inner', 0x4a2208]]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(L[k], 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color:col, side:2, fog:false, polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:1 })); m.frustumCulled = false; this.w.add(m); }
      for (const [k, col, lw] of [['mid', new T.Color(0x5fa6d2), 1.5], ['hot', new T.Color(0xffa63d).multiplyScalar(1.5), 2.6]]) { const g = new LineSegmentsGeometry(); g.setPositions(L[k]); const mat = new LineMaterial({ color:col, linewidth:lw, fog:false, resolution:res }), l = new LineSegments2(g, mat); l.frustumCulled = false; this.w.add(l); this.wl.push(mat); } }
  }
  grip() {
    const p = this.pose, J = this.J, d = this.d, w = d.weapon, full = (d.armL ?? d.arm)[0] + (d.armL ?? d.arm)[1]; Y.fromArray(p.w).normalize(); Z.fromArray(p.we).cross(Y); this.basis(this.w, J.hR, 'z'); this.wd ??= V(); this.wd.copy(Y); if (p.sl) this.w.position.addScaledVector(this.wd, -p.sl[0]); // sl: how far up the haft the main hand has slid
    if (Math.abs(p.off[0]) > .05) { let o = p.off[0]; for (let n = 0; n < 40 && K.copy(J.hR).addScaledVector(this.wd, o).distanceTo(J.sL) > full * 1.04; n++) o -= Math.sign(o) * .03; this.offHand = (this.offHand ?? V()).copy(J.hR).addScaledVector(this.wd, o); this.offAt = o; } else this.offHand = null;
    if (w.chain) { // links ride a curve from the end of the grip to the ball
      const a = V().copy(J.hR).addScaledVector(this.wd, .2), b = V().fromArray(p.b), m = V().fromArray(p.bm); b.y -= d.drop ?? 0; m.y -= d.drop ?? 0; const cur = new T.QuadraticBezierCurve3(a, m, b), L = cur.getLength() - w.ball * 1.2, n = Math.min(this.links.length, Math.max(2, Math.round(L / w.linkLen))), tot = cur.getLength(), t = V();
      this.links.forEach((l, i) => { l.visible = i < n; if (i >= n) return; const u = (i + .5) / n * L / tot; cur.getPointAt(u, l.position); cur.getTangentAt(u, t); Y.copy(t); Z.set(0, 0, 1); if (Math.abs(Y.z) > .9) Z.set(1, 0, 0); X.crossVectors(Y, Z).normalize(); const q = i % 2 ? 1.25 : -.3; Z.crossVectors(X, Y).multiplyScalar(Math.cos(q)).addScaledVector(X, Math.sin(q)); this.basis(l, V().copy(l.position), 'z'); });
      cur.getTangentAt(1, t); Y.copy(t).negate(); Z.set(.3, .5, 1); this.basis(this.ball, b, 'z'); }
  }
  // a point on the weapon in the world: x toward the cutting edge, y along the haft
  weaponAt(x, y, z = 0) { this.root.updateMatrixWorld(); return V().set(x, y, z).applyMatrix4(this.w.matrixWorld); }
  basis(o, at, keep) { // orthonormal frame from two of X Y Z. 'z': y is exact; 'zz': z is exact; 'x': x is exact
    if (keep === 'z') { Y.normalize(); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); } else if (keep === 'zz') { Z.normalize(); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); } else { X.normalize(); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X); }
    o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); o.position.copy(at);
  }
  limb(S, a, b, c, len, up, low, bend) {
    const J = this.J, p = this.pose, A = J[a + S], B = J[b + S], C = J[c + S]; D.fromArray(p[c + S]); if (this.d.drop && (c === 'h')) D.y -= this.d.drop; if (S === 'L' && c === 'h' && this.offHand) D.copy(this.offHand); if (S === 'L' && c === 'h' && this.off) D.copy(this.off); D.sub(A); let L = D.length() || .01; const full = len[0] + len[1], st = clamp(L / full, 1, 1.12), l1 = len[0] * st, l2 = len[1] * st; D.divideScalar(L); L = clamp(L, full * .3, full * st * .998);
    K.fromArray(p[b + S]); if (this.d.drop && b === 'e') K.y -= this.d.drop; K.sub(A); if (bend > 0) K.x += .06; else K.y -= .06; K.addScaledVector(D, -K.dot(D)).normalize(); const n = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - n * n));
    B.copy(A).addScaledVector(D, n).addScaledVector(K, h); C.copy(A).addScaledVector(D, L);
    for (const [k, s, e, l0] of [[up, A, B, len[0]], [low, B, C, len[1]]]) { const o = this.m[k + S]; Y.subVectors(e, s).normalize(); X.copy(K).multiplyScalar(bend); Z.crossVectors(X, Y); this.basis(o, s, 'z'); o.scale.y = st; }
  }
  draw(f, sim, wire) {
    const g = this.root, hurt = f.state === 'hit' || f.state === 'hurled', shake = sim.stop > 0 && hurt ? (sim.stop % 4 < 2 ? .28 : -.28) : 0; g.visible = !f.gone && !(f.state === 'chase' && f.f > 2 && f.f < 11);
    this.orient(f, sim); g.quaternion.copy(this.q); g.position.set(f.x + shake, f.y + 2.85 * this.sz / SZ, f.z - shake);
    const blink = f.inv && !wire && sim.t % 6 < 3, hot = !wire && (f.state === 'tell' || f.state === 'atk' && f.m?.hot && !f.done && f.f < f.m.s); this.body.color.setScalar(wire ? 0 : 1); if (hot) this.body.emissive.setScalar(sim.t % 6 < 3 ? 7 : .6); else this.body.emissive.setScalar(wire ? 0 : blink ? 9 : 1); // red and white: this one goes through a held shield this.line.color.set(wire ? this.col.wire : this.col.edge).multiplyScalar(wire ? 1 : .8); this.line.linewidth = wire ? 1.8 : hot ? 3.4 : 1; if (hot) this.line.color.set(sim.t % 6 < 3 ? 0xffffff : 0xff2a1a).multiplyScalar(1.6); for (const m of this.wl ?? []) m.resolution.copy(this.line.resolution);
    QI.copy(this.q).invert(); const low = f.ground || f.state === 'down' ? FLOOR : -9;
    for (const t of this.tails) {
      const o = t.m; if (t.from) o.position.copy(t.from.tip); else o.position.copy(t.at).applyQuaternion(this.m[t.on].quaternion).add(this.m[t.on].position);
      Y.copy(t.d).applyQuaternion(QI); const room = (low - o.position.y) / t.len; if (Y.y < room) { const h = Math.hypot(Y.x, Y.z) || 1, y = clamp(room, -.98, .98), r = Math.sqrt(1 - y * y) / h; Y.set(Y.x * r, y, Y.z * r); } // plates slide along the floor, never through it
      Z.set(0, 0, 1); if (Math.abs(Y.z) > .95) Z.set(1, 0, 0); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); K.copy(X); const c = Math.cos(t.roll), s = Math.sin(t.roll); X.multiplyScalar(c).addScaledVector(Z, s); Z.multiplyScalar(c).addScaledVector(K, -s); o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); t.tip.copy(o.position).addScaledVector(Y, t.len * .86);
    }
    if (this.two?.city) this.w.visible = f.slab == null || f.slab > 0;
    const on = f.state === 'shield'; this.shield.visible = on; if (on) { this.shield.position.set(f.x, f.y + 2.8, f.z); this.shield.rotation.y = sim.t * .02; this.shield.scale.setScalar(.82 + f.en * .0025 + (f.f < 8 ? .12 : 0)); this.shieldL.material.linewidth = f.f < 8 ? 3 : 1.4; }
  }
  joint(j) { this.root.updateMatrixWorld(); return (this.J[j]?.clone() ?? V()).applyMatrix4(this.root.matrixWorld); }
}

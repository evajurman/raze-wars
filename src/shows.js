// Finales of the melee fighters. The common parts (they hit the ground, the last blow on the beat, the shockwave) live in sim.js; what happens in between is one entry per fighter:
//   place(sim, n, f, o)            optional: [x, y, z] where the winner stands when it starts. Default: up on a high ledge of air
//   tick(sim, n, f, o, T, k)       sim frames 19 to about 160. Move both fighters, k.hit(), k.bore(), sim.emit(). Uses sim.rnd() only
//   cam(view, sim, n, k)           { id, p, t, fov, roll }: a new id is a hard cut
//   draw(view, sim, n, k, wire)    props, through k.prop(name, make). Anything not asked for this frame hides itself
//   event(view, e, sim)            sparks and rings for your own { k:'finfx', id } events
//   sound(m, e, t, X)              their sounds, with the tools of music.js
import { SHOWS_A } from './finale-a.js'; import { SHOWS_B } from './finale-b.js'; import { SHOWS_C } from './finale-c.js';
export const SHOWS = { ...SHOWS_A, ...SHOWS_B, ...SHOWS_C };

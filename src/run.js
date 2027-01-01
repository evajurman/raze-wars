// An arcade run: who you meet, in what order, and how hard they fight.
import { NAMES, LOOKS } from './looks.js';
// from, to: CPU level of the first and last match (0 easy, 1 normal, 2 hard, and anything between). shadow: the level of the dark version of yourself at the end, if there is one.
export const TIERS = [{ name:'Easy', from:0, to:.7 }, { name:'Normal', from:.5, to:1.5, shadow:1.6 }, { name:'Hard', from:1.2, to:2, shadow:2 }];
const RIVALS = 6;
const far = (a, b) => Math.hypot((a >> 16) - (b >> 16), (a >> 8 & 255) - (b >> 8 & 255), (a & 255) - (b & 255));
export const coat = (n, c, alt) => { const me = LOOKS[alt % 2][c].body, [p, q] = [0, 1].map(k => far(LOOKS[k][n].body, me)); return p < 100 && q > p ? 1 : 0; }; // a rival too close to your colour wears their second one
// What happens in a run, in order: two fights, a bonus stage, and so on, then the monolith, then your shadow. The kinds that are not 'fight' live in stages.js.
const BONUS = { 2:'race', 4:'targets', 6:'boss' }; // after this many rivals
export function plan(c, alt, tier, order) { const q = TIERS[tier], foes = order.filter(n => n !== c).slice(0, RIVALS), l = foes.flatMap((n, i) => [{ kind:'fight', c:n, alt:coat(n, c, alt), level:q.from + (q.to - q.from) * i / (RIVALS - 1) }, ...(BONUS[i + 1] ? [{ kind:BONUS[i + 1] }] : [])]); if (q.shadow != null) l.push({ kind:'fight', c, alt:alt + 2, level:q.shadow, shadow:true }); return { c, alt, tier, stops:l, n:0, retries:0, frames:0 }; }
export const shuffled = () => { const l = NAMES.map((_, i) => i); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
export const clock = f => { const s = Math.round(f / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

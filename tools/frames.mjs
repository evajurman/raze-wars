// node tools/frames.mjs [fighter]  - frame data, measured by pressing the buttons rather than read from the tables. 60 frames a second.
// frames: from the press to the hit, or from letting go for a held move. It is a range because swings stretch to land on the beat.
import { NAMES } from '../src/looks.js'; import { arena, who, table, J, K, L } from './lab.mjs';
const tap = b => n => n < 2 ? b : 0, held = (b, h) => n => n < h ? b : 0, full = s => { s.f[1].sync = 100; }, rubble = s => { s.f[1].slab = 8; }, wolf = s => { s.f[1].wolf = 1; };
// name, buttons, when it is let go, who has it, setup, distance for the shield test
const HOLD = { 1:['missiles', 70, 70], 0:['blast', 70, 70], 2:['grab', 50, 50], 3:['rapid fire', 60, 0], 4:['spin', 80, 0], 5:['wolf pounce', 1, 0, 14, wolf], 6:['big chop', 60, 60], 7:['copies', 50, 0], 8:['vault', 45, 45, 14], 9:['grind', 60, 0, 14], 10:['reap', 60, 60], 11:['rubble blast', 40, 40, 14, rubble] };
const moves = c => [['punch', tap(J), 0], ['smash', held(J | K, 20), 20], ['super', n => n < 4 ? 7 : 0, 0, 9, full], [c < 4 ? c === 2 ? 'tap: hook' : 'tap: shot' : 'tap: weapon', tap(K), 0], ...(c === 11 ? [['tap: rubble', tap(K), 0, 9, rubble]] : []), ['hold: ' + HOLD[c][0], held(K, HOLD[c][1]), HOLD[c][2], HOLD[c][3], HOLD[c][4]]];
function run(c, press, gap, { mine = () => 0, shift, prep, from = 0 } = {}) { // what happens to FLARE, standing in front of it
  const s = arena(c ? 0 : 1, c, gap, { shift, prep }), d = s.f[0], r = { hit:null, tell:false, got:null }; for (let n = -30; n < 260; n++) { const hp = d.hp, m = mine(n); s.tick([typeof m === 'number' ? { x:0, y:0, b:m } : m, { x:0, y:0, b:n < 0 ? 0 : press(n) }]); for (const e of s.ev) { if (e.k === 'tell' && e.by === 1) r.tell = true; if (n >= from && ['perfect', 'parry', 'block'].includes(e.k) && (e.on === 0 || e.k === 'block')) r.got ??= e.k; } if (d.hp < hp - .01 && n >= from || d.state === 'hit' && r.hit == null && n >= from) { r.hit ??= n; r.got ??= 'hit'; } } return r;
}
const list = process.argv[2] ? [who(process.argv[2])] : NAMES.map((_, i) => i); if (list[0] == null) { console.log('No fighter called ' + process.argv[2] + '. Try: ' + NAMES.join(' ')); process.exit(1); }
const rows = [['fighter', 'move', 'close', 'far', 'flash', 'held shield', 'perfect shield', 'dash parry']];
for (const c of list) for (const [name, press, off, gap = 9, prep] of moves(c)) {
  const from = Math.max(0, off - 1), span = g => { const t = []; for (let p = 0; p < 6; p++) { const r = run(c, press, g, { shift:p, prep, from }); if (r.hit != null) t.push(r.hit - off); } return !t.length ? '-' : Math.min(...t) === Math.max(...t) ? t[0] : `${Math.min(...t)}-${Math.max(...t)}`; }, open = run(c, press, gap, { prep, from });
  const tries = f => { let k = 0; for (let w = from - 12; w < (open.hit ?? 60) + 4; w++) k += f(w); return k; }, shield = tries(w => run(c, press, gap, { prep, from, mine:n => n >= w && n < w + 14 ? L : 0 }).got === 'perfect'), parry = tries(w => run(c, press, gap, { prep, from, mine:n => ({ x:0, y:0, b:n >= w && n < w + 3 ? L : 0, world:n >= w && n < w + 3 ? [1, 0] : null }) }).got === 'parry');
  rows.push([NAMES[c], name, span(5), span(24), open.tell ? 'yes' : '', run(c, press, gap, { prep, from, mine:() => L }).got === 'hit' ? 'LOSES' : 'blocks', shield ? shield + ' frames' : 'LOSES', parry ? parry + ' frames' : 'LOSES']);
}
table(rows);

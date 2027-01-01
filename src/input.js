// Keyboard and gamepad to { x, y, b }: stick plus a button bitmask (J=1 K=2 L=4 Space=8). Also: which device you last touched, what its buttons are called, menu presses and rumble.
import { SET, BINDS, bound, layout } from './settings.js';
const BIT = [0, 0, 0, 0, 1, 2, 4, 8]; // the fight buttons, in the order of MOVES in settings.js
const down = new Set(), hit = new Set(), mute = new Map(), seat = [null, null], was = new Map();
export const input = { device:'keys', kind:'xbox', key:'', onDevice:null, onPads:null, grab:null };
const use = (d, g) => { const { kind, key } = g ? info.get(g) : input; if (input.device === d && input.kind === kind && input.key === key) return; input.device = d; input.kind = kind; input.key = key; input.onDevice?.(); };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input,select')) return; if (e.target.tagName !== 'BUTTON' && (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Slash' || bound(e.code, true))) e.preventDefault(); if (!e.repeat) { down.add(e.code); hit.add(e.code); use('keys'); } });
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
addEventListener('gamepadconnected', e => { if (controllers().some(c => c.index === e.gamepad.index)) input.onPads?.(true, e.gamepad); }); addEventListener('gamepaddisconnected', e => { was.delete(e.gamepad.index); sides.delete(e.gamepad.index); mute.delete(e.gamepad.index); input.onPads?.(false, e.gamepad, seat.includes(e.gamepad.index)); });
const sides = new Map(); let known = {}; try { known = JSON.parse(localStorage.razeSeats) ?? {}; } catch {} // whose controller is whose: 0, 1, or null for a spare. Remembered for next time
const sit = (g, key) => { const free = [0, 1].filter(p => ![...sides.values()].includes(p)); sides.set(g.index, free.includes(known[key]) ? known[key] : free[0] ?? null); };
const info = new WeakMap(), list = () => { const seen = {}, l = [...(navigator.getGamepads?.() ?? [])].filter(g => g?.connected !== false && g?.buttons.length >= 8); for (const g of l) { const n = seen[g.id] = (seen[g.id] ?? 0) + 1, kind = kindOf(g), key = g.id + '#' + n; info.set(g, { kind, key, p:layout(key, kind) }); if (!sides.has(g.index)) sit(g, key); } return l; }, press = (g, i) => { const q = g.buttons[i < 12 ? info.get(g).p.at[i] : i]; return !!q && (q.pressed || q.value > .35); };
const kindOf = g => /xbox|xinput|045e/i.test(g.id) ? 'xbox' : /054c|dualsense|dualshock|playstation|wireless controller/i.test(g.id) ? 'ps' : /057e|nintendo|joy-con|pro controller/i.test(g.id) ? 'nin' : 'xbox';
function dir(g) { const ax = g.axes[0] ?? 0, ay = g.axes[1] ?? 0, far = Math.hypot(ax, ay) > .35, a = far ? Math.round(Math.atan2(-ay, ax) / (Math.PI / 4)) * Math.PI / 4 : 0; return { x:press(g, 15) ? 1 : press(g, 14) ? -1 : far ? Math.round(Math.cos(a)) : 0, y:press(g, 12) ? 1 : press(g, 13) ? -1 : far ? Math.round(Math.sin(a)) : 0 }; } // eight clean directions, whatever the stick is doing
function pad(g) { let b = 0; const m = mute.get(g.index); info.get(g).p.does.forEach((bit, i) => { const p = press(g, i); if (!p) m?.delete(i); if (p && !m?.has(i)) b |= bit; }); const d = dir(g); if (b || d.x || d.y) use('pad', g); return { ...d, b }; }
const join = (...l) => l.reduce((a, q) => ({ x:a.x || q.x, y:a.y || q.y, b:a.b | q.b }));
const MAKES = { xbox:'Xbox', ps:'PlayStation', nin:'Nintendo' };
export const controllers = () => { const l = list().map(g => ({ kind:info.get(g).kind, key:info.get(g).key, index:g.index, side:sides.get(g.index) })); for (const c of l) { const same = l.filter(q => q.kind === c.kind); c.name = MAKES[c.kind] + (same.length > 1 ? ' ' + (same.indexOf(c) + 1) : ''); } return l; };
export const padOf = player => controllers().find(c => c.side === player);
export function moveTo(index, player) { const l = controllers(), me = l.find(c => c.index === index), o = l.find(c => c.side === player); if (!me || o === me) return; if (o) { sides.set(o.index, me.side); known[o.key] = me.side; } sides.set(index, player); known[me.key] = player; try { localStorage.razeSeats = JSON.stringify(known); } catch {} } // whoever was there takes the place you left
export function poll(two) {
  const on = c => down.has(c) || hit.has(c) ? 1 : 0, [k, k2] = BINDS.map(m => ({ x:on(m[3]) - on(m[1]), y:on(m[0]) - on(m[2]), b:m.reduce((b, c, i) => on(c) ? b | BIT[i] : b, 0) })), L = list(), none = { x:0, y:0, b:0 }; hit.clear();
  if (!two) { const l = L.map(pad), i = l.findIndex(q => q.b || q.x || q.y); if (i >= 0) seat[0] = L[i].index; return [join(k, ...l), null]; } // alone, any controller is yours
  const [a, c] = [0, 1].map(p => L.find(g => sides.get(g.index) === p)); seat[0] = a?.index ?? null; seat[1] = c?.index ?? null; return [join(k, a ? pad(a) : none), join(k2, c ? pad(c) : none)]; // two players: each has their own keys, and the controller given to them
}
export function settle() { down.clear(); hit.clear(); for (const g of list()) mute.set(g.index, new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter(i => press(g, i)))); } // whatever is held right now does nothing until it is let go, so a menu press never becomes a punch
const NAMES = [[2, 'alt'], [3, 'top'], [4, 'lb'], [5, 'rb'], [8, 'view'], [9, 'start']];
export function menuPresses() { // [name, which player, which controller], with a repeat while a direction is held
  if (input.grab) return grabbed(); const out = []; list().forEach(g => { const o = was.get(g.index) ?? {}, d = dir(g), now = { l:d.x < 0, r:d.x > 0, u:d.y > 0, d:d.y < 0 }; for (const [i, k] of NAMES) now[k] = press(g, i); { const s = info.get(g).p.sel; now.ok = press(g, s); now.no = press(g, 1 - s); } for (const k in now) { const t = now[k] ? (o[k] ?? 0) + 1 : 0; if (t === 1 && was.has(g.index) || k.length === 1 && t > 22 && t % 7 === 0) { out.push([k, sides.get(g.index), g.index]); use('pad', g); } o[k] = t; } was.set(g.index, o); }); return out;
}
const held = new Map(); // while a menu waits for one particular button, everything else about the controller is ignored
let only = null; export function grab(fn, key = null) { held.clear(); was.clear(); input.grab = fn; only = key; }
function grabbed() {
  for (const g of list()) { if (only && info.get(g).key !== only) continue; const now = new Set(g.buttons.flatMap((q, i) => i < 12 && (q.pressed || q.value > .35) ? [i] : [])), h = held.get(g.index); held.set(g.index, now); const i = h && [...now].find(q => !h.has(q)); if (i != null) { ({ kind:input.kind, key:input.key } = info.get(g)); input.device = 'pad'; input.grab(i); break; } } was.clear(); return [];
}
export function rumble(player, strong, weak, ms) { if (!SET.rumble) return; const g = list().find(q => q.index === seat[player]); g?.vibrationActuator?.playEffect?.('dual-rumble', { duration:ms, strongMagnitude:Math.min(1, strong), weakMagnitude:Math.min(1, weak) })?.catch?.(() => {}); }
// ---- what to print on screen for each button
const FACE = { xbox:['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS'], ps:['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'], nin:['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'L stick', 'R stick'] };
export const face = (i, kind = input.kind) => FACE[kind][i];
const BITS = { J:1, K:2, L:4, Space:8, JK:3, JKL:7 }, ORDER = [2, 0, 3, 1, 5, 4, 7, 6, 10, 11];
function onPad(k, on = input) { // the button that does this right now, or the buttons to press together if nothing does it alone
  const p = layout(on.key, on.kind), face1 = i => face(i, on.kind), fixed = { OK:p.sel, BACK:1 - p.sel, COLOUR:3, H:8, PAUSE:9 }; if (k in fixed) return face1(fixed[k]); const i = ORDER.find(q => p.does[q] === BITS[k]); if (i != null) return face1(i).replace(' ', '\u00a0'); return k.length > 1 && k !== 'Space' ? [...k].map(q => onPad(q, on)).join(' ') : '–';
}
const SIGNS = { ArrowUp:'↑', ArrowLeft:'←', ArrowDown:'↓', ArrowRight:'→', Comma:',', Period:'.', Slash:'/', Semicolon:';', Quote:"'", BracketLeft:'[', BracketRight:']', Backslash:'\\', Minus:'-', Equal:'=', ShiftLeft:'Left Shift', ShiftRight:'Right Shift', NumpadAdd:'Num +', NumpadSubtract:'Num -', NumpadMultiply:'Num *', NumpadDivide:'Num /', NumpadDecimal:'Num .' };
export const keyName = c => (SIGNS[c] ?? c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ').replace(/([a-z])([A-Z])/g, '$1 $2')).replace(/ /g, '\u00a0');
const ON_KEYS = { W:[0], A:[1], S:[2], D:[3], J:[4], K:[5], L:[6], Space:[7], JK:[4, 5], JKL:[4, 5, 6], OK:[4], BACK:[6], COLOUR:[5] }, onKeys = (k, p) => ON_KEYS[k]?.map(i => keyName(BINDS[p][i])).join(' ') ?? (k === 'PAUSE' ? 'Esc' : k); // the letters in the game's own texts stand for what they do on the usual keys
export const label = (k, dev = input.device) => dev === 'pad' || dev.kind ? (k in BITS || ['OK', 'BACK', 'COLOUR', 'H', 'PAUSE'].includes(k) ? onPad(k, dev.kind ? dev : input) : { A:'◀', D:'▶', W:'▲', S:'▼' }[k] ?? k) : onKeys(k, dev === 'keys2' ? 1 : 0); // dev: 'keys', 'keys2' for the second player's, 'pad' for the last one touched, or one of controllers()
export const key = (k, dev) => label(k, dev).split(' ').map(q => `<kbd${/[□○△✕]/.test(q) ? ' class="sym"' : ''}>${q}</kbd>`).join('');
export const chips = (s, dev) => s.replace(/\b(JKL|JK|J|K|L|Space|H)\b/g, m => key(m, dev)); // turns "J, Space" into the right buttons for whatever you are holding

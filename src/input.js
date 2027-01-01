// Keyboard and gamepad to { x, y, b }: stick plus a button bitmask (J=1 K=2 L=4 Space=8). Also: which device you last touched, what its buttons are called, menu presses and rumble.
import { SET, layout } from './settings.js';
const KEYS = { KeyJ:1, KeyK:2, KeyL:4, Space:8 }, KEYS2 = { Comma:1, Period:2, Slash:4, ShiftRight:8 }; // the second set is a second player on the same keyboard: arrows, comma, period, slash, right shift
const down = new Set(), hit = new Set(), mute = new Map(), seat = [null, null], was = new Map();
export const input = { device:'keys', kind:'xbox', key:'', onDevice:null, onPads:null, grab:null };
const use = (d, g) => { const { kind, key } = g ? info.get(g) : input; if (input.device === d && input.kind === kind && input.key === key) return; input.device = d; input.kind = kind; input.key = key; input.onDevice?.(); };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input,select')) return; if (e.target.tagName !== 'BUTTON' && (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Slash')) e.preventDefault(); if (!e.repeat) { down.add(e.code); hit.add(e.code); use('keys'); } });
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
addEventListener('gamepadconnected', e => input.onPads?.(true, e.gamepad)); addEventListener('gamepaddisconnected', e => { was.delete(e.gamepad.index); mute.delete(e.gamepad.index); input.onPads?.(false, e.gamepad, seat.includes(e.gamepad.index)); });
const info = new WeakMap(), list = () => { const seen = {}, l = [...(navigator.getGamepads?.() ?? [])].filter(g => g?.connected !== false && g?.buttons.length >= 8); for (const g of l) { const n = seen[g.id] = (seen[g.id] ?? 0) + 1, kind = kindOf(g), key = g.id + '#' + n; info.set(g, { kind, key, p:layout(key, kind) }); } return l; }, press = (g, i) => { const q = g.buttons[i < 12 ? info.get(g).p.at[i] : i]; return !!q && (q.pressed || q.value > .35); };
const kindOf = g => /xbox|xinput|045e/i.test(g.id) ? 'xbox' : /054c|dualsense|dualshock|playstation|wireless controller/i.test(g.id) ? 'ps' : /057e|nintendo|joy-con|pro controller/i.test(g.id) ? 'nin' : 'xbox';
function dir(g) { const ax = g.axes[0] ?? 0, ay = g.axes[1] ?? 0, far = Math.hypot(ax, ay) > .35, a = far ? Math.round(Math.atan2(-ay, ax) / (Math.PI / 4)) * Math.PI / 4 : 0; return { x:press(g, 15) ? 1 : press(g, 14) ? -1 : far ? Math.round(Math.cos(a)) : 0, y:press(g, 12) ? 1 : press(g, 13) ? -1 : far ? Math.round(Math.sin(a)) : 0 }; } // eight clean directions, whatever the stick is doing
function pad(g) { let b = 0; const m = mute.get(g.index); info.get(g).p.does.forEach((bit, i) => { const p = press(g, i); if (!p) m?.delete(i); if (p && !m?.has(i)) b |= bit; }); const d = dir(g); if (b || d.x || d.y) use('pad', g); return { ...d, b }; }
const join = (...l) => l.reduce((a, q) => ({ x:a.x || q.x, y:a.y || q.y, b:a.b | q.b }));
export const pads = () => list().length;
export function poll(two) {
  const on = c => down.has(c) || hit.has(c) ? 1 : 0, keys = (m, r, l, u, d) => ({ x:on(r) - on(l), y:on(u) - on(d), b:Object.keys(m).reduce((b, q) => on(q) ? b | m[q] : b, 0) }), k = keys(KEYS, 'KeyD', 'KeyA', 'KeyW', 'KeyS'), k2 = keys(KEYS2, 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'), L = list(), none = { x:0, y:0, b:0 }; hit.clear();
  if (!two) { const l = L.map(pad), i = l.findIndex(q => q.b || q.x || q.y); if (i >= 0) seat[0] = L[i].index; return [join(k, ...l), null]; } // alone, any controller is yours
  const [a, c] = L.length > 1 ? L : [null, L[0]]; seat[0] = a?.index ?? null; seat[1] = c?.index ?? null; return [join(k, a ? pad(a) : none), join(k2, c ? pad(c) : none)]; // two players: one controller goes to player 2, two controllers to one each
}
export function settle() { down.clear(); hit.clear(); for (const g of list()) mute.set(g.index, new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter(i => press(g, i)))); } // whatever is held right now does nothing until it is let go, so a menu press never becomes a punch
const NAMES = [[2, 'alt'], [3, 'top'], [4, 'lb'], [5, 'rb'], [8, 'view'], [9, 'start']];
export function menuPresses() { // [name, which controller], with a repeat while a direction is held
  if (input.grab) return grabbed(); const out = []; list().forEach((g, n) => { const o = was.get(g.index) ?? {}, d = dir(g), now = { l:d.x < 0, r:d.x > 0, u:d.y > 0, d:d.y < 0 }; for (const [i, k] of NAMES) now[k] = press(g, i); { const s = info.get(g).p.sel; now.ok = press(g, s); now.no = press(g, 1 - s); } for (const k in now) { const t = now[k] ? (o[k] ?? 0) + 1 : 0; if (t === 1 && was.has(g.index) || k.length === 1 && t > 22 && t % 7 === 0) { out.push([k, n]); use('pad', g); } o[k] = t; } was.set(g.index, o); }); return out;
}
const held = new Map(); // while a menu waits for one particular button, everything else about the controller is ignored
let only = null; export function grab(fn, key = null) { held.clear(); was.clear(); input.grab = fn; only = key; }
function grabbed() {
  for (const g of list()) { if (only && info.get(g).key !== only) continue; const now = new Set(g.buttons.flatMap((q, i) => i < 12 && (q.pressed || q.value > .35) ? [i] : [])), h = held.get(g.index); held.set(g.index, now); const i = h && [...now].find(q => !h.has(q)); if (i != null) { ({ kind:input.kind, key:input.key } = info.get(g)); input.device = 'pad'; input.grab(i); break; } } was.clear(); return [];
}
export const controllers = () => list().map(g => ({ kind:info.get(g).kind, key:info.get(g).key })); // in player order
export function rumble(player, strong, weak, ms) { if (!SET.rumble) return; const g = list().find(q => q.index === seat[player]); g?.vibrationActuator?.playEffect?.('dual-rumble', { duration:ms, strongMagnitude:Math.min(1, strong), weakMagnitude:Math.min(1, weak) })?.catch?.(() => {}); }
// ---- what to print on screen for each button
const FACE = { xbox:['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS'], ps:['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'], nin:['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'L stick', 'R stick'] };
export const face = (i, kind = input.kind) => FACE[kind][i];
const BITS = { J:1, K:2, L:4, Space:8, JK:3, JKL:7 }, ORDER = [2, 0, 3, 1, 5, 4, 7, 6, 10, 11];
function onPad(k) { // the button that does this right now, or the buttons to press together if nothing does it alone
  const p = layout(input.key, input.kind), fixed = { OK:p.sel, BACK:1 - p.sel, COLOUR:3, H:8, PAUSE:9 }; if (k in fixed) return face(fixed[k]); const i = ORDER.find(q => p.does[q] === BITS[k]); if (i != null) return face(i).replace(' ', '\u00a0'); return k.length > 1 && k !== 'Space' ? [...k].map(onPad).join(' ') : '–';
}
const ON_KEYS = { JK:'J K', JKL:'J K L', OK:'J', BACK:'L', COLOUR:'K', PAUSE:'Esc' };
export const label = (k, dev = input.device) => dev === 'pad' ? (k in BITS || ['OK', 'BACK', 'COLOUR', 'H', 'PAUSE'].includes(k) ? onPad(k) : { A:'◀', D:'▶', W:'▲', S:'▼' }[k] ?? k) : ON_KEYS[k] ?? k;
export const key = (k, dev) => label(k, dev).split(' ').map(q => `<kbd${/[□○△✕]/.test(q) ? ' class="sym"' : ''}>${q}</kbd>`).join('');
export const chips = (s, dev) => s.replace(/\b(JKL|JK|J|K|L|Space|H)\b/g, m => key(m, dev)); // turns "J, Space" into the right buttons for whatever you are holding

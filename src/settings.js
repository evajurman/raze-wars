// Player settings. Kept in this browser, separate from tuning.json (which is the game's own balance and mix).
const BASE = { master:10, music:10, sfx:10, flash:0, shake:0, quality:0, calls:1, rumble:1 };
export const SET = { ...BASE }; try { const s = JSON.parse(localStorage.razeSet); for (const k in BASE) if (Number.isFinite(s[k])) SET[k] = s[k]; } catch {}
export const ROWS = [ // k, label, then either steps (a volume bar) or the choices
  ['Sound'], ['master', 'Overall volume', 10], ['music', 'Music', 10], ['sfx', 'Hits and effects', 10], ['mixer', 'Fighter sound mixer', 'open'],
  ['Picture'], ['full', 'Full screen', ['Off', 'On']], ['quality', 'Sharpness', ['Automatic', 'High', 'Medium', 'Low']], ['flash', 'Heavy hit flashes', ['Full', 'Off']], ['shake', 'Screen shake', ['Full', 'Half', 'Off']], ['calls', 'Hit callouts', ['Off', 'On']],
  ['Controller'], ['buttons', 'Remap buttons', 'open'], ['rumble', 'Rumble', ['Off', 'On']], ['reset', 'Reset settings', 'open'] ];
// What each controller button does, kept separately for every controller, so two players can each have their own. Buttons are counted by where they sit: 0 bottom, 1 right, 2 left, 3 top, 4 and 5 bumpers, 6 and 7 triggers, 10 and 11 stick clicks.
export const ACTS = [[8, 'Jump'], [1, 'Attack'], [2, 'Weapon'], [4, 'Shield, dash'], [3, 'Charged smash'], [7, 'Super'], [6, 'Burst'], [0, 'Nothing']], SPOTS = { 0:'Bottom button', 1:'Right button', 2:'Left button', 3:'Top button', 4:'Left bumper', 5:'Right bumper', 6:'Left trigger', 7:'Right trigger', 10:'Left stick click', 11:'Right stick click' };
const fresh = () => ({ at:[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], does:[8, 2, 1, 2, 3, 4, 7, 4, 0, 0, 0, 0], sel:0 }); // at: which number the controller reports for each place. does: the fight buttons. sel: 0 selects with the bottom button, 1 with the right one
const makes = { xbox:fresh(), ps:fresh(), nin:fresh() }, own = {}, good = q => q && q.at?.length === 12 && [...q.at].sort((a, b) => a - b).every((v, i) => v === i) && q.does?.length === 12 && q.does.every(v => ACTS.some(a => a[0] === v)), copy = q => ({ at:[...q.at], does:[...q.does], sel:q.sel ? 1 : 0 });
try { const s = JSON.parse(localStorage.razePads); for (const k in makes) if (good(s[k])) makes[k] = copy(s[k]); for (const k in s.own ?? {}) if (good(s.own[k])) own[k] = copy(s.own[k]); } catch {} // layouts used to be saved per make: those are now the starting point for a controller that has none of its own
export const layout = (key, kind) => own[key] ?? makes[kind] ?? makes.xbox; // what this controller does
export const layoutToEdit = (key, kind) => own[key] ??= copy(layout(key, kind)); // the same, as a copy that belongs to this controller alone
export const storePads = () => { try { localStorage.razePads = JSON.stringify({ ...makes, own }); } catch {} }, resetPad = key => { own[key] = fresh(); storePads(); };
// ---- the keyboard: which key does what, for each player. In the order of MOVES
export const MOVES = ['Up', 'Left', 'Down', 'Right', 'Attack', 'Weapon', 'Shield, dash', 'Jump'];
const USUAL = [['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyJ', 'KeyK', 'KeyL', 'Space'], ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Comma', 'Period', 'Slash', 'ShiftRight']];
export const BINDS = USUAL.map(l => [...l]), canBind = c => !!c && !/^(Escape|Enter|Backspace|Backquote|Tab|CapsLock|Control|Alt|Meta|OS|ContextMenu|F\d|PrintScreen|Unidentified)/.test(c); // menus, the debug tools and the browser keep these
try { const s = JSON.parse(localStorage.razeKeys), all = s.flat(); if (s.length === 2 && s.every(l => l.length === 8) && new Set(all).size === 16 && all.every(c => typeof c === 'string' && canBind(c))) s.forEach((l, p) => BINDS[p] = l); } catch {}
const storeKeys = () => { try { localStorage.razeKeys = JSON.stringify(BINDS); } catch {} };
export function bindKey(p, i, code) { const was = BINDS[p][i], q = BINDS.findIndex(l => l.includes(code)), j = q < 0 ? -1 : BINDS[q].indexOf(code); if (was === code) return null; if (q >= 0) BINDS[q][j] = was; BINDS[p][i] = code; storeKeys(); return q < 0 ? null : [q, j]; } // gives back who had that key before
export const resetKeys = () => { USUAL.forEach((l, p) => BINDS[p] = [...l]); storeKeys(); }, bound = (c, two) => BINDS[0].includes(c) || two && BINDS[1].includes(c);
export const usual = c => { for (const p of [0, 1]) { const i = BINDS[p].indexOf(c); if (i >= 0) return USUAL[p][i]; } return c; }; // menus are written for the usual keys: this is the usual key for the one you pressed
export function store() { try { localStorage.razeSet = JSON.stringify(SET); } catch {} }
export const reset = () => { Object.assign(SET, BASE); store(); };
export function apply(g) { g.music.volume(); g.view.soft = !!SET.flash; g.view.shakeK = [1, .5, 0][SET.shake]; g.view.lockQuality(SET.quality); }

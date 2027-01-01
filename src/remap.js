// The two remap pages (a column for each player), and the window that asks whose controller this is.
import { ACTS, SPOTS, MOVES, BINDS, canBind, bindKey, resetKeys, layout, layoutToEdit, storePads, resetPad } from './settings.js'; import { controllers, padOf, moveTo, input, face, keyName, key, settle } from './input.js';
const cap = (i, kind) => `<kbd${/[□○△✕]/.test(face(i, kind)) ? ' class="sym"' : ''}>${face(i, kind)}</kbd>`, BODY = '330,120 420,104 580,104 670,120 726,190 760,352 726,400 676,384 622,300 378,300 324,384 274,400 240,352 274,190';
const PAD_ROWS = [['who', 'Controller'], ['match', 'Match my controller'], ['sel', 'Select in menus'], ...Object.keys(SPOTS).map(i => ['b' + i, SPOTS[i]]), ['reset', 'Reset buttons']], KEY_ROWS = [...MOVES.map((t, i) => ['k' + i, t]), ['reset', 'Reset keys']];
export class Remap { // what goes in the menu on these pages. The menu itself (panel.js) keeps track of which row you are on
  constructor(p) { this.p = p; this.col = 0; this.edit = false; }
  has(page) { return page === 'keyboard' || page === 'buttons'; }
  get keys() { return this.p.page === 'keyboard'; }
  get taking() { return this.edit && this.p.open && this.keys; } // the next key pressed is the answer
  start(page) { this.edit = false; this.col = page === 'buttons' ? controllers().find(c => c.key === input.key)?.side ?? 0 : 0; }
  stop() { const was = this.edit; this.edit = false; return was; }
  rows() { return this.keys ? KEY_ROWS : PAD_ROWS; }
  say(note) { this.p.note = note; this.p.render(); }
  at(row, col) { if (row === this.p.on && col === this.col) return; this.edit = false; this.p.on = row; this.col = col; }
  side(d) { if (this.edit) return this.change(d); this.col ^= 1; this.p.g.music.blip(); this.p.mark(); }
  use() {
    const [k] = this.rows()[this.p.on], c = padOf(this.col); this.p.note = ''; if (this.keys) { if (k === 'reset') { resetKeys(); return this.say('Keys reset'); } this.edit = true; return this.p.render(); }
    if (k === 'who') return controllers().length ? this.p.g.seats.show(c?.index) : this.say('Connect a controller and press a button on it first'); if (!c) return this.say(`Player ${this.col + 1} has no controller`);
    if (k === 'match') return this.p.match(c); if (k === 'reset') { resetPad(c.key); return this.say('Buttons reset'); } if (k === 'sel') return this.change(1); this.edit = !this.edit; this.p.render();
  }
  change(d) { const [k] = this.rows()[this.p.on], c = padOf(this.col); if (!c || this.keys) return; const l = layoutToEdit(c.key, c.kind); if (k === 'sel') l.sel ^= 1; else if (k[0] === 'b') { const i = +k.slice(1), n = ACTS.length; l.does[i] = ACTS[(ACTS.findIndex(a => a[0] === l.does[i]) + d + n) % n][0]; } else return; storePads(); this.p.g.music.blip(); const gone = ACTS.slice(0, 4).filter(([b]) => !l.does.includes(b)).map(a => a[1].split(',')[0].toLowerCase()); this.say(gone.length ? `Player ${this.col + 1} has no button for ${gone.join(' or ')}` : ''); }
  take(code) { // a key for the row you are on. If something else had it, the two swap
    if (code === 'Escape') { this.edit = false; return this.say(''); } if (!canBind(code)) return this.say('That key is taken by the game or the browser. Try another'); const o = bindKey(this.col, this.p.on, code); this.edit = false; this.p.g.music.blip(); this.say(o ? `Swapped with player ${o[0] + 1}: ${MOVES[o[1]].split(',')[0].toLowerCase()}` : '');
  }
  cell(k, col, here) {
    if (this.keys) return here && this.edit ? 'Press a key' : `<kbd>${keyName(BINDS[col][+k.slice(1)])}</kbd>`; const c = padOf(col); if (!c) return k === 'who' ? 'None' : '–'; if (k === 'who') return c.name; if (k === 'match') return 'Start'; if (k === 'reset') return 'Reset';
    const l = layout(c.key, c.kind); return k === 'sel' ? cap(l.sel, c.kind) : `${cap(+k.slice(1), c.kind)}<em data-d="-1">◀</em><b>${ACTS.find(a => a[0] === l.does[+k.slice(1)])[1]}</b><em data-d="1">▶</em>`;
  }
  html() {
    return `<div class="grid${this.keys ? '' : ' pads'}"><div class="head"><span></span><b>P1</b><b>P2</b></div>${this.rows().map(([k, t], n) => `<div data-n="${n}" class="opt"><span>${t}</span>${this.keys && k === 'reset' ? '<i class="cell wide" data-c="0">Reset both players</i>' : [0, 1].map(c => { const here = n === this.p.on && c === this.col; return `<i class="cell${here && this.edit ? ' edit' : ''}" data-c="${c}">${this.cell(k, c, here)}</i>`; }).join('')}</div>`).join('')}</div>`;
  }
  hint() { return this.taking ? [[['PAUSE'], 'cancel']] : this.edit ? [[['A', 'D'], 'change'], [['OK'], 'done']] : [[['W', 'S', 'A', 'D'], 'choose'], [['OK'], 'change'], [['BACK'], 'back']]; }
}
export class Seats { // comes up when a controller is connected. Every controller moves itself; keys and mouse can move any of them
  constructor(g) { this.g = g; this.el = document.getElementById('seats'); this.el.addEventListener('click', e => { g.music.unlock(); if (e.target.closest('button')) return this.close(); const s = e.target.closest('[data-s]'); if (s) this.put(+s.dataset.i, +s.dataset.s); }); }
  get open() { return !this.el.hidden; }
  show(index) { const l = controllers(); if (!l.length) return; const g = this.g; g.panel.unmatch(); g.panel.grid.stop(); this.cur = l.some(c => c.index === index) ? index : l[0].index; if (!this.open) { this.since = performance.now(); this.held = !g.paused && !g.screen; if (this.held) g.pause(true); } this.el.hidden = false; this.render(); }
  hide() { this.el.hidden = true; this.held = false; }
  close() { if (!this.open) return; const g = this.g, go = this.held && !g.panel.open && !g.screen; this.hide(); settle(); if (g.panel.open) g.panel.render(); g.screen?.redraw?.(); if (go) g.pause(false); }
  lost() { if (!this.open) return; const l = controllers(); if (!l.length) return this.close(); if (!l.some(c => c.index === this.cur)) this.cur = l[0].index; this.render(); }
  put(index, side) { this.cur = index; moveTo(index, side); this.g.music.blip(); this.render(); }
  act(k, index) { if (k === 'l') this.put(index, 0); else if (k === 'r') this.put(index, 1); else if (['ok', 'no', 'start'].includes(k) && performance.now() - this.since > 500) this.close(); } // the presses that woke the controller up should not close it
  key(c) { const l = controllers(), i = l.findIndex(q => q.index === this.cur), d = { KeyW:-1, ArrowUp:-1, KeyS:1, ArrowDown:1 }[c]; if (d) { this.cur = l[(i + d + l.length) % l.length].index; this.render(); } else if (['KeyA', 'ArrowLeft'].includes(c)) this.put(this.cur, 0); else if (['KeyD', 'ArrowRight'].includes(c)) this.put(this.cur, 1); else if (['KeyJ', 'Enter', 'Space', 'KeyL', 'Escape', 'Comma', 'Slash'].includes(c)) this.close(); }
  render() {
    const pad = c => `<b><svg viewBox="230 95 540 315"><polygon points="${BODY}"/></svg>${c.name}</b>`; this.el.innerHTML = `<div class="box"><h1>WHOSE CONTROLLER?</h1><div class="who"><span>P1</span><span></span><span>P2</span></div>${controllers().map(c => `<div class="track${c.index === this.cur ? ' on' : ''}">${[0, null, 1].map(s => `<i ${s == null ? '' : `data-s="${s}" data-i="${c.index}"`}>${c.side === s ? pad(c) : s == null ? '' : s ? '▶' : '◀'}</i>`).join('')}</div>`).join('')}<footer><span>${key('A')}${key('D')} move</span><button>${key('OK')} DONE</button></footer></div>`;
  }
}

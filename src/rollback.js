// Rollback: two machines play the same fight and send each other nothing but button presses. Yours count at once; theirs are guessed (still holding what they held) until they arrive.
// When a guess was wrong, the fight goes back to that frame, puts the real press in and runs forward again, all before the next picture. No graphics and no network in here:
//   const s = new Session({ sim, seat, send, now })   seat 0 or 1. send(text) hands a message to the connection, now() is a clock in milliseconds
//   s.receive(text)       a message came in             s.step({ x, y, b })   one sixtieth of a second. True if the fight moved, and then sim.ev holds what to show and play
//   s.over                null, 'desync' or 'lost'      s.log                 every frame both sides agree on, as [input, input]. Fit for a replay
export const DEEPEST = 10, CHECK = 30; // most frames to run ahead of them, and how often the two sides compare notes
const LOST = 5000, NOTHING = { x:0, y:0, b:0 };
const pack = q => q ? q.x + 1 + (q.y + 1) * 3 + (q.b & 15) * 9 : 4, open = n => ({ x:n % 3 - 1, y:Math.floor(n / 3) % 3 - 1, b:Math.floor(n / 9) });
const fits = n => Number.isInteger(n) && n >= 0 && n < 144;

export const save = sim => { const { ev, ...rest } = sim; return structuredClone(rest); };
export function load(sim, was) { // the same Sim object carries on, and so does a finishing super: the view hangs its props on it
  const fin = sim.fin, q = structuredClone(was); for (const k of Object.keys(sim)) if (!(k in q)) delete sim[k]; Object.assign(sim, q);
  const n = sim.fin; if (fin && n && ['by', 'g', 'a', 'f0', 'o0'].every(k => fin[k] + '' === n[k] + '')) { for (const k of Object.keys(fin)) if (!(k in n)) delete fin[k]; sim.fin = Object.assign(fin, n); }
}
export function digest(sim) { // one number for everything in the fight. Keys are sorted: a rewound sim may hold the same things in another order
  const text = JSON.stringify(sim, (k, v) => k === 'ev' ? undefined : v instanceof Map || v instanceof Set || ArrayBuffer.isView(v) ? [...v] : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(q => [q, v[q]])) : v);
  let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h >>> 0;
}

// These cannot be taken back once seen or heard, so they wait until both sides' presses are known. Everything else shows at once
const CERTAIN = new Set(['ko', 'crack', 'finstart', 'shatter', 'cave', 'gone', 'hush']);
const name = e => e.k === 'cells' ? 'cells' + (e.cells[0] ?? []).map(v => Math.round(v / 24)) : [e.k, e.by, e.on, e.id].join();

export class Session {
  constructor({ sim, seat, send, now, delay = 2 }) {
    Object.assign(this, { sim, seat, send, now, delay }); this.at = 0; // the next frame to play
    this.mine = []; this.theirs = []; this.used = []; // presses by frame, and what was guessed for them at the time
    this.acked = 0; this.wrong = Infinity; this.saves = new Map(); this.events = new Map(); this.shown = []; this.sure = 0; this.log = []; this.checks = new Map(); this.checked = 0; this.agreed = 0; this.over = null;
    this.heard = now(); this.lead = 0; this.ahead = 0; this.rested = 0; this.redrawn = new Set(); this.stats = { rollbacks:0, replayed:0, deepest:0, last:0, stalls:0, rests:0, jump:0, late:0, false:0 };
  }
  get waiting() { return this.now() - this.heard; }
  receive(text) {
    let m; try { m = JSON.parse(text); } catch { return; } if (!m || !Array.isArray(m.i) || !Number.isInteger(m.n) || m.n < 0 || !m.i.every(fits)) return; this.heard = this.now();
    for (let j = 0; j < m.i.length; j++) { const f = m.n + j; if (f !== this.theirs.length || f > this.at + 120) continue; this.theirs.push(m.i[j]); if (f < this.at && this.used[f] !== m.i[j]) this.wrong = Math.min(this.wrong, f); } // messages overlap, so a lost one costs nothing
    if (Number.isInteger(m.ack) && m.ack <= this.mine.length) this.acked = Math.max(this.acked, m.ack);
    if (m.at > (this.newest ?? -1) && Number.isFinite(m.ahead)) { this.newest = m.at; this.ahead = this.at - m.at; this.lead += ((this.ahead - m.ahead) / 2 - this.lead) * .05; }
    if (Array.isArray(m.check)) this.compare(1, ...m.check);
  }
  step(input) {
    if (this.over) return false; if (this.waiting > LOST) { this.over = 'lost'; return false; } this.redrawn.clear(); this.late = [];
    const full = this.at - this.theirs.length >= DEEPEST, rest = !full && this.lead >= 1 && this.at - this.rested > 12; // too far past what we know, or a little ahead of them: let them catch up
    if (full) this.stats.stalls++; if (rest) { this.stats.rests++; this.rested = this.at; this.lead--; }
    if (this.wrong < this.at) this.rewind(); this.settle(); if (this.over) return false; if (full || rest) { this.tell(); this.keep(); return false; }
    for (const q = pack(input ?? NOTHING); this.mine.length <= this.at + this.delay;) this.mine.push(q);
    this.play(); this.settle(); this.tell(); this.show(); return !this.over;
  }
  play() { // one frame, with the best that is known
    const f = this.at++; this.saves.set(f, save(this.sim)); this.saves.delete(f - DEEPEST - 2); this.used[f] = this.theirs[f] ?? this.theirs.at(-1) ?? 4;
    const q = [open(this.mine[f]), open(this.used[f])]; this.sim.tick(this.seat ? q.reverse() : q); this.events.set(f, this.sim.ev);
  }
  rewind() {
    const to = this.at, from = this.wrong, s = this.sim, was = { f:s.f.map(f => [f.x, f.y, f.z]), towers:s.towers, chunks:s.chunks }; this.wrong = Infinity; load(s, this.saves.get(from)); this.at = from; while (this.at < to) this.play();
    const n = to - from, t = this.stats; t.rollbacks++; t.replayed += n; t.last = n; t.deepest = Math.max(t.deepest, n); t.jump = Math.max(...s.f.map((f, i) => Math.hypot(f.x - was.f[i][0], f.y - was.f[i][1], f.z - was.f[i][2])));
    for (const [id, a] of s.towers) { const b = was.towers.get(id); if (b && b.ver === a.ver && (b.cells.length !== a.cells.length || b.cells.some((v, i) => v !== a.cells[i]))) this.redrawn.add(id); } // a different hole with the same number: the view has to look again
    for (const c of s.chunks) { const b = was.chunks.find(q => q.id === c.id); if (b && b.cells + '' !== c.cells + '') this.redrawn.add(c.id); }
    const pool = this.shown.filter(q => q.f >= from - 3); for (const q of pool) q.real = q.f < from; // what has been shown already, against what really happened
    for (let f = from; f < to; f++) for (const e of this.events.get(f)) { if (CERTAIN.has(e.k)) continue; const k = name(e), q = pool.find(q => !q.real && q.k === k); if (q) { q.real = true; q.f = f; } else { this.shown.push({ f, k, real:true }); this.late.push(e); t.late++; } }
  }
  settle() { // frames that can no longer change
    const end = Math.min(this.theirs.length, this.at); if (this.wrong < end) return; for (; this.sure < end; this.sure++) { const f = this.sure, q = [open(this.mine[f]), open(this.theirs[f])]; this.log.push(this.seat ? q.reverse() : q); for (const e of this.events.get(f) ?? []) if (CERTAIN.has(e.k)) this.late.push(e); this.events.delete(f); }
    while (this.checked + CHECK <= end) { this.checked += CHECK; const s = this.checked === this.at ? this.sim : this.saves.get(this.checked); if (s) this.compare(0, this.checked, this.last = digest(s)); }
    for (const q of this.shown) if (!q.real && q.f < end && !q.old) { q.old = true; this.stats.false++; } this.shown = this.shown.filter(q => q.f > this.at - DEEPEST - 6);
  }
  compare(side, f, h) { if (!Number.isInteger(f) || f <= this.agreed) return; const q = this.checks.get(f) ?? []; q[side] = h; this.checks.set(f, q); if (q[0] == null || q[1] == null) return; if (q[0] !== q[1]) this.over = 'desync'; else this.agreed = f; for (const k of this.checks.keys()) if (k <= f) this.checks.delete(k); }
  tell() { this.send(JSON.stringify({ n:this.acked, i:this.mine.slice(this.acked, this.acked + 60), ack:this.theirs.length, at:this.at, ahead:this.ahead, check:this.checked ? [this.checked, this.last] : null })); }
  keep() { this.held = [...this.held ?? [], ...this.late]; } // nothing is drawn on a frame that waits, so what is due goes out with the next one
  show() { const now = (this.events.get(this.at - 1) ?? this.sim.ev).filter(e => !CERTAIN.has(e.k)); for (const e of now) this.shown.push({ f:this.at - 1, k:name(e), real:true }); this.sim.ev = [...this.held ?? [], ...this.late, ...now]; this.held = []; }
}

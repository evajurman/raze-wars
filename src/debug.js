// Tools for iterating quickly, by hand or by an AI driving window.dbg from the console:
//   dbg.scene('tunnel')          jump to a situation        dbg.step(30)      advance frames while paused
//   await dbg.sheet()            photograph every situation into shots/        dbg.state()       a readable snapshot
//   dbg.play(inputs)             feed [{x,y,b,n}] and return the event log     dbg.verify()      replay this match, compare hashes
import * as T from 'three';
import { FEEL, S16 } from './tune.js'; import { Sim, MID } from './sim.js';
const J = 1, K = 2, L = 4, S = 8, save = (path, body) => fetch('save/' + path, { method:'POST', body }).then(r => r.ok);
const put = (s, a, b) => { Object.assign(s.f[0], { x:a[0], y:a[1], z:a[2], ground:a[1] === 0 }); Object.assign(s.f[1], { x:b[0], y:b[1], z:b[2], ground:b[1] === 0 }); s.f.forEach(f => s.face(f)); s.yaw = Math.PI / 2; };
const tap = (b, x = 0, y = 0) => [{ b, x, y, n:3 }, { b:0, x, y, n:3 }], rep = (n, ...a) => Array.from({ length:n }, () => tap(...a)).flat(), wait = n => [{ b:0, x:0, y:0, n }];
// each scene: where the fighters start, what gets pressed, and which frames to photograph
export const SCENES = {
  stand:{ at:[[-9,0,0],[9,0,0]], in:wait(30), shots:[20] },
  run:{ at:[[-16,0,0],[14,0,0]], in:[{ x:1, y:0, b:0, n:40 }], shots:[24] },
  rooftops:{ at:[[-12,33,-12],[12,33,-12]], in:wait(40), shots:[36], roofs:1 },
  string:{ at:[[-4,14,0],[4,14,0]], in:rep(14, J, 1), shots:[8, 30, 44, 60] },
  launch:{ at:[[-3,0,0],[3,0,0]], in:[...rep(2, J), ...rep(3, S), ...rep(8, J)], shots:[34, 60] },
  tunnel:{ at:[[-3,16,12],[1.2,16,12]], in:[{ x:0, y:0, b:J | K, n:8 }, { x:1, y:0, b:0, n:80 }], shots:[7, 18, 34, 42, 50, 62, 80] },
  topple:{ at:[[-3,16,12],[1.2,16,12]], in:[{ x:0, y:0, b:J | K, n:8 }, { x:1, y:0, b:0, n:60 }, ...rep(16, K)], shots:[60, 100, 120, 140, 155, 170] },
  counter:{ at:[[-3,0,0],[3,0,0]], in:[{ b:L, n:26 }, { b:L | J, n:4 }, ...rep(12, J)], shots:[12, 18, 30, 36, 44], foe:'punch' },
  catch:{ at:[[-3,0,0],[3,0,0]], in:[{ b:L, n:26 }, { b:L | J, n:4 }, ...wait(60)], shots:[18, 34, 50, 64], foe:'punch', chars:[2, 1] },
  slip:{ at:[[-3,0,0],[3,0,0]], in:[{ b:L, n:26 }, { b:L | J, n:4 }, ...rep(8, J)], shots:[12, 20, 30, 40], foe:'punch', chars:[3, 1] },
  variety:{ at:[[-3,0,0],[3,0,0]], in:[...rep(4, J), ...rep(3, S), ...rep(8, J, 1), ...wait(8), ...rep(4, L, 1), ...wait(60)], shots:[60, 110, 130, 150] },
  koCrater:{ at:[[-2,20,0],[2,20,0]], in:[...rep(9, J), ...wait(200)], shots:[60, 74, 90, 100, 112, 126, 145, 175], hp:60 },
  koSmash:{ at:[[-3,16,12],[1.2,16,12]], in:[{ x:0, y:0, b:J | K, n:8 }, { x:1, y:0, b:0, n:230 }], shots:[20, 40, 50, 60, 70, 80, 90, 104, 118, 140], hp:40 },
  koBlast:{ at:[[-14,8,0],[12,8,0]], in:[{ b:K, n:66 }, ...wait(200)], shots:[84, 100, 120, 140, 160], hp:20, pin:1 },
  crater:{ at:[[-2,20,0],[2,20,0]], in:rep(26, J), shots:[70, 78, 86, 94, 104, 130] },
  chase:{ at:[[-3,10,0],[2,10,0]], in:[...rep(8, J, 0, 1), ...rep(14, L, 0, 1)], shots:[70, 90, 104, 116] },
  shots:{ at:[[-16,6,0],[16,6,0]], in:rep(9, K), shots:[22, 40] },
  shield:{ at:[[-9,0,0],[9,0,0]], in:[{ x:0, y:0, b:L, n:40 }], shots:[5, 30] },
  burst:{ at:[[-3,8,0],[3,8,0]], in:[{ x:0, y:0, b:K | L, n:6 }, ...wait(30)], shots:[5, 14] },
  blast:{ at:[[-14,8,0],[12,8,0]], in:[{ b:K, n:66 }, ...wait(60)], shots:[40, 62, 72, 84], pin:1 },
  missiles:{ at:[[-14,8,0],[12,8,0]], in:[{ b:K, n:66 }, ...wait(90)], shots:[60, 74, 84, 96], chars:[1, 0], pin:1 },
  blastfinish:{ at:[[-3,16,12],[1,16,12]], in:[...rep(5, J), ...rep(4, K), ...wait(80)], shots:[52, 62, 70, 80, 96] },
  missilefinish:{ at:[[-3,16,12],[1,16,12]], in:[...rep(5, J), ...rep(4, K), ...wait(80)], shots:[52, 62, 74, 90, 110], chars:[1, 0] },
  hook:{ at:[[-12,8,0],[12,8,0]], in:[...tap(K), ...wait(60)], shots:[10, 16, 22, 28], chars:[2, 1], pin:1 },
  grab:{ at:[[-12,8,0],[10,8,0]], in:[{ b:K, n:50 }, { x:1, b:0, n:90 }], shots:[46, 58, 74, 84, 96, 110], chars:[2, 1], pin:1 },
  drag:{ at:[[-2,9,12],[24,9,12]], in:[{ b:K, n:50 }, ...wait(80)], shots:[56, 62, 68], chars:[2, 1], pin:1 },
  rapid:{ at:[[-14,8,0],[12,8,0]], in:[{ b:K, n:80 }, ...wait(20)], shots:[24, 40, 60], chars:[3, 2], pin:1 },
  rapidfinish:{ at:[[-3,16,12],[1,16,12]], in:[...rep(5, J), ...rep(4, K), ...wait(80)], shots:[44, 60, 80, 100], chars:[3, 0] },
  finaleGold:{ at:[[-8,0,0],[8,0,0]], in:[{ b:J | K | L, n:8 }, ...wait(420)], shots:[118, 140, 165, 185, 205, 235, 255, 275, 281, 300, 340], sync:1, train:1, chars:[0, 1] },
  finaleRed:{ at:[[-8,0,0],[8,0,0]], in:[{ b:J | K | L, n:8 }, ...wait(420)], shots:[118, 140, 165, 185, 205, 235, 255, 275, 281, 300, 340], sync:1, train:1, chars:[1, 2] },
  finalePurple:{ at:[[-8,0,0],[8,0,0]], in:[{ b:J | K | L, n:8 }, ...wait(420)], shots:[118, 140, 165, 185, 205, 235, 255, 275, 281, 300, 340], sync:1, train:1, chars:[2, 3] },
  finaleGreen:{ at:[[-8,0,0],[8,0,0]], in:[{ b:J | K | L, n:8 }, ...wait(420)], shots:[118, 140, 165, 185, 205, 235, 255, 275, 281, 300, 340], sync:1, train:1, chars:[3, 0] },
  super:{ at:[[-10,6,0],[8,6,0]], in:[{ x:0, y:0, b:J | K | L, n:8 }, ...wait(200)], shots:[12, 40, 70, 116, 124, 134, 150, 190], sync:1 },
};
Object.assign(SCENES, Object.fromEntries(['Tempo', 'Sever', 'Timber', 'Echo', 'Vault', 'Wreck', 'Dirge', 'Slab'].map((n, i) => ['finale' + n, { at:[[-8, 0, 0], [8, 0, 0]], in:[{ b:J | K | L, n:8 }, ...wait(420)], shots:[118, 132, 150, 165, 180, 195, 210, 225, 240, 255, 270, 281], sync:1, train:1, chars:[i + 4, i & 1] }])));
Object.assign(SCENES, Object.fromEntries(['Tempo', 'Sever', 'Timber', 'Echo', 'Vault', 'Wreck', 'Dirge', 'Slab'].map((n, i) => ['drop' + n, { at:[[-8, 0, 0], [8, 0, 0]], in:[{ b:J | K | L, n:8 }, ...wait(200)], shots:[44, 56, 68, 92], sync:1, chars:[i + 4, 0] }])));
Object.assign(SCENES, Object.fromEntries(['Flare', 'Riot', 'Snare', 'Strobe', 'Tempo', 'Sever', 'Timber', 'Echo', 'Vault', 'Wreck', 'Dirge', 'Slab'].map((n, i) => ['bury' + n, { ...SCENES.koCrater, chars:[(i + 1) % 2, i], shots:[128] }])));
Object.assign(SCENES, Object.fromEntries(['Tempo', 'Sever', 'Timber', 'Echo', 'Vault', 'Wreck', 'Dirge', 'Slab'].map((n, i) => ['air' + n, { chars:[i + 4, 0], at:[[-4, 0, 0], [4, 0, 0]], in:[...tap(J), ...wait(9), ...tap(S), ...wait(14), ...tap(K), ...wait(130)], shots:[44, 54, 64, 74, 84, 98] }])));
Object.assign(SCENES, { dropClash:{ at:[[-12, 0, 0], [12, 0, 0]], in:[{ x:0, y:0, b:7, n:6 }, ...wait(260)], both:1, shots:[44, 90, 130, 172, 186, 200, 215, 240] } });
Object.assign(SCENES, Object.fromEntries([['TEMPO', 'spin'], ['SEVER', 'draw'], ['TIMBER', 'chop'], ['ECHO', 'blink'], ['VAULT', 'dive'], ['WRECK', 'ball'], ['DIRGE', 'reap'], ['SLAB', 'rip']].flatMap(([n, h], i) => { const c = i + 4, lo = n.toLowerCase(), hold = [50, 30, 30, 50, 16, 60, 50, 24][i]; return [
  [lo, { chars:[c, 0], at:[[-5, 0, 0], [5, 0, 0]], in:[{ x:0, y:0, b:2, n:4 }, ...wait(14), { x:0, y:0, b:2, n:4 }, ...wait(14), { x:0, y:0, b:2, n:4 }, ...wait(50)], shots:[[12, 20, 34, 52], [20, 40, 62, 78], [24, 44, 68, 84], [12, 26, 40, 54], [14, 32, 50, 64], [24, 44, 68, 84], [20, 38, 58, 74], [20, 38, 58, 74]][i] }],
  [lo + 'Hold', { chars:[c, 0], at:[[-7, 0, 0], [7, 0, 0]], in:[{ x:0, y:0, b:2, n:hold }, ...wait(90)], shots:[[20, 34, 50, 62], [24, 34, 40, 62], [24, 36, 48, 70], [20, 36, 52, 76], [12, 26, 44, 54], [30, 50, 66, 74], [24, 46, 58, 70], [16, 24, 30, 50]][i] }]]; })));
export class Debug {
  constructor(g) {
    this.g = g; this.boxes = false; const { view } = g; this.lines = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color:0x4dff88, depthTest:false, fog:false })); this.lines.frustumCulled = false; this.lines.visible = false; view.sc.add(this.lines); view.debugDraw = s => this.boxDraw(s); this.fps = []; window.dbg = this; this.build();
  }
  build() {
    const el = this.el = document.getElementById('dbg'), g = this.g; el.innerHTML = `<h3>Time</h3><button data-a="pause">Pause (P)</button><button data-a="one">Step (N)</button><button data-a="slow">Slow (G)</button><button data-a="box">Boxes (B)</button><h3>Jump to</h3>${Object.keys(SCENES).map(s => `<button data-s="${s}">${s}</button>`).join('')}<h3>Hits against the sixteenth</h3><canvas id="tim" width="284" height="46"></canvas><h3>Replay</h3><button data-a="save">Save this round</button><button data-a="again">Watch it back</button><button data-a="verify">Verify</button><select id="reps"><option value="">Load a saved replay</option></select><h3>Capture</h3><button data-a="snap">Screenshot</button><button data-a="sheet">Photograph every scene</button><h3>State</h3><pre id="st"></pre><h3>Feel</h3>${Object.keys(FEEL).map(k => `<label>${k}<input type="range" data-k="${k}" min="0" max="${FEEL[k] * 2.5}" step="${FEEL[k] / 100}" value="${FEEL[k]}"><span>${FEEL[k]}</span></label>`).join('')}<button data-a="tune">Save to tuning.json</button><button data-a="untune">Reset feel</button>`;
    const def = this.def ??= { ...FEEL }; el.onclick = async e => { const b = e.target.closest('button'); if (!b) return; b.blur(); if (b.dataset.s) return this.scene(b.dataset.s); switch (b.dataset.a) { case 'pause': g.paused = !g.paused; break; case 'one': this.step(1); break; case 'slow': g.slow = !g.slow; break; case 'box': this.boxes = !this.boxes; break; case 'save': this.note(b, await this.saveReplay()); break; case 'again': g.replay(g.tape); break; case 'verify': b.textContent = this.verify() ? 'Exact match' : 'DIFFERENT'; break; case 'snap': this.note(b, await this.snap('snap-' + Date.now())); break; case 'sheet': this.note(b, await this.sheet()); break; case 'tune': this.note(b, await this.g.saveTuning({ ...FEEL })); break; case 'untune': Object.assign(FEEL, def); await this.g.saveTuning({}); this.build(); } };
    el.oninput = e => { const k = e.target.dataset.k; if (k) { FEEL[k] = +e.target.value; e.target.nextSibling.textContent = +(+e.target.value).toFixed(3); } }; const r = el.querySelector('#reps'); r.onfocus = async () => { const l = await fetch('replays').then(q => q.json()).catch(() => []); r.innerHTML = '<option value="">Load a saved replay</option>' + l.map(f => `<option>${f}</option>`).join(''); }; r.onchange = async () => { if (r.value) g.replay(await fetch('replays/' + r.value).then(q => q.json())); r.blur(); };
  }
  note(b, ok) { const t = b.textContent; b.textContent = ok ? 'Saved' : 'Failed'; setTimeout(() => b.textContent = t, 1200); }
  toggle() { this.el.hidden = !this.el.hidden; }
  setup(name) { const c = SCENES[name], s = new Sim({ seed:5, p2:'dummy', chars:c.chars, partner:c.foe }); s.phase = 'fight'; put(s, ...c.at); if (c.roofs) s.f.forEach(f => { const t = s.towerAt(f.x, f.z); f.y = t.h * 2.5; f.ground = true; }); if (c.sync) s.f[0].sync = 100; if (c.both) { s.p2 = 'human'; s.f.forEach(f => f.sync = 100); const t = s.tick.bind(s); s.tick = i => t([i[0], i[0]]); } s.train = !!c.train; if (c.hp) { s.f[1].hp = c.hp; s.p2 = 'human'; } if (c.pin) { const y = c.at[1][1], t = s.tick.bind(s); s.tick = i => { for (const f of s.f) if (['free', 'shoot', 'aimshot', 'rapid', 'hook'].includes(f.state)) { f.y = y; f.vy = 0; f.ground = false; } t(i); }; } return s; }
  expand(list) { return list.flatMap(q => Array.from({ length:q.n ?? 1 }, () => ({ x:q.x ?? 0, y:q.y ?? 0, b:q.b ?? 0 }))); }
  scene(name) { this.g.load(this.setup(name), this.expand(SCENES[name].in)); }
  step(n = 1) { const g = this.g; g.paused = true; for (let i = 0; i < n; i++) g.advance(); g.render(); return this.state(); }
  play(list) { const g = this.g, log = []; g.paused = true; for (const q of this.expand(list)) { g.advance(q); log.push(...g.sim.ev.filter(e => e.k !== 'cells').map(e => g.sim.t + ' ' + e.k)); } g.render(); return log; }
  async snap(name) { this.g.render(); const u = this.g.view.r.domElement.toDataURL('image/png'); return save(`shots/${name}.png`, await (await fetch(u)).blob()); }
  async sheet(only) { const g = this.g; g.paused = true; g.view.fit(960, 540, 1); const out = []; for (const name of only ? [].concat(only) : Object.keys(SCENES)) { this.scene(name); g.paused = true; const last = Math.max(...SCENES[name].shots); for (let i = 1; i <= last; i++) { g.advance(); g.view.camera(g.sim); if (SCENES[name].shots.includes(i)) { const id = `${name}-${String(i).padStart(3, '0')}`; await this.snap(id); out.push(id); } } } g.view.fit(); return out; }
  state() { const s = this.g.sim; return { t:s.t, phase:s.phase, stop:s.stop, cine:s.cine, wire:this.g.view.wire, f:s.f.map(f => ({ state:f.state + (f.mid ? ':' + f.mid : ''), f:f.f, pos:[f.x, f.y, f.z].map(v => +v.toFixed(1)), hp:Math.round(f.hp), en:Math.round(f.en), sync:Math.round(f.sync), ground:f.ground, combo:f.combo })), weak:[...s.towers.values()].filter(t => t.weak >= 0).length, falling:s.chunks.length, craters:s.craters.length }; }
  async saveReplay() { return save(`replays/round-${Date.now()}.json`, JSON.stringify(this.g.tape)); }
  verify() { const t = this.g.tape; if (!t) return false; const s = this.g.fromTape(t); for (const f of t.frames) s.tick(f); return s.hash() === this.g.sim.hash(); }
  boxDraw(s) { this.lines.visible = this.boxes; if (!this.boxes) return; const p = [], box = (x, y, z, r, h) => { const c = [[-r,-r],[r,-r],[r,r],[-r,r]]; c.forEach(([a, b], i) => { const [d, e] = c[(i + 1) % 4]; p.push(x + a, y, z + b, x + d, y, z + e, x + a, y + h, z + b, x + d, y + h, z + e, x + a, y, z + b, x + a, y + h, z + b); }); }; for (const f of s.f) { box(f.x, f.y, f.z, 1.1, 5.4); if (f.state === 'atk' && f.f >= f.m.s && f.f < f.m.s + f.m.a) for (let a = 0; a < 24; a++) for (const q of [a, a + 1]) { const u = q / 24 * 6.283; p.push(f.x + Math.cos(u) * 4.6, f.y + MID, f.z + Math.sin(u) * 4.6); } } this.lines.geometry.dispose(); this.lines.geometry = new T.BufferGeometry(); this.lines.geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3)); }
  frame(ms, cost) { this.fps.push(ms); if (this.fps.length > 60) this.fps.shift(); if (this.el.hidden || (this.n = (this.n ?? 0) + 1) % 6) return; const s = this.state(), avg = this.fps.reduce((a, b) => a + b, 0) / this.fps.length; this.el.querySelector('#st').textContent = `${(1000 / avg).toFixed(0)} fps, quality ${4 - (this.g.view.level ?? 1)}/4, ${cost.toFixed(1)} ms work, frame ${s.t}, freeze ${s.stop}\n` + s.f.map(f => `${f.state} ${f.f}  [${f.pos}]  energy ${f.en}`).join('\n') + `\nweak towers ${s.weak}, falling ${s.falling}, craters ${s.craters}`;
    const c = this.el.querySelector('#tim').getContext('2d'); c.fillStyle = '#0b1424'; c.fillRect(0, 0, 284, 46); c.fillStyle = '#35566e'; for (let i = -3; i <= 3; i++) c.fillRect(142 + i * 40 - .5, 0, 1, 46); c.fillStyle = '#fff'; c.fillRect(141, 0, 2, 46); this.g.sim.timing.forEach((q, i) => { c.fillStyle = q.off === 0 ? '#ffa63d' : '#ff5a3c'; c.fillRect(142 + q.off * 40 - 5, 44 - (i + 1) * 1.8, 10, 1.6); }); }
}

// The opening: real fights with nobody playing, cut to the music, then the title. It is exhibition mode with a script, so it changes along with the moves it shows. The parts themselves are in reel.js.
import { MID } from './sim.js'; import { PARTS, BEAT, START, WARM, begin } from './reel.js'; import { Screen, el, V } from './screens.js'; import { key } from './input.js'; import { SET } from './settings.js';
export class Opening extends Screen {
  constructor(g) { super(g); this.name = 'opening'; }
  enter() { this.n = -1; this.T = START; this.next(); this.show(); this.settle(); document.body.classList.add('reel'); const m = this.g.music; m.quiet = false; m.unlock(); this.html(); }
  hide() { super.hide(); document.body.classList.remove('reel'); this.v.still = false; this.v.roll = 0; this.v.finT = 0; }
  next() { // cut to the next part
    const p = this.part = PARTS[++this.n], s = this.sim = begin(p, this.T), v = this.v; this.k = 0; this.pre = []; let i = 0; for (; i < p.from - WARM; i++) s.tick([p.keys[i] ?? null]); this.i = i; this.len = p.beats * BEAT; this.shot = null;
    if (p.cam) { s.cam = q => { const [a, o] = s.f, c = p.cam(Math.min(1, this.k / this.len), { x:(a.x + o.x) / 2, y:(a.y + o.y) / 2 + MID, z:(a.z + o.z) / 2 }, a, o); if (!c) { this.shot = null; return false; } const k = this.shot === (c.id ?? 0) ? .3 : 1; this.shot = c.id ?? 0; const y = Math.max(s.groundH(c.p[0], c.p[2]) + 1.5, c.p[1]); q.airy = 1; q.cp.lerp(V(c.p[0], y, c.p[2]), k); q.ct.lerp(V(...c.t), k); q.cf = c.fov; q.roll = c.roll ?? 0; q.shot = null; }; }
    const m = this.g.music; m.sides = [...p.chars]; m.lead = .1; m.heat = p.final ? 1 : .55 + this.n * .1; if (this.n) this.settle();
  }
  settle() { // the stage is cleared, and the moments just before the cut are played into the effects
    const v = this.v, s = this.sim, p = this.part; v.event({ k:'reset' }, s); v.still = true; v.shake = 0; v.roll = 0; for (const f of v.fig) { delete f.target; delete f.orient; } while (this.i < p.from) { s.tick([p.keys[this.i++] ?? null]); v.tick(s); } v.cut = true; v.shake = Math.min(v.shake, 4);
  }
  tick() {
    this.T++; this.k++; this.sim.tick([this.part.keys[this.i++] ?? null]); const mute = this.g.music.ac?.state !== 'running'; if (mute !== this.mute) this.html(); if (this.k < this.len) return;
    const end = this.sim.ev.filter(e => e.k === 'finend'); for (const e of end) this.g.music.event(e, this.sim, this.v); // you hear the last blow, and see what comes next
    if (this.n < PARTS.length - 1) return this.next(); const T = this.sim.t, m = this.g.music, at = m.anchor; this.g.title('start'); this.g.scTitle.after(T, this.part.chars[1]); m.anchor = at; if (!SET.flash) { const b = document.body.appendChild(document.createElement('div')); b.id = 'blow'; setTimeout(() => b.remove(), 600); }
  }
  html() { this.mute = this.g.music.ac?.state !== 'running'; el.innerHTML = `<p class="any">${this.mute ? `<span>${key('M', 'keys')} sound on</span>` : ''}<span>Any key: skip</span></p>`; el.onpointerover = null; el.onclick = () => this.skip(); }
  skip() { this.g.title('menu'); }
  key(c) { if (c !== 'KeyM') return this.skip(); if (this.mute) this.g.music.on = true; else this.g.music.on = !this.g.music.on; } // the game has already asked the browser for sound by the time a key gets here
  pad() { this.skip(); }
  redraw() { this.html(); }
}

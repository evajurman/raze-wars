// The loud part of a combo: every new ingredient slams onto the screen where it happened, big hits throw their number, and a good combo gets its total.
import * as T from 'three'; import { look, hex } from './looks.js'; import { FEEL } from './tune.js'; import { MID } from './sim.js'; import { SET } from './settings.js';
const p = new T.Vector3(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), out = u => 1 - (1 - u) ** 3;
export class Pops {
  constructor() { this.el = document.getElementById('pops'); this.l = []; this.side = 1; }
  clear() { this.l = []; this.el.replaceChildren(); }
  add(o) { const e = document.createElement('div'); e.className = o.cls; e.innerHTML = `<div>${o.html}</div>`; e.style.setProperty('--c', o.c); this.el.append(e); this.l.push({ t:0, e, ...o }); }
  tick(sim) {
    for (const q of this.l) q.t++; this.l = this.l.filter(q => q.t < q.n || (q.e.remove(), false));
    if (SET.calls) for (const e of sim.ev) {
      if (e.k === 'reset' || e.k === 'finstart') this.clear(); const f = e.by != null ? sim.f[e.by] : null;
      if (e.k === 'spice') { this.l.filter(q => q.tag).forEach((q, i, a) => { q.n = Math.min(q.n, q.t + (a.length - i > 1 ? 5 : 24)); q.push = (q.push ?? 0) + 1; }); this.side *= -1; const add = Math.round((e.n - 1) * FEEL.variety * 100); this.add({ tag:1, cls:'pop n' + Math.min(4, e.n), html:`<b>${e.tag}</b>${add ? `<i>+${add}%</i>` : ''}`, c:hex(look(f).glow), x:e.x, y:e.y + 5, z:e.z, dx:this.side * 190, dy:-70, a:this.side * -5, n:54 + e.n * 5, big:1 + Math.min(4, e.n) * .13 }); }
      if (e.k === 'burst') this.add({ cls:'pop n3', html:'<b>BURST</b>', c:hex(look(f).glow), x:e.x, y:e.y + 5, z:e.z, dx:0, dy:-70, a:-4, n:56, big:1.3 });
      if (e.k === 'reaped' && e.n >= 3) this.add({ cls:'pop n3', html:`<b>REAPED</b><i>+${e.n} super</i>`, c:hex(look(f).glow), x:e.tx, y:e.ty + 4, z:e.tz, dx:0, dy:-60, a:-4, n:56, big:1.2 });
      if (e.k === 'dmg' && e.d >= 26) this.add({ cls:'num', html:Math.round(e.d), c:hex(look(f).glow), x:e.x, y:e.y + 1, z:e.z, dx:(Math.random() - .5) * 60, dy:95, a:0, n:42, rise:80, big:.7 + Math.min(1.1, e.d / 90) });
      if (e.k === 'comboEnd' && sim.f[e.on].vary.length > 1) { const v = sim.f[e.on], a = sim.f[1 - e.on]; this.l.forEach(q => q.n = Math.min(q.n, q.t + 6)); this.add({ cls:'total', html:`<b>${Math.round(e.d)}</b> damage<small>${v.vary.join(' &#9670; ')}</small>`, c:hex(look(a).glow), x:v.x, y:v.y + MID + 6, z:v.z, dx:0, dy:-60, a:-3, n:78, big:.9 + Math.min(.5, e.d / 500) }); }
    }
  }
  draw(sim, view) {
    const W = innerWidth, H = innerHeight, u = Math.min(W / 1600, H / 900) * 1.15; for (const q of this.l) {
      p.set(q.x, q.y, q.z).project(view.cam); const behind = p.z > 1, sx = behind ? W / 2 : (p.x + 1) * W / 2, sy = behind ? H / 2 : (1 - p.y) * H / 2, t = q.t, k = Math.min(1, t / 6), s = q.big * u * (t < 6 ? 2.7 - 1.78 * out(k) : 1 - .08 * Math.max(0, 1 - (t - 6) / 5)), end = clamp((q.n - t) / 9, 0, 1), up = (q.rise ?? 0) * out(clamp(t / q.n, 0, 1)) + (q.push ?? 0) * 74, w = q.e.firstChild.offsetWidth * s / 2 + 20, m = w + 270 * u, X = clamp(sx + q.dx * u, Math.min(m, W / 2), Math.max(W - m, W / 2)), Y = clamp(sy + (q.dy - up) * u, 170 * u, H - 90 * u), j = t < 10 ? (10 - t) * .7 * (t & 1 ? 1 : -1) : 0;
      q.e.style.transform = `translate(${X + j}px,${Y - j}px) rotate(${q.a}deg) scale(${s * (1 + (1 - end) * .3)},${s * (.15 + .85 * end)})`; q.e.style.opacity = Math.min(1, t / 2) * Math.min(1, end * 2); q.e.classList.toggle('hot', t < 5);
    }
  }
}

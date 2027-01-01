// The sound mixer (Y). Per-fighter pitch and volume, heard live, saved into tuning.json next to the feel sliders.
import { MIX, MIX_ROWS, resetMix } from './music.js'; import { NAMES, FIGHTER } from './looks.js';
const HEAR = { note:'note', noteVol:'note', bigVol:'big', shot:'shot', shotVol:'shot', hurt:'hurt', hurtVol:'hurt', track:'track' }, hex = n => '#' + n.toString(16).padStart(6, '0'), title = c => NAMES[c][0] + NAMES[c].slice(1).toLowerCase();
const show = (k, v) => k.endsWith('Vol') || ['track', 'master', 'thump'].includes(k) ? Math.round(v * 100) + '%' : (v > 0 ? '+' : '') + v;
export class Mixer {
  constructor(game, save) {
    this.g = game; this.save = save; this.c = 0; this.el = document.getElementById('mix'); this.el.onclick = e => this.click(e); this.el.oninput = e => this.slide(e);
    this.el.onchange = e => { const k = e.target.dataset.k; e.target.blur(); this.store(); if (!e.target.dataset.all) this.g.music.preview(HEAR[k], this.c); }; this.draw();
  }
  toggle(on = this.el.hidden) { this.el.hidden = !on; if (on) { this.c = this.g.sim.f[0].c; this.draw(); } }
  row(k, label, lo, hi, v, all) { return `<label><span>${label}</span><input type="range" data-k="${k}" ${all ? 'data-all="1"' : ''} min="${lo}" max="${hi}" step="${lo < 0 ? 1 : .05}" value="${v}"><output>${show(k, v)}</output>${all ? '<i></i>' : `<button data-play="${HEAR[k]}" aria-label="Hear ${label}">Play</button>`}</label>`; }
  draw() { this.el.innerHTML = `<header><b>Sound</b><span id="mixs"></span><button data-x="close">Close (Y)</button></header><div class="tabs" style="display:grid;grid-template-columns:repeat(6,1fr)">${NAMES.map((n, i) => `<button data-c="${i}" aria-pressed="${i === this.c}" style="--c:${hex(FIGHTER[i].glow)};padding:5px 2px">${title(i)}</button>`).join('')}</div>${MIX_ROWS.map(([k, l, a, b]) => this.row(k, this.c > 3 ? l.replace('Shot', 'Weapon') : l, a, b, MIX.f[this.c][k])).join('')}<button data-x="reset">Reset ${title(this.c)}</button><h3>Everyone</h3>${this.row('thump', 'Impact thump', 0, 3, MIX.all.thump, 1)}${this.row('master', 'Overall volume', 0, 2, MIX.all.master, 1)}`; }
  click(e) { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); b.blur(); if (b.dataset.c) { this.c = +b.dataset.c; this.draw(); } else if (b.dataset.play) this.g.music.preview(b.dataset.play, this.c); else if (b.dataset.x === 'close') this.toggle(false); else if (b.dataset.x === 'reset') { resetMix(this.c); this.draw(); this.store(); } }
  slide(e) { const k = e.target.dataset.k; if (!k) return; (e.target.dataset.all ? MIX.all : MIX.f[this.c])[k] = +e.target.value; e.target.nextElementSibling.textContent = show(k, +e.target.value); if (k === 'master' && this.g.music.ac) this.g.music.volume(); }
  async store() { const ok = await this.save(), put = t => { const s = this.el.querySelector('#mixs'); if (s) s.textContent = t; }; put(ok ? 'Saved' : 'Could not save'); clearTimeout(this.tm); this.tm = setTimeout(() => put(''), 1500); }
}

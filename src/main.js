import { FEEL } from './tune.js'; import { Sim } from './sim.js'; import { View } from './view.js'; import { Music, MIX, loadMix } from './music.js'; import { Mixer } from './mixer.js'; import { Hud } from './hud.js'; import { Debug } from './debug.js'; import { poll, input, menuPresses, settle, rumble } from './input.js'; import { Panel } from './panel.js'; import { SET, apply, store } from './settings.js'; import { Title, Select, Victory } from './screens.js';
await Promise.race([Promise.all(['400 20px Barlow', '700 20px Barlow', 'condensed 700 20px Barlow'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {}); // the big names are drawn into pictures, so the letters have to be here first
const LOCAL = location.hostname === 'localhost'; // the little server in serve.mjs can write files. On a website, your changes stay in your own browser
const { audio, ...feel } = await fetch('tuning.json').then(r => r.json()).then(t => { try { return LOCAL ? t : JSON.parse(localStorage.razeTuning) ?? t; } catch { return t; } }).catch(() => ({})); let tuned = feel; Object.assign(FEEL, feel); loadMix(audio); // feel sliders and the sound mixer share one file
const saveTuning = f => { if (f) tuned = f; const body = JSON.stringify({ ...tuned, audio:MIX }, null, 1); if (!LOCAL) { try { localStorage.razeTuning = body; return Promise.resolve(true); } catch { return Promise.resolve(false); } } return fetch('save/tuning.json', { method:'POST', body }).then(r => r.ok, () => false); };
const menu = document.getElementById('menu'), DT = 1000 / 60;
class Game {
  constructor() { this.view = new View(document.getElementById('view')); this.music = new Music(); this.hud = new Hud(); this.paused = true; this.slow = false; this.p2 = 'cpu'; this.level = 1; this.partner = 'stand'; this.chars = [0, 1]; this.alts = [0, 0]; this.screen = null; this.acc = 0; this.last = performance.now(); this.fresh(); this.saveTuning = saveTuning; this.dbg = new Debug(this); this.mixer = new Mixer(this, () => saveTuning()); this.panel = new Panel(this); apply(this); requestAnimationFrame(t => this.loop(t)); }
  fresh() { this.load(new Sim({ seed:Date.now() % 1e6 | 0, p2:this.p2, chars:this.chars, alts:this.alts, train:this.p2 === 'dummy', level:this.level, partner:this.partner })); this.tape = { seed:this.sim.seed, p2:this.p2, chars:this.chars, alts:this.alts, level:this.level, partner:this.partner, frames:[] }; }
  load(sim, script = null) { this.leave(); this.hud.pops.clear(); this.sim = sim; this.view.cut = true; this.script = script; this.tape = null; document.body.classList.remove('fin'); this.view.event({ k:'reset' }, sim); this.hud.names(sim); this.music.anchor = null; if (script) this.paused = false; }
  fromTape(t) { return new Sim({ seed:t.seed, p2:t.p2, chars:t.chars, alts:t.alts, train:t.p2 === 'dummy', level:t.level, partner:t.partner }); }
  replay(t) { if (!t?.frames.length) return; const s = structuredClone(t.frames); this.load(this.fromTape(t), s); this.tape = t; this.watching = true; }
  advance(given) { // exactly one sim frame
    let inp = given ? [given] : null; if (!inp) { if (this.script) { const q = this.script.shift(); if (q) inp = Array.isArray(q) ? q : [q]; else if (this.watching) { this.paused = true; this.watching = false; this.script = null; return; } else { this.script = null; inp = [null]; } } else inp = poll(this.p2 === 'human'); }
    if (this.tape && !this.watching) this.tape.frames.push(inp); this.sim.tick(inp); this.view.tick(this.sim); this.hud.tick(this.sim); for (const e of this.sim.ev) { this.music.event(e, this.sim, this.view); this.feel(e); }
    if (this.sim.phase === 'ko' && this.sim.pt > 200 && this.p2 !== 'dummy' && !this.script && !this.watching && Math.max(...this.sim.wins) >= 2) this.victory(this.sim.winner);
  }
  // ---- screens: title and character select run on the same clock, camera and music as a fight
  leave() { this.screen?.hide(); this.screen = null; }
  open(s, how) { this.leave(); this.script = null; this.watching = false; menu.hidden = true; document.body.classList.remove('fin'); settle(); s.enter(how); this.screen = s; this.paused = false; this.acc = 0; this.music.anchor = null; this.music.pause(false); }
  title(how) { this.open(this.scTitle ??= new Title(this), how); }
  select(how) { this.open(this.scSelect ??= new Select(this), how); }
  victory(by) { this.open(this.scVictory ??= new Victory(this), { sim:this.sim, by }); }
  begin(chars, alts, mode) { this.chars = [...chars]; this.alts = [...alts]; this.p2 = mode < 3 ? 'cpu' : mode === 3 ? 'dummy' : 'human'; if (mode < 3) this.level = mode; try { localStorage.raze = JSON.stringify([chars, alts, mode]); } catch {} this.fresh(); settle(); this.paused = false; }
  menu(note) { this.pause(true); this.panel.show('pause', note); }
  resume() { if (!this.screen) this.pause(false); this.music.unlock(); }
  buzz(p, s, w, ms) { rumble(p, s, w, ms); }
  feel(e) { // rumble: you feel what hits you most, and a tap for what you land
    const on = e.on ?? null, by = e.by ?? null, go = (p, s, w, ms) => p != null && rumble(p, s, w, ms); switch (e.k) { case 'light': if (e.bolt) break; go(on, .35, .3, 70); go(by, 0, .3, 45); break; case 'heavy': go(on, 1, .7, 220); go(by, .5, .5, 130); break; case 'smash': go(on, .9, .6, 170); break; case 'clashhit': go(0, .5, .5, 70); go(1, .5, .5, 70); break; case 'clashend': case 'shatter': case 'cave': go(0, 1, 1, 350); go(1, 1, 1, 350); break; case 'crater': go(0, .8, .5, 260); go(1, .8, .5, 260); break; case 'perfect': case 'bounce': go(on, .5, .2, 120); go(by, .1, .7, 90); break; case 'finend': case 'ko': go(0, 1, 1, 450); go(1, 1, 1, 450); break; }
  }
  buttons() { // controllers in menus and screens. During a fight only pause and the practice partner live here; the rest goes to the fighter
    for (const [k, n] of menuPresses()) { this.music.unlock(); if (this.panel.open) this.panel.act(k); else if (this.screen) this.screen.pad(k, n); else if (k === 'start') this.menu(); else if (k === 'view') this.partnerNext(); } }
  partnerNext() { if (this.p2 !== 'dummy' || this.script) return; this.partner = { stand:'guard', guard:'punch', punch:'stand' }[this.partner]; this.fresh(); }
  stepScreen() { const s = this.screen; s.tick(); if (this.screen !== s) return; this.view.tick(s.sim); if (s.name !== 'select' && s.sim.ev.some(e => e.k === 'crash')) this.view.shake = 9; for (const e of s.sim.ev) this.music.event(e, s.sim, this.view); }
  render(ph = 0) { if (this.screen) return this.view.draw(this.screen.sim, ph); this.view.draw(this.sim, ph); this.hud.draw(this.sim, this.view); }
  loop(now) { requestAnimationFrame(t => this.loop(t)); const d = now - this.last, t0 = performance.now(); this.last = now; this.buttons(); if (!this.paused) { this.acc = Math.min(this.acc + d * (this.slow ? .2 : 1), 100); while (this.acc >= DT - .5 && !this.paused) { this.acc -= DT; this.screen ? this.stepScreen() : this.advance(); } this.music.sync((this.screen?.sim ?? this.sim).t + this.acc / DT, !this.slow); } if (!this.hold) this.render(this.paused ? 0 : Math.max(0, this.acc / DT)); if (!this.paused && !this.slow && !this.hold) this.view.pace(d); this.dbg.frame(d, performance.now() - t0); }
  pause(p) { this.paused = p; this.music.pause(p); }
}
const g = window.game = new Game(), note = (t, ms = 2600) => { const e = document.getElementById('toast'); e.textContent = t; e.hidden = !t; clearTimeout(note.t); note.t = setTimeout(() => e.hidden = true, ms); };
input.onDevice = () => { if (g.panel?.open) g.panel.render(); g.screen?.redraw?.(); g.hud.tk = null; };
input.onPads = (on, pad, used) => { if (on) note(g.p2 === 'human' && !g.screen ? 'Controller connected' : 'Controller connected. ' + 'Press any button'); else { note('Controller disconnected'); if (used && !g.screen && !g.panel.open) g.menu('Controller disconnected'); } };
setInterval(() => { if (input.device === 'pad' && g.music.ac?.state === 'suspended' && !document.hidden) note('Press a key or click once to turn the sound on', 1500); }, 1400);
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input,select')) return; const c = e.code; if (g.panel.open) { if (/^(Arrow|Key[WASD])/.test(c) || !e.repeat) { g.music.unlock(); if (c === 'KeyY') g.mixer.toggle(); else if (c === 'Escape' && !g.mixer.el.hidden) g.mixer.toggle(false); else if (g.panel.key(c)) e.preventDefault(); } return; }
  if (e.repeat && c !== 'KeyN') return;
  if (g.screen && !(['KeyM', 'KeyY', 'KeyF', 'Backquote'].includes(c) && (g.screen.name !== 'title' || g.screen.open))) { if (/^(Shift|Control|Alt|Meta|Caps|F\d)/.test(c) || (c === 'Enter' || c === 'Space') && e.target.matches?.('#scr button:focus-visible')) return; e.preventDefault(); g.music.unlock(); g.screen.key(c); return; }
  switch (c) { case 'Escape': if (!g.mixer.el.hidden) g.mixer.toggle(false); else g.menu(); break; case 'Backquote': g.dbg.toggle(); break; case 'KeyR': g.watching = false; g.fresh(); break; case 'KeyM': g.music.on = !g.music.on; break; case 'KeyF': SET.flash ^= 1; store(); apply(g); g.hud.text(SET.flash ? 'SOFT' : 'FLASH', 40); break;
    case 'KeyY': g.mixer.toggle(); break; case 'KeyH': g.partnerNext(); break;
    case 'KeyP': g.pause(!g.paused); break; case 'KeyN': g.dbg.step(1); break; case 'KeyG': g.slow = !g.slow; break; case 'KeyB': g.dbg.boxes = !g.dbg.boxes; break; } });
document.addEventListener('visibilitychange', () => { if (document.hidden && !g.screen && !g.panel.open && !g.script) g.menu(); });
try { const [c, a, m] = JSON.parse(localStorage.raze); if (c.concat(a).every(n => Number.isInteger(n) && n >= 0) && c.every(n => n < 12) && a.every(n => n < 2) && m >= 0 && m < 5) { g.chars = c; g.alts = a; if (m < 3) g.level = m; else if (m === 4) g.p2 = 'human'; } } catch {}
const want = new URLSearchParams(location.search), sc = want.get('scene'); menu.hidden = true; if (sc) g.dbg.scene(sc); else if (want.has('select')) g.select(); else if (want.has('victory')) { const w = +want.get('victory') || 0; g.sim.f[0].c = w; g.sim.f[1].c = (w + 1) % 12; g.sim.wins = [2, 1]; g.victory(0); } else g.title();

// Playing a friend: the lobby page, and the match that runs over the connection in net.js. The fight itself is kept in step by rollback.js.
//   room.state   idle, making, waiting, joining, lobby (connected), match       room.seat   0 made the room, 1 joined it
// What the two sides say to each other: hello (version), pick (fighter and whether you are ready), start (the one who made the room decides), stop, bye
import { FEEL } from './tune.js'; import { Sim } from './sim.js'; import { Session, digest } from './rollback.js'; import { Line, Trouble, beat, ready, tidy } from './net.js'; import { NAMES, look, hex } from './looks.js';
const BUILT = { ...FEEL }, DELAY = 2, int = (v, n) => Number.isInteger(v) && v >= 0 && v < n; // feel numbers as the game ships them (the code, then tuning.json): online, nobody plays with their own
const builtIn = fn => { const was = { ...FEEL }; Object.assign(FEEL, BUILT); try { return fn(); } finally { Object.assign(FEEL, was); } };
let mark; const version = () => mark ??= builtIn(() => { // a short stretch of six fights as one number. Another version of the game, or a browser that counts differently, gets another number
  let h = ''; for (let c = 0; c < 12; c += 2) { const s = new Sim({ seed:c + 1, chars:[c, c + 1], p2:'human' }); s.phase = 'fight'; for (const f of s.f) { f.x *= .3; s.face(f); f.sync = 90; } for (let t = 0; t < 240; t++) { const b = [0, 1, 1, 0, 2, 2, 8, 4][t >> 3 & 7]; s.tick([{ x:t >> 5 & 1, y:0, b }, { x:-(t >> 6 & 1), y:0, b:b * 2 & 15 }]); } h += digest(s).toString(36) + '.'; } return h; });
class Match { // the same shape as the Lab in netlab.js, with a real connection in place of the pretend one
  constructor(room, o) { this.o = o; this.n = o.n; this.b = { over:null }; this.cpu = []; this.a = new Session({ sim:this.make(), seat:room.seat, now:() => performance.now(), delay:DELAY, send:t => room.line.send(o.n + '|' + t) }); }
  make() { const { seed, chars, alts } = this.o; return new Sim({ seed, chars, alts, p2:'human' }); }
  get sim() { return this.a.sim; }
  step(one) { return this.a.step(one); }
  hear(t) { const i = t.indexOf('|'); if (+t.slice(0, i) === this.n) this.a.receive(t.slice(i + 1)); } // late words from the match before are not for this one
}
export class Lobby {
  constructor(g, shipped = {}) { Object.assign(BUILT, shipped); this.g = g; this.state = 'idle'; this.code = ''; this.n = 0; this.me = { c:g.chars[0], alt:g.alts[0], ready:false }; this.them = null; this.hold = 0; addEventListener('pagehide', () => { if (this.line) { this.line.talk({ k:'bye' }); this.line.close(); } }); }
  get live() { return this.state === 'match'; }
  // ---- getting together
  async connect(how, go) {
    if (this.line) return; if (!ready()) return this.say(typeof RTCPeerConnection === 'function' ? 'Online play has not been set up on this site yet' : 'This browser cannot play online'); const line = this.line = new Line(); this.state = how; this.them = null; this.me.ready = false; this.say('');
    line.onCode = c => { this.state = 'waiting'; this.code = c; this.g.warmUp(); }; line.onTalk = m => { if (this.line === line) this.hear(m); }; line.onText = t => this.match?.hear(t); line.onClose = () => { if (this.line === line) this.lost('The other player left'); };
    try { await go(line); if (this.line !== line) return; this.state = 'lobby'; line.talk({ k:'hello', v:version() }); this.tellPick(); this.g.music.blip(1); if (document.hidden) this.ring(); if (this.g.warm) { this.hold = performance.now() + 900; this.open('Your friend is here'); } if (this.g.panel.is('online')) this.g.panel.on = 0; /* so the next press is Ready */ this.say(this.g.panel.note); } catch (e) { if (!(e instanceof Trouble)) console.error(e); if (this.line !== line) return; const why = e instanceof Trouble ? e.message : 'The connection did not work'; this.drop(); if (this.g.warm) { this.hold = performance.now() + 900; this.open(why); } else this.say(why); }
  }
  host() { return this.connect('making', l => { this.seat = 0; return l.host(); }); }
  join(code = this.code) { code = tidy(code); if (code.length < 5) return this.say('A room code has five letters'); this.code = code; return this.connect('joining', l => { this.seat = 1; return l.join(code); }); }
  drop() { const l = this.line; this.line = null; this.match = null; this.state = 'idle'; this.them = null; this.me.ready = false; l?.close(); this.calm(); this.hum(); }
  leave() { if (!this.line) return; this.line.talk({ k:'bye' }); this.drop(); this.code = ''; }
  lost(why) { const was = this.live; if (was) this.hold = performance.now() + 900; /* keys still being mashed from the fight should not press anything here */ this.drop(); this.code = ''; if (was || this.g.panel.is('online') || this.g.screen?.name === 'victory') this.open(why); }
  open(note = '') { const g = this.g; if (g.screen?.name !== 'title') g.title('menu'); if (g.panel.is('online')) this.say(note); else { if (g.panel.open) g.panel.hide(); g.panel.show('online', note); } }
  say(note) { const p = this.g.panel; if (p.is('online')) { p.note = note; p.on = Math.min(p.on, this.rows().length); p.render(); } }
  ring() { const t = document.title; document.title = '● Your friend is here'; document.addEventListener('visibilitychange', () => document.title = t, { once:true }); }
  // ---- agreeing on a fight
  hear(m) {
    if (m.k === 'bye') return this.lost('The other player left'); if (m.k === 'hello') { this.met = true; if (m.v !== version()) { this.line.talk({ k:'old' }); return this.old(); } return; } if (m.k === 'old') return this.old();
    if (m.k === 'pick' && int(m.c, 12) && int(m.alt, 2)) { const had = this.them; this.them = { c:m.c, alt:m.alt, ready:m.ready === true }; if (this.them.ready && !had?.ready) this.g.music.blip(1); this.say(this.g.panel.note); return this.begin(); } // keeps the note: it may be saying why the last match ended
    if (m.k === 'start' && this.seat === 1 && this.state === 'lobby' && this.me.ready && int(m.n, 1e6) && m.n > this.n && int(m.seed, 1e6) && [m.chars, m.alts].every((l, i) => Array.isArray(l) && l.length === 2 && l.every(v => int(v, i ? 2 : 12)))) return this.fight({ n:m.n, seed:m.seed, chars:m.chars, alts:m.alts });
    if (m.k === 'stop' && this.live && m.n === this.match.n) this.ended('desync', true);
  }
  old() { this.drop(); this.open('The two of you have different versions of the game. Reload the page on both sides'); }
  tellPick() { this.line?.talk({ k:'pick', ...this.me }); }
  begin() { if (this.seat !== 0 || this.state !== 'lobby' || !this.me.ready || !this.them?.ready) return; const { me, them } = this, o = { n:this.n + 1, seed:Math.floor(Math.random() * 1e6), chars:[me.c, them.c], alts:[me.alt, me.c === them.c && me.alt === them.alt ? 1 - them.alt : them.alt] }; this.line.talk({ k:'start', ...o }); this.fight(o); }
  fight(o) { clearInterval(this.echo); this.n = o.n; this.feel ??= { ...FEEL }; Object.assign(FEEL, BUILT); this.match = new Match(this, o); this.state = 'match'; this.me.ready = false; this.them.ready = false; this.g.duel(this.match, o, this.seat); this.hum(); }
  calm() { if (this.feel) Object.assign(FEEL, this.feel); this.feel = null; }
  done() { const m = this.match; if (!m) return; this.state = 'lobby'; let n = 0; clearInterval(this.echo); this.echo = setInterval(() => { if (++n > 20 || !this.line) clearInterval(this.echo); else m.a.tell(); }, 50); this.calm(); this.hum(); this.tellPick(); } // won or lost. Our last presses are repeated for a second, or the other side could be left waiting for them
  ended(why, told) { // it cannot go on: no result for anybody
    if (!this.live) return; if (why === 'lost') { this.line.talk({ k:'bye' }); return this.lost('The connection was lost, so the match was called off'); }
    this.hold = performance.now() + 900; if (!told) this.line.talk({ k:'stop', n:this.match.n }); try { localStorage.razeMismatch = JSON.stringify({ at:this.match.a.agreed, seat:this.seat, ...this.g.tape }); } catch {} this.done(); this.match = null; this.open('The two games stopped matching, so the match was called off. Nobody wins it'); }
  hum() { if (this.live && !this.off) this.off = beat(16, () => { if (performance.now() - this.g.drawn > 90) this.g.pump(); }); else if (!this.live && this.off) { this.off(); this.off = null; } } // a tab nobody is looking at stops drawing, sometimes without saying so, but the other player is still fighting
  again(ready) { this.me.ready = ready; this.open(); this.tellPick(); this.begin(); }
  // ---- the page in the menu
  rows() {
    const pick = [['c', 'Your fighter', NAMES], ['alt', 'Colour', ['First', 'Second']]]; if (this.state === 'lobby') return [['ready', this.me.ready ? 'Ready. Waiting for them' : 'Ready to fight', 'open', this.me.ready ? 'Not yet' : 'Ready'], ...pick];
    if (this.state === 'waiting') return [['back', 'Warm up', 'open', 'Carry on'], ['copy', 'Invite link', 'open', 'Copy'], ...pick]; if (this.state !== 'idle') return pick; return [['host', 'Make a room', 'open', 'Start'], ['code', 'Join with a code', 'open', `<input maxlength="9" spellcheck="false" autocomplete="off" aria-label="Room code" value="${tidy(this.code)}"><em class="on">Join</em>`], ...pick]; }
  val(k) { return this.me[k]; }
  set(k, v) { this.me[k] = v; if (this.state === 'lobby') { this.me.ready = false; this.tellPick(); } if (this.state === 'waiting') this.g.warmUp(true); this.g.music.blip(); this.say(''); }
  use(k) {
    if (k === 'host') this.host(); if (k === 'code') { if (tidy(this.code).length === 5) this.join(); else this.g.panel.el.querySelector('input')?.focus(); }
    if (k === 'back') this.g.warmUp(); if (k === 'ready') { this.me.ready = !this.me.ready; this.tellPick(); this.g.music.blip(1); this.say(''); this.begin(); } if (k === 'copy') this.copy(); }
  copy() { const u = `${location.origin}${location.pathname}?join=${this.code}`, p = this.g.panel, tell = t => { if (p.open) { p.note = t; p.render(); } else this.g.note(t, 6000); }; navigator.clipboard.writeText(u).then(() => tell('Invite link copied'), () => tell(u)); }
  head() {
    const who = (t, p) => `<div style="--c:${p ? hex(look(p).glow) : '#56758a'}"><small>${t}</small><b>${p ? NAMES[p.c] : '…'}</b><i class="${p?.ready ? 'on' : ''}">${p?.ready ? 'READY' : 'Choosing'}</i></div>`;
    return { idle:'<p>Make a room and send your friend the code, or type in theirs. The two browsers then connect straight to each other, which lets each see the other\'s internet address. Play with people you trust.</p>', making:'<p>Making a room…</p>', joining:`<p>Joining ${this.code}…</p>`, waiting:`<div class="code">${this.code}</div><p>Send your friend this code or the link. You can break targets until they join.</p>`, lobby:`<div class="pair">${who('You', this.me)}${who('Them', this.them)}</div>` }[this.state] ?? ''; }
}

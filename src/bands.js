// The bands of the melee fighters (4 to 11). One entry per fighter, played by music.js with the same tools as the first four:
//   kick          how much of the shared four-on-the-floor kick stays in when they lead (0: they bring their own drums)
//   vol           evens out how loud the whole band is (1 if left out)
//   play(m, s, bar, t, root, h, v)   one sixteenth of their part of the track. s 0 to 15, h how heated the fight is, v how much they are leading
//   tune(m, k, big, t, root)         one note of a combo. k is semitones above the root, big is a finisher
//   body(m, t, v, X)                 what they sound like when hit
//   on            their own weapon sounds, by event name: (m, e, t, X). Anything missing uses the common sound in music.js
// Everything stays on the root and its 3 5 7 10 12, so any two bands can play at once, and everything starts exactly on its sixteenth.
const hz = n => 440 * 2 ** ((n - 69) / 12), at = (s, list) => list.includes(s);
const tone = (m, t, type, n, d, v, to, cut) => m.osc(t, type, hz(n), hz(n), d, v, to, cut);
const boom = (m, t, f, d, v, to, low = 40) => m.osc(t, 'sine', f, low, d, v, to);
const pluck = (m, t, n, d, v, to, cut = 5200) => { tone(m, t, 'sawtooth', n, d, v, to, cut); tone(m, t, 'triangle', n, d * 1.3, v * .8, to); m.hiss(t, 'bandpass', 3000, .012, v * .5, to); }; // a string and the nail on it
const wood = (m, t, f, v, to) => { m.osc(t, 'triangle', f, f * .72, .045, v, to); m.hiss(t, 'bandpass', f * 2.1, .016, v * .7, to); };
const clang = (m, t, f, d, v, to) => { for (const [k, q] of [[1, 1], [1.52, .7], [2.24, .45]]) m.osc(t, 'sine', f * k, f * k * .995, d * q, v * q, to); }; // struck metal
const rattle = (m, t, n, gap, v, to, f = 2900) => { for (let i = 0; i < n; i++) m.hiss(t + i * gap, 'bandpass', f * [1, .8, 1.15, .7][i % 4], .03, v * (1 - i / n * .5), to); }; // chain links
const organ = (m, t, n, d, v, to) => { tone(m, t, 'sine', n, d, v, to); tone(m, t, 'triangle', n + 12, d, v * .5, to); tone(m, t, 'sine', n + 19, d * .8, v * .3, to); };
const harpsi = (m, t, n, d, v, to) => { tone(m, t, 'sawtooth', n, d, v, to, 6500); tone(m, t, 'square', n + 12, d * .6, v * .3, to, 5200); };
const box = (m, t, n, d, v, to) => { tone(m, t, 'sine', n, d, v, to); tone(m, t, 'sine', n + 24, d * .3, v * .22, to); }; // music box tine
const side = (m, i) => (m.sides2 ??= [-.6, .6].map(x => { const p = m.ac.createStereoPanner(); p.pan.value = x; p.connect(m.mus); return p; }))[i]; // two fixed places left and right, for echoes that bounce
function wail(m, t, n0, n1, d, v, to) { // theremin: slides in, wobbles, fades
  const ac = m.ac, o = ac.createOscillator(), w = ac.createOscillator(), wg = ac.createGain(), g = ac.createGain(), a = hz(n0) * m.fk, b = hz(n1) * m.fk; o.type = 'sine'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + Math.min(.12, d * .3)); w.frequency.value = 6.2; wg.gain.value = b * .022; w.connect(wg).connect(o.frequency);
  g.gain.setValueAtTime(1e-4, t); g.gain.exponentialRampToValueAtTime(Math.max(2e-4, v * m.vk), t + .03); g.gain.exponentialRampToValueAtTime(8e-4, t + d); o.connect(g).connect(to); for (const q of [o, w]) { q.start(t); q.stop(t + d + .02); }
}
export const BANDS = {
  // TEMPO: a dance floor and a guitar. Four on the floor, claps, castanets in quick pairs, plucked runs.
  4:{ kick:1,
    play(m, s, bar, t, root, h, v) {
      if (at(s, [4, 12])) for (const d of [0, .014]) m.hiss(t + d, 'bandpass', 1500, .1, .38 * v); if (at(s, bar % 2 ? [2, 3, 6, 7, 10, 11, 14, 15] : [2, 3, 6, 10, 11, 14])) m.osc(t, 'triangle', s % 2 ? 1500 : 1250, s % 2 ? 1080 : 900, .045, (s % 2 ? .17 : .26) * v); if (s % 4 === 2) m.hiss(t, 'highpass', 8000, .05, .13 * v);
      const b = [0, null, null, 0, null, null, 7, null, 0, null, null, 0, null, 12, 10, 7][s]; if (b != null) tone(m, t, 'sawtooth', root + b, .15, .3 * v, m.mus, 1500);
      if (h > .25) { const a = [[12, , 15, 12, 10, , 12, , 7, , 10, 12, , 10, 7, ], [12, , 12, 15, 19, , 17, 15, 12, , 15, , 10, 12, 10, 7]][bar % 2][s]; if (a != null) pluck(m, t, root + 12 + a, .17, .085 * v); }
      if (s === 0 && h > .3) for (const [i, c] of [0, 7, 12, 15].entries()) pluck(m, t + i * .012, root + 12 + c, .4, .035 * v); // one strum to open the bar
    },
    tune(m, k, big, t, root) {
      if (big) { for (const [i, c] of [0, 7, 12, 15, 19].entries()) pluck(m, t + i * .018, root + 12 + k + c, .55, .15, m.sfx, 6000); for (const d of [0, .1, .15, .2]) wood(m, t + d, 1400, .2, m.sfx); m.hiss(t, 'bandpass', 1500, .13, .35, m.sfx); }
      else { pluck(m, t, root + 24 + k, .24, .21, m.sfx, 6000); pluck(m, t + .02, root + 12 + k, .2, .13, m.sfx); wood(m, t, 1400, .16, m.sfx); }
    },
    body(m, t, v, X) { for (let i = 0; i < 4; i++) wood(m, t + i * .022, 1150 - i * 170, .5 * v, X); m.hiss(t, 'bandpass', 1400, .1 + .06 * v, .8 * v, X); m.osc(t, 'triangle', 330, 150, .12, .4 * v, X); }, // a fan snapping shut
    on:{
      fan(m, e, t, X) { for (let i = 0; i < 4; i++) m.hiss(t + i * .035, 'bandpass', 1100 + i * 260, .05, .5, X); m.osc(t, 'triangle', 420, 880, .13, .16, X); wood(m, t, 1300, .25, X); },
      fancall(m, e, t, X) { for (const [i, n] of [71, 67, 64].entries()) pluck(m, t + i * .05, n, .16, .12, X); m.hiss(t, 'bandpass', 1500, .2, .25, X); },
      fancatch(m, e, t, X) { wood(m, t, 1250, .3, X); wood(m, t + .035, 950, .24, X); },
      weapon(m, e, t, X) { if (e.id === 'hold') for (let i = 0; i < 8; i++) { m.hiss(t + i * .05, 'bandpass', i % 2 ? 1500 : 950, .055, .34 - i * .02, X); if (i % 2 === 0) wood(m, t + i * .05, 1100 + i * 40, .14, X); } },
      sweep(m, e, t, X) { for (let i = 0; i < 3; i++) m.hiss(t + i * .03, 'bandpass', 1000 + i * 350, .07, e.big ? .5 : .45, X); if (e.big) pluck(m, t, 52, .3, .1, X); },
      dash(m, e, t, X) { m.hiss(t, 'bandpass', 1300, .14, .26, X); wood(m, t, 1300, .16, X); wood(m, t + .05, 1500, .12, X); },
    } },
  // SEVER: the space between two cuts. Drums and silence, a koto, and steel left ringing.
  5:{ kick:0,
    play(m, s, bar, t, root, h, v) {
      const drum = (f, d, q) => { boom(m, t, f, d, q * v, m.mus, 50); m.osc(t, 'triangle', f * 1.9, 90, d * .4, q * .35 * v, m.mus); m.hiss(t, 'lowpass', 700, .06, q * .7 * v); };
      if (s === 0) drum(135, .5, 1); if (s === 8) drum(125, .4, .72); if (bar % 2 ? at(s, [6, 11, 14]) : s === 14) drum(165, .24, .5); if (bar % 4 === 3 && s > 11) drum(165 + s * 4, .16, .4); if (at(s, [4, 12])) { wood(m, t, 820, .4 * v); m.hiss(t, 'bandpass', 1900, .07, .22 * v); }
      if (h > .45 && s % 2 === 0) m.hiss(t, 'highpass', 7000, .02, .08 * v); if (at(s, [0, 8]) || bar % 2 && s === 11) tone(m, t, 'sawtooth', root + (s === 11 ? -2 : 0), s === 11 ? .24 : .5, .32 * v, m.mus, 900);
      const a = [[0, , , 7, , , 12, , , , 10, , 7, , , ], [15, , , 12, , , 10, , , , 7, , , , 3, 5]][bar % 2][s]; if (a != null && h > .12) { pluck(m, t, root + 24 + a, .34, .1 * v, m.mus, 4200); if (s === 0) pluck(m, t, root + 12 + a, .5, .07 * v, m.mus, 3000); }
      if (s === 0 && bar % 2 === 0) { clang(m, t, hz(root + 31), 2.2, .05 * v, m.mus); clang(m, t, hz(root + 31) * 1.004, 2.2, .035 * v, m.mus); }
    },
    tune(m, k, big, t, root) {
      if (big) { boom(m, t, 130, .45, .55, m.sfx, 48); for (const [i, c] of [0, 7, 12].entries()) pluck(m, t + i * .012, root + 12 + k + c, .6, .19, m.sfx, 5200); clang(m, t, hz(root + 31 + k), 1.3, .11, m.sfx); clang(m, t, hz(root + 31 + k), .9, .08, m.echo); }
      else { pluck(m, t, root + 24 + k, .3, .24, m.sfx, 5600); tone(m, t, 'triangle', root + 12 + k, .2, .2, m.sfx); clang(m, t, hz(root + 31 + k), .3, .05, m.sfx); }
    },
    body(m, t, v, X) { clang(m, t, 540, .22 + .2 * v, .3 * v, X); m.osc(t, 'sawtooth', 900, 260, .1, .22 * v, X, 3200); m.hiss(t, 'bandpass', 2100, .12, .6 * v, X); m.osc(t, 'triangle', 240, 110, .14, .4 * v, X); }, // steel on steel
    on:{
      weapon(m, e, t, X) { if (e.id === 'hold') { m.hiss(t, 'bandpass', 2300, .05, .3, X); m.osc(t, 'triangle', 330, 300, .09, .2, X); m.osc(t + .06, 'sine', 392, 660, .5, .1, X); } }, // thumb on the hilt
      sweep(m, e, t, X) { m.hiss(t, 'bandpass', e.big ? 1500 : 1900, e.big ? .24 : .17, .5, X); m.osc(t, 'sawtooth', 1300, 240, .14, .1, X, 3600); if (e.big) clang(m, t, 660, .5, .1, X); },
      draw(m, e, t, X) { m.hiss(t, 'bandpass', 2600, .26, .55, X); m.osc(t, 'sawtooth', 1500, 180, .22, .16, X, 4200); m.osc(t, 'sine', 170, 50, .2, .4, X); },
      cut(m, e, t, X) { clang(m, t, 784, 1.1, .17, X); clang(m, t, 988, .8, .09, m.echo); }, // the quiet before it lands
      lock(m, e, t, X) { clang(m, t, 659, .4, .14, X); },
      dash(m, e, t, X) { m.hiss(t, 'bandpass', 1700, .13, .32, X); m.osc(t, 'sine', 210, 90, .1, .18, X); },
    } },
  // TIMBER: work-song metal. A stomp, an anvil on the three, a low guitar that swings.
  6:{ kick:0,
    play(m, s, bar, t, root, h, v) {
      const stomp = q => { boom(m, t, 125, .28, q * v); m.hiss(t, 'lowpass', 520, .07, q * .75 * v); }; if (s === 0) stomp(.88); if (at(s, bar % 2 ? [6, 10] : [10])) stomp(.7); if (at(s, [4, 12])) { wood(m, t, 430, .55 * v); wood(m, t, 610, .3 * v); }
      if (s === 8) { clang(m, t, 700, .3, .2 * v, m.mus); m.hiss(t, 'bandpass', 1300, .2, .55 * v); m.osc(t, 'square', 200, 110, .1, .14 * v, m.mus); } if (h > .3 && s % 4 === 2) m.hiss(t, 'highpass', 6500, .03, .12 * v);
      const r = [[0, , , 0, , , 3, , 5, , , 6, 5, , 3, ], [0, , , 0, , , 10, , 12, , 10, , 7, , 3, 5]][bar % 2][s]; if (r != null) { const d = s === 0 ? .32 : .17; for (const c of [0, 7]) tone(m, t, 'sawtooth', root + r + c, d, .24 * v, m.dist); tone(m, t, 'triangle', root + r, d, .2 * v); }
      if (h > .5 && bar % 2 && at(s, [2, 5, 13])) tone(m, t, 'square', root + 24 + [10, , , 7][s % 4 === 2 ? 0 : 3], .13, .11 * v, m.dist);
    },
    tune(m, k, big, t, root) {
      if (big) { for (const c of [0, 7, 12]) tone(m, t, 'sawtooth', root + k + c, .75, .4, m.distN); boom(m, t, 120, .4, .2, m.sfx, 38); clang(m, t, 700, .5, .13, m.sfx); m.hiss(t, 'lowpass', 900, .16, .4, m.sfx); }
      else { for (const c of [0, 7]) tone(m, t, 'sawtooth', root + 12 + k + c, .2, .42, m.distN); tone(m, t, 'triangle', root + 12 + k, .2, .22, m.sfx); wood(m, t, 520, .3, m.sfx); }
    },
    body(m, t, v, X) { wood(m, t, 300, .7 * v, X); wood(m, t + .03, 215, .65 * v, X); m.osc(t, 'square', 185, 150, .12 + .1 * v, .4 * v, X, 900); m.osc(t, 'triangle', 250, 90, .16, .5 * v, X); m.hiss(t, 'lowpass', 750, .14, .8 * v, X); }, // an axe in a tree trunk
    on:{
      weapon(m, e, t, X) { if (e.id === 'hold') { m.osc(t, 'sawtooth', 62, 125, .45, .22, X, 900); m.hiss(t, 'bandpass', 480, .35, .4, X); wood(m, t, 380, .3, X); } },
      sweep(m, e, t, X) { m.hiss(t, 'bandpass', e.big ? 420 : 560, e.big ? .32 : .24, .8, X); m.osc(t, 'sawtooth', 240, 60, .22, .16, X, 1300); if (e.big) { boom(m, t, 105, .4, .14, X, 30); clang(m, t, 620, .4, .14, X); wood(m, t, 330, .5, X); } },
      lock(m, e, t, X) { clang(m, t, 700, .3, .17, X); wood(m, t, 430, .3, X); },
      dash(m, e, t, X) { m.hiss(t, 'bandpass', 520, .2, .42, X); boom(m, t, 100, .12, .3, X, 45); },
    } },
  // ECHO: a broken sampler. Every sound comes back a sixteenth or a beat later, on the other side.
  7:{ kick:0,
    play(m, s, bar, t, root, h, v) {
      const L = side(m, 0), R = side(m, 1), kick = q => { boom(m, t, 165, .17, q * v, m.mus, 46); m.hiss(t, 'highpass', 3500, .012, .2 * q * v); }; if (at(s, [0, 8])) kick(.95); if (at(s, [1, 9])) kick(.38); if (s === 6 || bar % 2 && s === 11) kick(.7);
      if (at(s, [4, 12])) m.hiss(t, 'bandpass', 2000, .11, .52 * v); if (at(s, [5, 13])) m.hiss(t, 'bandpass', 2400, .06, .26 * v, R); if (at(s, [6, 14])) m.hiss(t, 'bandpass', 2800, .04, .14 * v, L); if (bar % 4 === 3 && s > 13) for (const d of [0, .025, .05, .075]) m.hiss(t + d, 'bandpass', 1500 + d * 9000, .02, .28 * v); m.hiss(t, 'highpass', 7800, .02, (s % 2 ? .05 : .08) * v);
      const B = [0, , , 0, , , 10, , 0, , , 12, , , 7, ], b = B[s]; if (b != null) { tone(m, t, 'square', root + b, .11, .25 * v, m.mus, 1100 + h * 900); tone(m, t, 'sine', root + b, .13, .22 * v); }
      if (h > .2) { const A = bar % 2 ? [12, , , , 15, , , , 10, , 12, , , , , ] : [12, , , 19, , , , , 15, , , , 7, , , ], x = q => A[(s - q + 16) % 16], y = [[0, .085, m.mus, 0], [1, .055, R, 12], [4, .032, L, 0]]; for (const [q, g, to, up] of y) if (x(q) != null) tone(m, t, 'square', root + 24 + x(q) + up, .08, g * v, to, 3400); } // the note, its double, and a ghost one beat on
    },
    tune(m, k, big, t, root) {
      const L = [m.sfx, m.pan(.55), m.pan(-.55), m.sfx]; for (let i = 0; i < (big ? 4 : 2); i++) { const g = [1, .5, .34, .22][i], d = big ? .2 : .1; tone(m, t + i * .1, 'square', root + 24 + k + (i % 2 ? 12 : 0), d, (big ? .33 : .23) * g, L[i], 4600); tone(m, t + i * .1, 'triangle', root + 24 + k - (big ? 12 : 0), d, (big ? .5 : .32) * g, L[i]); if (big) tone(m, t + i * .1, 'square', root + 12 + k + 7, d, .26 * g, L[i], 3000); }
    },
    body(m, t, v, X) { for (const [d, g] of [[0, 1], [.05, .55], [.1, .28]]) { m.osc(t + d, 'square', 820, 190, .06, .55 * v * g, X, 3400); m.osc(t + d, 'triangle', 310, 120, .07, .5 * v * g, X); m.hiss(t + d, 'bandpass', 1700, .035, .7 * v * g, X); } }, // hit once, heard three times
    on:{
      weapon(m, e, t, X) { if (e.id === 'hold') { m.osc(t, 'square', 330, 990, .09, .1, X, 3600); m.hiss(t, 'bandpass', 1700, .1, .22, X); } },
      sweep(m, e, t, X) { for (const [d, g] of e.big ? [[0, 1], [.05, .7], [.1, .45]] : [[0, 1], [.05, .5]]) { m.hiss(t + d, 'bandpass', 1900, .06, .52 * g, X); m.osc(t + d, 'square', 760, 230, .05, .1 * g, X, 3000); } },
      echo(m, e, t, X) { const n = 64 + [0, 3, 7, 10, 12][Math.min(4, e.n ?? 1)]; for (const [d, g] of [[0, 1], [.05, .6], [.1, .35]]) tone(m, t + d, 'square', n, .05, .17 * g, X, 3800); m.osc(t, 'sine', 900, 220, .16, .2, X); m.hiss(t, 'bandpass', 1500, .12, .3, X); }, // each copy is a note higher
      echohit(m, e, t, X) { const n = 64 + [0, 3, 7, 10, 12][Math.min(4, e.n ?? 1)]; tone(m, t, 'square', n, .16, .24, X, 4400); tone(m, t, 'square', n - 12, .16, .2, X, 2600); tone(m, t + .1, 'square', n, .1, .09, X, 3600); m.osc(t, 'triangle', 260, 90, .1, .4, X); m.hiss(t, 'bandpass', 2000, .07, .5, X); },
      dash(m, e, t, X) { m.hiss(t, 'bandpass', 1900, .07, .3, X); m.hiss(t + .06, 'bandpass', 1500, .06, .16, X); m.osc(t, 'square', 420, 840, .06, .06, X, 3000); },
    } },
  // VAULT: the hero's theme. An arpeggio that only ever climbs, octave bass, big gated snare.
  8:{ kick:1,
    play(m, s, bar, t, root, h, v) {
      if (at(s, [4, 12])) { m.hiss(t, 'bandpass', 1700, .17, .5 * v); m.osc(t, 'triangle', 230, 150, .1, .25 * v, m.mus); } if (s % 4 === 2) m.hiss(t, 'highpass', 7500, .06, .13 * v); if (s % 2 === 0) { const n = root + (s % 4 ? 12 : 0); tone(m, t, 'sawtooth', n, .13, .27 * v, m.mus, 1300 + h * 700); }
      if (h > .2) { const a = [0, 7, 12, 15, 7, 12, 15, 19, 12, 15, 19, 22, 15, 19, 22, 24][s]; tone(m, t, 'sawtooth', root + 24 + a, .1, .075 * v, m.mus, 4200); if (s % 4 === 3) tone(m, t, 'square', root + 24 + a, .1, .04 * v, m.echo, 3400); }
      if (h > .5 && at(s, bar % 2 ? [0, 3, 6, 10] : [0, 6])) { const a = bar % 2 ? [7, , , 10, , , 12, , , , 15][s] : [12, , , , , , 7][s]; for (const d of [1, 1.006]) m.osc(t, 'sawtooth', hz(root + 24 + a) * d, hz(root + 24 + a) * d, .28, .055 * v, m.mus, 4600); } // horns
      if (s === 0) for (const c of [0, 7, 15]) tone(m, t, 'sawtooth', root + 12 + c, 1.3, .035 * v, m.mus, 1500);
    },
    tune(m, k, big, t, root) {
      const n = root + 24 + k; if (big) { for (const [i, c] of [-12, -5, 0, 3, 7].entries()) { tone(m, t + i * .025, 'sawtooth', n + c, .6, .14, m.sfx, 4800); m.osc(t + i * .025, 'sawtooth', hz(n + c) * 1.006, hz(n + c) * 1.006, .6, .09, m.sfx, 3800); } tone(m, t + .1, 'square', n + 12, .35, .05, m.echo, 4200); }
      else { tone(m, t, 'sawtooth', n - 12, .2, .29, m.sfx, 4200); tone(m, t, 'sawtooth', n, .2, .25, m.sfx, 5000); m.osc(t, 'sawtooth', hz(n) * 1.006, hz(n) * 1.006, .2, .13, m.sfx, 4200); tone(m, t + .05, 'square', n + 7, .13, .09, m.sfx, 4200); }
    },
    body(m, t, v, X) { for (const [f, g] of [[390, 1], [588, .7], [930, .35]]) m.osc(t, 'triangle', f, f * .94, .12 + .12 * v, .42 * v * g, X); m.osc(t, 'square', 260, 120, .07, .3 * v, X, 1800); m.hiss(t, 'bandpass', 1300, .07, .75 * v, X); }, // a hollow pole, tonk
    on:{
      weapon(m, e, t, X) { if (e.id === 'hold') { m.osc(t, 'triangle', 420, 390, .1, .35, X); m.osc(t + .03, 'triangle', 130, 260, .3, .2, X); m.hiss(t, 'lowpass', 900, .06, .5, X); } }, // the spear goes in and bends
      sweep(m, e, t, X) { m.hiss(t, 'bandpass', e.big ? 1200 : 1600, e.big ? .22 : .12, .55, X); m.osc(t, 'triangle', 280, 760, .1, .2, X); if (e.big) m.osc(t, 'sawtooth', 700, 160, .2, .14, X, 2600); },
      jump(m, e, t, X) { m.osc(t, 'triangle', 170, 520, .13, .2, X); m.hiss(t, 'bandpass', 1200, .1, .14, X); },
      dash(m, e, t, X) { m.hiss(t, 'bandpass', 1400, .16, .3, X); m.osc(t, 'sawtooth', 330, 780, .13, .07, X, 2600); },
    } },
  // WRECK: a demolition site. A kick the size of a building, a chain dragged across the bar, iron on the four.
  9:{ kick:0, vol:.86,
    play(m, s, bar, t, root, h, v) {
      const kick = q => { boom(m, t, 120, .42, q * v, m.mus, 34); m.osc(t, 'square', 95, 40, .08, .16 * q * v, m.dist); m.hiss(t, 'lowpass', 1100, .03, .5 * q * v); }; if (at(s, [0, 8])) kick(.94); if (bar % 2 && at(s, [6, 14])) kick(.6);
      if (at(s, [4, 12])) { clang(m, t, s === 4 ? 415 : 370, .16, .18 * v, m.mus); m.hiss(t, 'bandpass', 1000, .15, .44 * v); } if (at(s, bar % 2 ? [9, 10, 11] : [5, 6, 7])) rattle(m, t, 2, .05, (.34 - (s % 4) * .05) * v, m.mus); if (h > .35 && s % 4 === 2) m.hiss(t, 'highpass', 6000, .035, .13 * v);
      const b = [0, , 0, , , 0, , , 0, , , 3, , 0, , -2][s]; if (b != null) { tone(m, t, 'sawtooth', root + b, s % 8 ? .12 : .24, .4 * v, m.dist); tone(m, t, 'square', root + b, .12, .16 * v, m.mus, 700); }
      if (h > .55 && s % 8 === 7) m.osc(t, 'square', hz(root + 19), hz(root + 12), .1, .12 * v, m.dist);
    },
    tune(m, k, big, t, root) {
      if (big) { boom(m, t, 125, .5, .2, m.sfx, 32); for (const c of [0, 7]) tone(m, t, 'sawtooth', root + k + c, .6, .4, m.distN); clang(m, t, hz(root + 24 + k), .5, .13, m.sfx); rattle(m, t + .1, 5, .05, .3, m.sfx); }
      else { tone(m, t, 'square', root + 12 + k, .16, .45, m.distN); clang(m, t, hz(root + 24 + k), .2, .26, m.sfx); rattle(m, t, 2, .05, .22, m.sfx); }
    },
    body(m, t, v, X) { for (const [f, g] of [[108, 1], [171, .8], [277, .6], [452, .3]]) m.osc(t, 'square', f, f * .95, .18 + .2 * v, .36 * v * g, X, 1300); m.hiss(t, 'lowpass', 650, .12, .8 * v, X); rattle(m, t + .03, 4, .035, .35 * v, X, 2400); }, // an oil drum full of chain
    on:{
      weapon(m, e, t, X) { if (e.id === 'hold') { rattle(m, t, 8, .05, .42, X, 2500); m.osc(t, 'sawtooth', 55, 120, .5, .2, X, 800); } },
      sweep(m, e, t, X) { m.hiss(t, 'bandpass', 380, e.big ? .34 : .26, .9, X); m.osc(t, 'sine', 120, 55, .24, .4, X); rattle(m, t, e.big ? 7 : 5, .035, .34, X); },
      hook(m, e, t, X) { rattle(m, t, 9, .028, .5, X, 2700); m.hiss(t, 'bandpass', 420, .3, .8, X); m.osc(t, 'sawtooth', 70, 210, .24, .22, X, 1200); }, // let go: the chain runs out
      boom(m, e, t, X) { m.hiss(t, 'lowpass', 1000, .42, .7, X); boom(m, t, 95, .5, .65, X, 26); clang(m, t, 330, .3, .16, X); },
      dash(m, e, t, X) { m.hiss(t, 'bandpass', 450, .2, .4, X); rattle(m, t, 4, .04, .26, X); },
    } },
  // DIRGE: a music box in a haunted fairground. Oom-pah-pah laid over the four, harpsichord, organ, and a theremin in the distance.
  10:{ kick:0, vol:1.14,
    play(m, s, bar, t, root, h, v) {
      const w = ((bar % 2) * 16 + s) % 6; if (at(s, [0, 8])) { boom(m, t, 140, .2, .72 * v, m.mus, 46); m.hiss(t, 'lowpass', 900, .03, .4 * v); } if (at(s, [4, 12])) { m.hiss(t, 'bandpass', 1500, .1, .45 * v); wood(m, t, 900, .3 * v); } if (s % 4 === 2) m.osc(t, 'triangle', 1300, 940, .045, .17 * v); if (bar % 2 && at(s, [13, 15])) wood(m, t, 760, .22 * v);
      if (w === 0) organ(m, t, root, .22, .32 * v, m.mus); else if (w % 2 === 0 && h > .1) { harpsi(m, t, root + 19, .1, .085 * v, m.mus); tone(m, t, 'sawtooth', root + 27, .1, .085 * v, m.mus, 6000); } // oom, pah, pah
      if (h > .2) { const a = [[0, , 3, , 7, , 12, , 10, , 7, , 3, , 7, ], [15, , 12, , 10, , 7, , 12, , 10, 7, 3, , 0, ]][bar % 2][s]; if (a != null) box(m, t, root + 36 + a, .26, .115 * v, m.mus); if (a != null && s % 4 === 0) box(m, t, root + 36 + a, .2, .05 * v, m.echo); }
      if (h > .45 && bar % 4 === 2 && s === 0) wail(m, t, root + 19, root + 24, 1.3, .1 * v, m.mus); if (h > .45 && bar % 4 === 3 && s === 0) wail(m, t, root + 27, root + 22, 1.1, .1 * v, m.mus);
    },
    tune(m, k, big, t, root) {
      if (big) { for (const [i, c] of [0, 3, 7, 12, 15].entries()) harpsi(m, t + i * .02, root + 12 + k + c, .5, .17, m.sfx); organ(m, t, root + k, .6, .26, m.sfx); box(m, t + .1, root + 36 + k, .7, .1, m.echo); wail(m, t, root + 24 + k, root + 12 + k, .7, .12, m.sfx); }
      else { harpsi(m, t, root + 24 + k, .2, .26, m.sfx); harpsi(m, t, root + 12 + k, .18, .17, m.sfx); box(m, t, root + 36 + k, .3, .13, m.sfx); }
    },
    body(m, t, v, X) { for (const [i, f] of [620, 780, 520].entries()) wood(m, t + i * .028, f, .5 * v, X); m.osc(t, 'triangle', 880, 300, .15, .34 * v, X); m.osc(t, 'sine', 440, 150, .18, .32 * v, X); m.hiss(t, 'bandpass', 1100, .07, .7 * v, X); }, // bones, and a yelp
    on:{
      weapon(m, e, t, X) { if (e.id === 'hold') { wail(m, t, 52, 64, .55, .2, X); organ(m, t, 40, .5, .2, X); m.hiss(t, 'bandpass', 700, .4, .3, X); } },
      sweep(m, e, t, X) { m.hiss(t, 'bandpass', e.big ? 750 : 950, e.big ? .3 : .22, .62, X); m.osc(t, 'sawtooth', 540, 150, .2, .12, X, 2400); if (e.big) harpsi(m, t, 52, .3, .2, X); },
      reap(m, e, t, X) { m.hiss(t, 'bandpass', 520, .4, .7, X); m.hiss(t + .1, 'bandpass', 950, .2, .5, X); m.osc(t, 'sawtooth', 420, 75, .36, .22, X, 2000); m.osc(t, 'sine', 130, 48, .34, .32, X); for (const [i, n] of [64, 67, 71].entries()) harpsi(m, t + i * .1, n, .14, .13, X); },
      reaped(m, e, t, X) { wail(m, t, 71, 52, .55, .2, X); for (const [i, n] of [76, 71, 67, 64].entries()) box(m, t + i * .05, n, .4, .15, X); organ(m, t, 40, .45, .25, X); }, // something leaves the body
      lock(m, e, t, X) { box(m, t, 76, .4, .18, X); box(m, t + .05, 79, .4, .14, X); wood(m, t, 900, .25, X); },
      dash(m, e, t, X) { m.hiss(t, 'bandpass', 900, .17, .26, X); m.osc(t, 'sine', 330, 620, .15, .12, X); },
    } },
  // SLAB: a sound system in a quarry. Boom, crack, a bass you feel, stabs that fall down the echo, concrete being set down.
  11:{ kick:0, vol:.86,
    play(m, s, bar, t, root, h, v) {
      const kick = q => { boom(m, t, 130, .32, q * v, m.mus, 40); m.hiss(t, 'lowpass', 800, .03, .5 * q * v); }; if (s === 0) kick(1); if (at(s, [7, 10])) kick(.75); if (bar % 2 && s === 15) kick(.5);
      if (at(s, [4, 12])) { m.hiss(t, 'bandpass', 1150, .17, .62 * v); m.osc(t, 'triangle', 215, 130, .12, .4 * v, m.mus); if (bar % 2 && s === 12) m.hiss(t, 'bandpass', 1150, .1, .3 * v, m.echo); } if (s % 2 === 0) m.hiss(t, 'highpass', 6800, s % 8 === 6 ? .08 : .022, .11 * v); if (s === 14 || bar % 4 === 1 && s === 6) { m.hiss(t, 'lowpass', 380, .16, 1 * v); m.osc(t, 'triangle', 105, 55, .12, .4 * v, m.mus); }
      const b = [[0, , , 0, , , , , , , 3, , , 5, , ], [0, , , 0, , , 10, , , , 7, , , 3, , ]][bar % 2][s]; if (b != null) { const d = s === 0 ? .28 : .2; tone(m, t, 'sine', root + b, d, .55 * v); tone(m, t, 'sawtooth', root + b, d, .2 * v, m.mus, 600); }
      if (h > .2 && at(s, [2, 6, 10, 14])) for (const c of [12, 15, 19]) tone(m, t, 'square', root + 12 + c, .07, .05 * v, s === 6 ? m.echo : m.mus, 2200);
    },
    tune(m, k, big, t, root) {
      if (big) { m.osc(t, 'sine', hz(root + 12 + k), hz(root), .7, .6, m.sfx); for (const c of [0, 3, 7]) tone(m, t, 'square', root + 12 + k + c, .4, .15, m.sfx, 2400); m.hiss(t, 'lowpass', 500, .3, .9, m.sfx); for (const c of [0, 7]) tone(m, t, 'square', root + 24 + k + c, .12, .07, m.echo, 2600); }
      else { tone(m, t, 'square', root + 12 + k, .17, .28, m.sfx, 2600); tone(m, t, 'square', root + 19 + k, .13, .16, m.sfx, 2400); tone(m, t, 'sine', root + 12 + k, .2, .3, m.sfx); m.hiss(t, 'lowpass', 600, .07, .5, m.sfx); }
    },
    body(m, t, v, X) { m.hiss(t, 'lowpass', 430, .2, 1.3 * v, X); m.osc(t, 'triangle', 150, 62, .16, .7 * v, X); m.osc(t, 'square', 118, 80, .1, .3 * v, X, 700); for (let i = 0; i < 3; i++) m.hiss(t + .025 + i * .03, 'bandpass', 850 + i * 240, .025, .6 * v, X); }, // concrete, then the grit coming off it
    on:{
      weapon(m, e, t, X) { if (e.id === 'hold') { m.hiss(t, 'lowpass', 340, .4, .9, X); m.osc(t, 'sawtooth', 48, 95, .4, .25, X, 600); for (let i = 0; i < 4; i++) m.hiss(t + .06 + i * .07, 'bandpass', 700 + i * 120, .03, .35, X); } }, // fingers in the wall
      sweep(m, e, t, X) { m.hiss(t, 'lowpass', e.r > 8 ? 520 : 750, .24, .9, X); m.osc(t, 'sine', 140, 55, .2, .4, X); if (e.big) boom(m, t, 100, .35, .5, X, 30); },
      grab(m, e, t, X) { boom(m, t, 105, .4, .75, X, 30); m.hiss(t, 'lowpass', 620, .4, 1, X); for (let i = 0; i < 7; i++) m.hiss(t + i * .045, 'bandpass', 620 + (i * 311) % 800, .05, .5, X); }, // it comes loose
      boom(m, e, t, X) { m.hiss(t, 'lowpass', 850, .45, .95, X); boom(m, t, 92, .5, .7, X, 27); for (let i = 0; i < 4; i++) m.hiss(t + .05 + i * .05, 'bandpass', 900 - i * 120, .05, .4, X); },
      dash(m, e, t, X) { m.hiss(t, 'lowpass', 480, .2, .7, X); boom(m, t, 95, .13, .35, X, 45); },
    } },
};

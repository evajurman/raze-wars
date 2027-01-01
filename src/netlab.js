// Online play on one machine: two complete copies of the fight that only know each other through a bad connection you can adjust. What you see is player 1's copy. Nothing leaves the computer.
import { Session, load, digest } from './rollback.js'; import { think, pace } from './cpu.js'; import { sin, cos } from './math.js';
export const NET = { ping:100, jitter:10, loss:2, delay:2 }; // there and back in ms, how much that varies, messages lost in a hundred, and how many frames your own presses wait
export class Link { // what a cable, a router and the wifi next door do to messages
  constructor(net, now, random = Math.random) { Object.assign(this, { net, now, random, cut:0 }); this.way = [[], []]; }
  send(to, text) { const { ping, jitter, loss } = this.net; if (this.now() < this.cut || this.random() * 100 < loss) return; this.way[to].push({ at:this.now() + ping / 2 + (this.random() - .5) * jitter, text }); }
  take(to) { const now = this.now(), due = this.way[to].filter(q => q.at <= now).sort((a, b) => a.at - b.at); this.way[to] = this.way[to].filter(q => q.at > now); return due.map(q => q.text); }
}
export class Brain { // the computer opponent at the other end. It thinks on a copy, because thinking leaves marks, and steers with a stick like anyone else
  constructor(seat) { this.seat = seat; this.rs = 1 + seat; this.ai = { t:0 }; }
  input(sim) {
    if (sim.phase !== 'fight' && sim.phase !== 'intro') return null; const s = this.copy ??= Object.create(Object.getPrototypeOf(sim)); load(s, { ...sim }); s.rs = this.rs; const me = s.f[this.seat]; me.ai = this.ai; const q = (sim.phase === 'fight' ? think : pace)(s, me); this.ai = me.ai; this.rs = s.rs; if (!q) return null;
    let x = q.x ?? 0, y = q.y ?? 0; if (q.world) { const [dx, dz] = q.world, a = me.basis ?? s.yaw, c = cos(a), n = sin(a), rx = n * dx - c * dz, ry = -c * dx - n * dz, m = Math.sqrt(rx * rx + ry * ry); x = m > .01 ? Math.round(rx / m) : 0; y = m > .01 ? Math.round(ry / m) : 0; } return { x, y, b:q.b ?? 0 };
  }
}
export class Lab {
  constructor(make, net, { random, late = 0 } = {}) { // late: how many frames after you the other side starts
    this.make = make; this.net = net; this.time = 0; this.n = 0; this.startB = late; const now = () => this.time; this.link = new Link(net, now, random);
    [this.a, this.b] = [0, 1].map(seat => new Session({ sim:make(), seat, now, delay:net.delay, send:t => this.link.send(1 - seat, t) })); this.cpu = [new Brain(0), new Brain(1)];
  }
  get sim() { return this.a.sim; }
  step(one, two) { // two: what player 2 presses, or nothing to let the computer play
    this.time += 1000 / 60; for (const [i, s] of [this.a, this.b].entries()) { s.delay = this.net.delay; for (const t of this.link.take(i)) s.receive(t); }
    if (this.n++ >= this.startB) this.b.step(two === undefined ? this.cpu[1].input(this.b.sim) : two); return this.a.step(one);
  }
  unplug(ms) { this.link.cut = this.time + ms; }
  spoil() { for (const s of [this.b.sim, ...this.b.saves.values()]) s.f[0].hp -= 1; } // their copy goes wrong on purpose, and its saves too, or the next rewind would mend it
  verify() { const s = this.make(), { log, sure, at, saves, sim } = this.a; for (const q of log) s.tick(structuredClone(q)); return digest(s) === digest(sure === at ? sim : saves.get(sure)); } // the agreed presses, played straight through with no rewinding at all
}

// Situations the debugger can jump straight into, and photograph. Each says where the fighters start, what gets pressed, and which frames to shoot.
import { Sim } from './sim.js';
const J = 1, K = 2, L = 4, S = 8;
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
  rubbleGather:{ at:[[2,0,2],[22,0,2]], in:[{ b:0, n:10 }, ...wait(150)], shots:[60, 110, 140], chars:[11, 0], prep:s => s.topple(s.towers.get('0,0'), 1, 0, 0) },
  rubbleThrow:{ at:[[-9,0,0],[9,0,0]], in:[...tap(K), ...wait(10), ...tap(K), ...wait(60)], shots:[6, 16, 24, 38, 50], chars:[11, 0], prep:s => { s.f[0].slab = 12; } },
  rubbleBlast:{ at:[[-6,0,0],[6,0,0]], in:[{ b:K, n:40 }, ...wait(60)], shots:[36, 52, 56, 64], chars:[11, 0], prep:s => { s.f[0].slab = 12; } },
  notches:{ at:[[-20,0,0],[26,0,0]], in:[{ b:0, n:20 }, { b:K, n:44 }, ...wait(160)], shots:[18, 66, 90, 115, 140, 170], chars:[6, 0], prep:s => { for (const t of [...s.towers.values()].filter(t => Math.hypot(t.x - 20, t.z) < 32).slice(0, 4)) s.notch(s.f[0], t); } },
  fangStand:{ at:[[-4,0,0],[4,0,0]], in:wait(30), shots:[20], chars:[5, 9] },
  wolfRun:{ at:[[-22,0,0],[20,0,0]], in:[{ x:1, y:0, b:0, n:40 }], shots:[12, 18, 24, 30], chars:[5, 0], prep:s => { s.f[0].wolf = 1; } },
  wolfBite:{ at:[[-4,0,0],[4,0,0]], in:rep(12, J), shots:[4, 8, 18, 22, 30, 36, 44, 50, 54, 62], chars:[5, 0], prep:s => { s.f[0].wolf = 1; } },
  wolfToss:{ at:[[-3,0,0],[3,0,0]], in:[...tap(J), ...wait(6), ...tap(8), ...wait(50)], shots:[14, 20, 26, 32], chars:[5, 0], prep:s => { s.f[0].wolf = 1; } },
  wolfPounce:{ at:[[-9,0,0],[9,0,0]], in:[...tap(K), ...wait(90)], shots:[5, 12, 24, 34, 46, 64], chars:[5, 0], prep:s => { s.f[0].wolf = 1; } },
  fangOrder:{ at:[[-3,0,0],[3,0,0]], in:[...tap(J), ...wait(6), ...tap(K), ...wait(6), ...tap(J), ...wait(6), ...tap(K), ...wait(60)], shots:[8, 22, 36, 50, 60], chars:[5, 0] },
  fangAxe:{ at:[[-3,0,0],[3,0,0]], in:[0, 1, 2, 3].flatMap(() => [...tap(K), ...wait(6)]).concat(wait(60)), shots:[10, 24, 38, 50, 58, 64], chars:[5, 0] },
  railRun:{ at:[[-30,0,0],[30,0,0]], in:[{ x:1, y:0, b:0, n:70 }], shots:[20, 36, 48, 60], chars:[9, 0] },
  railRoof:{ at:[[-4,0,12],[60,0,12]], in:[{ x:1, y:0, b:K, n:70 }, ...wait(20)], shots:[20, 32, 44, 60], chars:[9, 0], prep:s => { s.f[0].rush = 60; } },
  timberWalk:{ at:[[0,0,0],[20,0,2]], in:[{ x:0, y:1, b:K, n:100 }], shots:[20, 26, 32, 38, 60, 90], chars:[6, 0] },
  burstLow:{ at:[[-4,0,0],[4,0,0]], in:[{ b:K | 4, n:6 }, ...wait(30)], shots:[10, 20], chars:[11, 5], prep:s => { s.f[0].en = 22; } },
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
Object.assign(SCENES, Object.fromEntries(['Tempo', 'Fang', 'Timber', 'Echo', 'Vault', 'Rail', 'Dirge', 'Slab'].map((n, i) => ['finale' + n, { at:[[-8, 0, 0], [8, 0, 0]], in:[{ b:J | K | L, n:8 }, ...wait(420)], shots:[118, 132, 150, 165, 180, 195, 210, 225, 240, 255, 270, 281], sync:1, train:1, chars:[i + 4, i & 1] }])));
Object.assign(SCENES, Object.fromEntries(['Tempo', 'Fang', 'Timber', 'Echo', 'Vault', 'Rail', 'Dirge', 'Slab'].map((n, i) => ['drop' + n, { at:[[-8, 0, 0], [8, 0, 0]], in:[{ b:J | K | L, n:8 }, ...wait(200)], shots:[44, 56, 68, 92], sync:1, chars:[i + 4, 0] }])));
Object.assign(SCENES, Object.fromEntries(['Flare', 'Riot', 'Snare', 'Strobe', 'Tempo', 'Fang', 'Timber', 'Echo', 'Vault', 'Rail', 'Dirge', 'Slab'].map((n, i) => ['bury' + n, { ...SCENES.koCrater, chars:[(i + 1) % 2, i], shots:[128] }])));
Object.assign(SCENES, Object.fromEntries(['Tempo', 'Fang', 'Timber', 'Echo', 'Vault', 'Rail', 'Dirge', 'Slab'].map((n, i) => ['air' + n, { chars:[i + 4, 0], at:[[-4, 0, 0], [4, 0, 0]], in:[...tap(J), ...wait(9), ...tap(S), ...wait(14), ...tap(K), ...wait(130)], shots:[44, 54, 64, 74, 84, 98] }])));
Object.assign(SCENES, { dropClash:{ at:[[-12, 0, 0], [12, 0, 0]], in:[{ x:0, y:0, b:7, n:6 }, ...wait(260)], both:1, shots:[44, 90, 130, 172, 186, 200, 215, 240] } });
Object.assign(SCENES, Object.fromEntries([['TEMPO', 'spin'], ['FANG', 'howl'], ['TIMBER', 'chop'], ['ECHO', 'blink'], ['VAULT', 'dive'], ['RAIL', 'grind'], ['DIRGE', 'reap'], ['SLAB', 'rip']].flatMap(([n, h], i) => { const c = i + 4, lo = n.toLowerCase(), hold = [50, 30, 30, 50, 16, 60, 50, 24][i]; return [
  [lo, { chars:[c, 0], at:[[-5, 0, 0], [5, 0, 0]], in:[{ x:0, y:0, b:2, n:4 }, ...wait(14), { x:0, y:0, b:2, n:4 }, ...wait(14), { x:0, y:0, b:2, n:4 }, ...wait(50)], shots:[[12, 20, 34, 52], [20, 40, 62, 78], [24, 44, 68, 84], [12, 26, 40, 54], [14, 32, 50, 64], [24, 44, 68, 84], [20, 38, 58, 74], [20, 38, 58, 74]][i] }],
  [lo + 'Hold', { chars:[c, 0], at:[[-7, 0, 0], [7, 0, 0]], in:[{ x:0, y:0, b:2, n:hold }, ...wait(90)], shots:[[20, 34, 50, 62], [24, 34, 40, 62], [24, 36, 48, 70], [20, 36, 52, 76], [12, 26, 44, 54], [30, 50, 66, 74], [24, 46, 58, 70], [16, 24, 30, 50]][i] }]]; })));
// sorted into groups for the panel
const starts = p => Object.keys(SCENES).filter(k => k.startsWith(p) && k[p.length] === k[p.length]?.toUpperCase()), SETS = { 'Round-ending supers':starts('finale'), 'Supers':[...starts('drop'), 'super'], 'Air specials':starts('air'), 'Knocked out into the ground':starts('bury'), 'Weapons, tapped':['tempo', 'fang', 'timber', 'echo', 'vault', 'rail', 'dirge', 'slab'], 'Weapons, held':['tempoHold', 'fangHold', 'timberHold', 'echoHold', 'vaultHold', 'railHold', 'dirgeHold', 'slabHold'] }, used = new Set(Object.values(SETS).flat());
export const GROUPS = { 'The basics':Object.keys(SCENES).filter(k => !used.has(k)), ...SETS };
export function setup(name) { const c = SCENES[name], s = new Sim({ seed:5, p2:'dummy', chars:c.chars, partner:c.foe }); s.phase = 'fight'; put(s, ...c.at); c.prep?.(s); if (c.roofs) s.f.forEach(f => { const t = s.towerAt(f.x, f.z); f.y = t.h * 2.5; f.ground = true; }); if (c.sync) s.f[0].sync = 100; if (c.both) { s.p2 = 'human'; s.f.forEach(f => f.sync = 100); const t = s.tick.bind(s); s.tick = i => t([i[0], i[0]]); } s.train = !!c.train; if (c.hp) { s.f[1].hp = c.hp; s.p2 = 'human'; } if (c.pin) { const y = c.at[1][1], t = s.tick.bind(s); s.tick = i => { for (const f of s.f) if (['free', 'shoot', 'aimshot', 'rapid', 'hook'].includes(f.state)) { f.y = y; f.vy = 0; f.ground = false; } t(i); }; } return s; }

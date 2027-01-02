// Two looks. SOLID is normal play; WIRE is the impact flash on heavy hits.
export const SOLID = { bg:0x05070f, fog:.0088, wall:0x070b16, inner:0x2a1408, thin:0x1b3350, mid:0x4a86ad, hot:0xffa63d, ground:0x05080f, gline:0x1d3c58, bloom:.26 };
export const WIRE = { bg:0x000000, fog:.0065, wall:null, inner:null, thin:0x3c4146, mid:0xdfe6ea, hot:0xffffff, ground:0x000000, gline:0x6a7076, bloom:.24 };
export const FIGHTER = [{ body:0xd2bd8a, dark:0x8a6420, edge:0xe6cf96, glow:0xffb347, wire:0xffffff }, { body:0xe23a20, dark:0x7d1410, edge:0xff8a6c, glow:0xff3b22, wire:0xff7a1a },
  { body:0x9a5cf0, dark:0x3f1c86, edge:0xc9a4ff, glow:0xa75cff, wire:0xc58cff }, { body:0x26ad5a, dark:0x0f6a3c, edge:0x86f0b0, glow:0x3dff8a, wire:0x66ff9e }]; // gold, red, purple, green
// The second colour set, one per fighter. Each stays clear of the four colours above, so a mirror match reads at a glance.
export const ALT = [{ body:0x5fc4d8, dark:0x1a5a78, edge:0xa8ecf6, glow:0x35d6ff, wire:0x8cecff }, { body:0x2f5df0, dark:0x14247d, edge:0x8fabff, glow:0x2f6bff, wire:0x6d95ff },
  { body:0xf04a9a, dark:0x861c5c, edge:0xffa3d2, glow:0xff3f9f, wire:0xff86c4 }, { body:0xb9c6d2, dark:0x4b5a6b, edge:0xe8f2fa, glow:0xb4d4ee, wire:0xffffff }]; // ice, blue, pink, silver
// ---- the melee fighters, 4 to 11
const more = (list, l) => list.push(...l.map(([body, dark, edge, glow, wire]) => ({ body, dark, edge, glow, wire })));
more(FIGHTER, [[0xff7a6b, 0x8a2440, 0xffc0b0, 0xff6a78, 0xffb0a8], [0x4fb8a8, 0x12433f, 0xb4fff0, 0x38f0d0, 0xa8fff0], [0xc8662a, 0x4a2010, 0xffb882, 0xff7a2a, 0xffa860], [0x5a63e8, 0x1b1c5c, 0xbcc2ff, 0x6f7bff, 0xaab2ff], [0xc6e02e, 0x4c5a10, 0xf2ffa0, 0xd8ff3a, 0xf2ffa0], [0x2f9be8, 0x12436e, 0x86c8f8, 0x2f9dff, 0xb8e0ff], [0xcbb9d6, 0x3a1738, 0xb476c8, 0xe07bff, 0xf0c8ff], [0x8fa3b8, 0x2b3646, 0xd6e6f5, 0xffa63d, 0xffc880]]);
more(ALT, [[0x8f7bff, 0x33218a, 0xd2c8ff, 0x9a80ff, 0xc8b8ff], [0xd8344a, 0x5c0f22, 0xff9aa8, 0xff3f5c, 0xff8a9a], [0x5f9a4a, 0x22401a, 0xb4e6a0, 0x7ad85a, 0xa8f090], [0xffb02e, 0x7a4a08, 0xffe0a0, 0xffb830, 0xffd070], [0xf03fc8, 0x7a1464, 0xffaaf0, 0xff48d8, 0xff90ec], [0xf2c91e, 0x2a2410, 0xfff0a0, 0xffd830, 0xffe870], [0x8fd0a0, 0x1c4030, 0xd8ffe0, 0x7affa8, 0xb8ffd0], [0xd0a878, 0x4c3420, 0xffe4c0, 0xff7a3d, 0xffb090]]);
// The dark versions, one for each of the two colour sets: a black body that keeps your own colour on its edges. Arcade mode ends with one. alt 2 and 3.
const dim = (c, k) => (((c >> 16) * k | 0) << 16) + (((c >> 8 & 255) * k | 0) << 8) + ((c & 255) * k | 0), dark = l => l.map(q => ({ body:0x0d0b12, dark:0x050408, edge:q.glow, glow:q.glow, wire:0xffffff, aura:dim(q.glow, .55) }));
export const LOOKS = [FIGHTER, ALT, dark(FIGHTER), dark(ALT)].map(l => Object.assign([...l], { 12:l[5] })); // 12 is FANG's wolf, in the same colours
export const ROSTER = 12, look = f => LOOKS[f?.alt ?? 0][f?.c ?? 0], figureOf = f => f.wolf ? ROSTER * 4 + f.alt : f.c + f.alt * ROSTER, hex = n => '#' + n.toString(16).padStart(6, '0');
// In the code fighters are 0 to 11 (comments call the first four gold, red, purple, green). What players see is only this line.
export const nameOf = f => (f.alt > 1 ? 'DARK ' : '') + NAMES[f.c]; // the shadow at the end of an arcade run is DARK somebody
export const NAMES = ['FLARE', 'RIOT', 'SNARE', 'STROBE', 'TEMPO', 'FANG', 'TIMBER', 'ECHO', 'VAULT', 'RAIL', 'DIRGE', 'SLAB'];

// Every number that decides how the game feels. The debug panel (`) edits FEEL live and can save it to tuning.json.
// Time is in frames at 60fps. 150 BPM makes a sixteenth note exactly 6 frames, so timings here are multiples of 6.
export const S16 = 6, BEAT = 24, BAR = 96;
export const FEEL = {
  run:.42, accel:.09, airAccel:.03, jump:.8, gravity:.021, fallMax:.95, dash:1.25, dashFrames:12, kickOut:.8,
  hurlDrag:.991, towerDrag:.86, hurlRadius:3.4, towerDmg:32, craterDmg:36, splatSpeed:.75,
  lightStop:6, heavyStop:18, smashStop:8, damage:.66, comboScale:.9, variety:.24, spiceDmg:7, counterTime:34, energyRegen:.16, syncGive:.09, syncTake:.08, shieldDrain:.3, chaseCost:12,
  cancelCost:12, cancelRate:1, cancelFrames:8, // dash cancel: what it costs, plus this much for every frame of the swing it skips, and how long the dash is
  domeHits:4, domeNear:16, floorHits:4, floorNear:7, // how many hard landings in one place break through, and how close together they have to be
  flourish:180, // after a knockout: how long, in frames, you can keep hitting them before they drop
  tell:18, parry:8, parryGap:30, parryStag:26, lunge:6, lungeFrom:3.4, // tell: least warning, in frames, before a move that goes through a held shield lands. parry: how much of a dash toward them knocks a hit away, and how long since your last dash. lunge: extra startup on a quick opening hit from further away than this
  tenseFrom:380, tenseFull:120, tenseLight:1.2, tenseHeavy:.9, // below this much health hits freeze longer and the music drops out, up to this much extra
  camPitch:.62, camNear:40, camFar:94, camSpread:.95, flashFrames:14,
};
// What makes each fighter different. run/dash/jump: speed. punch and shot: damage of each kind. stag: how long a blocked puncher reels (frames). light: how far they get knocked. rec: recovery time. quick: string hits land on every sixteenth instead of every other.
export const STATS = [
  { run:1, dash:1, jump:1, punch:.85, shot:1.16, light:1, rec:1, dashes:2, regen:1, stag:30 },         // GOLD   lives by his shots. Shield: MIRROR stores blocked punches as charge
  { run:1, dash:1, jump:1, punch:1.32, shot:.76, light:1, rec:1, dashes:2, regen:1, stag:42 },        // RED    lives by his fists. Shield: IRON, the longest stagger
  { run:.9, dash:.95, jump:.96, punch:.97, shot:.9, light:.88, rec:1.1, dashes:2, regen:1, stag:30 }, // PURPLE grappler: a hook instead of bullets. Shield: CATCH, the counter is a throw
  { run:1.32, dash:1.18, jump:1.08, punch:1.04, shot:1.04, light:1.08, rec:.65, dashes:3, regen:1.15, stag:30, quick:1 }, // GREEN fast and light, rapid fire. Shield: SLIP, ends up behind you
];
// The super: a punch to catch them, a flurry, then one last blow. If that last blow would end the round it becomes the finale.
export const SUPER = { open:20, hit:31, hits:8, last:185 };
// Held shots. Each fighter has one: hold K, let go to fire. K after the third hit of a string fires the big version at once.
// The melee fighters (4 to 11). Their K is a weapon, so `shot` is how hard the weapon hits. Moves are in weapons.js.
STATS.push(
  { run:1.15, dash:1.1, jump:1.06, punch:.95, shot:1.1, light:1.05, rec:.85, dashes:3, regen:1.1, stag:30 },  // TEMPO   dancer: always moving, spins that knock shots away
  { run:1.06, dash:1.08, jump:1.06, punch:.95, shot:.95, light:1, rec:.9, dashes:2, regen:1.05, stag:34 },   // FANG    martial artist: hands and feet in any order, and a wolf while the energy lasts
  { run:.84, dash:.9, jump:.93, punch:.92, shot:.9, light:.84, rec:1.15, dashes:2, regen:1, stag:44 },   // TIMBER  axe: slow, armoured, marks buildings and brings them all down
  { run:1.28, dash:1.18, jump:1.08, punch:.91, shot:.91, light:1.08, rec:.72, dashes:3, regen:1.15, stag:28, quick:1 }, // ECHO daggers: fast, and hits again a beat later
  { run:1.08, dash:1.05, jump:1.12, punch:.88, shot:1.02, light:1, rec:.95, dashes:2, regen:1, stag:30 },   // VAULT   spear: longest poke, dives from above
  { run:1, dash:1.1, jump:1.1, punch:.95, shot:1, light:1.05, rec:.88, dashes:2, regen:1.05, stag:30 },      // RAIL    skater: speed is damage. These are multiplied by how fast he is going
  { run:.96, dash:.98, jump:1.02, punch:1.04, shot:1.12, light:1, rec:1, dashes:2, regen:1, stag:32 },          // DIRGE   scythe: drags you in, hits behind shields
  { run:.84, dash:.9, jump:.94, punch:1.05, shot:.94, light:.82, rec:1.12, dashes:2, regen:1, stag:44 });  // SLAB    fists, and the rubble of everything that breaks near him
// Your own shadow, at the end of arcade mode: the same fighter, a little faster and stronger
export const SHADOW = { run:1.12, dash:1.08, jump:1.04, punch:1.15, shot:1.15, rec:.9, regen:1.2 };
export const DARK = STATS.map(s => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v * (SHADOW[k] ?? 1)])));
export const HELD = {
  0:{ kind:'blast', full:48, speed:1.75, dmg:[22, 64], size:[.9, 2.5], hurl:[0, 2.3], cost:[4, 16], fin:{ size:3.3, dmg:62, hurl:2.7 } },
  1:{ kind:'missiles', full:48, per:6, max:8, speed:1.2, dmg:13, turn:.13, cost:2.5, fin:{ count:12, dmg:9, hurl:2.7 } },
  2:{ kind:'hook', full:30, speed:2.6, range:[36, 70], dmg:[14, 30], cost:[8, 18], reel:2.5, spin:30, throwDmg:46, hurl:2.6 }, // tap: yank them in. held: beats shields, then spins and throws
  3:{ kind:'rapid', every:3, speed:2, dmg:9, cost:2.2, fin:{ count:16, dmg:8, hurl:2.3 } },
};
// s/a/r: startup, active, recovery. reach: how far it magnets to the foe. cap: magnet speed. hurl: launch speed
export const MOVES = {
  l1:{ s:6, a:4, r:14, reach:15, cap:2.1, dmg:20, stun:46, next:'l2' },
  l2:{ s:6, a:4, r:14, reach:12, cap:2, dmg:20, stun:46, next:'l3' },
  l3:{ s:6, a:4, r:16, reach:12, cap:2, dmg:25, stun:52, next:'heavy' },
  launch:{ s:6, a:4, r:16, reach:12, cap:2, dmg:26, stun:58, lift:.95, next:'l1' },
  counter:{ s:6, a:5, r:18, reach:16, cap:3, dmg:30, stun:60, lift:.95, next:'l1' }, // J after blocking a punch
  heavy:{ s:12, a:4, r:22, reach:14, cap:1.6, dmg:55, hurl:1.9, aim:1 },
  smash:{ s:18, a:5, lock:6, hot:1, r:28, reach:20, cap:3, dmg:62, hurl:2.2, aim:1, breaks:1 }, // charged J+K; charge adds up to +70%
  redirect:{ s:2, a:4, r:20, reach:16, cap:3, dmg:44, hurl:2.3, aim:1, breaks:1 }, // lands after a chase
};

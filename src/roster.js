// One row per fighter, in the same order as NAMES. Every screen reads from here, so a fighter is described in exactly one place.
//   rate   out of 5, for the bars on character select
//   moves  [button, what it does] for character select            own    [name, keys, note] for the pause list. J K L Space JK JKL turn into the right buttons
//   hold   [name, keys] and counter: the lines the practice list needs    extra  one more practice line, if they have it
//   pose   how they stand on character select                      win    the pose they strike when picked
//   pit    [radius, depth] of the crater they land in              stand  [letter, x along it]: where they stand on their own name
//   face   [zoom, right, down]: how the roster photo is framed
const row = (rate, o) => ({ rate:{ punch:rate[0], weapon:rate[1], speed:rate[2], tough:rate[3] }, pose:'idle', win:'launchh', face:[24, .1, .2], counter:'block a punch, then J', ...o });
export const RATES = [['punch', 'Punch'], ['weapon', 'Weapon'], ['speed', 'Speed'], ['tough', 'Toughness']];
export const ROSTER = [
  /* 0 FLARE */ row([2, 5, 3, 3], { moves:[['Hold K', 'Charge blast'], ['Shield', 'Stores a punch, K fires it back']],
    own:[['Charge blast', 'hold K, let go'], ['Mirror shield', 'block a punch, then K', 'fires it back']], hold:['Held shot', 'hold K, let go: charge blast'], counter:'block a punch, then J, or K for a free blast',
    pose:'shoot', win:'charge', pit:[4.2, .75], stand:[0, 4], face:[19, 0, .2] }),
  /* 1 RIOT */ row([5, 2, 3, 3], { moves:[['Hold K', 'Missile spread'], ['Shield', 'They stagger longest']],
    own:[['Missile spread', 'hold K, let go'], ['Iron shield', 'block a punch', 'they stagger longest']], hold:['Held shot', 'hold K, let go: missile spread'],
    pit:[4.8, .95], stand:[1, 1.6], face:[26, 0, .35] }),
  /* 2 SNARE */ row([4, 3, 2, 5], { moves:[['Tap K', 'Hook'], ['Hold K', 'Grab that beats shields'], ['Shield', 'The counter is a throw']],
    own:[['Hook', 'tap K', 'then J J J'], ['Grab and throw', 'hold K, let go', 'beats shields'], ['Catch shield', 'block a punch, then J', 'throws them']], hold:['Grab and throw', 'hold K, let go. Beats shields'], extra:['Hook, then string', 'K, then J J J'], counter:'block a punch, then J to throw them',
    pose:'charge', win:'shoot', pit:[5.4, 1.15], stand:[0, 5.5], face:[26, .3, .35] }),
  /* 3 STROBE */ row([2, 3, 5, 2], { moves:[['Hold K', 'Rapid fire'], ['Shield', 'Slips behind them']],
    own:[['Rapid fire', 'hold K'], ['Slip shield', 'block a punch', 'puts you behind them']], hold:['Rapid fire', 'hold K'], counter:'block a punch, then J from behind them',
    pose:'rapid', win:'l2h', pit:[3.7, .6], stand:[1, 4.5], face:[22, 0, .15] }),
  /* 4 TEMPO */ row([2, 4, 5, 2], { moves:[['Tap K', 'Throw a fan. With both out, call them back'], ['Hold K', 'Rapid spin. Knocks shots away'], ['Shield', 'Slips aside']],
    own:[['Throw a fan', 'tap K', 'it comes back, and hits again'], ['Call them back', 'K K, then K', 'through whoever is in between'], ['Rapid spin', 'hold K', 'steer it, knocks shots away'], ['Side step shield', 'block a punch', 'slips aside']], hold:['Rapid spin', 'hold K, steer it'],
    pit:[3.8, .6], stand:[0, 4.5], face:[17, 0, .05] }),
  /* 5 FANG */ row([4, 4, 4, 2], { moves:[['J and K', 'Mix them in any order. The order picks the finish'], ['Hold K', 'Turn into a wolf until your energy runs out'], ['Wolf', 'K pounces. No shield, and hits hurt more']],
    own:[['Axe kick', 'K K K K', 'drives them into the ground'], ['Rising knee', 'J K J K', 'launches them'], ['Palm', 'K J K J', 'sends them furthest'], ['Wolf', 'hold K', 'faster and stronger, no shield. L turns you back early'], ['Pounce', 'K as a wolf', 'drag them with a direction']], hold:['Turn into a wolf', 'hold K'], extra:['Axe kick', 'K K K K'],
    win:'picked', pit:[4.1, .7], stand:[0, 4.5], face:[18, .05, .1] }),
  /* 6 TIMBER */ row([4, 5, 1, 5], { moves:[['Tap K', 'Chop. A hit marks the tower next to them'], ['Hold K', 'Walk to mark more. Let go and they all fall'], ['Shield', 'Marks a tower near you']],
    own:[['Chop', 'tap K', 'a hit marks the tower next to them, a miss the one next to you'], ['Timber', 'hold K, let go', 'marks towers as you walk, up to four. White ones can reach them'], ['Marking shield', 'block a punch', 'marks a tower near you']], hold:['Drop the marked towers', 'hold K, let go'],
    pit:[5.6, 1.2], stand:[0, 4.5], face:[22, .05, .2] }),
  /* 7 ECHO */ row([3, 3, 5, 1], { moves:[['Tap K', 'Quick slashes'], ['Hold K', 'Blink, leaving a copy. Keep holding for up to 4, they strike in turn'], ['Shield', 'Leaves an echo behind']],
    own:[['Quick slashes', 'tap K'], ['Echoes', 'hold K', 'each blink leaves a copy, up to 4. They strike in turn'], ['Echo shield', 'block a punch', 'leaves an echo behind']], hold:['Leave echoes', 'hold K, longer for more'],
    pit:[3.6, .55], stand:[0, 4.2], face:[17, -.05, .05] }),
  /* 8 VAULT */ row([2, 4, 4, 3], { moves:[['Tap K', 'Long thrust'], ['Hold K', 'Pole vault, then dive spear first'], ['Shield', 'Hops over them']],
    own:[['Long thrust', 'tap K'], ['Pole vault', 'hold K, let go', 'then dive spear first'], ['Hop shield', 'block a punch', 'hops over them']], hold:['Pole vault', 'hold K, let go'],
    pit:[4.1, .75], stand:[1, 5.2], face:[16, -.05, .08] }),
  /* 9 RAIL */ row([3, 4, 5, 2], { moves:[['Speed', 'Keep moving: the faster you go, the harder you hit'], ['Hold K', 'Grind up walls and over roofs'], ['Blocked', 'You lose all your speed']],
    own:[['Speed', 'keep moving', 'the faster you go, the harder you hit'], ['Blade kicks', 'tap K'], ['Grind', 'hold K + direction', 'goes up walls and over roofs, and hits whoever it reaches'], ['Running shield', 'block a punch', 'gives you speed']], hold:['Grind', 'hold K + direction'],
    win:'picked', pit:[4, .7], stand:[1, 3.4], face:[17, 0, .05] }),
  /* 10 DIRGE */ row([3, 4, 2, 3], { moves:[['Tap K', 'Hook them closer'], ['Hold K', 'Reap. The circle grows; let go to drag in anyone inside'], ['Shield', 'Drags them in']],
    own:[['Hook', 'tap K', 'pulls them closer'], ['Reap', 'hold K, let go', 'drags in anyone in the circle, shield or not, and steals super'], ['Drag shield', 'block a punch', 'drags them in']], hold:['Reap', 'hold K, let go. Beats shields'],
    pit:[4.4, .8], stand:[2, 3.6], face:[18, -.15, -.05] }),
  /* 11 SLAB */ row([5, 4, 1, 5], { moves:[['Rubble', 'Falling buildings leave it circling you'], ['Tap K', 'Throw a handful'], ['Hold K', 'Blast it all outward. With none, tear some loose'], ['Shield', 'They stagger longest']],
    own:[['Rubble', 'break buildings', 'up to twelve pieces circle you'], ['Throw a handful', 'tap K', 'a short way'], ['Rubble blast', 'hold K, let go', 'the more you carry, the further it reaches'], ['Tear some loose', 'hold K', 'when you have none'], ['Iron shield', 'block a punch', 'they stagger longest']], hold:['Rubble blast', 'hold K, let go'],
    pit:[6, 1.3], stand:[0, 5.5], face:[24, 0, .3] }),
];

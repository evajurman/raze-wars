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
  /* 5 SEVER */ row([2, 5, 3, 2], { moves:[['Tap K', 'One long cut'], ['Hold K', 'Draw cut. Dash through them, it lands a beat later'], ['Shield', 'Longest opening for a counter']],
    own:[['Long cut', 'tap K'], ['Draw cut', 'hold K, let go', 'dash through them, damage lands a beat later'], ['Patient shield', 'block a punch, then J', 'longest opening for a counter']], hold:['Draw cut', 'hold K, let go'],
    pit:[4.1, .7], stand:[0, 5.5], face:[15, .05, .12] }),
  /* 6 TIMBER */ row([4, 5, 1, 5], { moves:[['Tap K', 'Chop. Hits do not interrupt it'], ['Hold K', 'Fell a tower, aim it with a direction'], ['Shield', 'They stagger longest']],
    own:[['Chop', 'tap K', 'hits do not interrupt it'], ['Fell a tower', 'hold K + direction', 'aim where it falls'], ['Iron shield', 'block a punch', 'they stagger longest']], hold:['Fell a tower', 'hold K + direction'],
    pit:[5.6, 1.2], stand:[0, 4.5], face:[22, .05, .2] }),
  /* 7 ECHO */ row([3, 3, 5, 1], { moves:[['Tap K', 'Quick slashes'], ['Hold K', 'Blink, leaving a copy. Keep holding for up to 4, they strike in turn'], ['Shield', 'Leaves an echo behind']],
    own:[['Quick slashes', 'tap K'], ['Echoes', 'hold K', 'each blink leaves a copy, up to 4. They strike in turn'], ['Echo shield', 'block a punch', 'leaves an echo behind']], hold:['Leave echoes', 'hold K, longer for more'],
    pit:[3.6, .55], stand:[0, 4.2], face:[17, -.05, .05] }),
  /* 8 VAULT */ row([2, 4, 4, 3], { moves:[['Tap K', 'Long thrust'], ['Hold K', 'Pole vault, then dive spear first'], ['Shield', 'Hops over them']],
    own:[['Long thrust', 'tap K'], ['Pole vault', 'hold K, let go', 'then dive spear first'], ['Hop shield', 'block a punch', 'hops over them']], hold:['Pole vault', 'hold K, let go'],
    pit:[4.1, .75], stand:[1, 5.2], face:[16, -.05, .08] }),
  /* 9 WRECK */ row([3, 5, 1, 5], { moves:[['Tap K', 'Swing the ball through buildings'], ['Hold K', 'Wind up for reach, let go to throw'], ['Shield', 'They stagger longest']],
    own:[['Ball swing', 'tap K', 'goes through buildings'], ['Throw the ball', 'hold K, let go', 'wind up for reach'], ['Iron shield', 'block a punch', 'they stagger longest']], hold:['Throw the ball', 'hold K, let go'],
    pit:[5.6, 1.2], stand:[1, 3.6], face:[21, 0, .15] }),
  /* 10 DIRGE */ row([3, 4, 2, 3], { moves:[['Tap K', 'Hook them closer'], ['Hold K', 'Reap. The circle grows; let go to drag in anyone inside'], ['Shield', 'Drags them in']],
    own:[['Hook', 'tap K', 'pulls them closer'], ['Reap', 'hold K, let go', 'drags in anyone in the circle, shield or not, and steals super'], ['Drag shield', 'block a punch', 'drags them in']], hold:['Reap', 'hold K, let go. Beats shields'],
    pit:[4.4, .8], stand:[2, 3.6], face:[18, -.15, -.05] }),
  /* 11 SLAB */ row([5, 4, 1, 5], { moves:[['Tap K', 'Huge fists'], ['Hold K', 'Rip a piece out of a building near you'], ['With it', 'K swings it, hold K throws it'], ['Shield', 'They stagger longest']],
    own:[['Huge fists', 'tap K'], ['Rip out a piece', 'hold K', 'near a building'], ['Swing or throw it', 'K, or hold K', 'while you carry it'], ['Iron shield', 'block a punch', 'they stagger longest']], hold:['Rip out a piece', 'hold K near a building'],
    pit:[6, 1.3], stand:[0, 5.5], face:[24, 0, .3] }),
];

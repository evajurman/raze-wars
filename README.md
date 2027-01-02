# Raze Wars

A 3D arena fighter for the browser: twelve polygon fighters, a wireframe city you can knock down, and impacts that land on a 150 BPM beat. Everything you see and hear is made in code. The game uses no image, model or audio files.

![FANG's finishing super](docs/fang.png)

| | |
|---|---|
| ![Character select](docs/select.png) | ![A fighter goes through the floor](docs/buried.png) |
| ![Two supers meet](docs/clash.png) | ![The title screen](docs/title.png) |

## Play

**In your browser: https://evajurman.github.io/raze-wars/** (needs a keyboard or a controller)

To run it on your own machine, you need [Node](https://nodejs.org). There is nothing to install: three.js is in `vendor/`.

```
npm start
```

On Windows you can also double-click `play.bat`. The game runs at http://localhost:5190.

| | Keyboard | Controller (Xbox names) |
|---|---|---|
| Move and aim | W A S D | Left stick or d-pad |
| Attack | J | X |
| Weapon or shot, hold for the special | K | Y or B |
| Shield, or dash with a direction | L | RB or RT |
| Jump | Space | A |
| Super, when the bar is full | J K L | LT |

Xbox, PlayStation and Nintendo controllers work. Two people can play on one keyboard or with controllers. Player 2's keys are the arrows to move, comma to attack, period for the weapon, slash to shield and right Shift to jump.

Controls has a Remap button for the keyboard and one for controllers, each with a column for player 1 and player 2. When you connect a controller, the game asks which player it is for. Push left for player 1 or right for player 2. You can change it later on the controller's Remap page.

**A first combo:** J, Space, K. It launches them, then fires your special at full power wherever you point. The full list for your fighter is in the pause menu.

**Dash cancel:** after a punch or a weapon swing lands, L + direction dashes out of the rest of it while they are still reeling. Go past them, change sides, launch them again. Once a combo, for 12 energy plus one for every frame of the swing it skips, so slow weapons pay more. It also gets the melee fighters out of an air special before its last blow, and SNARE out of the swing before the throw, at the same price. After the last blow it skips the recovery: straight into a chase if they are flying, or a dash if shots are still hitting them. Finishers that send them flying cannot be cancelled: chase those.

### Defending

Attacks come in two kinds. Most can be blocked or parried. A few flash red first, and those go through a held shield.

- **Dash parry:** dash toward them (L + direction) just before a punch, a tapped weapon or a shot lands. It knocks that one hit away, they stagger, and you can attack straight out of it. It works if you have not dashed in the last half second, and never on a move that flashed.
- **Step aside:** when something flashes, dash to the side. You have about a third of a second. DIRGE and SNARE have one each, TIMBER's big chop is another, and everybody's smash does it too.
- **Shield:** hold L standing still, or keep holding L after a dash to slide into one. Raise it in the 9 frames before a hit for a perfect shield, which stops everything except SNARE's grab.
- **Burst:** K + L gets you out of a combo for 60 energy.

### Ring outs

The dome and the floor remember where people land. Four hard landings in one place break through, and whoever goes through loses the round, however much health they have left. Cracks get longer and brighter each time, and glow orange when the next one will do it. They last until the end of the round.

### After the knockout

A knockout does not end the combo. For up to three seconds you can keep hitting them, launch them, finish with a weapon, drive them into the ground or send them through the dome. Stop hitting and they drop.

### Tense endings

When a fighter low on health is hit, the hit freezes for longer, the camera leans in and the music stops dead until the next beat after the hit.

### Arcade

Pick a fighter and a difficulty, then beat six random rivals who get harder as you go. There is a bonus stage after every second fight:

- **City race:** reach the gate before time runs out. Broken walls block the streets, so you have to jump, and missiles fly in from the left and right to knock buildings down across them. Most clocks are on top of the walls and up on the roofs. No fighting.
- **Target break:** ten targets around the arena, in the same places every time.
- **The monolith:** taller than the dome, and shielded. Break the crystals around it (a line joins each one to the shield), then smash its bottom floor apart before the shield comes back. Everything above crashes down a floor. After the second floor it drops right through the street, and the crystal on top is in reach. It cannot fight back, but turrets around the edge fire in at you. Each one draws a red line to you first. When the line flashes it has stopped following you, so move or shield.

On Normal and Hard the last match is against a dark version of yourself, a little faster and stronger. If you lose, or run out of time, you can continue from the same place.

To jump straight to one, use the debugger (below).

### Exhibition

Two computer fighters against each other. Pick both, and set each one's level with Q and E (or click it). The health bars are hidden; H shows them.

- **1 Director** picks its own shots and cuts on the beat. **2 Fight** is what a player sees.
- **3 Orbit** turns around the two of them: drag, and zoom with the wheel. **4 Free** flies anywhere: W A S D, Q and E for down and up, drag to look, Shift for faster.
- C goes to the next camera. P pauses the fight, and the camera still moves, for pictures. On a controller the top button changes camera and the right stick turns it.

## Online play

Pick ONLINE on the title screen. One player makes a room and sends the code or the invite link, the other joins. While you wait you can break targets, with the code on screen; C copies the invite link. The two browsers then talk directly to each other, so each can see the other's internet address. Debug tools, pausing and changed feel numbers are off in an online match. If the two games ever stop matching, the match ends without a winner.

On your own machine it works straight away between two browser windows at http://localhost:5190. For the public site, the room server has to be put up once, on a free [Cloudflare](https://dash.cloudflare.com/sign-up) account:

1. In the `server` folder, run `npx wrangler login`, then `npx wrangler deploy`. It prints an address ending in `workers.dev`.
2. Put that address in `SIGNAL` at the top of `src/net.js` (this site's is already there), and publish the site.

`ORIGINS` in `server/wrangler.jsonc` lists the sites that may use it. Change it if the game moves.

Some networks refuse direct connections. A relay fixes that: make a TURN key under Realtime in the Cloudflare dashboard, then in `server` run `npx wrangler secret put TURN_KEY_ID` and `npx wrangler secret put TURN_KEY_TOKEN`. Never put the token in the game's own files. Cloudflare's free allowance is 1,000 GB a month; past that it costs money.

## Fighters

| | |
|---|---|
| FLARE | Charge blast, and a shield that stores punches and fires them back |
| RIOT | Missiles and heavy fists |
| SNARE | Grappling hook, grabs that beat shields |
| STROBE | Fast, rapid fire, slips behind you |
| TEMPO | Throws her fans and calls them back, rapid spin |
| FANG | Hands and feet in any order, and the order picks the finish. Hold K to turn into a wolf: faster, stronger, no shield, hurt more by every hit, until the energy runs out |
| TIMBER | Slow and armoured. Chops mark buildings, so does walking with the axe held up (hold K), and letting go brings them all down, one a beat |
| ECHO | Leaves up to four copies that strike in turn |
| VAULT | Longest poke, dives from above |
| RAIL | A skater. Speed is damage, a block takes all of it away, and holding K grinds up walls and over roofs |
| DIRGE | Small, hovering, enormous scythe. Drags you in and steals super |
| SLAB | Gathers the rubble of falling buildings, throws it by the handful or blasts it all outward |

## How it is built

| File | What it holds |
|---|---|
| `src/tune.js` | Feel, move and fighter numbers. Start here |
| `src/sim.js`, `src/weapons.js`, `src/specials.js` | The fight. No graphics and no hidden randomness, so replays are exact |
| `src/math.js` | The fight's own sin, cos and powers, so a fight comes out the same in every browser |
| `src/rollback.js`, `src/netlab.js` | Online play: guessing and rewinding, and a pretend bad connection to try it on |
| `src/net.js`, `src/online.js` | Connecting two browsers, and the online page: room codes, picking, rematches |
| `server/` | The small room server that introduces the two browsers, for Cloudflare. `npm start` has the same one built in |
| `src/cpu.js` | The computer opponent |
| `src/view.js`, `src/extras.js` | City, effects and cameras |
| `src/figure.js`, `src/cast-a.js`, `src/cast-b.js`, `src/cast-c.js`, `src/looks.js` | Bodies, poses and colours |
| `src/stages.js`, `src/stage-view.js` | The bonus stages: rules, then how they look |
| `src/cracks.js` | Cracks in the dome and the floor |
| `src/rig.js` | The cameras of exhibition mode |
| `src/opening.js`, `src/reel.js` | The opening before the title, and the list of moves it shows |
| `src/run.js`, `src/arcade.js`, `src/aura.js` | Arcade mode: who you meet and how hard they fight, its screens, and the dark aura |
| `src/shows.js`, `src/finale-a.js`, `src/finale-b.js`, `src/finale-c.js` | Finishing supers. The first four fighters' are in `sim.js` and `view.js` |
| `src/music.js`, `src/bands.js` | The track and sound effects. Each fighter has a band, and the track leans toward whoever is winning |
| `src/screens.js`, `src/roster.js`, `src/panel.js`, `src/hud.js` | Title, character select, victory, menus, and the words that describe each fighter |
| `src/input.js`, `src/settings.js` | Keyboard, controllers and player settings |
| `src/debug.js`, `debug.css`, `src/scenes.js` | The debugger, and the situations it can jump into |
| `src/bots.js` | Simple test players for the bonus stages |
| `tuning.json` | Saved sound mix and feel changes |

## Checks

- `npm test` checks each mechanic, several at a time. `npm test -- -q` shows only what failed.
- `npm run soak` plays computer against computer looking for crashes.
- `npm run matchups` plays every fighter against every other at all three levels and prints who beats whom, plus anything that went wrong. `node tools/matchups.mjs 60 hard` is more rounds of just one level.
- `npm run frames` measures every move: how long it takes to land, whether it flashes, and whether a shield, a perfect shield and a parry stop it. Add a name for one fighter: `node tools/frames.mjs fang`.
- `npm run stats` counts what happens in a round (shields, parries, bursts, supers) and where each fighter's damage comes from. `node tools/stats.mjs hard`.
- `node tools/identity.mjs` measures how alike the fighters play, and who is closest to whom.
- `npm run netplay` plays fights between two copies of the game over six connections, from perfect to hopeless, and checks that both sides and a plain run agree.
- `npm run stages` sends simple test players through every bonus stage, to see whether a lazy way through works.
- `node tools/trace.mjs dirge riot 5 normal` writes out one fight line by line. The last numbers of a problem from `matchups` go straight in here.

## Debug tools

Press the backtick key at any time, even on a menu.

- **Jump to:** pick both fighters and a difficulty, then go to any fight, bonus stage or screen. Below that: low health, a full super, a cracked dome, win or lose now.
- **Live:** what both fighters are doing, which buttons are down, and a list of recent moves with how many frames each took and whether it hit, was blocked or was parried.
- **Online:** play through a pretend bad connection with rollback. Set the ping, lost messages and input delay while you fight, and see how often it had to correct itself.
- **Feel:** every number that decides how the game feels, live.
- **Scenes:** staged situations, and photographs of all of them. **Replays:** watch, save and check a round.

Keys: P pause, N one frame, G slow, B hit boxes, U autoplay (the computer plays for you, in the bonus stages too).

A link can open straight into something: `http://localhost:5190/?go=race&c=strobe&tier=hard`. `go` is one of fight, dark, practice, versus, exhibition, online, race, targets, boss, opening, title, select, arcade, won, over, victory. `vs` picks the opponent, and `&debug` opens the panel. `?scene=finaleFang` opens a scene.

From the browser console: `dbg.go('boss', { c:'rail', tier:'easy' })`, `dbg.step(20)`, `dbg.skip(300)`, `dbg.auto = true`, `dbg.state()`, `dbg.log`, `await dbg.sheet()`, `dbg.verify()`.

## If it runs slowly

The game lowers its resolution by itself to stay at 60fps. On a laptop with two graphics chips, browsers often pick the slower one: in Windows, open Settings, System, Display, Graphics, add your browser, and choose High performance.

## Licence

MIT. three.js is included under its own MIT licence in `vendor/three/LICENSE`, and the Barlow typeface (used where Bahnschrift is not installed) under the Open Font License in `vendor/barlow/LICENSE`.

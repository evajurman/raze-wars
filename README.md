# Raze Wars

A 3D arena fighter for the browser: twelve polygon fighters, a wireframe city you can knock down, and impacts that land on a 150 BPM beat. Everything you see and hear is made in code. The game uses no image, model or audio files.

![SEVER's finishing super](docs/sever.png)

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

Xbox, PlayStation and Nintendo controllers work, and every fight button can be changed in Controls, Remap, separately for each player's controller. Two people can play on one keyboard or with controllers.

**A first combo:** J, Space, K. It launches them, then fires your special at full power wherever you point. The full list for your fighter is in the pause menu.

### Ring outs

The dome and the floor remember where people land. Four hard landings in one place break through, and whoever goes through loses the round, however much health they have left. Cracks get longer and brighter each time, and glow orange when the next one will do it. They last until the end of the round.

### Tense endings

When a fighter low on health is hit, the hit freezes for longer, the camera leans in and the music stops dead until the next beat after the hit. Turn it off in Settings.

### Arcade

Pick a fighter and a difficulty, then beat six random rivals who get harder as you go. There is a bonus stage after every second fight:

- **City race:** reach the gate before time runs out. Buildings come down across the street, and the clocks, on side streets and up on roofs, give you more time. No fighting.
- **Target break:** ten targets around the arena, in the same places every time.
- **The monolith:** break its glowing points while it shoots back. Each one drives it further into the ground, until the crystal on top is in reach.

On Normal and Hard the last match is against a dark version of yourself, a little faster and stronger. If you lose, or run out of time, you can continue from the same place.

To jump straight to one while testing: `?stage=race`, `?stage=targets` or `?stage=boss`, with `&c=0` to `11` for the fighter and `&tier=0` to `2` for the difficulty.

## Fighters

| | |
|---|---|
| FLARE | Charge blast, and a shield that stores punches and fires them back |
| RIOT | Missiles and heavy fists |
| SNARE | Grappling hook, grabs that beat shields |
| STROBE | Fast, rapid fire, slips behind you |
| TEMPO | Throws her fans and calls them back, rapid spin |
| SEVER | One long cut. The damage lands a beat later |
| TIMBER | Slow and armoured, fells buildings |
| ECHO | Leaves up to four copies that strike in turn |
| VAULT | Longest poke, dives from above |
| WRECK | Ball and chain, owns the space around him |
| DIRGE | Small, hovering, enormous scythe. Drags you in and steals super |
| SLAB | Tears pieces out of the city and throws them |

## How it is built

| File | What it holds |
|---|---|
| `src/tune.js` | Feel, move and fighter numbers. Start here |
| `src/sim.js`, `src/weapons.js` | The fight. No graphics and no hidden randomness, so replays are exact |
| `src/cpu.js` | The computer opponent |
| `src/view.js` | City, effects and cameras |
| `src/figure.js`, `src/cast-a.js`, `src/cast-b.js`, `src/looks.js` | Bodies, poses and colours |
| `src/stages.js`, `src/stage-view.js` | The bonus stages: rules, then how they look |
| `src/cracks.js` | Cracks in the dome and the floor |
| `src/run.js`, `src/arcade.js`, `src/aura.js` | Arcade mode: who you meet and how hard they fight, its screens, and the dark aura |
| `src/shows.js`, `src/finale-a.js`, `src/finale-b.js` | Finishing supers. The first four fighters' are in `sim.js` and `view.js` |
| `src/music.js`, `src/bands.js` | The track and sound effects. Each fighter has a band, and the track leans toward whoever is winning |
| `src/screens.js`, `src/roster.js`, `src/panel.js`, `src/hud.js` | Title, character select, victory, menus, and the words that describe each fighter |
| `src/input.js`, `src/settings.js` | Keyboard, controllers and player settings |
| `src/debug.js` | Debug panel and `window.dbg` |
| `tuning.json` | Saved sound mix and feel changes |

## Checks

- `npm test` checks each mechanic.
- `npm run soak` plays computer against computer looking for crashes.
- `npm run matchups` plays every fighter against every other at Normal and reports win rates. Add a level to try another: `node tools/matchups.mjs 60 2` is Hard, 0 is Easy.

## Debug tools

Press the backtick key for the panel: jump to any situation, live feel sliders, frame stepping, hit timing against the beat, replays and screenshots. `http://localhost:5190/?scene=finaleSever` opens straight into a scene.

From the browser console: `dbg.scene('crater')`, `dbg.step(20)`, `dbg.state()`, `await dbg.sheet()` (photographs every scene into `shots/`), `dbg.verify()`.

Press Y for the sound mixer: pitch and volume for every fighter. On your own machine changes save to `tuning.json`; on the website they stay in your browser.

## If it runs slowly

The game lowers its resolution by itself to stay at 60fps. On a laptop with two graphics chips, browsers often pick the slower one: in Windows, open Settings, System, Display, Graphics, add your browser, and choose High performance.

## Licence

MIT. three.js is included under its own MIT licence in `vendor/three/LICENSE`, and the Barlow typeface (used where Bahnschrift is not installed) under the Open Font License in `vendor/barlow/LICENSE`.

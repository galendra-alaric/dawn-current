# DAWN CURRENT — Coral Isles Medicine Run

[![make.fun competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/galendra-alaric/dawn-current/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/galendra-alaric/dawn-current/reward.svg)](https://make.fun)

A complete flight game built for the [make.fun](https://make.fun) best
flight game bounty. You are the dawn medicine pilot of a fictional coral
archipelago: fly a red-cross seaplane through **6 sorties**, **3 monsoon
bands**, **12 hangar refits** and **12 feats**, delivering the crate
before the cold chain breaks.

- **6 data-driven sorties** — First Light to Tern Cay, Crosswind at
  Saffron Shoal, The Lighthouse Run, Monsoon Band One, Push or Divert,
  and Cold Chain, Last Dawn — each with its own weather, crosswind,
  fuel load and cargo temperature limit
- **Three objective kinds**: thread glowing rings at altitude, release
  the medicine crate by parachute over a buoy raft (it drifts with the
  wind), and touch down slow on a lit water lane for a graded landing
  (S/A/B/C)
- **Three clocks per sortie**: fuel that follows your throttle, hull
  that bends on hard water skips and fast touchdowns, and the crate
  warming toward its limit — faster in monsoon bands and at altitude
- **12 refits, pick 1 of 3 in the hangar** between sorties: long-range
  tank, deep-freeze crate, reef wing tips, reinforced hull, three-blade
  prop, trim tabs, ring lens, steerable chute, lean mixture, dawn gyro,
  patch-up and lane flares — every one changes a real flight number
- **12 feats** checked against real flight numbers, a flight-recorder
  debrief graph (altitude + speed) after every sortie, and a campaign
  score with a saved best
- Chase view over recognisable terrain — coral islands with villages
  and palms, a rotating lighthouse beam, sun glitter on the sea, rain
  streaks and spray off the pontoons — with the seaplane in frame and
  lit instruments: altitude, speed and heading gauges, fuel/hull/cargo
  bars, throttle quadrant, compass strip and objective pips
- Keyboard (◀ ▶ bank, ▲ ▼ pitch, W/S throttle, SPACE drop, P pause,
  M mute) and mouse steering/clicking, procedural WebAudio engine and
  wind, no network requests, no external assets

## Play

Serve `game/` with any static HTTP server and open it in a desktop browser:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

`?demo=ring`, `?demo=storm`, `?demo=hangar` and `?demo=debrief` run the
real simulation under autopilot to the states in the screenshots.

## Layout

- `game/` — the game itself: `index.html`, `styles.css`, and ES modules
  in `game/src/` (`config.js` sorties/refits/feats, `world.js` seeded
  archipelago, `flight.js` flight model and scoring, `render.js`
  canvas scenery/instruments/screens, `audio.js` procedural sound,
  `main.js` loop/input/autopilot)
- `screenshots/` — renders of the game taken in a browser during real play
- `main.ts` — hands the entry in, writing `dossier.json` via
  `vendor/makefun-game.ts`

MIT licensed; see `LICENSE`.

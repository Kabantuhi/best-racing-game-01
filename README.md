# EMBER CIRCUIT

[![make.fun bounty](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![make.fun rank](https://make.fun/badge/best-racing-game-20261202-2000/Kabantuhi/best-racing-game-01/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![make.fun reward](https://make.fun/badge/best-racing-game-20261202-2000/Kabantuhi/best-racing-game-01/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A top-down circuit racer for the make.fun "Make the best racing game" bounty.

You are the orange wedge on the Dusk Ring — a dusk-lit circuit with a long
main straight, a fast right-hander, an S-curve across the top, and a tight
hairpin on the left. Three laps against four rivals (NOVA, VEX, PIP and
BRICK), each with its own silhouette, top speed and grip. Brake early for
the hairpin: the grass is slow and the wall bites. Drift with Space to
hold a slide through the S-curves and leave your marks on the asphalt.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with
`node serve.ts` and open http://localhost:8080).

- **↑ / W** accelerate · **↓ / S** brake / reverse · **← → / A D** steer
- **SPACE** handbrake drift · **R** restart race · **M** mute
- Mouse: click to start, click to race again

The race is 3 laps with sector gates, a live standings board, a speed
readout, and a results screen with total time, best lap and gaps.

## Files

- `game/src/config.js` — tuning, palette, the Dusk Ring control points
- `game/src/track.js` — the circuit loop, progress and curvature
- `game/src/car.js` — car physics (velocity-vector drift model)
- `game/src/ai.js` — the rival drivers (racing line + rubber band)
- `game/src/race.js` — race state, laps, positions, results
- `game/src/particles.js` — skid marks, smoke, sparks, confetti
- `game/src/render.js` — canvas drawing and the HUD
- `game/src/audio.js` — synthesised engine, skid and fanfare (Web Audio)
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — boot and game loop
- `main.ts` — the hand-in program (copies game/ + screenshots/, writes dossier.json)

All art is drawn in code and all sound is synthesised. No network requests,
no libraries, no copied assets. Original game, track, cars and names.

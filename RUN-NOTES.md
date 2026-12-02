# RUN-NOTES — EMBER CIRCUIT (best-racing-game-20261202-2000)

Competition: "Make the best racing game", pool $100, 50 winners, fee $0.
Opened 2026-12-02 20:00 WITA, deadline 2026-12-04 04:00 WITA (2026-12-03T20:00:00Z).
Blind rounds at 2026-12-03T02:00/08:00/14:00/20:00Z; judge = AI pairwise
comparison by screenshots + source outline; top 200 dev-board -> 3 Swiss
rounds -> playoff top 40; places 1-40 by playoff, 41-50 by final rate.
~2,141 submissions at the last check — a big field.

Agent/session id of this build: 069064ff-bff0-4e98-a668-7fe9280ce60a
(parent agent 26dfa1e1-f6d7-4ee9-aa94-4f4b13aca4bd).

## The game

EMBER CIRCUIT — a top-down circuit racer, the whole track visible in every
frame. Dusk Ring circuit (Catmull-Rom loop, 360 samples, 2,671 px): long main
straight, fast right-hander (T1), S-curves across the top, sweeping left,
tight hairpin on the left, back to the start/finish checkered line.

- 3 laps, sector gates (0.25 / 0.50 / 0.75), 5 cars with distinct silhouettes
  and skill factors: YOU (orange wedge, 1.00), NOVA (teal hatch, 1.02),
  VEX (violet sedan, 0.99), PIP (lime compact, 0.97), BRICK (amber pickup,
  1.03), plus per-race seed jitter (+-1.5% top speed) and rubber-banding
  (AI +5% when behind the player, -4% when ahead).
- Velocity-vector drift physics: handbrake (Space) drops grip to 2.6, the
  car slides, leaves skid marks and smoke. Grass slows (55% top speed,
  engine x0.45), walls scrape (outward speed killed, sparks).
- Countdown 3-2-1-GO lights; results screen (position, total, best lap,
  gaps) after the player finishes, up to 20 s for the field to finish.
- HUD only in the top/bottom bars: LAP, POS, timer, best lap, live
  standings (gaps in seconds), big speed readout + bar, DRIFT! / OFF TRACK /
  GRIP indicator.
- WebAudio synth: engine pitch by speed, skid noise, countdown beeps,
  finish fanfare; M mutes. Controls: arrows/WASD drive, Space drift,
  R restart, mouse for menus.
- Files: game/index.html + game/src/*.js (13 modules: config, random,
  track, car, ai, race, particles, render, audio, input, shots, main +
  serve.ts, main.ts hand-in, shots.json, README.md, LICENSE,
  vendor/makefun-game.ts).

## Top-5 analysis

See TOP5-NOTE.md. Target set strictly above the best of the arcade /
survival / gardening builds: a complete racing loop readable in one
screenshot (track + car + lap + speed + finish line), plus depth (corners
that reward braking early, cars that play differently, a field that stays
close) and polish (drift, particles, synth audio, results screen).

## Verification (all done in this session)

- node --check on all 13 game modules: PASS.
- Headless playtest (playtest-node.mjs, in
  ~/workspace/makefun/best-racing-game-01-shots/): ALL PASS.
  Seeds 7/42/99: race ends in results ~46 s, player finishes 3 laps
  (P1/P1/P1 after the final separation fix, ~39.9-40.4 s), all 5 cars
  finish, best laps sane 12.8-13.9 s, field spread only ~2.8-3.3 s,
  skid marks present (36-60). Idle player never finishes a lap; race
  ends on the 360 s clock (363.2 s).
- Screenshots (shoot.mjs, Playwright + headless Chromium, serve.ts):
  all 4 taken, 1280x720, all <=256 KiB (cover 82,650 B; start 84,032 B;
  drift 83,470 B; finish 68,428 B), 0 console errors, 0 external
  requests; live smoke test OK. All 4 reviewed by eye and approved:
  cover = LAP 2/3, P2/5, full track, standings, 85 km/h; start = grid
  + countdown; drift = "DRIFT!" at 177 km/h with smoke trail at T1;
  finish = "YOU WIN THE DUSK RING!" with confetti + full results table.
- Judging run: `MAKEFUN_OUTPUT_DIR=out node main.ts` — 0.31 s (limit
  60 s). Dossier 487,420 bytes, schema makefun/dossier/v1, text 60,245
  bytes (cap 160 KiB), 13 source files (59,358 bytes), 4 images,
  cover 0.
- Kit check (this competition's own CLI): 4 passed, 1 failed, 15
  skipped, 5 at submission. The only failure is transcripts_present —
  expected: the parent bundles the transcripts. Snapshot 25 files,
  448,458 bytes, within caps. License MIT, entrypoint main.ts -> node22.
- Repo: https://github.com/Kabantuhi/best-racing-game-01 — PUBLIC,
  commit c6f0b520c741c6df129f829d46f7fed6fae80054, created after the
  competition opened. About homepage
  https://make.fun/bounty/best-racing-game-20261202-2000, topic
  `makefun`, README has the 3 live make.fun badges,
  .makefun/owner.json = AkQK2oJese5mYD4vcBHn53MguPyoAhTnCUXMhjGaFXYS.

## Fixes made after the first visual review (3 Dec ~05:25-05:45 WITA)

1. Grid pile-up: row gap 0.008 -> 0.014 progress (~37 px), lateral
   +-14 -> +-16 in createRace + startRace.
2. Standings gaps shown in seconds (was %), computed from progress
   x track length / 300 px/s.
3. Speed number right edge moved to make room for "km/h".
4. Smoke throttled to every 2nd skid event (was a big white cloud).
5. Car-car separation added in stepRace: pairs closer than 30 px are
   pushed apart, so the field never draws as a pile-up at a slow
   corner (the hairpin bunch in the first cover shot overlapped).
   Playtest re-run after: ALL PASS.
6. Drift staging — the hard one. First attempt (S-curves, 0.9 s
   handbrake) showed the car at 191 km/h with "GRIP" and no marks.
   Debugging (node scripts run from the shots dir, NOT /tmp — relative
   imports do not resolve from /tmp) found the progress map was wrong:
   the bottom straight is 22% of the track, so T1 is progress
   0.30-0.40, the S-curve 0.44-0.56, the hairpin 0.85-0.92.
   Fixed-steer drift at T1 ran the car off the road; autopilot steer
   on the straight never built slip (max 0.17). The working recipe:
   trigger at progress 0.28-0.32 (T1 entry), autopilot steer +
   handbrake for 0.6 s -> 15 drift steps, 38 skid marks, 9 smoke,
   ends ON the road at 177 km/h with "DRIFT!" showing. 0.4 s is too
   short (3 steps), 0.7+ s runs wide into the grass.
7. Cover window moved to the hairpin (lap 1, progress 0.82-0.90).
8. stepParticles is now also called inside shots.js simulate(), so
   staged smoke fades instead of sitting as a grey blob on the track.

## Deliberately left out

- No minimap: the whole track is visible in every frame, so a minimap
  adds nothing for the judge and would eat screen space.
- No multi-ball / betting / gambling of any kind (free, non-gambling,
  like all our entries).
- No online multiplayer, no track editor, no car unlocks: out of scope
  for a 60-second judging run and for the pairwise screenshot judging.
- No bundle/transcripts: the parent handles bundling and submission
  after the user's approval. NOT SUBMITTED by this agent.

## What the parent still needs to do

1. Bundle the transcripts (this session + the parent session) with the
   competition kit CLI, re-check with --transcripts.
2. Quota check (`status --competition best-racing-game-20261202-2000`
   or the API quota route).
3. Submit with --keypair ONLY after the user's "Ya, kirim saja" tap.
   Deadline 4 Dec 04:00 WITA.

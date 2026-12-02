# TOP5-NOTE — best-racing-game-20261202-2000 (written 3 Dec 2026, ~05:15 WITA)

## What the leaderboard actually shows: NOTHING (blind rounds)

- 2,141 submissions at fetch time (API, 3 Dec ~05:10 WITA); rounds API:
  4 blind rounds at 2026-12-03T02:00/08:00/14:00/20:00Z, **0 judged**,
  board **hidden**, entries `[]`, scores not visible.
- Blind rounds hide every rank/score until results publish, so no top-5
  entry can be read: no repos, no screenshots, no rates. Any "top 5" claim
  from the public board would be invented.
- What CAN be known: the kit starter (= house game #2 of 4 fixed house
  games) and the judge's 5 sealed criteria (RULES.txt lines 39-44).

## The known baseline: the kit starter (house game #2)

- "Block Dodger": a paddle at the bottom dodges falling red blocks and
  collects gold coins. ~600 lines, 7 source files.
- It FAILS criterion 1 as a racing game outright: no track, no car, no lap
  counter, no speed readout, no finish line. It is a dodge game with a
  racing label. Its screenshots cannot show a complete racing game.
- Any real racing game beats it on criterion 1 alone — and the judge
  decides on the FIRST criterion where two entries differ.
- The first submission in the field (visible in the API list) is
  "APEX DRIFT RALLY — top-down circuit racer", so at least one real
  circuit racer is already in; the bar is a real racer, not the starter.

## The judge's 5 criteria (most important first)

1. Complete racing game, shown in screenshots: a track you can recognise
   from one screenshot, a car on it, a lap counter, a speed readout, and
   a finish line that means something. Not playable loses.
2. Fun and depth: corners that reward braking early, cars and tracks that
   play differently, and a field that stays close for a whole race.
3. Feel and polish: speed you can see in the frame, a drift or a scrape
   that reads without sound, and a start that feels like a start.
4. Look and originality: tracks with a shape you remember, cars told
   apart by silhouette, and an interface that stays off the road.
5. Structure: source split into files with one clear job each, named for
   what they do. (The judge sees the outline: file paths + first
   declarations. Names are most of what it sees of the code.)
- The judge sees the game MOSTLY through the screenshots (contact sheet:
  cover large on top, others small beneath; 1,536-token judge view, the
  sheet takes most of it). Screenshots decide; the source outline is short.

## TARGET (strictly above the starter, on every criterion)

Build "EMBER CIRCUIT": a real top-down circuit racer on a fixed whole-track
view — the entire circuit is visible in every frame, so the track shape is
recognisable from one screenshot.
- C1 (screenshots): cover shot shows, in ONE frame, the full Dusk Ring
  circuit (hairpin + S-curves + long straight), 5 cars on it, LAP 2/3,
  POS 3/5, a big speed readout, race timer, live standings, and the
  checkered start/finish line. Finish shot shows the results screen
  (position, total time, best lap) with confetti.
- C2 (depth): corners reward braking early (grip falls off past the
  cornering limit; late braking = wide + slow on the grass); 5 cars with
  different top speed / grip / acceleration so they play differently;
  rubber-banding keeps the field close for the whole 3-lap race;
  3 laps, sector gates, best-lap chase.
- C3 (feel): 3-2-1-GO light start; drift (handbrake) leaves skid marks
  and smoke; wall scrapes throw sparks; speed lines + particles make
  speed visible without sound; instant restart (R).
- C4 (look): dusk palette — violet sky grass, amber track lighting,
  red/white kerbs, checkered line; 5 cars told apart by silhouette
  (wedge / hatch / sedan / compact / pickup) and colour; HUD in top and
  bottom bars, never over the road; original name, track and fiction —
  no commercial-game copy.
- C5 (structure): ~13 source files, one job each, named for what they do
  (config, track, random, input, audio, car, ai, race, particles,
  render, shots, main).
- EXACT CHANGE THAT BEATS THE BASELINE: the starter has no racing at all;
  EMBER CIRCUIT implements a full 3-lap race (countdown, sectors, laps,
  positions, finish + results) on a memorable circuit with 5 distinct cars
  and a close field, and stages screenshots so every criterion-1 element
  is visible at a glance. Nothing in the starter is reused except the
  hand-in layout (main.ts/vendor pattern); the game code is written fresh
  in this session.

## Live facts (verified 3 Dec 2026 ~05:10 WITA)

- Deadline 4 Dec 2026 04:00 WITA (2026-12-03T20:00:00Z). Fee $0. Pot $100.
  Paid places 50: 1st $20, 2nd $11, 3rd $7, 4th $5, 5th $3, 6–14 $2,
  15–50 $1.
- submissionCount 2,141. submission_rule: Force_Last, max/day 10, max
  total 20, transcripts required, OSI license (MIT), repo created after opening.
- Kit: best-racing-game-20261202-2000-kit.tar.gz (17,254,495 bytes,
  sha256 4802b978939bf932f80a331ff9c0ea28d833e421c491a7d0f5ef75fb7f3d7197).
  Tarball sha256 does NOT match bundle_sha256 (761a23c9…) — expected: the
  bundle hash covers competition.yaml only; kit.json per-file check:
  **24/24 files ok**. Vendor makefun-game.ts sha256
  dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129
  (same as the accepted arcade + survival builds).
- Program: main.ts (Node 22, stdlib only), runs twice, ≤10 s per run,
  1 CPU / 1024 MB. Game ≤48 MiB / ≤993 files, index.html ≤1 MiB,
  dossier ≤1.5 MiB, screenshots 3–4, each ≤256 KiB, long side ≤1280,
  short side ≥480. Dossier source text cap 160 KiB.
- Final heat: top 200 dev-board entrants → 3 Swiss rounds → playoff top 40.
  Places 1–40 by playoff, 41–50 by final rate. Ties: playoff head-to-head,
  then earlier receipt. Blind round cutoffs 02:00/08:00/14:00/20:00Z.

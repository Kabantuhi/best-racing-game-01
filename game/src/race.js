// The race itself: the state machine (title → countdown → racing → results),
// laps through sector gates, positions from total progress, the race clock,
// and the results table. No drawing and no browser in here.

import { COUNTDOWN, LAPS, RACE_TIMEOUT, STEP } from './config.js';
import { createCar, stepCar } from './car.js';
import { driveAI } from './ai.js';
import { mulberry32 } from './random.js';

export const SCREEN_TITLE = 0;
export const SCREEN_COUNTDOWN = 1;
export const SCREEN_RACE = 2;
export const SCREEN_RESULTS = 3;

const SECTOR_MARKS = [0.25, 0.5, 0.75];

/** The five cars: the player plus four rivals, each with its own silhouette. */
export const FIELD_CARS = [
  { name: 'YOU', color: '#ff7a1a', silhouette: 'wedge', topSpeedFactor: 1.0, gripFactor: 1.0, accelFactor: 1.0, lineOffset: 0 },
  { name: 'NOVA', color: '#19b5c9', silhouette: 'hatch', topSpeedFactor: 1.02, gripFactor: 0.99, accelFactor: 0.99, lineOffset: -14 },
  { name: 'VEX', color: '#8b5cf6', silhouette: 'sedan', topSpeedFactor: 0.99, gripFactor: 1.02, accelFactor: 1.0, lineOffset: 12 },
  { name: 'PIP', color: '#a3e635', silhouette: 'compact', topSpeedFactor: 0.97, gripFactor: 1.04, accelFactor: 1.03, lineOffset: -6 },
  { name: 'BRICK', color: '#fbbf24', silhouette: 'pickup', topSpeedFactor: 1.03, gripFactor: 0.96, accelFactor: 0.97, lineOffset: 16 },
];

export function createRace(track, seed) {
  const start = track.pointAt(0);
  const jitter = mulberry32(seed);
  const cars = FIELD_CARS.map((spec, i) => {
    // Grid: two columns behind the line, player at the back of the front row.
    const row = Math.floor(i / 2);
    const col = i % 2;
    const back = track.pointAt(1 - 0.008 - row * 0.014);
    const side = col === 0 ? -16 : 16;
    const x = back.x + -Math.sin(back.angle) * side;
    const y = back.y + Math.cos(back.angle) * side;
    // Rivals vary a little race to race, so no two grids drive alike.
    const varied = i === 0 ? spec : {
      ...spec,
      topSpeedFactor: spec.topSpeedFactor * (0.985 + jitter() * 0.03),
      gripFactor: spec.gripFactor * (0.99 + jitter() * 0.02),
    };
    return createCar({ ...varied, id: i, x, y, angle: back.angle });
  });
  const race = {
    track,
    seed,
    cars,
    player: cars[0],
    screen: SCREEN_TITLE,
    countdown: 0,
    time: 0,
    lap: 1,
    message: '',
    messageTime: 0,
    wrongWay: false,
    results: null,
    best: null,
    /** Events the caller reacts to (sound, particles): { type, car }. */
    events: [],
  };
  for (const car of cars) placeOnTrack(race, car);
  return race;
}

function placeOnTrack(race, car) {
  const near = race.track.nearest(car.x, car.y, 0);
  car.progress = near.progress;
  car.lateral = near.lateral;
  car.hint = near.index;
  car.totalProgress = near.progress >= 0.99 ? near.progress - 1 : near.progress;
  car.totalProgress = Math.max(0, car.totalProgress);
}

/** Sector gates: 0.25 / 0.5 / 0.75, then the line. Returns true on a lap. */
function crossSector(car, progress) {
  for (let s = 0; s < 3; s += 1) {
    if (car.sectors === s && progress >= SECTOR_MARKS[s] && progress < SECTOR_MARKS[s] + 0.1) {
      car.sectors = s + 1;
    }
  }
  if (car.sectors === 3 && progress < 0.02) {
    car.sectors = 0;
    return true;
  }
  return false;
}

function finishCar(race, car) {
  car.finishTime = race.time;
}

export function startRace(race) {
  for (const car of race.cars) {
    car.lap = 0;
    car.sectors = 0;
    car.lapStart = 0;
    car.lastLap = null;
    car.bestLap = null;
    car.finishTime = null;
    car.vx = 0;
    car.vy = 0;
    car.totalProgress = 0;
  }
  // Re-grid the cars behind the line.
  const start = race.track.pointAt(0);
  race.cars.forEach((car, i) => {
    const row = Math.floor(i / 2);
    const col = i % 2;
    const back = race.track.pointAt(1 - 0.008 - row * 0.014);
    const side = col === 0 ? -16 : 16;
    car.x = back.x + -Math.sin(back.angle) * side;
    car.y = back.y + Math.cos(back.angle) * side;
    car.angle = back.angle;
    placeOnTrack(race, car);
    car.totalProgress = -0.008 - row * 0.014;
  });
  race.screen = SCREEN_COUNTDOWN;
  race.countdown = COUNTDOWN;
  race.time = 0;
  race.lap = 1;
  race.results = null;
  race.message = '';
  race.messageTime = 0;
  race.finishWait = undefined;
  race.wrongWay = false;
  race._prevPlayerProgress = undefined;
  race.events.length = 0;
}

export function positions(race) {
  return [...race.cars].sort((a, b) => {
    if (a.finishTime !== null && b.finishTime !== null) return a.finishTime - b.finishTime;
    if (a.finishTime !== null) return -1;
    if (b.finishTime !== null) return 1;
    return b.totalProgress - a.totalProgress;
  });
}

export function playerPosition(race) {
  return positions(race).indexOf(race.player) + 1;
}

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.--';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

/**
 * One fixed step of the race. `input` is the player's input; `auto` drives
 * the player with the AI instead (staging, playtests). Returns nothing; the
 * caller reads race.events, race.screen and the cars.
 */
export function stepRace(race, input, auto) {
  race.events.length = 0;
  if (race.screen === SCREEN_COUNTDOWN) {
    race.countdown -= STEP;
    const lights = Math.ceil(race.countdown);
    if (race.countdown <= 0) {
      race.screen = SCREEN_RACE;
      race.events.push({ type: 'go' });
    } else if (lights !== Math.ceil(race.countdown + STEP)) {
      race.events.push({ type: 'beep', light: lights });
    }
    return;
  }
  if (race.screen !== SCREEN_RACE) return;

  race.time += STEP;
  const player = race.player;
  const playerInput = auto ? driveAI(player, race.track, race.cars, player.totalProgress) : input;

  for (const car of race.cars) {
    const near = race.track.nearest(car.x, car.y, car.hint);
    const prevProgress = car.progress;
    car.progress = near.progress;
    car.lateral = near.lateral;
    car.hint = near.index;
    const drive = car === player ? playerInput : driveAI(car, race.track, race.cars, player.totalProgress);
    const flags = stepCar(car, STEP, drive, near);
    if (flags.skid) race.events.push({ type: 'skid', car });
    if (flags.scrape) race.events.push({ type: 'scrape', car });

    // Progress can only grow forward along the loop; a wrap from ~1 to ~0
    // is the start line, not a loss.
    let delta = car.progress - prevProgress;
    if (delta < -0.5) delta += 1;
    if (delta > 0.5) delta -= 1;
    car.totalProgress += delta;

    if (car.finishTime === null) {
      if (crossSector(car, car.progress)) {
        car.lap += 1;
        car.lastLap = race.time - car.lapStart;
        car.lapStart = race.time;
        if (car.bestLap === null || car.lastLap < car.bestLap) car.bestLap = car.lastLap;
        if (car === player) {
          race.lap = car.lap + 1;
          race.events.push({ type: 'lap', lap: car.lap });
          if (car.lap + 1 === LAPS) {
            race.message = 'FINAL LAP';
            race.messageTime = 3;
          }
        }
        if (car.lap >= LAPS) finishCar(race, car);
      }
    }
  }

  // Cars are solid: push apart any pair that overlaps, so the field never
  // draws as a pile-up at a slow corner.
  for (let i = 0; i < race.cars.length; i += 1) {
    for (let j = i + 1; j < race.cars.length; j += 1) {
      const a = race.cars[i];
      const b = race.cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 30) {
        const push = (30 - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }

  // Wrong way: the player's total progress is falling.
  const p = player;
  if (p.totalProgress < (race._prevPlayerProgress ?? p.totalProgress) - 0.0004) {
    if (!race.wrongWay) race.events.push({ type: 'wrongway' });
    race.wrongWay = true;
  } else if (p.totalProgress > (race._prevPlayerProgress ?? 0)) {
    race.wrongWay = false;
  }
  race._prevPlayerProgress = p.totalProgress;

  if (race.messageTime > 0) race.messageTime -= STEP;

  // The race ends when the player finishes and the field has had a moment
  // to cross too (up to 20 s), or when the clock runs out.
  if (player.finishTime !== null && race.finishWait === undefined) {
    race.finishWait = 20;
    race.message = 'FINISHED!';
    race.messageTime = 999;
  }
  if (player.finishTime !== null) race.finishWait -= STEP;
  const allDone = race.cars.every((c) => c.finishTime !== null);
  if ((player.finishTime !== null && (allDone || race.finishWait <= 0)) || race.time >= RACE_TIMEOUT) {
    race.message = '';
    race.screen = SCREEN_RESULTS;
    const order = positions(race);
    race.results = order.map((car, i) => ({
      position: i + 1,
      name: car.name,
      color: car.color,
      total: car.finishTime,
      best: car.bestLap,
      gap: i === 0 ? null : car.finishTime !== null && order[0].finishTime !== null ? car.finishTime - order[0].finishTime : null,
    }));
    race.events.push({ type: 'finish' });
  }
}

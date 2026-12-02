// The screenshot scenes behind ?shot=start|cover|drift|finish. Each one
// plays the real rules forward from a fresh race for a fixed amount of
// racing, steered by the same AI autopilot that drives the rivals, so the
// frame is what a real race looks like and the same seed always gives the
// same frame.

import { STEP } from './config.js';
import { SCREEN_COUNTDOWN, SCREEN_RACE, SCREEN_RESULTS, startRace, stepRace } from './race.js';
import { applyRaceEvents, stepParticles } from './particles.js';
import { driveAI } from './ai.js';

/** Step the race forward with the autopilot driving every car. */
function simulate(race, particles, random, seconds, until) {
  const steps = Math.ceil(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepRace(race, null, true);
    applyRaceEvents(race, particles, random);
    stepParticles(particles, STEP);
    if (until && until(race)) break;
    if (race.screen === SCREEN_RESULTS) break;
  }
}

/**
 * Set `race` to the named scene and return the screen to draw over it.
 * `particles` is filled with the scene's marks (skids, smoke, confetti).
 */
export function stageShot(name, race, particles, random) {
  if (name === 'start') {
    startRace(race);
    simulate(race, particles, random, 2.9);
    return { screen: SCREEN_COUNTDOWN };
  }
  if (name === 'drift') {
    startRace(race);
    // Turn 1 (progress ~0.30) is the one sustained right-hander: enter it,
    // then hold the handbrake with the autopilot's steering for 0.6 s, so
    // the car slides with skid marks and smoke and stays on the road.
    simulate(race, particles, random, 60, (r) => r.screen === SCREEN_RACE && r.player.lap === 0 && r.player.progress > 0.28 && r.player.progress < 0.32);
    for (let i = 0; i < 0.6 / STEP; i += 1) {
      const drive = driveAI(race.player, race.track, race.cars, race.player.totalProgress);
      stepRace(race, { throttle: 0.9, brake: 0, steer: drive.steer, handbrake: true }, false);
      applyRaceEvents(race, particles, random);
    }
    return { screen: SCREEN_RACE };
  }
  if (name === 'finish') {
    startRace(race);
    simulate(race, particles, random, 300, (r) => r.screen === SCREEN_RESULTS);
    // Let the confetti fall into view before the frame is taken.
    for (let i = 0; i < 20; i += 1) stepParticles(particles, 0.1);
    return { screen: SCREEN_RESULTS };
  }
  // Default: cover — mid-race, lap 2, the field bunched at the hairpin
  // (progress ~0.85).
  startRace(race);
  simulate(race, particles, random, 120, (r) => r.screen === SCREEN_RACE && r.player.lap === 1 && r.player.progress > 0.82 && r.player.progress < 0.9);
  return { screen: SCREEN_RACE };
}

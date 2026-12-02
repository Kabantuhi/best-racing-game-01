// The AI driver: pure pursuit of a point ahead on the racing line, with a
// target speed set by how sharply the road bends ahead, a per-car skill
// factor, and a rubber band that keeps the field close for a whole race.
// It drives the same cars the player drives, through the same physics.

import { CAR } from './config.js';

/**
 * Drive `car` for one step. `track` is the built track, `cars` the whole
 * field (for avoidance), `playerProgress` the player's total progress for
 * the rubber band. Returns the input { throttle, brake, steer, handbrake }.
 */
export function driveAI(car, track, cars, playerProgress) {
  const speed = car.speed;
  const lookahead = 0.015 + speed * 0.000055;
  const target = track.pointAt(car.progress + lookahead);
  // The racing line breathes slowly, so cars do not all sit on one line.
  const wobble = Math.sin(car.totalProgress * 40 + car.id * 2.1) * 8;
  const tx = target.x + -Math.sin(target.angle) * (car.lineOffset + wobble);
  const ty = target.y + Math.cos(target.angle) * (car.lineOffset + wobble);
  const dx = tx - car.x;
  const dy = ty - car.y;
  const want = Math.atan2(dy, dx);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Target speed from the bend ahead: tight corner, slow down early.
  const bend = Math.abs(track.curvatureAhead(car.progress, 0.035));
  const cornerSpeed = bend > 0.0004 ? Math.sqrt(1500 / Math.max(bend, 0.0004)) : CAR.topSpeed;
  let targetSpeed = Math.min(CAR.topSpeed * car.topSpeedFactor, cornerSpeed);
  // Rubber band: behind the player, a little faster; ahead, a little slower.
  const gap = playerProgress - car.totalProgress;
  if (gap > 0.02) targetSpeed *= 1.05;
  else if (gap < -0.02) targetSpeed *= 0.96;

  // Lift for a car directly ahead, so the field does not pile up.
  let lift = false;
  for (const other of cars) {
    if (other === car || other.finishTime !== null) continue;
    const gapAhead = other.totalProgress - car.totalProgress;
    if (gapAhead > 0 && gapAhead < 0.004) {
      const ox = other.x - car.x;
      const oy = other.y - car.y;
      if (ox * ox + oy * oy < 55 * 55) lift = true;
    }
  }

  const throttle = !lift && speed < targetSpeed ? 1 : 0;
  const brake = speed > targetSpeed * 1.12 ? 1 : 0;
  return { throttle, brake, steer, handbrake: false };
}

/** The staging autopilot: the same driver, with the player's car skill. */
export function drivePlayerAuto(car, track, cars) {
  return driveAI(car, track, cars, car.totalProgress);
}

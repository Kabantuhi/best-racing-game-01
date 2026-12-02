// One racing car: a velocity-vector arcade model. The heading is where the
// nose points; the velocity is where the car actually goes. Grip pulls the
// velocity toward the heading — hard with the handbrake held, so the car
// drifts: nose turned, tail sliding, skid marks behind. No drawing, no
// browser in here; render.js draws what this computes.

import { CAR, GRASS, KMH } from './config.js';

export function createCar(spec) {
  return {
    id: spec.id,
    name: spec.name,
    color: spec.color,
    silhouette: spec.silhouette,
    x: spec.x,
    y: spec.y,
    angle: spec.angle,
    vx: 0,
    vy: 0,
    /** Top speed factor (1 = the player's car). */
    topSpeedFactor: spec.topSpeedFactor ?? 1,
    /** Grip factor (1 = the player's car). */
    gripFactor: spec.gripFactor ?? 1,
    /** Acceleration factor (1 = the player's car). */
    accelFactor: spec.accelFactor ?? 1,
    /** Lateral offset from the racing line, for the AI. */
    lineOffset: spec.lineOffset ?? 0,
    progress: 0,
    lateral: 0,
    lap: 0,
    totalProgress: 0,
    sectors: 0,
    lapStart: 0,
    lastLap: null,
    bestLap: null,
    finishTime: null,
    offTrack: false,
    scraping: false,
    drifting: false,
    speed: 0,
    kmh: 0,
    slip: 0,
    hint: 0,
  };
}

/**
 * One fixed step. `input` is { throttle 0..1, brake 0..1, steer -1..1,
 * handbrake bool }. `near` is the track.nearest() result for this car.
 * Returns flags: { skid, scrape } for particles and sound.
 */
export function stepCar(car, dt, input, near) {
  const onGrass = Math.abs(near.lateral) > 34 - 8;
  const wall = Math.abs(near.lateral) > 34 + 6;
  car.offTrack = onGrass;
  car.scraping = false;

  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const forwardSpeed = car.vx * fx + car.vy * fy;

  // Engine and brake along the nose.
  const engine = CAR.accel * car.accelFactor * (onGrass ? GRASS.engine : 1) * input.throttle;
  let accel = engine;
  if (input.brake > 0) {
    if (forwardSpeed > 5) accel -= CAR.brake * input.brake;
    else accel -= CAR.accel * 0.5 * input.brake; // reverse
  }
  const top = CAR.topSpeed * car.topSpeedFactor * (onGrass ? 0.55 : 1);
  if (forwardSpeed > top && accel > 0) accel = 0;
  if (forwardSpeed < -CAR.reverseMax && accel < 0) accel = 0;
  car.vx += fx * accel * dt;
  car.vy += fy * accel * dt;

  // Steering: the nose turns faster the faster the car goes (up to a point),
  // and faster still with the handbrake — that is the drift.
  const speedAbs = Math.hypot(car.vx, car.vy);
  const steerAuthority = Math.min(1, speedAbs / 170);
  const turn = input.steer * CAR.turnRate * steerAuthority * (input.handbrake ? CAR.driftTurn : 1);
  car.angle += turn * dt;

  // Grip: pull the velocity toward the nose direction.
  const grip = CAR.grip * car.gripFactor * (onGrass ? GRASS.grip : 1) * (input.handbrake ? CAR.driftGrip / CAR.grip : 1);
  const k = Math.min(1, grip * dt);
  const nfx = Math.cos(car.angle);
  const nfy = Math.sin(car.angle);
  const newForward = car.vx * nfx + car.vy * nfy;
  car.vx += (nfx * newForward - car.vx) * k;
  car.vy += (nfy * newForward - car.vy) * k;

  // Drag: air drag grows with speed, grass adds more.
  const drag = 0.12 + (onGrass ? GRASS.drag : 0) + 0.00045 * speedAbs;
  car.vx *= Math.max(0, 1 - drag * dt);
  car.vy *= Math.max(0, 1 - drag * dt);

  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Wall: push back inside the road and kill the outward speed, with sparks.
  if (wall) {
    const side = Math.sign(near.lateral) || 1;
    const nx = -Math.sin(near.angle) * side;
    const ny = Math.cos(near.angle) * side;
    const outward = car.vx * nx + car.vy * ny;
    if (outward > 0) {
      car.vx -= nx * outward * 1.4;
      car.vy -= ny * outward * 1.4;
      car.scraping = true;
    }
    const push = Math.abs(near.lateral) - (34 + 6);
    car.x -= nx * push;
    car.y -= ny * push;
  }

  const vAngle = Math.atan2(car.vy, car.vx);
  const slip = speedAbs > 150 ? Math.abs(((vAngle - car.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI) : 0;
  car.slip = slip;
  car.drifting = slip > 0.28 && speedAbs > 170;
  car.speed = speedAbs;
  car.kmh = Math.round(speedAbs * KMH);

  return { skid: car.drifting, scrape: car.scraping };
}

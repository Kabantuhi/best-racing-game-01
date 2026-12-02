// Particles and marks: skid streaks that stay on the asphalt, smoke puffs
// that rise and fade, sparks off a wall scrape, and confetti at the finish.
// Pure data in, pure data out; render.js draws them.

export function createParticles() {
  return { skids: [], smoke: [], sparks: [], confetti: [] };
}

const MAX_SKIDS = 500;

export function addSkid(particles, x, y, angle) {
  const list = particles.skids;
  list.push({ x, y, angle, life: 1 });
  if (list.length > MAX_SKIDS) list.splice(0, list.length - MAX_SKIDS);
}

export function addSmoke(particles, x, y, random) {
  particles.smoke.push({ x, y, vx: (random() - 0.5) * 30, vy: -20 - random() * 25, r: 5 + random() * 6, life: 1 });
  if (particles.smoke.length > 120) particles.smoke.splice(0, particles.smoke.length - 120);
}

export function addSparks(particles, x, y, random) {
  for (let i = 0; i < 6; i += 1) {
    particles.sparks.push({ x, y, vx: (random() - 0.5) * 260, vy: (random() - 0.5) * 260, life: 1 });
  }
  if (particles.sparks.length > 160) particles.sparks.splice(0, particles.sparks.length - 160);
}

export function addConfetti(particles, random) {
  for (let i = 0; i < 160; i += 1) {
    particles.confetti.push({
      x: 120 + random() * 1040,
      y: -10 - random() * 120,
      vx: (random() - 0.5) * 40,
      vy: 60 + random() * 90,
      color: ['#ff7a1a', '#19b5c9', '#8b5cf6', '#a3e635', '#fbbf24'][i % 5],
      size: 4 + random() * 5,
      spin: random() * 6,
      life: 1,
    });
  }
}

export function stepParticles(particles, dt) {  for (const s of particles.skids) s.life = Math.max(0, s.life - dt * 0.02);
  for (const s of particles.smoke) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.r += dt * 14;
    s.life -= dt * 1.4;
  }
  particles.smoke = particles.smoke.filter((s) => s.life > 0);
  for (const s of particles.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 1 - 3 * dt;
    s.vy *= 1 - 3 * dt;
    s.life -= dt * 2.2;
  }
  particles.sparks = particles.sparks.filter((s) => s.life > 0);
  for (const c of particles.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.spin += dt * 6;
    if (c.y > 730) c.y = -10;
  }
}

/**
 * Turn a step's race events into particles: skid streaks at the rear wheels
 * of a drifting car, smoke with them, sparks off a wall scrape, confetti
 * at the finish. The live loop and the screenshot staging both call this
 * after every stepRace, so a staged frame carries the same marks a real
 * race leaves.
 */
export function applyRaceEvents(race, particles, random) {
  for (const event of race.events) {
    if (event.type === 'skid' && event.car) {
      const car = event.car;
      const rx = car.x - Math.cos(car.angle) * 12;
      const ry = car.y - Math.sin(car.angle) * 12;
      const px = -Math.sin(car.angle);
      const py = Math.cos(car.angle);
      addSkid(particles, rx + px * 8, ry + py * 8, car.angle);
      addSkid(particles, rx - px * 8, ry - py * 8, car.angle);
      // One puff every other step: a trail, not a cloud.
      particles._smokeTick = (particles._smokeTick || 0) + 1;
      if (particles._smokeTick % 2 === 0) addSmoke(particles, rx, ry, random);
    } else if (event.type === 'scrape' && event.car) {
      addSparks(particles, event.car.x, event.car.y, random);
    } else if (event.type === 'finish') {
      addConfetti(particles, random);
    }
  }
}

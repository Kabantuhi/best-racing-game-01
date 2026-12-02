// EMBER CIRCUIT — boot and game loop. A fixed 1/60 s simulation step, a
// canvas scaled to the window, and the screens: title, countdown, race,
// results. With ?shot=start|cover|drift|finish it stages one scene from a
// seed and renders it once, for the screenshots.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { buildTrack } from './track.js';
import { mulberry32 } from './random.js';
import { createRace, SCREEN_COUNTDOWN, SCREEN_RACE, SCREEN_RESULTS, SCREEN_TITLE, formatTime, playerPosition, startRace, stepRace } from './race.js';
import { createParticles, applyRaceEvents, stepParticles } from './particles.js';
import { attachInput, createInput, pressedMute, pressedRestart, readDrive } from './input.js';
import { beepCount, beepGo, createAudio, fanfare, resumeAudio, setEngine, setSkid, toggleMute } from './audio.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7') >>> 0;
const shotName = params.get('shot');
const random = mulberry32(seed);

const track = buildTrack();
const race = createRace(track, seed);
const particles = createParticles();
const input = createInput();
const audio = createAudio();
attachInput(input, canvas);

try {
  const saved = JSON.parse(window.localStorage.getItem(BEST_KEY) || 'null');
  if (saved && typeof saved.position === 'number') race.best = saved;
} catch {
  // No saved best: fine.
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
}
window.addEventListener('resize', resize);
resize();

function saveBest() {
  if (!race.results) return;
  const mine = race.results.find((r) => r.name === 'YOU');
  if (!mine) return;
  const best = { position: mine.position, total: mine.total, best: mine.best };
  if (!race.best || mine.position < race.best.position || (mine.position === race.best.position && mine.total < race.best.total)) {
    race.best = best;
    try {
      window.localStorage.setItem(BEST_KEY, JSON.stringify(best));
    } catch {
      // Storage unavailable: fine.
    }
  }
}

function handleEvents() {
  for (const event of race.events) {
    if (event.type === 'beep') beepCount(audio);
    else if (event.type === 'go') beepGo(audio);
    else if (event.type === 'finish') {
      fanfare(audio);
      saveBest();
    }
  }
  applyRaceEvents(race, particles, random);
}

function updateStatus() {
  if (!statusEl) return;
  if (race.screen === SCREEN_TITLE) statusEl.textContent = 'EMBER CIRCUIT. Press Space or click to race. 3 laps, 5 cars.';
  else if (race.screen === SCREEN_COUNTDOWN) statusEl.textContent = 'Get ready. The lights are counting down.';
  else if (race.screen === SCREEN_RACE) statusEl.textContent = `Racing. Lap ${Math.min(3, race.lap)} of 3. Position ${playerPosition(race)} of 5. Speed ${race.player.kmh} kilometres per hour.`;
  else statusEl.textContent = `Race over. You finished position ${race.results?.find((r) => r.name === 'YOU')?.position ?? '?'} of 5. Press R to race again.`;
}

if (shotName) {
  // Screenshot mode: stage the scene, draw it once, signal the runner.
  stageShot(shotName, race, particles, random);
  render(ctx, race, particles);
  updateStatus();
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;
  let statusTimer = 0;
  let restartLatch = false;
  let muteLatch = false;

  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += elapsed;

    if (input.confirm) {
      resumeAudio(audio);
      if (race.screen === SCREEN_TITLE) startRace(race);
      else if (race.screen === SCREEN_RESULTS) startRace(race);
      input.confirm = false;
    }
    if (pressedRestart(input)) {
      if (!restartLatch) {
        startRace(race);
        restartLatch = true;
      }
    } else {
      restartLatch = false;
    }
    if (pressedMute(input)) {
      if (!muteLatch) {
        toggleMute(audio);
        muteLatch = true;
      }
    } else {
      muteLatch = false;
    }

    while (accumulator >= STEP) {
      accumulator -= STEP;
      const drive = readDrive(input);
      stepRace(race, drive, false);
      handleEvents();
      stepParticles(particles, STEP);
    }

    setEngine(audio, race.player.speed / 470, race.screen === SCREEN_RACE);
    setSkid(audio, race.player.drifting && race.screen === SCREEN_RACE);

    statusTimer += elapsed;
    if (statusTimer > 0.5) {
      statusTimer = 0;
      updateStatus();
    }
    render(ctx, race, particles);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export { race, formatTime };

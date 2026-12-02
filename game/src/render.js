// Everything drawn on the canvas: the dusk circuit, the cars, the particles
// and the HUD. The HUD lives in the top and bottom bars, never over the road,
// so the whole track stays visible and readable in one screenshot.

import { FIELD, FONT, LAPS, PALETTE } from './config.js';
import { SCREEN_COUNTDOWN, SCREEN_RACE, SCREEN_RESULTS, SCREEN_TITLE, formatTime, playerPosition, positions } from './race.js';
import { mulberry32 } from './random.js';

let scenery = null;

function buildScenery(track) {
  const random = mulberry32(20261203);
  const trees = [];
  for (let i = 0; i < 260; i += 1) {
    const x = 20 + random() * (FIELD.width - 40);
    const y = 70 + random() * (FIELD.height - 90);
    const near = track.nearest(x, y, 0);
    if (near.distance > 64) trees.push({ x, y, r: 7 + random() * 9, shade: random() });
  }
  const dots = [];
  for (let i = 0; i < 500; i += 1) {
    dots.push({ x: random() * FIELD.width, y: random() * FIELD.height, a: 0.05 + random() * 0.08 });
  }
  return { trees, dots };
}

function sceneryFor(track) {
  if (!scenery || scenery.track !== track) scenery = { track, ...buildScenery(track) };
  return scenery;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTrack(ctx, track) {
  const pts = track.points;
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  };

  // Run-off gravel outside the fast corners.
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = PALETTE.runOff;
  ctx.lineWidth = track.halfWidth * 2 + 26;
  trace();
  ctx.stroke();
  // White edge, then asphalt over it.
  ctx.strokeStyle = PALETTE.asphaltEdge;
  ctx.lineWidth = track.halfWidth * 2 + 5;
  trace();
  ctx.stroke();
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.lineWidth = track.halfWidth * 2;
  trace();
  ctx.stroke();
  // Dashed centre line.
  ctx.setLineDash([16, 24]);
  ctx.strokeStyle = 'rgba(245, 215, 110, 0.45)';
  ctx.lineWidth = 3;
  trace();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Kerbs: red/white blocks on the outside of the sharp corners.
  for (let i = 0; i < track.count; i += 8) {
    const c = track.curvature[i];
    if (Math.abs(c) < 0.0011) continue;
    const p = pts[i];
    const q = pts[(i + 1) % track.count];
    const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const side = c > 0 ? 1 : -1;
    const ex = p[0] + -Math.sin(angle) * side * (track.halfWidth + 3);
    const ey = p[1] + Math.cos(angle) * side * (track.halfWidth + 3);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(angle);
    ctx.fillStyle = (i / 8) % 2 === 0 ? PALETTE.kerbRed : PALETTE.kerbWhite;
    ctx.fillRect(-7, -4, 14, 8);
    ctx.restore();
  }

  // Checkered start/finish line at progress 0.
  const start = track.pointAt(0);
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(start.angle);
  const cols = 8;
  const rows = 2;
  const w = (track.halfWidth * 2) / cols;
  for (let r = 0; r < rows; r += 1) {
    for (let col = 0; col < cols; col += 1) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#111111' : '#f2f2f2';
      ctx.fillRect(-track.halfWidth + col * w, -5 + r * 5, w, 5);
    }
  }
  ctx.restore();

  // Sector flags at 1/4, 1/2, 3/4.
  for (const mark of [0.25, 0.5, 0.75]) {
    const at = track.pointAt(mark);
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(at.angle);
    ctx.fillStyle = '#f4f6f8';
    ctx.fillRect(-1, -track.halfWidth, 2, track.halfWidth * 2);
    ctx.restore();
  }
}

function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  const L = 30;
  const W = 16;
  // Wheels.
  ctx.fillStyle = '#101216';
  ctx.fillRect(-L / 2 + 2, -W / 2 - 3, 8, 4);
  ctx.fillRect(-L / 2 + 2, W / 2 - 1, 8, 4);
  ctx.fillRect(L / 2 - 10, -W / 2 - 3, 8, 4);
  ctx.fillRect(L / 2 - 10, W / 2 - 1, 8, 4);
  // Body by silhouette.
  ctx.fillStyle = car.color;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (car.silhouette === 'wedge') {
    ctx.moveTo(L / 2, 0);
    ctx.lineTo(L / 2 - 8, -W / 2);
    ctx.lineTo(-L / 2 + 2, -W / 2 + 2);
    ctx.lineTo(-L / 2 + 2, W / 2 - 2);
    ctx.lineTo(L / 2 - 8, W / 2);
  } else if (car.silhouette === 'sedan') {
    roundRect(ctx, -L / 2 - 3, -W / 2, L + 6, W, 6);
  } else if (car.silhouette === 'compact') {
    roundRect(ctx, -L / 2 + 3, -W / 2, L - 6, W, 7);
  } else if (car.silhouette === 'pickup') {
    roundRect(ctx, -L / 2, -W / 2, L - 8, W, 3);
    ctx.moveTo(L / 2 - 8, -W / 2);
    ctx.lineTo(L / 2, -W / 2 + 3);
    ctx.lineTo(L / 2, W / 2 - 3);
    ctx.lineTo(L / 2 - 8, W / 2);
  } else {
    // hatch
    roundRect(ctx, -L / 2, -W / 2, L, W, 8);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Windshield + roof number.
  ctx.fillStyle = 'rgba(16, 20, 28, 0.85)';
  ctx.fillRect(-2, -W / 2 + 3, 7, W - 6);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(car.id + 1), -L / 2 + 8, 0);
  // Headlights.
  ctx.fillStyle = '#fff8c9';
  ctx.fillRect(L / 2 - 2, -W / 2 + 2, 2, 3);
  ctx.fillRect(L / 2 - 2, W / 2 - 5, 2, 3);
  ctx.restore();
}

function drawParticles(ctx, particles) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const s of particles.skids) {
    ctx.strokeStyle = `rgba(10, 10, 12, ${0.5 * s.life})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.x - Math.cos(s.angle) * 6, s.y - Math.sin(s.angle) * 6);
    ctx.lineTo(s.x + Math.cos(s.angle) * 6, s.y + Math.sin(s.angle) * 6);
    ctx.stroke();
  }
  for (const s of particles.smoke) {
    ctx.fillStyle = `rgba(220, 220, 225, ${0.35 * s.life})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of particles.sparks) {
    ctx.fillStyle = `rgba(255, 200, 60, ${s.life})`;
    ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
  }
  for (const c of particles.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.spin);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
  ctx.restore();
}

function drawHud(ctx, race) {
  const player = race.player;
  const pos = playerPosition(race);
  const lap = Math.min(LAPS, Math.max(1, race.lap));

  // Top bar.
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.width, 52);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 52, FIELD.width, 2);
  ctx.fillStyle = PALETTE.text;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText(`LAP ${lap}/${LAPS}`, 16, 27);
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px ' + FONT;
  ctx.fillText('EMBER CIRCUIT · DUSK RING', FIELD.width / 2, 20);
  ctx.font = '15px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`TIME ${formatTime(race.time)}   BEST ${formatTime(player.bestLap)}`, FIELD.width / 2, 41);
  ctx.textAlign = 'right';
  ctx.fillStyle = pos === 1 ? PALETTE.gold : PALETTE.text;
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText(`P${pos}/5`, FIELD.width - 16, 27);

  // Standings, bottom-left.
  const order = positions(race);
  ctx.fillStyle = 'rgba(23, 26, 33, 0.88)';
  roundRect(ctx, 12, FIELD.height - 148, 208, 136, 8);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('STANDINGS', 24, FIELD.height - 130);
  order.forEach((car, i) => {
    const y = FIELD.height - 106 + i * 22;
    ctx.fillStyle = car.color;
    ctx.fillRect(24, y - 6, 12, 12);
    ctx.fillStyle = car.id === 0 ? '#ffffff' : '#dfe4ea';
    ctx.font = (car.id === 0 ? 'bold ' : '') + '14px ' + FONT;
    // Gap to the leader in seconds, estimated from track distance at ~300 px/s.
    const gap = car.finishTime !== null
      ? formatTime(car.finishTime)
      : i === 0 ? '—' : `+${((order[0].totalProgress - car.totalProgress) * race.track.total / 300).toFixed(1)}s`;
    ctx.fillText(`${i + 1}  ${car.name}`, 44, y);
    ctx.textAlign = 'right';
    ctx.fillText(gap, 208, y);
    ctx.textAlign = 'left';
  });

  // Speed, bottom-right.
  ctx.fillStyle = 'rgba(23, 26, 33, 0.88)';
  roundRect(ctx, FIELD.width - 220, FIELD.height - 92, 208, 80, 8);
  ctx.fill();
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 40px ' + FONT;
  ctx.fillText(String(player.kmh), FIELD.width - 66, FIELD.height - 58);
  ctx.font = '14px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('km/h', FIELD.width - 24, FIELD.height - 58);
  ctx.fillStyle = '#2c313d';
  ctx.fillRect(FIELD.width - 204, FIELD.height - 28, 176, 8);
  ctx.fillStyle = player.drifting ? '#ff9a3d' : '#19b5c9';
  ctx.fillRect(FIELD.width - 204, FIELD.height - 28, 176 * Math.min(1, player.speed / 470), 8);
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px ' + FONT;
  ctx.fillStyle = player.drifting ? '#ff9a3d' : PALETTE.muted;
  ctx.fillText(player.drifting ? 'DRIFT!' : player.offTrack ? 'OFF TRACK' : 'GRIP', FIELD.width - 204, FIELD.height - 40);

  // Centre messages.
  if (race.screen === SCREEN_COUNTDOWN) {
    const lights = Math.ceil(race.countdown);
    const litCount = Math.max(0, Math.min(3, 4 - lights));
    const cx = FIELD.width / 2;
    const cy = 300;
    for (let i = 0; i < 3; i += 1) {
      const lit = i < litCount;
      ctx.beginPath();
      ctx.arc(cx - 56 + i * 56, cy, 24, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#ff3b30' : '#3a2020';
      ctx.fill();
      ctx.strokeStyle = '#0c0e12';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('GET READY', cx, cy + 56);
  }
  if (race.message && race.messageTime > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 30px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(race.message, FIELD.width / 2, 130);
  }
  if (race.wrongWay) {
    ctx.fillStyle = '#ff3b30';
    ctx.font = 'bold 26px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('⚠ WRONG WAY — TURN AROUND', FIELD.width / 2, 170);
  }
}

function drawTitle(ctx, race) {
  ctx.fillStyle = 'rgba(12, 10, 24, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px ' + FONT;
  ctx.fillText('EMBER CIRCUIT', FIELD.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '22px ' + FONT;
  ctx.fillText('Dusk Ring · 3 laps · 5 cars · one winner', FIELD.width / 2, 292);
  ctx.font = '17px ' + FONT;
  ctx.fillStyle = '#dfe4ea';
  ctx.fillText('↑ / W accelerate    ↓ / S brake    ← → steer    SPACE drift', FIELD.width / 2, 350);
  ctx.fillText('Brake early for the hairpin — the grass is slow and the wall bites.', FIELD.width / 2, 378);
  if (race.best) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 18px ' + FONT;
    ctx.fillText(`Best result: P${race.best.position}/5 — ${formatTime(race.best.total)} (best lap ${formatTime(race.best.best)})`, FIELD.width / 2, 420);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText('Press SPACE or click to race', FIELD.width / 2, 480);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '14px ' + FONT;
  ctx.fillText('M mute · R restart', FIELD.width / 2, 512);
}

function drawResults(ctx, race) {
  ctx.fillStyle = 'rgba(12, 10, 24, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const results = race.results || [];
  const mine = results.find((r) => r.name === 'YOU');
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 44px ' + FONT;
  ctx.fillText(mine && mine.position === 1 ? '🏆 YOU WIN THE DUSK RING!' : `RACE OVER — YOU FINISHED P${mine ? mine.position : '?'}/5`, FIELD.width / 2, 130);
  const panelX = FIELD.width / 2 - 260;
  const panelY = 170;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, panelX, panelY, 520, 40 + results.length * 34 + 30, 10);
  ctx.fill();
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText('POS', panelX + 24, panelY + 26);
  ctx.fillText('DRIVER', panelX + 90, panelY + 26);
  ctx.fillText('TOTAL', panelX + 250, panelY + 26);
  ctx.fillText('BEST LAP', panelX + 350, panelY + 26);
  ctx.fillText('GAP', panelX + 460, panelY + 26);
  results.forEach((r, i) => {
    const y = panelY + 26 + (i + 1) * 34;
    ctx.fillStyle = r.name === 'YOU' ? '#ffffff' : '#dfe4ea';
    ctx.font = (r.name === 'YOU' ? 'bold ' : '') + '16px ' + FONT;
    ctx.fillText(String(r.position), panelX + 24, y);
    ctx.fillStyle = r.color;
    ctx.fillRect(panelX + 66, y - 7, 12, 12);
    ctx.fillStyle = r.name === 'YOU' ? '#ffffff' : '#dfe4ea';
    ctx.fillText(r.name, panelX + 90, y);
    ctx.fillText(formatTime(r.total), panelX + 250, y);
    ctx.fillText(formatTime(r.best), panelX + 350, y);
    ctx.fillText(r.gap === null ? '—' : `+${r.gap.toFixed(2)}`, panelX + 460, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px ' + FONT;
  ctx.fillText('Press R or click to race again', FIELD.width / 2, panelY + 40 + results.length * 34 + 44);
}

export function render(ctx, race, particles) {
  const track = race.track;
  const sc = sceneryFor(track);
  // Grass with mow stripes.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (let y = 52; y < FIELD.height; y += 64) {
    ctx.fillStyle = (y / 64) % 2 === 0 ? PALETTE.grassDark : PALETTE.grassLight;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(0, y, FIELD.width, 32);
  }
  ctx.globalAlpha = 1;
  for (const d of sc.dots) {
    ctx.fillStyle = `rgba(0,0,0,${d.a})`;
    ctx.fillRect(d.x, d.y, 2, 2);
  }
  // Grandstand along the main straight.
  ctx.fillStyle = '#232733';
  roundRect(ctx, 340, 668, 560, 44, 6);
  ctx.fill();
  ctx.fillStyle = '#3a4152';
  for (let x = 356; x < 880; x += 18) ctx.fillRect(x, 678, 10, 8);
  for (let x = 356; x < 880; x += 18) ctx.fillRect(x, 692, 10, 8);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 12px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('MAIN GRANDSTAND', 620, 664);
  // Trees.
  for (const t of sc.trees) {
    ctx.fillStyle = t.shade > 0.5 ? '#1f4d24' : '#2a6b31';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.25, t.y - t.r * 0.25, t.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTrack(ctx, track);
  drawParticles(ctx, particles);

  // Player ring so the eye finds your car at once.
  if (race.screen !== SCREEN_TITLE) {
    const p = race.player;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const car of race.cars) drawCar(ctx, car);

  // Speed lines at high speed, near the frame edges.
  const p = race.player;
  if (p.speed > 320 && race.screen === SCREEN_RACE) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    const dir = Math.atan2(p.vy, p.vx);
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      const x = p.x + Math.cos(a) * 320;
      const y = p.y + Math.sin(a) * 200;
      if (x < 40 || x > FIELD.width - 40 || y < 70 || y > FIELD.height - 40) continue;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(dir) * 26, y + Math.sin(dir) * 26);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (race.screen !== SCREEN_TITLE) drawHud(ctx, race);
  if (race.screen === SCREEN_TITLE) drawTitle(ctx, race);
  if (race.screen === SCREEN_RESULTS) drawResults(ctx, race);
}

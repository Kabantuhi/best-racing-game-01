// The Dusk Ring circuit: a closed Catmull-Rom loop sampled into a polyline,
// plus everything a car needs to know where it is on it: the nearest point,
// the distance along the track (progress 0..1), the road direction, and how
// sharply the road bends ahead. No drawing and no browser in here.

import { CONTROL_POINTS, ROAD_HALF, TRACK_SAMPLES } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function sampleLoop() {
  const pts = CONTROL_POINTS;
  const n = pts.length;
  const per = Math.max(1, Math.floor(TRACK_SAMPLES / n));
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let s = 0; s < per; s += 1) out.push(catmullRom(p0, p1, p2, p3, s / per));
  }
  return out;
}

export function buildTrack() {
  const points = sampleLoop();
  const count = points.length;
  const segLen = new Float64Array(count);
  let total = 0;
  for (let i = 0; i < count; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % count];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    segLen[i] = Math.hypot(dx, dy);
    total += segLen[i];
  }
  const cum = new Float64Array(count + 1);
  for (let i = 0; i < count; i += 1) cum[i + 1] = cum[i] + segLen[i];

  // Curvature at each sample, from the angle between its neighbours.
  const curvature = new Float64Array(count);
  for (let i = 0; i < count; i += 1) {
    const a = points[(i - 2 + count) % count];
    const b = points[(i + 2) % count];
    const c = points[i];
    const v1x = c[0] - a[0];
    const v1y = c[1] - a[1];
    const v2x = b[0] - c[0];
    const v2y = b[1] - c[1];
    const cross = v1x * v2y - v1y * v2x;
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    curvature[i] = cross / (l1 * l2);
  }

  const track = { points, count, segLen, cum, total, curvature, halfWidth: ROAD_HALF };

  /**
   * The point on the loop at `progress` (0..1, wraps), with the road
   * direction there. `hint` is the last segment index found, so a car
   * moving forward only ever searches a few segments.
   */
  function pointAt(progress) {
    let p = ((progress % 1) + 1) % 1;
    const dist = p * total;
    let lo = 0;
    let hi = count;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid + 1] < dist) lo = mid + 1;
      else hi = mid;
    }
    const i = Math.min(count - 1, lo);
    const a = points[i];
    const b = points[(i + 1) % count];
    const t = segLen[i] > 0 ? (dist - cum[i]) / segLen[i] : 0;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return { x, y, angle, index: i };
  }

  /**
   * The nearest point on the loop to (x, y): progress along the track,
   * signed lateral distance (positive = left of the direction of travel),
   * and the road angle there. Searches around `hint` first and widens
   * only if the nearest point sits at the search edge.
   */
  function nearest(x, y, hint) {
    let best = null;
    let bestD2 = Infinity;
    let bestI = 0;
    let bestT = 0;
    const check = (i) => {
      const a = points[i];
      const b = points[(i + 1) % count];
      const abx = b[0] - a[0];
      const aby = b[1] - a[1];
      const len2 = abx * abx + aby * aby || 1;
      let t = ((x - a[0]) * abx + (y - a[1]) * aby) / len2;
      t = Math.max(0, Math.min(1, t));
      const px = a[0] + abx * t;
      const py = a[1] + aby * t;
      const d2 = (x - px) * (x - px) + (y - py) * (y - py);
      if (d2 < bestD2) {
        bestD2 = d2;
        bestI = i;
        bestT = t;
        best = { px, py, abx, aby };
      }
    };
    let radius = 8;
    for (;;) {
      bestD2 = Infinity;
      for (let d = -radius; d <= radius; d += 1) check((hint + d + count * 4) % count);
      if (bestI !== (hint - radius + count * 4) % count && bestI !== (hint + radius + count * 4) % count) break;
      radius *= 2;
      if (radius >= count) {
        for (let i = 0; i < count; i += 1) check(i);
        break;
      }
    }
    const dist = (cum[bestI] + bestT * segLen[bestI]) / total;
    const len = Math.hypot(best.abx, best.aby) || 1;
    const nx = -best.aby / len;
    const ny = best.abx / len;
    const lateral = (x - best.px) * nx + (y - best.py) * ny;
    return {
      progress: dist,
      lateral,
      distance: Math.sqrt(bestD2),
      angle: Math.atan2(best.aby, best.abx),
      index: bestI,
      x: best.px,
      y: best.py,
    };
  }

  /** Curvature (1/px, signed) a little way ahead of `progress`. */
  function curvatureAhead(progress, ahead) {
    const at = pointAt(progress + ahead);
    return curvature[at.index];
  }

  return { ...track, pointAt, nearest, curvatureAhead };
}

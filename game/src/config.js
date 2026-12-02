// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size. The whole circuit is visible in every
// frame: the track shape is the game's signature.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Laps in a race. */
export const LAPS = 3;

/** Half the road width, in pixels. */
export const ROAD_HALF = 34;

/** Seconds before a race that never finishes is called on current positions. */
export const RACE_TIMEOUT = 360;

/** Countdown length, in seconds (3 lights + GO). */
export const COUNTDOWN = 3.2;

export const CAR = {
  length: 30,
  width: 16,
  /** Engine force, px/s^2, at full throttle on tarmac. */
  accel: 560,
  /** Braking force, px/s^2. */
  brake: 980,
  /** Fastest reverse, px/s. */
  reverseMax: 150,
  /** Top speed on tarmac, px/s (about 240 km/h on the readout). */
  topSpeed: 470,
  /** How fast the car turns at full lock, rad/s, at full grip. */
  turnRate: 2.5,
  /** How quickly the velocity aligns with the heading (grip), per second. */
  grip: 9,
  /** Grip while the handbrake is held (drift). */
  driftGrip: 2.6,
  /** Extra turn while drifting. */
  driftTurn: 1.65,
};

/** Off-road (grass) penalties. */
export const GRASS = {
  /** Engine force multiplier on grass. */
  engine: 0.45,
  /** Extra drag on grass, per second. */
  drag: 0.9,
  /** Grip multiplier on grass. */
  grip: 0.55,
};

/**
 * The Dusk Ring circuit, clockwise, starting on the start/finish straight
 * (cars head right at the line). Control points for the Catmull-Rom loop:
 * a long main straight, a fast right-hander, an S-curve across the top,
 * a top straight, a sweeping left, and a tight hairpin on the left.
 */
export const CONTROL_POINTS = [
  [300, 620], [900, 620], [1100, 580], [1150, 460], [1120, 340],
  [1160, 220], [1020, 150], [860, 190], [720, 140], [500, 140],
  [340, 170], [200, 250], [160, 380], [190, 500], [230, 570],
];

/** How many samples the loop is drawn and driven from. */
export const TRACK_SAMPLES = 360;

/** Speed shown on the readout: px/s * this = km/h. */
export const KMH = 0.52;

export const PALETTE = {
  grass: '#2e5d33',
  grassDark: '#274e2c',
  grassLight: '#37703c',
  asphalt: '#3b4048',
  asphaltEdge: '#e8e8e8',
  kerbRed: '#d43d2a',
  kerbWhite: '#f2f2f2',
  line: '#f5d76e',
  runOff: '#7a6a4f',
  player: '#ff7a1a',
  ai: ['#19b5c9', '#8b5cf6', '#a3e635', '#fbbf24'],
  panel: '#171a21',
  panelEdge: '#2c313d',
  text: '#f4f6f8',
  muted: '#9aa3b2',
  gold: '#f5c542',
  sky: '#1c1530',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'ember-circuit.best';

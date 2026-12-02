// EMBER MOTH — tuning constants. One file holds every number that shapes
// how the game feels, so balancing is editing values here, not hunting code.

// The logical playfield every screen is drawn in; the canvas scales to fit.
export const FIELD = { width: 960, height: 640 };

// How long one simulation step is, in seconds.
export const STEP = 1 / 60;

// The moth the player steers.
export const MOTH = {
  radius: 15,
  accel: 2600,
  maxSpeed: 430,
  drag: 0.86,
  dashSpeed: 980,
  dashSeconds: 0.18,
  dashCooldown: 0.9,
  invulnerableSeconds: 1.6,
};

// Ember orbs: what the moth gathers.
export const EMBER = {
  radius: 11,
  baseFall: 55,
  fallPerWave: 9,
  points: 10,
  spawnEvery: 0.55,
};

// Ash-wasps: what the moth must not touch.
export const WASP = {
  radius: 16,
  baseFall: 70,
  fallPerWave: 11,
  sway: 46,
  pointsWhenDashed: 100,
  spawnEvery: 2.6,
};

// Ember rings: dash through one to raise the combo multiplier.
export const RING = {
  radius: 34,
  points: 50,
  spawnEvery: 7,
  multiplierSeconds: 10,
  maxMultiplier: 5,
};

// A near miss on a wasp (a graze) pays for the risk.
export const GRAZE = { radius: 52, points: 25 };

// Waves: gather this many embers to clear the wave and move on.
export const WAVE = {
  goalBase: 8,
  goalPerWave: 2,
  clearBonusPerWave: 100,
  seconds: 0,
};

export const LIVES_START = 3;
export const COMBO_WINDOW = 2.5;

// The localStorage key the best score is kept under.
export const BEST_KEY = 'ember-moth-best';

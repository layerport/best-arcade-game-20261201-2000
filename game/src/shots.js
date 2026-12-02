// Screenshot scenes: each one plays the real rules forward from a fresh
// world for a fixed number of steps, steered by a simple autopilot, so the
// frame is what a short game really looks like and the same seed always
// gives the same frame. ?shot=start|play|graze|end in the page URL picks one.

import { FIELD, MOTH, STEP } from './config.js';
import { EVENT_OVER, KIND_WASP } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 34;
const GRAZE_SECONDS = 52;
/** The end scene first plays well to build a big score, then plays badly. */
const END_PLAY_SECONDS = 90;
const END_RECKLESS_SECONDS = 120;

/** The scenes ?shot= can stage: start, play, graze and end. */
export const SCENES = ['start', 'play', 'graze', 'end'];
const SAMPLE = 1 / 30;
/** How far ahead, in seconds, the autopilot checks each way it could move. */
const HORIZON_PLAY = 0.8;
const HORIZON_GRAZE = 0.55;
const MARGIN = 12;

/** The steering direction (-1, 0, 1) on each axis toward a target point. */
function toward(player, tx, ty) {
  const cx = player.x;
  const cy = player.y;
  return {
    x: tx > cx + 10 ? 1 : tx < cx - 10 ? -1 : 0,
    y: ty > cy + 10 ? 1 : ty < cy - 10 ? -1 : 0,
  };
}

/** Seconds until steering in `direction` runs the moth into a wasp. */
function timeToHit(state, direction, horizon) {
  const p = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - MOTH.radius, Math.max(MOTH.radius, p.x + direction.x * MOTH.maxSpeed * t));
    const y = Math.min(FIELD.height - MOTH.radius, Math.max(MOTH.radius, p.y + direction.y * MOTH.maxSpeed * t));
    for (const wasp of state.wasps) {
      if (!wasp.active) continue;
      const wy = wasp.y + wasp.speed * t;
      const dx = wasp.x - x;
      const dy = wy - y;
      if (dx * dx + dy * dy < (wasp.radius + MOTH.radius + MARGIN) * (wasp.radius + MOTH.radius + MARGIN)) return t;
    }
  }
  return Infinity;
}

/**
 * The autopilot: chase the lowest ember when the way is clear, otherwise
 * pick the move that is hit last; dash when a wasp is about to touch us.
 */
function autopilot(state, horizon) {
  const p = state.player;
  let ember = null;
  for (const item of state.embers) {
    if (item.active && (ember === null || item.y > ember.y)) ember = item;
  }
  const targetX = ember === null ? FIELD.width / 2 : ember.x;
  const targetY = ember === null ? FIELD.height - 160 : ember.y;
  const wanted = toward(p, targetX, targetY);
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  const options = [
    { x: 0, y: 0 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: -1 },
    { x: 1, y: -1 },
  ];
  for (const option of options) {
    if (option.x === wanted.x && option.y === wanted.y) continue;
    const time = timeToHit(state, option, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = option;
    }
  }
  let dash = false;
  if (bestTime < 0.3) {
    for (const wasp of state.wasps) {
      if (!wasp.active) continue;
      const d = Math.hypot(wasp.x - p.x, wasp.y - p.y);
      if (d < wasp.radius + MOTH.radius + 34) dash = true;
    }
  }
  return { steer: best, dash };
}

/** Run the world forward for `seconds`, steered by the autopilot. */
function runFor(world, seconds, horizon, sound) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const pilot = autopilot(world.state, horizon);
    if (world.step(STEP, pilot.steer, pilot.dash, sound) & EVENT_OVER) break;
  }
}

/** Steer straight at the nearest wasp and never dash: a pilot that loses. */
function recklessSteer(state) {
  const p = state.player;
  let wasp = null;
  let nearest = Infinity;
  for (const w of state.wasps) {
    if (!w.active) continue;
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < nearest) {
      nearest = d;
      wasp = w;
    }
  }
  if (wasp === null) return { x: 0, y: 1 };
  return toward(p, wasp.x, wasp.y);
}

/**
 * Play badly until the run ends (or the cap runs out): chase the wasps
 * until all three lives are gone, so the scene is a real game over.
 */
function runReckless(world, seconds, sound) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    if (world.step(STEP, recklessSteer(world.state), false, sound) & EVENT_OVER) return true;
  }
  return world.state.lives === 0;
}

/**
 * Set `world` to the named scene (start, play, graze or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world, sound) {
  world.reset();
  world.state.screen = 'play';
  if (name !== 'play' && name !== 'graze' && name !== 'end') {
    runFor(world, START_SECONDS, HORIZON_PLAY, sound);
    world.state.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // A good pilot survives far past 600 s, so no game over ever arrives:
    // play well for a big score, then play badly until the lantern goes out.
    runFor(world, END_PLAY_SECONDS, HORIZON_PLAY, sound);
    const over = runReckless(world, END_RECKLESS_SECONDS, sound);
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  const seconds = name === 'graze' ? GRAZE_SECONDS : PLAY_SECONDS;
  const horizon = name === 'graze' ? HORIZON_GRAZE : HORIZON_PLAY;
  runFor(world, seconds, horizon, sound);
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}

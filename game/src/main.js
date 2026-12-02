// EMBER MOTH — entry point. Wires the canvas, input, world, renderer and
// sound together and runs the fixed-step loop. The game starts on the title
// screen; Enter or a click starts it, P pauses, R restarts instantly.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { Input } from './input.js';
import { SoundEngine } from './audio.js';
import { World } from './world.js';
import { drawFrame, fitCanvas } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sound = new SoundEngine();
const world = new World(20261201);
const state = world.state;

input.onFirstGesture = () => sound.unlock();

/** The best score, kept across runs in this browser. */
function loadBest() {
  try {
    const saved = window.localStorage.getItem(BEST_KEY);
    if (saved !== null) state.best = Math.max(0, parseInt(saved, 10) || 0);
  } catch {
    // Storage may be unavailable (private mode, hosted page): play on.
  }
}

/** Remember the best score after a run ends. */
function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(state.best));
  } catch {
    // See loadBest.
  }
}

/** Keep the screen-reader line in step with the game. */
function announce() {
  const s = world.state;
  status.textContent =
    s.screen === 'over'
      ? `Game over. Final score ${s.score}, wave ${s.wave}, best ${s.best}. Press R to play again.`
      : s.screen === 'title'
        ? 'Ember Moth. Press Enter or click to play.'
        : `Score ${s.score}, wave ${s.wave}, ${s.lives} lives.`;
}

loadBest();

/** Start a fresh run from the title or game-over screen. */
function startGame() {
  world.reset();
  world.state.screen = 'play';
  sound.unlock();
  announce();
}

/** One fixed step of play, from the current input. */
function playStep() {
  const steer = input.steer();
  const s = world.state;
  if (input.mouseMoved && steer.x === 0 && steer.y === 0 && !input.mouseDown) {
    // The mouse steers when no key is held: ease toward the pointer.
    const view = currentView;
    const lx = (input.mouseX * view.dpr - view.offsetX) / view.scale;
    const ly = (input.mouseY * view.dpr - view.offsetY) / view.scale;
    const dx = lx - s.player.x;
    const dy = ly - s.player.y;
    const d = Math.hypot(dx, dy);
    if (d > 12) {
      steer.x = dx / d;
      steer.y = dy / d;
    }
  }
  const events = world.step(STEP, steer, input.dashRequested(), sound);
  if (events & 1) saveBest();
  if (events !== 0) announce();
}

let currentView = fitCanvas(canvas);
let accumulator = 0;
let lastTime = performance.now();

/** The loop: fixed steps for the rules, one draw per frame. */
function frame(now) {
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  const s = world.state;
  if (input.wasPressed('Enter') && (s.screen === 'title' || s.screen === 'over')) startGame();
  if (input.clicked && s.screen === 'title') startGame();
  if (input.wasPressed('KeyR') && s.screen !== 'title') startGame();
  if (input.wasPressed('KeyP')) {
    if (s.screen === 'play') {
      s.screen = 'pause';
      announce();
    } else if (s.screen === 'pause') {
      s.screen = 'play';
      announce();
    }
  }
  if (s.screen === 'play') {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      playStep();
      accumulator -= STEP;
    }
  }
  if (s.screen === 'title') s.time += elapsed;
  if (s.screen === 'over') s.time += elapsed;
  drawFrame(ctx, s, currentView, world.waveProgress());
  input.endFrame();
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => {
  currentView = fitCanvas(canvas);
});

/** Pause when the tab is hidden mid-run, so the moth is never ambushed. */
document.addEventListener('visibilitychange', () => {
  if (document.hidden && world.state.screen === 'play') {
    world.state.screen = 'pause';
    announce();
  }
});

/** A ?shot= URL stages a screenshot scene instead of starting the loop. */
function maybeStageShot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = parseInt(params.get('seed') || '7', 10) || 7;
  world.seed = seed;
  const staged = stageShot(shot, world, null);
  world.state.screen = staged.screen;
  world.state.best = staged.best;
  drawFrame(ctx, world.state, currentView, world.waveProgress());
  announce();
  return true;
}

if (!maybeStageShot()) {
  announce();
  requestAnimationFrame(frame);
}

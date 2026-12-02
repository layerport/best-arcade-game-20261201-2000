// The game world: every entity, the rules that move them, and the score.
// The world knows nothing about the canvas or the keyboard — main.js feeds it
// a steering direction and a dash request each step, and render.js draws it.

import { COMBO_WINDOW, EMBER, FIELD, GRAZE, LIVES_START, MOTH, RING, WASP, WAVE } from './config.js';
import { makeRandom, pick, range } from './random.js';

export const KIND_EMBER = 'ember';
export const KIND_WASP = 'wasp';
export const KIND_RING = 'ring';

export const EVENT_OVER = 1;
export const EVENT_HURT = 2;
export const EVENT_WAVE = 4;

const EMBER_COLORS = ['#ffb347', '#ff8c42', '#ffd166', '#ff6b35'];
const WASP_PATTERNS = ['straight', 'sway', 'chase'];

/** A fresh, empty world state. */
export function freshState() {
  return {
    screen: 'title',
    score: 0,
    best: 0,
    lives: LIVES_START,
    wave: 1,
    waveEmbers: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    multiplierTimer: 0,
    time: 0,
    shake: 0,
    flash: 0,
    player: {
      x: FIELD.width / 2,
      y: FIELD.height - 110,
      vx: 0,
      vy: 0,
      dashTimer: 0,
      dashCooldown: 0,
      invulnerable: 0,
      facing: 1,
      flap: 0,
      trail: [],
    },
    embers: [],
    wasps: [],
    rings: [],
    particles: [],
    floaters: [],
    stars: [],
    emberTimer: 0,
    waspTimer: 1.4,
    ringTimer: 4,
    grazed: new Set(),
  };
}

/** The world: state plus the step function that advances it. */
export class World {
  constructor(seed = 20261201) {
    this.seed = seed;
    this.random = makeRandom(seed);
    this.state = freshState();
    this.seedStars();
  }

  /** The night sky: fixed stars the moth flies through. */
  seedStars() {
    for (let i = 0; i < 90; i += 1) {
      this.state.stars.push({
        x: this.random() * FIELD.width,
        y: this.random() * FIELD.height,
        size: range(this.random, 0.6, 2.2),
        twinkle: range(this.random, 0, Math.PI * 2),
      });
    }
  }

  /** Back to the start of wave 1, keeping the best score. */
  reset() {
    const best = this.state.best;
    this.random = makeRandom(this.seed);
    this.state = freshState();
    this.state.best = best;
    this.seedStars();
  }

  /** How many embers clear the current wave. */
  waveGoal() {
    return WAVE.goalBase + (this.state.wave - 1) * WAVE.goalPerWave;
  }

  /** Fraction of the current wave's ember goal already gathered. */
  waveProgress() {
    return Math.min(1, this.state.waveEmbers / this.waveGoal());
  }

  /** Spawn one ember orb at the top, in a wave-shaped pattern. */
  spawnEmber() {
    const s = this.state;
    const wave = s.wave;
    const pattern = pick(this.random, ['line', 'arc', 'rain', 'line', 'arc']);
    const baseX = range(this.random, 60, FIELD.width - 60);
    const count = pattern === 'rain' ? 3 : pattern === 'arc' ? 5 : 4;
    for (let i = 0; i < count; i += 1) {
      const spread = pattern === 'arc' ? (i - (count - 1) / 2) * 46 : (i - (count - 1) / 2) * 30;
      s.embers.push({
        kind: KIND_EMBER,
        x: Math.min(FIELD.width - 20, Math.max(20, baseX + spread)),
        y: -20 - (pattern === 'arc' ? Math.abs(i - (count - 1) / 2) * 26 : i * 18),
        speed: EMBER.baseFall + wave * EMBER.fallPerWave + range(this.random, -8, 22),
        sway: range(this.random, 0, Math.PI * 2),
        swaySpeed: range(this.random, 0.6, 1.6),
        radius: EMBER.radius,
        color: pick(this.random, EMBER_COLORS),
        active: true,
        phase: range(this.random, 0, Math.PI * 2),
      });
    }
  }

  /** Spawn one ash-wasp, its flight pattern chosen by the wave. */
  spawnWasp() {
    const s = this.state;
    const wave = s.wave;
    const pattern = wave < 2 ? 'straight' : pick(this.random, WASP_PATTERNS);
    s.wasps.push({
      kind: KIND_WASP,
      x: range(this.random, 40, FIELD.width - 40),
      y: -30,
      speed: WASP.baseFall + wave * WASP.fallPerWave + range(this.random, -6, 26),
      sway: range(this.random, 0, Math.PI * 2),
      swaySpeed: range(this.random, 1.2, 2.2),
      radius: WASP.radius,
      pattern,
      active: true,
      phase: range(this.random, 0, Math.PI * 2),
    });
  }

  /** Spawn one ember ring the moth can dash through for a combo. */
  spawnRing() {
    const s = this.state;
    s.rings.push({
      kind: KIND_RING,
      x: range(this.random, 90, FIELD.width - 90),
      y: -RING.radius,
      speed: 42 + s.wave * 4,
      radius: RING.radius,
      active: true,
      phase: range(this.random, 0, Math.PI * 2),
    });
  }

  /** A burst of glowing sparks at a point. */
  burst(x, y, color, count, speed) {
    const s = this.state;
    for (let i = 0; i < count; i += 1) {
      const angle = this.random() * Math.PI * 2;
      const v = range(this.random, speed * 0.3, speed);
      s.particles.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: range(this.random, 0.35, 0.8),
        maxLife: 0.8,
        size: range(this.random, 2, 5),
        color,
      });
    }
  }

  /** A floating score popup that rises and fades. */
  floater(x, y, text, color) {
    this.state.floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  /** Add points, keeping the best score honest. */
  addScore(points, x, y, label) {
    const s = this.state;
    s.score += points;
    if (s.score > s.best) s.best = s.score;
    if (x !== undefined) this.floater(x, y, (label ? `${label} ` : '') + `+${points}`, '#ffe9a8');
  }

  /** Advance one fixed step. Returns a bitmask of events (EVENT_OVER etc). */
  step(dt, steer, dash, sound) {
    const s = this.state;
    if (s.screen !== 'play') return 0;
    s.time += dt;
    let events = 0;
    const p = s.player;

    // Combo and multiplier timers run down.
    if (s.comboTimer > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) s.combo = 0;
    }
    if (s.multiplierTimer > 0) {
      s.multiplierTimer -= dt;
      if (s.multiplierTimer <= 0) s.multiplier = 1;
    }
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 3);
    if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 2.5);

    // Steering: accelerate toward the input, drag the rest.
    p.vx += steer.x * MOTH.accel * dt;
    p.vy += steer.y * MOTH.accel * dt;
    p.vx *= Math.pow(MOTH.drag, dt * 60);
    p.vy *= Math.pow(MOTH.drag, dt * 60);
    const speed = Math.hypot(p.vx, p.vy);
    const cap = p.dashTimer > 0 ? MOTH.dashSpeed : MOTH.maxSpeed;
    if (speed > cap) {
      p.vx = (p.vx / speed) * cap;
      p.vy = (p.vy / speed) * cap;
    }
    if (Math.abs(p.vx) > 20) p.facing = p.vx > 0 ? 1 : -1;
    if (p.dashTimer > 0) p.dashTimer -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (dash && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      p.dashTimer = MOTH.dashSeconds;
      p.dashCooldown = MOTH.dashCooldown;
      const dx = p.vx === 0 && p.vy === 0 ? 0 : p.vx / Math.max(1, Math.hypot(p.vx, p.vy));
      const dy = p.vx === 0 && p.vy === 0 ? -1 : p.vy / Math.max(1, Math.hypot(p.vx, p.vy));
      p.vx = dx * MOTH.dashSpeed;
      p.vy = dy * MOTH.dashSpeed;
      this.burst(p.x, p.y, '#ffd166', 10, 160);
      if (sound) sound.dash();
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = Math.min(FIELD.width - MOTH.radius, Math.max(MOTH.radius, p.x));
    p.y = Math.min(FIELD.height - MOTH.radius, Math.max(MOTH.radius, p.y));
    p.flap += dt * (p.dashTimer > 0 ? 26 : 11 + Math.min(8, speed / 60));
    p.trail.push({ x: p.x, y: p.y, life: 0.28 });
    if (p.trail.length > 14) p.trail.shift();
    for (const t of p.trail) t.life -= dt;

    // Spawning, paced by the wave.
    s.emberTimer -= dt;
    if (s.emberTimer <= 0) {
      this.spawnEmber();
      s.emberTimer = Math.max(0.28, EMBER.spawnEvery - s.wave * 0.03);
    }
    s.waspTimer -= dt;
    if (s.waspTimer <= 0) {
      this.spawnWasp();
      s.waspTimer = Math.max(0.9, WASP.spawnEvery - s.wave * 0.22);
    }
    s.ringTimer -= dt;
    if (s.ringTimer <= 0) {
      this.spawnRing();
      s.ringTimer = RING.spawnEvery;
    }

    // Embers drift down, swaying; gather them for points.
    for (const e of s.embers) {
      if (!e.active) continue;
      e.sway += e.swaySpeed * dt;
      e.y += e.speed * dt;
      e.x += Math.sin(e.sway) * 22 * dt;
      e.phase += dt * 4;
      if (e.y > FIELD.height + 30) {
        e.active = false;
        continue;
      }
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      if (dx * dx + dy * dy < (e.radius + MOTH.radius) * (e.radius + MOTH.radius)) {
        e.active = false;
        s.combo += 1;
        s.comboTimer = COMBO_WINDOW;
        const points = EMBER.points * s.multiplier + Math.min(40, (s.combo - 1) * 2);
        this.addScore(points, e.x, e.y, s.combo > 4 ? `x${s.multiplier} COMBO ${s.combo}` : '');
        this.burst(e.x, e.y, e.color, 8, 120);
        if (sound) sound.collect(s.combo);
        s.waveEmbers += 1;
        if (s.waveEmbers >= this.waveGoal()) {
          s.wave += 1;
          s.waveEmbers = 0;
          const bonus = WAVE.clearBonusPerWave * s.wave;
          this.addScore(bonus, FIELD.width / 2, FIELD.height / 2 - 60, `WAVE ${s.wave}`);
          s.flash = 0.5;
          if (sound) sound.waveClear();
          events |= EVENT_WAVE;
        }
      }
    }

    // Rings drift down; dashing through one raises the multiplier.
    for (const r of s.rings) {
      if (!r.active) continue;
      r.y += r.speed * dt;
      r.phase += dt * 3;
      if (r.y > FIELD.height + 60) {
        r.active = false;
        continue;
      }
      const dx = r.x - p.x;
      const dy = r.y - p.y;
      const d = Math.hypot(dx, dy);
      if (p.dashTimer > 0 && d < r.radius) {
        r.active = false;
        s.multiplier = Math.min(RING.maxMultiplier, s.multiplier + 1);
        s.multiplierTimer = RING.multiplierSeconds;
        const points = RING.points * s.multiplier;
        this.addScore(points, r.x, r.y, `RING x${s.multiplier}`);
        this.burst(r.x, r.y, '#ff9d00', 16, 200);
        if (sound) sound.ring();
      }
    }

    // Wasps: the reason a run ends. Dashing through one destroys it.
    for (const w of s.wasps) {
      if (!w.active) continue;
      w.sway += w.swaySpeed * dt;
      w.y += w.speed * dt;
      if (w.pattern === 'sway') w.x += Math.sin(w.sway) * WASP.sway * dt;
      if (w.pattern === 'chase') w.x += Math.max(-60, Math.min(60, (p.x - w.x) * 0.4)) * dt;
      w.x = Math.min(FIELD.width - w.radius, Math.max(w.radius, w.x));
      w.phase += dt * 6;
      if (w.y > FIELD.height + 40) {
        w.active = false;
        continue;
      }
      const dx = w.x - p.x;
      const dy = w.y - p.y;
      const d = Math.hypot(dx, dy);
      if (p.dashTimer > 0 && d < w.radius + MOTH.radius + 6) {
        w.active = false;
        const points = WASP.pointsWhenDashed * s.multiplier;
        this.addScore(points, w.x, w.y, 'WASP!');
        this.burst(w.x, w.y, '#ff5d5d', 18, 240);
        if (sound) sound.waspDown();
        continue;
      }
      // A graze: close, but not touching — the risky points.
      if (d < GRAZE.radius + MOTH.radius && d > w.radius + MOTH.radius && !s.grazed.has(w)) {
        s.grazed.add(w);
        const points = GRAZE.points * s.multiplier;
        this.addScore(points, w.x, w.y - 24, 'GRAZE');
        if (sound) sound.graze();
      }
      if (d < w.radius + MOTH.radius - 2 && p.invulnerable <= 0 && p.dashTimer <= 0) {
        w.active = false;
        s.lives -= 1;
        s.combo = 0;
        s.multiplier = 1;
        s.shake = 1;
        s.flash = 0.7;
        p.invulnerable = MOTH.invulnerableSeconds;
        this.burst(p.x, p.y, '#ff5d5d', 26, 300);
        if (sound) sound.hurt();
        events |= EVENT_HURT;
        if (s.lives <= 0) {
          s.screen = 'over';
          if (sound) sound.gameOver();
          events |= EVENT_OVER;
          return events;
        }
      }
    }

    // Particles and popups fade out.
    for (const pt of s.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.life -= dt;
    }
    s.particles = s.particles.filter((pt) => pt.life > 0);
    for (const f of s.floaters) {
      f.y -= 34 * dt;
      f.life -= dt;
    }
    s.floaters = s.floaters.filter((f) => f.life > 0);
    s.embers = s.embers.filter((e) => e.active);
    s.wasps = s.wasps.filter((w) => w.active);
    s.rings = s.rings.filter((r) => r.active);
    return events;
  }
}

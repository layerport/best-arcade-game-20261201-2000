// Everything the player sees: the night sky, the moth, the embers, the
// wasps, the HUD and the title, pause and game-over screens. Drawing is the
// only job of this file — it never changes the world.

import { FIELD, MOTH } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

/** Fit the logical field into the canvas, letterboxed, and return the scale. */
export function fitCanvas(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const offsetX = (canvas.width - FIELD.width * scale) / 2;
  const offsetY = (canvas.height - FIELD.height * scale) / 2;
  return { scale, offsetX, offsetY, dpr };
}

/** A vertical night gradient for the playfield. */
function paintSky(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, '#160b2e');
  sky.addColorStop(0.55, '#241145');
  sky.addColorStop(1, '#0b0716');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

/** Twinkling stars and a low hazy moon glow. */
function paintStars(ctx, stars, time) {
  for (const star of stars) {
    const alpha = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.8 + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  const moon = ctx.createRadialGradient(830, 84, 4, 830, 84, 120);
  moon.addColorStop(0, 'rgba(255, 236, 180, 0.28)');
  moon.addColorStop(1, 'rgba(255, 236, 180, 0)');
  ctx.fillStyle = moon;
  ctx.fillRect(700, 0, 260, 220);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(830, 84, 26, 0, Math.PI * 2);
  ctx.fill();
}

/** One ember orb: a glowing core with a flickering halo. */
function paintEmber(ctx, ember) {
  const flicker = 0.75 + 0.25 * Math.sin(ember.phase);
  const halo = ctx.createRadialGradient(ember.x, ember.y, 1, ember.x, ember.y, ember.radius * 2.6);
  halo.addColorStop(0, ember.color);
  halo.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.globalAlpha = 0.55 * flicker;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(ember.x, ember.y, ember.radius * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(ember.x, ember.y, ember.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ember.color;
  ctx.beginPath();
  ctx.arc(ember.x, ember.y, ember.radius, 0, Math.PI * 2);
  ctx.fill();
}

/** One ember ring: a dashed golden circle the moth dashes through. */
function paintRing(ctx, ring) {
  const pulse = 0.7 + 0.3 * Math.sin(ring.phase);
  ctx.save();
  ctx.globalAlpha = 0.9 * pulse;
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 5;
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -ring.phase * 12;
  ctx.beginPath();
  ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ring.x, ring.y, ring.radius - 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** One ash-wasp: a dark striped body, red eyes, buzzing wings. */
function paintWasp(ctx, wasp) {
  const wing = Math.sin(wasp.phase) * 0.5;
  ctx.save();
  ctx.translate(wasp.x, wasp.y);
  // Wings.
  ctx.fillStyle = 'rgba(220, 230, 255, 0.35)';
  ctx.beginPath();
  ctx.ellipse(-12, -8 - wing * 4, 12, 5, -0.6, 0, Math.PI * 2);
  ctx.ellipse(12, -8 + wing * 4, 12, 5, 0.6, 0, Math.PI * 2);
  ctx.fill();
  // Body: dark ash with ember stripes.
  ctx.fillStyle = '#2a2233';
  ctx.beginPath();
  ctx.ellipse(0, 0, wasp.radius * 0.85, wasp.radius * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ff8c42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-wasp.radius * 0.7, -4);
  ctx.lineTo(wasp.radius * 0.7, -4);
  ctx.moveTo(-wasp.radius * 0.75, 5);
  ctx.lineTo(wasp.radius * 0.75, 5);
  ctx.stroke();
  // Eyes: the part to watch.
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(-6, -wasp.radius * 0.55, 3.4, 0, Math.PI * 2);
  ctx.arc(6, -wasp.radius * 0.55, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // Stinger.
  ctx.fillStyle = '#ff8c42';
  ctx.beginPath();
  ctx.moveTo(0, wasp.radius * 1.1);
  ctx.lineTo(-4, wasp.radius * 1.55);
  ctx.lineTo(4, wasp.radius * 1.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The lantern-moth: a glowing body, two flapping wings, a warm lantern glow. */
function paintMoth(ctx, player, time) {
  const p = player;
  const flap = Math.sin(p.flap);
  const blink = p.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  // Lantern glow under the moth.
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 64);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.5)');
  glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 64, 0, Math.PI * 2);
  ctx.fill();
  // Fading dash trail.
  for (const t of p.trail) {
    if (t.life <= 0) continue;
    ctx.globalAlpha = (t.life / 0.28) * 0.35;
    ctx.fillStyle = '#ffcf6e';
    ctx.beginPath();
    ctx.arc(t.x - p.x, t.y - p.y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = blink ? 0.35 : 1;
  // Wings: amber, edged in deep violet, flapping with the sine wave.
  ctx.fillStyle = '#ffb347';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * p.facing, 1);
    ctx.rotate(flap * 0.55 * side);
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.quadraticCurveTo(26, -26, 34, -6);
    ctx.quadraticCurveTo(30, 12, 8, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7b4dff';
    ctx.beginPath();
    ctx.moveTo(4, 2);
    ctx.quadraticCurveTo(22, -8, 26, 0);
    ctx.quadraticCurveTo(20, 8, 6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.restore();
  }
  // Body and head.
  ctx.fillStyle = '#3b2350';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(0, -12, 5, 0, Math.PI * 2);
  ctx.fill();
  // Antennae.
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-2, -15);
  ctx.quadraticCurveTo(-8, -24, -12, -22);
  ctx.moveTo(2, -15);
  ctx.quadraticCurveTo(8, -24, 12, -22);
  ctx.stroke();
  ctx.restore();
}

/** Sparks and floating score popups. */
function paintEffects(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = `bold 17px ${FONT}`;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

/** The HUD: score at the top, lives in a corner, wave in the other corner. */
function paintHud(ctx, state, waveProgress) {
  const s = state;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Score, big and centred at the top.
  ctx.fillStyle = 'rgba(11, 7, 22, 0.55)';
  ctx.fillRect(FIELD.width / 2 - 130, 0, 260, 64);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('S C O R E', FIELD.width / 2, 22);
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(String(s.score), FIELD.width / 2, 56);
  // Lives, top-left, as little moths.
  ctx.textAlign = 'left';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = '#c9b8ff';
  ctx.fillText('LIVES', 18, 24);
  for (let i = 0; i < s.lives; i += 1) {
    const x = 30 + i * 30;
    const y = 46;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.ellipse(x - 7, y, 8, 5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 7, y, 8, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b2350';
    ctx.beginPath();
    ctx.ellipse(x, y, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#c9b8ff';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText('WAVE', FIELD.width - 18, 24);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(String(s.wave), FIELD.width - 18, 56);
  // Wave progress: embers gathered toward the next wave.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(FIELD.width - 158, 66, 140, 6);
  ctx.fillStyle = '#ff8c42';
  ctx.fillRect(FIELD.width - 158, 66, 140 * waveProgress, 6);
  // Multiplier badge, under the score, when active.
  if (s.multiplier > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9d00';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`COMBO x${s.multiplier}  ${Math.ceil(s.multiplierTimer)}s`, FIELD.width / 2, 86);
  }
  // Combo counter.
  if (s.combo > 4) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`${s.combo} IN A ROW`, FIELD.width / 2, 106);
  }
  // Dash cooldown bar, bottom centre.
  const ready = s.player.dashCooldown <= 0;
  ctx.textAlign = 'center';
  ctx.fillStyle = ready ? '#7dff9e' : 'rgba(255, 255, 255, 0.35)';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText(ready ? 'DASH READY — SPACE / CLICK' : 'DASH…', FIELD.width / 2, FIELD.height - 14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(FIELD.width / 2 - 60, FIELD.height - 10, 120, 4);
  ctx.fillStyle = ready ? '#7dff9e' : '#ffb347';
  const frac = 1 - Math.max(0, s.player.dashCooldown) / 0.9;
  ctx.fillRect(FIELD.width / 2 - 60, FIELD.height - 10, 120 * Math.min(1, Math.max(0, frac)), 4);
}

/** A dark veil behind overlay text, so it reads over the action. */
function veil(ctx, alpha) {
  ctx.fillStyle = `rgba(8, 4, 18, ${alpha})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

/** The title screen: name, one-line rule, controls, best score. */
function paintTitle(ctx, state) {
  veil(ctx, 0.62);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('A LANTERN-MOTH ARCADE GAME', FIELD.width / 2, 150);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('EMBER MOTH', FIELD.width / 2, 240);
  ctx.fillStyle = '#c9b8ff';
  ctx.font = `22px ${FONT}`;
  ctx.fillText('Gather the falling embers. Dash through the rings.', FIELD.width / 2, 292);
  ctx.fillText('Dodge the ash-wasps — or dash straight through them.', FIELD.width / 2, 324);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('ARROWS / WASD or MOUSE to fly   •   SPACE / CLICK to dash', FIELD.width / 2, 392);
  ctx.fillText('Graze a wasp for bonus points   •   3 lives   •   P to pause', FIELD.width / 2, 424);
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#7dff9e';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('PRESS ENTER OR CLICK TO PLAY', FIELD.width / 2, 500);
  ctx.globalAlpha = 1;
  if (state.best > 0) {
    ctx.fillStyle = '#c9b8ff';
    ctx.font = `18px ${FONT}`;
    ctx.fillText(`BEST SCORE  ${state.best}`, FIELD.width / 2, 548);
  }
}

/** The pause screen. */
function paintPause(ctx) {
  veil(ctx, 0.6);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
  ctx.fillStyle = '#c9b8ff';
  ctx.font = `20px ${FONT}`;
  ctx.fillText('P to resume   •   R to restart', FIELD.width / 2, FIELD.height / 2 + 34);
}

/** The game-over screen: final score, wave reached, best score, restart. */
function paintOver(ctx, state) {
  veil(ctx, 0.72);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d5d';
  ctx.font = `bold 68px ${FONT}`;
  ctx.fillText('GAME OVER', FIELD.width / 2, 200);
  ctx.fillStyle = '#c9b8ff';
  ctx.font = `20px ${FONT}`;
  ctx.fillText('THE LANTERN GOES OUT — BUT THE EMBERS REMAIN', FIELD.width / 2, 242);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 312);
  ctx.font = `bold 72px ${FONT}`;
  ctx.fillText(String(state.score), FIELD.width / 2, 388);
  ctx.font = `22px ${FONT}`;
  ctx.fillStyle = '#c9b8ff';
  ctx.fillText(`WAVE REACHED  ${state.wave}      BEST  ${state.best}`, FIELD.width / 2, 440);
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#7dff9e';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('PRESS R TO FLY AGAIN', FIELD.width / 2, 516);
  ctx.globalAlpha = 1;
}

/** Draw one whole frame: sky, entities, HUD, then the screen overlay. */
export function drawFrame(ctx, state, view, waveProgress = 0) {
  ctx.setTransform(view.scale, 0, 0, view.scale, view.offsetX, view.offsetY);
  if (state.shake > 0) {
    const mag = state.shake * 7;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  paintSky(ctx);
  paintStars(ctx, state.stars, state.time);
  for (const ring of state.rings) paintRing(ctx, ring);
  for (const ember of state.embers) paintEmber(ctx, ember);
  for (const wasp of state.wasps) paintWasp(ctx, wasp);
  if (state.screen !== 'title') paintMoth(ctx, state.player, state.time);
  paintEffects(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 220, 140, ${state.flash * 0.35})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  if (state.screen === 'title') {
    paintTitle(ctx, state);
    return;
  }
  paintHud(ctx, state, waveProgress);
  if (state.screen === 'pause') paintPause(ctx);
  if (state.screen === 'over') paintOver(ctx, state);
}

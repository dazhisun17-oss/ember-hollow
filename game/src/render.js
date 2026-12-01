// Everything the player sees: the island, the wanderer and the wolves, the
// lantern and campfire light that pushes the night back, the HUD, and the
// title, game-over and victory screens. All art is drawn shapes, no images.
import {
  FIRE_LIGHT, GATHER_RANGE, LANTERN_LIGHT, PLAYER_RADIUS, SWING_ARC,
  SWING_RANGE, VIEW_H, VIEW_W, WORLD_H, WORLD_W,
} from './config.js';
import { darkness } from './world.js';
import { drawHud, drawOverlay } from './hud.js';
import {
  drawBush, drawFire, drawGrassTuft, drawPlayer, drawRock, drawTrap,
  drawTree, drawWolf,
} from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW_W;
lightCanvas.height = VIEW_H;
const lightCtx = lightCanvas.getContext('2d');

function camera(state) {
  const p = state.player;
  const x = Math.min(Math.max(p.x - VIEW_W / 2, 0), WORLD_W - VIEW_W);
  const y = Math.min(Math.max(p.y - VIEW_H / 2, 0), WORLD_H - VIEW_H);
  return { x, y };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGround(ctx, state, cam, t) {
  ctx.fillStyle = '#5d8a4a';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mottled grass: darker patches seeded by position, steady across frames.
  for (let gx = Math.floor(cam.x / 160); gx <= Math.floor((cam.x + VIEW_W) / 160); gx += 1) {
    for (let gy = Math.floor(cam.y / 160); gy <= Math.floor((cam.y + VIEW_H) / 160); gy += 1) {
      const h = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
      const f = h - Math.floor(h);
      if (f < 0.45) {
        ctx.fillStyle = f < 0.22 ? '#547e42' : '#679654';
        ctx.beginPath();
        ctx.ellipse(gx * 160 + 80 - cam.x, gy * 160 + 80 - cam.y, 95, 70, f * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // The clearing the wanderer woke in: worn dirt around the spawn.
  ctx.fillStyle = '#8a7a52';
  ctx.beginPath();
  ctx.ellipse(WORLD_W / 2 - cam.x, WORLD_H / 2 - cam.y, 190, 130, 0, 0, Math.PI * 2);
  ctx.fill();
  // The pond, north-west.
  ctx.fillStyle = '#4a7fa5';
  ctx.beginPath();
  ctx.ellipse(state.pond.x - cam.x, state.pond.y - cam.y, state.pond.rx, state.pond.ry, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6ba3c4';
  ctx.beginPath();
  ctx.ellipse(state.pond.x - cam.x - 20, state.pond.y - cam.y - 12, state.pond.rx * 0.7, state.pond.ry * 0.55, 0.2, 0, Math.PI * 2);
  ctx.fill();
  for (const f of state.flowers) {
    if (f.x < cam.x - 10 || f.x > cam.x + VIEW_W + 10 || f.y < cam.y - 10 || f.y > cam.y + VIEW_H + 10) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(f.x - cam.x, f.y - cam.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // A dark treeline hems the island in on all four sides.
  ctx.fillStyle = '#2f4a26';
  ctx.fillRect(-cam.x, -cam.y, WORLD_W, 26);
  ctx.fillRect(-cam.x, WORLD_H - 26 - cam.y, WORLD_W, 26);
  ctx.fillRect(-cam.x, -cam.y, 26, WORLD_H);
  ctx.fillRect(WORLD_W - 26 - cam.x, -cam.y, 26, WORLD_H);
}

function drawLighting(ctx, state, cam, t) {
  const d = darkness(state);
  if (d <= 0.01) return;
  const p = state.player;
  lightCtx.clearRect(0, 0, VIEW_W, VIEW_H);
  lightCtx.fillStyle = `rgba(6,8,24,${(0.62 * d).toFixed(3)})`;
  lightCtx.fillRect(0, 0, VIEW_W, VIEW_H);
  lightCtx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => {
    const g = lightCtx.createRadialGradient(x, y, 8, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lightCtx.fillStyle = g;
    lightCtx.beginPath();
    lightCtx.arc(x, y, r, 0, Math.PI * 2);
    lightCtx.fill();
  };
  hole(p.x - cam.x, p.y - cam.y, LANTERN_LIGHT);
  for (const b of state.buildings) {
    if (b.kind === 'fire') hole(b.x - cam.x, b.y - cam.y, FIRE_LIGHT + 40);
  }
  lightCtx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
  // Fireflies and stars shimmer in the dark.
  ctx.fillStyle = `rgba(255,240,180,${(0.7 * d).toFixed(2)})`;
  for (const s of state.stars) {
    if (s.x < cam.x || s.x > cam.x + VIEW_W || s.y < cam.y || s.y > cam.y + VIEW_H) continue;
    ctx.globalAlpha = (0.35 + 0.4 * Math.sin(t * 2 + s.tw)) * d;
    ctx.beginPath();
    ctx.arc(s.x - cam.x, s.y - cam.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Draw one frame of the game at visual time `t` (seconds). */
export function draw(ctx, state, t) {
  const cam = camera(state);
  const shakeX = state.shake > 0 ? Math.sin(t * 47.3) * state.shake * 7 : 0;
  const shakeY = state.shake > 0 ? Math.cos(t * 39.7) * state.shake * 7 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawGround(ctx, state, cam, t);
  const drawables = [];
  for (const n of state.nodes) drawables.push({ y: n.y, draw: () => {
    if (n.kind === 'tree') drawTree(ctx, n, cam, t);
    else if (n.kind === 'rock') drawRock(ctx, n, cam);
    else if (n.kind === 'bush') drawBush(ctx, n, cam);
    else drawGrassTuft(ctx, n, cam, t);
  } });
  for (const b of state.buildings) drawables.push({ y: b.y, draw: () => {
    if (b.kind === 'fire') drawFire(ctx, b, cam, t);
    else drawTrap(ctx, b, cam);
  } });
  for (const w of state.wolves) drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, cam, t) });
  drawables.push({ y: state.player.y, draw: () => drawPlayer(ctx, state, cam, t) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  // Particles.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawLighting(ctx, state, cam, t);
  // Wolf eyes glow in the dark, so the threat reads even outside the light.
  const dark = darkness(state);
  if (dark > 0.25) {
    for (const w of state.wolves) {
      const fx = Math.cos(w.face ?? 0);
      const fy = Math.sin(w.face ?? 0);
      const ex = w.x - cam.x + fx * 22;
      const ey = w.y - cam.y + fy * 22;
      ctx.fillStyle = `rgba(255,90,60,${(0.9 * dark).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ex - fy * 3, ey + fx * 3, 2.2, 0, Math.PI * 2);
      ctx.arc(ex + fy * 3, ey - fx * 3, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (state.screen === SCREEN_PLAY || state.screen === SCREEN_OVER || state.screen === SCREEN_WIN) drawHud(ctx, state);
  if (state.screen !== SCREEN_PLAY) drawOverlay(ctx, state);
  // A soft vignette, so the frame reads as one picture.
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

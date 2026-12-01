// How each thing on the island is drawn: trees, rocks, berry bushes, grass,
// the campfire and spike trap, the wolves, and the wanderer with a lantern.
// All shapes, no images.
import { FIRE_LIGHT, PLAYER_RADIUS, SWING_ARC, SWING_RANGE } from './config.js';

export function drawTree(ctx, n, cam, t) {
  const x = n.x - cam.x;
  const y = n.y - cam.y;
  const sway = Math.sin(t * 0.8 + n.wobble) * 2;
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x - 5, y - 6, 10, 26);
  ctx.fillStyle = '#3f6b2f';
  ctx.beginPath();
  ctx.arc(x + sway, y - 26, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4d7d38';
  ctx.beginPath();
  ctx.arc(x + sway - 10, y - 34, 16, 0, Math.PI * 2);
  ctx.arc(x + sway + 12, y - 32, 15, 0, Math.PI * 2);
  ctx.fill();
}

export function drawRock(ctx, n, cam) {
  const x = n.x - cam.x;
  const y = n.y - cam.y;
  ctx.fillStyle = '#8d9299';
  ctx.beginPath();
  ctx.moveTo(x - 20, y + 8);
  ctx.lineTo(x - 12, y - 14);
  ctx.lineTo(x + 8, y - 18);
  ctx.lineTo(x + 20, y + 2);
  ctx.lineTo(x + 12, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9adb3';
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 14);
  ctx.lineTo(x + 8, y - 18);
  ctx.lineTo(x + 4, y - 4);
  ctx.lineTo(x - 8, y - 2);
  ctx.closePath();
  ctx.fill();
}

export function drawBush(ctx, n, cam) {
  const x = n.x - cam.x;
  const y = n.y - cam.y;
  ctx.fillStyle = '#2f5d2a';
  ctx.beginPath();
  ctx.arc(x - 10, y, 13, 0, Math.PI * 2);
  ctx.arc(x + 10, y, 13, 0, Math.PI * 2);
  ctx.arc(x, y - 8, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d94f4f';
  for (let i = 0; i < n.amount; i += 1) {
    ctx.beginPath();
    ctx.arc(x - 12 + i * 11, y - 6 + (i % 2) * 7, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawGrassTuft(ctx, n, cam, t) {
  const x = n.x - cam.x;
  const y = n.y - cam.y;
  const sway = Math.sin(t * 1.4 + n.wobble) * 2;
  ctx.strokeStyle = '#c9d66b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = -2; i <= 2; i += 1) {
    ctx.moveTo(x + i * 5, y + 6);
    ctx.lineTo(x + i * 6 + sway, y - 12 - Math.abs(i));
  }
  ctx.stroke();
}

export function drawFire(ctx, b, cam, t) {
  const x = b.x - cam.x;
  const y = b.y - cam.y;
  ctx.fillStyle = '#8d9299';
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 14, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 4);
  ctx.lineTo(x + 14, y - 2);
  ctx.moveTo(x - 14, y - 2);
  ctx.lineTo(x + 14, y + 4);
  ctx.stroke();
  const fl = 1 + 0.18 * Math.sin(t * 9 + b.x);
  ctx.fillStyle = '#e8862e';
  ctx.beginPath();
  ctx.moveTo(x, y - 30 * fl);
  ctx.quadraticCurveTo(x + 11, y - 8, x, y + 2);
  ctx.quadraticCurveTo(x - 11, y - 8, x, y - 30 * fl);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(x, y - 18 * fl);
  ctx.quadraticCurveTo(x + 6, y - 4, x, y + 2);
  ctx.quadraticCurveTo(x - 6, y - 4, x, y - 18 * fl);
  ctx.fill();
}

export function drawTrap(ctx, b, cam) {
  const x = b.x - cam.x;
  const y = b.y - cam.y;
  ctx.strokeStyle = '#c9a06a';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 10, y + 8);
    ctx.lineTo(x + i * 12, y - 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWolf(ctx, w, cam, t) {
  const x = w.x - cam.x;
  const y = w.y - cam.y;
  const bob = Math.sin(t * 10 + w.phase) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(w.face ?? 0);
  ctx.fillStyle = w.fleeing ? '#7a7f85' : '#5d6167';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(20, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(16, -8);
  ctx.lineTo(20, -16);
  ctx.lineTo(24, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(-32, -6, -30, 4);
  ctx.quadraticCurveTo(-24, 2, -20, 2);
  ctx.fill();
  ctx.fillStyle = '#e8b34b';
  ctx.beginPath();
  ctx.arc(24, -3, 1.8, 0, Math.PI * 2);
  ctx.arc(24, 3, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPlayer(ctx, state, cam, t) {
  const p = state.player;
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const walk = p.moving ? Math.sin(t * 11) * 2.5 : 0;
  ctx.save();
  ctx.translate(x, y);
  if (p.hurtT > 0 && Math.floor(t * 16) % 2 === 0) ctx.globalAlpha = 0.45;
  // Cloak.
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.moveTo(0, -PLAYER_RADIUS - 2);
  ctx.lineTo(PLAYER_RADIUS, PLAYER_RADIUS);
  ctx.lineTo(-PLAYER_RADIUS, PLAYER_RADIUS);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#5d3820';
  ctx.beginPath();
  ctx.arc(0, -6, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(Math.cos(p.face) * 3, -6 + Math.sin(p.face) * 3, 6, 0, Math.PI * 2);
  ctx.fill();
  // Lantern, held out to the side, swinging as the wanderer walks.
  const lx = Math.cos(p.face + Math.PI / 2) * 16;
  const ly = -2 + Math.sin(p.face + Math.PI / 2) * 16 + walk;
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(lx, ly);
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(lx, ly, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(lx - 6, ly - 8, 12, 3);
  // Hatchet swing arc.
  if (p.swingT > 0) {
    ctx.strokeStyle = 'rgba(230,235,240,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, SWING_RANGE, p.face - SWING_ARC, p.face + SWING_ARC);
    ctx.stroke();
  }
  ctx.restore();
  // Gather progress ring over the node being worked.
  if (p.gatherTarget) {
    const n = p.gatherTarget;
    const gx = n.x - cam.x;
    const gy = n.y - cam.y - 34;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(gx, gy, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(gx, gy, 13, -Math.PI / 2, -Math.PI / 2 + (p.gatherT / 1.1) * Math.PI * 2);
    ctx.stroke();
  }
}

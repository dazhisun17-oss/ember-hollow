// The wolves: they slip out of the treeline at night, chase the lantern,
// keep their distance from campfire light, and bite when they get close.
// A hatchet swing, a spike trap or the dawn sends them running.
import {
  FIRE_LIGHT, TRAP_DAMAGE, TRAP_RADIUS, WOLF_BITE, WOLF_BITE_COOLDOWN,
  WOLF_FLEE, WOLF_HP, WOLF_SPEED, WORLD_H, WORLD_W,
} from './config.js';
import { addMessage, burst } from './world.js';
import { playGrowl, playHurt } from './audio.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Bring `n` wolves in from the edge of the island. */
export function spawnWolves(state, n) {
  const rng = state.rng;
  for (let i = 0; i < n; i += 1) {
    const side = Math.floor(rng() * 4);
    let x = 0;
    let y = 0;
    if (side === 0) { x = rng() * WORLD_W; y = 70; } else if (side === 1) { x = rng() * WORLD_W; y = WORLD_H - 70; } else if (side === 2) { x = 70; y = rng() * WORLD_H; } else { x = WORLD_W - 70; y = rng() * WORLD_H; }
    state.wolves.push({
      x, y, hp: WOLF_HP, biteCd: 0, stagger: 0, fleeing: false,
      phase: rng() * Math.PI * 2, growled: false,
    });
  }
  if (n > 0) playGrowl();
}

function nearestFire(state, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const b of state.buildings) {
    if (b.kind !== 'fire') continue;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best === null ? null : { fire: best, d: bestD };
}

function stepTraps(state, w, dt) {
  for (const b of state.buildings) {
    if (b.kind !== 'trap' || b.used) continue;
    if (Math.hypot(b.x - w.x, b.y - w.y) < TRAP_RADIUS) {
      b.used = true;
      w.hp -= TRAP_DAMAGE;
      burst(state, w.x, w.y, '#e8b34b', 10);
      addMessage(state, 'A spike trap caught a wolf!', '#ffe9a8');
      if (w.hp <= 0) {
        w.fleeing = true;
        state.stats.wolvesDriven += 1;
      }
    }
  }
}

/** Move every wolf one step: chase, circle the firelight, bite, or flee. */
export function updateWolves(state, dt) {
  const p = state.player;
  for (const w of state.wolves) {
    if (w.stagger > 0) w.stagger -= dt;
    if (w.biteCd > 0) w.biteCd -= dt;
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const fire = nearestFire(state, w.x, w.y);

    let vx = 0;
    let vy = 0;
    if (w.fleeing) {
      // Run for the nearest edge and vanish into the trees.
      const cx = WORLD_W / 2;
      const cy = WORLD_H / 2;
      const ax = w.x - cx;
      const ay = w.y - cy;
      const ad = Math.hypot(ax, ay) || 1;
      vx = (ax / ad) * WOLF_SPEED * 1.25;
      vy = (ay / ad) * WOLF_SPEED * 1.25;
    } else if (fire && fire.d < FIRE_LIGHT + 40) {
      // Circle just outside the firelight, looking for an opening.
      const fx = w.x - fire.fire.x;
      const fy = w.y - fire.fire.y;
      const fd = Math.hypot(fx, fy) || 1;
      const out = (FIRE_LIGHT + 25 - fd) / 25;
      const tx = (fx / fd) * out + (-fy / fd) * 0.6;
      const ty = (fy / fd) * out + (fx / fd) * 0.6;
      vx = tx * WOLF_SPEED * 0.8;
      vy = ty * WOLF_SPEED * 0.8;
    } else {
      vx = (dx / d) * WOLF_SPEED;
      vy = (dy / d) * WOLF_SPEED;
      // A loping gait: speed swells and falls as the wolf runs.
      const lope = 0.85 + 0.3 * Math.sin(state.time * 6 + w.phase);
      vx *= lope;
      vy *= lope;
    }
    if (w.stagger > 0) {
      vx *= 0.25;
      vy *= 0.25;
    }
    w.x = clamp(w.x + vx * dt, 24, WORLD_W - 24);
    w.y = clamp(w.y + vy * dt, 24, WORLD_H - 24);
    w.face = Math.atan2(vy, vx);

    if (!w.fleeing) {
      stepTraps(state, w, dt);
      if (w.hp > 0 && d < 34 && w.biteCd <= 0) {
        w.biteCd = WOLF_BITE_COOLDOWN;
        p.hp -= WOLF_BITE;
        p.hurtT = 0.35;
        state.shake = 0.5;
        burst(state, p.x, p.y, '#d94f4f', 10);
        addMessage(state, 'Bitten! Swing the hatchet (Space) or get to the fire', '#ff8a8a');
        playHurt();
      }
      if (!w.growled && d < 320) {
        w.growled = true;
        playGrowl();
      }
    }
  }
  // Fled wolves that reached the treeline are gone; spent traps are cleared.
  state.wolves = state.wolves.filter((w) => {
    if (!w.fleeing) return true;
    return w.x > 60 && w.x < WORLD_W - 60 && w.y > 60 && w.y < WORLD_H - 60;
  });
  state.buildings = state.buildings.filter((b) => !(b.kind === 'trap' && b.used));
}

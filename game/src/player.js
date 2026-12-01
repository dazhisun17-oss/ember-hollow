// The wanderer: walking, gathering, swinging the hatchet, eating, building,
// and the slow drain of hunger and health that makes the nights matter.
import {
  BERRY_FOOD, FIRE_COST, FIRE_HEAL, GATHER_RANGE, GATHER_SECONDS, HUNGER_DRAIN,
  NODE_RESOURCE, PLAYER_RADIUS, PLAYER_SPEED, STARVE_DAMAGE, SWING_ACTIVE,
  SWING_ARC, SWING_COOLDOWN, SWING_RANGE, TRAP_COST, WORLD_H, WORLD_W,
} from './config.js';
import { addMessage, burst, nearFire, nearestNode } from './world.js';
import {
  playBuild, playChop, playEat, playPickup, playSwing,
} from './audio.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function tryBuild(state, kind) {
  const p = state.player;
  const cost = kind === 'fire' ? FIRE_COST : TRAP_COST;
  const have = Object.entries(cost).every(([res, n]) => p.inv[res] >= n);
  if (!have) {
    const need = Object.entries(cost).map(([res, n]) => `${n} ${res}`).join(' + ');
    addMessage(state, `Need ${need} to build a ${kind === 'fire' ? 'campfire' : 'spike trap'}`, '#ffb066');
    return;
  }
  for (const [res, n] of Object.entries(cost)) p.inv[res] -= n;
  state.buildings.push({ kind, x: p.x, y: p.y, lit: true });
  state.stats.built += 1;
  burst(state, p.x, p.y, kind === 'fire' ? '#ffb347' : '#c9a06a', 14);
  addMessage(state, kind === 'fire' ? 'Campfire built — its light keeps wolves back' : 'Spike trap set', '#ffe9a8');
  playBuild();
}

function swingHits(state) {
  const p = state.player;
  let hit = false;
  for (const w of state.wolves) {
    if (w.hp <= 0 || w.fleeing) continue;
    const dx = w.x - p.x;
    const dy = w.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > SWING_RANGE + 14) continue;
    let ang = Math.atan2(dy, dx) - p.face;
    while (ang > Math.PI) ang -= Math.PI * 2;
    while (ang < -Math.PI) ang += Math.PI * 2;
    if (Math.abs(ang) > SWING_ARC) continue;
    hit = true;
    w.hp -= 1;
    const push = 190;
    w.x += (dx / (d || 1)) * push * 0.12;
    w.y += (dy / (d || 1)) * push * 0.12;
    w.stagger = 0.5;
    burst(state, w.x, w.y, '#cfd6dd', 6);
    if (w.hp <= 0) {
      w.fleeing = true;
      state.stats.wolvesDriven += 1;
      addMessage(state, 'Wolf driven off!', '#cfe8ff');
    }
  }
  return hit;
}

function swing(state) {
  const p = state.player;
  if (p.swingCd > 0) return;
  p.swingCd = SWING_COOLDOWN;
  p.swingT = SWING_ACTIVE;
  playSwing();
  swingHits(state);
}

function gather(state, dt, input) {
  const p = state.player;
  const target = nearestNode(state, p.x, p.y, GATHER_RANGE);
  if (!target) {
    p.gatherT = 0;
    p.gatherTarget = null;
    if (input.interactPressed()) swing(state);
    return;
  }
  p.face = Math.atan2(target.y - p.y, target.x - p.x);
  if (!input.interactHeld()) {
    p.gatherT = Math.max(0, p.gatherT - dt * 2);
    return;
  }
  p.gatherTarget = target;
  p.gatherT += dt;
  const need = GATHER_SECONDS[target.kind];
  if (p.gatherT >= need) {
    p.gatherT = 0;
    target.amount -= 1;
    const res = NODE_RESOURCE[target.kind];
    p.inv[res] += 1;
    state.stats.gathered += 1;
    burst(state, target.x, target.y, target.kind === 'tree' ? '#8a5a2b' : target.kind === 'rock' ? '#9aa0a6' : target.kind === 'bush' ? '#d94f4f' : '#c9d66b', 7);
    if (target.kind === 'tree' || target.kind === 'rock') playChop();
    else playPickup();
    if (target.amount <= 0) state.nodes.splice(state.nodes.indexOf(target), 1);
  }
}

/** Move the player one step: walk, gather, swing, eat and build. */
export function updatePlayer(state, dt, input) {
  const p = state.player;
  const mv = input.moveVector();
  p.moving = mv.x !== 0 || mv.y !== 0;
  if (p.moving) {
    p.x = clamp(p.x + mv.x * PLAYER_SPEED * dt, PLAYER_RADIUS + 8, WORLD_W - PLAYER_RADIUS - 8);
    p.y = clamp(p.y + mv.y * PLAYER_SPEED * dt, PLAYER_RADIUS + 8, WORLD_H - PLAYER_RADIUS - 8);
    p.face = Math.atan2(mv.y, mv.x);
    p.gatherT = 0;
    p.gatherTarget = null;
  }
  if (p.swingCd > 0) p.swingCd -= dt;
  if (p.swingT > 0) p.swingT -= dt;

  if (input.wasPressed('Space')) swing(state);
  gather(state, dt, input);

  if (input.wasPressed('KeyQ')) {
    if (p.inv.berries > 0 && p.hunger < 100) {
      p.inv.berries -= 1;
      p.hunger = Math.min(100, p.hunger + BERRY_FOOD);
      addMessage(state, 'Ate a berry (+hunger)', '#ffb3c1');
      playEat();
    } else if (p.inv.berries <= 0) {
      addMessage(state, 'No berries — gather from a bush', '#ffb066');
    }
  }
  if (input.wasPressed('Digit1')) tryBuild(state, 'fire');
  if (input.wasPressed('Digit2')) tryBuild(state, 'trap');

  // Hunger always drains; an empty belly eats health instead.
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
  if (p.hunger <= 0) p.hp -= STARVE_DAMAGE * dt;
  // A campfire's warmth slowly mends the wanderer.
  if (nearFire(state, p.x, p.y) && p.hp > 0 && p.hp < 100) p.hp = Math.min(100, p.hp + FIRE_HEAL * dt);
}

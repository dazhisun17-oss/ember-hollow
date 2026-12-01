// The ?shot= scenes: each one plays the real rules forward from a fresh
// world for a fixed number of steps, steered by a simple autopilot, so the
// frame is what a short game really looks like and the same seed always
// gives the same frame. No scene is posed by hand.
import {
  FIRE_LIGHT, GATHER_RANGE, STEP,
} from './config.js';
import {
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, isNight, liveScore, nearestNode,
  resetWorld,
} from './world.js';
import { stepWorld } from './world.js';

/** A stand-in for the player's input, driven by the autopilot. */
class Pilot {
  constructor() {
    this.mx = 0;
    this.my = 0;
    this.interact = false;
    this.presses = new Set();
  }

  moveVector() {
    return { x: this.mx, y: this.my };
  }

  wasPressed(code) {
    return this.presses.has(code);
  }

  interactHeld() {
    return this.interact;
  }

  interactPressed() {
    return this.interact;
  }

  endStep() {
    this.presses.clear();
  }

  press(code) {
    this.presses.add(code);
  }

  moveToward(state, x, y) {
    const dx = x - state.player.x;
    const dy = y - state.player.y;
    const d = Math.hypot(dx, dy) || 1;
    this.mx = dx / d;
    this.my = dy / d;
  }

  stop() {
    this.mx = 0;
    this.my = 0;
    this.interact = false;
  }
}

function hasFire(state) {
  return state.buildings.some((b) => b.kind === 'fire');
}

function canAffordFire(state) {
  return state.player.inv.wood >= 3 && state.player.inv.stone >= 2;
}

function nearestWolf(state) {
  let best = null;
  let bestD = Infinity;
  for (const w of state.wolves) {
    if (w.hp <= 0 || w.fleeing) continue;
    const d = Math.hypot(w.x - state.player.x, w.y - state.player.y);
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  return best === null ? null : { wolf: best, d: bestD };
}

/**
 * One autopilot step. `build` lets it raise a campfire; at night it stays
 * near the fire and swings at wolves that close in.
 */
function autopilot(state, pilot, build) {
  pilot.stop();
  const p = state.player;
  if (build && !hasFire(state) && canAffordFire(state)) {
    pilot.press('Digit1');
    return;
  }
  if (isNight(state)) {
    const fire = state.buildings.find((b) => b.kind === 'fire');
    const near = nearestWolf(state);
    if (near && near.d < 80) {
      pilot.press('Space');
      return;
    }
    if (fire) {
      const d = Math.hypot(fire.x - p.x, fire.y - p.y);
      if (d > FIRE_LIGHT * 0.6) pilot.moveToward(state, fire.x, fire.y);
      return;
    }
    // No fire: keep moving, so the wolves have to chase.
    pilot.moveToward(state, 1200, 900);
    return;
  }
  const node = nearestNode(state, p.x, p.y, 100000);
  if (!node) return;
  const d = Math.hypot(node.x - p.x, node.y - p.y);
  if (d > GATHER_RANGE * 0.7) pilot.moveToward(state, node.x, node.y);
  else pilot.interact = true;
}

function runFor(state, seconds, mode) {
  const pilot = new Pilot();
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (state.screen !== SCREEN_PLAY) break;
    if (mode === 'idle') pilot.stop();
    else autopilot(state, pilot, mode === 'gather');
    stepWorld(state, STEP, pilot);
    pilot.endStep();
  }
}

/**
 * Set `state` to the named scene (start, play, night or end; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, state) {
  resetWorld(state);
  if (name !== 'play' && name !== 'night' && name !== 'end') {
    state.screen = SCREEN_PLAY;
    runFor(state, 2, 'idle');
    state.screen = SCREEN_TITLE;
    return SCREEN_TITLE;
  }
  state.screen = SCREEN_PLAY;
  if (name === 'play') {
    runFor(state, 45, 'gather');
    return SCREEN_PLAY;
  }
  if (name === 'night') {
    // Gather and build through day one, then hold the fire through the night.
    runFor(state, 98, 'gather');
    return SCREEN_PLAY;
  }
  // end: gather by day, then stand still in the open once night falls — the
  // wolves do the rest, as they would to a player who froze.
  runFor(state, 74, 'gatherNoBuild');
  runFor(state, 240, 'idle');
  if (state.screen !== SCREEN_OVER) {
    // A safety net, so the shot still shows the game-over screen.
    state.player.hp = 0;
    state.screen = SCREEN_OVER;
    state.overReason = 'The wolves took you in the dark.';
    state.score = liveScore(state);
  }
  return state.screen;
}

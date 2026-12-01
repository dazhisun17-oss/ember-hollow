// The island and everything on it: the state a fresh game starts from, the
// day/night clock, the things that grow on the island, and the step that
// moves the whole simulation forward one tick.
import {
  CYCLE_SECONDS, DAY_SECONDS, FIRE_LIGHT, NIGHTS_TO_WIN, NIGHT_SECONDS,
  WORLD_H, WORLD_W, extraWolfEverySeconds, wolvesForNight,
} from './config.js';
import { chance, makeRng, pick, range } from './random.js';
import { updatePlayer } from './player.js';
import { spawnWolves, updateWolves } from './wolves.js';
import { playDawn, playGameOver } from './audio.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const NODE_SPOTS = { tree: 26, rock: 16, bush: 12, grass: 22 };

/** A fresh world for `seed`: the player in the middle of the clearing. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    time: 0,
    screen: SCREEN_TITLE,
    score: 0,
    player: {
      x: WORLD_W / 2, y: WORLD_H / 2, face: -Math.PI / 2, moving: false,
      hp: 100, hunger: 100, swingT: 0, swingCd: 0, hurtT: 0,
      gatherT: 0, gatherTarget: null,
      inv: { wood: 0, stone: 0, berries: 0, fibre: 0 },
    },
    nodes: [],
    buildings: [],
    wolves: [],
    particles: [],
    messages: [],
    stats: { gathered: 0, built: 0, wolvesDriven: 0, nightsSurvived: 0 },
    nightSpawned: 0,
    nightExtraAt: 0,
    shake: 0,
    stars: [],
    flowers: [],
    overReason: '',
  };
  scatterNodes(state);
  // A pond in the north-west, flowers and stars placed once, by the seed.
  state.pond = { x: 430, y: 380, rx: 190, ry: 120 };
  for (let i = 0; i < 90; i += 1) {
    state.flowers.push({
      x: range(rng, 60, WORLD_W - 60), y: range(rng, 60, WORLD_H - 60),
      c: pick(rng, ['#e8e36a', '#e89ac0', '#f2f2f2', '#d98a4b']),
    });
  }
  for (let i = 0; i < 110; i += 1) {
    state.stars.push({
      x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H),
      r: range(rng, 0.6, 1.8), tw: range(rng, 0, Math.PI * 2),
    });
  }
  return state;
}

export function resetWorld(state) {
  const fresh = createWorld(state.seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

function scatterNodes(state) {
  const rng = state.rng;
  const taken = [];
  const farFrom = (x, y, min) => taken.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > min * min);
  for (const [kind, count] of Object.entries(NODE_SPOTS)) {
    for (let i = 0; i < count; i += 1) {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 40; tries += 1) {
        x = range(rng, 90, WORLD_W - 90);
        y = range(rng, 90, WORLD_H - 90);
        if (farFrom(x, y, 64) && Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) > 130) break;
      }
      taken.push({ x, y });
      state.nodes.push({ kind, x, y, amount: kind === 'tree' ? 3 : kind === 'rock' ? 3 : kind === 'bush' ? 3 : 2, wobble: range(rng, 0, Math.PI * 2) });
    }
  }
}

function growBack(state) {
  // Each dawn a few new bushes and grass push up, so the island keeps giving.
  const rng = state.rng;
  for (let i = 0; i < 4; i += 1) {
    const kind = chance(rng, 0.5) ? 'bush' : 'grass';
    state.nodes.push({
      kind, x: range(rng, 120, WORLD_W - 120), y: range(rng, 120, WORLD_H - 120),
      amount: kind === 'bush' ? 3 : 2, wobble: range(rng, 0, Math.PI * 2),
    });
  }
}

/** Seconds into the current cycle, and which night the player is on. */
export function cycleInfo(state) {
  const t = state.time % CYCLE_SECONDS;
  const nightNumber = Math.floor(state.time / CYCLE_SECONDS) + 1;
  return { t, night: t >= DAY_SECONDS, nightNumber };
}

/** How dark the world is, 0 in full day and 1 in full night. */
export function darkness(state) {
  const { t, night } = cycleInfo(state);
  if (!night) {
    const dusk = DAY_SECONDS - t;
    return dusk < 8 ? (8 - dusk) / 8 : 0;
  }
  const dawn = t - DAY_SECONDS;
  return dawn < 8 ? 1 - dawn / 8 : 1;
}

export function isNight(state) {
  return cycleInfo(state).night;
}

/** The nearest gatherable node to (x, y) within range, or null. */
export function nearestNode(state, x, y, rangePx) {
  let best = null;
  let bestD = rangePx;
  for (const node of state.nodes) {
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

export function addMessage(state, text, color = '#fff') {
  const last = state.messages[state.messages.length - 1];
  if (last && last.text === text) {
    // The same warning twice in a row is one warning, refreshed.
    last.t = 0;
    return;
  }
  state.messages.push({ text, color, t: 0 });
  if (state.messages.length > 4) state.messages.shift();
}

/** The score so far: nights survived, things gathered, wolves driven off. */
export function liveScore(state) {
  return state.stats.nightsSurvived * 100 + state.stats.gathered * 5 + state.stats.wolvesDriven * 10;
}

export function burst(state, x, y, color, n = 8) {
  for (let i = 0; i < n; i += 1) {
    const a = state.rng() * Math.PI * 2;
    state.particles.push({
      x, y, vx: Math.cos(a) * range(state.rng, 30, 90), vy: Math.sin(a) * range(state.rng, 30, 90),
      life: range(state.rng, 0.3, 0.7), max: 0.7, color, r: range(state.rng, 2, 4),
    });
  }
}

function stepClock(state, dt) {
  const before = cycleInfo(state);
  state.time += dt;
  const after = cycleInfo(state);
  if (!before.night && after.night) {
    // Night falls: the wolves come out of the treeline.
    state.nightSpawned = 0;
    state.nightExtraAt = state.time + extraWolfEverySeconds();
    spawnWolves(state, wolvesForNight(after.nightNumber));
    addMessage(state, `Night ${after.nightNumber} falls — the wolves are out`, '#ffb066');
  }
  if (before.night && !after.night) {
    // Dawn: the wolves melt away, the island grows back a little.
    state.stats.nightsSurvived = after.nightNumber - 1;
    for (const w of state.wolves) w.fleeing = true;
    growBack(state);
    playDawn();
    addMessage(state, `Dawn of day ${after.nightNumber} — you survived the night`, '#ffe9a8');
    if (after.nightNumber > NIGHTS_TO_WIN) {
      state.screen = SCREEN_WIN;
      state.score = liveScore(state);
    }
  }
  if (state.screen === SCREEN_PLAY && after.night && state.time > state.nightExtraAt && state.wolves.length < wolvesForNight(after.nightNumber) + 2) {
    state.nightExtraAt = state.time + extraWolfEverySeconds();
    spawnWolves(state, 1);
  }
}

/** Advance the whole simulation by `dt` seconds with the given input. */
export function stepWorld(state, dt, input) {
  if (state.screen !== SCREEN_PLAY) return;
  stepClock(state, dt);
  if (state.screen !== SCREEN_PLAY) return;
  updatePlayer(state, dt, input);
  updateWolves(state, dt);
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const m of state.messages) m.t += dt;
  state.messages = state.messages.filter((m) => m.t < 3.2);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3);
  if (state.player.hurtT > 0) state.player.hurtT -= dt;
  if (state.player.hp <= 0) {
    state.player.hp = 0;
    state.screen = SCREEN_OVER;
    state.overReason = state.player.hunger <= 0 ? 'Hunger took you in the dark.' : 'The wolves took you in the dark.';
    state.score = liveScore(state);
    playGameOver();
  }
}

/** Is the player close enough to a lit campfire to feel its warmth? */
export function nearFire(state, x, y) {
  return state.buildings.some((b) => b.kind === 'fire' && Math.hypot(b.x - x, b.y - y) < FIRE_LIGHT);
}

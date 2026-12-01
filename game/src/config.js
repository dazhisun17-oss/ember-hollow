// Ember Hollow tuning: every number the game balances on lives here, so a
// change to the feel of a night is one edit, not a hunt through the code.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const STEP = 1 / 60;

// One full day is 75 s of light and 45 s of dark; survive three nights.
export const DAY_SECONDS = 75;
export const NIGHT_SECONDS = 45;
export const CYCLE_SECONDS = DAY_SECONDS + NIGHT_SECONDS;
export const NIGHTS_TO_WIN = 3;
export const DUSK_SECONDS = 8;

export const PLAYER_SPEED = 178;
export const PLAYER_RADIUS = 14;

export const GATHER_RANGE = 80;
export const GATHER_SECONDS = { tree: 1.1, rock: 1.1, bush: 0.8, grass: 0.6 };
export const NODE_YIELD = { tree: 3, rock: 3, bush: 3, grass: 2 };
export const NODE_RESOURCE = { tree: 'wood', rock: 'stone', bush: 'berries', grass: 'fibre' };

export const FIRE_COST = { wood: 3, stone: 2 };
export const TRAP_COST = { wood: 2 };
export const FIRE_LIGHT = 180;
export const FIRE_HEAL = 2.5;
export const LANTERN_LIGHT = 155;

export const SWING_RANGE = 68;
export const SWING_ARC = 1.25;
export const SWING_COOLDOWN = 0.45;
export const SWING_ACTIVE = 0.18;

export const WOLF_SPEED = 132;
export const WOLF_HP = 3;
export const WOLF_BITE = 12;
export const WOLF_BITE_COOLDOWN = 1.0;
export const WOLF_FLEE = 170;
export const TRAP_DAMAGE = 25;
export const TRAP_RADIUS = 26;

export const HUNGER_DRAIN = 100 / 300;
export const BERRY_FOOD = 28;
export const STARVE_DAMAGE = 2;

// Wolves per night, and the extra ones that slip in as a night wears on.
export function wolvesForNight(night) {
  return Math.min(2 + night, 6);
}
export function extraWolfEverySeconds() {
  return 25;
}

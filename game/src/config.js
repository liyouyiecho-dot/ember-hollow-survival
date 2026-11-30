// Ember Hollow — tuning numbers and colours in one place.
// Top-down 1280x720 field. The right panel (x 1008..1256) is the survival
// panel; the playable clearing is x 24..984, y 56..700. One day/night cycle
// is DAY_LEN + NIGHT_LEN seconds; survive 3 cycles with a campfire and a
// shelter built to win.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const DAY_LEN = 42;
export const NIGHT_LEN = 30;
export const CYCLE_LEN = DAY_LEN + NIGHT_LEN;
export const DAYS_TO_WIN = 3;
export const PLAYER = { speed: 205, radius: 16, health: 100, maxHealth: 100, hunger: 100, maxHunger: 100, attackDamage: 15, attackRange: 72, attackCooldown: 0.45, gatherRange: 58, gatherCooldown: 0.45 };
export const HUNGER = { drainDay: 0.55, drainNight: 0.75, starveDamage: 2.0, eatRestore: 25, eatHeal: 5 };
export const WOLF = { health: 40, speed: 168, biteDamage: 12, biteCooldown: 0.85, chaseRange: 430, attackRange: 30 };
export const ALPHA = { health: 70, speed: 182, biteDamage: 14, biteCooldown: 0.85 };
export const CAMPFIRE = { wood: 5, stone: 3, repelRadius: 135, healRate: 0.6 };
export const SHELTER = { wood: 8, stone: 5, repelRadius: 100, healRate: 1.0 };
export const NODE = { hits: 3, woodPerHit: 2, stonePerHit: 2, foodPerHit: 2, respawnDelay: 9 };
export const PALETTE = {
  backdrop: '#0e1a12',
  grassDay: '#5da24a', grassDay2: '#6fb457', grassNight: '#2c4a3a', grassNight2: '#24402f',
  dirt: '#8a6b45', trunk: '#6b4423', leaf: '#2f7a33', leafLight: '#4da34d', pine: '#1f5c2e',
  rock: '#8d9499', rockDark: '#6b7280', berry: '#c0392b', berryBush: '#2e6b2f',
  panel: 'rgba(14,26,18,0.92)', panelEdge: '#d8a24a', text: '#f5ecd7', muted: '#b9c4a9',
  gold: '#f2c94c', hpGood: '#5ec97a', hpBad: '#e5534b', hungerGood: '#f5a623', hungerBad: '#e5534b',
  sun: '#ffd94d', moon: '#e8ecf5', star: '#ffffff',
  fire: '#ff8c2e', fireCore: '#ffd94d', fireGlow: 'rgba(255,140,46,0.28)',
  shelterWood: '#8a5a2e', shelterRoof: '#6b4423', shelterDark: '#4a2c14',
  playerSkin: '#f2c9a0', playerCloth: '#3f6fb5', playerHood: '#2c4f86',
  wolf: '#7a7f8a', wolfDark: '#565b66', wolfEye: '#ff5a4a',
  nightOverlay: 'rgba(10,16,48,0.42)', duskOverlay: 'rgba(30,20,60,0.18)',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'ember-hollow.best';

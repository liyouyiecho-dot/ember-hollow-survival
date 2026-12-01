export const VIEW = { width: 1280, height: 720 };
export const CLEARING = { left: 48, right: 1232, top: 247, bottom: 625 };
export const CLOCK = { day: 42, night: 30, cycles: 3 };
export const HUNGER = { day: 0.55, night: 0.75, starvation: 2 };
export const BERRY = { hunger: 25, health: 5 };
export const HARVEST = { yield: 2, hits: 3, regrow: 9, reach: 72, interval: 0.33 };

export const BUILDINGS = {
  fire: { name: 'Campfire', wood: 5, stone: 3, radius: 135 },
  shelter: { name: 'Shelter', wood: 8, stone: 5, radius: 100 },
};

export const WOLVES = {
  wolf: { health: 40, speed: 168, bite: 12 },
  alpha: { health: 70, speed: 182, bite: 14 },
};

export const PACKS = [[3, 0], [4, 1], [5, 2]];
export const PLAYER_SPEED = 213;
export const AXE = { damage: 20, reach: 65, interval: 0.56, hitArc: Math.PI * 0.73 };

export const LIMIT = (value, min, max) => Math.max(min, Math.min(max, value));
export const distance = (first, second) => Math.hypot(first.x - second.x, first.y - second.y);

export function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x9e3779b9) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 16), 0x21f0aaad);
    mixed = Math.imul(mixed ^ (mixed >>> 15), 0x735a2d97);
    return ((mixed ^ (mixed >>> 15)) >>> 0) / 4294967296;
  };
}

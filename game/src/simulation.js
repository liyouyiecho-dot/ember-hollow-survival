import {
  AXE, BERRY, BUILDINGS, CLEARING, CLOCK, HARVEST, HUNGER, LIMIT, PACKS,
  PLAYER_SPEED, WOLVES, distance, randomStream,
} from './rules.js';

const TAU = Math.PI * 2;
const NEUTRAL = { x: 0, y: 0 };

export function makeRun(seed) {
  const run = {
    seed, rng: randomStream(seed), time: 0, phaseTime: 0, phase: 'day', day: 1, status: 'active',
    player: { x: 640, y: 411, facing: 0, walking: false, health: 100, hunger: 100, swing: 0, work: 0, hurt: 0 },
    bag: { wood: 0, stone: 0, berries: 0 },
    gathered: { wood: 0, stone: 0, berries: 0 },
    camp: { fire: null, shelter: null }, nodes: [], wolves: [], effects: [], sounds: [],
    kills: 0, note: '', noteTime: 0,
  };
  for (const [kind, count] of [['wood', 10], ['stone', 8], ['berries', 8]]) {
    for (let index = 0; index < count; index++) run.nodes.push(newNode(run, kind));
  }
  return run;
}

function newNode(run, kind, previous) {
  let best;
  let bestSpacing = -Infinity;
  for (let attempt = 0; attempt < 45; attempt++) {
    const spot = {
      x: 101 + run.rng() * 1078,
      y: 257 + run.rng() * 339,
    };
    const obstacles = [...run.nodes, ...Object.values(run.camp).filter(Boolean), run.player];
    const spacing = Math.min(...obstacles.map(other => distance(spot, other)), previous ? distance(spot, previous) / 2 : Infinity);
    if (spacing > bestSpacing) {
      bestSpacing = spacing;
      best = spot;
    }
    if (spacing > 72) break;
  }
  return { ...best, kind, hits: HARVEST.hits, regrow: 0, variant: run.rng() };
}

export function makeWolf(x, y, kind, direction = 0, patrol = false) {
  return {
    x, y, kind, patrol, health: WOLVES[kind].health, facing: direction,
    gait: direction, cooldown: 0, flash: 0, alert: false, retreat: false, home: { x, y },
  };
}

function addPack(run) {
  const [normal, alphas] = PACKS[run.day - 1];
  const shift = run.rng() * TAU;
  run.wolves = Array.from({ length: normal + alphas }, (_, index) => {
    const angle = index * TAU / (normal + alphas) + shift + (run.rng() - 0.5) * 0.26;
    const x = 640 + Math.cos(angle) * 580;
    const y = 436 + Math.sin(angle) * 183;
    return makeWolf(x, y, index < normal ? 'wolf' : 'alpha', angle + Math.PI);
  });
  const warning = run.day === 1 ? 'The pack is closing in.' : 'Alpha wolves ignore firelight.';
  inform(run, `Night ${run.day}. ${warning}`, 'howl', 4);
}

function changePhase(run) {
  run.phaseTime = 0;
  if (run.phase === 'day') {
    run.phase = 'night';
    addPack(run);
    return;
  }
  if (run.day === CLOCK.cycles) {
    run.phaseTime = CLOCK.night;
    run.status = run.camp.fire && run.camp.shelter ? 'won' : 'incomplete';
    run.sounds.push(run.status === 'won' ? 'victory' : 'fall');
    return;
  }
  run.day++;
  run.phase = 'day';
  const fromWest = run.rng() < 0.5;
  run.wolves = [makeWolf(fromWest ? 158 : 1122, 260 + run.rng() * 280, 'wolf', fromWest ? 0 : Math.PI, true)];
  inform(run, `Day ${run.day}. A lone wolf patrols the clearing.`, 'dawn', 4);
}

function inform(run, message, sound, duration = 2.25) {
  run.note = message;
  run.noteTime = duration;
  if (sound) run.sounds.push(sound);
}

export function nearbyNode(run, point = run.player, reach = HARVEST.reach) {
  let closest = null;
  let best = reach;
  for (const node of run.nodes) {
    if (node.hits === 0) continue;
    const gap = distance(node, point);
    if (gap <= best) {
      best = gap;
      closest = node;
    }
  }
  return closest;
}

function harvest(run, target) {
  const player = run.player;
  if (player.work > 0 || player.swing > 0) return;
  const node = target ? nearbyNode(run, target, 12) ?? run.nodes.filter(node => {
    const tree = node.kind === 'wood';
    const scale = 0.77 + node.variant * 0.42;
    return node.hits > 0 && Math.abs(node.x - target.x) <= (tree ? 34 * scale : 31) &&
      target.y >= node.y - (tree ? 99 * scale : 38) && target.y <= node.y + 12;
  }).sort((first, second) => second.y - first.y)[0] : nearbyNode(run);
  if (!node || distance(node, player) > HARVEST.reach) {
    inform(run, 'Move closer to a tree, rock, or berry bush.');
    return;
  }
  player.work = HARVEST.interval;
  player.facing = Math.atan2(node.y - player.y, node.x - player.x);
  run.bag[node.kind] += HARVEST.yield;
  run.gathered[node.kind] += HARVEST.yield;
  node.hits--;
  if (node.hits === 0) node.regrow = HARVEST.regrow;
  run.effects.push({ x: node.x, y: node.y - 18, text: `+${HARVEST.yield} ${node.kind}`, time: 0.8 });
  run.sounds.push(node.kind === 'wood' ? 'chop' : node.kind === 'stone' ? 'mine' : 'pick');
}

function erect(run) {
  const kind = !run.camp.fire ? 'fire' : !run.camp.shelter ? 'shelter' : null;
  if (kind === null) {
    inform(run, 'The campfire and shelter are ready.');
    return;
  }
  const { name, wood, stone } = BUILDINGS[kind];
  if (run.bag.wood < wood || run.bag.stone < stone) {
    inform(run, `${name} needs ${wood} wood and ${stone} stone.`);
    return;
  }
  let { x, y } = run.player;
  if (kind === 'shelter' && distance(run.player, run.camp.fire) < 86) {
    x = run.camp.fire.x + (run.camp.fire.x < 640 ? 100 : -100);
  }
  run.bag.wood -= wood;
  run.bag.stone -= stone;
  run.camp[kind] = { x, y };
  inform(run, `${name} built.`, 'build');
}

function eat(run) {
  if (run.bag.berries === 0) {
    inform(run, 'Your berry pouch is empty.');
    return;
  }
  run.bag.berries--;
  run.player.hunger = Math.min(100, run.player.hunger + BERRY.hunger);
  run.player.health = Math.min(100, run.player.health + BERRY.health);
  inform(run, '+25 hunger and +5 health', 'eat');
}

function swingAxe(run) {
  const player = run.player;
  if (player.swing > 0 || player.work > 0) return;
  const target = run.wolves.filter(wolf => distance(wolf, player) < AXE.reach + 12)
    .sort((first, second) => distance(first, player) - distance(second, player))[0];
  if (target) player.facing = Math.atan2(target.y - player.y, target.x - player.x);
  player.swingAngle = player.facing;
  player.swing = AXE.interval;
  let hit = false;
  for (const wolf of run.wolves) {
    const angle = Math.atan2(wolf.y - player.y, wolf.x - player.x) - player.swingAngle;
    if (distance(wolf, player) > AXE.reach || Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) > AXE.hitArc) continue;
    wolf.health -= AXE.damage;
    wolf.flash = 0.2;
    wolf.cooldown = Math.max(wolf.cooldown, 0.23);
    hit = true;
  }
  const remaining = run.wolves.filter(wolf => wolf.health > 0);
  run.kills += run.wolves.length - remaining.length;
  run.wolves = remaining;
  run.sounds.push(hit ? 'hit' : 'swing');
}

function movePlayer(run, action, dt) {
  const player = run.player;
  const move = action.move ?? NEUTRAL;
  const length = Math.hypot(move.x, move.y);
  player.walking = length > 0;
  if (player.walking) {
    if (player.swing === 0 && player.work === 0) player.facing = Math.atan2(move.y, move.x);
    const pace = PLAYER_SPEED * dt / Math.max(1, length);
    player.x = LIMIT(player.x + move.x * pace, CLEARING.left, CLEARING.right);
    player.y = LIMIT(player.y + move.y * pace, CLEARING.top, CLEARING.bottom);
  }
  player.work = Math.max(0, player.work - dt);
  player.swing = Math.max(0, player.swing - dt);
  player.hurt = Math.max(0, player.hurt - dt);
}

function moveWolves(run, dt) {
  const player = run.player;
  for (const wolf of run.wolves) {
    const kind = WOLVES[wolf.kind];
    wolf.cooldown = Math.max(0, wolf.cooldown - dt);
    wolf.flash = Math.max(0, wolf.flash - dt);
    const ward = Object.entries(run.camp).find(([name, structure]) => structure &&
      (name === 'shelter' || wolf.kind === 'wolf') && distance(wolf, structure) < BUILDINGS[name].radius);
    const gap = distance(wolf, player);
    wolf.alert = !wolf.patrol || gap < (wolf.alert ? 245 : 155);
    wolf.retreat = Boolean(ward);
    let angle;
    let pace;
    if (ward) {
      angle = Math.atan2(wolf.y - ward[1].y, wolf.x - ward[1].x);
      pace = kind.speed;
    } else if (wolf.alert) {
      const wobble = gap > 95 ? 0.34 * Math.sin(run.time * 3.6 + wolf.gait) : 0;
      angle = Math.atan2(player.y - wolf.y, player.x - wolf.x) + wobble;
      pace = gap > 28 ? kind.speed : 0;
      if (gap < 35 && wolf.cooldown === 0 && player.hurt === 0) {
        player.health -= kind.bite;
        player.hurt = 0.24;
        wolf.cooldown = 0.72;
        run.sounds.push('bite');
      }
    } else {
      const roamX = wolf.home.x + 127 * Math.cos(run.time * 0.32 + wolf.gait);
      const roamY = wolf.home.y + 85 * Math.sin(run.time * 0.53 + wolf.gait);
      angle = Math.atan2(roamY - wolf.y, roamX - wolf.x);
      pace = Math.min(kind.speed * 0.41, Math.hypot(roamX - wolf.x, roamY - wolf.y) * 3);
    }
    let horizontal = Math.cos(angle) * pace;
    let vertical = Math.sin(angle) * pace;
    for (const other of run.wolves) {
      if (wolf === other) continue;
      const spacing = distance(wolf, other);
      if (spacing > 0 && spacing < 37) {
        horizontal += (wolf.x - other.x) * (37 - spacing) / spacing * 4;
        vertical += (wolf.y - other.y) * (37 - spacing) / spacing * 4;
      }
    }
    const ratio = Math.max(1, Math.hypot(horizontal, vertical) / kind.speed);
    if (Math.abs(horizontal) + Math.abs(vertical) > 1) wolf.facing = Math.atan2(vertical, horizontal);
    wolf.x = LIMIT(wolf.x + horizontal * dt / ratio, 32, 1248);
    wolf.y = LIMIT(wolf.y + vertical * dt / ratio, 242, 634);
  }
}

function updateSlice(run, dt, action) {
  run.time += dt;
  run.phaseTime += dt;
  run.noteTime = Math.max(0, run.noteTime - dt);
  movePlayer(run, action, dt);
  for (let index = 0; index < run.nodes.length; index++) {
    const node = run.nodes[index];
    if (!node.hits) {
      node.regrow -= dt;
      if (node.regrow <= 1e-9) run.nodes[index] = newNode(run, node.kind, node);
    }
  }
  run.effects = run.effects.filter(effect => (effect.time -= dt) > 0);
  if (action.build) erect(run);
  if (action.eat) eat(run);
  if (action.attack) swingAxe(run);
  if (action.gather || action.point) harvest(run, action.point);

  const player = run.player;
  const rate = HUNGER[run.phase];
  const starving = Math.max(0, dt - player.hunger / rate);
  player.hunger = Math.max(0, player.hunger - rate * dt);
  if (run.camp.fire && distance(player, run.camp.fire) < BUILDINGS.fire.radius) {
    player.health = Math.min(100, player.health + 0.85 * (dt - starving));
  }
  player.health -= starving * HUNGER.starvation;
  if (player.health > 0) moveWolves(run, dt);
  if (player.health <= 0) {
    player.health = 0;
    run.status = 'lost';
    run.sounds.push('fall');
  }
}

// The browser uses fixed steps. Splitting a step at dusk or dawn keeps the clock and hunger exact.
export function advance(run, seconds, action = {}) {
  let left = seconds;
  while (left > 1e-9 && run.status === 'active') {
    const untilChange = CLOCK[run.phase] - run.phaseTime;
    const slice = Math.min(left, untilChange, 1 / 60);
    updateSlice(run, slice, action);
    left -= slice;
    action = { move: action.move, attack: action.attack, gather: action.gather };
    if (run.status === 'active' && untilChange - slice <= 1e-9) changePhase(run);
  }
}

export function score(run) {
  return Math.round(run.time * 10) + run.kills * 65 + Object.values(run.camp).filter(Boolean).length * 120 +
    (run.status === 'won' ? 600 : 0);
}

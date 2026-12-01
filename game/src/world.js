// Ember Hollow rules and state — no drawing, no browser in here.
// A top-down clearing: the survivor chops trees, mines rocks and
// picks bushes, builds a campfire and a shelter, and fights the wolves
// that hunt at night. Hunger always drains; at zero it eats health.
// Win: live through 3 full day/night cycles with both a campfire and
// a shelter standing. Lose: health or hunger reaches zero.
import { ALPHA, CAMPFIRE, CYCLE_LEN, DAY_LEN, DAYS_TO_WIN, HUNGER, NODE, PLAYER, SHELTER, WOLF } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_GATHER = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;
export const EVENT_BUILD = 16;
export const EVENT_EAT = 32;
export const EVENT_SLAY = 64;

function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function createWorld(random) {
  const player = {
    x: 480, y: 380,
    health: PLAYER.health, hunger: PLAYER.hunger,
    wood: 0, stone: 0, food: 0,
    facing: 1, gatherTimer: 0, attackTimer: 0,
    swingTimer: 0, swingAngle: 0, invuln: 0, bob: 0, moving: false,
  };
  const state = {
    player,
    trees: [], rocks: [], bushes: [],
    wolves: [], campfires: [], shelters: [],
    parts: [], floaters: [],
    score: 0, slain: 0, gathered: 0, built: 0,
    elapsed: 0, time: 0, day: 1, prevDay: 1,
    isNight: false, cyclePos: 0, nightSpawned: false,
    aim: { x: 640, y: 380 },
    message: '', messageTimer: 0,
    won: false, over: false, overReason: '', causeOfDeath: '',
  };

  function say(msg) {
    state.message = msg;
    state.messageTimer = 3.0;
  }

  function dayNight() {
    state.cyclePos = state.elapsed % CYCLE_LEN;
    state.isNight = state.cyclePos >= DAY_LEN;
    state.day = Math.floor(state.elapsed / CYCLE_LEN) + 1;
  }

  function clearingSpot() {
    return { x: 60 + random() * 900, y: 80 + random() * 600 };
  }

  function scatterNodes() {
    state.trees = [];
    state.rocks = [];
    state.bushes = [];
    for (let i = 0; i < 11; i += 1) {
      const s = clearingSpot();
      state.trees.push({ x: s.x, y: s.y, hits: NODE.hits, maxHits: NODE.hits, respawn: 0, kind: 'tree', sway: random() * 6 });
    }
    for (let i = 0; i < 7; i += 1) {
      const s = clearingSpot();
      state.rocks.push({ x: s.x, y: s.y, hits: NODE.hits, maxHits: NODE.hits, respawn: 0, kind: 'rock', sway: 0 });
    }
    for (let i = 0; i < 7; i += 1) {
      const s = clearingSpot();
      state.bushes.push({ x: s.x, y: s.y, hits: NODE.hits, maxHits: NODE.hits, respawn: 0, kind: 'bush', sway: random() * 6 });
    }
  }

  function reset() {
    player.x = 480; player.y = 380;
    player.health = PLAYER.health; player.hunger = PLAYER.hunger;
    player.wood = 0; player.stone = 0; player.food = 0; player.facing = 1;
    player.gatherTimer = 0; player.attackTimer = 0;
    player.swingTimer = 0; player.invuln = 0; player.bob = 0;
    state.wolves.length = 0;
    state.campfires.length = 0;
    state.shelters.length = 0;
    state.parts.length = 0;
    state.floaters.length = 0;
    state.score = 0; state.slain = 0; state.gathered = 0; state.built = 0;
    state.elapsed = 0; state.time = 0;
    state.nightSpawned = false; state.prevDay = 1;
    state.aim = { x: 640, y: 380 };
    state.message = ''; state.messageTimer = 0;
    state.won = false; state.over = false;
    state.overReason = ''; state.causeOfDeath = '';
    scatterNodes();
    dayNight();
  }

  function burst(x, y, n, color, speed) {
    for (let i = 0; i < n; i += 1) {
      if (state.parts.length > 220) return;
      const a = random() * Math.PI * 2;
      const s = (0.3 + random() * 0.7) * speed;
      state.parts.push({
        x, y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30,
        life: 0.4 + random() * 0.5, max: 0.9,
        color, size: 2 + random() * 3,
      });
    }
  }

  function floatText(x, y, text, color) {
    if (state.floaters.length > 24) return;
    state.floaters.push({ x, y, text, color, life: 1.1, max: 1.1 });
  }

  function nearestNode(list, maxDist) {
    let best = null;
    let bd = maxDist;
    for (const n of list) {
      if (n.hits <= 0) continue;
      const d = dist(player.x, player.y, n.x, n.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  function nearestWolf(maxDist) {
    let best = null;
    let bd = maxDist;
    for (const w of state.wolves) {
      const d = dist(player.x, player.y, w.x, w.y);
      if (d < bd) { bd = d; best = w; }
    }
    return best;
  }

  function nearFire() {
    for (const f of state.campfires) {
      if (dist(player.x, player.y, f.x, f.y) < CAMPFIRE.repelRadius) return true;
    }
    for (const s of state.shelters) {
      if (dist(player.x, player.y, s.x, s.y) < SHELTER.repelRadius) return true;
    }
    return false;
  }

  function gather() {
    if (player.gatherTimer > 0) return 0;
    const cands = [
      nearestNode(state.trees, PLAYER.gatherRange),
      nearestNode(state.rocks, PLAYER.gatherRange),
      nearestNode(state.bushes, PLAYER.gatherRange),
    ]
      .filter(Boolean)
      .sort((a, b) => dist(player.x, player.y, a.x, a.y) - dist(player.x, player.y, b.x, b.y));
    const pick = cands[0];
    if (!pick) return 0;
    player.gatherTimer = PLAYER.gatherCooldown;
    player.swingTimer = 0.3;
    player.swingAngle = Math.atan2(pick.y - player.y, pick.x - player.x);
    pick.hits -= 1;
    if (pick.kind === 'tree') {
      player.wood += NODE.woodPerHit;
      state.gathered += NODE.woodPerHit;
      floatText(pick.x, pick.y - 30, `+${NODE.woodPerHit} wood`, '#8fd07a');
      burst(pick.x, pick.y - 10, 8, '#4da34d', 80);
    } else if (pick.kind === 'rock') {
      player.stone += NODE.stonePerHit;
      state.gathered += NODE.stonePerHit;
      floatText(pick.x, pick.y - 30, `+${NODE.stonePerHit} stone`, '#cfd8dc');
      burst(pick.x, pick.y - 10, 8, '#9aa5ab', 80);
    } else {
      player.food += NODE.foodPerHit;
      state.gathered += NODE.foodPerHit;
      floatText(pick.x, pick.y - 30, `+${NODE.foodPerHit} berries`, '#ff8a7a');
      burst(pick.x, pick.y - 10, 8, '#c0392b', 80);
    }
    if (pick.hits <= 0) {
      pick.respawn = NODE.respawnDelay;
      say(pick.kind === 'tree' ? 'Tree felled — it will regrow.'
        : pick.kind === 'rock' ? 'Rock mined out.' : 'Bush picked clean.');
    }
    return EVENT_GATHER;
  }

  function tryBuild() {
    // Builds the next missing structure at the player's feet: the
    // campfire first, then the shelter. Refuses politely when short.
    if (state.campfires.length === 0) {
      if (player.wood < CAMPFIRE.wood || player.stone < CAMPFIRE.stone) {
        say(`Campfire needs ${CAMPFIRE.wood} wood + ${CAMPFIRE.stone} stone`);
        return 0;
      }
      player.wood -= CAMPFIRE.wood;
      player.stone -= CAMPFIRE.stone;
      state.campfires.push({ x: player.x + 34, y: player.y + 10, lit: true });
      state.built += 1;
      state.score += 150;
      burst(player.x + 34, player.y + 10, 22, '#ff8c2e', 140);
      say('Campfire built — its light keeps wolves back!');
      return EVENT_BUILD;
    }
    if (state.shelters.length === 0) {
      if (player.wood < SHELTER.wood || player.stone < SHELTER.stone) {
        say(`Shelter needs ${SHELTER.wood} wood + ${SHELTER.stone} stone`);
        return 0;
      }
      player.wood -= SHELTER.wood;
      player.stone -= SHELTER.stone;
      state.shelters.push({ x: player.x - 40, y: player.y + 16 });
      state.built += 1;
      state.score += 200;
      burst(player.x - 40, player.y + 16, 22, '#d8a24a', 140);
      say('Shelter built — a safe roof for the night!');
      return EVENT_BUILD;
    }
    say('Camp is complete — survive the nights!');
    return 0;
  }

  function eatBerries() {
    if (player.food <= 0) {
      say('No berries — pick some from a bush!');
      return 0;
    }
    if (player.hunger >= PLAYER.maxHunger && player.health >= PLAYER.maxHealth) {
      say('Already full and healthy.');
      return 0;
    }
    player.food -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + HUNGER.eatRestore);
    player.health = Math.min(PLAYER.maxHealth, player.health + HUNGER.eatHeal);
    floatText(player.x, player.y - 34, '+berries', '#ff8a7a');
    say('Ate berries — hunger restored.');
    return EVENT_EAT;
  }

  function attack() {
    if (player.attackTimer > 0) return 0;
    player.attackTimer = PLAYER.attackCooldown;
    player.swingTimer = 0.3;
    player.swingAngle = Math.atan2(state.aim.y - player.y, state.aim.x - player.x);
    let events = 0;
    const foe = nearestWolf(PLAYER.attackRange);
    if (foe) {
      foe.health -= PLAYER.attackDamage;
      burst(foe.x, foe.y, 10, '#ff5a4a', 120);
      floatText(foe.x, foe.y - 26, `-${PLAYER.attackDamage}`, '#ff8a7a');
      if (foe.health <= 0) {
        state.slain += 1;
        state.score += 50;
        player.food += 1;
        burst(foe.x, foe.y, 20, '#7a7f8a', 150);
        say('Wolf driven off! +1 food (foraged from its den)');
        events |= EVENT_SLAY;
      }
    }
    return events;
  }

  function edgeSpawn() {
    const edge = Math.floor(random() * 4);
    if (edge === 0) return { x: 60 + random() * 880, y: 70 };
    if (edge === 1) return { x: 60 + random() * 880, y: 690 };
    if (edge === 2) return { x: 60, y: 90 + random() * 560 };
    return { x: 960, y: 90 + random() * 560 };
  }

  function spawnWolves(count, opts = {}) {
    for (let i = 0; i < count; i += 1) {
      const s = edgeSpawn();
      state.wolves.push({
        x: s.x, y: s.y,
        health: WOLF.health, maxHealth: WOLF.health,
        speed: WOLF.speed, biteDamage: WOLF.biteDamage, biteCooldown: WOLF.biteCooldown,
        alpha: false, biteTimer: 0, wander: random() * Math.PI * 2, bob: random() * 6,
      });
    }
    // From night 2, alphas join the pack: bigger, faster, and they do
    // NOT fear the firelight — the fire alone will not save you.
    for (let k = 0; k < (opts.alphaCount ?? 0); k += 1) {
      const s = edgeSpawn();
      state.wolves.push({
        x: s.x, y: s.y,
        health: ALPHA.health, maxHealth: ALPHA.health,
        speed: ALPHA.speed, biteDamage: ALPHA.biteDamage, biteCooldown: ALPHA.biteCooldown,
        alpha: true, biteTimer: 0, wander: random() * Math.PI * 2, bob: random() * 6,
      });
    }
    if ((opts.alphaCount ?? 0) > 0 && !opts.silent) {
      say('An ALPHA wolf stalks the firelight — it does not fear the flames!');
    } else if (!opts.silent) {
      say(count === 1 ? 'A wolf howls in the dark…' : `${count} wolves hunt tonight — stay by the fire!`);
    }
  }

  function die(reason, cause) {
    player.health = 0;
    state.over = true;
    state.overReason = reason;
    state.causeOfDeath = cause;
  }

  function step(dt, input, harmless) {
    let events = 0;
    if (state.over || state.won) {
      state.time += dt;
      return 0;
    }
    state.time += dt;
    state.elapsed += dt;
    dayNight();
    if (state.messageTimer > 0) state.messageTimer -= dt;
    player.bob += dt * 2.4;
    if (player.gatherTimer > 0) player.gatherTimer -= dt;
    if (player.attackTimer > 0) player.attackTimer -= dt;
    if (player.swingTimer > 0) player.swingTimer -= dt;
    if (player.invuln > 0) player.invuln -= dt;
    if (input && input.aim) {
      state.aim = {
        x: clamp(input.aim.x, 24, 984),
        y: clamp(input.aim.y, 56, 700),
      };
    }

    if (!harmless) {
      const dx = input ? input.dx : 0;
      const dy = input ? input.dy : 0;
      player.moving = dx !== 0 || dy !== 0;
      const len = Math.hypot(dx, dy) || 1;
      player.x = clamp(player.x + (dx / len) * PLAYER.speed * dt, 24, 984);
      player.y = clamp(player.y + (dy / len) * PLAYER.speed * dt, 56, 700);
      if (dx !== 0) player.facing = dx > 0 ? 1 : -1;
      if (input && input.gather) events |= gather();
      if (input && input.build) events |= tryBuild();
      if (input && input.eat) events |= eatBerries();
      if (input && input.attack) events |= attack();

      player.hunger -= (state.isNight ? HUNGER.drainNight : HUNGER.drainDay) * dt;
      if (player.hunger <= 0) {
        player.hunger = 0;
        player.health -= HUNGER.starveDamage * dt;
        if (player.health <= 0) {
          die('Starved.', 'hunger');
          return events | EVENT_OVER;
        }
      }
      if (nearFire() && player.health < PLAYER.maxHealth) {
        player.health = Math.min(PLAYER.maxHealth, player.health + CAMPFIRE.healRate * dt);
      }

      if (state.isNight && !state.nightSpawned) {
        state.nightSpawned = true;
        const alphas = state.day >= 3 ? 2 : state.day >= 2 ? 1 : 0;
        spawnWolves(3 + state.day - 1, { alphaCount: alphas });
      }
      if (!state.isNight) state.nightSpawned = false;
      // A lone wolf prowls the clearing from day 2 on — gathering is
      // never completely safe.
      if (!state.isNight && state.prevDay !== state.day) {
        state.prevDay = state.day;
        if (state.day >= 2 && state.day <= DAYS_TO_WIN) {
          spawnWolves(1, { silent: true });
          say('A lone wolf prowls the clearing…');
        }
      }

      if (state.day > DAYS_TO_WIN && state.campfires.length > 0 && state.shelters.length > 0) {
        state.won = true;
        state.score += 500;
        say('Three nights survived — dawn breaks on a home!');
        return events | EVENT_WIN;
      }
    }

    // Emptied nodes regrow at a fresh spot after their delay.
    for (const list of [state.trees, state.rocks, state.bushes]) {
      for (const n of list) {
        n.sway += dt;
        if (n.hits <= 0) {
          n.respawn -= dt;
          if (n.respawn <= 0) {
            const s = clearingSpot();
            n.x = s.x;
            n.y = s.y;
            n.hits = n.maxHits;
          }
        }
      }
    }

    for (const w of state.wolves) {
      w.bob += dt * 3;
      if (w.biteTimer > 0) w.biteTimer -= dt;
      const dPlayer = dist(w.x, w.y, player.x, player.y);
      let fx = 0;
      let fy = 0;
      // Alphas do not fear firelight; ordinary wolves do.
      if (!w.alpha) {
        for (const f of state.campfires) {
          const d = dist(w.x, w.y, f.x, f.y);
          if (d < CAMPFIRE.repelRadius + 30) {
            fx += (w.x - f.x) / (d || 1);
            fy += (w.y - f.y) / (d || 1);
          }
        }
        for (const s of state.shelters) {
          const d = dist(w.x, w.y, s.x, s.y);
          if (d < SHELTER.repelRadius + 20) {
            fx += (w.x - s.x) / (d || 1);
            fy += (w.y - s.y) / (d || 1);
          }
        }
      }
      const fleeing = fx !== 0 || fy !== 0;
      const speed = w.speed ?? WOLF.speed;
      if (!harmless && !fleeing && dPlayer < WOLF.chaseRange) {
        const dx = (player.x - w.x) / (dPlayer || 1);
        const dy = (player.y - w.y) / (dPlayer || 1);
        w.x += dx * speed * dt;
        w.y += dy * speed * dt;
      } else if (fleeing) {
        const len = Math.hypot(fx, fy) || 1;
        w.x = clamp(w.x + (fx / len) * speed * 0.9 * dt, 30, 978);
        w.y = clamp(w.y + (fy / len) * speed * 0.9 * dt, 62, 694);
      } else {
        w.wander += (random() - 0.5) * dt * 2;
        w.x = clamp(w.x + Math.cos(w.wander) * 40 * dt, 30, 978);
        w.y = clamp(w.y + Math.sin(w.wander) * 40 * dt, 62, 694);
      }
      w.x = clamp(w.x, 30, 978);
      w.y = clamp(w.y, 62, 694);
      if (!harmless && dPlayer < WOLF.attackRange && w.biteTimer <= 0 && player.invuln <= 0) {
        w.biteTimer = w.biteCooldown ?? WOLF.biteCooldown;
        player.health -= w.biteDamage ?? WOLF.biteDamage;
        player.invuln = 0.5;
        burst(player.x, player.y, 10, '#e5534b', 130);
        events |= EVENT_HIT;
        say('Bitten! Get to the fire or fight back!');
        if (player.health <= 0) {
          die('Torn apart by wolves.', 'wolves');
          return events | EVENT_OVER;
        }
      }
    }
    state.wolves = state.wolves.filter((w) => w.health > 0);
    if (!state.isNight && !harmless) {
      state.wolves = state.wolves.filter((w) => dist(w.x, w.y, player.x, player.y) < 500);
    }

    for (const pt of state.parts) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 50 * dt;
    }
    state.parts = state.parts.filter((pt) => pt.life > 0);
    for (const f of state.floaters) {
      f.life -= dt;
      f.y -= 26 * dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);

    state.score = Math.max(
      state.score,
      player.wood * 5 + player.stone * 5 + player.food * 5
        + state.slain * 50 + state.built * 150
        + (state.day - 1) * 100 + state.gathered * 2,
    );
    return events;
  }

  reset();
  return { state, reset, step, say, dayNight };
}

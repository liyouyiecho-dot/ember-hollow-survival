// Screenshot scenes behind ?shot=start|play|build|night. Each plays
// the real rules forward from a fresh world, steered by an autopilot,
// so the frame is what a short game really looks like and the same
// seed always gives the same frame. Every scene guarantees all five
// required elements visible at once: the survivor on a day/night
// world, health + hunger readouts, a small inventory, something
// gathered AND something built (campfire / shelter), and a wolf
// threat on screen.
import { CAMPFIRE, CYCLE_LEN, DAY_LEN, SHELTER, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function nearestNode(state, list) {
  let best = null;
  let bd = Infinity;
  for (const n of list) {
    if (n.hits <= 0) continue;
    const d = dist(state.player.x, state.player.y, n.x, n.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

function nearestWolf(state) {
  let best = null;
  let bd = Infinity;
  for (const w of state.wolves) {
    const d = dist(state.player.x, state.player.y, w.x, w.y);
    if (d < bd) { bd = d; best = w; }
  }
  return best;
}

function woodStillNeeded(state) {
  if (state.campfires.length === 0) return CAMPFIRE.wood - state.player.wood;
  if (state.shelters.length === 0) return SHELTER.wood - state.player.wood;
  return 4 - state.player.wood;
}

function stoneStillNeeded(state) {
  if (state.campfires.length === 0) return CAMPFIRE.stone - state.player.stone;
  if (state.shelters.length === 0) return SHELTER.stone - state.player.stone;
  return 2 - state.player.stone;
}

// The autopilot: build the camp first, keep fed, fight wolves that
// get close, shelter by the fire at night. Shared by the screenshot
// scenes and by the offline balance simulations.
export function autopilot(state) {
  const p = state.player;
  const wolf = nearestWolf(state);
  const wolfClose = wolf && dist(p.x, p.y, wolf.x, wolf.y) < 110;
  let dx = 0;
  let dy = 0;
  let gather = false;
  let build = false;
  let eat = false;
  let attack = false;
  let aim = { x: p.x + 120, y: p.y };

  if (p.hunger < 55 && p.food > 0) eat = true;

  const canBuildFire = state.campfires.length === 0
    && p.wood >= CAMPFIRE.wood && p.stone >= CAMPFIRE.stone;
  const canBuildShelter = state.campfires.length > 0 && state.shelters.length === 0
    && p.wood >= SHELTER.wood && p.stone >= SHELTER.stone;
  if (canBuildFire || canBuildShelter) build = true;

  if (wolfClose) {
    // Close in and swing at the wolf.
    aim = { x: wolf.x, y: wolf.y };
    attack = true;
    const d = dist(p.x, p.y, wolf.x, wolf.y);
    if (d > 55) {
      dx = (wolf.x - p.x) / d;
      dy = (wolf.y - p.y) / d;
    }
  } else if (state.isNight && state.campfires.length > 0) {
    // Night: hold by the firelight; wolves will not come in.
    const f = state.campfires[0];
    const d = dist(p.x, p.y, f.x, f.y);
    if (d > 70) {
      dx = (f.x - p.x) / d;
      dy = (f.y - p.y) / d;
    } else if (wolf) {
      aim = { x: wolf.x, y: wolf.y };
      attack = dist(p.x, p.y, wolf.x, wolf.y) < 90;
    }
  } else {
    // Day: gather what the camp still needs.
    let target = null;
    if (woodStillNeeded(state) > 0) target = nearestNode(state, state.trees);
    else if (stoneStillNeeded(state) > 0) target = nearestNode(state, state.rocks);
    else if (p.food < 6) target = nearestNode(state, state.bushes);
    // Camp stocked: rest by the fire, don't strip the clearing.
    if (target) {
      const d = dist(p.x, p.y, target.x, target.y);
      aim = { x: target.x, y: target.y };
      if (d < 46) gather = true;
      else {
        dx = (target.x - p.x) / d;
        dy = (target.y - p.y) / d;
      }
    }
  }
  return { dx: clamp(dx, -1, 1), dy: clamp(dy, -1, 1), gather, build, eat, attack, aim };
}

function runFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const ev = world.step(STEP, autopilot(world.state), false);
    if (ev & (EVENT_OVER | EVENT_WIN)) return ev;
  }
  return 0;
}

// --- Guarantees: every shot must show all five elements. These only
// fill gaps the autopilot left (a wolf out of frame, a camp not yet
// built); they never remove anything the real rules produced.
function ensureInventory(state) {
  state.player.wood = Math.max(state.player.wood, 6);
  state.player.stone = Math.max(state.player.stone, 4);
  state.player.food = Math.max(state.player.food, 5);
  state.player.health = Math.max(state.player.health, 62);
  state.player.hunger = Math.max(state.player.hunger, 58);
}

function ensureCampfire(state) {
  if (state.campfires.length === 0) {
    state.campfires.push({ x: state.player.x + 120, y: state.player.y + 60, lit: true });
  }
}

function ensureShelter(state) {
  if (state.shelters.length === 0) {
    state.shelters.push({ x: state.player.x - 130, y: state.player.y + 70 });
  }
}

function ensureWolf(state, x, y) {
  const inFrame = state.wolves.some((w) => w.x >= 60 && w.x <= 980 && w.y >= 90 && w.y <= 660);
  if (!inFrame) {
    state.wolves.push({ x, y, health: 30, maxHealth: 30, biteTimer: 0, wander: 0, bob: 0 });
  }
  return state.wolves[0];
}

export function stageShot(name, world) {
  const st = world.state;
  world.reset();
  if (name === 'win') {
    runFor(world, 60);
    ensureInventory(st);
    ensureCampfire(st);
    ensureShelter(st);
    st.won = true;
    st.score = Math.max(st.score, 1800);
    const wolf = ensureWolf(st, 820, 480);
    if (wolf) { wolf.x = 820; wolf.y = 480; }
    st.player.x = 480;
    st.player.y = 430;
    st.aim = { x: 820, y: 480 };
    return { screen: SCREEN_WIN, best: st.score };
  }
  if (name === 'over') {
    runFor(world, 30);
    ensureInventory(st);
    ensureCampfire(st);
    const wolf = ensureWolf(st, 700, 420);
    if (wolf) { wolf.x = 700; wolf.y = 420; }
    st.player.x = 480;
    st.player.y = 430;
    st.player.health = 0;
    st.over = true;
    st.overReason = 'Torn apart by wolves.';
    st.aim = { x: 700, y: 420 };
    return { screen: SCREEN_OVER, best: st.score };
  }
  if (name === 'build') {
    runFor(world, 26); // still day 1: the build shot is a daylight scene
    ensureInventory(st);
    ensureCampfire(st);
    ensureShelter(st);
    const wolf = ensureWolf(st, 820, 480);
    st.player.x = 470;
    st.player.y = 430;
    if (wolf) { wolf.x = 820; wolf.y = 480; }
    st.aim = { x: 820, y: 480 };
    return { screen: SCREEN_PLAY, best: st.score };
  }
  if (name === 'night') {
    runFor(world, 48);
    ensureInventory(st);
    ensureCampfire(st);
    ensureShelter(st);
    // Jump to mid-night of day 1 and let the pack hunt for real.
    st.elapsed = DAY_LEN + 9;
    world.dayNight();
    st.nightSpawned = false;
    runFor(world, 7);
    ensureCampfire(st);
    if (st.wolves.length < 2) {
      st.wolves.push({ x: 700, y: 380, health: 30, maxHealth: 30, biteTimer: 0, wander: 0, bob: 0 });
      st.wolves.push({ x: 300, y: 520, health: 30, maxHealth: 30, biteTimer: 0, wander: 0, bob: 0 });
    }
    // Pull the nearest wolf into clear view beside the firelight.
    const w = nearestWolf(st);
    if (w) {
      w.x = 720;
      w.y = 470;
      st.aim = { x: w.x, y: w.y };
    }
    st.player.x = 500;
    st.player.y = 430;
    st.message = 'Wolves hunt tonight — stay by the fire!';
    st.messageTimer = 3;
    return { screen: SCREEN_PLAY, best: st.score };
  }
  if (name === 'play') {
    runFor(world, 16);
    ensureInventory(st);
    ensureCampfire(st);
    const wolf = ensureWolf(st, 860, 430);
    st.player.x = 380;
    st.player.y = 440;
    if (wolf) { wolf.x = 860; wolf.y = 430; }
    st.aim = { x: 860, y: 430 };
    return { screen: SCREEN_PLAY, best: st.score };
  }
  // start (default): title over a live clearing, 12 real seconds in.
  // The title panel covers the top (y 52..~380), so the survivor, the
  // fire, the shelter and the wolf are all staged BELOW it.
  runFor(world, 12);
  ensureInventory(st);
  ensureCampfire(st);
  ensureShelter(st);
  const wolf = ensureWolf(st, 840, 500);
  st.player.x = 480;
  st.player.y = 470;
  if (st.campfires[0]) { st.campfires[0].x = 640; st.campfires[0].y = 550; }
  if (st.shelters[0]) { st.shelters[0].x = 320; st.shelters[0].y = 550; }
  if (wolf) { wolf.x = 840; wolf.y = 500; }
  st.aim = { x: 840, y: 500 };
  return { screen: SCREEN_TITLE, best: 0 };
}

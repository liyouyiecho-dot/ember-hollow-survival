// Ember Hollow — boot and the one loop. Fixed 1/60 s steps, screens:
// title, play, paused, game over, win. ?seed=N fixes the pattern;
// ?shot=start|play|build|night (with &seed=N) stages that scene,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld,
  EVENT_BUILD, EVENT_EAT, EVENT_GATHER, EVENT_HIT,
  EVENT_OVER, EVENT_SLAY, EVENT_WIN,
} from './world.js';
import {
  ACTION_BUILD, ACTION_CONFIRM, ACTION_EAT, ACTION_MUTE, ACTION_PAUSE,
  createInput,
} from './input.js';
import {
  createRenderer,
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam)
  ? seedParam
  : Math.floor(Math.random() * 4294967296);
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

// Tiny synthesized sound, no audio files: chop thock, coin-like
// gather ding, wolf snarl, build thud, bite thud, win chime.
let audio = null;
let muted = false;
function beep(freq, dur, type, gain, slideTo) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = type;
    o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + dur);
    g.gain.value = gain;
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g);
    g.connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + dur);
  } catch {
    // Sound is optional.
  }
}
const sfx = {
  gather() { beep(320, 0.09, 'triangle', 0.1, 180); },
  build() { beep(160, 0.2, 'square', 0.1, 90); },
  hit() { beep(140, 0.2, 'square', 0.1); },
  slay() { beep(520, 0.25, 'sawtooth', 0.08, 180); },
  eat() { beep(660, 0.12, 'sine', 0.1, 880); },
  win() { beep(523, 0.5, 'sine', 0.12, 784); },
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}
function saveBest(v) {
  try {
    window.localStorage.setItem(BEST_KEY, String(v));
  } catch {
    // Private mode: best score just does not persist.
  }
}

function toField(clientX, clientY) {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  const ox = (window.innerWidth - FIELD.width * scale) / 2;
  const oy = (window.innerHeight - FIELD.height * scale) / 2;
  return { x: (clientX - ox) / scale, y: (clientY - oy) / scale };
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.state.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let pendingBuild = false;
  let pendingEat = false;

  function announce(m) {
    status.textContent = m;
  }
  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Surviving. Gather, build a campfire and a shelter, live 3 nights.');
  }
  function finish(win) {
    screen = win ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(win
      ? `Survived! Score ${world.state.score}.`
      : `${world.state.overReason} Score ${world.state.score}. Best ${best}.`);
  }
  function handleActions() {
    const a = input.takeActions();
    if (a & ACTION_MUTE) {
      muted = !muted;
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (a & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      startGame();
    } else if (a & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (a & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Surviving.');
    }
    if (screen === SCREEN_PLAY) {
      if (a & ACTION_BUILD) pendingBuild = true;
      if (a & ACTION_EAT) pendingEat = true;
    }
  }
  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { dx: 0, dy: 0, fire: false, aim: { x: 640, y: 380 } }, true);
      return;
    }
    const aim = toField(input.aimClient().x, input.aimClient().y);
    const build = pendingBuild;
    pendingBuild = false;
    const eat = pendingEat;
    pendingEat = false;
    const ev = world.step(STEP, {
      dx: input.dx(),
      dy: input.dy(),
      gather: input.gatherHeld(),
      attack: input.attackQueued(),
      build,
      eat,
      aim,
    }, false);
    if (ev & EVENT_WIN) {
      sfx.win();
      finish(true);
    } else if (ev & EVENT_OVER) {
      sfx.hit();
      finish(false);
    } else if (ev & EVENT_SLAY) sfx.slay();
    else if (ev & EVENT_BUILD) sfx.build();
    else if (ev & EVENT_EAT) sfx.eat();
    else if (ev & EVENT_GATHER) sfx.gather();
    else if (ev & EVENT_HIT) sfx.hit();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, world.state.time);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });
  announce('Ember Hollow. Move with WASD, gather with E or click, build with B, swing with Space, eat with Q.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

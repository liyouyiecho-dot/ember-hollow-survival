import { bindControls } from './controls.js';
import { BUTTON, makeRenderer } from './render.js';
import { advance, makeRun, score } from './simulation.js';
import { makeSound } from './sound.js';
import { makeTableau, SHOT_NAMES } from './tableaux.js';

const STORAGE = 'ember-hollow.high-score';
const STEP = 1 / 60;
const canvas = document.querySelector('#hollow');
const render = makeRenderer(canvas);
const query = new URLSearchParams(window.location.search);
const capture = query.get('shot');
const fixedSeed = query.has('seed') ? Number(query.get('seed')) >>> 0 : null;

function bestSoFar() {
  try {
    const saved = Number(window.localStorage.getItem(STORAGE));
    return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
  } catch {
    return 0;
  }
}

if (SHOT_NAMES.includes(capture)) {
  const frame = makeTableau(capture, fixedSeed ?? 1);
  render(frame, capture === 'start' ? 'title' : 'active');
  window.__shotReady = true;
} else {
  let run = makeTableau('start', fixedSeed ?? 1);
  let mode = 'title';
  let best = bestSoFar();
  let debt = 0;
  let last = null;
  const audio = makeSound();

  function insideButton(point) {
    return point && point.x >= BUTTON.x && point.x <= BUTTON.x + BUTTON.width &&
      point.y >= BUTTON.y && point.y <= BUTTON.y + BUTTON.height;
  }

  function start() {
    audio.unlock();
    run = makeRun(fixedSeed ?? (Math.random() * 4294967296 >>> 0));
    run.note = 'Gather supplies and build a campfire before nightfall.';
    run.noteTime = 4;
    mode = 'active';
    debt = 0;
    input.clearActions();
  }

  function pause() {
    audio.unlock();
    mode = mode === 'active' ? 'paused' : 'active';
    debt = 0;
    input.clearActions();
  }

  function finish() {
    mode = run.status;
    const result = score(run);
    if (result <= best) return;
    best = result;
    try {
      window.localStorage.setItem(STORAGE, String(best));
    } catch {
      // A run can still finish when browser storage is unavailable.
    }
  }

  const input = bindControls(canvas, (command, point) => {
    if (command === 'mute') {
      audio.toggle();
      audio.unlock();
    } else if ((command === 'pause' && ['active', 'paused'].includes(mode)) || (command === 'blur' && mode === 'active')) {
      pause();
    } else if (mode !== 'active' && (command === 'accept' || command === 'click')) {
      if (command === 'accept' || insideButton(point)) {
        if (mode === 'paused') pause();
        else start();
      }
      return true;
    }
    return false;
  });

  function animate(now) {
    const delta = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    if (mode === 'active') {
      debt += delta;
      while (debt >= STEP && mode === 'active') {
        advance(run, STEP, input.read());
        debt -= STEP;
        for (const cue of run.sounds) audio.play(cue);
        run.sounds.length = 0;
        if (run.status !== 'active') finish();
      }
    }
    const hovered = mode !== 'active' && Boolean(insideButton(input.cursor));
    canvas.style.cursor = hovered ? 'pointer' : 'default';
    render(run, mode, { best, muted: audio.muted, hovered });
    window.requestAnimationFrame(animate);
  }

  window.requestAnimationFrame(animate);
}

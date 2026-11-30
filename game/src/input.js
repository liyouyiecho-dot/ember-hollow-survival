// Keyboard + mouse input. Held keys move; E / click gathers, Space swings
// the axe, B builds the next camp structure, Q eats berries. One-shot
// presses (start, pause, mute, build, eat) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_BUILD = 8;
export const ACTION_EAT = 16;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false, right = false, up = false, down = false;
  let gatherHeld = false, attackQueued = false;
  let actions = 0;
  let aimClient = { x: 640, y: 380 };
  let mouseDown = false;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) { actions |= ACTION_CONFIRM; attackQueued = true; } }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (event.code === 'KeyM') { if (!event.repeat) actions |= ACTION_MUTE; }
    else if (event.code === 'KeyE') { gatherHeld = true; }
    else if (event.code === 'KeyB') { if (!event.repeat) actions |= ACTION_BUILD; }
    else if (event.code === 'KeyQ') { if (!event.repeat) actions |= ACTION_EAT; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (event.code === 'KeyE') gatherHeld = false;
  });
  window.addEventListener('blur', () => { left = right = up = down = false; gatherHeld = false; mouseDown = false; });
  target.addEventListener('pointermove', (event) => { aimClient = { x: event.clientX, y: event.clientY }; });
  target.addEventListener('pointerdown', (event) => {
    aimClient = { x: event.clientX, y: event.clientY };
    actions |= ACTION_CONFIRM; attackQueued = true; mouseDown = true;
  });
  target.addEventListener('pointerup', () => { mouseDown = false; });

  return {
    dx() { return (right ? 1 : 0) - (left ? 1 : 0); },
    dy() { return (down ? 1 : 0) - (up ? 1 : 0); },
    gatherHeld() { return gatherHeld || mouseDown; },
    attackQueued() { const f = attackQueued; attackQueued = false; return f; },
    aimClient() { return aimClient; },
    takeActions() { const t = actions; actions = 0; return t; },
  };
}

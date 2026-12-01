// Keyboard + mouse input. Held keys move the survivor; E or a click
// gathers, Space swings the axe, B builds the next camp structure, Q
// eats berries. One-shot presses (start, pause, mute, build, eat) are
// queued as bit flags and taken once by the loop, so a press between
// two frames is never lost.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_BUILD = 8;
export const ACTION_EAT = 16;

const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const UP_KEYS = new Set(['ArrowUp', 'KeyW']);
const DOWN_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let gatherHeld = false;
  let attackQueued = false;
  let actions = 0;
  let aimClient = { x: 640, y: 380 };
  let mouseDown = false;

  window.addEventListener('keydown', (event) => {
    if (LEFT_KEYS.has(event.code)) left = true;
    else if (RIGHT_KEYS.has(event.code)) right = true;
    else if (UP_KEYS.has(event.code)) up = true;
    else if (DOWN_KEYS.has(event.code)) down = true;
    else if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) {
        actions |= ACTION_CONFIRM;
        attackQueued = true;
      }
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code === 'KeyE') {
      gatherHeld = true;
    } else if (event.code === 'KeyB') {
      if (!event.repeat) actions |= ACTION_BUILD;
    } else if (event.code === 'KeyQ') {
      if (!event.repeat) actions |= ACTION_EAT;
    } else {
      return;
    }
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (LEFT_KEYS.has(event.code)) left = false;
    else if (RIGHT_KEYS.has(event.code)) right = false;
    else if (UP_KEYS.has(event.code)) up = false;
    else if (DOWN_KEYS.has(event.code)) down = false;
    else if (event.code === 'KeyE') gatherHeld = false;
  });

  window.addEventListener('blur', () => {
    left = false; right = false; up = false; down = false;
    gatherHeld = false;
    mouseDown = false;
  });

  target.addEventListener('pointermove', (event) => {
    aimClient = { x: event.clientX, y: event.clientY };
  });
  target.addEventListener('pointerdown', (event) => {
    aimClient = { x: event.clientX, y: event.clientY };
    actions |= ACTION_CONFIRM;
    attackQueued = true;
    mouseDown = true;
  });
  target.addEventListener('pointerup', () => {
    mouseDown = false;
  });

  return {
    dx() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    dy() {
      return (down ? 1 : 0) - (up ? 1 : 0);
    },
    gatherHeld() {
      return gatherHeld || mouseDown;
    },
    attackQueued() {
      const queued = attackQueued;
      attackQueued = false;
      return queued;
    },
    aimClient() {
      return aimClient;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

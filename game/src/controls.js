const USED = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
  'KeyE', 'KeyB', 'Space', 'KeyQ', 'KeyP', 'KeyM', 'Enter',
]);

export function bindControls(canvas, onCommand) {
  const held = new Set();
  const pressed = new Set();
  let gatherPoint = null;
  let cursor = null;

  function convert(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height };
  }

  window.addEventListener('keydown', event => {
    const key = event.code;
    if (!USED.has(key) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!held.has(key)) {
      pressed.add(key);
      if (key === 'Enter') onCommand('accept');
      if (key === 'KeyP') onCommand('pause');
      if (key === 'KeyM') onCommand('mute');
    }
    held.add(key);
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
    gatherPoint = null;
    onCommand('blur');
  });
  canvas.addEventListener('pointermove', event => { cursor = convert(event); });
  canvas.addEventListener('pointerleave', () => { cursor = null; });
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    const point = convert(event);
    cursor = point;
    if (!onCommand('click', point)) gatherPoint = point;
  });

  function down(...keys) { return keys.some(key => held.has(key)); }

  return {
    get cursor() { return cursor; },
    clearActions() { pressed.clear(); gatherPoint = null; },
    read() {
      const action = {
        move: {
          x: Number(down('KeyD', 'ArrowRight')) - Number(down('KeyA', 'ArrowLeft')),
          y: Number(down('KeyS', 'ArrowDown')) - Number(down('KeyW', 'ArrowUp')),
        },
        gather: held.has('KeyE') || pressed.has('KeyE'), point: gatherPoint,
        build: pressed.has('KeyB'), eat: pressed.has('KeyQ'), attack: held.has('Space') || pressed.has('Space'),
      };
      pressed.clear();
      gatherPoint = null;
      return action;
    },
  };
}

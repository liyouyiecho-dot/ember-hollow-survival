import { BUILDINGS, CLOCK, WOLVES, VIEW } from './rules.js';
import { nearbyNode, score } from './simulation.js';
import { drawBuilding, drawNode, drawSurvivor, drawWard, drawWolf, ellipse, paintLandscape, polygon, stroke } from './scenery.js';

const INK = '#ecdec0';
const DIM = '#a7b0a0';
const GOLD = '#f0bf78';
const EDGE = '#526358';
const SANS = 'Segoe UI, sans-serif';
const SERIF = 'Georgia, serif';
const PANEL = '#172422';

function text(ctx, value, x, y, size, color = INK, { weight = 500, family = SANS, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function spaced(ctx, value, x, y, color = DIM, size = 11, align = 'left') {
  ctx.font = `700 ${size}px ${SANS}`;
  const chars = [...value];
  const widths = chars.map(char => ctx.measureText(char).width + 1.5);
  if (align === 'center') x -= (widths.reduce((total, width) => total + width, 0) - 1.5) / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  chars.forEach((char, index) => {
    ctx.fillText(char, x, y);
    x += widths[index];
  });
}

function bar(ctx, x, y, width, fraction, color) {
  ctx.fillStyle = '#2b3934';
  ctx.fillRect(x, y, width, 8);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width * Math.max(0, fraction), 8);
  ctx.fillStyle = '#f5e2bf33';
  ctx.fillRect(x, y, width * Math.max(0, fraction), 1);
}

function icon(ctx, name, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (name === 'wood') {
    polygon(ctx, [[-10, 3], [2, -8], [9, -3], [-1, 8], [-8, 8]], '#b28b60');
    ellipse(ctx, -5, 5, 5, 4, '#e1bd80');
    stroke(ctx, [[-8, 5], [-5, 3], [-3, 5], [-5, 7]], '#8e6c48');
    stroke(ctx, [[1, -6], [6, -3], [0, 3]], '#eed29a');
  } else if (name === 'stone') {
    polygon(ctx, [[-11, 5], [-9, -3], [-1, -8], [6, -6], [11, 3], [5, 7], [-5, 8]], '#748b86');
    polygon(ctx, [[-9, -3], [-1, -8], [6, -6], [9, -1], [-1, 1]], '#b7bca7');
  } else if (name === 'berries') {
    polygon(ctx, [[0, -12], [7, -10], [5, -6], [0, -4], [-5, -8]], '#7c9a68');
    ellipse(ctx, -5, 0, 5, 5, '#a75263');
    ellipse(ctx, 4, 0, 5, 5, '#bf6670');
    ellipse(ctx, 0, 5, 5, 5, '#dc827f');
    ellipse(ctx, -1, 3, 1.3, 1.3, '#f5b295');
  } else if (name === 'fire') {
    polygon(ctx, [[-10, 7], [-12, 0], [-6, -9], [-3, -5], [2, -16], [7, -7], [7, -2], [11, -6],
      [13, 3], [7, 9], [-3, 11]], '#d98451');
    polygon(ctx, [[-5, 7], [-5, 1], [2, -6], [7, 4], [3, 9]], '#f4c57f');
  } else if (name === 'shelter') {
    polygon(ctx, [[-12, 7], [-1, -9], [8, 7]], '#d3b584');
    polygon(ctx, [[-1, -9], [6, -9], [15, 4], [8, 7]], '#957e60');
    polygon(ctx, [[-5, 7], [-1, -2], [3, 7]], '#39463d');
  } else {
    polygon(ctx, [[-10, -9], [-3, -5], [4, -5], [10, -9], [9, 1], [4, 8], [0, 10], [-4, 8], [-9, 1]], '#b4a18b');
    stroke(ctx, [[-6, 0], [-3, 1]], '#322d2c', 1.6);
    stroke(ctx, [[3, 1], [6, 0]], '#322d2c', 1.6);
    ellipse(ctx, 0, 5, 2, 1.5, '#322d2c');
  }
  ctx.restore();
}

function meters(ctx, player) {
  const x = 294;
  for (const [index, label, value, color] of [[0, 'HEALTH', player.health, '#d68570'], [1, 'HUNGER', player.hunger, '#ddba76']]) {
    const y = 42 + index * 30;
    spaced(ctx, label, x, y, color);
    bar(ctx, x + 79, y - 4, 138, value / 100, color);
    text(ctx, `${Math.ceil(value)} / 100`, x + 276, y, 12, INK, { align: 'right', weight: 600 });
  }
}

function drawHeader(ctx, run) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(0, 0, VIEW.width, 105);
  stroke(ctx, [[0, 104.5], [1280, 104.5]], '#899276');
  polygon(ctx, [[47, 24], [66, 42], [66, 66], [47, 81], [28, 66], [28, 42]], '#2b3930');
  stroke(ctx, [[47, 24], [66, 42], [66, 66], [47, 81], [28, 66], [28, 42], [47, 24]], '#a18256');
  icon(ctx, 'fire', 47, 54, 0.9);
  text(ctx, 'Ember Hollow', 78, 53, 24, INK, { family: SERIF, weight: 700 });
  for (const x of [266.5, 597.5, 1000.5]) stroke(ctx, [[x, 22], [x, 84]], '#415349');
  meters(ctx, run.player);

  spaced(ctx, 'INVENTORY', 624, 30);
  for (const [index, key] of ['wood', 'stone', 'berries'].entries()) {
    const x = 624 + index * 120;
    icon(ctx, key, x + 10, 62, 0.85);
    text(ctx, String(run.bag[key]), x + 27, 59, 20, INK, { weight: 700 });
    text(ctx, key, x + 27, 80, 12, DIM);
  }

  const night = run.phase === 'night';
  const color = night ? '#c2d8dc' : GOLD;
  spaced(ctx, night ? 'NIGHT' : 'DAY', 1026, 29, color, 11);
  text(ctx, `${run.day} / ${CLOCK.cycles}`, 1026, 57, 25, INK, { family: SERIF });
  const left = Math.ceil(Math.max(0, CLOCK[run.phase] - run.phaseTime));
  text(ctx, `0:${String(left).padStart(2, '0')}`, 1251, 57, 27, color, { align: 'right', weight: 600 });
  bar(ctx, 1026, 78, 225, left / CLOCK[run.phase], color);
}

function drawFooter(ctx, run, muted) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(0, 640, 1280, 80);
  stroke(ctx, [[0, 640.5], [1280, 640.5]], '#8c957d');
  stroke(ctx, [[0, 689.5], [1280, 689.5]], '#414e45');
  spaced(ctx, 'GATHERED', 28, 657);
  text(ctx, `${run.gathered.wood} wood    ${run.gathered.stone} stone    ${run.gathered.berries} berries`, 28, 676, 14);
  stroke(ctx, [[338.5, 650], [338.5, 683]], '#45564c');
  spaced(ctx, 'CAMP', 363, 657);
  let x = 363;
  for (const [kind, building] of Object.entries(BUILDINGS)) {
    const built = Boolean(run.camp[kind]);
    icon(ctx, kind, x + 9, 676, 0.62);
    const status = built ? 'built' : `${building.wood} wood + ${building.stone} stone`;
    text(ctx, `${building.name}  /  ${status}`, x + 24, 676, 13, built ? '#ddce9e' : DIM);
    x += 228;
  }
  stroke(ctx, [[856.5, 650], [856.5, 683]], '#45564c');
  spaced(ctx, 'WOLF THREAT', 881, 657);
  const wolves = run.wolves.length;
  const alphas = run.wolves.filter(wolf => wolf.kind === 'alpha').length;
  const level = wolves === 0 ? 'CLEAR' : alphas ? 'SEVERE' : wolves > 1 ? 'HIGH' : 'LOW';
  const color = wolves === 0 ? '#a9c29c' : alphas ? '#f49a82' : GOLD;
  icon(ctx, 'wolf', 888, 676, 0.61);
  text(ctx, `${wolves} ${wolves === 1 ? 'wolf' : 'wolves'}${alphas ? `  /  ${alphas} ${alphas === 1 ? 'alpha' : 'alphas'}` : ''}`, 902, 676, 14);
  ctx.fillStyle = `${color}29`;
  ctx.fillRect(1160, 652, 92, 27);
  spaced(ctx, level, 1206, 665, color, 11, 'center');

  const bindings = [['WASD / ARROWS', 'Move'], ['E / CLICK', 'Gather'], ['B', 'Build'], ['SPACE', 'Axe'], ['Q', 'Eat berries'], ['P', 'Pause'], ['M', muted ? 'Unmute' : 'Mute']];
  let cursor = 28;
  for (const [key, verb] of bindings) {
    ctx.font = `700 10px ${SANS}`;
    const width = Math.ceil(ctx.measureText(key).width) + 14;
    ctx.fillStyle = '#293a32';
    ctx.fillRect(cursor, 698, width, 15);
    text(ctx, key, cursor + 7, 705, 10, GOLD, { weight: 700 });
    text(ctx, verb, cursor + width + 7, 705, 12, DIM);
    cursor += width + ctx.measureText(verb).width + 29;
  }
}

function drawLabel(ctx, title, x, y, color = INK) {
  ctx.font = `600 12px ${SANS}`;
  const width = ctx.measureText(title).width + 24;
  ctx.fillStyle = '#182521e7';
  ctx.fillRect(x - width / 2, y - 10, width, 20);
  text(ctx, title, x, y, 12, color, { align: 'center', weight: 600 });
}

function world(ctx, run, landscape, showTarget) {
  const night = run.phase === 'night';
  ctx.drawImage(landscape, 0, 0);
  const shade = ctx.createLinearGradient(0, 554, 0, 642);
  shade.addColorStop(0, '#13291c00');
  shade.addColorStop(1, '#14221daa');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 554, 1280, 88);
  const target = showTarget ? nearbyNode(run) : null;
  const props = run.nodes.map(node => ({ y: node.y, draw: () => drawNode(ctx, node, night, node === target) }));
  for (const [kind, place] of Object.entries(run.camp)) {
    if (!place) continue;
    drawWard(ctx, kind, place, night);
    props.push({ y: place.y, draw: () => drawBuilding(ctx, kind, place, night, run.time) });
  }
  for (const wolf of run.wolves) {
    props.push({ y: wolf.y, draw: () => {
      drawWolf(ctx, wolf, run.time, night);
      if (wolf.kind === 'alpha') drawLabel(ctx, 'Alpha', wolf.x, wolf.y - 60, '#ffc0a1');
      if (wolf.health < WOLVES[wolf.kind].health) bar(ctx, wolf.x - 18, wolf.y - (wolf.kind === 'alpha' ? 46 : 48),
        36, wolf.health / WOLVES[wolf.kind].health, '#db856d');
    } });
  }
  props.push({ y: run.player.y, draw: () => drawSurvivor(ctx, run.player, run.time) });
  props.sort((first, second) => first.y - second.y).forEach(prop => prop.draw());

  for (const [kind, place] of Object.entries(run.camp)) {
    if (place) drawLabel(ctx, BUILDINGS[kind].name, place.x, Math.min(628, place.y + 23), '#f3d29b');
  }
  if (target && !run.effects.length) {
    const title = { wood: 'Chop tree', stone: 'Mine stone', berries: 'Pick berries' }[target.kind];
    drawLabel(ctx, `E  /  ${title}`, target.x, Math.min(628, target.y + 24));
  }
  for (const effect of run.effects) {
    ctx.globalAlpha = Math.min(1, effect.time * 3);
    drawLabel(ctx, effect.text, effect.x, effect.y - (0.8 - effect.time) * 28, '#ffe4a5');
  }
  ctx.globalAlpha = 1;
  if (run.noteTime > 0 && showTarget) {
    ctx.globalAlpha = Math.min(1, run.noteTime * 3);
    drawLabel(ctx, run.note, 640, 615, '#f3dfb1');
    ctx.globalAlpha = 1;
  }
}

export const BUTTON = { x: 523, y: 367, width: 234, height: 47 };

function drawOverlay(ctx, run, mode, best, hovered) {
  const x = 373;
  const y = 167;
  const width = 534;
  const height = 281;
  const center = 640;
  ctx.fillStyle = '#0d191e40';
  ctx.fillRect(x - 7, y + 7, width + 14, height + 4);
  ctx.fillStyle = '#162423f8';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = '#ab9365';
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  ctx.strokeStyle = '#526052';
  ctx.strokeRect(x + 7.5, y + 7.5, width - 15, height - 15);
  for (const corner of [x + 15, x + width - 15]) {
    polygon(ctx, [[corner, y + 11], [corner + 5, y + 16], [corner, y + 21], [corner - 5, y + 16]], '#ab9365');
  }
  icon(ctx, 'fire', center, y + 39, 0.86);
  stroke(ctx, [[center - 68, y + 40], [center - 24, y + 40]], '#aa885860');
  stroke(ctx, [[center + 24, y + 40], [center + 68, y + 40]], '#aa885860');

  const screens = {
    title: ['Ember Hollow', 'Build a campfire and shelter.', 'Survive three days and three nights.', 'Enter the hollow'],
    paused: ['Paused', 'The run will resume where you left it.', '', 'Resume'],
    won: ['Dawn at last', 'You survived all three nights.', `Score ${score(run)}   /   Wolves driven off ${run.kills}`, 'Play again'],
    lost: ['The hollow fell', 'You ran out of health.', `Score ${score(run)}   /   Wolves driven off ${run.kills}`, 'Try again'],
    incomplete: ['Camp unfinished', 'Build both structures before the last dawn.', `Score ${score(run)}   /   Wolves driven off ${run.kills}`, 'Try again'],
  };
  const [heading, first, second, button] = screens[mode];
  text(ctx, heading, center, 263, mode === 'title' ? 53 : 45, INK, { align: 'center', family: SERIF, weight: 700 });
  text(ctx, first, center, 312, 15, '#d1d9c7', { align: 'center' });
  if (second) text(ctx, second, center, 333, 15, DIM, { align: 'center' });
  ctx.fillStyle = hovered ? '#f7cf92' : '#e9b773';
  ctx.fillRect(BUTTON.x, BUTTON.y, BUTTON.width, BUTTON.height);
  ctx.strokeStyle = '#fce4a3';
  ctx.strokeRect(BUTTON.x + 3.5, BUTTON.y + 3.5, BUTTON.width - 7, BUTTON.height - 7);
  text(ctx, button, center - 12, 390, 15, '#241f1a', { align: 'center', weight: 700 });
  text(ctx, 'ENTER', 735, 390, 10, '#634e36', { align: 'right', weight: 800 });
  if (mode !== 'paused') spaced(ctx, `BEST ${best}`, center, 430, GOLD, 10, 'center');
}

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let seed;
  let landscapes;
  return (run, mode, { best = 0, muted = false, hovered = false } = {}) => {
    if (seed !== run.seed) {
      seed = run.seed;
      landscapes = {};
    }
    landscapes[run.phase] ??= paintLandscape(run.phase === 'night', seed);
    world(ctx, run, landscapes[run.phase], mode === 'active');
    drawHeader(ctx, run);
    drawFooter(ctx, run, muted);
    if (mode !== 'active') drawOverlay(ctx, run, mode, best, hovered);
  };
}

import { BUILDINGS, VIEW, randomStream } from './rules.js';

const TAU = Math.PI * 2;

export function polygon(ctx, points, color) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

export function stroke(ctx, points, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function radial(ctx, x, y, radius, stops) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, color] of stops) light.addColorStop(at, color);
  ellipse(ctx, x, y, radius, radius, light);
}

function fir(ctx, x, y, scale, night, distant = false, variety = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (!distant) ellipse(ctx, 10, 0, 34, 9, night ? '#09141992' : '#1c3a2d62');
  const trunk = night ? '#2d3439' : '#53513b';
  polygon(ctx, [[-4, 2], [-5, -62], [5, -62], [5, 2]], trunk);
  for (let layer = 0; layer < 3; layer++) {
    const base = -12 - layer * 19;
    const span = 34 - layer * 7;
    const peak = base - 49;
    const twig = variety * 4 - 2;
    const dark = distant ? (night ? '#193039' : '#45644e') : night ? '#152d34' : '#2e513c';
    const leaf = distant ? (night ? '#22414a' : '#527259') : night ? '#25454a' : '#507455';
    polygon(ctx, [[twig, peak], [-span * 0.64, base - 17], [-span, base - 3], [-span * 0.5, base],
      [-span * 0.1, base - 5], [span * 0.5, base + 3], [span, base - 3], [span * 0.48, base - 17]], dark);
    polygon(ctx, [[twig, peak], [-span * 0.69, base - 11], [-span, base - 3], [-span * 0.38, base - 6],
      [0, base - 1], [span * 0.25, base - 12], [span * 0.08, base - 16]], leaf);
    if (!distant) stroke(ctx, [[-span * 0.71, base - 9], [-span * 0.26, base - 14], [-span * 0.06, base - 21]], night ? '#4a6c696d' : '#a3a66c8a');
  }
  if (!distant) stroke(ctx, [[-5, -4], [0, -9], [1, 0]], night ? '#566169' : '#856b49', 2);
  ctx.restore();
}

function ridge(ctx, rng, center, sway, color) {
  const line = [[0, 247], [0, center]];
  for (let x = 0; x <= VIEW.width + 24; x += 24) {
    line.push([x, center + Math.sin(x / 92) * sway + Math.sin(x / 203 + 1) * sway + rng() * 5]);
  }
  line.push([VIEW.width, 247]);
  polygon(ctx, line, color);
}

function trail(ctx, night) {
  const curves = [
    [-20, 529, 219, 486, 360, 608, 615, 479, 822, 377, 1054, 467, 1300, 348],
    [422, 652, 473, 567, 528, 523, 615, 479, 778, 388, 683, 340, 754, 246],
  ];
  ctx.lineCap = 'round';
  for (const curve of curves) {
    ctx.beginPath();
    ctx.moveTo(...curve.slice(0, 2));
    ctx.bezierCurveTo(...curve.slice(2, 8));
    ctx.bezierCurveTo(...curve.slice(8));
    ctx.strokeStyle = night ? '#263e41' : '#627857';
    ctx.lineWidth = 69;
    ctx.stroke();
    ctx.strokeStyle = night ? '#2b4547' : '#72835d';
    ctx.lineWidth = 45;
    ctx.stroke();
    ctx.strokeStyle = night ? '#344d4c5e' : '#a0a07349';
    ctx.lineWidth = 20;
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

export function paintLandscape(night, seed) {
  const layer = document.createElement('canvas');
  layer.width = VIEW.width;
  layer.height = VIEW.height;
  const ctx = layer.getContext('2d');
  const rng = randomStream(seed ^ 0xad4733bd);
  const sky = ctx.createLinearGradient(0, 100, 0, 247);
  sky.addColorStop(0, night ? '#101f33' : '#7f9e84');
  sky.addColorStop(1, night ? '#435b64' : '#d3c28b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 100, VIEW.width, 155);
  if (night) {
    for (let index = 0; index < 75; index++) {
      const x = rng() * VIEW.width;
      const y = 121 + rng() * 100;
      const size = 0.55 + rng() * 1.15;
      ellipse(ctx, x, y, size, size, index % 4 ? '#a7ced3a1' : '#eee8c3');
      if (index % 17 === 0) {
        stroke(ctx, [[x - 4, y], [x + 4, y]], '#b4d9db70');
        stroke(ctx, [[x, y - 4], [x, y + 4]], '#b4d9db70');
      }
    }
    radial(ctx, 1126, 155, 77, [[0, '#a5d9dc59'], [1, '#a5d9dc00']]);
    ellipse(ctx, 1126, 155, 25, 25, '#d9e6d2');
    ellipse(ctx, 1137, 147, 23, 23, '#243b4c');
  } else {
    radial(ctx, 1112, 150, 91, [[0, '#fff0bdb2'], [1, '#fff0bd00']]);
    ellipse(ctx, 1112, 150, 25, 25, '#f8e8aa');
    stroke(ctx, [[1075, 183], [1177, 183]], '#f8e8aa40');
    stroke(ctx, [[1049, 191], [1139, 191]], '#f8e8aa4d');
    stroke(ctx, [[196, 155], [315, 155]], '#f8e8aa43');
    stroke(ctx, [[154, 162], [262, 162]], '#f8e8aa34');
  }
  ridge(ctx, rng, 200, 16, night ? '#35505b' : '#859675');
  ridge(ctx, rng, 220, 12, night ? '#2a434b' : '#6a8465');
  for (let index = 0; index < 121; index++) {
    const x = index * 11 + rng() * 13 - 12;
    fir(ctx, x, 232 + Math.sin(x / 100) * 9 + rng() * 18, 0.19 + rng() * 0.39, night, true);
  }
  const turf = ctx.createLinearGradient(0, 227, 42, 652);
  turf.addColorStop(0, night ? '#20393d' : '#567458');
  turf.addColorStop(0.52, night ? '#1b343b' : '#47654b');
  turf.addColorStop(1, night ? '#162831' : '#314f40');
  ctx.beginPath();
  ctx.moveTo(0, 236);
  ctx.bezierCurveTo(280, 215, 410, 257, 618, 240);
  ctx.bezierCurveTo(865, 206, 1065, 253, 1280, 228);
  ctx.lineTo(1280, 660);
  ctx.lineTo(0, 660);
  ctx.fillStyle = turf;
  ctx.fill();
  trail(ctx, night);
  for (let index = 0; index < 1850; index++) {
    const x = rng() * VIEW.width;
    const y = 243 + rng() * 409;
    const size = 0.6 + rng() * 3.9;
    const palette = night ? ['#0e24364c', '#7a99944b', '#506c6160'] : ['#274c335b', '#a0b27858', '#c1aa6955'];
    const color = palette[index % palette.length];
    if (index % 4 === 0) stroke(ctx, [[x - size, y - 1], [x, y + 1], [x + size * 0.65, y - 3]], color, 1);
    else ellipse(ctx, x, y, size, 0.65 + size / 7, color);
    if (index % 51 === 0) {
      for (let sprig = 0; sprig < 4; sprig++) {
        const offset = x + sprig * 5;
        stroke(ctx, [[offset, y + 2], [offset - 1, y - 5], [offset + 3, y - 8]], night ? '#648a7761' : '#b0bb747d', 1.2);
        if (sprig % 2) ellipse(ctx, offset + 3, y - 8, 1.5, 1.5, night ? '#719e9b' : '#e9c37a');
      }
    }
  }
  for (let index = 0; index < 22; index++) {
    const x = index * 64 + rng() * 40 - 24;
    const y = 242 + rng() * 44;
    if (index % 5 !== 3) fir(ctx, x, y, 0.39 + rng() * 0.37, night, false, rng());
  }
  for (let index = 0; index < 12; index++) {
    const y = 294 + index * 33 + rng() * 28;
    fir(ctx, rng() * 28 - 8, y, 0.52 + rng() * 0.6, night, false, rng());
    fir(ctx, 1252 + rng() * 37, y + 8, 0.52 + rng() * 0.6, night, false, rng());
  }
  return layer;
}

export function drawNode(ctx, node, night, highlighted) {
  ctx.save();
  ctx.translate(node.x, node.y);
  if (highlighted) {
    ctx.strokeStyle = '#f0d192';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 31, 11, 0, 0, TAU);
    ctx.stroke();
  }
  if (!node.hits) {
    ellipse(ctx, 3, 2, 18, 5, '#0e262746');
    if (node.kind === 'wood') {
      polygon(ctx, [[-9, 0], [-7, -11], [8, -12], [10, 0]], night ? '#463c37' : '#665139');
      ellipse(ctx, 0, -10, 8, 3.2, night ? '#826958' : '#ba9261');
      ellipse(ctx, 0, -10, 4.5, 1.3, '#533c33');
    } else {
      stroke(ctx, [[-8, 1], [-1, -3], [2, -9], [5, -1], [10, 0]], night ? '#728480' : '#849365', 2);
    }
    ctx.restore();
    return;
  }
  if (node.kind === 'wood') {
    fir(ctx, 0, 0, 0.77 + node.variant * 0.42, night, false, node.variant);
    if (node.hits < 3) stroke(ctx, [[-4, -10], [4, -14]], '#d5b178', 2);
  } else if (node.kind === 'stone') {
    const rim = night ? '#4e6e79' : '#9ba794';
    const flank = night ? '#304751' : '#5b736b';
    const shade = night ? '#233841' : '#435d55';
    ellipse(ctx, 4, 1, 30, 8, '#10282964');
    polygon(ctx, [[-25, -2], [-22, -20], [-9, -36], [10, -36], [24, -23], [27, -4], [10, 6], [-12, 5]], shade);
    polygon(ctx, [[-22, -20], [-9, -36], [10, -36], [21, -24], [5, -14], [-10, -16]], rim);
    polygon(ctx, [[-22, -20], [-10, -16], [5, -14], [10, 6], [-12, 5], [-25, -2]], flank);
    stroke(ctx, [[-17, -22], [-9, -29], [5, -31]], night ? '#77a2a9' : '#c5c6a5', 1.4);
    if (node.hits < 3) stroke(ctx, [[0, -29], [-4, -22], [4, -16], [1, -9]], shade, 2);
  } else {
    ellipse(ctx, 3, 1, 29, 8, '#132c275c');
    for (let clump = 0; clump < 5; clump++) {
      const x = -20 + clump * 10;
      const y = -11 - Math.sin(clump * Math.PI / 4) * 10;
      ellipse(ctx, x, y, 12, 11, night ? '#2d514b' : '#587c51');
      ellipse(ctx, x - 2, y - 4, 8, 6, night ? '#467163' : '#789758');
      stroke(ctx, [[x - 5, y + 3], [x + 2, y - 6]], night ? '#73a18b' : '#a9b56c');
    }
    for (let berry = 0; berry < node.hits * 3; berry++) {
      const x = -22 + berry * 5.3;
      const y = -13 - Math.sin(berry * 1.95 + node.variant) * 7;
      ellipse(ctx, x, y, 3.1, 3.1, night ? '#c76f86' : '#b04b55');
      ellipse(ctx, x - 0.8, y - 0.8, 1, 1, '#f5ac93');
    }
  }
  ctx.restore();
}

export function drawWard(ctx, kind, place, night) {
  const radius = BUILDINGS[kind].radius;
  if (kind === 'fire') {
    radial(ctx, place.x, place.y, radius, [[0, night ? '#ffb45d87' : '#ffcd715b'], [0.45, '#efac5340'], [1, '#dd9b5100']]);
  }
  ctx.save();
  ctx.setLineDash([2, 8]);
  ctx.strokeStyle = kind === 'fire' ? '#f4c4785e' : '#d8e3ba46';
  ctx.beginPath();
  ctx.arc(place.x, place.y, radius, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

export function drawBuilding(ctx, kind, place, night, time) {
  ctx.save();
  ctx.translate(place.x, place.y);
  if (kind === 'fire') {
    ellipse(ctx, 2, 4, 44, 18, '#211c2390');
    ellipse(ctx, 0, 0, 33, 13, '#423532');
    for (let index = 0; index < 11; index++) {
      const angle = index * TAU / 11;
      const x = Math.cos(angle) * 30;
      const y = Math.sin(angle) * 11;
      ellipse(ctx, x, y, 6.5, 4.5, index % 2 ? '#958981' : '#6e6a61');
      stroke(ctx, [[x - 4, y - 1], [x + 2, y - 2]], '#bdac8b');
    }
    stroke(ctx, [[-18, 3], [15, -4]], '#967052', 5);
    stroke(ctx, [[-14, -5], [16, 4]], '#714935', 5);
    radial(ctx, 0, -17, 42, [[0, '#ffe0a879'], [1, '#ffad4a00']]);
    const flicker = Math.sin(time * 9) * 6;
    polygon(ctx, [[-17, -3], [-20, -12], [-11, -25], [-11, -14], [3 + flicker, -47], [8, -32], [8, -23],
      [17, -30], [22, -12], [15, -2], [0, 2]], '#ec7c43');
    polygon(ctx, [[-10, -4], [-9, -16], [-3, -13], [4 + flicker / 2, -33], [9, -19], [15, -15], [11, -5], [1, 0]], '#ffc06a');
    polygon(ctx, [[-4, -4], [2, -21], [7, -9], [4, -3]], '#fff0a8');
    for (let spark = 0; spark < 7; spark++) {
      const progress = (time * (0.42 + spark * 0.035) + spark / 7) % 1;
      ctx.globalAlpha = 1 - progress;
      ellipse(ctx, Math.sin(spark * 29 + progress * 4) * (10 + progress * 18), -17 - 54 * progress, 1.4, 1.8, '#ffd292');
    }
    ctx.globalAlpha = 1;
  } else {
    const canvas = night ? '#93836a' : '#c6a579';
    const bright = night ? '#c3a773' : '#efcc8d';
    const side = night ? '#605d56' : '#a48562';
    ellipse(ctx, 10, 3, 67, 17, '#15282592');
    polygon(ctx, [[-45, 3], [-4, -61], [30, -67], [66, -7], [34, 12]], side);
    polygon(ctx, [[-45, 3], [-4, -61], [37, 10]], canvas);
    polygon(ctx, [[-4, -61], [30, -67], [66, -7], [37, 10]], side);
    polygon(ctx, [[-30, 5], [-3, -44], [20, 8]], '#342e2a');
    polygon(ctx, [[-24, 5], [-3, -44], [4, 8]], night ? '#514c41' : '#6a542f');
    polygon(ctx, [[-45, 3], [-4, -61], [-12, -33], [-30, 5]], bright);
    stroke(ctx, [[-47, 8], [-4, -63], [38, 15]], bright, 2.7);
    stroke(ctx, [[-6, -60], [30, -67], [31, -73]], bright, 2.7);
    stroke(ctx, [[20, -53], [56, -8], [63, -4]], '#574f43', 1.1);
    stroke(ctx, [[-3, -57], [23, -1], [69, 10]], night ? '#d4b78d' : '#f4d39c');
    stroke(ctx, [[-28, -20], [-61, 9], [-66, 12]], night ? '#b9a887' : '#ddc69c');
    ellipse(ctx, -62, 10, 3, 2, '#c8a07b');
    ellipse(ctx, 68, 10, 3, 2, '#c8a07b');
    polygon(ctx, [[-32, 9], [17, 10], [24, 16], [-40, 15]], '#8f7454');
    for (let x = -26; x < 19; x += 7) stroke(ctx, [[x, 10], [x - 3, 15]], '#b5a079');
  }
  ctx.restore();
}

export function drawWolf(ctx, wolf, time, night) {
  const alpha = wolf.kind === 'alpha';
  const stride = wolf.alert || wolf.retreat ? 1 : 0.4;
  const step = Math.sin(time * 15 + wolf.gait) * 5 * stride;
  ctx.save();
  ctx.translate(wolf.x, wolf.y);
  const sign = Math.cos(wolf.facing) < 0 ? -1 : 1;
  const scale = alpha ? 1.22 : 1;
  ctx.scale(sign * scale, scale);
  ellipse(ctx, 0, 4, 32, 9, '#0a19247b');
  const fur = wolf.flash ? '#e9ad91' : alpha ? (night ? '#5d657b' : '#505a66') : (night ? '#697d86' : '#6e8177');
  const shade = alpha ? '#28323f' : '#364849';
  const crest = alpha ? '#adb0bc' : '#a8b9ab';
  polygon(ctx, [[-19, -14], [-29, -17], [-42, -30], [-39, -17], [-26, -7], [-14, -8]], shade);
  stroke(ctx, [[-16, -10], [-13 + step, 1], [-15 + step, 5]], shade, 5);
  stroke(ctx, [[12, -11], [10 - step, 0], [10 - step, 6]], shade, 5);
  polygon(ctx, [[-26, -12], [-21, -23], [-6, -23], [5, -28], [11, -32], [21, -25], [26, -18], [15, -8],
    [8, -3], [-8, -7], [-20, -5]], fur);
  polygon(ctx, [[-19, -23], [-4, -24], [7, -30], [17, -28], [9, -21], [-7, -17]], crest);
  polygon(ctx, [[9, -25], [11, -40], [19, -34], [24, -38], [26, -27], [31, -25], [37, -19], [33, -14], [22, -13], [16, -8]], fur);
  polygon(ctx, [[16, -26], [13, -36], [21, -29], [22, -34], [25, -27]], shade);
  polygon(ctx, [[19, -19], [34, -19], [36, -16], [30, -13], [22, -13]], crest);
  ellipse(ctx, 35, -18, 2.5, 2.1, '#1a232a');
  ellipse(ctx, 27, -23, 2.4, 1.5, alpha ? '#ff9267' : '#ffda8c');
  stroke(ctx, [[-17, -11], [-21 - step, 0], [-19 - step, 5]], fur, 4);
  stroke(ctx, [[11, -10], [16 + step, 0], [15 + step, 5]], fur, 4);
  if (alpha) stroke(ctx, [[15, -20], [19, -16], [15, -12]], '#e7c4b0', 1.4);
  ctx.restore();
}

export function drawSurvivor(ctx, player, time) {
  ctx.save();
  ctx.translate(player.x, player.y);
  ellipse(ctx, 4, 4, 20, 7, '#0d24266e');
  ctx.scale(Math.cos(player.facing) < 0 ? -1 : 1, 1);
  const step = player.walking ? Math.sin(time * 16) * 5 : 0;
  const coat = player.hurt > 0 ? '#df917b' : '#807e56';
  stroke(ctx, [[-5, -13], [-5 + step, -2], [-8 + step, 2]], '#2a3432', 6);
  stroke(ctx, [[6, -13], [5 - step, -2], [7 - step, 2]], '#413d38', 6);
  polygon(ctx, [[-10, -35], [6, -36], [13, -26], [13, -12], [-9, -9], [-13, -23]], coat);
  polygon(ctx, [[-13, -31], [-5, -28], [-4, -12], [-14, -11], [-17, -21]], '#a08152');
  stroke(ctx, [[-5, -27], [-5, -15], [11, -16]], '#c3a66c', 2.5);
  ellipse(ctx, 1, -38, 10, 10, '#50443f');
  polygon(ctx, [[-9, -38], [-6, -48], [3, -50], [11, -43], [9, -36], [4, -39]], '#d3a266');
  polygon(ctx, [[3, -41], [10, -42], [10, -35], [6, -32], [1, -35]], '#e9b588');
  ellipse(ctx, 8, -38, 1.1, 1.1, '#302f2c');
  polygon(ctx, [[-8, -32], [9, -34], [13, -30], [5, -26], [-9, -29], [-15, -24], [-14, -30]], '#bd6753');
  stroke(ctx, [[6, -28], [13, -23], [18, -24]], coat, 6);
  ellipse(ctx, 18, -24, 3.8, 3.8, '#e1ae83');
  ctx.translate(18, -24);
  if (player.swing > 0 || player.work > 0) ctx.rotate(-1.8 + Math.sin((player.swing + player.work) * 12) * 1.55);
  stroke(ctx, [[-3, 11], [5, -12]], '#d1a774', 3);
  polygon(ctx, [[2, -7], [3, -15], [13, -16], [16, -9], [10, -7]], '#becbc6');
  stroke(ctx, [[12, -16], [15, -10]], '#eef1d7', 1.5);
  ctx.restore();
  if (player.swing > 0.31) {
    ctx.beginPath();
    const angle = player.swingAngle ?? player.facing;
    ctx.arc(player.x, player.y - 16, 43, angle - 0.87, angle + 0.87);
    ctx.strokeStyle = '#f8dd9bbd';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

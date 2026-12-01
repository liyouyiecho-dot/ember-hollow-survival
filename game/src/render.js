// Drawing only: world state + screen in, pixels out. A 1280x720
// playfield scaled to the window. Top-down clearing whose grass, sky
// marker and light all shift with the day/night cycle; a permanent
// survival panel on the right carries health, hunger, inventory and
// build costs.
import { CAMPFIRE, CYCLE_LEN, DAY_LEN, DAYS_TO_WIN, FIELD, FONT, PALETTE, PLAYER, SHELTER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const PANEL_X = 1008;
const PANEL_W = 248;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(v, x, y, size, color, align, weight) {
    const key = `${size}${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(String(v), x, y);
  }

  function bar(x, y, w, h, frac, good, bad) {
    context.fillStyle = 'rgba(0,0,0,0.45)';
    rr(context, x, y, w, h, 4);
    context.fill();
    context.fillStyle = frac > 0.35 ? good : bad;
    rr(context, x, y, Math.max(0, w * frac), h, 4);
    context.fill();
  }

  // 0 = high noon, 1 = deep night. Drives the darkness overlay that
  // settles over the clearing after dusk.
  function darkness(state) {
    if (!state.isNight) {
      const p = state.cyclePos / DAY_LEN; // 0 dawn -> 1 dusk
      return 0.08 + 0.10 * Math.abs(p - 0.5) * 2 * 0.4;
    }
    const p = (state.cyclePos - DAY_LEN) / (CYCLE_LEN - DAY_LEN);
    return 0.42 + 0.18 * Math.sin(p * Math.PI);
  }

  function drawGround(state, t) {
    const g = context.createLinearGradient(0, 0, 0, FIELD.height);
    if (state.isNight) {
      g.addColorStop(0, PALETTE.grassNight);
      g.addColorStop(1, PALETTE.grassNight2);
    } else {
      g.addColorStop(0, PALETTE.grassDay);
      g.addColorStop(1, PALETTE.grassDay2);
    }
    context.fillStyle = g;
    context.fillRect(0, 0, 1008, FIELD.height);
    // Grass tufts and dirt patches, deterministic by position.
    for (let i = 0; i < 90; i += 1) {
      const x = (i * 137) % 980 + 14;
      const y = 60 + ((i * 211) % 640);
      context.strokeStyle = state.isNight ? 'rgba(255,255,255,0.06)' : 'rgba(0,60,0,0.14)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + 3, y - 7);
      context.moveTo(x + 6, y);
      context.lineTo(x + 8, y - 6);
      context.stroke();
    }
    for (const [x, y, r] of [[180, 180, 46], [760, 560, 58], [420, 620, 40], [880, 200, 34]]) {
      context.fillStyle = state.isNight ? 'rgba(0,0,0,0.12)' : 'rgba(138,107,69,0.35)';
      context.beginPath();
      context.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Stars at night, plus drifting fireflies.
    if (state.isNight) {
      context.fillStyle = PALETTE.star;
      for (let i = 0; i < 46; i += 1) {
        const x = (i * 173) % 980 + 10;
        const y = 60 + ((i * 97) % 300);
        context.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.8 + i));
        context.fillRect(x, y, 2.5, 2.5);
      }
      context.globalAlpha = 1;
      context.fillStyle = 'rgba(220,255,150,0.8)';
      for (let i = 0; i < 8; i += 1) {
        const x = 120 + ((i * 211 + t * 14) % 820);
        const y = 200 + 260 * Math.abs(Math.sin(i * 1.7 + t * 0.3));
        context.beginPath();
        context.arc(x, y, 2.5, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawSunMoon(state) {
    // The sky marker: a big sun by day, a cratered moon by night,
    // riding an arc across the top of the clearing so the time of day
    // is obvious at a glance.
    const frac = state.isNight
      ? (state.cyclePos - DAY_LEN) / (CYCLE_LEN - DAY_LEN)
      : state.cyclePos / DAY_LEN;
    const x = 90 + frac * 820;
    const y = 108 - Math.sin(frac * Math.PI) * 52;
    if (state.isNight) {
      context.fillStyle = 'rgba(232,236,245,0.25)';
      context.beginPath(); context.arc(x, y, 30, 0, Math.PI * 2); context.fill();
      context.fillStyle = PALETTE.moon;
      context.beginPath(); context.arc(x, y, 22, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#c3c9d8';
      context.beginPath(); context.arc(x - 7, y - 4, 5, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(x + 8, y + 6, 4, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(x + 4, y - 9, 3, 0, Math.PI * 2); context.fill();
    } else {
      context.fillStyle = 'rgba(255,217,77,0.35)';
      context.beginPath(); context.arc(x, y, 34, 0, Math.PI * 2); context.fill();
      context.fillStyle = PALETTE.sun;
      context.beginPath(); context.arc(x, y, 23, 0, Math.PI * 2); context.fill();
      context.strokeStyle = PALETTE.sun;
      context.lineWidth = 3;
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        context.beginPath();
        context.moveTo(x + Math.cos(a) * 28, y + Math.sin(a) * 28);
        context.lineTo(x + Math.cos(a) * 38, y + Math.sin(a) * 38);
        context.stroke();
      }
    }
  }

  function drawNode(n, t) {
    if (n.hits <= 0) {
      // Stump / rubble while it regrows.
      context.fillStyle = '#5a4632';
      context.beginPath(); context.arc(n.x, n.y, 10, 0, Math.PI * 2); context.fill();
      context.fillStyle = PALETTE.muted;
      context.font = `11px ${FONT}`;
      context.textAlign = 'center';
      const label = 'regrowing…';
      const labelW = context.measureText(label).width + 12;
      context.fillStyle = 'rgba(14,26,18,0.75)';
      rr(context, n.x - labelW / 2, n.y + 13, labelW, 16, 8);
      context.fill();
      context.fillStyle = PALETTE.muted;
      context.fillText(label, n.x, n.y + 25);
      return;
    }
    const sway = Math.sin(n.sway + t * 0.5) * 2;
    if (n.kind === 'tree') {
      context.fillStyle = PALETTE.trunk;
      context.fillRect(n.x - 5, n.y - 6, 10, 22);
      context.fillStyle = PALETTE.leaf;
      context.beginPath(); context.arc(n.x + sway, n.y - 22, 24, 0, Math.PI * 2); context.fill();
      context.fillStyle = PALETTE.leafLight;
      context.beginPath(); context.arc(n.x + sway - 8, n.y - 30, 15, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(n.x + sway + 10, n.y - 28, 12, 0, Math.PI * 2); context.fill();
    } else if (n.kind === 'rock') {
      context.fillStyle = PALETTE.rockDark;
      context.beginPath();
      context.moveTo(n.x - 22, n.y + 10);
      context.lineTo(n.x - 12, n.y - 16);
      context.lineTo(n.x + 8, n.y - 20);
      context.lineTo(n.x + 22, n.y + 10);
      context.closePath(); context.fill();
      context.fillStyle = PALETTE.rock;
      context.beginPath();
      context.moveTo(n.x - 14, n.y + 8);
      context.lineTo(n.x - 8, n.y - 10);
      context.lineTo(n.x + 6, n.y - 12);
      context.lineTo(n.x + 14, n.y + 8);
      context.closePath(); context.fill();
    } else {
      context.fillStyle = PALETTE.berryBush;
      context.beginPath(); context.arc(n.x, n.y - 4, 20, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(n.x - 12, n.y + 4, 13, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(n.x + 12, n.y + 4, 13, 0, Math.PI * 2); context.fill();
      context.fillStyle = PALETTE.berry;
      for (const [dx, dy] of [[-8, -8], [6, -12], [12, 2], [-2, 4], [0, -16]]) {
        context.beginPath(); context.arc(n.x + dx, n.y + dy, 4, 0, Math.PI * 2); context.fill();
      }
    }
    // Remaining hits as small pips under the node.
    for (let i = 0; i < n.maxHits; i += 1) {
      context.fillStyle = i < n.hits ? '#f5ecd7' : 'rgba(245,236,215,0.25)';
      context.beginPath(); context.arc(n.x - 12 + i * 12, n.y + 22, 3.5, 0, Math.PI * 2); context.fill();
    }
  }

  function drawCampfire(f, t) {
    const flick = Math.sin(t * 9) * 3 + Math.sin(t * 13.7) * 2;
    // Warm light pool on the ground.
    const glow = context.createRadialGradient(f.x, f.y, 8, f.x, f.y, 150);
    glow.addColorStop(0, PALETTE.fireGlow);
    glow.addColorStop(1, 'rgba(255,140,46,0)');
    context.fillStyle = glow;
    context.beginPath(); context.arc(f.x, f.y, 150, 0, Math.PI * 2); context.fill();
    // Stone ring.
    context.fillStyle = PALETTE.rock;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      context.beginPath(); context.arc(f.x + Math.cos(a) * 20, f.y + Math.sin(a) * 13, 5.5, 0, Math.PI * 2); context.fill();
    }
    // Crossed logs.
    context.strokeStyle = PALETTE.trunk;
    context.lineWidth = 5;
    context.beginPath(); context.moveTo(f.x - 12, f.y + 6); context.lineTo(f.x + 12, f.y - 4); context.stroke();
    context.beginPath(); context.moveTo(f.x + 12, f.y + 6); context.lineTo(f.x - 12, f.y - 4); context.stroke();
    // Flame, outer then core.
    context.fillStyle = PALETTE.fire;
    context.beginPath();
    context.moveTo(f.x, f.y - 26 - flick);
    context.quadraticCurveTo(f.x + 13, f.y - 6, f.x, f.y + 4);
    context.quadraticCurveTo(f.x - 13, f.y - 6, f.x, f.y - 26 - flick);
    context.fill();
    context.fillStyle = PALETTE.fireCore;
    context.beginPath();
    context.moveTo(f.x, f.y - 16 - flick * 0.6);
    context.quadraticCurveTo(f.x + 7, f.y - 2, f.x, f.y + 4);
    context.quadraticCurveTo(f.x - 7, f.y - 2, f.x, f.y - 16 - flick * 0.6);
    context.fill();
    text('🔥 CAMPFIRE', f.x, f.y + 34, 12, '#ffd94d', 'center', 'bold');
  }

  function drawShelter(s) {
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.beginPath(); context.ellipse(s.x, s.y + 22, 46, 10, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.shelterWood;
    context.fillRect(s.x - 34, s.y - 8, 68, 30);
    context.fillStyle = PALETTE.shelterDark;
    context.fillRect(s.x - 8, s.y + 2, 16, 20);
    context.fillStyle = PALETTE.shelterRoof;
    context.beginPath();
    context.moveTo(s.x - 42, s.y - 6);
    context.lineTo(s.x, s.y - 34);
    context.lineTo(s.x + 42, s.y - 6);
    context.closePath(); context.fill();
    context.strokeStyle = 'rgba(0,0,0,0.3)';
    context.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      context.beginPath();
      context.moveTo(s.x + i * 14, s.y - 8);
      context.lineTo(s.x + i * 14, s.y + 20);
      context.stroke();
    }
    text('🏠 SHELTER', s.x, s.y + 40, 12, '#f5ecd7', 'center', 'bold');
  }

  function drawPlayer(state, t) {
    const p = state.player;
    const bob = Math.sin(p.bob) * (p.moving ? 2 : 1);
    if (p.invuln > 0 && Math.floor(p.invuln * 10) % 2 === 0) return; // blink while hurt
    context.save();
    context.translate(p.x, p.y + bob);
    context.fillStyle = 'rgba(0,0,0,0.3)';
    context.beginPath(); context.ellipse(0, 16, 18, 6, 0, 0, Math.PI * 2); context.fill();
    // Cloak body.
    context.fillStyle = PALETTE.playerCloth;
    context.beginPath();
    context.moveTo(-13, 14);
    context.quadraticCurveTo(-15, -6, 0, -10);
    context.quadraticCurveTo(15, -6, 13, 14);
    context.closePath(); context.fill();
    // Hood + face.
    context.fillStyle = PALETTE.playerHood;
    context.beginPath(); context.arc(0, -14, 11, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.playerSkin;
    context.beginPath(); context.arc(p.facing * 3, -13, 7, 0, Math.PI * 2); context.fill();
    // Axe in hand when swinging, held ready otherwise.
    const ang = p.swingTimer > 0 ? p.swingAngle : (p.facing > 0 ? 0.4 : Math.PI - 0.4);
    context.save();
    context.translate(Math.cos(ang) * 14, Math.sin(ang) * 8);
    context.rotate(ang + (p.swingTimer > 0 ? -0.9 : 0));
    context.fillStyle = '#8a5a2e';
    context.fillRect(-2, -4, 4, 20);
    context.fillStyle = '#b9c4c9';
    context.beginPath(); context.arc(0, -6, 7, Math.PI, 0); context.fill();
    context.restore();
    context.restore();
    // Swing arc flash.
    if (p.swingTimer > 0) {
      context.strokeStyle = 'rgba(255,255,255,0.7)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(p.x, p.y, 44, p.swingAngle - 0.9, p.swingAngle + 0.9);
      context.stroke();
    }
  }

  function drawWolf(w, t) {
    const bob = Math.sin(w.bob) * 2;
    const s = w.alpha ? 1.28 : 1;
    context.save();
    context.translate(w.x, w.y + bob);
    context.scale(s, s);
    context.fillStyle = 'rgba(0,0,0,0.3)';
    context.beginPath(); context.ellipse(0, 12, 20, 6, 0, 0, Math.PI * 2); context.fill();
    const dir = w.x < 480 ? 1 : -1;
    context.scale(dir, 1);
    // Tail, body, head, ears, snout.
    context.fillStyle = PALETTE.wolfDark;
    context.beginPath();
    context.moveTo(-18, -2);
    context.quadraticCurveTo(-32, -10, -28, 2);
    context.quadraticCurveTo(-20, 4, -16, 2);
    context.closePath(); context.fill();
    context.fillStyle = PALETTE.wolf;
    context.beginPath(); context.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.arc(18, -6, 10, 0, Math.PI * 2); context.fill();
    context.beginPath();
    context.moveTo(12, -14); context.lineTo(15, -24); context.lineTo(20, -14);
    context.closePath(); context.fill();
    context.beginPath();
    context.moveTo(20, -14); context.lineTo(24, -23); context.lineTo(27, -13);
    context.closePath(); context.fill();
    context.fillStyle = PALETTE.wolfDark;
    context.beginPath(); context.ellipse(27, -3, 6, 4, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.wolfEye;
    context.beginPath(); context.arc(20, -8, 2.6, 0, Math.PI * 2); context.fill();
    // Legs.
    context.fillStyle = PALETTE.wolfDark;
    context.fillRect(-14, 6, 5, 8);
    context.fillRect(-4, 6, 5, 8);
    context.fillRect(6, 6, 5, 8);
    context.fillRect(14, 6, 5, 8);
    context.restore();
    if (w.health < w.maxHealth) {
      bar(w.x - 20, w.y - 34, 40, 6, w.health / w.maxHealth, '#e5534b', '#e5534b');
    }
    text(w.alpha ? '🐺 ALPHA WOLF' : '🐺 WOLF', w.x, w.y - 42, 11, w.alpha ? '#ff5a4a' : '#ff8a7a', 'center', 'bold');
  }

  function drawPanel(state) {
    const p = state.player;
    context.fillStyle = PALETTE.panel;
    rr(context, PANEL_X, 36, PANEL_W, 560, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    rr(context, PANEL_X, 36, PANEL_W, 560, 12);
    context.stroke();
    text('🔥 EMBER HOLLOW', PANEL_X + 16, 66, 19, PALETTE.gold, 'left', 'bold');
    text(`Survive ${DAYS_TO_WIN} nights — build & endure`, PANEL_X + 16, 88, 12, PALETTE.muted, 'left');
    text('HEALTH', PANEL_X + 16, 116, 14, PALETTE.text, 'left', 'bold');
    bar(PANEL_X + 90, 102, 118, 14, p.health / PLAYER.maxHealth, PALETTE.hpGood, PALETTE.hpBad);
    text(`${Math.ceil(p.health)}`, PANEL_X + 232, 116, 14, PALETTE.text, 'right');
    text('HUNGER', PANEL_X + 16, 142, 14, PALETTE.text, 'left', 'bold');
    bar(PANEL_X + 90, 128, 118, 14, p.hunger / PLAYER.maxHunger, PALETTE.hungerGood, PALETTE.hungerBad);
    text(`${Math.ceil(p.hunger)}`, PANEL_X + 232, 142, 14, PALETTE.text, 'right');
    text('— INVENTORY —', PANEL_X + 16, 172, 13, PALETTE.muted, 'left', 'bold');
    text(`🪵 Wood   ${p.wood}`, PANEL_X + 16, 196, 16, PALETTE.text, 'left');
    text(`🪨 Stone  ${p.stone}`, PANEL_X + 16, 220, 16, PALETTE.text, 'left');
    text(`🫐 Berries ${p.food}  (Q to eat)`, PANEL_X + 16, 244, 16, PALETTE.text, 'left');
    text('— CAMP —', PANEL_X + 16, 274, 13, PALETTE.muted, 'left', 'bold');
    text(
      `${state.campfires.length ? '✅' : '⬜'} Campfire  ${CAMPFIRE.wood}🪵+${CAMPFIRE.stone}🪨`,
      PANEL_X + 16, 298, 15, state.campfires.length ? '#8fd07a' : PALETTE.text, 'left',
    );
    text(
      `${state.shelters.length ? '✅' : '⬜'} Shelter    ${SHELTER.wood}🪵+${SHELTER.stone}🪨`,
      PANEL_X + 16, 322, 15, state.shelters.length ? '#8fd07a' : PALETTE.text, 'left',
    );
    text(`Wolves slain  ${state.slain}`, PANEL_X + 16, 352, 14, PALETTE.muted, 'left');
    text(`Gathered  ${state.gathered}`, PANEL_X + 16, 374, 14, PALETTE.muted, 'left');
    text(`Score  ${state.score}`, PANEL_X + 16, 398, 15, PALETTE.gold, 'left', 'bold');
    text('— HOW TO PLAY —', PANEL_X + 16, 428, 13, PALETTE.muted, 'left', 'bold');
    const lines = [
      'WASD / arrows — move',
      'E or click — gather',
      'B — build camp / shelter',
      'Space — swing axe',
      'Q — eat berries',
      'P pause · M mute',
    ];
    lines.forEach((line, i) => text(line, PANEL_X + 16, 450 + i * 20, 13, PALETTE.text, 'left'));
    text(
      state.isNight ? '🌙 Night — wolves hunt!' : '☀️ Day — gather & build',
      PANEL_X + 16, 580, 14, state.isNight ? '#ff8a7a' : '#ffd94d', 'left', 'bold',
    );
  }

  function drawHud(state) {
    const p = state.player;
    context.fillStyle = 'rgba(14,26,18,0.78)';
    context.fillRect(0, 0, 1008, 44);
    // Day / night clock: sun-or-moon icon, day number, progress bar.
    const label = state.isNight ? '🌙 NIGHT' : '☀️ DAY';
    text(`${label} ${state.day} / ${DAYS_TO_WIN}`, 20, 29, 20, state.isNight ? '#cdd6ff' : '#ffd94d', 'left', 'bold');
    const frac = state.isNight
      ? (state.cyclePos - DAY_LEN) / (CYCLE_LEN - DAY_LEN)
      : state.cyclePos / DAY_LEN;
    context.fillStyle = 'rgba(255,255,255,0.2)';
    rr(context, 210, 14, 150, 12, 6);
    context.fill();
    context.fillStyle = state.isNight ? '#8fa3e8' : '#ffd94d';
    rr(context, 210, 14, Math.max(6, 150 * frac), 12, 6);
    context.fill();
    text(`❤️ ${Math.ceil(p.health)}`, 400, 29, 18, '#ff8a7a', 'left', 'bold');
    text(`🍖 ${Math.ceil(p.hunger)}`, 520, 29, 18, '#f5a623', 'left', 'bold');
    text(`🪵${p.wood}  🪨${p.stone}  🫐${p.food}`, 640, 29, 18, PALETTE.text, 'left', 'bold');
    text(`🐺 ${state.wolves.length}  ·  Score ${state.score}`, 820, 29, 16, PALETTE.muted, 'left');
    if (state.message && state.messageTimer > 0) {
      context.fillStyle = 'rgba(14,26,18,0.8)';
      rr(context, 254, 52, 500, 30, 8);
      context.fill();
      text(state.message, 504, 73, 16, PALETTE.gold, 'center', 'bold');
    }
  }

  function drawWorld(state, t) {
    drawGround(state, t);
    drawSunMoon(state);
    const nodes = [...state.trees, ...state.rocks, ...state.bushes].sort((a, b) => a.y - b.y);
    for (const n of nodes) drawNode(n, t);
    for (const s of state.shelters) drawShelter(s);
    for (const f of state.campfires) drawCampfire(f, t);
    const foes = [...state.wolves].sort((a, b) => a.y - b.y);
    for (const w of foes) drawWolf(w, t);
    drawPlayer(state, t);
    for (const pt of state.parts) {
      context.globalAlpha = Math.max(0, pt.life / pt.max);
      context.fillStyle = pt.color;
      context.beginPath();
      context.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    context.font = `bold 13px ${FONT}`;
    context.textAlign = 'left';
    for (const f of state.floaters) {
      context.globalAlpha = Math.max(0, f.life / f.max);
      context.fillStyle = f.color;
      context.fillText(f.text, f.x, f.y);
    }
    context.globalAlpha = 1;
    // Night darkness settles over everything except the firelight.
    const d = darkness(state);
    if (d > 0.05) {
      context.fillStyle = `rgba(8,12,40,${d})`;
      context.fillRect(0, 0, 1008, FIELD.height);
      for (const f of state.campfires) {
        const glow = context.createRadialGradient(f.x, f.y, 10, f.x, f.y, 150);
        glow.addColorStop(0, 'rgba(255,180,80,0.30)');
        glow.addColorStop(1, 'rgba(255,180,80,0)');
        context.fillStyle = glow;
        context.beginPath(); context.arc(f.x, f.y, 150, 0, Math.PI * 2); context.fill();
      }
    }
  }

  function drawCenterPanel(title, lines, prompt, dim, topY) {
    context.fillStyle = `rgba(10,18,12,${dim})`;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 640;
    const h = 150 + lines.length * 34;
    const x = (FIELD.width - w) / 2;
    const y = topY !== undefined ? topY : (FIELD.height - h) / 2;
    context.fillStyle = PALETTE.panel;
    rr(context, x, y, w, h, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    rr(context, x, y, w, h, 14);
    context.stroke();
    text(title, FIELD.width / 2, y + 64, 40, PALETTE.text, 'center', 'bold');
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + 108 + i * 34, 19, PALETTE.muted, 'center'));
    text(prompt, FIELD.width / 2, y + h - 30, 20, PALETTE.gold, 'center');
  }

  function draw(state, screen, best, t) {
    const time = t ?? state.time;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawWorld(state, time);
    drawPanel(state);
    if (screen === SCREEN_TITLE) {
      drawCenterPanel(
        '🔥 EMBER HOLLOW',
        [
          'A clearing, three nights, and the wolves beyond the trees.',
          'Gather wood, stone and berries. Build a campfire and a shelter.',
          'Survive 3 day/night cycles — hunger and wolves will stop you.',
          `Best score ${best}`,
        ],
        'Press Space or click to begin',
        0.32,
        52,
      );
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      drawCenterPanel('Paused', ['The hollow waits — the fire does not go out.'], 'Press P to resume', 0.55);
    } else if (screen === SCREEN_OVER) {
      drawCenterPanel(
        '💀  THE HOLLOW CLAIMS YOU',
        [
          state.overReason || 'Your light goes out.',
          `Day ${state.day} · Score ${state.score} · Wolves slain ${state.slain}`,
          `Best ${best}`,
        ],
        'Press Space or click to try again',
        0.55,
        52,
      );
    } else if (screen === SCREEN_WIN) {
      drawCenterPanel(
        '🌅  YOU SURVIVED!',
        [
          'Three nights endured — the campfire still burns at dawn.',
          `Score ${state.score} · Wolves slain ${state.slain} · Gathered ${state.gathered}`,
          `Best ${best}`,
        ],
        'Press Space or click to play again',
        0.55,
        52,
      );
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}

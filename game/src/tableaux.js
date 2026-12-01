import { AXE } from './rules.js';
import { makeRun, makeWolf } from './simulation.js';

const GROVE = [
  ['wood', 138, 343], ['wood', 226, 296], ['wood', 354, 338], ['wood', 504, 300],
  ['wood', 674, 327], ['wood', 841, 291], ['wood', 1000, 317], ['wood', 1187, 338],
  ['wood', 139, 570], ['wood', 1153, 604], ['wood', 360, 594], ['wood', 832, 587],
  ['stone', 183, 449], ['stone', 310, 379], ['stone', 562, 400], ['stone', 748, 546],
  ['stone', 1071, 379], ['stone', 991, 571], ['stone', 542, 586],
  ['berries', 95, 491], ['berries', 268, 559], ['berries', 451, 454], ['berries', 631, 529],
  ['berries', 725, 335], ['berries', 1128, 474], ['berries', 896, 494],
];

export const SHOT_NAMES = ['start', 'play', 'build', 'night'];

export function makeTableau(name, seed) {
  const run = makeRun(seed);
  run.nodes = GROVE.map(([kind, x, y], index) => ({ kind, x, y, variant: run.nodes[index].variant, hits: 3, regrow: 0 }));
  run.camp.fire = { x: 739, y: 458 };
  run.camp.shelter = { x: 949, y: 418 };
  Object.assign(run.bag, { wood: 5, stone: 4, berries: 6 });
  Object.assign(run.gathered, { wood: 18, stone: 12, berries: 8 });
  Object.assign(run.player, { x: 834, y: 438, health: 96, hunger: 76, facing: Math.PI });
  run.day = 2;
  run.phaseTime = 13;
  run.time = 85;
  run.wolves = [makeWolf(1051, 501, 'wolf', Math.PI, true)];

  if (name === 'start') {
    run.day = 1;
    run.phaseTime = 0;
    run.time = 0.76;
    run.camp.fire = { x: 305, y: 474 };
    run.camp.shelter = { x: 955, y: 445 };
    Object.assign(run.player, { x: 619, y: 528, health: 100, hunger: 88 });
    run.wolves[0].x = 1082;
    run.wolves[0].y = 533;
  } else if (name === 'play') {
    Object.assign(run.player, { x: 402, y: 468, facing: -0.28, work: 0.22 });
    const bush = run.nodes.find(node => node.x === 451);
    bush.hits = 2;
    run.effects.push({ x: bush.x, y: bush.y - 42, time: 0.74, text: '+2 berries' });
  } else if (name === 'night') {
    run.day = 3;
    run.phase = 'night';
    run.phaseTime = 8;
    run.time = 194.14;
    Object.assign(run.player, { x: 600, y: 428, health: 72, hunger: 58, swing: 0.38, swingAngle: Math.PI });
    run.wolves = [
      makeWolf(552, 450, 'alpha', 0), makeWolf(482, 388, 'wolf', 0), makeWolf(544, 526, 'wolf', 0),
      makeWolf(994, 535, 'alpha', Math.PI), makeWolf(1072, 440, 'wolf', Math.PI), makeWolf(844, 528, 'wolf', Math.PI),
    ];
    for (const wolf of run.wolves) wolf.alert = true;
    run.wolves[0].health -= AXE.damage;
  }
  return run;
}

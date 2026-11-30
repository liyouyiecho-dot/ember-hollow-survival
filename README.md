# Ember Hollow

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/liyouyiecho-dot/ember-hollow-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/liyouyiecho-dot/ember-hollow-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Survive three day/night cycles in a forest clearing. Gather wood, stone and
berries, build a campfire and a shelter, eat when hungry, and drive off the
wolves that hunt at night with your axe. Firelight scares off ordinary
wolves — but not the Alpha.

An entry for [make.fun's "Make the best survival game" bounty](https://make.fun/bounty/best-survival-game-20261130-2200) ($100 in USDC).

## How to play

- **WASD / arrow keys** — move
- **E or click** — gather (tree +2 wood, rock +2 stone, berry bush +2 food per hit; a node is spent after 3 hits and regrows elsewhere after 9 s)
- **B** — build (campfire first: 5 wood + 3 stone, then shelter: 8 wood + 5 stone)
- **Space** — swing axe
- **Q** — eat berries (+25 hunger, +5 health)
- **P** — pause, **M** — mute

## Systems

- Health 100, hunger 100 (drains 0.55/s by day, 0.75/s at night; at zero hunger you lose 2 health/s)
- Campfire (radius 135, drives wolves away, slow healing nearby) and shelter (radius 100, drives wolves away)
- Win by surviving 3 full day/night cycles (42 s day + 30 s night each) with both the campfire and the shelter built
- Wolves at night (night 1: 3, night 2: 4 + 1 Alpha, night 3: 5 + 2 Alpha); from day 2 a lone wolf patrols by day. Alphas have more health, are faster, bite harder, and are not afraid of fire
- Synthesized WebAudio sound effects, no external assets; best score saved in localStorage

## Run it

```sh
node serve.ts --port 8080
```

Then open http://127.0.0.1:8080/ in a desktop browser. The game is plain
static files under `game/` and loads offline.

## Screenshots

See `screenshots/` — title screen, daytime gathering, the built camp, and a
night wolf attack.

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/sw897636-web/turkey-run-game-20261127/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/sw897636-web/turkey-run-game-20261127/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Gobble's Great Escape

Thanksgiving is coming. You are the main course. Run.

A complete, original turkey escape game for the [make.fun turkey-run-game-01 bounty](https://make.fun/bounty/turkey-run-game-01): a side-scrolling escape runner in plain HTML5 canvas, no libraries, no network requests, all art drawn in code and all sound synthesized live with WebAudio.

## How to play

- **← → / A D** — scurry left and right to dodge falling carving knives
- **SPACE / ↑ / W** — jump (twice for a double jump); click or tap also jumps
- **↓ / S** — slide under washing lines and knife racks, or hide in a haystack when one is near
- **SHIFT** — dash for a burst of daylight from the farmer
- **P** — pause, **M** — mute

Outrun the farmer through three stages — **the farmyard, the barn, the kitchen** — jumping fences, hay bales and the hot oven, sliding under knife racks, dodging falling carving knives, grabbing corn for points and golden corn for a bonus. Hide in a haystack to make the farmer lose your trail. Reach the forest gate 1200m away and you are free. Get caught, or run out of hearts, and dinner is served.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — page shell, canvas, module entry
- `game/src/config.js` — tuning, stages, seeded RNG
- `game/src/main.js` — game states, loop, collisions, scoring
- `game/src/turkey.js` — the turkey: physics and its own drawing
- `game/src/farmer.js` — the farmer: chase / search / corner AI and drawing
- `game/src/world.js` — hazards, pickups, falling knives, spawning
- `game/src/render.js` — scenery, HUD, title and end screens
- `game/src/audio.js` — WebAudio synthesized sounds and music
- `game/src/input.js` — keyboard, mouse and touch input
- `main.ts` — the make.fun hand-in program (Node 22, stdlib only)
- `screenshots/` — real renders of the game, taken in headless Chromium

MIT licensed. Built for make.fun's turkey-run-game-01 competition.

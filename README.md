# Turkey Run — Escape the Farm

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Unknown77777777777/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Unknown77777777777/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A 2D endless-runner in vanilla JS (canvas, no libraries, no network). A turkey
flees the farm before Thanksgiving while a farmer gives chase. Jump fences, hay
bales, tractors and ovens; slide under windmills, low branches and the swinging
carving knife. Grab golden feathers to fill your RAGE meter — full rage triggers
**GOBBLE DASH**: 5 seconds of invincible, feather-magnet speed. Near-misses build
a combo up to x5. Three hearts; reach 2,500 m and you **ESCAPE** to the forest.

Biomes change every 1,000 m (Farm → Road → Forest), the farmer closes in every
time you get hit, and your best score is saved locally. Generative WebAudio
sound effects, pause/mute, and touch controls for phones.

## Controls

| Input | Action |
|---|---|
| Space / ↑ / tap right | Jump |
| ↓ / S / tap left | Slide |
| R | Retry after being caught |
| P / Esc | Pause |
| M | Mute |
| Enter | Start / confirm |

## Run it

```sh
# from the repo root
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

## Layout

- `game/index.html` — canvas + touch buttons
- `game/src/config.js` — tuning, palette, biomes, obstacle catalogue
- `game/src/input.js` — keyboard / mouse / touch
- `game/src/audio.js` — generative WebAudio SFX
- `game/src/player.js` — turkey physics + drawing
- `game/src/world.js` — obstacles, feathers, biomes, farmer
- `game/src/render.js` — all canvas drawing + HUD + overlays
- `game/src/shots.js` — screenshot staging via `?shot=<name>&seed=<n>`
- `game/src/main.js` — loop + state machine + scoring
- `main.ts` — make.fun hand-in (copies `game/` + `screenshots/` to `/output`)

## Screenshots

Rendered with Playwright from the real game (`?shot=…&seed=1`):

1. `1-cover.jpg` — gameplay, farmer chasing, three obstacles ahead
2. `2-jump.jpg` — mid-air jump, feathers, NEAR MISS x3 combo
3. `3-gameover.jpg` — CAUGHT screen with NEW BEST! + Retry
4. `4-title.jpg` — title screen: TURKEY RUN, start prompt, controls

## License

MIT — see [LICENSE](LICENSE).

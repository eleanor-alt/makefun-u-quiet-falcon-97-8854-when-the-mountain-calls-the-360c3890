# makefun-u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/eleanor-alt/makefun-u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/eleanor-alt/makefun-u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

**When the Mountain Calls** — an original ASCII roguelike in the browser. A seed builds a
mountain pass of nine connected, named regions and sets exactly one quest: recover the Sun
Relic, break a three-rune curse, or drive out the pass-beast. A true clue names the gear the
pass demands — iron spikes for the black ice of region 8, an ember cloak for the vents of
region 9, a rope for chasm shortcuts — because gear, not levels, gates the danger.

Ordinary encounters are a real choice, spelled out on screen: strike, heavy blow with
knockback, guard-and-riposte, throw a stone, drink a draught, or step away into brush,
meltwater and gate chokepoints. Finish the quest and the pass changes behind you — storm,
rockfalls, frozen rivers, fresh wolves — and you must backtrack home to the Pine Gate.
Death ends the run; either way the outcome is reported with seed, turns, kills and gold.

## Run it

```sh
node serve.ts
# open http://localhost:8080  (add ?seed=your-seed for a chosen mountain)
```

Keys: arrows / WASD / HJKL move (bump to strike), `1` strike, `2` heavy, `3` guard,
`4` throw stone, `Q` draught, `.` wait, `R` retry seed, Shift+`N` new seed. Clicking a
neighbouring tile also moves. No dependencies, no network: `game/` is plain static files.

Hand-in check (copies `game/` + `screenshots/` to `out/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source layout, one job per file: `game/src/rng.js` (seeded randomness), `regions.js`
(the nine regions, quests, gear, monsters), `world.js` (pass generation, hazard bands,
the changed return), `rules.js` (turns and the encounter choices), `render.js` (the ASCII
canvas and panels), `shots.js` (screenshot scenes), `main.js` (input). `vendor/makefun-game.ts`
is make.fun's dossier library, vendored unchanged.

Art credit: original ASCII glyphs drawn in code — no external art pack used.

---

<sub>Entered on [make.fun](https://make.fun/?ref=mfztwn6d&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>

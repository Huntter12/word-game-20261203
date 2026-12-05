# BLENDSMITH — The Portmanteau Forge

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Huntter12/word-game-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Huntter12/word-game-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Built for the [make.fun bounty "Build a Word Game People Want to Play"](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

A word game with a forge at its heart: two parent words are poured into the crucible and you hammer out the single blended word — *breakfast + lunch = brunch*, *smoke + fog = smog*. Ten rounds, forty hand-authored portmanteaus, Wordle-style letter feedback on a glowing anvil, forge-fuel for wrong guesses, hints that cost points, and streaks that multiply your score. A correct forge strikes sparks and rings the anvil; three wrong guesses shatter the round. And the forge runs backwards too: on split rounds the game shows you the blend and one parent, and you must name the missing parent — *podcast − pod = cast*. Only blends where the missing parent is fairly deducible from the blend itself ever split.

## How to play

- **Type letters** on your keyboard or click the on-screen keys
- **Enter** — forge the guess; **Backspace** — delete a letter
- **Green** is the right letter in the right place, **amber** the right letter in the wrong place, **grey** is not in the word
- **Split rounds** (rounds 3, 6 and 9, when the blend allows it) — the blend and one parent are shown; type the missing parent instead. The letters the given parent contributed glow gold inside the blend; the dim letters are the part to find
- **H** — hint (reveals a letter, −25 points) · **S** — skip the round · **P** — pause · **M** — mute · **R** — restart
- Three wrong guesses shatter a round; forge all 10 rounds to earn your smith's rank, from Apprentice Smith to Blendmaster

## How to run it

No build step, no network: the game is plain static files under `game/`.

```sh
node serve.ts
```

Then open http://localhost:8080 — the game plays in desktop Chrome with keyboard and mouse. All sounds are synthesised with the Web Audio API; there are no audio files and no network requests.

## Layout

- `game/index.html` — page shell
- `game/style.css` — the forge look: charcoal, ember orange, molten gold
- `game/src/config.js` — tuning and scoring
- `game/src/words.js` — the 40 hand-authored portmanteaus (each verified a true fusion of its parents)
- `game/src/forge.js` — round state, guess checking, feedback colours, scoring
- `game/src/split.js` — split rounds: which blends unmake fairly, and which parent is given
- `game/src/melt.js` — the melt: which letters of a blend came from which parent
- `game/src/input.js` — physical keyboard + on-screen keyboard
- `game/src/audio.js` — synthesised clang, thud and sparkle
- `game/src/render.js` — screens, anvil, tiles and sparks
- `game/src/hud.js` — score, streak, round and forge-fuel
- `game/src/main.js` — screen flow and animation loop
- `game/src/shots.js` — `?shot=` staging for the screenshots
- `scripts/check-blends.mjs` — build-time checks: every blend is a true fusion, every split is fair, feedback scoring, and a full game played through the real rules

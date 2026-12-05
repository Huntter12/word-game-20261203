// Screenshot staging behind ?shot=start|play|forge|results. Each scene
// plays the real rules forward from a fresh game with a fixed seed, so
// the frame is what a short game really looks like and the same seed
// always gives the same frame. No scene edits the game code's rules:
// they only drive the public game flow (start, guess, hint, advance).
import { CONFIG } from './config.js';
import { BLENDS } from './words.js';
import { startGame, submitGuess, advanceRound, shuffleWith, roundAnswer } from './forge.js';
import { mulberry32 } from './forge.js';
import { makeSparks, drawSparks } from './render.js';

const SHOT_SEED = 1;

/** A wrong guess with mixed feedback: the blend with two letters swapped. */
function scrambledGuess(blend) {
  if (blend.length < 3) return blend;
  const letters = blend.split('');
  const tmp = letters[1];
  letters[1] = letters[2];
  letters[2] = tmp;
  return letters.join('');
}

/** Start a fresh seeded game and return its first round's blend. */
function freshGame(api) {
  const game = api.game;
  game.seed = SHOT_SEED;
  game.rounds = shuffleWith(SHOT_SEED, BLENDS).slice(0, CONFIG.ROUNDS_PER_GAME);
  startGame(game);
  api.setInput('');
  api.setRoundStartedAt(performance.now());
  return game.round.entry.blend;
}

function stageStart(api) {
  api.game.phase = 'title';
  api.game.round = null;
  api.render();
}

function stagePlay(api) {
  const blend = freshGame(api);
  const game = api.game;
  // One real wrong guess (mixed green/amber feedback), then a half-typed
  // second guess sitting on the anvil.
  submitGuess(game, scrambledGuess(blend), 12);
  api.setInput(blend.slice(0, Math.ceil(blend.length / 2)));
  api.render();
}

function stageForge(api) {
  const blend = freshGame(api);
  const game = api.game;
  // Walk to the first split round (round 3 on seed 1: PODCAST, given
  // POD, find CAST) and solve it for real, then freeze one burst of
  // sparks over the glowing anvil so the frame holds the strike at
  // its peak. The shot is the game's second wordplay skill, solved.
  while (game.round.kind !== 'split' && game.roundIndex < CONFIG.ROUNDS_PER_GAME - 1) {
    advanceRound(game);
  }
  submitGuess(game, roundAnswer(game.round), 9);
  api.render();
  api.burstSparksAtAnvil();
  const rng = mulberry32(SHOT_SEED);
  const sparks = makeSparks(rng);
  for (const spark of sparks) spark.age = spark.life * 0.35;
  api.setSparks(sparks);
  api.sizeSparksCanvas();
  const origin = api.getSparksOrigin();
  drawSparks(api.sparksCanvas, sparks, origin.x, origin.y, 0);
}

function stageResults(api) {
  const game = api.game;
  game.seed = SHOT_SEED;
  game.rounds = shuffleWith(SHOT_SEED, BLENDS).slice(0, CONFIG.ROUNDS_PER_GAME);
  startGame(game);
  api.setInput('');
  // Play a full game through the real rules: solve seven rounds fast,
  // shatter three with three wrong guesses each, then show the rank.
  // Each round is solved with its own answer — the blend on forge
  // rounds, the missing parent on split rounds.
  for (let round = 0; round < CONFIG.ROUNDS_PER_GAME; round += 1) {
    const blend = roundAnswer(game.round);
    if (round % 10 < 7) {
      submitGuess(game, blend, 8 + round);
    } else {
      for (let strike = 0; strike < CONFIG.STRIKES_PER_ROUND; strike += 1) {
        submitGuess(game, scrambledGuess(blend), 20);
      }
    }
    if (round < CONFIG.ROUNDS_PER_GAME - 1) advanceRound(game);
  }
  advanceRound(game);
  api.render();
}

/**
 * Set the game to the named scene (start, play, forge, results; any
 * other name is start) and draw it once.
 */
export function stageShot(name, api) {
  if (name === 'play') stagePlay(api);
  else if (name === 'forge') stageForge(api);
  else if (name === 'results') stageResults(api);
  else stageStart(api);
}

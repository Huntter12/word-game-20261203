// Round state, guess checking and scoring for BLENDSMITH. Pure logic:
// no DOM, no audio, no clock of its own — main.js owns the screen and
// passes the elapsed seconds in, so the same code runs in the browser,
// in the screenshot stager and in the build-time tests.
import { BLENDS } from './words.js';
import { CONFIG } from './config.js';
import { roundKind, splitFor } from './split.js';

/** The word a round asks for: the blend on a forge round, the missing parent on a split round. */
export function roundAnswer(round) {
  return round.kind === 'split' ? round.target : round.entry.blend;
}

/** Small deterministic PRNG (mulberry32): one seed, one game order. */
export function mulberry32(seed) {
  let t = seed >>> 0;
  return function next() {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** A shuffled copy of `items` drawn with `seed`; the same seed, same order. */
export function shuffleWith(seed, items) {
  const rng = mulberry32(seed);
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/**
 * Wordle-style feedback for `guess` against `answer`: 'correct' is the
 * right letter in the right place, 'present' the right letter in the
 * wrong place, 'absent' not in the word. Duplicate letters are counted
 * honestly: a letter can only be marked present as many times as the
 * answer still holds it after the correct ones are taken.
 */
export function scoreFeedback(guess, answer) {
  const g = guess.toLowerCase().split('');
  const a = answer.toLowerCase().split('');
  const marks = new Array(g.length).fill('absent');
  const remaining = {};
  for (let i = 0; i < a.length; i += 1) {
    if (g[i] === a[i]) marks[i] = 'correct';
    else remaining[a[i]] = (remaining[a[i]] ?? 0) + 1;
  }
  for (let i = 0; i < g.length; i += 1) {
    if (marks[i] === 'correct') continue;
    if ((remaining[g[i]] ?? 0) > 0) {
      marks[i] = 'present';
      remaining[g[i]] -= 1;
    }
  }
  return marks;
}

/** Points for a solved round: base + speed bonus, multiplied by streak. */
export function pointsForRound(streakBefore, secondsUsed, hintsUsed) {
  const timeBonus = Math.max(
    0,
    Math.round(CONFIG.TIME_BONUS_MAX * (1 - secondsUsed / CONFIG.TIME_BONUS_SECONDS)),
  );
  const purse = CONFIG.BASE_POINTS + timeBonus - hintsUsed * CONFIG.HINT_COST;
  const multiplier = 1 + CONFIG.STREAK_STEP * streakBefore;
  return Math.max(10, Math.round(purse * multiplier));
}

/** Rank title for the results screen, by rounds forged correctly. */
export function rankFor(correct) {
  for (const rank of CONFIG.RANKS) {
    if (correct >= rank.minCorrect) return rank;
  }
  return CONFIG.RANKS[CONFIG.RANKS.length - 1];
}

/** A fresh game: 10 rounds drawn from the 40 blends, in seeded order. */
export function createGame(seed) {
  const rounds = shuffleWith(seed, BLENDS).slice(0, CONFIG.ROUNDS_PER_GAME);
  return {
    seed,
    rounds,
    roundIndex: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    correct: 0,
    hintsSpent: 0,
    phase: 'title',
    round: null,
    lastEvent: null,
  };
}

/** Start (or restart) round play from the title screen. */
export function startGame(game) {
  game.phase = 'play';
  game.roundIndex = 0;
  game.score = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.correct = 0;
  game.hintsSpent = 0;
  game.round = newRound(game.rounds[0], 0);
  game.lastEvent = { type: 'started' };
  return game;
}

function newRound(entry, roundIndex) {
  const kind = roundKind(entry, roundIndex);
  const split = kind === 'split' ? splitFor(entry) : null;
  return {
    entry,
    kind,
    given: split ? split.givenWord : null,
    givenSide: split ? split.given : null,
    target: split ? split.target : null,
    guesses: [],
    strikes: 0,
    hintsUsed: 0,
    revealed: {},
    solved: false,
    failed: false,
    points: 0,
    secondsUsed: 0,
  };
}

/** The round currently on the anvil. */
export function currentRound(game) {
  return game.round;
}

/**
 * Forge a guess. Returns an event describing what happened: 'invalid'
 * (wrong length or non-letters), 'repeat' (already tried, no penalty),
 * 'strike' (wrong, fuel lost), 'solved' (the blend, points paid) or
 * 'failed' (third strike, the word is revealed). `secondsUsed` is the
 * round's elapsed time, for the speed bonus; 0 keeps the full bonus.
 */
export function submitGuess(game, word, secondsUsed = 0) {
  const round = game.round;
  const guess = String(word ?? '').toLowerCase().trim();
  const answer = roundAnswer(round);
  if (round.solved || round.failed || game.phase !== 'play') {
    return { type: 'ignored' };
  }
  if (guess.length !== answer.length || /[^a-z]/.test(guess)) {
    game.lastEvent = { type: 'invalid', guess };
    return game.lastEvent;
  }
  if (round.guesses.some((g) => g.word === guess)) {
    game.lastEvent = { type: 'repeat', guess };
    return game.lastEvent;
  }
  const feedback = scoreFeedback(guess, answer);
  round.guesses.push({ word: guess, feedback });
  round.secondsUsed = secondsUsed;
  if (guess === answer) {
    round.solved = true;
    round.points = pointsForRound(game.streak, secondsUsed, round.hintsUsed);
    game.score += round.points;
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    game.correct += 1;
    game.lastEvent = { type: 'solved', guess, points: round.points, streak: game.streak };
    return game.lastEvent;
  }
  round.strikes += 1;
  if (round.strikes >= CONFIG.STRIKES_PER_ROUND) {
    round.failed = true;
    game.streak = 0;
    game.lastEvent = { type: 'failed', guess, answer };
    return game.lastEvent;
  }
  game.lastEvent = { type: 'strike', guess, strikes: round.strikes };
  return game.lastEvent;
}

/**
 * Reveal one unrevealed letter of the answer on the anvil. Costs
 * HINT_COST points from the round's purse; at most HINTS_PER_ROUND
 * per round. Returns the revealed {position, letter}, or null.
 */
export function useHint(game) {
  const round = game.round;
  if (round.solved || round.failed || game.phase !== 'play') return null;
  if (round.hintsUsed >= CONFIG.HINTS_PER_ROUND) return null;
  const answer = roundAnswer(round);
  const hidden = [];
  for (let i = 0; i < answer.length; i += 1) {
    if (!round.revealed[i]) hidden.push(i);
  }
  if (hidden.length === 0) return null;
  const position = hidden[Math.floor(Math.random() * hidden.length)];
  round.revealed[position] = answer[position];
  round.hintsUsed += 1;
  game.hintsSpent += 1;
  game.lastEvent = { type: 'hint', position, letter: answer[position] };
  return game.lastEvent;
}

/** Give up the round: the word is revealed, the streak resets, no points. */
export function skipRound(game) {
  const round = game.round;
  if (round.solved || round.failed || game.phase !== 'play') return null;
  round.failed = true;
  game.streak = 0;
  game.lastEvent = { type: 'skipped', answer: roundAnswer(round) };
  return game.lastEvent;
}

/**
 * Move to the next round. Returns true when another round follows,
 * false when the game is over and the results screen is due.
 */
export function advanceRound(game) {
  if (game.roundIndex + 1 >= CONFIG.ROUNDS_PER_GAME) {
    game.phase = 'results';
    game.round = null;
    return false;
  }
  game.roundIndex += 1;
  game.round = newRound(game.rounds[game.roundIndex], game.roundIndex);
  game.lastEvent = { type: 'round', index: game.roundIndex };
  return true;
}

/** Final tally for the results screen. */
export function gameResults(game) {
  const rank = rankFor(game.correct);
  return {
    score: game.score,
    correct: game.correct,
    rounds: CONFIG.ROUNDS_PER_GAME,
    bestStreak: game.bestStreak,
    hintsSpent: game.hintsSpent,
    rankTitle: rank.title,
    rankLine: rank.line,
    recap: game.rounds.map((entry, i) => ({
      index: i + 1,
      blend: entry.blend,
      parents: `${entry.a} + ${entry.b}`,
      kind: roundKind(entry, i),
    })),
  };
}

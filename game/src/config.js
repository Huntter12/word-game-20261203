// Tuning and scoring for BLENDSMITH: one place for every number the
// forge runs on, so balancing never means hunting through game logic.
export const CONFIG = {
  /** Rounds in one game. */
  ROUNDS_PER_GAME: 10,
  /** Wrong guesses that shatter a round before the word is revealed. */
  STRIKES_PER_ROUND: 3,
  /** Points for forging a blend before any bonus. */
  BASE_POINTS: 100,
  /** Fastest-forge bonus, paid in full at 0 s, gone after this many seconds. */
  TIME_BONUS_MAX: 50,
  TIME_BONUS_SECONDS: 45,
  /** Each point of streak multiplies the round purse by this much. */
  STREAK_STEP: 0.25,
  /** Points a hint costs, and how many hints one round allows. */
  HINT_COST: 25,
  HINTS_PER_ROUND: 3,
  /** Milliseconds a forge-strike celebration lasts before the next round. */
  STRIKE_CELEBRATION_MS: 1600,
  /** Rank titles on the results screen, by rounds forged correctly. */
  RANKS: [
    { minCorrect: 10, title: 'BLENDMASTER', line: 'The forge bows to you. A perfect game.' },
    { minCorrect: 8, title: 'WORDSMITH', line: 'Your blends ring true on the anvil.' },
    { minCorrect: 5, title: 'JOURNEYMAN', line: 'A steady hand and a sharp ear for words.' },
    { minCorrect: 0, title: 'APPRENTICE SMITH', line: 'The forge is patient. Strike again.' },
  ],
};

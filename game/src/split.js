// Split rounds: unmaking a blend. On a split round the game shows
// the blend and ONE of its parents, and the player must name the
// missing parent — the forge run backwards. It is the game's second
// wordplay skill: forging asks "what do these two words make?", a
// split asks "what word, fused with this one, makes that blend?"
// The same 40 blends, the same Wordle-style feedback, the same fuel
// and scoring — only the question is reversed.
//
// A split is only fair when the blend itself gives the player enough
// of the missing word: the part the missing parent contributes to the
// blend must be at least half of that parent's letters (SPLIT_MIN_
// COVERAGE). 35 of the 40 blends clear that bar in one direction;
// the other five (bit, modem, bionic, telecast, simulcast) stay forge
// rounds, so a split round is never a blind guess. Which parent is
// given is the direction with the higher coverage — the player is
// always shown the parent that hides the least of the answer.
import { meltSplit } from './melt.js';

/** Round indexes (0-based) that split instead of forging, when fair. */
export const SPLIT_ROUND_INDEXES = [2, 5, 8];

/** The missing parent's contributed part must cover this much of it. */
export const SPLIT_MIN_COVERAGE = 0.5;

/**
 * The split for one entry, or null when neither direction is fair:
 * { given: 'a' | 'b', givenWord, target, coverage, split } — `given`
 * names the parent shown on the forge, `target` the parent the
 * player must name, `coverage` how much of the target the blend
 * itself reveals, and `split` the melt cut that proves both.
 */
export function splitFor(entry) {
  const split = meltSplit(entry);
  if (!split) return null;
  const coverageB = split.bPart.length / entry.b.length;
  const coverageA = split.aPart.length / entry.a.length;
  const pick = coverageB >= coverageA
    ? { given: 'a', givenWord: entry.a, target: entry.b, coverage: coverageB }
    : { given: 'b', givenWord: entry.b, target: entry.a, coverage: coverageA };
  if (pick.coverage < SPLIT_MIN_COVERAGE) return null;
  return { ...pick, split };
}

/**
 * The kind of round `roundIndex` of a game is for `entry`: 'split'
 * on a split slot whose blend splits fairly, 'forge' everywhere else.
 */
export function roundKind(entry, roundIndex) {
  if (!SPLIT_ROUND_INDEXES.includes(roundIndex)) return 'forge';
  return splitFor(entry) ? 'split' : 'forge';
}

/** How many of the 40 blends split fairly — the check script pins it. */
export function splitFairCount(entries) {
  return entries.filter((entry) => splitFor(entry) !== null).length;
}

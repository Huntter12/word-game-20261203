// The melt: where a blend's letters come from. Every portmanteau in
// words.js carries a hand-authored `melt` cut — how many letters of the
// blend come from wordA (the rest come from wordB's head or tail).
// The melt is what the screenshots draw: on the title screen a worked
// example (BREAKFAST + LUNCH → BRUNCH), and on a solved round the
// parent cards light up exactly the letters that forged the blend.
// The cut is verified by scripts/check-blends.mjs, so a wrong melt
// can never ship: it must be a genuine split under isTrueBlend's rule.
import { BLENDS, isTrueBlend } from './words.js';

/** First valid split of a blend, for entries without a hand-set melt. */
export function firstSplit(entry) {
  const a = entry.a.toLowerCase();
  const b = entry.b.toLowerCase();
  const blend = entry.blend.toLowerCase();
  for (let cut = 1; cut < blend.length; cut += 1) {
    const head = blend.slice(0, cut);
    const tail = blend.slice(cut);
    if (a.startsWith(head) && b.endsWith(tail)) return { cut, from: 'tail' };
    if (a.startsWith(head) && b.startsWith(tail)) return { cut, from: 'head' };
  }
  return null;
}

/**
 * The melt split for one entry: { aPart, bPart, from } — the letters
 * wordA gives up and the letters wordB gives up, and whether wordB's
 * part is its tail (brunch takes lunch's tail) or its head (modem
 * takes demodulator's head). The hand-authored `melt` cut wins; a
 * missing or invalid one falls back to the first valid split.
 */
export function meltSplit(entry) {
  const blend = entry.blend.toLowerCase();
  let cut = entry.melt;
  let from = null;
  if (typeof cut === 'number' && cut > 0 && cut < blend.length) {
    const head = blend.slice(0, cut);
    const tail = blend.slice(cut);
    const b = entry.b.toLowerCase();
    if (entry.a.toLowerCase().startsWith(head)) {
      if (b.endsWith(tail)) from = 'tail';
      else if (b.startsWith(tail)) from = 'head';
    }
  }
  if (from === null) {
    const found = firstSplit(entry);
    if (!found) return null;
    cut = found.cut;
    from = found.from;
  }
  return { aPart: blend.slice(0, cut), bPart: blend.slice(cut), from };
}

/**
 * One-line melt caption for a solved round, naming the split:
 * "BI from BINARY + T from DIGIT". The caption is the wordplay made
 * visible — the blend traced back to its parents.
 */
export function meltCaption(entry) {
  const split = meltSplit(entry);
  if (!split) return '';
  return `${split.aPart.toUpperCase()} from ${entry.a.toUpperCase()} + ${split.bPart.toUpperCase()} from ${entry.b.toUpperCase()}`;
}

/** The title screen's worked example: breakfast + lunch = brunch. */
export function demoMeltEntry() {
  return BLENDS.find((entry) => entry.blend === 'brunch') ?? BLENDS[0];
}

/**
 * True when an entry's hand-authored melt cut is a genuine split —
 * the build-time check calls this for all 40 blends.
 */
export function meltIsValid(entry) {
  if (typeof entry.melt !== 'number') return false;
  if (!isTrueBlend(entry)) return false;
  const split = meltSplit(entry);
  return split !== null && split.aPart.length === entry.melt;
}

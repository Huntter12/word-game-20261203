// Build-time check: every one of the 40 blends must be a genuine
// fusion of its two parents, and the forge logic must score feedback
// the way Wordle does (duplicate letters counted honestly).
// Run: node scripts/check-blends.mjs
import { BLENDS, isTrueBlend } from '../game/src/words.js';
import { meltSplit, meltCaption, meltIsValid, demoMeltEntry } from '../game/src/melt.js';
import { splitFor, roundKind, splitFairCount, SPLIT_MIN_COVERAGE } from '../game/src/split.js';
import { scoreFeedback, createGame, startGame, submitGuess, useHint, skipRound, advanceRound, gameResults, roundAnswer } from '../game/src/forge.js';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}

// 1. Word list integrity.
check('40 blends', BLENDS.length === 40, `got ${BLENDS.length}`);
const seen = new Set();
for (const entry of BLENDS) {
  check(`blend ${entry.blend} is a true fusion`, isTrueBlend(entry), `${entry.a} + ${entry.b}`);
  check(`blend ${entry.blend} lowercase alpha`, /^[a-z]+$/.test(entry.blend));
  check(`blend ${entry.blend} has a clue`, typeof entry.clue === 'string' && entry.clue.length > 10);
  check(`blend ${entry.blend} has flavour`, typeof entry.flavour === 'string' && entry.flavour.length > 5);
  // 1b. The melt: the hand-authored cut must be a genuine split, and
  // the split's two parts must rebuild the blend exactly.
  const split = meltSplit(entry);
  check(`melt ${entry.blend} is valid`, meltIsValid(entry), `melt ${entry.melt}`);
  check(`melt ${entry.blend} rebuilds the blend`, split !== null && (split.aPart + split.bPart) === entry.blend.toLowerCase(), split ? `${split.aPart} + ${split.bPart} (${split.from})` : 'no split');
  check(`melt ${entry.blend} parts come from the parents`, split !== null && entry.a.toLowerCase().startsWith(split.aPart) && (split.from === 'tail' ? entry.b.toLowerCase().endsWith(split.bPart) : entry.b.toLowerCase().startsWith(split.bPart)));
  if (seen.has(entry.blend)) { check(`blend ${entry.blend} unique`, false); }
  seen.add(entry.blend);
}

// 1c. The title screen's worked example: brunch, BR + UNCH.
const demo = demoMeltEntry();
check('melt demo is brunch', demo.blend === 'brunch');
const demoSplit = meltSplit(demo);
check('melt demo splits BR + UNCH', demoSplit !== null && demoSplit.aPart === 'br' && demoSplit.bPart === 'unch' && demoSplit.from === 'tail');
check('melt caption names the split', meltCaption({ a: 'binary', b: 'digit', blend: 'bit', melt: 2 }) === 'BI from BINARY + T from DIGIT');

// 1d. Split rounds: the missing parent must be deducible from the
// blend itself — its contributed part covers at least half its
// letters — and the split's two parts must rebuild the blend from
// the two parents. The five blends below that bar stay forge rounds.
const unfair = [];
let fairCount = 0;
for (const entry of BLENDS) {
  const split = splitFor(entry);
  if (split === null) {
    unfair.push(entry.blend);
    check(`split ${entry.blend} is unfair (stays forge)`, true, 'no direction clears the bar');
    continue;
  }
  fairCount += 1;
  const givenPart = split.given === 'a' ? split.split.aPart : split.split.bPart;
  const targetPart = split.given === 'a' ? split.split.bPart : split.split.aPart;
  check(`split ${entry.blend} coverage clears the bar`, split.coverage >= SPLIT_MIN_COVERAGE, `${split.givenWord} given, find ${split.target} (${(split.coverage * 100).toFixed(0)}%)`);
  check(`split ${entry.blend} target is a real parent`, split.target === entry.a || split.target === entry.b);
  check(`split ${entry.blend} target is at least 3 letters`, split.target.length >= 3);
  check(`split ${entry.blend} given part is in the given parent`, split.given === 'a' ? entry.a.toLowerCase().startsWith(givenPart) : (split.split.from === 'tail' ? entry.b.toLowerCase().endsWith(givenPart) : entry.b.toLowerCase().startsWith(givenPart)));
  check(`split ${entry.blend} target part rebuilds the blend`, (split.split.aPart + split.split.bPart) === entry.blend.toLowerCase(), `${targetPart} of ${split.target}`);
}
check('35 of 40 blends split fairly', fairCount === 35 && splitFairCount(BLENDS) === 35, `fair ${fairCount}, unfair: ${unfair.join(', ')}`);
check('unfair blends are bit, modem, bionic, telecast, simulcast', JSON.stringify(unfair.sort()) === JSON.stringify(['bionic', 'bit', 'modem', 'simulcast', 'telecast']));
check('brunch splits to lunch', (() => { const s = splitFor(BLENDS[0]); return s !== null && s.givenWord === 'breakfast' && s.target === 'lunch' && Math.abs(s.coverage - 0.8) < 1e-9; })());

// 2. Feedback scoring, including duplicate letters.
check('all correct', JSON.stringify(scoreFeedback('brunch', 'brunch')) === JSON.stringify(['correct', 'correct', 'correct', 'correct', 'correct', 'correct']));
check('all absent', scoreFeedback('zzzzzq', 'brunch').every((m) => m === 'absent'));
const mixed = scoreFeedback('bcrunh', 'brunch');
check('mixed green/amber', mixed[0] === 'correct' && mixed[5] === 'correct' && mixed.includes('present'), JSON.stringify(mixed));
const dup = scoreFeedback('llama', 'hello');
check('duplicate letters counted honestly', JSON.stringify(dup) === JSON.stringify(['present', 'present', 'absent', 'absent', 'absent']), JSON.stringify(dup));
const overcount = scoreFeedback('lllll', 'hello');
check('no over-counting beyond the answer', JSON.stringify(overcount) === JSON.stringify(['absent', 'absent', 'correct', 'correct', 'absent']), JSON.stringify(overcount));

// 3. Full game flow through the real rules. Each round is solved
// with its own answer — the blend on forge rounds, the missing
// parent on split rounds — and split rounds must actually appear.
const game = createGame(7);
startGame(game);
check('game starts in play', game.phase === 'play' && game.rounds.length === 10);
let splitRoundsSeen = 0;
for (let round = 0; round < 10; round += 1) {
  const answer = roundAnswer(game.round);
  if (game.round.kind === 'split') splitRoundsSeen += 1;
  const event = submitGuess(game, answer, 5);
  check(`round ${round + 1} solves (${game.round.kind}: ${answer})`, event.type === 'solved' && event.points > 0, `+${event.points}`);
  if (round < 9) advanceRound(game);
}
advanceRound(game);
check('game ends in results', game.phase === 'results');
const results = gameResults(game);
check('perfect game: 10/10', results.correct === 10, `score ${results.score}`);
check('perfect game rank is BLENDMASTER', results.rankTitle === 'BLENDMASTER');
check('seed-7 game has split rounds', splitRoundsSeen === 3, `${splitRoundsSeen} split rounds`);
check('results recap tags split rounds', results.recap.filter((r) => r.kind === 'split').length === splitRoundsSeen);

// 3b. Split rounds per game: the staging seed (1) and the playtest
// seed (42) both carry them, and no seed in 1..50 is split-free.
for (const seed of [1, 42]) {
  const g = createGame(seed);
  startGame(g);
  let splits = 0;
  for (let r = 0; r < 10; r += 1) {
    if (g.round.kind === 'split') splits += 1;
    if (r < 9) advanceRound(g);
  }
  check(`seed-${seed} game has split rounds`, splits >= 2, `${splits} split rounds`);
}
let splitFreeSeeds = 0;
for (let seed = 1; seed <= 50; seed += 1) {
  const g = createGame(seed);
  startGame(g);
  let splits = 0;
  for (let r = 0; r < 10; r += 1) {
    if (g.round.kind === 'split') splits += 1;
    if (r < 9) advanceRound(g);
  }
  if (splits === 0) splitFreeSeeds += 1;
}
check('no seed in 1..50 is split-free', splitFreeSeeds === 0, `${splitFreeSeeds} split-free seeds`);

// 4. Strikes, hints, skip, repeat.
const g2 = createGame(3);
startGame(g2);
const wrong = g2.round.entry.blend.split('').reverse().join('');
const first = submitGuess(g2, wrong === g2.round.entry.blend ? 'zzzzzz'.slice(0, g2.round.entry.blend.length) : wrong, 10);
check('wrong guess is a strike', first.type === 'strike', first.type);
const repeat = submitGuess(g2, wrong, 11);
check('repeat guess costs nothing', repeat.type === 'repeat' && g2.round.strikes === 1);
const hint = useHint(g2);
check('hint reveals a letter', hint && hint.letter === g2.round.entry.blend[hint.position]);
submitGuess(g2, 'q'.repeat(g2.round.entry.blend.length), 12);
const fail = submitGuess(g2, 'w'.repeat(g2.round.entry.blend.length), 13);
check('third strike fails the round', fail.type === 'failed');
check('streak resets on failure', g2.streak === 0);
advanceRound(g2);
const skip = skipRound(g2);
check('skip reveals and ends the round', skip && skip.type === 'skipped' && g2.round.failed);

// 5. Split-round mechanics through the real rules: a wrong guess
// strikes against the missing parent, a hint reveals one of its
// letters, and solving it pays points like a forge.
const g3 = createGame(42);
startGame(g3);
while (g3.round.kind !== 'split') advanceRound(g3);
const splitAnswer = roundAnswer(g3.round);
check('split round asks for the missing parent', g3.round.kind === 'split' && g3.round.target === splitAnswer && g3.round.given !== null, `${g3.round.entry.blend} − ${g3.round.given} = ${splitAnswer}`);
const splitWrong = 'q'.repeat(splitAnswer.length);
const splitStrike = submitGuess(g3, splitWrong, 10);
check('wrong split guess is a strike', splitStrike.type === 'strike' && g3.round.strikes === 1);
const splitHint = useHint(g3);
check('split hint reveals a target letter', splitHint && splitHint.letter === splitAnswer[splitHint.position]);
const splitSolved = submitGuess(g3, splitAnswer, 11);
check('split round solves with the missing parent', splitSolved.type === 'solved' && splitSolved.points > 0, `+${splitSolved.points}`);
// The blend itself must never solve a split round (it is the wrong
// word for the question asked).
const g4 = createGame(42);
startGame(g4);
while (g4.round.kind !== 'split') advanceRound(g4);
const blendAsGuess = submitGuess(g4, g4.round.entry.blend, 10);
check('the blend does not solve a split round', blendAsGuess.type === 'strike', blendAsGuess.type);

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);

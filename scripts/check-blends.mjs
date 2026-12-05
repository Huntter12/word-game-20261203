// Build-time check: every one of the 40 blends must be a genuine
// fusion of its two parents, and the forge logic must score feedback
// the way Wordle does (duplicate letters counted honestly).
// Run: node scripts/check-blends.mjs
import { BLENDS, isTrueBlend } from '../game/src/words.js';
import { meltSplit, meltCaption, meltIsValid, demoMeltEntry } from '../game/src/melt.js';
import { scoreFeedback, createGame, startGame, submitGuess, useHint, skipRound, advanceRound, gameResults } from '../game/src/forge.js';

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

// 2. Feedback scoring, including duplicate letters.
check('all correct', JSON.stringify(scoreFeedback('brunch', 'brunch')) === JSON.stringify(['correct', 'correct', 'correct', 'correct', 'correct', 'correct']));
check('all absent', scoreFeedback('zzzzzq', 'brunch').every((m) => m === 'absent'));
const mixed = scoreFeedback('bcrunh', 'brunch');
check('mixed green/amber', mixed[0] === 'correct' && mixed[5] === 'correct' && mixed.includes('present'), JSON.stringify(mixed));
const dup = scoreFeedback('llama', 'hello');
check('duplicate letters counted honestly', JSON.stringify(dup) === JSON.stringify(['present', 'present', 'absent', 'absent', 'absent']), JSON.stringify(dup));
const overcount = scoreFeedback('lllll', 'hello');
check('no over-counting beyond the answer', JSON.stringify(overcount) === JSON.stringify(['absent', 'absent', 'correct', 'correct', 'absent']), JSON.stringify(overcount));

// 3. Full game flow through the real rules.
const game = createGame(7);
startGame(game);
check('game starts in play', game.phase === 'play' && game.rounds.length === 10);
for (let round = 0; round < 10; round += 1) {
  const blend = game.round.entry.blend;
  const event = submitGuess(game, blend, 5);
  check(`round ${round + 1} solves (${blend})`, event.type === 'solved' && event.points > 0, `+${event.points}`);
  if (round < 9) advanceRound(game);
}
advanceRound(game);
check('game ends in results', game.phase === 'results');
const results = gameResults(game);
check('perfect game: 10/10', results.correct === 10, `score ${results.score}`);
check('perfect game rank is BLENDMASTER', results.rankTitle === 'BLENDMASTER');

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

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);

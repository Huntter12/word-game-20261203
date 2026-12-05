// Everything the player sees: the title screen, the forge (parents,
// clue, anvil tiles, guess history, keyboard), and the results screen.
// Rendering is a pure function of the game state: main.js calls one of
// these after every move, and the screen is rebuilt from scratch.
import { CONFIG } from './config.js';
import { gameResults, roundAnswer } from './forge.js';
import { meltSplit, meltCaption, demoMeltEntry } from './melt.js';
import { buildKeyboard, keyMarksFor } from './input.js';

const FEEDBACK_LABEL = { correct: 'right letter, right place', present: 'right letter, wrong place', absent: 'not in the word' };

function escapeHtml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * One parent word with its melted letters lit: the letters that
 * forged the blend glow molten gold, the rest dim. WordA gives its
 * head (first `lit` letters); wordB gives its tail (last `lit`
 * letters) or its head, per the melt split.
 */
function meltWordHtml(word, lit, from) {
  const letters = word.toUpperCase().split('');
  return letters.map((letter, i) => {
    const isLit = from === 'tail' ? i >= letters.length - lit : i < lit;
    return `<span class="${isLit ? 'melt-lit' : 'melt-dim'}">${escapeHtml(letter)}</span>`;
  }).join('');
}

/** The worked fusion on the title screen: BREAKFAST + LUNCH → BRUNCH. */
function meltDemoHtml() {
  const entry = demoMeltEntry();
  const split = meltSplit(entry);
  if (!split) return '';
  return `
      <div class="melt-demo" aria-label="How a blend is forged: breakfast plus lunch makes brunch">
        <span class="melt-demo-label">SEE IT FORGED</span>
        <span class="melt-word">${meltWordHtml(entry.a, split.aPart.length, 'head')}</span>
        <span class="melt-plus" aria-hidden="true">+</span>
        <span class="melt-word">${meltWordHtml(entry.b, split.bPart.length, split.from)}</span>
        <span class="melt-arrow" aria-hidden="true">→</span>
        <span class="melt-blend">${escapeHtml(entry.blend.toUpperCase())}</span>
      </div>
      <div class="melt-demo melt-demo-split" aria-label="How a blend is split: brunch minus breakfast leaves lunch">
        <span class="melt-demo-label">SPLIT IT BACK</span>
        <span class="melt-blend">${escapeHtml(entry.blend.toUpperCase())}</span>
        <span class="melt-arrow" aria-hidden="true">−</span>
        <span class="melt-word">${meltWordHtml(entry.a, split.aPart.length, 'head')}</span>
        <span class="melt-arrow" aria-hidden="true">→</span>
        <span class="melt-blend">${escapeHtml(entry.b.toUpperCase())}</span>
      </div>`;
}

/**
 * The blend on a split round, letter by letter: the part the given
 * parent contributed glows molten gold (it is known), the part the
 * missing parent contributed stays dim with a dotted underline (it
 * is what the player must find). The chip is the deduction itself,
 * drawn live while the round is played — not only after it is solved.
 */
function splitBlendHtml(entry, given) {
  const split = meltSplit(entry);
  if (!split) return escapeHtml(entry.blend.toUpperCase());
  const letters = entry.blend.toUpperCase().split('');
  return letters.map((letter, i) => {
    const fromGiven = given === 'a' ? i < split.aPart.length : i >= split.aPart.length;
    return `<span class="${fromGiven ? 'split-lit' : 'split-dim'}">${escapeHtml(letter)}</span>`;
  }).join('');
}

function tileHtml(letter, mark, extra = '') {
  return `<span class="tile${mark ? ` tile-${mark}` : ''}${extra ? ` ${extra}` : ''}">${letter ? escapeHtml(letter.toUpperCase()) : ''}</span>`;
}

/** Title screen: name, tagline, how-to-play panel, start button. */
export function renderTitle(screen, game, callbacks) {
  screen.innerHTML = `
    <section class="title-screen">
      <div class="title-forge" aria-hidden="true"><span class="title-anvil">⚒</span></div>
      <h1 class="title-name">BLEND<span>SMITH</span></h1>
      <p class="title-tag">The Portmanteau Forge — two words go in, one blend comes out.</p>
      ${meltDemoHtml()}
      <div class="howto">
        <h2>HOW TO PLAY</h2>
        <ol>
          <li><strong>Read the clue</strong> and the two parent words on the forge.</li>
          <li><strong>Type the blended word</strong> on the anvil — e.g. <em>breakfast + lunch = brunch</em>. On <strong>SPLIT rounds</strong>, name the missing parent instead.</li>
          <li><strong>Green</strong> is the right letter in the right place, <strong>amber</strong> the right letter in the wrong place, <strong>grey</strong> is not in the word.</li>
          <li><strong>Three wrong guesses</strong> shatter the round. A hint reveals a letter for 25 points. Streaks multiply your score.</li>
          <li>Forge all <strong>10 rounds</strong> and earn your smith’s rank.</li>
        </ol>
        <p class="howto-controls">Type or click the keys · <strong>Enter</strong> to forge · <strong>H</strong> hint · <strong>S</strong> skip · <strong>P</strong> pause · <strong>M</strong> mute — shortcuts work with an empty anvil: press once and wait a beat (keep typing to cancel)</p>
      </div>
      <button type="button" class="big-button" id="start-button">LIGHT THE FORGE</button>
      <p class="title-best" id="title-best"></p>
    </section>`;
  document.getElementById('start-button').addEventListener('click', callbacks.onStart);
  let best = 0;
  try {
    best = Number(localStorage.getItem('blendsmith-best') ?? 0);
  } catch {
    best = 0;
  }
  const bestEl = document.getElementById('title-best');
  if (best > 0) bestEl.textContent = `Best score at this forge: ${best}`;
}

/** The forge: parents, clue, history, anvil tiles, keyboard, buttons. */
export function renderPlay(screen, game, input, callbacks) {
  const round = game.round;
  const entry = round.entry;
  const answer = roundAnswer(round);
  const isSplit = round.kind === 'split';
  const marks = keyMarksFor(round.guesses);
  const solved = round.solved;
  const failed = round.failed;
  const history = round.guesses.map((guess) => {
    const tiles = guess.word.split('').map((letter, i) => tileHtml(letter, guess.feedback[i])).join('');
    return `<div class="history-row" title="${escapeHtml(guess.word)}">${tiles}</div>`;
  }).join('');
  const currentTiles = [];
  for (let i = 0; i < answer.length; i += 1) {
    if (round.revealed[i] !== undefined) {
      currentTiles.push(tileHtml(round.revealed[i], 'hint'));
    } else if (solved) {
      currentTiles.push(tileHtml(answer[i], 'correct', 'tile-glow'));
    } else if (failed) {
      currentTiles.push(tileHtml(answer[i], 'reveal'));
    } else {
      currentTiles.push(tileHtml(input[i] ?? '', input[i] ? 'typed' : ''));
    }
  }
  const banner = solved
    ? isSplit
      ? `<div class="banner banner-solved">SPLIT! +${round.points} points — ${escapeHtml(entry.blend.toUpperCase())} was ${escapeHtml(round.given.toUpperCase())} + ${escapeHtml(round.target.toUpperCase())}. ${escapeHtml(entry.flavour)}</div>`
      : `<div class="banner banner-solved">FORGED! +${round.points} points — ${escapeHtml(entry.flavour)}</div>`
    : failed
      ? isSplit
        ? `<div class="banner banner-failed">The round shatters — the missing parent was <strong>${escapeHtml(round.target.toUpperCase())}</strong>. ${escapeHtml(entry.flavour)}</div>`
        : `<div class="banner banner-failed">The round shatters — the blend was <strong>${escapeHtml(answer.toUpperCase())}</strong>. ${escapeHtml(entry.flavour)}</div>`
      : isSplit
        ? `<div class="banner banner-clue"><strong>SPLIT THE BLEND</strong> — one parent is ${escapeHtml(round.given.toUpperCase())}. ${escapeHtml(entry.clue)}</div>`
        : `<div class="banner banner-clue">${escapeHtml(entry.clue)}</div>`;
  // Once a forge round is over the melt is drawn, not described: the
  // parent cards light up exactly the letters that forged the blend,
  // and one line names the split. While the round is live the parents
  // stay plain — the melt must never give the answer away early. A
  // split round never melts its parents: its answer IS a parent, so
  // its caption names the equation instead.
  const melt = meltSplit(entry);
  const showMelt = (solved || failed) && melt !== null && !isSplit;
  const parentA = showMelt ? meltWordHtml(entry.a, melt.aPart.length, 'head') : escapeHtml(entry.a.toUpperCase());
  const parentB = showMelt ? meltWordHtml(entry.b, melt.bPart.length, melt.from) : escapeHtml(entry.b.toUpperCase());
  const meltCaptionHtml = showMelt
    ? `<p class="melt-caption">${solved ? 'MELTED' : 'THE MELT WAS'}: ${escapeHtml(meltCaption(entry))} → <strong>${escapeHtml(answer.toUpperCase())}</strong></p>`
    : isSplit && (solved || failed)
      ? `<p class="melt-caption">SPLIT: ${escapeHtml(entry.blend.toUpperCase())} − ${escapeHtml(round.given.toUpperCase())} = <strong>${escapeHtml(round.target.toUpperCase())}</strong></p>`
      : '';
  const parentsHtml = isSplit
    ? `<div class="split-blend" aria-label="The blend to split"><span class="split-blend-label">BLEND</span><span class="split-blend-word">${splitBlendHtml(entry, round.givenSide)}</span></div>
      <div class="parents">
        <div class="parent-card"><span class="parent-label">GIVEN PARENT</span><span class="parent-word">${escapeHtml(round.given.toUpperCase())}</span></div>
        <div class="parents-plus" aria-hidden="true">−</div>
        <div class="parent-card"><span class="parent-label">MISSING PARENT</span><span class="parent-word">${solved || failed ? escapeHtml(round.target.toUpperCase()) : '?'}</span></div>
      </div>`
    : `<div class="parents">
        <div class="parent-card${showMelt ? ' parent-melted' : ''}"><span class="parent-label">WORD ONE</span><span class="parent-word">${parentA}</span></div>
        <div class="parents-plus" aria-hidden="true">+</div>
        <div class="parent-card${showMelt ? ' parent-melted' : ''}"><span class="parent-label">WORD TWO</span><span class="parent-word">${parentB}</span></div>
      </div>`;
  const event = game.lastEvent;
  const note = event && event.type === 'repeat'
    ? `<p class="note">Already tried “${escapeHtml(event.guess.toUpperCase())}” — no fuel lost.</p>`
    : event && event.type === 'invalid'
      ? `<p class="note">That word does not fit the anvil — ${answer.length} letters.</p>`
      : '';
  screen.innerHTML = `
    <section class="forge-screen">
      ${parentsHtml}
      ${banner}
      ${meltCaptionHtml}
      <div class="history">${history}</div>
      <div class="anvil-wrap${solved ? ' anvil-struck' : ''}${failed ? ' anvil-shattered' : ''}">
        <div class="anvil-tiles">${currentTiles.join('')}</div>
        <div class="anvil" aria-hidden="true"><span class="anvil-face">ANVIL</span></div>
        <div class="anvil-ember" aria-hidden="true"></div>
      </div>
      <div class="feedback-legend" aria-label="What the tile colours mean">
        <span><i class="swatch swatch-correct"></i>right letter, right place</span>
        <span><i class="swatch swatch-present"></i>right letter, wrong place</span>
        <span><i class="swatch swatch-absent"></i>not in the word</span>
      </div>
      ${note}
      <div class="forge-buttons">
        <button type="button" class="small-button" id="hint-button" ${solved || failed ? 'disabled' : ''}>HINT −25 PTS (H)</button>
        <button type="button" class="small-button" id="skip-button" ${solved || failed ? 'disabled' : ''}>SKIP ROUND (S)</button>
        <button type="button" class="small-button" id="pause-button">PAUSE (P)</button>
      </div>
      <div class="keyboard" id="keyboard"></div>
      <p class="round-meta">Round ${game.roundIndex + 1} of ${CONFIG.ROUNDS_PER_GAME}${isSplit ? ' · SPLIT ROUND' : ''} · ${round.guesses.length} guess${round.guesses.length === 1 ? '' : 'es'} · ${round.hintsUsed} hint${round.hintsUsed === 1 ? '' : 's'} used</p>
    </section>`;
  buildKeyboard(document.getElementById('keyboard'), callbacks.onKey, marks);
  document.getElementById('hint-button').addEventListener('click', callbacks.onHint);
  document.getElementById('skip-button').addEventListener('click', callbacks.onSkip);
  document.getElementById('pause-button').addEventListener('click', callbacks.onPause);
}

/** Results screen: rank title, score breakdown, recap, play again. */
export function renderResults(screen, game, callbacks) {
  const results = gameResults(game);
  let best = 0;
  try {
    best = Number(localStorage.getItem('blendsmith-best') ?? 0);
    if (results.score > best) {
      localStorage.setItem('blendsmith-best', String(results.score));
      best = results.score;
    }
  } catch {
    best = Math.max(best, results.score);
  }
  const recap = results.recap.map((row) => (
    `<li><span class="recap-num">${row.index}.</span> <strong>${escapeHtml(row.blend.toUpperCase())}</strong> <span class="recap-parents">${escapeHtml(row.parents)}</span>${row.kind === 'split' ? ' <span class="recap-kind">SPLIT</span>' : ''}</li>`
  )).join('');
  screen.innerHTML = `
    <section class="results-screen">
      <p class="results-kicker">THE FORGE COOLS — YOUR RANK</p>
      <h1 class="results-rank">${escapeHtml(results.rankTitle)}</h1>
      <p class="results-line">${escapeHtml(results.rankLine)}</p>
      <div class="results-score"><span class="results-score-num">${results.score}</span><span class="results-score-label">POINTS</span></div>
      <div class="results-stats">
        <div class="stat"><span class="stat-num">${results.correct}/${results.rounds}</span><span class="stat-label">BLENDS FORGED</span></div>
        <div class="stat"><span class="stat-num">×${results.bestStreak}</span><span class="stat-label">BEST STREAK</span></div>
        <div class="stat"><span class="stat-num">${results.hintsSpent}</span><span class="stat-label">HINTS USED</span></div>
        <div class="stat"><span class="stat-num">${best}</span><span class="stat-label">BEST SCORE</span></div>
      </div>
      <ol class="recap">${recap}</ol>
      <button type="button" class="big-button" id="again-button">PLAY AGAIN (R)</button>
    </section>`;
  document.getElementById('again-button').addEventListener('click', callbacks.onRestart);
}

/** Pause overlay laid over the current screen. */
export function renderPause(screen, game, callbacks) {
  const overlay = document.createElement('div');
  overlay.className = 'pause-overlay';
  overlay.innerHTML = `
    <div class="pause-card">
      <h2>PAUSED</h2>
      <p>The forge waits. The metal stays hot.</p>
      <button type="button" class="big-button" id="resume-button">RESUME</button>
      <button type="button" class="small-button" id="quit-button">BACK TO TITLE</button>
    </div>`;
  screen.appendChild(overlay);
  document.getElementById('resume-button').addEventListener('click', callbacks.onResume);
  document.getElementById('quit-button').addEventListener('click', callbacks.onQuit);
}

/* ------------------------------------------------------------------ */
/* Sparks: a full-screen canvas overlay. Particles are plain data so  */
/* the screenshot stager can draw one frozen, deterministic burst.    */
/* ------------------------------------------------------------------ */

export function makeSparks(rng) {
  const sparks = [];
  for (let i = 0; i < 90; i += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = 60 + rng() * 320;
    sparks.push({
      x: 0, y: 0,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 120,
      life: 0.5 + rng() * 0.7,
      age: 0,
      size: 1.5 + rng() * 2.5,
      hue: 25 + rng() * 25,
    });
  }
  return sparks;
}

export function drawSparks(canvas, sparks, originX, originY, dt) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const spark of sparks) {
    spark.age += dt;
    if (spark.age >= spark.life) continue;
    const t = spark.age / spark.life;
    const x = originX + spark.vx * spark.age;
    const y = originY + spark.vy * spark.age + 260 * spark.age * spark.age;
    const alpha = 1 - t;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = `hsl(${spark.hue} 100% ${55 + 30 * (1 - t)}%)`;
    ctx.beginPath();
    ctx.arc(x, y, spark.size * (1 - t * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export { FEEDBACK_LABEL };

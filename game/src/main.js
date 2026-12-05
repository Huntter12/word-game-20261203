// BLENDSMITH: The Portmanteau Forge — screen flow, input wiring and
// the animation loop. Game rules live in forge.js, drawing in
// render.js, sound in audio.js; this file only connects them.
import { CONFIG } from './config.js';
import { createGame, startGame, submitGuess, useHint, skipRound, advanceRound, roundAnswer } from './forge.js';
import { ForgeAudio } from './audio.js';
import { attachKeyboard } from './input.js';
import { buildHud, updateHud, setMuteLabel } from './hud.js';
import { renderTitle, renderPlay, renderResults, renderPause, makeSparks, drawSparks } from './render.js';
import { stageShot } from './shots.js';

const app = document.getElementById('app');
const header = document.getElementById('hud');
const screen = document.getElementById('screen');
const sparksCanvas = document.getElementById('sparks');
const statusEl = document.getElementById('status');
const toastEl = document.getElementById('toast');

const audio = new ForgeAudio();
const seed = Number(new URLSearchParams(window.location.search).get('seed') ?? Date.now() % 2147483647);
const game = createGame(Number.isFinite(seed) && seed > 0 ? seed : 1);

let input = '';
let paused = false;
let roundStartedAt = 0;
let sparks = [];
let sparksOrigin = { x: 0, y: 0 };
let lastFrame = 0;
let shotMode = false;
let advanceTimer = null;

/*
 * Single-letter shortcuts (H hint, S skip, P pause, M mute, R restart)
 * share keys with the alphabet, so they cannot fire the instant they
 * are pressed — 's' might be the first letter of SMOG. With an empty
 * anvil, pressing one arms it for a beat: keep typing and it becomes
 * the letter you meant; wait, and the command runs. The toast says so.
 */
const COMMAND_KEYS = { h: 'hint', s: 'skip', p: 'pause', m: 'mute', r: 'restart' };
const COMMAND_WAIT_MS = 900;
const COMMAND_LABELS = { hint: 'Hint?', skip: 'Skip this round?', pause: 'Pause?', mute: 'Mute?', restart: 'Restart the game?' };
let pendingCommand = null;

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('visible');
}

function hideToast() {
  toastEl.classList.remove('visible');
  toastEl.textContent = '';
}

function cancelPendingCommand() {
  if (!pendingCommand) return;
  clearTimeout(pendingCommand.timer);
  pendingCommand = null;
  hideToast();
}

function executeCommand(command) {
  if (command === 'hint') handleHint();
  else if (command === 'skip') handleSkip();
  else if (command === 'pause') handlePause();
  else if (command === 'mute') setMuteLabel(audio.toggleMute());
  else if (command === 'restart') handleRestart();
}

function armCommand(letter) {
  const command = COMMAND_KEYS[letter];
  pendingCommand = {
    letter,
    command,
    timer: setTimeout(() => {
      pendingCommand = null;
      hideToast();
      executeCommand(command);
    }, COMMAND_WAIT_MS),
  };
  showToast(`${COMMAND_LABELS[command]} — keep typing to cancel.`);
}

function scheduleAdvance(delayMs) {
  clearTimeout(advanceTimer);
  advanceTimer = setTimeout(advance, delayMs);
}

buildHud(header);

function announce(text) {
  statusEl.textContent = text;
}

function secondsUsed() {
  if (!roundStartedAt) return 0;
  return Math.max(0, (performance.now() - roundStartedAt) / 1000);
}

function sizeSparksCanvas() {
  const rect = app.getBoundingClientRect();
  sparksCanvas.width = Math.max(1, Math.floor(rect.width));
  sparksCanvas.height = Math.max(1, Math.floor(rect.height));
}

function burstSparksAtAnvil() {
  const tiles = document.querySelector('.anvil-tiles');
  if (!tiles) return;
  const rect = tiles.getBoundingClientRect();
  const appRect = app.getBoundingClientRect();
  sparksOrigin = {
    x: rect.left - appRect.left + rect.width / 2,
    y: rect.top - appRect.top + rect.height / 2,
  };
  sparks = makeSparks(Math.random);
}

function render() {
  if (game.phase === 'title') renderTitle(screen, game, { onStart: handleStart });
  else if (game.phase === 'play') renderPlay(screen, game, input, {
    onKey: handleKey,
    onHint: handleHint,
    onSkip: handleSkip,
    onPause: handlePause,
  });
  else if (game.phase === 'results') renderResults(screen, game, { onRestart: handleRestart });
  updateHud(game);
  if (paused && game.phase === 'play') {
    renderPause(screen, game, { onResume: handleResume, onQuit: handleQuitToTitle });
  }
}

function handleStart() {
  cancelPendingCommand();
  audio.ensure();
  startGame(game);
  input = '';
  paused = false;
  roundStartedAt = performance.now();
  announce('Round 1. Forge the blend.');
  render();
}

function handleRestart() {
  cancelPendingCommand();
  audio.ensure();
  startGame(game);
  input = '';
  paused = false;
  roundStartedAt = performance.now();
  announce('A fresh game. Round 1.');
  render();
}

function handleKey(value) {
  if (game.phase === 'results') {
    if (value === 'enter' || value === 'r') handleRestart();
    return;
  }
  if (game.phase !== 'play' || paused) return;
  // A letter arriving while a shortcut is armed cancels it: the armed
  // letter was a typed letter after all (e.g. the S of SMOG).
  if (pendingCommand) {
    const armed = pendingCommand.letter;
    cancelPendingCommand();
    if (/^[a-z]$/.test(value)) {
      typeLetter(armed);
      typeLetter(value);
      render();
    }
    return;
  }
  // With an empty anvil, a shortcut letter arms its command instead of
  // typing straight away; any other letter types at once.
  if (/^[a-z]$/.test(value) && input === '' && COMMAND_KEYS[value]) {
    armCommand(value);
    return;
  }
  if (value === 'enter' || value === 'backspace' || /^[a-z]$/.test(value)) {
    handleGuessKey(value);
  }
}

function typeLetter(value) {
  const answer = roundAnswer(game.round);
  if (input.length < answer.length) {
    input += value;
    audio.tick();
  }
}

function handleGuessKey(value) {
  const round = game.round;
  if (!round || round.solved || round.failed) {
    if (value === 'enter' && round && (round.solved || round.failed)) advance();
    return;
  }
  const answer = roundAnswer(round);
  if (value === 'backspace') {
    input = input.slice(0, -1);
    render();
  } else if (value === 'enter') {
    if (input.length !== answer.length) {
      announce(`The ${round.kind === 'split' ? 'missing parent' : 'blend'} is ${answer.length} letters long.`);
      return;
    }
    const event = submitGuess(game, input, secondsUsed());
    if (event.type === 'solved') {
      audio.clang();
      audio.sparkle();
      burstSparksAtAnvil();
      announce(`${round.kind === 'split' ? 'Split' : 'Forged'}! ${answer.toUpperCase()}, ${event.points} points.`);
      input = '';
      render();
      scheduleAdvance(CONFIG.STRIKE_CELEBRATION_MS);
    } else if (event.type === 'failed') {
      audio.thud();
      announce(`The round shatters. The blend was ${event.answer.toUpperCase()}.`);
      input = '';
      render();
      scheduleAdvance(CONFIG.STRIKE_CELEBRATION_MS + 600);
    } else if (event.type === 'strike') {
      audio.thud();
      announce(`Wrong — ${CONFIG.STRIKES_PER_ROUND - event.strikes} ${CONFIG.STRIKES_PER_ROUND - event.strikes === 1 ? 'strike' : 'strikes'} of fuel left.`);
      input = '';
      render();
    } else {
      if (event.type === 'repeat') audio.tick();
      render();
    }
  } else if (/^[a-z]$/.test(value) && input.length < answer.length) {
    input += value;
    audio.tick();
    render();
  }
}

function advance() {
  clearTimeout(advanceTimer);
  cancelPendingCommand();
  if (game.phase !== 'play') return;
  const more = advanceRound(game);
  input = '';
  roundStartedAt = performance.now();
  if (more) announce(`Round ${game.roundIndex + 1}.`);
  render();
}

function handleHint() {
  cancelPendingCommand();
  if (game.phase !== 'play' || paused) return;
  const event = useHint(game);
  if (!event) return;
  audio.tick();
  announce(`Hint: the letter ${event.letter.toUpperCase()} sits in place ${event.position + 1}.`);
  render();
}

function handleSkip() {
  cancelPendingCommand();
  if (game.phase !== 'play' || paused) return;
  const event = skipRound(game);
  if (!event) return;
  audio.thud();
  announce(`Skipped. The ${game.round.kind === 'split' ? 'missing parent' : 'blend'} was ${event.answer.toUpperCase()}.`);
  input = '';
  render();
  scheduleAdvance(CONFIG.STRIKE_CELEBRATION_MS);
}

function handlePause() {
  cancelPendingCommand();
  if (game.phase !== 'play') return;
  paused = !paused;
  render();
}

function handleResume() {
  paused = false;
  render();
}

function handleQuitToTitle() {
  paused = false;
  game.phase = 'title';
  game.round = null;
  render();
}

/** Escape is the only shortcut that never collides with a typed letter. */
function handleCommand(command) {
  if (command === 'pause') handlePause();
}

attachKeyboard(handleKey, handleCommand);

document.getElementById('hud-mute').addEventListener('click', () => {
  setMuteLabel(audio.toggleMute());
});

window.addEventListener('resize', sizeSparksCanvas);
sizeSparksCanvas();

/** The animation loop only moves sparks; the game itself is DOM. */
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000 || 0);
  lastFrame = now;
  if (sparks.length > 0) {
    drawSparks(sparksCanvas, sparks, sparksOrigin.x, sparksOrigin.y, dt);
    if (sparks.every((spark) => spark.age >= spark.life)) sparks = [];
  }
  if (!shotMode) requestAnimationFrame(frame);
}

// Screenshot staging: ?shot=start|play|forge|results stages one fixed
// scene from the real game code, draws it once, and flags readiness.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  shotMode = true;
  document.body.classList.add('shot-mode');
  stageShot(shotName, {
    game,
    audio,
    setInput: (value) => { input = value; },
    setRoundStartedAt: (value) => { roundStartedAt = value; },
    render,
    burstSparksAtAnvil,
    sizeSparksCanvas,
    sparksCanvas,
    getSparksOrigin: () => sparksOrigin,
    setSparks: (list) => { sparks = list; },
  });
  window.__BLENDSMITH_SHOT_READY__ = true;
} else {
  render();
  requestAnimationFrame(frame);
}

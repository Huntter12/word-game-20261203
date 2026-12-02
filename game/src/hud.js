// The header HUD: score, streak, round and forge-fuel. Kept in one
// module so the header never drifts from the game state it shows.
import { CONFIG } from './config.js';

/** Build the HUD shell once; `updateHud` fills it in after every move. */
export function buildHud(header) {
  header.innerHTML = `
    <div class="hud-brand">BLEND<span>SMITH</span></div>
    <div class="hud-items">
      <div class="hud-item"><span class="hud-label">ROUND</span><span class="hud-value" id="hud-round">–</span></div>
      <div class="hud-item"><span class="hud-label">SCORE</span><span class="hud-value" id="hud-score">0</span></div>
      <div class="hud-item"><span class="hud-label">STREAK</span><span class="hud-value" id="hud-streak">×0</span></div>
      <div class="hud-item"><span class="hud-label">FUEL</span><span class="hud-fuel" id="hud-fuel"></span></div>
      <button type="button" class="hud-mute" id="hud-mute" title="Mute (M)">SOUND ON</button>
    </div>`;
}

/** Refresh every HUD value from the game state. */
export function updateHud(game) {
  const roundEl = document.getElementById('hud-round');
  const scoreEl = document.getElementById('hud-score');
  const streakEl = document.getElementById('hud-streak');
  const fuelEl = document.getElementById('hud-fuel');
  const muteEl = document.getElementById('hud-mute');
  if (!roundEl) return;
  roundEl.textContent = game.phase === 'play' || game.phase === 'results'
    ? `${Math.min(game.roundIndex + 1, CONFIG.ROUNDS_PER_GAME)}/${CONFIG.ROUNDS_PER_GAME}`
    : '–';
  scoreEl.textContent = String(game.score);
  streakEl.textContent = `×${game.streak}`;
  streakEl.classList.toggle('hot', game.streak >= 3);
  if (fuelEl) {
    const strikes = game.round ? game.round.strikes : 0;
    const left = game.phase === 'play' ? CONFIG.STRIKES_PER_ROUND - strikes : CONFIG.STRIKES_PER_ROUND;
    fuelEl.innerHTML = '';
    for (let i = 0; i < CONFIG.STRIKES_PER_ROUND; i += 1) {
      const flame = document.createElement('span');
      flame.className = `fuel-flame${i < left ? ' lit' : ''}`;
      fuelEl.appendChild(flame);
    }
  }
  if (muteEl) muteEl.dataset.muted = 'false';
}

/** Show the mute button's current state. */
export function setMuteLabel(muted) {
  const muteEl = document.getElementById('hud-mute');
  if (!muteEl) return;
  muteEl.textContent = muted ? 'MUTED' : 'SOUND ON';
  muteEl.dataset.muted = String(muted);
}

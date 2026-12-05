// BLENDSMITH screenshot + playtest tool (kept outside the entry repo).
// Serves game/ locally, captures the 4 shots.json scenes twice each and
// checks byte-identical output, then playtests the live game with real
// keyboard input through a full 10-round game (seed 42, so the round
// order is known to this script via forge.js itself).
// Run: node scripts/shots.mjs
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
import { BLENDS } from '../game/src/words.js';
import { shuffleWith } from '../game/src/forge.js';
import { roundKind, splitFor } from '../game/src/split.js';
import { CONFIG } from '../game/src/config.js';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/makefun/node_modules/playwright');
const ROOT = '/home/hatch/workspace/makefun/word-game-20261203';
const GAME = join(ROOT, 'game');
const SHOTS = join(ROOT, 'screenshots');
const PORT = 8903;

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };

const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = join(GAME, url === '/' ? 'index.html' : url);
  if (!file.startsWith(GAME) || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(PORT, r));

const errors = [];
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'] });
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text());
});
page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));

// ---- screenshots ----
async function captureOnce(url, quality) {
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction('window.__BLENDSMITH_SHOT_READY__ === true', { timeout: 60000 });
  return page.screenshot({ type: 'jpeg', quality });
}

const shots = JSON.parse(readFileSync(join(ROOT, 'shots.json'), 'utf8'));
const shotResults = [];
for (const s of shots) {
  const url = `http://localhost:${PORT}/${s.query}`;
  let buf = null;
  let usedQ = 0;
  for (const q of [82, 65, 50, 35]) {
    buf = await captureOnce(url, q);
    usedQ = q;
    if (buf.length <= 262144) break;
  }
  const h1 = sha(buf);
  const buf2 = await captureOnce(url, usedQ);
  const h2 = sha(buf2);
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(join(SHOTS, s.name), buf);
  const state = await page.evaluate(() => ({
    title: document.querySelector('.title-name')?.textContent ?? null,
    parents: [...document.querySelectorAll('.parent-word')].map((e) => e.textContent),
    banner: document.querySelector('.banner')?.textContent?.slice(0, 80) ?? null,
    rank: document.querySelector('.results-rank')?.textContent ?? null,
    tiles: document.querySelectorAll('.anvil-tiles .tile').length,
  }));
  console.log(`SHOT ${s.name} bytes=${buf.length} quality=${usedQ} identical=${h1 === h2} state=${JSON.stringify(state)}`);
  shotResults.push({ name: s.name, bytes: buf.length, quality: usedQ, identical: h1 === h2, sha256: h1 });
}

// ---- live playtest: full game, seed 42 ----
// Each round's answer is its own: the blend on forge rounds, the
// missing parent on split rounds. Seed 42 carries 3 split rounds.
const SEED = 42;
const order = shuffleWith(SEED, BLENDS).slice(0, CONFIG.ROUNDS_PER_GAME);
const answers = order.map((entry, i) => (roundKind(entry, i) === 'split' ? splitFor(entry).target : entry.blend));
const splitCount = order.filter((entry, i) => roundKind(entry, i) === 'split').length;
await page.goto(`http://localhost:${PORT}/?seed=${SEED}`, { waitUntil: 'load', timeout: 30000 });
const transitions = [];
const hud = () => page.evaluate(() => ({
  round: document.getElementById('hud-round')?.textContent,
  score: document.getElementById('hud-score')?.textContent,
  streak: document.getElementById('hud-streak')?.textContent,
  fuelLit: document.querySelectorAll('.fuel-flame.lit').length,
  banner: document.querySelector('.banner')?.textContent?.slice(0, 60) ?? null,
  resultsRank: document.querySelector('.results-rank')?.textContent ?? null,
}));

await page.getByText('LIGHT THE FORGE').click();
await sleep(400);
let st = await hud();
transitions.push(`start: round=${st.round} score=${st.score}`);

// Round 1: one wrong guess, one hint, then solve — proves strike + hint paths.
const first = answers[0];
const wrong = first.split('').reverse().join('');
await page.keyboard.type(wrong === first ? 'z'.repeat(first.length) : wrong, { delay: 30 });
await page.keyboard.press('Enter');
await sleep(300);
st = await hud();
transitions.push(`wrong guess: fuelLit=${st.fuelLit} (expect 2)`);
await page.keyboard.press('h');
await sleep(1300); // H arms a shortcut for 900 ms, then the hint fires
const hintTiles = await page.evaluate(() => document.querySelectorAll('.tile-hint').length);
transitions.push(`hint: revealedTiles=${hintTiles} (expect 1)`);
await page.keyboard.type(first, { delay: 30 });
await page.keyboard.press('Enter');
await sleep(2200);
st = await hud();
transitions.push(`round 1 solved: round=${st.round} score=${st.score} streak=${st.streak}`);

// Rounds 2-10: solve each cleanly (split rounds with the missing parent).
for (let i = 1; i < order.length; i += 1) {
  const answer = answers[i];
  const kind = roundKind(order[i], i);
  await page.keyboard.type(answer, { delay: 25 });
  await page.keyboard.press('Enter');
  await sleep(2100);
  st = await hud();
  transitions.push(`round ${i + 1} solved (${kind}: ${answer}): round=${st.round} score=${st.score}`);
}
transitions.push(`split rounds in this game: ${splitCount} (expect 3)`);
st = await hud();
transitions.push(`results: rank=${st.resultsRank} score=${st.score}`);

// Play again restarts.
await page.getByText('PLAY AGAIN (R)').click();
await sleep(400);
st = await hud();
transitions.push(`play again: round=${st.round} score=${st.score} (expect 1/10 and 0)`);

console.log('TRANSITIONS ' + transitions.join(' | '));
console.log('CONSOLE_ERRORS ' + errors.length + (errors.length ? ' :: ' + errors.join(' ;; ') : ''));
await browser.close();
server.close();
const failed = shotResults.some((s) => !s.identical || s.bytes > 262144) || errors.length > 0;
console.log(failed ? 'SHOTS/PLAYTEST FAILED' : 'SHOTS + PLAYTEST PASSED');
process.exit(failed ? 1 : 0);

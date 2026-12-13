// Slackwater Ledger — boot, fixed-timestep loop, event fan-out to sound/particles.
import { W, H, SURFACE_Y } from './config.js';
import { createGame } from './state.js';
import { step } from './fishing.js';
import { initScene, drawScene, spawnSplash, spawnSparkles } from './render-scene.js';
import { drawUI } from './render-ui.js';
import { attachInput, input } from './input.js';
import { playEvent, reelClick } from './audio.js';
import { setupShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const g = createGame(seed);
initScene(seed);
if (shot) setupShot(g, shot);
attachInput(canvas, g);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
let acc = 0;
let reelClickTimer = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    step(g, STEP, input);
    acc -= STEP;
    for (const ev of g.events) {
      playEvent(ev);
      if (ev.type === 'splash') spawnSplash(ev.x, SURFACE_Y + 2, ev.big);
      if (ev.type === 'nibble') spawnSplash(ev.x, SURFACE_Y + 2, false);
      if (ev.type === 'leap') spawnSplash(ev.x, SURFACE_Y + 2, true);
      if (ev.type === 'bite' && g.bobber) spawnSplash(g.bobber.x, SURFACE_Y + 2, true);
      if (ev.type === 'catch') spawnSparkles(640, H - 200, ev.perfect ? 34 : 18);
      if (ev.type === 'order') spawnSparkles(180, 130, 26);
    }
    g.events.length = 0;
  }
  if (g.phase === 'fighting' && input.reel) {
    reelClickTimer -= dt;
    if (reelClickTimer <= 0) { reelClick(); reelClickTimer = 0.09; }
  }
  drawScene(ctx, g, dt);
  drawUI(ctx, g);
}
requestAnimationFrame(frame);

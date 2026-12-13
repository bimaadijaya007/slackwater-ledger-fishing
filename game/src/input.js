// Keyboard + mouse. Hold Space/mouse: charge a cast, then reel. Tap: strike.
import { W, H, clamp } from './config.js';
import { BAITS } from './fish-data.js';
import { startCharge, releaseCast, strike, dismissCatch, powerForX } from './fishing.js';
import { shopItems, buyItem, nextDay, say } from './state.js';
import { initAudio, toggleMute } from './audio.js';

export const input = { reel: false, held: false };

export function attachInput(canvas, g, onFirstInteract) {
  const press = () => {
    initAudio();
    if (onFirstInteract) onFirstInteract();
    if (g.phase === 'title') { g.phase = 'idle'; return; }
    if (g.overlay || g.paused || g.phase === 'dayend') return;
    input.held = true;
    if (g.phase === 'idle') startCharge(g);
    else if (g.phase === 'waiting' || g.phase === 'bite') strike(g);
    else if (g.phase === 'catchcard') dismissCatch(g);
    input.reel = g.phase === 'fighting';
  };
  const release = () => {
    input.held = false;
    input.reel = false;
    if (g.phase === 'charging') releaseCast(g);
  };
  canvas.addEventListener('mousedown', (e) => { e.preventDefault(); press(); });
  window.addEventListener('mouseup', release);
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * W;
    g.aim = clamp(powerForX(mx), 0.04, 1.04);
  });
  canvas.addEventListener('touchstart', (e) => { e.preventDefault(); press(); }, { passive: false });
  canvas.addEventListener('touchend', (e) => { e.preventDefault(); release(); }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    initAudio();
    if (g.phase === 'title') {
      if (k === 'enter' || k === ' ') g.phase = 'idle';
      return;
    }
    if (g.phase === 'dayend') {
      if (k === 'enter' || k === ' ') nextDay(g);
      return;
    }
    if (g.overlay === 'shop') {
      const items = shopItems(g);
      if (k === 'arrowup' || k === 'w') g.shopCursor = (g.shopCursor + items.length - 1) % items.length;
      else if (k === 'arrowdown' || k === 's') g.shopCursor = (g.shopCursor + 1) % items.length;
      else if (k === 'enter' || k === ' ') {
        buyItem(g, items[clamp(g.shopCursor, 0, items.length - 1)]);
        g.shopCursor = clamp(g.shopCursor, 0, shopItems(g).length - 1);
      } else if (k === 'b' || k === 'escape') g.overlay = null;
      return;
    }
    if (g.overlay) {
      if (k === 'escape' || k === 'l' || k === 'j' || k === 'h') g.overlay = null;
      return;
    }
    switch (k) {
      case ' ':
        if (!e.repeat) press();
        break;
      case 'arrowleft': case 'a': g.aim = clamp(g.aim - 0.045, 0.04, 1.04); break;
      case 'arrowright': case 'd': g.aim = clamp(g.aim + 0.045, 0.04, 1.04); break;
      case 'b': g.overlay = 'shop'; g.shopCursor = 0; break;
      case 'l': g.overlay = 'log'; break;
      case 'j': g.overlay = 'journal'; break;
      case 'h': g.overlay = 'help'; break;
      case 'p': g.paused = !g.paused; break;
      case 'm': say(g, toggleMute() ? 'Sound off.' : 'Sound on.'); break;
      case '1': case '2': case '3': case '4': case '5': {
        const b = BAITS[Number(k) - 1];
        if (b) {
          g.baitId = b.id;
          say(g, `Bait: ${b.name} ×${g.baitStock[b.id]}. ${b.desc}`);
        }
        break;
      }
      case 'enter':
        if (g.phase === 'catchcard') dismissCatch(g);
        break;
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') release();
  });
  void H;
}

// Screenshot scenes (?shot=cover|shop|log|ledger&seed=N): the autopilot plays
// the real game forward — casting, striking, fighting, selling, upgrading —
// until the scene worth photographing is on screen, then freezes it there.
import { step, autopilot } from './fishing.js';
import { shopItems, buyItem, sellCreel, journalCount, creelCap, nextDay } from './state.js';

const DT = 1 / 20;

function planFor(g) {
  const hour = g.minutes / 60;
  const casts = g.stats.casts;
  if (hour < 9.5) return casts % 2 ? { power: 0.62, bait: 'spinner' } : { power: 0.36, bait: 'shrimp' };
  if (hour < 16) return casts % 3 === 0 ? { power: 0.38, bait: 'shrimp' } : { power: 0.68, bait: 'spinner' };
  if (hour < 18) return casts % 2 ? { power: 0.95, bait: 'glowgrub' } : { power: 0.7, bait: 'spinner' };
  return casts % 2 ? { power: 0.97, bait: 'glowgrub' } : { power: 0.72, bait: 'glowgrub' };
}

function manageEconomy(g) {
  if (g.phase !== 'idle' || g.overlay) return;
  if (!g._shotNoSell && g.creel.length >= Math.min(7, creelCap(g))) sellCreel(g);
  // keep bait stocked, then upgrades when comfortably affordable
  for (const item of shopItems(g)) {
    if (item.kind === 'bait' && (g.baitStock[item.baitId] || 0) < 4 && g.coins > item.cost + 25) {
      if (['shrimp', 'spinner', 'glowgrub'].includes(item.baitId)) buyItem(g, item);
    }
  }
  for (const item of shopItems(g)) {
    if (['rod', 'line', 'creel', 'lantern'].includes(item.kind) && g.coins > item.cost + 60) {
      buyItem(g, item);
      break;
    }
  }
}

export function playUntil(g, condition, maxSteps = 400000) {
  let steps = 0;
  while (!condition(g) && steps < maxSteps) {
    manageEconomy(g);
    const input = autopilot(g, DT, planFor(g));
    step(g, DT, input);
    g.events.length = 0;
    steps++;
    if (g.phase === 'dayend' && !condition(g)) nextDay(g);
  }
  return steps;
}

export function setupShot(g, shot) {
  g.phase = 'idle';
  if (shot === 'cover') {
    // A good day's fishing, then a heavy fish leaping at golden hour with the
    // catch log open: water, line, fish, count and ledger in one frame.
    playUntil(g, (s) => s.dayStats.caught >= 6 && s.minutes >= 800);
    sellCreel(g); // bank the morning, then fill a fresh creel for the log panel
    g._shotNoSell = true;
    playUntil(g, (s) => s.creel.length >= 5);
    // stock up on hunter bait so the cover fish is a proper one
    for (const item of shopItems(g)) {
      if (item.kind === 'bait' && item.baitId === 'spinner' && (g.baitStock.spinner || 0) < 6) buyItem(g, item);
    }
    let guard = 0;
    while (guard++ < 60) {
      playUntil(g, (s) => s.phase === 'fighting', 60000);
      const f = g.fight;
      if (f && ((f.weight >= 1.1 && f.species.rarity >= 2) || g.minutes > 1075)) break;
      playUntil(g, (s) => s.phase === 'idle', 60000); // land it and cast again
    }
    // fight it toward the boat, then freeze at the leap
    let steps = 0;
    while (g.phase === 'fighting' && g.fight.dist > 9.6 && steps++ < 4000) {
      const input = autopilot(g, DT, planFor(g));
      step(g, DT, input);
      g.events.length = 0;
    }
    if (g.phase === 'fighting' && g.fight) {
      g.fight.state = 'jump';
      g.fight.stateTimer = 0.46;
      g.fight.tension = 50;
      step(g, DT, { reel: false });
      g.events.length = 0;
    }
    g.overlay = 'log';
    g.message = 'Hold to reel — ease off when the line sings red!';
    g.messageTimer = 99;
  } else if (shot === 'shop') {
    playUntil(g, (s) => s.dayStats.caught >= 7 && s.minutes >= 700);
    sellCreel(g); // bank the catch so the shop prices read affordable
    g._shotNoSell = true;
    playUntil(g, (s) => s.creel.length >= 3);
    playUntil(g, (s) => s.phase === 'idle', 60000);
    g.overlay = 'shop';
    g.shopCursor = 0;
    g.messageTimer = 0;
  } else if (shot === 'log') {
    playUntil(g, (s) => journalCount(s) >= 11, 900000);
    playUntil(g, (s) => s.phase === 'idle', 60000);
    g.overlay = 'journal';
    g.messageTimer = 0;
  } else if (shot === 'ledger') {
    playUntil(g, (s) => s.phase === 'dayend', 200000);
    g.messageTimer = 0;
  }
}

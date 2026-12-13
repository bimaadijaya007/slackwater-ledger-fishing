// Game state: one fisher, one boat, one ledger. Pure data + economy rules;
// fishing.js drives the cast/fight simulation, render modules only read.
import { DAY_START, DAY_END } from './config.js';
import { makeRng } from './rng.js';
import { SPECIES, BAITS, RODS, LINES, CREELS, LANTERN, speciesById } from './fish-data.js';

export function createGame(seed = 1) {
  const g = {
    seed,
    rng: makeRng(seed),
    day: 1,
    minutes: DAY_START,
    phase: 'title',        // title | idle | charging | casting | waiting | bite | fighting | catchcard | dayend
    overlay: null,         // null | shop | log | help
    paused: false,
    coins: 40,
    score: 0,
    rodTier: 0, lineTier: 0, creelTier: 0, lantern: false,
    baitId: 'worm',
    baitStock: { worm: 24, shrimp: 0, spinner: 0, glowgrub: 0, royal: 0 },
    creel: [],             // caught fish not yet sold: {speciesId, weight, length, value, perfect}
    journal: {},           // speciesId -> {count, best}
    orders: [],
    weather: 'calm',       // calm | breeze | rain
    weatherTimer: 0,
    tidePhase: 0,
    // fishing rig
    aim: 0.55,             // 0..1 cast power target from mouse
    charge: 0,
    bobber: null,          // {x, y, vx, vy, landed}
    shadow: null,          // approaching fish under the bobber
    waitTimer: 0, biteTimer: 0, nibbles: 0,
    fight: null,           // active battle object (see fishing.js)
    lastCatch: null,
    message: '', messageTimer: 0,
    stats: freshStats(),
    dayStats: freshStats(),
    events: [],            // {type, ...} drained by audio/particles each frame
    anim: 0,
    shopCursor: 0,
  };
  setupDay(g, true);
  return g;
}

function freshStats() {
  return { casts: 0, hooked: 0, caught: 0, snapped: 0, escaped: 0, earned: 0, spent: 0, bestWeight: 0, bestName: '', perfects: 0, ordersDone: 0 };
}

export function setupDay(g, first = false) {
  g.minutes = DAY_START;
  g.dayStats = freshStats();
  g.weather = g.rng.pick(['calm', 'calm', 'breeze']);
  g.weatherTimer = g.rng.range(70, 130); // game-minutes until weather may change
  g.tidePhase = g.rng.range(0, Math.PI * 2);
  g.orders = makeOrders(g);
  g.phase = first ? 'title' : 'idle';
  g.bobber = null; g.fight = null; g.shadow = null; g.lastCatch = null;
  say(g, `Day ${g.day} — the estuary is glass. Cast when ready.`);
}

const ORDER_GIVERS = ['Marta at the smokehouse', 'Old Fenwick', 'The harbour café', 'Captain Ilo', 'Widow Brine', 'The ferryman'];
export function makeOrders(g) {
  const rng = g.rng;
  const pool = SPECIES.filter((s) => s.rarity <= 3);
  const orders = [];
  const used = new Set();
  const n = 3;
  for (let i = 0; i < n; i++) {
    let sp = rng.pick(pool);
    let guard = 0;
    while (used.has(sp.id) && guard++ < 20) sp = rng.pick(pool);
    used.add(sp.id);
    const count = rng.int(2, 2 + Math.min(2, g.day));
    const deadline = [780, 1020, 1170][i] + rng.int(-30, 30); // 13:00 / 17:00 / 19:30-ish
    orders.push({
      id: `d${g.day}o${i}`, speciesId: sp.id, speciesName: sp.name, count, got: 0,
      deadline, reward: Math.round(count * sp.price * 0.9) + 25 * g.day,
      giver: rng.pick(ORDER_GIVERS), done: false, failed: false,
    });
  }
  return orders;
}

export function say(g, text) { g.message = text; g.messageTimer = 5; }
export function emit(g, type, data = {}) { g.events.push({ type, ...data }); }

export const rod = (g) => RODS[g.rodTier];
export const line = (g) => LINES[g.lineTier];
export const creelCap = (g) => CREELS[g.creelTier].capacity;
export const bait = (g) => BAITS.find((b) => b.id === g.baitId);
export const creelValue = (g) => g.creel.reduce((s, f) => s + f.value, 0);
export const journalCount = (g) => Object.keys(g.journal).filter((id) => speciesById(id) && SPECIES.some((s) => s.id === id)).length;

export function tideLabel(g) {
  const t = Math.sin(g.tidePhase + (g.minutes - DAY_START) / 140);
  if (t > 0.55) return 'High tide';
  if (t < -0.55) return 'Low tide';
  return Math.cos(g.tidePhase + (g.minutes - DAY_START) / 140) > 0 ? 'Tide rising' : 'Tide falling';
}
export function tideBonus(g, zoneId) {
  const t = Math.sin(g.tidePhase + (g.minutes - DAY_START) / 140);
  if (zoneId === 'shallows' || zoneId === 'reeds') return 1 + t * 0.35; // high tide floods the reeds
  return 1 - t * 0.2;                                                    // low tide concentrates the channel
}

// ---- economy -------------------------------------------------------------
export function sellCreel(g) {
  if (!g.creel.length) { say(g, 'Creel is empty — nothing to sell.'); return 0; }
  const total = creelValue(g);
  g.coins += total;
  g.stats.earned += total; g.dayStats.earned += total;
  g.score += total;
  const n = g.creel.length;
  g.creel = [];
  emit(g, 'coins', { amount: total });
  say(g, `Sold ${n} fish for ${total} coins. The ledger smiles.`);
  return total;
}

export function shopItems(g) {
  const items = [];
  if (g.rodTier < RODS.length - 1) items.push({ kind: 'rod', ...RODS[g.rodTier + 1], label: `Rod: ${RODS[g.rodTier + 1].name}` });
  if (g.lineTier < LINES.length - 1) items.push({ kind: 'line', ...LINES[g.lineTier + 1], label: `Line: ${LINES[g.lineTier + 1].name}` });
  if (g.creelTier < CREELS.length - 1) items.push({ kind: 'creel', ...CREELS[g.creelTier + 1], label: CREELS[g.creelTier + 1].name });
  if (!g.lantern) items.push({ kind: 'lantern', ...LANTERN, label: LANTERN.name });
  for (const b of BAITS) items.push({ kind: 'bait', baitId: b.id, cost: b.packCost, label: `${b.name} ×${b.pack}`, desc: b.desc, stock: g.baitStock[b.id] });
  items.push({ kind: 'sell', cost: 0, label: `Sell creel (${g.creel.length} fish)`, desc: `Worth ${creelValue(g)} coins right now.`, gain: creelValue(g) });
  return items;
}

export function buyItem(g, item) {
  if (item.kind === 'sell') return sellCreel(g) > 0;
  if (g.coins < item.cost) { say(g, `Not enough coins for ${item.label} (${item.cost}).`); emit(g, 'deny'); return false; }
  g.coins -= item.cost;
  g.stats.spent += item.cost; g.dayStats.spent += item.cost;
  if (item.kind === 'rod') g.rodTier++;
  else if (item.kind === 'line') g.lineTier++;
  else if (item.kind === 'creel') g.creelTier++;
  else if (item.kind === 'lantern') g.lantern = true;
  else if (item.kind === 'bait') {
    const b = BAITS.find((x) => x.id === item.baitId);
    g.baitStock[item.baitId] += b.pack;
    g.baitId = item.baitId;
  }
  emit(g, 'buy', { label: item.label });
  say(g, `Bought ${item.label} for ${item.cost} coins.`);
  return true;
}

export function recordCatch(g, caught) {
  const j = g.journal[caught.speciesId] || { count: 0, best: 0 };
  j.count++; j.best = Math.max(j.best, caught.weight);
  g.journal[caught.speciesId] = j;
  g.creel.push(caught);
  g.stats.caught++; g.dayStats.caught++;
  if (caught.perfect) { g.stats.perfects++; g.dayStats.perfects++; }
  if (caught.weight > g.dayStats.bestWeight) { g.dayStats.bestWeight = caught.weight; g.dayStats.bestName = caught.name; }
  if (caught.weight > g.stats.bestWeight) { g.stats.bestWeight = caught.weight; g.stats.bestName = caught.name; }
  g.score += caught.value + (caught.perfect ? 25 : 0);
  for (const o of g.orders) {
    if (o.done || o.failed || o.speciesId !== caught.speciesId) continue;
    o.got++;
    if (o.got >= o.count && g.minutes <= o.deadline) {
      o.done = true;
      g.coins += o.reward;
      g.stats.ordersDone++; g.dayStats.ordersDone++;
      g.score += o.reward;
      emit(g, 'order', { reward: o.reward });
      say(g, `Order filled for ${o.giver}! +${o.reward} coins.`);
    }
  }
}

export function dayGrade(g) {
  const s = g.dayStats;
  const points = s.earned + creelValue(g) + s.ordersDone * 60 + s.perfects * 20 + s.caught * 4;
  if (points >= 1500) return { grade: 'S', points, note: 'The smokehouse will talk about today.' };
  if (points >= 1000) return { grade: 'A', points, note: 'A fine page in the ledger.' };
  if (points >= 620) return { grade: 'B', points, note: 'Honest work, honest fish.' };
  if (points >= 340) return { grade: 'C', points, note: 'The estuary kept some secrets.' };
  return { grade: 'D', points, note: 'Tomorrow the tide turns.' };
}

export function endDay(g) {
  g.phase = 'dayend';
  g.overlay = null;
  g.bobber = null; g.fight = null; g.shadow = null;
  for (const o of g.orders) if (!o.done) o.failed = true;
  emit(g, 'dayend');
}
export function nextDay(g) {
  sellCreelQuiet(g);
  g.day++;
  setupDay(g);
}
function sellCreelQuiet(g) {
  const total = creelValue(g);
  if (total > 0) { g.coins += total; g.stats.earned += total; g.score += total; }
  g.creel = [];
}
export { DAY_END };

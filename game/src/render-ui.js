// HUD, panels and screens: the ledger side of Slackwater Ledger. Big type,
// parchment panels, everything the day was worth readable at a glance.
import { W, H, SURFACE_Y, INK, PARCH, PARCH_DARK, TEAL, AMBER, RED, fmtClock, clamp } from './config.js';
import { SPECIES, BAITS, RODS, LINES, CREELS, speciesById } from './fish-data.js';
import { rod, line, bait, creelCap, creelValue, journalCount, tideLabel, shopItems, dayGrade } from './state.js';
import { drawFish, drawJunk, rarityStars } from './render-fish.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, sans-serif';

export function panel(ctx, x, y, w, h, fill = PARCH) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,24,30,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
  ctx.strokeStyle = 'rgba(138,106,58,0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(x + 6, y + 6, w - 12, h - 12, 10); ctx.stroke();
  ctx.restore();
}
function text(ctx, str, x, y, font, color = INK, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}
function coinIcon(ctx, x, y, r = 9) {
  ctx.fillStyle = '#f2b705';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8a6408';
  ctx.font = `900 ${r * 1.25}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText('c', x, y + r * 0.45);
}

export function drawUI(ctx, g) {
  if (g.phase === 'title') { drawTitle(ctx, g); return; }
  drawHud(ctx, g);
  drawQuests(ctx, g);
  if (g.phase === 'charging') drawPowerMeter(ctx, g);
  if (g.phase === 'fighting' && g.fight) drawTension(ctx, g);
  if (g.phase === 'catchcard' && g.lastCatch) drawCatchCard(ctx, g);
  if (g.messageTimer > 0 && g.message) drawMessage(ctx, g);
  drawControlsHint(ctx, g);
  if (g.overlay === 'log') drawLogPanel(ctx, g);
  if (g.overlay === 'shop') drawShop(ctx, g);
  if (g.overlay === 'journal') drawJournal(ctx, g);
  if (g.overlay === 'help') drawHelp(ctx, g);
  if (g.phase === 'dayend') drawLedger(ctx, g);
  if (g.paused) {
    ctx.fillStyle = 'rgba(12,26,34,0.55)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'Paused', W / 2, H / 2, `900 54px ${SERIF}`, '#f6e8c8', 'center');
    text(ctx, 'Press P to keep fishing', W / 2, H / 2 + 40, `600 20px ${SANS}`, '#f6e8c8', 'center');
  }
}

function drawHud(ctx, g) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, 58);
  grad.addColorStop(0, 'rgba(16,38,46,0.92)');
  grad.addColorStop(1, 'rgba(16,38,46,0.78)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = AMBER;
  ctx.fillRect(0, 58, W, 3);
  // title + day/clock
  text(ctx, 'Slackwater Ledger', 18, 38, `900 27px ${SERIF}`, '#f6e8c8');
  text(ctx, `Day ${g.day}`, 262, 38, `800 21px ${SANS}`, '#ffd94a');
  text(ctx, fmtClock(g.minutes), 340, 38, `900 27px ${SANS}`, '#ffffff');
  // day progress bar
  const p = clamp((g.minutes - 360) / 840, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.roundRect(438, 24, 150, 12, 6); ctx.fill();
  const pg = ctx.createLinearGradient(438, 0, 588, 0);
  pg.addColorStop(0, '#f2a65e'); pg.addColorStop(0.5, '#ffd94a'); pg.addColorStop(1, '#ff7e57');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.roundRect(438, 24, Math.max(10, 150 * p), 12, 6); ctx.fill();
  text(ctx, g.weather === 'rain' ? '☂ Rain squall' : g.weather === 'breeze' ? '≈ Breeze' : '☀ Calm', 604, 38, `700 18px ${SANS}`, '#bfe6ee');
  text(ctx, tideLabel(g), 736, 38, `700 18px ${SANS}`, '#bfe6ee');
  // coins / creel / bait
  coinIcon(ctx, 866, 29, 11);
  text(ctx, `${g.coins}`, 884, 38, `900 24px ${SANS}`, '#ffd94a');
  text(ctx, `Creel ${g.creel.length}/${creelCap(g)}`, 950, 38, `800 20px ${SANS}`, '#ffffff');
  text(ctx, `(${creelValue(g)}c)`, 1058, 38, `700 16px ${SANS}`, '#ffd94a');
  text(ctx, `${bait(g).name} ×${g.baitStock[g.baitId]}`, 1264, 38, `700 16px ${SANS}`, '#bfe6ee', 'right');
  ctx.restore();
}

function drawQuests(ctx, g) {
  const x = 14, y = 70, w = 344;
  const h = 34 + g.orders.length * 30;
  ctx.save();
  ctx.fillStyle = 'rgba(246,232,200,0.94)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '✎ Today\'s orders', x + 14, y + 25, `900 18px ${SERIF}`, TEAL);
  g.orders.forEach((o, i) => {
    const oy = y + 52 + i * 30;
    const mark = o.done ? '✓' : o.failed ? '✗' : '•';
    const col = o.done ? '#2e7d32' : o.failed ? RED : INK;
    text(ctx, `${mark} ${o.speciesName} ${Math.min(o.got, o.count)}/${o.count}`, x + 14, oy, `700 16.5px ${SANS}`, col);
    text(ctx, `by ${fmtClock(o.deadline)} · ${o.reward}c`, x + w - 12, oy, `700 15px ${SANS}`, o.done ? '#2e7d32' : '#7a5a28', 'right');
  });
  ctx.restore();
}

function drawMessage(ctx, g) {
  ctx.save();
  ctx.font = `700 19px ${SANS}`;
  const w = Math.min(880, ctx.measureText(g.message).width + 44);
  const x = (W - w) / 2, y = 70;
  ctx.fillStyle = 'rgba(16,38,46,0.88)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 40, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,74,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, g.message, W / 2, y + 27, `700 19px ${SANS}`, '#fdf6e0', 'center');
  ctx.restore();
}

function drawPowerMeter(ctx, g) {
  const x = 470, y = SURFACE_Y + 128, w = 420, h = 26;
  panel(ctx, x - 16, y - 40, w + 32, 86);
  text(ctx, 'Cast power — release in the gold to hit your mark', x + w / 2, y - 14, `800 17px ${SANS}`, TEAL, 'center');
  // zone bands
  const bands = [[0, 0.197, '#8fd0c9', 'Shallows'], [0.197, 0.526, '#5da86e', 'Reeds'], [0.526, 0.854, '#2e7d9e', 'Channel'], [0.854, 1.06, '#3a4a7e', 'Wreck']];
  for (const [a, b, col] of bands) {
    ctx.fillStyle = col;
    ctx.fillRect(x + (a / 1.06) * w, y, ((b - a) / 1.06) * w, h);
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  // aim marker
  const ax = x + (g.aim / 1.06) * w;
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath(); ctx.moveTo(ax - 8, y - 8); ctx.lineTo(ax + 8, y - 8); ctx.lineTo(ax, y + 2); ctx.closePath(); ctx.fill();
  ctx.fillRect(ax - 2, y, 4, h);
  // charge fill
  const power = clamp(g.charge * (0.72 + rod(g).power * 0.42), 0, 1.06);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(x, y + h - 7, (power / 1.06) * w, 7);
  ctx.fillStyle = RED;
  ctx.fillRect(x + (power / 1.06) * w - 2, y - 4, 4, h + 8);
  text(ctx, 'Shallows    Reed Beds    Deep Channel    Old Wreck', x + w / 2, y + h + 20, `700 14.5px ${SANS}`, INK, 'center');
}

function drawTension(ctx, g) {
  const f = g.fight;
  const limit = line(g).strength;
  const x = 330, y = H - 92, w = 520, h = 30;
  panel(ctx, x - 18, y - 46, w + 36, 108);
  const stateTxt = f.state === 'jump' ? 'IT LEAPS — ease off!' : f.state === 'run' ? 'IT RUNS!' : f.state === 'dive' ? 'IT DIVES!' : 'Reel it in…';
  text(ctx, `${f.name} · ${f.weight.toFixed(2)} kg · ${f.dist.toFixed(1)} m`, x, y - 18, `900 20px ${SERIF}`, INK);
  text(ctx, stateTxt, x + w, y - 18, `900 19px ${SANS}`, f.state === 'cruise' ? TEAL : RED, 'right');
  // zones: safe / strain / danger (danger = above 80% of line strength)
  const scale = 115;
  const zones = [[0, limit * 0.55, '#43a047'], [limit * 0.55, limit * 0.8, '#f2b705'], [limit * 0.8, limit, '#e67e22'], [limit, scale, RED]];
  for (const [a, b, col] of zones) {
    ctx.fillStyle = col;
    ctx.fillRect(x + (a / scale) * w, y, ((b - a) / scale) * w, h);
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  const tx = x + clamp(f.tension / scale, 0, 1) * w;
  ctx.fillStyle = '#16222a';
  ctx.beginPath(); ctx.moveTo(tx - 9, y - 9); ctx.lineTo(tx + 9, y - 9); ctx.lineTo(tx, y + 1); ctx.closePath(); ctx.fill();
  ctx.fillRect(tx - 2.5, y, 5, h);
  text(ctx, 'LINE TENSION', x, y + h + 21, `800 14px ${SANS}`, TEAL);
  // fish stamina
  const sx = x + 150;
  ctx.fillStyle = 'rgba(43,33,24,0.18)';
  ctx.beginPath(); ctx.roundRect(sx, y + h + 9, 220, 12, 6); ctx.fill();
  ctx.fillStyle = '#7e57c2';
  ctx.beginPath(); ctx.roundRect(sx, y + h + 9, Math.max(6, 220 * f.stamina), 12, 6); ctx.fill();
  text(ctx, 'fish stamina', sx + 230, y + h + 21, `700 14px ${SANS}`, INK);
  text(ctx, f.redTime === 0 ? '★ perfect so far' : '', x + w, y + h + 21, `800 15px ${SANS}`, '#b8860b', 'right');
}

function drawCatchCard(ctx, g) {
  const c = g.lastCatch;
  const sp = speciesById(c.speciesId);
  const w = 460, h = 190, x = (W - w) / 2, y = H - h - 26;
  panel(ctx, x, y, w, h, c.perfect ? '#fdf3d0' : PARCH);
  if (c.junk) drawJunk(ctx, c.speciesId, x + 86, y + 92, 96, -0.15);
  else drawFish(ctx, sp, x + 96, y + 88, 150, 1, -0.06, { wiggle: Math.sin(g.anim * 8) * 0.7 });
  text(ctx, c.perfect ? '★ PERFECT CATCH ★' : c.junk ? '…really?' : 'Caught!', x + 196, y + 42, `900 21px ${SERIF}`, c.perfect ? '#b8860b' : TEAL);
  text(ctx, c.name, x + 196, y + 78, `900 31px ${SERIF}`, INK);
  text(ctx, rarityStars(c.rarity), x + 196, y + 104, `700 19px ${SANS}`, '#e8930c');
  if (!c.junk) text(ctx, `${c.weight.toFixed(2)} kg · ${c.length} cm`, x + 196, y + 132, `700 19px ${SANS}`, INK);
  text(ctx, `worth ${c.value} coins`, x + 196, y + 160, `800 19px ${SANS}`, TEAL);
  text(ctx, `Creel ${g.creel.length}/${creelCap(g)}`, x + w - 18, y + 160, `800 17px ${SANS}`, INK, 'right');
}

// Side ledger panel: catch log + what the day is worth + dock shop prices.
export function drawLogPanel(ctx, g) {
  const x = 956, y = 68, w = 312, h = 606;
  panel(ctx, x, y, w, h);
  text(ctx, 'Catch Log', x + 20, y + 40, `900 30px ${SERIF}`, TEAL);
  text(ctx, `Day ${g.day} · ${fmtClock(g.minutes)}`, x + w - 18, y + 40, `800 17px ${SANS}`, INK, 'right');
  ctx.fillStyle = AMBER; ctx.fillRect(x + 18, y + 52, w - 36, 3);
  text(ctx, `Caught today: ${g.dayStats.caught}`, x + 20, y + 86, `900 21px ${SANS}`, INK);
  text(ctx, `Creel ${g.creel.length}/${creelCap(g)} · ${creelValue(g)}c`, x + 20, y + 112, `800 17px ${SANS}`, TEAL);
  // recent catches, newest first
  const recent = [...g.creel].slice(-6).reverse();
  if (!recent.length) text(ctx, 'No fish yet — the page is blank.', x + 20, y + 146, `italic 600 16px ${SERIF}`, '#7a5a28');
  recent.forEach((f, i) => {
    const ry = y + 140 + i * 40;
    const sp = speciesById(f.speciesId);
    if (f.junk) drawJunk(ctx, f.speciesId, x + 40, ry - 4, 34);
    else if (sp) drawFish(ctx, sp, x + 50, ry - 4, 56, 1, 0, {});
    text(ctx, (f.perfect ? '★ ' : '') + f.name, x + 88, ry, `700 16.5px ${SANS}`, INK);
    text(ctx, f.junk ? `worth ${f.value}c` : `${f.weight.toFixed(2)} kg · ${f.length} cm · ${f.value}c`, x + 88, ry + 19, `700 14.5px ${SANS}`, TEAL);
  });
  const ly = y + 140 + 6 * 40 + 4;
  ctx.fillStyle = 'rgba(138,106,58,0.5)'; ctx.fillRect(x + 18, ly, w - 36, 2);
  coinIcon(ctx, x + 30, ly + 26, 10);
  text(ctx, `Coins ${g.coins}`, x + 48, ly + 34, `900 20px ${SANS}`, INK);
  text(ctx, `Earned today ${g.dayStats.earned}c`, x + w - 18, ly + 34, `700 16px ${SANS}`, INK, 'right');
  text(ctx, `Journal ${journalCount(g)}/${SPECIES.length} species`, x + 20, ly + 64, `700 16.5px ${SANS}`, INK);
  text(ctx, `Score ${g.score}`, x + w - 18, ly + 64, `800 16.5px ${SANS}`, TEAL, 'right');
  // dock shop mini prices
  const sy = ly + 88;
  text(ctx, 'Dock Shop', x + 20, sy, `900 22px ${SERIF}`, TEAL);
  text(ctx, 'press B', x + w - 18, sy, `700 15px ${SANS}`, '#7a5a28', 'right');
  const offers = [];
  if (g.rodTier < RODS.length - 1) offers.push([RODS[g.rodTier + 1].name, RODS[g.rodTier + 1].cost]);
  if (g.lineTier < LINES.length - 1) offers.push([LINES[g.lineTier + 1].name, LINES[g.lineTier + 1].cost]);
  if (g.creelTier < CREELS.length - 1) offers.push([CREELS[g.creelTier + 1].name, CREELS[g.creelTier + 1].cost]);
  offers.push([`${BAITS[2].name} ×${BAITS[2].pack}`, BAITS[2].packCost]);
  offers.push([`${BAITS[3].name} ×${BAITS[3].pack}`, BAITS[3].packCost]);
  offers.push([`${BAITS[4].name} ×${BAITS[4].pack}`, BAITS[4].packCost]);
  offers.slice(0, 4).forEach(([name, cost], i) => {
    text(ctx, name, x + 20, sy + 28 + i * 26, `700 16px ${SANS}`, INK);
    text(ctx, `${cost}c`, x + w - 18, sy + 28 + i * 26, `800 16px ${SANS}`, g.coins >= cost ? '#2e7d32' : RED, 'right');
  });
}

function drawShop(ctx, g) {
  ctx.fillStyle = 'rgba(12,26,34,0.45)';
  ctx.fillRect(0, 0, W, H);
  const items = shopItems(g);
  const w = 660, h = 140 + items.length * 52, x = (W - w) / 2, y = (H - h) / 2;
  panel(ctx, x, y, w, h);
  text(ctx, '⚓ Dock Shop', x + 28, y + 48, `900 34px ${SERIF}`, TEAL);
  coinIcon(ctx, x + w - 156, y + 38, 12);
  text(ctx, `${g.coins} coins`, x + w - 28, y + 48, `900 22px ${SANS}`, INK, 'right');
  text(ctx, `Rod: ${rod(g).name} · Line: ${line(g).name} · Creel ${g.creel.length}/${creelCap(g)} (${creelValue(g)}c)`, x + 28, y + 76, `700 16.5px ${SANS}`, '#7a5a28');
  items.forEach((item, i) => {
    const iy = y + 106 + i * 52;
    const sel = i === g.shopCursor;
    if (sel) {
      ctx.fillStyle = 'rgba(20,102,110,0.16)';
      ctx.beginPath(); ctx.roundRect(x + 16, iy - 27, w - 32, 51, 10); ctx.fill();
      ctx.strokeStyle = TEAL; ctx.lineWidth = 2; ctx.stroke();
    }
    text(ctx, item.label, x + 32, iy, `800 20px ${SANS}`, INK);
    text(ctx, item.desc, x + 32, iy + 19, `600 14.5px ${SANS}`, '#6e5a38');
    if (item.kind === 'sell') text(ctx, `+${item.gain}c`, x + w - 32, iy + 4, `900 21px ${SANS}`, '#2e7d32', 'right');
    else text(ctx, `${item.cost}c`, x + w - 32, iy + 4, `900 21px ${SANS}`, g.coins >= item.cost ? '#2e7d32' : RED, 'right');
    if (item.kind === 'bait') text(ctx, `stock ×${item.stock}`, x + w - 32, iy + 22, `700 14px ${SANS}`, '#7a5a28', 'right');
  });
  text(ctx, '↑↓ choose · Enter buy · B / Esc close', x + w / 2, y + h - 18, `700 16px ${SANS}`, TEAL, 'center');
}

function drawJournal(ctx, g) {
  ctx.fillStyle = 'rgba(12,26,34,0.5)';
  ctx.fillRect(0, 0, W, H);
  const w = 1060, h = 706, x = (W - w) / 2, y = (H - h) / 2;
  panel(ctx, x, y, w, h);
  text(ctx, 'Fish Journal', x + 30, y + 50, `900 36px ${SERIF}`, TEAL);
  text(ctx, `${journalCount(g)} of ${SPECIES.length} species · ${Math.round(journalCount(g) / SPECIES.length * 100)}% complete`, x + w - 30, y + 50, `800 19px ${SANS}`, INK, 'right');
  const cols = 4, cw = (w - 60) / cols, ch = 102;
  SPECIES.forEach((sp, i) => {
    const cx = x + 30 + (i % cols) * cw;
    const cy = y + 68 + Math.floor(i / cols) * ch;
    const j = g.journal[sp.id];
    ctx.fillStyle = j ? 'rgba(255,252,240,0.85)' : 'rgba(120,110,90,0.18)';
    ctx.beginPath(); ctx.roundRect(cx + 4, cy + 4, cw - 8, ch - 10, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(138,106,58,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    if (j) {
      drawFish(ctx, sp, cx + cw / 2, cy + 34, 92, 1, 0, { wiggle: Math.sin(g.anim * 5 + i) * 0.5 });
      text(ctx, sp.name, cx + cw / 2, cy + 72, `800 16.5px ${SERIF}`, INK, 'center');
      text(ctx, `×${j.count} · best ${j.best.toFixed(2)} kg`, cx + cw / 2, cy + 90, `700 14.5px ${SANS}`, TEAL, 'center');
    } else {
      ctx.save();
      ctx.globalAlpha = 0.32;
      const ghost = { ...sp, colors: { body: '#4a5a60', belly: '#4a5a60', fin: '#3a484e', mark: '#3a484e' } };
      drawFish(ctx, ghost, cx + cw / 2, cy + 34, 92, 1, 0, {});
      ctx.restore();
      text(ctx, '???', cx + cw / 2, cy + 72, `900 18px ${SERIF}`, '#7a6a4e', 'center');
      text(ctx, `${sp.zones.join(' · ')}`, cx + cw / 2, cy + 90, `600 13.5px ${SANS}`, '#7a6a4e', 'center');
    }
  });
  text(ctx, 'J / Esc close', x + w / 2, y + h - 16, `700 16px ${SANS}`, TEAL, 'center');
}

function drawLedger(ctx, g) {
  ctx.fillStyle = 'rgba(10,20,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  const { grade, note } = dayGrade(g);
  const s = g.dayStats;
  const w = 620, h = 580, x = (W - w) / 2, y = (H - h) / 2;
  panel(ctx, x, y, w, h);
  text(ctx, `Day ${g.day} Ledger`, x + w / 2, y + 58, `900 40px ${SERIF}`, TEAL, 'center');
  text(ctx, 'what the estuary paid today', x + w / 2, y + 88, `italic 600 18px ${SERIF}`, '#7a5a28', 'center');
  ctx.fillStyle = AMBER; ctx.fillRect(x + 60, y + 104, w - 120, 3);
  const rows = [
    ['Fish caught', `${s.caught}  (${s.perfects} perfect)`],
    ['Best fish', s.bestName ? `${s.bestName} · ${s.bestWeight.toFixed(2)} kg` : '—'],
    ['Orders filled', `${s.ordersDone} of ${g.orders.length}`],
    ['Lines snapped / escaped', `${s.snapped} / ${s.escaped}`],
    ['Coins earned', `${s.earned}c`],
    ['Creel still to sell', `${g.creel.length} fish · ${creelValue(g)}c`],
    ['Coins in pocket', `${g.coins}c`],
    ['Journal', `${journalCount(g)} of ${SPECIES.length} species`],
    ['Total score', `${g.score}`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 148 + i * 38;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(138,106,58,0.1)'; ctx.fillRect(x + 44, ry - 25, w - 88, 34); }
    text(ctx, k, x + 60, ry, `700 19px ${SANS}`, INK);
    text(ctx, v, x + w - 60, ry, `900 19px ${SANS}`, TEAL, 'right');
  });
  // grade stamp
  ctx.save();
  ctx.translate(x + 96, y + h - 76);
  ctx.rotate(-0.16);
  ctx.strokeStyle = grade === 'S' ? '#b8860b' : TEAL;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 37, 0, 7); ctx.stroke();
  text(ctx, grade, 0, 20, `900 54px ${SERIF}`, grade === 'S' ? '#b8860b' : TEAL, 'center');
  ctx.restore();
  text(ctx, note, x + w / 2 + 52, y + h - 88, `italic 700 19px ${SERIF}`, INK, 'center');
  text(ctx, 'Enter — dawn of the next day', x + w / 2, y + h - 34, `900 20px ${SANS}`, TEAL, 'center');
}

function drawHelp(ctx, g) {
  ctx.fillStyle = 'rgba(12,26,34,0.55)';
  ctx.fillRect(0, 0, W, H);
  const w = 720, h = 560, x = (W - w) / 2, y = (H - h) / 2;
  panel(ctx, x, y, w, h);
  text(ctx, 'How to fish the Slackwater', x + w / 2, y + 54, `900 32px ${SERIF}`, TEAL, 'center');
  const lines = [
    ['Aim', 'Mouse (or ← →) picks your water: shallows, reeds, channel, wreck.'],
    ['Cast', 'Hold Space / mouse to charge, release in the gold band.'],
    ['Strike', 'Wait for the bobber to dive and the "!" — then click / Space fast.'],
    ['Fight', 'Hold to reel. Ease off in the red or the line snaps.'],
    ['Perfect', 'Never touch the red zone: +30% value and a gold star.'],
    ['Bait', 'Keys 1–5 switch bait. Hunters love spinners, rarities love glow.'],
    ['Shop', 'B — sell the creel, upgrade rod, line, creel, lantern.'],
    ['Log / Journal', 'L catch log · J fish journal · H help · P pause · M mute.'],
    ['Orders', 'Fill the day\'s orders before their deadlines for bonus coins.'],
    ['The day', '06:00–20:00. Species, weather and tide change what bites.'],
  ];
  lines.forEach(([k, v], i) => {
    const ry = y + 104 + i * 42;
    text(ctx, k, x + 44, ry, `900 19px ${SERIF}`, TEAL);
    text(ctx, v, x + 196, ry, `600 17.5px ${SANS}`, INK);
  });
  text(ctx, 'H / Esc close', x + w / 2, y + h - 24, `700 16px ${SANS}`, TEAL, 'center');
}

function drawControlsHint(ctx, g) {
  if (g.overlay || g.phase === 'dayend') return;
  const hints = {
    idle: 'Hold Space / mouse to cast · B shop · L log · J journal · H help',
    charging: 'Release to cast!',
    casting: '…',
    waiting: 'Wait for the dive… (clicking early spooks it)',
    bite: 'STRIKE! Click / Space now!',
    fighting: 'Hold to reel · release to ease tension',
    catchcard: 'Click / Space to keep fishing',
  };
  const hint = hints[g.phase];
  if (!hint) return;
  ctx.save();
  ctx.font = `700 16.5px ${SANS}`;
  const w = ctx.measureText(hint).width + 36;
  ctx.fillStyle = 'rgba(16,38,46,0.82)';
  ctx.beginPath(); ctx.roundRect(14, H - 44, w, 32, 16); ctx.fill();
  text(ctx, hint, 32, H - 22, `700 16.5px ${SANS}`, '#fdf6e0');
  ctx.restore();
}

function drawTitle(ctx, g) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(14,32,44,0.25)');
  grad.addColorStop(0.62, 'rgba(14,32,44,0.45)');
  grad.addColorStop(1, 'rgba(10,24,32,0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'SLACKWATER', W / 2, 196, `900 96px ${SERIF}`, '#fdf3d0', 'center');
  text(ctx, 'L E D G E R', W / 2, 262, `900 58px ${SERIF}`, '#ffd94a', 'center');
  text(ctx, 'One boat. One estuary. Dawn to dusk, every fish entered in the book.', W / 2, 312, `italic 600 23px ${SERIF}`, '#eaf6f2', 'center');
  // species parade
  const parade = ['koi', 'pike', 'trout', 'bass', 'eel', 'moonfish'];
  parade.forEach((id, i) => {
    const sp = speciesById(id);
    const fx = 300 + i * 136;
    const fy = 408 + Math.sin(g.anim * 2 + i * 1.3) * 9;
    drawFish(ctx, sp, fx, fy, 118, i % 2 ? -1 : 1, 0, { wiggle: Math.sin(g.anim * 7 + i) });
  });
  const pulse = 0.82 + Math.sin(g.anim * 3.4) * 0.18;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press Enter to cast off', W / 2, 540, `900 30px ${SANS}`, '#ffffff', 'center');
  ctx.restore();
  text(ctx, 'Hold to charge a cast · strike on the dive · ease off in the red', W / 2, 586, `700 19px ${SANS}`, '#bfe6ee', 'center');
  text(ctx, '21 species · 4 waters · orders, a dock shop and a day-end ledger', W / 2, 618, `700 19px ${SANS}`, '#bfe6ee', 'center');
  text(ctx, 'Keyboard + mouse · H for help', W / 2, H - 34, `600 16px ${SANS}`, 'rgba(230,244,246,0.75)', 'center');
}

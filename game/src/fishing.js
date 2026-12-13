// The fishing simulation: cast, wait, strike, fight. Pure logic, no DOM —
// the browser loop and the Node autopilot test drive the exact same code.
import { SURFACE_Y, BOAT_X, ROD_BASE, DAY_END, MIN_PER_SEC, zoneAtX, clamp, lerp } from './config.js';
import { SPECIES, JUNK, BAITS, speciesById } from './fish-data.js';
import { rod, line, bait, creelCap, tideBonus, say, emit, recordCatch, endDay } from './state.js';

export const rodTip = (g) => {
  const bend = g.fight ? clamp(g.fight.tension / 110, 0, 1) * 46 : g.phase === 'charging' ? g.charge * 18 : 6;
  const lift = g.phase === 'charging' ? -g.charge * 34 : 0;
  return { x: ROD_BASE.x + 148 - bend * 0.55, y: ROD_BASE.y - 96 + lift + bend };
};
export const castTargetX = (power) => clamp(462 + power * 700, 462, 1205);
export const powerForX = (x) => clamp((x - 462) / 700, 0.05, 1.06);

// ---- species selection ----------------------------------------------------
const RARITY_W = [42, 24, 11, 4.2, 1.3];
export function pickSpecies(g, zoneId) {
  const hour = g.minutes / 60;
  const b = bait(g);
  const aff = b.affinity || {};
  const cands = [];
  for (const sp of SPECIES) {
    if (!sp.zones.includes(zoneId)) continue;
    const [h0, h1] = sp.hours;
    let timeF = 0;
    if (hour >= h0 && hour <= h1) timeF = 1;
    else if (hour >= h0 - 1 && hour <= h1 + 1) timeF = 0.25;
    if (!timeF) continue;
    let w = RARITY_W[sp.rarity - 1] * timeF;
    if (aff[zoneId]) w *= aff[zoneId];
    if (aff.hunter && sp.strength >= 0.5 && (sp.fight === 'runner' || sp.fight === 'jumper')) w *= aff.hunter;
    if (aff.rare && sp.rarity >= 4) w *= aff.rare;
    if (g.weather === 'rain' && (sp.id === 'catfish' || sp.id === 'tench' || sp.id === 'gudgeon')) w *= 1.8;
    if (g.lantern && hour >= 17.5 && sp.rarity >= 3) w *= 1.5;
    cands.push({ sp, w });
  }
  if (!cands.length) return SPECIES[0];
  return g.rng.weighted(cands).sp;
}

export function rollCatch(g, sp) {
  const t = Math.pow(g.rng.next(), 1.55);
  const weight = +(sp.wMin + (sp.wMax - sp.wMin) * t).toFixed(2);
  const shapeMul = sp.shape === 'eel' ? 1.9 : sp.shape === 'flat' ? 0.8 : sp.shape === 'long' ? 1.35 : 1;
  const length = Math.round((16 + 34 * Math.cbrt(weight)) * shapeMul);
  const value = Math.max(1, Math.round(weight * sp.price * g.rng.range(0.85, 1.25)));
  return { speciesId: sp.id, name: sp.name, weight, length, value, rarity: sp.rarity, perfect: false };
}

// ---- player actions --------------------------------------------------------
export function startCharge(g) {
  if (g.phase !== 'idle' || g.overlay) return false;
  if (g.creel.length >= creelCap(g)) { say(g, 'Creel is full! Press B to sell at the dock shop.'); emit(g, 'deny'); return false; }
  if ((g.baitStock[g.baitId] || 0) <= 0) {
    const alt = BAITS.find((b) => (g.baitStock[b.id] || 0) > 0);
    if (!alt) { say(g, 'Out of bait! Press B — the dock shop sells more.'); emit(g, 'deny'); return false; }
    g.baitId = alt.id;
    say(g, `Switched to ${alt.name}.`);
  }
  g.phase = 'charging';
  g.charge = 0;
  g.chargeDir = 1;
  return true;
}

export function releaseCast(g) {
  if (g.phase !== 'charging') return false;
  const power = clamp(g.charge * (0.72 + rod(g).power * 0.42), 0.06, 1.08);
  let tx = castTargetX(power);
  if (g.weather === 'breeze') tx += g.rng.range(6, 34);
  if (g.weather === 'rain') tx += g.rng.range(-22, 22);
  tx = clamp(tx, 455, 1212);
  g.baitStock[g.baitId]--;
  g.stats.casts++; g.dayStats.casts++;
  const tip = rodTip(g);
  g.bobber = { x: tip.x, y: tip.y, sx: tip.x, sy: tip.y, tx, ty: SURFACE_Y + 4, t: 0, dur: 0.55 + power * 0.45, landed: false };
  g.phase = 'casting';
  emit(g, 'cast', { power });
  return true;
}

export function strike(g) {
  if (g.phase === 'bite') {
    hookFish(g);
    return true;
  }
  if (g.phase === 'waiting') {
    if (g.rng.chance(0.3)) {
      say(g, 'Too eager — you spooked it. Reel in and cast again.');
      g.phase = 'idle'; g.bobber = null; g.shadow = null;
      emit(g, 'spook');
    } else {
      emit(g, 'twitch');
      say(g, 'A twitch… wait for the real bite!');
    }
    return true;
  }
  return false;
}

function hookFish(g) {
  const zone = zoneAtX(g.bobber.x);
  const junkChance = g.baitId === 'worm' ? 0.07 : 0.035;
  if (g.rng.chance(junkChance)) {
    const j = g.rng.pick(JUNK);
    const caught = { speciesId: j.id, name: j.name, weight: 0.4, length: 30, value: j.price, rarity: j.rarity, perfect: false, junk: true };
    landCatch(g, caught, true);
    return;
  }
  const sp = pickSpecies(g, zone.id);
  const rolled = rollCatch(g, sp);
  const dist = clamp((g.bobber.x - BOAT_X) / 26, 5, 34);
  g.fight = {
    species: sp, ...rolled, dist, tension: 18, stamina: 1,
    state: 'cruise', stateTimer: g.rng.range(1.2, 2.4), time: 0, redTime: 0,
    fishX: g.bobber.x, fishY: SURFACE_Y + 90, leap: 0, angle: 0, snapTimer: 0,
    zoneId: zone.id,
  };
  g.stats.hooked++; g.dayStats.hooked++;
  g.phase = 'fighting';
  g.shadow = null;
  emit(g, 'hook', { name: sp.name, rarity: sp.rarity });
  say(g, sp.rarity >= 4 ? 'Something heavy! Hold to reel — ease off when the line sings red!' : 'Hooked! Hold to reel, release to ease the tension.');
}

function landCatch(g, caught, junk = false) {
  if (caught.perfect) caught.value = Math.round(caught.value * 1.3);
  recordCatch(g, caught);
  g.lastCatch = { ...caught, junk, timer: 3.2 };
  g.phase = 'catchcard';
  g.fight = null; g.bobber = null; g.shadow = null;
  emit(g, junk ? 'junk' : 'catch', { name: caught.name, rarity: caught.rarity, perfect: caught.perfect });
  if (!junk) say(g, caught.perfect ? `Perfect catch — ${caught.name}!` : `${caught.name} in the creel.`);
}

function loseFish(g, reason) {
  if (reason === 'snap') { g.stats.snapped++; g.dayStats.snapped++; say(g, 'The line snapped! Ease off in the red zone.'); }
  else { g.stats.escaped++; g.dayStats.escaped++; say(g, 'It spooled you and was gone. Reel during the calm.'); }
  emit(g, reason);
  g.fight = null; g.bobber = null; g.shadow = null;
  g.phase = 'idle';
}

// ---- per-frame simulation ---------------------------------------------------
export function step(g, dt, input = {}) {
  g.anim += dt;
  if (g.messageTimer > 0) g.messageTimer -= dt;
  const frozen = g.paused || g.overlay || g.phase === 'title' || g.phase === 'dayend';
  if (frozen) { g.events.length = 0; return; }

  // clock & weather
  g.minutes += dt * MIN_PER_SEC;
  g.weatherTimer -= dt * MIN_PER_SEC;
  if (g.weatherTimer <= 0) {
    g.weatherTimer = g.rng.range(70, 140);
    const next = g.rng.weighted([{ v: 'calm', w: 5 }, { v: 'breeze', w: 3 }, { v: 'rain', w: 2 }]).v;
    if (next !== g.weather) {
      g.weather = next;
      say(g, next === 'rain' ? 'A rain squall rolls in — bottom fish stir.' : next === 'breeze' ? 'A breeze picks up, ruffling the reeds.' : 'The squall passes. Glassy again.');
      emit(g, 'weather', { weather: next });
    }
  }
  for (const o of g.orders) {
    if (!o.done && !o.failed && g.minutes > o.deadline) {
      o.failed = true;
      say(g, `Too late for ${o.giver}'s order of ${o.speciesName}.`);
    }
  }
  if (g.minutes >= DAY_END && g.phase !== 'fighting' && g.phase !== 'catchcard') { endDay(g); return; }

  switch (g.phase) {
    case 'charging': {
      g.charge += g.chargeDir * dt / 1.15;
      if (g.charge >= 1) { g.charge = 1; g.chargeDir = -1; }
      if (g.charge <= 0 && g.chargeDir < 0) { g.charge = 0; g.chargeDir = 1; }
      break;
    }
    case 'casting': {
      const b = g.bobber;
      b.t += dt / b.dur;
      if (b.t >= 1) {
        b.x = b.tx; b.y = b.ty; b.landed = true;
        g.phase = 'waiting';
        const zone = zoneAtX(b.x);
        g.waitZone = zone;
        scheduleBite(g, zone);
        emit(g, 'splash', { x: b.x, y: b.y, big: false });
        say(g, `${zone.name}. ${zone.blurb}. Wait for the bobber to dive…`);
      } else {
        b.x = lerp(b.sx, b.tx, b.t);
        b.y = lerp(b.sy, b.ty, b.t) - Math.sin(b.t * Math.PI) * (120 + (b.tx - b.sx) * 0.16);
      }
      break;
    }
    case 'waiting': {
      g.waitTimer -= dt;
      updateShadow(g, dt);
      if (g.waitTimer <= 0) {
        g.phase = 'bite';
        g.biteTimer = rod(g).biteWindow;
        emit(g, 'bite');
      } else if (g.nibbles > 0 && g.waitTimer < g.nibbleAt) {
        g.nibbles--; g.nibbleAt = g.waitTimer - g.rng.range(0.7, 1.6);
        emit(g, 'nibble', { x: g.bobber.x, y: g.bobber.y });
      }
      break;
    }
    case 'bite': {
      g.biteTimer -= dt;
      if (g.biteTimer <= 0) {
        say(g, 'It took the bait and left. Cast again.');
        emit(g, 'missed');
        g.phase = 'idle'; g.bobber = null; g.shadow = null;
      }
      break;
    }
    case 'fighting': stepFight(g, dt, !!input.reel); break;
    case 'catchcard': {
      if (g.lastCatch) {
        g.lastCatch.timer -= dt;
        if (g.lastCatch.timer <= 0) dismissCatch(g);
      }
      break;
    }
  }
}

function scheduleBite(g, zone) {
  let rate = tideBonus(g, zone.id);
  if (g.weather === 'rain') rate *= 1.35;
  if (g.weather === 'breeze') rate *= 1.12;
  if (g.lantern && g.minutes >= 1050) rate *= 1.6;
  const aff = bait(g).affinity || {};
  if (aff[zone.id]) rate *= 1.25;
  g.waitTimer = g.rng.range(2.2, 6.5) / rate;
  g.nibbles = g.rng.int(0, 2);
  g.nibbleAt = g.waitTimer - g.rng.range(0.8, 2.0);
  g.shadow = { x: g.bobber.x + g.rng.range(-190, 190), y: SURFACE_Y + g.rng.range(46, 120), dir: 1, size: g.rng.range(0.7, 1.5) };
}

function updateShadow(g, dt) {
  if (!g.shadow || !g.bobber) return;
  const s = g.shadow;
  const tx = g.bobber.x + Math.sin(g.anim * 0.9) * 34;
  const ty = SURFACE_Y + 52 + Math.sin(g.anim * 1.7) * 12;
  s.dir = tx >= s.x ? 1 : -1;
  s.x += clamp(tx - s.x, -dt * 55, dt * 55);
  s.y += clamp(ty - s.y, -dt * 30, dt * 30);
}

export function dismissCatch(g) {
  if (g.phase !== 'catchcard') return;
  g.lastCatch = null;
  if (g.minutes >= DAY_END) endDay(g);
  else g.phase = 'idle';
}

const STYLE = {
  dart:   { run: [0.7, 1.2], calm: [1.0, 1.8], runMul: 0.8 },
  runner: { run: [1.4, 2.4], calm: [1.2, 2.2], runMul: 1.35 },
  diver:  { run: [1.0, 1.8], calm: [1.4, 2.4], runMul: 1.0 },
  jumper: { run: [0.8, 1.4], calm: [1.1, 2.0], runMul: 1.1 },
  brute:  { run: [1.8, 3.0], calm: [1.6, 2.6], runMul: 1.15 },
};

function stepFight(g, dt, reeling) {
  const f = g.fight;
  const sp = f.species;
  const style = STYLE[sp.fight];
  f.time += dt;
  f.stateTimer -= dt;
  if (f.stateTimer <= 0) {
    if (f.state === 'cruise') {
      f.state = sp.fight === 'jumper' && g.rng.chance(0.55) ? 'jump' : sp.fight === 'diver' ? 'dive' : 'run';
      f.stateTimer = g.rng.range(style.run[0], style.run[1]) * (0.5 + f.stamina * 0.7);
      if (f.state === 'jump') emit(g, 'leap', { x: f.fishX, y: SURFACE_Y });
    } else {
      f.state = 'cruise';
      f.stateTimer = g.rng.range(style.calm[0], style.calm[1]);
    }
  }
  const weightF = clamp(f.weight / 7, 0.08, 1);
  let pull = sp.strength * (0.45 + weightF * 0.75) * (0.35 + f.stamina * 0.85);
  if (f.state === 'run' || f.state === 'dive') pull *= style.runMul * 1.5;
  if (f.state === 'jump') pull *= 1.25;
  const limit = line(g).strength;

  if (reeling) {
    f.tension += (16 + pull * 62 - rod(g).power * 12) * dt;
    const gain = rod(g).power * 3.1 - pull * 1.5;
    f.dist -= Math.max(f.state === 'cruise' ? 0.55 : 0.05, gain) * dt;
    if (f.tension > 30 && f.tension < limit * 0.92) f.stamina -= dt * (0.045 + pull * 0.05);
    if (f.state === 'jump') f.tension += 26 * dt; // reeling into a leap is how lines die
  } else {
    f.tension -= 40 * dt;
    f.dist += pull * (f.state === 'cruise' ? 0.5 : 1.9) * dt;
    f.stamina = Math.min(1, f.stamina + dt * 0.012);
  }
  f.tension = clamp(f.tension, 0, 130);
  if (f.tension > limit * 0.8) f.redTime += dt;
  if (f.tension >= limit) {
    f.snapTimer += dt;
    if (f.snapTimer > 0.38) { loseFish(g, 'snap'); return; }
  } else f.snapTimer = Math.max(0, f.snapTimer - dt * 2);

  // render position: distance maps back to water x, state sets depth/leap
  f.fishX = BOAT_X + f.dist * 26;
  const depthBase = sp.zones.includes('wreck') || sp.zones.includes('channel') ? 150 : 96;
  if (f.state === 'jump') {
    const p = 1 - clamp(f.stateTimer / 0.9, 0, 1);
    f.leap = Math.sin(clamp(p, 0, 1) * Math.PI);
    f.fishY = SURFACE_Y + 26 - f.leap * 118;
    f.angle = (0.5 - p) * 1.5;
  } else {
    f.leap = Math.max(0, f.leap - dt * 2);
    const targetY = SURFACE_Y + (f.state === 'dive' ? depthBase + 130 : depthBase) + Math.sin(g.anim * 2.2) * 14;
    f.fishY += clamp(targetY - f.fishY, -dt * 190, dt * 190);
    f.angle = clamp((targetY - f.fishY) * 0.002, -0.4, 0.4);
  }

  if (f.dist <= 1.25) {
    const caught = { speciesId: sp.id, name: sp.name, weight: f.weight, length: f.length, value: f.value, rarity: sp.rarity, perfect: f.redTime === 0 && f.time > 2.5 };
    landCatch(g, caught);
  } else if (f.dist > 43) {
    loseFish(g, 'escape');
  }
}

// ---- autopilot: plays by the real rules (screenshot scenes + Node test) -----
export function autopilot(g, dt, plan = {}) {
  const input = { reel: false };
  const targetPower = plan.power ?? 0.72;
  if (g.phase === 'title') g.phase = 'idle';
  if (g.overlay) return input;
  if (plan.bait && g.phase === 'idle' && (g.baitStock[plan.bait] || 0) > 0) g.baitId = plan.bait;
  switch (g.phase) {
    case 'idle':
      if (g.creel.length >= creelCap(g)) { /* caller sells */ break; }
      startCharge(g);
      break;
    case 'charging': {
      const want = clamp((targetPower / (0.72 + rod(g).power * 0.42)), 0.05, 0.99);
      if ((g.chargeDir > 0 && g.charge >= want) || g.charge >= 0.99) releaseCast(g);
      break;
    }
    case 'bite': strike(g); break;
    case 'fighting': {
      const f = g.fight;
      const limit = line(g).strength;
      input.reel = f.state !== 'jump' && f.tension < limit * 0.66;
      if (f.state === 'cruise' && f.tension < limit * 0.8) input.reel = true;
      break;
    }
    case 'catchcard':
      if (g.lastCatch && g.lastCatch.timer < 2.7) dismissCatch(g);
      break;
  }
  return input;
}

export { speciesById };

// The estuary itself: dawn-to-dusk sky, layered hills, animated water with an
// underwater view, the boat, the fisher, the bending rod and the line.
import { W, H, SURFACE_Y, BOAT_X, ROD_BASE, SKY_STOPS, clamp, lerp, zoneAtX } from './config.js';
import { makeRng } from './rng.js';
import { SPECIES } from './fish-data.js';
import { drawFish } from './render-fish.js';
import { rodTip, castTargetX } from './fishing.js';

function hexRgb(c) {
  if (c.startsWith('rgb')) return c.match(/\d+/g).slice(0, 3).map(Number);
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
}
export function paletteAt(minutes) {
  const h = minutes / 60;
  let a = SKY_STOPS[0], b = SKY_STOPS[SKY_STOPS.length - 1];
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    if (h >= SKY_STOPS[i].h && h <= SKY_STOPS[i + 1].h) { a = SKY_STOPS[i]; b = SKY_STOPS[i + 1]; break; }
  }
  const t = clamp((h - a.h) / Math.max(0.001, b.h - a.h), 0, 1);
  const out = { glow: lerp(a.glow, b.glow, t) };
  for (const k of ['skyTop', 'skyMid', 'skyLow', 'sun', 'waterTop', 'waterDeep', 'hillFar', 'hillNear']) out[k] = mix(a[k], b[k], t);
  return out;
}

// ---- ambient life (own RNG so it never perturbs gameplay determinism) ------
let ambient = null;
export function initScene(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const fish = [];
  for (let i = 0; i < 16; i++) {
    const sp = SPECIES[rng.int(0, SPECIES.length - 1)];
    fish.push({
      sp, x: rng.range(430, 1240), y: SURFACE_Y + rng.range(60, 380),
      dir: rng.chance(0.5) ? 1 : -1, speed: rng.range(9, 30),
      len: rng.range(32, 72), phase: rng.range(0, 9),
    });
  }
  const reeds = [];
  for (let i = 0; i < 54; i++) reeds.push({ x: rng.range(575, 845), h: rng.range(34, 92), lean: rng.range(-8, 8), ph: rng.range(0, 9) });
  for (let i = 0; i < 26; i++) reeds.push({ x: rng.range(20, 170), h: rng.range(40, 96), lean: rng.range(-8, 8), ph: rng.range(0, 9) });
  const pads = [];
  for (let i = 0; i < 12; i++) pads.push({ x: rng.range(580, 840), r: rng.range(13, 30), flower: rng.chance(0.35), ph: rng.range(0, 9) });
  const clouds = [];
  for (let i = 0; i < 7; i++) clouds.push({ x: rng.range(0, W), y: rng.range(36, 170), s: rng.range(0.6, 1.5), v: rng.range(2, 6) });
  const birds = [];
  for (let i = 0; i < 6; i++) birds.push({ x: rng.range(0, W), y: rng.range(60, 190), v: rng.range(14, 26), ph: rng.range(0, 9) });
  const weeds = [];
  for (let i = 0; i < 60; i++) weeds.push({ x: rng.range(420, 1260), h: rng.range(40, 150), ph: rng.range(0, 9) });
  ambient = { fish, reeds, pads, clouds, birds, weeds, particles: [], ripples: [] };
  return ambient;
}
export function spawnSplash(x, y, big = false, color = 'rgba(240,250,255,') {
  if (!ambient) return;
  const n = big ? 46 : 22;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
    const sp = (big ? 190 : 120) * (0.4 + Math.random());
    ambient.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7 + Math.random() * 0.5, t: 0, r: 1.6 + Math.random() * 2.6, color });
  }
  ambient.ripples.push({ x, y: SURFACE_Y + 3, r: 6, t: 0 });
}
export function spawnSparkles(x, y, n = 18) {
  if (!ambient) return;
  for (let i = 0; i < n; i++) {
    ambient.particles.push({ x: x + (Math.random() - 0.5) * 90, y: y + (Math.random() - 0.5) * 60, vx: (Math.random() - 0.5) * 30, vy: -26 - Math.random() * 40, life: 0.9, t: 0, r: 2 + Math.random() * 2.4, color: 'rgba(255,217,74,' });
  }
}

export function drawScene(ctx, g, dt) {
  if (!ambient) initScene(g.seed);
  const pal = paletteAt(g.minutes);
  const t = g.anim;
  drawSky(ctx, g, pal, t);
  drawHills(ctx, pal, t);
  drawWater(ctx, g, pal, t, dt);
  drawUnderwater(ctx, g, pal, t, dt);
  drawBoatAndFisher(ctx, g, pal, t);
  drawRig(ctx, g, pal, t);
  drawForeground(ctx, g, pal, t);
  drawHookedFish(ctx, g, t);
  if (g.weather === 'rain') drawRain(ctx, t);
  drawParticles(ctx, dt);
}

function drawSky(ctx, g, pal, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE_Y + 2);
  // sun on its arc
  const dayT = clamp((g.minutes - 360) / 840, 0, 1);
  const sunX = lerp(150, 1130, dayT);
  const sunY = SURFACE_Y - 40 - Math.sin(dayT * Math.PI) * 225;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.22, 'rgba(255,220,160,0.4)');
  glow.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.globalAlpha = 0.3 + pal.glow * 0.5;
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 19, 0, 7); ctx.fill();
  // clouds
  ctx.fillStyle = g.weather === 'rain' ? 'rgba(70,82,96,0.8)' : 'rgba(255,252,246,0.78)';
  for (const c of ambient.clouds) {
    const cx = ((c.x + t * c.v * (g.weather === 'breeze' ? 2.4 : 1)) % (W + 260)) - 130;
    ctx.beginPath();
    for (const [ox, oy, r] of [[-46, 6, 24], [-20, -6, 32], [12, -10, 36], [42, 2, 27], [64, 9, 19], [0, 9, 34]]) {
      ctx.moveTo(cx + (ox + r) * c.s, c.y + oy * c.s);
      ctx.arc(cx + ox * c.s, c.y + oy * c.s, r * c.s, 0, 7);
    }
    ctx.fill();
    ctx.fillStyle = g.weather === 'rain' ? 'rgba(52,64,78,0.5)' : 'rgba(214,226,238,0.55)';
    ctx.beginPath();
    ctx.ellipse(cx + 4 * c.s, c.y + 15 * c.s, 58 * c.s, 11 * c.s, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = g.weather === 'rain' ? 'rgba(70,82,96,0.8)' : 'rgba(255,252,246,0.78)';
  }
  // birds
  ctx.strokeStyle = 'rgba(30,42,52,0.75)';
  ctx.lineWidth = 2;
  for (const b of ambient.birds) {
    const bx = ((b.x + t * b.v) % (W + 80)) - 40;
    const flap = Math.sin(t * 7 + b.ph) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, b.y + flap);
    ctx.quadraticCurveTo(bx - 3, b.y - 3, bx, b.y);
    ctx.quadraticCurveTo(bx + 3, b.y - 3, bx + 9, b.y + flap);
    ctx.stroke();
  }
}

function drawHills(ctx, pal, t) {
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  ctx.lineTo(0, 272);
  ctx.quadraticCurveTo(180, 206, 360, 250);
  ctx.quadraticCurveTo(560, 190, 760, 242);
  ctx.quadraticCurveTo(960, 202, 1140, 248);
  ctx.quadraticCurveTo(1220, 232, W, 226);
  ctx.lineTo(W, SURFACE_Y);
  ctx.closePath(); ctx.fill();
  // lighthouse on the far point
  ctx.fillStyle = '#e8e2d2';
  ctx.fillRect(1076, 150, 17, 62);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(1076, 162, 17, 11); ctx.fillRect(1076, 186, 17, 11);
  ctx.fillStyle = '#2b3440';
  ctx.beginPath(); ctx.moveTo(1072, 150); ctx.lineTo(1084, 136); ctx.lineTo(1097, 150); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,233,160,0.9)';
  ctx.beginPath(); ctx.arc(1084, 145, 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = pal.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  ctx.lineTo(0, 302);
  ctx.quadraticCurveTo(140, 268, 300, 300);
  ctx.quadraticCurveTo(470, 280, 640, 302);
  ctx.quadraticCurveTo(960, 292, W, 306);
  ctx.lineTo(W, SURFACE_Y);
  ctx.closePath(); ctx.fill();
  // pine silhouettes on the near shore (left)
  ctx.fillStyle = 'rgba(24,44,38,0.9)';
  for (let i = 0; i < 9; i++) {
    const x = 18 + i * 34 + (i % 3) * 7;
    const baseY = 306 - (i % 4) * 5;
    const hgt = 44 + (i % 3) * 14;
    ctx.beginPath();
    ctx.moveTo(x, baseY - hgt);
    ctx.lineTo(x - 13, baseY - hgt * 0.35);
    ctx.lineTo(x - 6, baseY - hgt * 0.35);
    ctx.lineTo(x - 16, baseY);
    ctx.lineTo(x + 16, baseY);
    ctx.lineTo(x + 6, baseY - hgt * 0.35);
    ctx.lineTo(x + 13, baseY - hgt * 0.35);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, g, pal, t, dt) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, mix(pal.waterTop, pal.waterDeep, 0.55));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);
  // sun glitter path
  const dayT = clamp((g.minutes - 360) / 840, 0, 1);
  const sunX = lerp(150, 1130, dayT);
  ctx.save();
  ctx.globalAlpha = 0.16 + pal.glow * 0.3;
  ctx.fillStyle = pal.sun;
  for (let i = 0; i < 46; i++) {
    const yy = SURFACE_Y + 6 + i * 4.6;
    const spread = 26 + i * 3.4;
    const xx = sunX + Math.sin(t * 2.1 + i * 1.7) * spread * 0.55;
    const wdt = 14 + ((i * 37) % 40);
    ctx.fillRect(xx - wdt / 2, yy, wdt, 2.2);
  }
  ctx.restore();
  // surface wave line + sparkle dashes
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.02 + t * 2.4) * 2.4 + Math.sin(x * 0.005 - t * 1.1) * 2;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.17)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 5; row++) {
    const yy = SURFACE_Y + 18 + row * 26;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 42) {
      const off = Math.sin(t * 1.6 + x * 0.01 + row * 2) * 7;
      ctx.moveTo(x + off, yy);
      ctx.lineTo(x + off + 22, yy);
    }
    ctx.stroke();
  }
  // ripples
  for (const r of ambient.ripples) {
    r.t += dt; r.r += dt * 46;
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.55 - r.t * 0.5)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, 7); ctx.stroke();
  }
  ambient.ripples = ambient.ripples.filter((r) => r.t < 1.15);
  if (g.bobber?.landed && Math.random() < dt * 2.2) ambient.ripples.push({ x: g.bobber.x, y: SURFACE_Y + 3, r: 5, t: 0 });
}

function drawUnderwater(ctx, g, pal, t, dt) {
  // light rays
  ctx.save();
  ctx.globalAlpha = 0.07 + (1 - pal.glow) * 0.08;
  ctx.fillStyle = '#fff6d8';
  for (let i = 0; i < 6; i++) {
    const x = 480 + i * 150 + Math.sin(t * 0.4 + i) * 26;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 44, SURFACE_Y);
    ctx.lineTo(x + 130, H);
    ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // riverbed
  ctx.fillStyle = 'rgba(38,52,44,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 742);
  ctx.quadraticCurveTo(420, 706, 700, 748);
  ctx.quadraticCurveTo(1020, 786, 1280, 736);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  // rocks
  ctx.fillStyle = 'rgba(70,84,80,0.9)';
  for (const [x, y, r] of [[520, 752, 34], [760, 770, 44], [980, 758, 30], [1180, 772, 40], [640, 778, 26]]) {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, Math.PI, 0); ctx.fill();
  }
  // the wreck (right)
  drawWreck(ctx, t);
  // weeds
  ctx.strokeStyle = 'rgba(64,140,96,0.75)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const wd of ambient.weeds) {
    const sway = Math.sin(t * 1.3 + wd.ph) * 12;
    ctx.beginPath();
    ctx.moveTo(wd.x, 782);
    ctx.quadraticCurveTo(wd.x + sway * 0.4, 782 - wd.h * 0.55, wd.x + sway, 782 - wd.h);
    ctx.stroke();
  }
  // ambient fish
  for (const f of ambient.fish) {
    if (!g.paused && !g.overlay) {
      f.x += f.dir * f.speed * dt;
      if (f.x > 1270) f.dir = -1;
      if (f.x < 440) f.dir = 1;
    }
    const yy = f.y + Math.sin(t * 1.4 + f.phase) * 9;
    drawFish(ctx, f.sp, f.x, yy, f.len, f.dir, Math.sin(t * 1.4 + f.phase) * 0.06, {
      alpha: 0.82, wiggle: Math.sin(t * 6 + f.phase),
    });
  }
  // bubbles from the wreck
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 10; i++) {
    const bx = 1120 + ((i * 47) % 90);
    const by = 740 - ((t * 26 + i * 61) % 330);
    ctx.beginPath(); ctx.arc(bx + Math.sin(t * 3 + i) * 4, by, 2 + (i % 3), 0, 7); ctx.stroke();
  }
  // shadow fish circling the bobber
  if (g.shadow && (g.phase === 'waiting' || g.phase === 'bite')) {
    const s = g.shadow;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#0d2a34';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 44 * s.size, 13 * s.size, 0, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s.x - 42 * s.size * s.dir, s.y);
    ctx.lineTo(s.x - 66 * s.size * s.dir, s.y - 13 * s.size);
    ctx.lineTo(s.x - 66 * s.size * s.dir, s.y + 13 * s.size);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawWreck(ctx, t) {
  ctx.save();
  ctx.translate(1148, 712);
  ctx.rotate(-0.16);
  ctx.fillStyle = 'rgba(46,40,34,0.92)';
  ctx.beginPath();
  ctx.moveTo(-118, 0);
  ctx.quadraticCurveTo(-96, 52, -30, 62);
  ctx.lineTo(96, 58);
  ctx.quadraticCurveTo(128, 30, 122, -16);
  ctx.lineTo(96, -6);
  ctx.quadraticCurveTo(40, 16, -60, 12);
  ctx.quadraticCurveTo(-104, 8, -118, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,12,0.7)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-104 + i * 8, 14 + i * 13);
    ctx.quadraticCurveTo(0, 30 + i * 11, 112 - i * 6, 8 + i * 13);
    ctx.stroke();
  }
  // broken mast
  ctx.strokeStyle = 'rgba(46,40,34,0.95)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(6, 8); ctx.lineTo(-26, -118); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-14, -74); ctx.lineTo(30, -92); ctx.stroke();
  // portholes with a faint glow
  for (const px of [-56, -8, 44]) {
    ctx.fillStyle = 'rgba(255,217,120,0.5)';
    ctx.beginPath(); ctx.arc(px, 30, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,16,12,0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(px, 30, 8, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

function drawBoatAndFisher(ctx, g, pal, t) {
  const bob = Math.sin(t * 1.5) * 3;
  const tilt = Math.sin(t * 1.1) * 0.012 + (g.fight ? clamp(g.fight.tension / 110, 0, 1) * 0.03 : 0);
  ctx.save();
  ctx.translate(BOAT_X, SURFACE_Y + bob);
  ctx.rotate(tilt);
  // hull reflection
  ctx.fillStyle = 'rgba(20,40,48,0.3)';
  ctx.beginPath(); ctx.ellipse(6, 34, 150, 15, 0, 0, 7); ctx.fill();
  // hull
  const hull = ctx.createLinearGradient(0, -26, 0, 34);
  hull.addColorStop(0, '#8a5a34');
  hull.addColorStop(1, '#5e3c20');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-148, -24);
  ctx.quadraticCurveTo(-128, 26, -58, 34);
  ctx.lineTo(96, 34);
  ctx.quadraticCurveTo(146, 22, 158, -30);
  ctx.lineTo(128, -22);
  ctx.quadraticCurveTo(60, -6, -60, -8);
  ctx.quadraticCurveTo(-122, -10, -148, -24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(46,28,14,0.8)';
  ctx.lineWidth = 2.5; ctx.stroke();
  // planks + rim
  ctx.strokeStyle = 'rgba(62,40,20,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-138 + i * 6, -8 + i * 12);
    ctx.quadraticCurveTo(0, 4 + i * 12, 142 - i * 8, -14 + i * 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#a8743f';
  ctx.beginPath();
  ctx.moveTo(-152, -27); ctx.lineTo(162, -33); ctx.lineTo(158, -22); ctx.lineTo(-146, -16);
  ctx.closePath(); ctx.fill();
  // name on the bow
  ctx.fillStyle = '#f6e8c8';
  ctx.font = 'italic 700 15px Georgia, serif';
  ctx.fillText('Slackwater', 52, 16);
  // creel basket + lantern post
  ctx.fillStyle = '#b08a4e';
  ctx.beginPath(); ctx.roundRect(-118, -44, 46, 30, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(90,64,30,0.8)';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-118, -38 + i * 8); ctx.lineTo(-72, -38 + i * 8); ctx.stroke(); }
  if (g.lantern) {
    ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-136, -22); ctx.lineTo(-136, -78); ctx.stroke();
    const lg = ctx.createRadialGradient(-136, -88, 2, -136, -88, g.minutes > 1000 ? 66 : 20);
    lg.addColorStop(0, 'rgba(255,214,120,0.95)');
    lg.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(-204, -156, 136, 136);
    ctx.fillStyle = '#ffdf9a';
    ctx.beginPath(); ctx.roundRect(-144, -100, 16, 22, 4); ctx.fill();
    ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 2;
    ctx.strokeRect(-144, -100, 16, 22);
  }
  // fisher: seated figure, amber oilskin, teal hat
  const lean = g.fight ? clamp(g.fight.tension / 110, 0, 1) * 0.16 : g.phase === 'charging' ? -g.charge * 0.12 : 0.03;
  ctx.save();
  ctx.translate(6, -18);
  ctx.rotate(lean);
  // legs
  ctx.strokeStyle = '#3c4a52';
  ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(34, 2); ctx.lineTo(40, 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(24, 8); ctx.lineTo(26, 20); ctx.stroke();
  // torso (oilskin)
  const coat = ctx.createLinearGradient(0, -74, 0, 4);
  coat.addColorStop(0, '#e8930c');
  coat.addColorStop(1, '#c46a10');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, 4);
  ctx.quadraticCurveTo(-20, -44, -8, -66);
  ctx.quadraticCurveTo(8, -76, 18, -62);
  ctx.quadraticCurveTo(24, -30, 18, 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,60,8,0.55)';
  ctx.fillRect(-16, -22, 34, 6); // belt
  // head + hat
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath(); ctx.arc(6, -80, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#14666e';
  ctx.beginPath(); ctx.ellipse(6, -90, 24, 6.5, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -92, 13, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#0e4a50';
  ctx.fillRect(-7, -94, 26, 5);
  // beard
  ctx.fillStyle = '#6e5540';
  ctx.beginPath(); ctx.ellipse(13, -70, 7, 10, 0.25, 0, 7); ctx.fill();
  // arms to the rod grip
  ctx.strokeStyle = '#d97f10';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(12, -56); ctx.quadraticCurveTo(30, -44, 40, -34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -48); ctx.quadraticCurveTo(24, -34, 34, -24); ctx.stroke();
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath(); ctx.arc(41, -33, 6, 0, 7); ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawRig(ctx, g, pal, t) {
  const bob = Math.sin(t * 1.5) * 3;
  const grip = { x: BOAT_X + 42, y: SURFACE_Y + bob - 52 };
  const tip = rodTip(g);
  tip.y += bob;
  // rod: quadratic curve, bend grows with tension
  const bend = g.fight ? clamp(g.fight.tension / 110, 0, 1) : g.phase === 'charging' ? g.charge * 0.4 : 0.12;
  const mid = { x: (grip.x + tip.x) / 2 + 16, y: (grip.y + tip.y) / 2 - 26 + bend * 34 };
  ctx.strokeStyle = '#4a3620';
  ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 16, grip.y + 10); ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(grip.x, grip.y); ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  // reel
  ctx.fillStyle = '#2b3440';
  ctx.beginPath(); ctx.arc(grip.x + 8, grip.y + 12, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#c9d4dc';
  ctx.beginPath(); ctx.arc(grip.x + 8, grip.y + 12, 4, 0, 7); ctx.fill();

  // aim marker while idle/charging
  if (g.phase === 'idle' || g.phase === 'charging') {
    const power = g.phase === 'charging' ? clamp(g.charge * (0.72 + 0.55 * 0.42), 0.06, 1.08) : g.aim;
    const ax = castTargetX(power);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.ellipse(ax, SURFACE_Y + 4, 30, 8, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(zoneAtX(ax).name, ax, SURFACE_Y - 16);
    ctx.restore();
  }

  // line + bobber / hooked fish
  let end = null;
  if (g.phase === 'casting' || g.phase === 'waiting' || g.phase === 'bite') end = { x: g.bobber.x, y: g.bobber.y };
  if (g.phase === 'fighting' && g.fight) end = { x: g.fight.fishX - 30, y: g.fight.fishY };
  if (end) {
    const tension = g.fight ? g.fight.tension : 8;
    const sag = g.phase === 'fighting' ? clamp(60 - tension * 0.55, 2, 60) : 42;
    ctx.strokeStyle = g.fight && tension > 78 ? 'rgba(255,90,70,0.95)' : 'rgba(250,252,255,0.9)';
    ctx.lineWidth = g.fight ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
    ctx.stroke();
  }
  if (g.bobber && g.phase !== 'fighting') {
    const b = g.bobber;
    const dip = g.phase === 'bite' ? 9 : g.phase === 'waiting' ? Math.sin(t * 3.2) * 2.4 : 0;
    ctx.save();
    ctx.translate(b.x, b.y + dip);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fdfdf8';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(30,40,46,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.stroke();
    ctx.fillStyle = '#2b3440';
    ctx.fillRect(-1.4, -15, 2.8, 8);
    if (g.phase === 'bite') {
      ctx.fillStyle = '#ffd94a';
      ctx.font = '900 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -26 + Math.sin(t * 14) * 3);
    }
    ctx.restore();
  }
}
function drawHookedFish(ctx, g, t) {
  if (g.phase !== 'fighting' || !g.fight) return;
  const f = g.fight;
  const len = clamp(64 + Math.cbrt(f.weight) * 70, 84, 226);
  if (f.fishY < SURFACE_Y + 34) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(f.fishX, SURFACE_Y + 4, len * 0.58, 11, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(f.fishX, SURFACE_Y + 4, len * 0.38, 7, 0, 0, 7); ctx.stroke();
  }
  drawFish(ctx, f.species, f.fishX, f.fishY, len, -1, f.angle, { wiggle: Math.sin(t * 11) });
}

function drawForeground(ctx, g, pal, t) {
  // lily pads in the reed beds
  for (const p of ambient.pads) {
    const y = SURFACE_Y + 8 + Math.sin(t * 1.8 + p.ph) * 2;
    ctx.fillStyle = '#3e7d4a';
    ctx.beginPath(); ctx.ellipse(p.x, y, p.r, p.r * 0.3, 0, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(p.x, y); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.ellipse(p.x - p.r * 0.3, y - 2, p.r * 0.45, p.r * 0.13, 0, 0, 7); ctx.fill();
    if (p.flower) {
      ctx.fillStyle = '#f2a8c0';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(p.x + Math.cos(a) * 5, y - 5 + Math.sin(a) * 2.4, 5, 3, a, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath(); ctx.arc(p.x, y - 5, 3, 0, 7); ctx.fill();
    }
  }
  // reeds (foreground clumps left + reed beds)
  const wind = g.weather === 'breeze' ? 7 : g.weather === 'rain' ? 4 : 2.4;
  for (const r of ambient.reeds) {
    const sway = Math.sin(t * 1.6 + r.ph) * wind + r.lean;
    ctx.strokeStyle = 'rgba(46,96,58,0.92)';
    ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r.x, SURFACE_Y + 16);
    ctx.quadraticCurveTo(r.x + sway * 0.4, SURFACE_Y + 16 - r.h * 0.6, r.x + sway, SURFACE_Y + 16 - r.h);
    ctx.stroke();
    if (r.h > 86) { // cattail head
      ctx.fillStyle = '#6e4a26';
      ctx.beginPath();
      ctx.ellipse(r.x + sway, SURFACE_Y + 10 - r.h, 4, 13, sway * 0.02, 0, 7);
      ctx.fill();
    }
  }
  // dusk fireflies
  if (g.minutes > 1060) {
    ctx.save();
    for (let i = 0; i < 22; i++) {
      const fx = 120 + ((i * 173 + Math.sin(t * 0.7 + i * 2.4) * 60 + W) % 1040);
      const fy = 250 + ((i * 67) % 130) + Math.sin(t * 1.9 + i) * 12;
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 1.7));
      ctx.fillStyle = `rgba(255,240,150,${a})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
}

function drawRain(ctx, t) {
  ctx.strokeStyle = 'rgba(210,232,245,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = ((i * 97 + t * 320) % (W + 60)) - 30;
    const y = (i * 61 + t * 620) % H;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 17);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(40,56,72,0.16)';
  ctx.fillRect(0, 0, W, H);
}

function drawParticles(ctx, dt) {
  for (const p of ambient.particles) {
    p.t += dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 520 * dt;
    const a = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color + (a * 0.95) + ')';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ambient.particles = ambient.particles.filter((p) => p.t < p.life);
}

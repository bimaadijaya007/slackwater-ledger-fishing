// Procedural fish art: every species drawn from its shape, colours and pattern.
import { clamp } from './config.js';

const SHAPES = {
  slim:  { h: 0.30, tail: 0.30 },
  deep:  { h: 0.52, tail: 0.26 },
  round: { h: 0.44, tail: 0.24 },
  long:  { h: 0.26, tail: 0.22 },
  flat:  { h: 0.16, tail: 0.34 },
  eel:   { h: 0.18, tail: 0.10 },
};

// Draw a fish centred at (x,y), length px, facing dir (1 right, -1 left).
export function drawFish(ctx, sp, x, y, len, dir = 1, angle = 0, opts = {}) {
  const shape = SHAPES[sp.shape] || SHAPES.slim;
  const h = len * shape.h;
  const c = sp.colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle * dir);
  ctx.scale(dir, 1);
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  const wig = opts.wiggle ?? 0; // -1..1 tail beat

  if (sp.shape === 'eel') { drawEel(ctx, sp, len, h, wig); ctx.restore(); return; }
  if (sp.shape === 'flat') { drawFlat(ctx, sp, len, h, wig); ctx.restore(); return; }

  // tail fin
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  const tx = -len * 0.42;
  ctx.moveTo(tx, 0);
  ctx.lineTo(tx - len * shape.tail, -h * 0.62 + wig * h * 0.3);
  ctx.quadraticCurveTo(tx - len * shape.tail * 0.55, wig * h * 0.2, tx - len * shape.tail, h * 0.62 + wig * h * 0.3);
  ctx.closePath(); ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.95, len * 0.2, -h * 0.4);
  ctx.quadraticCurveTo(0, -h * 0.55, -len * 0.18, -h * 0.42);
  ctx.fill();

  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, c.body);
  grad.addColorStop(0.55, c.body);
  grad.addColorStop(1, c.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -h * 0.58, -len * 0.12, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.4, -h * 0.34, tx, 0);
  ctx.quadraticCurveTo(-len * 0.4, h * 0.34, -len * 0.12, h * 0.5);
  ctx.quadraticCurveTo(len * 0.28, h * 0.58, len * 0.5, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,34,0.35)';
  ctx.lineWidth = Math.max(1, len * 0.012);
  ctx.stroke();

  // patterns, clipped to the body
  ctx.save();
  ctx.clip();
  drawPattern(ctx, sp, len, h);
  // sheen
  const sheen = ctx.createLinearGradient(0, -h / 2, 0, h * 0.1);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-len / 2, -h / 2, len, h * 0.6);
  ctx.restore();

  // pectoral fin
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, h * 0.16);
  ctx.quadraticCurveTo(len * 0.02, h * 0.62, -len * 0.1, h * 0.52);
  ctx.quadraticCurveTo(len * 0.02, h * 0.3, len * 0.16, h * 0.16);
  ctx.fill();

  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(20,30,34,0.4)';
  ctx.lineWidth = Math.max(1, len * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  const ex = len * 0.36, ey = -h * 0.14, er = clamp(len * 0.045, 2, 7);
  ctx.fillStyle = '#fdfdf8';
  ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.fill();
  ctx.fillStyle = sp.id === 'tench' ? '#c0392b' : '#16222a';
  ctx.beginPath(); ctx.arc(ex + er * 0.25, ey, er * 0.55, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,34,0.55)';
  ctx.beginPath();
  ctx.moveTo(len * 0.5, h * 0.06);
  ctx.quadraticCurveTo(len * 0.42, h * 0.14, len * 0.36, h * 0.1);
  ctx.stroke();
  // catfish whiskers
  if (sp.id === 'catfish') {
    ctx.strokeStyle = c.mark;
    ctx.lineWidth = Math.max(1.2, len * 0.016);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.47, h * 0.1 * s);
      ctx.quadraticCurveTo(len * 0.72, h * 0.34 * s, len * 0.6, h * 0.72 * s);
      ctx.stroke();
    }
  }
  // pike teeth hint
  if (sp.id === 'pike') {
    ctx.fillStyle = '#f4f6ee';
    for (let i = 0; i < 4; i++) {
      const px = len * (0.4 + i * 0.03);
      ctx.beginPath();
      ctx.moveTo(px, h * 0.08); ctx.lineTo(px + len * 0.012, h * 0.08); ctx.lineTo(px + len * 0.006, h * 0.2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPattern(ctx, sp, len, h) {
  const c = sp.colors;
  ctx.fillStyle = c.mark;
  switch (sp.pattern) {
    case 'bars':
      ctx.globalAlpha *= 0.55;
      for (let i = 0; i < 5; i++) {
        const bx = -len * 0.34 + i * len * 0.16;
        ctx.beginPath();
        ctx.ellipse(bx, 0, len * 0.035, h * 0.55, 0.18, 0, 7);
        ctx.fill();
      }
      break;
    case 'stripe':
      ctx.globalAlpha *= 0.7;
      ctx.fillRect(-len * 0.45, -h * 0.09, len * 0.92, h * 0.18);
      break;
    case 'spots':
      ctx.globalAlpha *= 0.75;
      for (let i = 0; i < 26; i++) {
        const px = -len * 0.42 + ((i * 37) % 100) / 100 * len * 0.85;
        const py = -h * 0.38 + ((i * 53) % 100) / 100 * h * 0.7;
        ctx.beginPath(); ctx.arc(px, py, len * 0.02 + (i % 3) * len * 0.006, 0, 7); ctx.fill();
      }
      break;
    case 'patches':
      for (const [px, py, r] of [[-0.25, -0.12, 0.16], [0.05, 0.14, 0.13], [0.3, -0.16, 0.1], [-0.05, -0.3, 0.09]]) {
        ctx.beginPath();
        ctx.ellipse(len * px, h * py, len * r, h * r * 1.4, 0.4, 0, 7);
        ctx.fill();
      }
      break;
    case 'glow': {
      ctx.save();
      ctx.shadowColor = c.mark;
      ctx.shadowBlur = len * 0.09;
      ctx.fillStyle = c.mark;
      for (let i = 0; i < 7; i++) {
        const px = -len * 0.38 + i * len * 0.13;
        ctx.beginPath(); ctx.arc(px, h * 0.05, len * 0.022, 0, 7); ctx.fill();
      }
      ctx.restore();
      break;
    }
    default:
      // scale arcs
      ctx.strokeStyle = c.mark;
      ctx.globalAlpha *= 0.25;
      ctx.lineWidth = 1;
      for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.35 + i * len * 0.11 + (r % 2) * len * 0.05, -h * 0.28 + r * h * 0.28, len * 0.05, 0.3, 2.6);
        ctx.stroke();
      }
  }
}

function drawEel(ctx, sp, len, h, wig) {
  const c = sp.colors;
  ctx.strokeStyle = c.body;
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.lineWidth = h * (pass === 0 ? 1.15 : 0.8);
    ctx.strokeStyle = pass === 0 ? c.fin : c.body;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const px = len * 0.5 - t * len;
      const py = Math.sin(t * 5.2 + wig * 2) * h * 0.55 * t;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.save();
  ctx.shadowColor = c.mark; ctx.shadowBlur = len * 0.08;
  ctx.fillStyle = c.mark;
  for (let i = 0; i < 8; i++) {
    const t = 0.12 + i * 0.11;
    ctx.beginPath();
    ctx.arc(len * 0.5 - t * len, Math.sin(t * 5.2 + wig * 2) * h * 0.55 * t, len * 0.02, 0, 7);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#0e1a1a';
  ctx.beginPath(); ctx.arc(len * 0.42, -h * 0.18, clamp(len * 0.035, 2, 6), 0, 7); ctx.fill();
}

function drawFlat(ctx, sp, len, h, wig) {
  const c = sp.colors;
  const isRay = sp.id === 'ray';
  // tail
  ctx.strokeStyle = c.fin;
  ctx.lineWidth = Math.max(2, len * 0.02);
  ctx.beginPath();
  ctx.moveTo(-len * 0.3, 0);
  ctx.quadraticCurveTo(-len * 0.55, wig * h * 0.8, -len * (isRay ? 0.85 : 0.55), wig * h * 1.2);
  ctx.stroke();
  // disc / oval body with wing flap
  const flap = 1 + wig * 0.18;
  const grad = ctx.createLinearGradient(0, -h * 2, 0, h * 2);
  grad.addColorStop(0, c.body); grad.addColorStop(1, c.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.42, 0);
  ctx.quadraticCurveTo(len * 0.1, -h * 2.1 * flap, -len * 0.34, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.44, 0, -len * 0.34, h * 0.5);
  ctx.quadraticCurveTo(len * 0.1, h * 2.1 * flap, len * 0.42, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,34,0.35)';
  ctx.stroke();
  ctx.save(); ctx.clip(); drawPattern(ctx, sp, len, h * 3.4); ctx.restore();
  ctx.fillStyle = '#16222a';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.arc(len * 0.3, h * 0.42 * s, clamp(len * 0.035, 2, 6), 0, 7); ctx.fill();
  }
}

// Junk catches, drawn with the same care as the fish.
export function drawJunk(ctx, id, x, y, size, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (id === 'boot') {
    ctx.fillStyle = '#5a4632';
    ctx.beginPath();
    ctx.moveTo(-size * 0.16, -size * 0.5);
    ctx.lineTo(size * 0.14, -size * 0.5);
    ctx.lineTo(size * 0.14, size * 0.12);
    ctx.quadraticCurveTo(size * 0.52, size * 0.2, size * 0.52, size * 0.42);
    ctx.lineTo(-size * 0.16, size * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3e3020';
    ctx.fillRect(-size * 0.2, size * 0.42, size * 0.76, size * 0.12);
    ctx.fillStyle = '#6e8a4a';
    ctx.beginPath(); ctx.ellipse(size * 0.3, size * 0.3, size * 0.16, size * 0.08, 0.4, 0, 7); ctx.fill();
  } else if (id === 'can') {
    ctx.fillStyle = '#9aa4a8';
    ctx.beginPath(); ctx.roundRect(-size * 0.24, -size * 0.36, size * 0.48, size * 0.72, size * 0.06); ctx.fill();
    ctx.fillStyle = '#b85c38';
    ctx.fillRect(-size * 0.24, -size * 0.1, size * 0.48, size * 0.3);
    ctx.fillStyle = 'rgba(90,60,40,0.6)';
    ctx.beginPath(); ctx.ellipse(size * 0.08, size * 0.24, size * 0.14, size * 0.1, 0.3, 0, 7); ctx.fill();
  } else { // bottle
    ctx.fillStyle = 'rgba(90,160,140,0.75)';
    ctx.beginPath();
    ctx.moveTo(-size * 0.07, -size * 0.52);
    ctx.lineTo(size * 0.07, -size * 0.52);
    ctx.lineTo(size * 0.07, -size * 0.2);
    ctx.quadraticCurveTo(size * 0.24, -size * 0.05, size * 0.24, size * 0.3);
    ctx.quadraticCurveTo(size * 0.24, size * 0.5, 0, size * 0.5);
    ctx.quadraticCurveTo(-size * 0.24, size * 0.5, -size * 0.24, size * 0.3);
    ctx.quadraticCurveTo(-size * 0.24, -size * 0.05, -size * 0.07, -size * 0.2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2e8ce';
    ctx.fillRect(-size * 0.1, -size * 0.02, size * 0.2, size * 0.34);
    ctx.fillStyle = '#a87f4a';
    ctx.fillRect(-size * 0.08, -size * 0.62, size * 0.16, size * 0.12);
  }
  ctx.restore();
}

export function rarityStars(r) { return '★'.repeat(r) + '☆'.repeat(5 - r); }

// WebAudio synth: every sound generated, no files. Gentle water/bird ambience,
// cast whoosh, splash, bite plip, reel clicks, snap, catch chime, coins.
let ctx = null;
let master = null;
let muted = false;
let ambienceStarted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startAmbience();
  } catch { ctx = null; }
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
function tone(freq, dur, { type = 'sine', gain = 0.16, slide = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noise(dur, { gain = 0.14, freq = 900, q = 0.8, delay = 0, slideTo = null } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0);
}
function startAmbience() {
  if (!ctx || ambienceStarted) return;
  ambienceStarted = true;
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; data[i] = last * 2.4; }
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 520;
  const g = ctx.createGain(); g.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain); lfoGain.connect(g.gain);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(); lfo.start();
  const chirp = () => {
    if (!muted && Math.random() < 0.75) {
      const base = 2100 + Math.random() * 1400;
      tone(base, 0.14, { gain: 0.028, slide: base * 1.35 });
      tone(base * 1.1, 0.11, { gain: 0.022, slide: base * 0.85, delay: 0.17 });
    }
    setTimeout(chirp, 2600 + Math.random() * 5200);
  };
  setTimeout(chirp, 1800);
}

export function playEvent(ev) {
  if (!ctx) return;
  switch (ev.type) {
    case 'cast': noise(0.34, { gain: 0.1, freq: 600, slideTo: 1900, q: 1.6 }); break;
    case 'splash': noise(0.3, { gain: 0.16, freq: 1100, slideTo: 420 }); tone(220, 0.16, { gain: 0.05, slide: 90 }); break;
    case 'nibble': tone(640, 0.07, { gain: 0.05, slide: 420 }); break;
    case 'bite': tone(880, 0.1, { type: 'triangle', gain: 0.14, slide: 1320 }); tone(1320, 0.14, { type: 'triangle', gain: 0.12, delay: 0.09 }); break;
    case 'hook': tone(392, 0.12, { type: 'triangle', gain: 0.14 }); tone(587, 0.16, { type: 'triangle', gain: 0.14, delay: 0.08 }); break;
    case 'leap': noise(0.36, { gain: 0.13, freq: 900, slideTo: 380 }); break;
    case 'snap': noise(0.12, { gain: 0.22, freq: 2600, q: 2.4 }); tone(1400, 0.24, { gain: 0.1, slide: 300 }); break;
    case 'escape': case 'missed': case 'spook': tone(330, 0.3, { gain: 0.09, slide: 196 }); break;
    case 'catch': {
      const notes = ev.perfect ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
      notes.forEach((n, i) => tone(n, 0.34, { type: 'triangle', gain: 0.13, delay: i * 0.09 }));
      break;
    }
    case 'junk': tone(196, 0.28, { type: 'triangle', gain: 0.1, slide: 147 }); break;
    case 'coins': case 'order':
      [988, 1319, 1568].forEach((n, i) => tone(n, 0.2, { type: 'square', gain: 0.045, delay: i * 0.06 }));
      break;
    case 'buy': tone(784, 0.14, { type: 'triangle', gain: 0.11 }); tone(1047, 0.2, { type: 'triangle', gain: 0.11, delay: 0.08 }); break;
    case 'deny': tone(160, 0.18, { type: 'square', gain: 0.06 }); break;
    case 'dayend': [392, 330, 262].forEach((n, i) => tone(n, 0.5, { type: 'triangle', gain: 0.1, delay: i * 0.22 })); break;
    case 'weather': if (ev.weather === 'rain') noise(1.4, { gain: 0.07, freq: 1600, q: 0.4 }); break;
  }
}
export function reelClick() { tone(1500 + Math.random() * 500, 0.03, { type: 'square', gain: 0.018 }); }

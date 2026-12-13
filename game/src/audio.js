// Synthesised WebAudio sound: no files, no network. A soft night pad under
// footsteps, shard chimes, the gate unlocking and the escape fanfare.
// Everything is created lazily on the first user gesture.

let ctx = null;
let master = null;
let muted = false;
let padNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  startPad();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', gain = 0.15, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.08, freq = 800, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// A slow two-oscillator night pad, very quiet, with a gentle filter swell.
function startPad() {
  const g = ctx.createGain();
  g.gain.value = 0.028;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 180;
  lfo.connect(lfoGain).connect(filter.frequency);
  const a = ctx.createOscillator(); a.type = 'triangle'; a.frequency.value = 110;
  const b = ctx.createOscillator(); b.type = 'sine'; b.frequency.value = 164.8;
  const c = ctx.createOscillator(); c.type = 'sine'; c.frequency.value = 220;
  a.connect(filter); b.connect(filter); c.connect(filter);
  filter.connect(g).connect(master);
  a.start(); b.start(); c.start(); lfo.start();
  padNodes = { a, b, c, lfo };
}

export const sfx = {
  step() { noise(0.07, { gain: 0.045, freq: 420 + Math.random() * 160 }); },
  bump() { tone(90, 0.12, { type: 'triangle', gain: 0.1, slide: -30 }); },
  shard(n) {
    const base = 660 * Math.pow(1.122, n);
    tone(base, 0.5, { gain: 0.16 });
    tone(base * 1.5, 0.65, { gain: 0.1, delay: 0.07 });
    tone(base * 2, 0.8, { gain: 0.06, delay: 0.14 });
  },
  unlock() {
    noise(0.5, { gain: 0.1, freq: 240 });
    [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.7, { type: 'triangle', gain: 0.13, delay: i * 0.11 }));
  },
  hint() { tone(880, 0.35, { gain: 0.08 }); tone(1174.7, 0.45, { gain: 0.06, delay: 0.09 }); },
  click() { tone(520, 0.08, { type: 'triangle', gain: 0.08 }); },
  win() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      tone(f, 0.9, { type: 'triangle', gain: 0.14, delay: i * 0.13 }));
    noise(1.1, { gain: 0.05, freq: 3200, delay: 0.2 });
  },
  locked() { tone(196, 0.25, { type: 'square', gain: 0.05 }); tone(185, 0.35, { type: 'square', gain: 0.05, delay: 0.12 }); },
};

// audio.js — every sound is synthesized with WebAudio: gear chimes, repair
// clanks, dialog blips and a soft savanna wind. No files, no network. M mutes.

let ctx = null, master = null, muted = false, windGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // Gentle wind: filtered noise, slowly breathing.
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    windGain = ctx.createGain(); windGain.gain.value = 0.035;
    src.connect(filt).connect(windGain).connect(master); src.start();
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.frequency.value = 0.07; lfoG.gain.value = 0.018;
    lfo.connect(lfoG).connect(windGain.gain); lfo.start();
  } catch { /* silence is fine */ }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, t0, dur, type = 'sine', vol = 0.2, slideTo = null) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime + t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + t0 + dur);
  g.gain.setValueAtTime(0, ctx.currentTime + t0);
  g.gain.linearRampToValueAtTime(vol, ctx.currentTime + t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t0 + dur);
  o.connect(g).connect(master);
  o.start(ctx.currentTime + t0); o.stop(ctx.currentTime + t0 + dur + 0.05);
}

export const sfx = {
  gear() { [880, 1174, 1568].forEach((f, i) => tone(f, i * 0.07, 0.35, 'triangle', 0.22)); },
  blip() { tone(520 + Math.random() * 120, 0, 0.09, 'square', 0.05); },
  mount() { tone(300, 0, 0.18, 'triangle', 0.16, 520); tone(780, 0.12, 0.14, 'sine', 0.1); },
  ring() { tone(1046, 0, 0.25, 'sine', 0.2); tone(1568, 0.08, 0.3, 'sine', 0.14); },
  denied() { tone(196, 0, 0.22, 'sawtooth', 0.07, 147); },
  wake() { // clanks, a rising chord, and one great brass breath
    [0, 0.16, 0.34].forEach(t => { tone(180, t, 0.3, 'square', 0.10, 90); tone(1244, t, 0.18, 'triangle', 0.08); });
    [392, 523, 659, 784].forEach((f, i) => tone(f, 0.55 + i * 0.14, 1.1, 'triangle', 0.18));
    tone(98, 0.55, 1.6, 'sine', 0.28, 196);
  },
  fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i * 0.16, 0.6, 'triangle', 0.2)); },
  step() { tone(90 + Math.random() * 30, 0, 0.06, 'sine', 0.03); },
};

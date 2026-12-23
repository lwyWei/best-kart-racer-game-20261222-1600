// sound-synth.js — every sound is synthesized with WebAudio: engine hum,
// countdown beeps, item pickup chime, boost whoosh, spin wobble, finish fanfare.

let ctx = null;
let engineOsc = null;
let engineGain = null;

export function initSound() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}

export function engineSound(speed, racing) {
  if (!ctx || !engineOsc) return;
  engineOsc.frequency.value = 55 + Math.abs(speed) * 0.42;
  engineGain.gain.value = racing ? 0.028 : 0;
}

function tone(freq, dur, type = 'square', vol = 0.08, when = 0, slideTo = null) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const soundCountdown = (go) => tone(go ? 880 : 440, go ? 0.5 : 0.18, 'square', 0.1);
export const soundPickup = () => { tone(784, 0.12); tone(1175, 0.18, 'square', 0.08, 0.09); };
export const soundBoost = () => tone(220, 0.45, 'sawtooth', 0.07, 0, 980);
export const soundSpin = () => tone(620, 0.6, 'triangle', 0.1, 0, 140);
export const soundShield = () => tone(520, 0.3, 'sine', 0.1, 0, 1040);
export const soundStorm = () => { tone(1400, 0.25, 'sawtooth', 0.06, 0, 300); tone(90, 0.5, 'triangle', 0.12, 0.05); };
export const soundLap = () => { tone(659, 0.14); tone(988, 0.22, 'square', 0.08, 0.12); };
export const soundFinish = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'square', 0.09, i * 0.16));

// Procedural WebAudio: engine hum follows throttle, wind follows speed,
// chimes for rings, a splash for touchdown, an alarm as the crate warms.
// No audio files, starts only after the first user gesture.

let ctx = null;
let engineOsc = null;
let engineGain = null;
let windGain = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  engineOsc = ctx.createOscillator();
  engineOsc.type = "sawtooth";
  engineOsc.frequency.value = 62;
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = "lowpass";
  engineFilter.frequency.value = 420;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
  engineOsc.start();

  const noiseLen = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;
  const wind = ctx.createBufferSource();
  wind.buffer = buffer;
  wind.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.frequency.value = 700;
  windGain = ctx.createGain();
  windGain.gain.value = 0;
  wind.connect(windFilter).connect(windGain).connect(ctx.destination);
  wind.start();
}

export function setEngine(throttle, speed, flying) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(52 + throttle * 74, t, 0.12);
  engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.045 : 0, t, 0.15);
  windGain.gain.setTargetAtTime(flying ? Math.min(0.05, speed / 5200) : 0, t, 0.2);
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  const t = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function chimeRing() { tone(880, 0.28, "sine", 0.11); tone(1318, 0.34, "sine", 0.08); }
export function chimeDrop() { tone(523, 0.2, "triangle", 0.12, 784); }
export function thud() { tone(88, 0.4, "sine", 0.2, 44); }
export function splash() { tone(320, 0.55, "triangle", 0.1, 90); }
export function alarm() { tone(1174, 0.16, "square", 0.035); }
export function fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.42, "triangle", 0.11), i * 130)); }

export function toggleMute() {
  muted = !muted;
  if (ctx && muted) { engineGain.gain.value = 0; windGain.gain.value = 0; }
  return muted;
}
export function isMuted() { return muted; }

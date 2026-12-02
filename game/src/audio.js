// All sound is synthesised with the Web Audio API — no audio files, no
// network. Engine hum follows speed, skids hiss, the countdown beeps, and
// the finish plays a short fanfare. M mutes. Everything is guarded, so a
// browser without audio (or a headless run) simply stays silent.

export function createAudio() {
  return {
    ctx: null,
    master: null,
    engineOsc: null,
    engineGain: null,
    engineFilter: null,
    skidGain: null,
    muted: false,
    started: false,
  };
}

function ensure(audio) {
  if (audio.started) return audio.ctx !== null;
  audio.started = true;
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return false;
    const ctx = new Ctx();
    audio.ctx = ctx;
    audio.master = ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(ctx.destination);
    // Engine: a sawtooth through a low-pass, pitched by speed.
    audio.engineOsc = ctx.createOscillator();
    audio.engineOsc.type = 'sawtooth';
    audio.engineOsc.frequency.value = 60;
    audio.engineFilter = ctx.createBiquadFilter();
    audio.engineFilter.type = 'lowpass';
    audio.engineFilter.frequency.value = 400;
    audio.engineGain = ctx.createGain();
    audio.engineGain.gain.value = 0;
    audio.engineOsc.connect(audio.engineFilter);
    audio.engineFilter.connect(audio.engineGain);
    audio.engineGain.connect(audio.master);
    audio.engineOsc.start();
    // Skid: looped noise through a band-pass.
    const len = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 900;
    band.Q.value = 0.8;
    audio.skidGain = ctx.createGain();
    audio.skidGain.gain.value = 0;
    noise.connect(band);
    band.connect(audio.skidGain);
    audio.skidGain.connect(audio.master);
    noise.start();
    return true;
  } catch {
    audio.ctx = null;
    return false;
  }
}

export function resumeAudio(audio) {
  if (ensure(audio) && audio.ctx.state === 'suspended') audio.ctx.resume();
}

export function setEngine(audio, speed01, racing) {
  if (!audio.ctx || audio.muted) {
    if (audio.engineGain) audio.engineGain.gain.value = 0;
    if (audio.skidGain) audio.skidGain.gain.value = 0;
    return;
  }
  const t = audio.ctx.currentTime;
  audio.engineGain.gain.setTargetAtTime(racing ? 0.05 + speed01 * 0.06 : 0.0, t, 0.05);
  audio.engineOsc.frequency.setTargetAtTime(55 + speed01 * 165, t, 0.05);
  audio.engineFilter.frequency.setTargetAtTime(350 + speed01 * 1400, t, 0.05);
}

export function setSkid(audio, on) {
  if (!audio.ctx) return;
  audio.skidGain.gain.setTargetAtTime(audio.muted || !on ? 0 : 0.09, audio.ctx.currentTime, 0.03);
}

function beep(audio, freq, when, dur, vol) {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, ctx.currentTime + when);
  gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + when + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(ctx.currentTime + when);
  osc.stop(ctx.currentTime + when + dur + 0.05);
}

export function beepCount(audio) {
  beep(audio, 440, 0, 0.12, 0.25);
}

export function beepGo(audio) {
  beep(audio, 880, 0, 0.3, 0.3);
}

export function fanfare(audio) {
  if (!ensure(audio)) return;
  [523, 659, 784, 1046].forEach((freq, i) => beep(audio, freq, i * 0.13, 0.35, 0.28));
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}

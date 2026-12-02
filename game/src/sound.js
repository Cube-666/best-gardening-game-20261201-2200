// Tiny WebAudio sounds, made on the fly — no audio files, no network.
// Every sound is a short oscillator blip, so the game stays silent until the
// player first clicks (browsers require a gesture before audio starts).
let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type, gain, when = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ac.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(ac.currentTime + when);
    osc.stop(ac.currentTime + when + dur + 0.02);
  } catch {
    // Sound is garnish; a failed blip never breaks the game.
  }
}

export function soundPlant() {
  blip(220, 0.12, 'triangle', 0.12);
  blip(330, 0.14, 'triangle', 0.1, 0.07);
}

export function soundWater() {
  blip(520, 0.1, 'sine', 0.09);
  blip(660, 0.12, 'sine', 0.08, 0.08);
  blip(780, 0.14, 'sine', 0.06, 0.16);
}

export function soundHarvest() {
  blip(523, 0.1, 'triangle', 0.12);
  blip(659, 0.1, 'triangle', 0.12, 0.08);
  blip(784, 0.18, 'triangle', 0.12, 0.16);
}

export function soundCoin() {
  blip(988, 0.09, 'sine', 0.1);
  blip(1319, 0.16, 'sine', 0.09, 0.07);
}

export function soundError() {
  blip(160, 0.16, 'square', 0.06);
}

export function soundDay() {
  blip(392, 0.12, 'triangle', 0.1);
  blip(523, 0.12, 'triangle', 0.1, 0.1);
  blip(659, 0.2, 'triangle', 0.1, 0.2);
}

// All sound is a few WebAudio oscillator blips, made up on the spot: no
// audio files, no network. The context only starts after the player's first
// key or click, as browsers require.
let ctx = null;
let master = null;

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

/** The player did something: unlock audio from that gesture. */
export function unlockAudio() {
  ensure();
}

function tone(freq, dur, type, slideTo, when = 0) {
  const ac = ensure();
  if (!ac || !master) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(1, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playChop() {
  tone(190, 0.09, 'square', 90);
  tone(95, 0.07, 'triangle', 60, 0.02);
}

export function playPickup() {
  tone(660, 0.09, 'sine', 880);
}

export function playBuild() {
  tone(220, 0.1, 'triangle', 330);
  tone(330, 0.12, 'triangle', 440, 0.09);
}

export function playSwing() {
  tone(320, 0.12, 'sawtooth', 140);
}

export function playHurt() {
  tone(160, 0.22, 'sawtooth', 55);
}

export function playGrowl() {
  tone(85, 0.5, 'sawtooth', 55);
  tone(70, 0.4, 'square', 48, 0.08);
}

export function playEat() {
  tone(520, 0.08, 'sine', 700);
  tone(700, 0.1, 'sine', 940, 0.08);
}

export function playFire() {
  tone(440, 0.14, 'triangle', 660);
}

export function playDawn() {
  tone(392, 0.25, 'sine');
  tone(523, 0.3, 'sine', null, 0.18);
  tone(659, 0.4, 'sine', null, 0.36);
}

export function playGameOver() {
  tone(220, 0.4, 'triangle', 110);
  tone(165, 0.5, 'triangle', 82, 0.3);
}

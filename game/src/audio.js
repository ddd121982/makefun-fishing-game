// Golden Hour Angler — sounds. Every sound is synthesised live with the
// Web Audio API: no audio files, no network. Created lazily on first use so
// a headless screenshot run never needs an audio device.

let ctx = null;
let muted = false;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone({ freq = 440, freqEnd = null, dur = 0.15, type = 'sine', gain = 0.12, delay = 0 }) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') void ac.resume();
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Audio is decoration; never let it break the game.
  }
}

function noise({ dur = 0.2, gain = 0.1, freq = 1200, delay = 0 }) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') void ac.resume();
    const t0 = ac.currentTime + delay;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start(t0);
  } catch {
    // Ignore audio failures.
  }
}

export const sfx = {
  cast() {
    noise({ dur: 0.18, gain: 0.08, freq: 900 });
    tone({ freq: 300, freqEnd: 520, dur: 0.16, type: 'sine', gain: 0.05 });
  },
  splash() {
    noise({ dur: 0.28, gain: 0.14, freq: 1400 });
  },
  nibble() {
    tone({ freq: 620, dur: 0.07, type: 'triangle', gain: 0.06 });
  },
  bite() {
    tone({ freq: 880, dur: 0.1, type: 'triangle', gain: 0.14 });
    tone({ freq: 1318, dur: 0.14, type: 'triangle', gain: 0.12, delay: 0.09 });
  },
  hook() {
    tone({ freq: 520, freqEnd: 780, dur: 0.12, type: 'square', gain: 0.05 });
  },
  reelTick() {
    tone({ freq: 1900, dur: 0.02, type: 'square', gain: 0.02 });
  },
  snap() {
    noise({ dur: 0.12, gain: 0.16, freq: 3200 });
    tone({ freq: 220, freqEnd: 60, dur: 0.25, type: 'sawtooth', gain: 0.08 });
  },
  escape() {
    tone({ freq: 420, freqEnd: 180, dur: 0.4, type: 'sine', gain: 0.09 });
  },
  catch() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.11, delay: i * 0.11 }));
    noise({ dur: 0.3, gain: 0.05, freq: 2000, delay: 0.1 });
  },
  legendary() {
    const notes = [523, 659, 784, 1046, 1318, 1568];
    notes.forEach((f, i) => tone({ freq: f, dur: 0.26, type: 'triangle', gain: 0.11, delay: i * 0.12 }));
  },
  buy() {
    tone({ freq: 980, dur: 0.08, type: 'triangle', gain: 0.1 });
    tone({ freq: 1479, dur: 0.12, type: 'triangle', gain: 0.1, delay: 0.08 });
  },
  denied() {
    tone({ freq: 220, dur: 0.14, type: 'square', gain: 0.06 });
  },
  click() {
    tone({ freq: 700, dur: 0.05, type: 'triangle', gain: 0.06 });
  },
  dayEnd() {
    const notes = [392, 494, 587, 784];
    notes.forEach((f, i) => tone({ freq: f, dur: 0.3, type: 'sine', gain: 0.09, delay: i * 0.16 }));
  },
};

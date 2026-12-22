// Small, local Web Audio foley. No samples or audio context until a gesture.
window.filmCamera = (() => {
  'use strict';
  let context, output, last = -1;
  let enabled = true;
  try { enabled = localStorage.getItem('film-sound') !== 'off'; } catch {}
  const clips = new Map();

  function unlock() {
    if (!enabled) return;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        context = new Audio();
        output = context.createGain();
        output.gain.value = 0.42;
        output.connect(context.destination);
      }
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch { /* Audio is optional. */ }
  }

  function makeClip(kind) {
    const rate = context.sampleRate;
    const full = kind === 'eject';
    const buffer = context.createBuffer(1, Math.ceil(rate * (full ? 0.86 : 0.24)), rate);
    const data = buffer.getChannelData(0);
    const tau = 2 * Math.PI;

    // A metallic impact has a short noisy attack and a lower, damped body.
    function strike(start, hz, amplitude, decay) {
      let low = 0;
      for (let i = Math.floor(rate * start), t = 0; i < data.length && t < decay * 7; i++, t += 1 / rate) {
        const noise = Math.random() * 2 - 1;
        low += 0.36 * (noise - low);
        const phase = tau * hz * t;
        const body = Math.sin(phase) * 0.43 + Math.sin(phase * 2.41) * 0.2;
        data[i] += amplitude * Math.exp(-t / decay) *
          (body + low + (noise - low) * Math.exp(-240 * t));
      }
    }

    if (kind === 'tick') {
      strike(0, 1120, 0.14, 0.004);
      strike(0.014, 560, 0.08, 0.006);
    } else {
      strike(0, 1260, 0.27, 0.006);
      strike(0.009, 304, 0.4, 0.019);
      strike(0.044, 1750, 0.14, 0.005);
      strike(0.078, 481, 0.31, 0.016);
      strike(0.09, 235, 0.17, 0.02);
    }
    if (full) {
      // Roller spin-up, gear chatter, paper hiss and the latch falling back.
      let phase = 0, low = 0, high = 0;
      for (let i = 0; i < rate * 0.61; i++) {
        const t = i / rate;
        const envelope = Math.min(1, t * 10, (0.61 - t) * 10);
        phase += tau * (64 + 84 * envelope + 12 * t + 2 * Math.sin(36 * t) + 1.4 * Math.sin(76 * t)) / rate;
        low += 0.44 * (Math.random() * 2 - 1 - low);
        high += 0.08 * (low - high);
        const friction = (low - high) * (0.102 + 0.028 * Math.sin(phase));
        const gear = 0.036 * Math.sin(phase * 6) + 0.014 * Math.sin(phase * 11) +
          0.018 * Math.sin(phase * 2.01) + 0.009 * Math.sin(phase * 19);
        data[i + Math.floor(rate * 0.124)] += (friction + gear) * envelope;
      }
      for (let j = 0; j < 17; j++) strike(.15 + j * .033, 870 + j * 8, .026, .004);
      strike(0.738, 540, 0.14, 0.011);
      strike(0.758, 210, 0.13, 0.017);
    }
    return buffer;
  }

  function play(kind) {
    if (!enabled || !context || !output) return;
    const now = context.currentTime;
    if (now - last < (kind === 'tick' ? 0.12 : 0.075)) return;
    last = now;
    if (!clips.has(kind)) clips.set(kind, makeClip(kind));
    const source = context.createBufferSource();
    source.buffer = clips.get(kind);
    source.playbackRate.value = 0.96 + Math.random() * 0.08;
    source.connect(output);
    source.start();
  }

  return {
    get enabled() { return enabled; },
    unlock, play,
    toggle() {
      enabled = !enabled;
      try { localStorage.setItem('film-sound', enabled ? 'on' : 'off'); } catch {}
      unlock();
      if (output) output.gain.setTargetAtTime(enabled ? 0.42 : 0, context.currentTime, 0.008);
      if (enabled) play('shutter');
    }
  };
})();

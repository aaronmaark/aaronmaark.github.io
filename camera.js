// Original Web Audio sounds for the 35mm viewer. Build each small sample once.
window.filmCamera = (() => {
  'use strict';
  const tau = 2 * Math.PI;
  const rand = (a, b) => a + Math.random() * (b - a);
  const rate = 24000;
  const clips = new Map();
  let context, bus, enabled = true, visible = false, pending, phraseTimer, sleepTimer;
  let onChange = () => {};
  try { enabled = localStorage.getItem('film-sound') !== 'off'; } catch {}

  // Impact timing, resonant frequency, strength, decay. Different curtains,
  // springs, mirror returns and body resonances give each camera its own rhythm.
  const shutters = [
    // Leaf shutter
    [[0, 1860, .25, .004], [.009, 810, .35, .009], [.037, 1210, .2, .006], [.041, 385, .21, .014]],
    // SLR, with mirror slap
    [[0, 1030, .22, .006], [.008, 225, .45, .023], [.025, 660, .23, .01],
     [.129, 1320, .22, .007], [.151, 315, .37, .019], [.171, 174, .18, .02]],
    // Rangefinder
    [[0, 920, .2, .005], [.012, 364, .28, .008], [.034, 611, .23, .01], [.048, 247, .22, .014]],
    // Instant camera
    [[0, 1420, .24, .006], [.011, 302, .39, .019], [.044, 1680, .15, .005],
     [.078, 480, .34, .016], [.09, 233, .2, .019], [.151, 930, .1, .007]]
  ];

  function strike(data, start, hz, amplitude, decay) {
    let low = 0;
    const offset = Math.round(start * rate);
    const end = Math.min(data.length, offset + Math.ceil(rate * decay * 7));
    for (let i = offset; i < end; i++) {
      const t = (i - offset) / rate;
      const noise = rand(-1, 1);
      low += .53 * (noise - low);
      const phase = tau * hz * t;
      const body = Math.sin(phase) * .42 + Math.sin(phase * 2.41) * .18;
      data[i] += amplitude * Math.exp(-t / decay) *
        (body + low * .78 + (noise - low) * Math.exp(-240 * t));
    }
  }

  function mechanism(kind, variant) {
    const rewind = kind === 'rewind';
    const instant = kind === 'shutter' && variant === 3;
    const length = rewind ? 1.18 : instant ? .62 : .32;
    const buffer = context.createBuffer(1, Math.ceil(rate * length), rate);
    const data = buffer.getChannelData(0);
    if (kind === 'shutter') {
      for (const hit of shutters[variant]) strike(data, ...hit);
      if (instant) {
        // A short, lower-pitched roller after the instant shutter releases.
        let phase = 0, noise = 0;
        for (let i = 0; i < rate * .4; i++) {
          const t = i / rate;
          const spin = Math.min(1, t / .065, (.4 - t) / .08);
          phase += tau * (58 + 75 * spin + 4 * Math.sin(48*t)) / rate;
          noise += .46 * (rand(-1, 1) - noise);
          const buzz = .028 * Math.sin(3 * phase) + .014 * Math.sin(7 * phase);
          data[i + Math.round(rate * .12)] += spin * (buzz + noise * .072);
        }
        strike(data, .53, 350, .16, .013);
      }
    } else if (kind === 'tick') {
      strike(data, 0, 1110 + variant * 240, .135, .004);
      strike(data, .008 + .005 * variant, 670 - variant * 130, .09, .007);
    } else if (kind === 'paper') {
      // Short brush of paper and the little catch when the print seats.
      let low = 0, high = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / rate;
        low += .28 * (rand(-1, 1) - low);
        high += .076 * (low - high);
        data[i] = (low - high) * .14 * Math.sin(Math.PI * i / data.length) ** 3;
      }
      strike(data, .226, 310, .145, .014);
      strike(data, .237, 890, .085, .006);
    } else if (rewind) {
      // The sprocket clicks track shaft rotation, including the run-down.
      strike(data, 0, 412, .34, .016);
      strike(data, .039, 1360, .23, .007);
      let phase = 0, nextTooth = 0, low = 0, high = 0;
      for (let i = 0; i < rate * .95; i++) {
        const t = i / rate;
        const speed = Math.min(1, t / .14, (.95 - t) / .15);
        const amp = Math.min(1, t / .065, (.95 - t) / .08);
        const hz = 78 + 85 * speed + 22 * t + 2.4 * Math.sin(37*t) + 1.4 * Math.sin(74*t);
        phase += tau * hz / rate;
        low += .63 * (rand(-1, 1) - low);
        high += .17 * (low - high);
        const gear = .018 * Math.sin(phase * 6) + .011 * Math.sin(phase * 11)
          + .012 * Math.sin(phase * 2.01) + .012 * Math.sin(phase * 19);
        const hiss = (low - high) * (.197 + .042 * Math.sin(phase));
        data[i + Math.round(rate * .055)] += amp * (hiss + gear);
        if (phase > nextTooth) {
          strike(data, t + .055, rand(850, 1250), rand(.048, .086), .004);
          nextTooth += tau * 5.2;
        }
      }
      strike(data, 1.003, 680, .2, .008);
      strike(data, 1.034, 205, .29, .018);
    }
    return buffer;
  }

  // A slow, slightly detuned bloom underneath a rounded, felt-like note.
  // The stereo taps decay into silence so the gaps between phrases stay quiet.
  function tone(pad) {
    const sr = 16000;
    const length = sr * (pad ? 8 : 5);
    const buffer = context.createBuffer(2, length, sr);
    const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
    const pitch = pad ? 196 : 392;
    let phase = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      phase += tau * pitch / sr * (1 + .0008 * Math.sin(3.3 * t) + .00037 * Math.cos(9.4 * t));
      const edge = Math.min(1, (length - i) / (sr * .75));
      const envelope = pad ? (1 - Math.exp(-1.6*t)) * Math.exp(-.29*t)
                           : (1 - Math.exp(-94*t)) * (.56*Math.exp(-3.1*t) + .44*Math.exp(-.73*t));
      const overtone = pad
        ? .19 * Math.sin(phase * 2.001) + .23 * Math.sin(phase * 1.5) + .16 * Math.sin(phase * .5)
        : .41 * Math.sin(2.003 * phase) * Math.exp(-1.9*t) +
          .19 * Math.sin(3.013 * phase) * Math.exp(-3.6*t) +
          .145 * Math.sin(5.042 * phase) * Math.exp(-9.4*t);
      const body = .68 * Math.sin(phase) + overtone;
      const amp = envelope * edge;
      left[i] = amp * (body + .29 * Math.sin(phase * .9981));
      right[i] = amp * (body + .29 * Math.sin(phase * 1.0016));
      if (i >= 907) left[i] += edge * .14 * right[i - 907];
      if (i >= 1231) right[i] += edge * .16 * left[i - 1231];
      if (i >= 2827) left[i] += edge * .32 * right[i - 2827];
      if (i >= 4091) right[i] += edge * .28 * left[i - 4091];
    }
    return buffer;
  }

  const voices = new Set();
  const last = new Map();
  const previous = new Map();
  function sample(kind, count = 1) {
    // Draw from the other profiles so even two adjacent shots sound different.
    let variant = Math.floor(Math.random() * count);
    if (count > 1 && variant === previous.get(kind)) {
      variant = (variant + 1 + Math.floor(Math.random() * (count - 1))) % count;
    }
    previous.set(kind, variant);
    const key = kind + variant;
    if (!clips.has(key)) {
      const musical = kind === 'pad' || kind === 'note';
      clips.set(key, musical ? tone(kind === 'pad') : mechanism(kind, variant));
    }
    return clips.get(key);
  }

  function sound(buffer, volume, speed, offset = 0, kind = 'ambient') {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(bus);
    const voice = { source, gain, kind };
    voices.add(voice);
    source.onended = () => {
      voices.delete(voice);
      source.disconnect();
      gain.disconnect();
    };
    source.start(context.currentTime + offset);
  }

  function stopMotor() {
    if (pending?.kind === 'rewind') pending = null;
    for (const voice of voices) {
      if (voice.kind !== 'rewind') continue;
      const now = context.currentTime;
      voice.gain.gain.setTargetAtTime(0, now, .017);
      voice.source.stop(now + .09);
    }
  }

  // Bass, then [delay, note] in semitones from G3 and G4 respectively.
  const phrases = [
    [0, [1.65, 7], [2.52, 2], [4.28, -1]],
    [-5, [.84, 2], [2.65, 7]],
    [-3, [1.13, 4], [1.87, 7], [4.06, 11]],
    [0, [1.45, 9], [3.57, 7]],
    [2, [.72, 4], [2.08, 2], [2.91, -3]],
    [-5, [1.81, 2], [3.53, -1]]
  ];
  let phrase = 0;
  function ambient() {
    if (!bus) return;
    const [root, ...notes] = phrases[phrase];
    phrase = (phrase + 1) % phrases.length;
    sound(sample('pad'), .082, 2 ** (root / 12));
    for (const [delay, pitch] of notes) {
      sound(sample('note'), rand(.05, .075), 2 ** (pitch / 12), delay + rand(-.08, .08));
    }
    phraseTimer = setTimeout(ambient, rand(7600, 10200));
  }

  function play(kind) {
    if (!visible || !enabled || !context) return;
    if (!bus) {
      // A gesture may land just before the device finishes resuming audio.
      pending = { kind, at: performance.now() };
      return;
    }
    const now = context.currentTime;
    const quiet = kind === 'tick';
    const lastShot = last.get('shutter') ?? -Infinity;
    if (kind === 'rewind') {
      stopMotor();
      sound(sample('rewind'), .88, rand(.95, 1.04), 0, 'rewind');
    } else if (kind === 'paper') {
      if (now - (last.get('paper') ?? -Infinity) < .16) return;
      last.set('paper', now);
      sound(sample('paper'), .74, rand(.88, 1.12));
    } else if (quiet || now - lastShot < .25) {
      if (now - (last.get('tick') ?? -Infinity) < .135 || now - lastShot < .11) return;
      last.set('tick', now);
      sound(sample('tick', 3), .8, rand(.89, 1.13));
    } else {
      last.set('shutter', now);
      sound(sample('shutter', shutters.length), rand(.84, 1), rand(.94, 1.06));
      if (kind === 'eject') sound(sample('paper'), .94, rand(.88, 1.1), .11);
    }
  }

  function stop() {
    clearTimeout(phraseTimer);
    pending = null;
    last.clear();
    if (bus) {
      const now = context.currentTime;
      bus.gain.setTargetAtTime(0, now, .012);
      for (const voice of voices) voice.source.stop(now + .065);
      voices.clear();
      bus = null;
    }
    // Let the fade finish before releasing the device. Keep the sample cache.
    clearTimeout(sleepTimer);
    if (context?.state === 'running') {
      sleepTimer = setTimeout(() => {
        if (!bus && context.state === 'running') context.suspend().catch(() => {});
      }, 100);
    }
  }

  function sync() {
    if (!visible || !enabled || context?.state !== 'running') {
      stop();
    } else if (!bus) {
      clearTimeout(sleepTimer);
      bus = context.createGain();
      bus.gain.value = .42;
      bus.connect(context.destination);
      if (pending && performance.now() - pending.at < 350) play(pending.kind);
      pending = null;
      phraseTimer = setTimeout(ambient, 840);
    }
    onChange();
  }

  function unlock() {
    if (!enabled || !visible || bus) return;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        context = new Audio();
        context.onstatechange = sync;
      }
      if (context.state === 'running') sync();
      else context.resume().then(sync).catch(() => { pending = null; });
    } catch { /* The viewer also works without audio support. */ }
  }

  return {
    get enabled() { return enabled; },
    get audible() { return !!bus; },
    get supported() { return !!(window.AudioContext || window.webkitAudioContext); },
    set onChange(fn) { onChange = fn; },
    unlock, play, stopMotor,
    setActive(value) {
      visible = value;
      if (visible && enabled && context) unlock();
      else sync();
    },
    toggle() {
      enabled = !bus;
      try { localStorage.setItem('film-sound', enabled ? 'on' : 'off'); } catch {}
      if (enabled) unlock();
      else sync();
      return enabled;
    }
  };
})();
